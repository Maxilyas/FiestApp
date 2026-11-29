// Le puits du Sphinx, côté serveur : les cordes d'un palier, les parties, et
// leur jugement.
//
// Une partie n'est que la liste de ses gestes. Le téléphone joue une énigme à
// livre ouvert sans attendre — sa règle est dans `shared/puits/` —, et envoie
// ses gestes ; le serveur les rejoue depuis le départ (`rejouer`) et c'est ce
// rejeu, jamais la parole du téléphone, qui dit la partie gagnée, ses étoiles
// et sa chute (invariant 1).
//
// Deux tables, dans la base permanente. `puits_parties` est le journal : une
// ligne par partie, ses gestes dedans. `puits_profils` en garde le résumé —
// la profondeur, les énigmes écrites déjà faites —, tenu à jour dans le lot
// même qui finit une partie : aucune lecture ne grandit avec l'histoire (le
// quota de Turso, le 22 octobre 2026). Une page coûte un aller-retour, deux
// lignes au plus.
import { randomUUID } from 'node:crypto'
import type { Client, InStatement, Row } from '@libsql/client'
import { FICHES_OUVERTES, MOULES_OUVERTS, ficheOuverte, type Corde } from '../../../shared/puits/catalogue'
import { bilanDe, compteurDe } from '../../../shared/puits/dire'
import { alea, chuteDe, entier, etoilesDe, graineDe, melanger, niveauDuPalier, parmi, rejouer, verifier, type Fiche, type Geste, type MouleQuelconque, type Niveau, type Rejeu, type SecretQuelconque, type Verdict } from '../../../shared/puits/socle'
import { FICHES_A_SECRET, MOULES_A_SECRET } from './secretsDuPuits'
import { GESTES_MAX, type EnigmeFaite, type EnigmeProposee, type FinDUnePartie, type IssueDesGestes, type MouleDuPuits, type OrigineDUnePartie, type PageDuPuits, type PartieDuPuits, type PuitsDAccueil, type VueDuSecret } from '../../../shared/puits/vues'

/**
 * Les tables du puits, posées dans le premier lot du réveil de la campagne
 * (`CampagneStore.init`) comme celles du Cabinet : pas d'`init` à lui, donc
 * pas un aller-retour de plus avant que le port s'ouvre.
 *
 * L'index partiel ne tient que les parties en cours — une par profil au
 * plus — : la page les lit par lui, sans jamais relire ses parties finies.
 */
export const TABLES_DU_PUITS: readonly string[] = [
  `CREATE TABLE IF NOT EXISTS puits_profils (
     profile_id TEXT PRIMARY KEY,
     profondeur INTEGER NOT NULL DEFAULT 0,
     tirages    INTEGER NOT NULL DEFAULT 0,
     faites     TEXT NOT NULL DEFAULT '{}'
   )`,
  `CREATE TABLE IF NOT EXISTS puits_parties (
     id           TEXT PRIMARY KEY,
     profile_id   TEXT NOT NULL,
     corde        TEXT NOT NULL,
     enigme       TEXT NOT NULL,
     origine      TEXT NOT NULL,
     palier       INTEGER NOT NULL,
     graine       INTEGER NOT NULL,
     gestes       TEXT NOT NULL DEFAULT '[]',
     issue        TEXT,
     etoiles      INTEGER,
     chute        INTEGER NOT NULL DEFAULT 0,
     commencee_le INTEGER NOT NULL,
     finie_le     INTEGER
   )`,
  'CREATE INDEX IF NOT EXISTS idx_puits_parties_en_cours ON puits_parties(profile_id) WHERE issue IS NULL',
]

/** Un refus qui se dit avec son statut : la route le rend tel quel. */
export interface RefusDuPuits { refus: number; error: string }
const refus = (statut: number, error: string): RefusDuPuits => ({ refus: statut, error })

/* ------------------------------------------------------------------ */
/* Le catalogue du serveur                                             */
/* ------------------------------------------------------------------ */

// Les énigmes à livre ouvert, que le téléphone joue lui-même, et celles à secret, qui ne quittent pas le serveur : c'est
// ici, et ici seulement, qu'elles se rejoignent.
const MOULES: Readonly<Record<string, MouleQuelconque>> = { ...MOULES_OUVERTS, ...MOULES_A_SECRET }
const FICHES: readonly Fiche[] = [...FICHES_OUVERTES, ...FICHES_A_SECRET]
const SECRETES = new Map(FICHES_A_SECRET.map(f => [f.id, f]))
function ficheDe(c: Corde): Fiche | null {
  const ouverte = ficheOuverte(c)
  if (ouverte) return ouverte
  if ('id' in c) return SECRETES.get(c.id) ?? null
  const m = MOULES_A_SECRET[c.moule]
  return m?.tirer ? m.tirer(c.graine, c.niveau) : null
}
/** Le moule à secret de cette clé, ou rien : c'est lui qui dit ce que le téléphone peut voir. */
const secretDe = (cle: string): SecretQuelconque | undefined => (Object.hasOwn(MOULES_A_SECRET, cle) ? MOULES_A_SECRET[cle] : undefined)

const proposee = (corde: Corde, f: Fiche): EnigmeProposee => ({ corde, enigme: f.id, moule: f.moule, titre: f.titre, niveau: f.niveau, source: f.source, chute: chuteDe(f.niveau) })
const MOULES_VUS: MouleDuPuits[] = Object.values(MOULES).map(m => ({ cle: m.cle, nom: m.nom, socle: m.socle, tire: !!m.tirer }))
const ATELIER: EnigmeProposee[] = FICHES.map(f => proposee({ id: f.id }, f))

/** Une corde lue d'un téléphone ou de la base : sa forme, rien de plus. */
function lireUneCorde(brut: unknown): Corde | null {
  if (typeof brut !== 'object' || brut === null) return null
  const c = brut as Record<string, unknown>
  if (typeof c.id === 'string' && c.id.length <= 80) return { id: c.id }
  if (typeof c.moule === 'string' && Number.isInteger(c.graine) && Number.isInteger(c.niveau) && (c.niveau as number) >= 1 && (c.niveau as number) <= 5) {
    return { moule: c.moule, graine: c.graine as number, niveau: c.niveau as Niveau }
  }
  return null
}

/**
 * Les trois cordes d'un palier : trois énigmes de moules différents, autour du
 * niveau que ce palier vise — une plus facile, une à sa mesure, une plus dure.
 * D'abord une énigme écrite qu'il n'a pas faite ; sinon une énigme tirée, et
 * c'est par elles que le puits n'a pas de fond. Les mêmes à chaque visite :
 * le hasard se tire du profil, de sa profondeur et du nombre de fois où il a
 * demandé d'autres cordes.
 */
export function cordesDuPalier(profileId: string, profondeur: number, tirages: number, faites: Readonly<Record<string, unknown>>): Corde[] {
  const hasard = alea(graineDe(`${profileId}|${profondeur}|${tirages}`))
  const base = niveauDuPalier(profondeur)
  const pris = new Set<string>()
  const cordes: Corde[] = []
  const tireurs = Object.values(MOULES).filter(m => m.tirer)
  for (const cible of [base - 1, base, base + 1].map(n => Math.min(5, Math.max(1, n)) as Niveau)) {
    const ecrites = melanger(hasard, FICHES.filter(f => !faites[f.id] && !pris.has(f.moule) && Math.abs(f.niveau - cible) <= 1))
      .sort((a, b) => Math.abs(a.niveau - cible) - Math.abs(b.niveau - cible))
    if (ecrites[0]) { pris.add(ecrites[0].moule); cordes.push({ id: ecrites[0].id }); continue }
    const libres = tireurs.filter(m => !pris.has(m.cle))
    const m = libres.length ? parmi(hasard, libres) : tireurs.length ? parmi(hasard, tireurs) : null
    // Ni énigme écrite à sa mesure, ni moule qui en tire : on reprend une énigme écrite, la plus proche du niveau visé.
    if (!m) {
      const reprise = [...FICHES].sort((a, b) => Math.abs(a.niveau - cible) - Math.abs(b.niveau - cible)).find(f => !cordes.some(c => 'id' in c && c.id === f.id)) ?? FICHES[0]!
      cordes.push({ id: reprise.id })
      continue
    }
    pris.add(m.cle)
    cordes.push({ moule: m.cle, graine: entier(hasard, 1, 1_000_000_000), niveau: cible })
  }
  return cordes
}

/** Les gestes d'un envoi, lus d'un téléphone : une liste d'objets, chacun un coup ou un « recommencer ». */
function lireDesGestes(brut: unknown): Geste[] | null {
  if (!Array.isArray(brut) || brut.length > GESTES_MAX) return null
  const gestes: Geste[] = []
  for (const g of brut) {
    if (typeof g !== 'object' || g === null) return null
    if ((g as { recommence?: unknown }).recommence === true) gestes.push({ recommence: true })
    else if ('coup' in g) gestes.push({ coup: (g as { coup: unknown }).coup })
    else return null
  }
  return gestes
}

interface LigneDuProfil { profondeur: number; tirages: number; faites: Record<string, EnigmeFaite> }
interface LigneDePartie extends PartieDuPuits { palier: number }

const PROFIL_NEUF: LigneDuProfil = { profondeur: 0, tirages: 0, faites: {} }
function profilLu(ligne: Row | undefined): LigneDuProfil {
  if (!ligne) return { ...PROFIL_NEUF, faites: {} }
  let faites: Record<string, EnigmeFaite> = {}
  try { faites = JSON.parse(String(ligne.faites)) } catch { /* un résumé illisible se refait de ses parties suivantes */ }
  return { profondeur: Number(ligne.profondeur), tirages: Number(ligne.tirages), faites }
}
function partieLue(ligne: Row | undefined): LigneDePartie | null {
  if (!ligne) return null
  try {
    const corde = lireUneCorde(JSON.parse(String(ligne.corde)))
    const gestes = lireDesGestes(JSON.parse(String(ligne.gestes)))
    if (!corde || !gestes) return null
    return { id: String(ligne.id), corde, enigme: String(ligne.enigme), origine: ligne.origine === 'puits' ? 'puits' : 'atelier', graine: Number(ligne.graine), gestes, palier: Number(ligne.palier) }
  } catch { return null }
}

const LIRE_LE_PROFIL = 'SELECT profondeur, tirages, faites FROM puits_profils WHERE profile_id = ?'
const LIRE_LA_PARTIE_EN_COURS = 'SELECT id, corde, enigme, origine, palier, graine, gestes FROM puits_parties WHERE profile_id = ? AND issue IS NULL ORDER BY commencee_le DESC LIMIT 1'

export interface DepsDuPuits {
  client: Client
  maintenant: () => number
}

export class PuitsStore {
  // Une écriture à la fois par profil : le résumé se réécrit d'après ce qu'on vient d'en lire.
  private readonly files = new Map<string, Promise<unknown>>()
  // Ce que l'accueil en dit, sans aller-retour : rien tant qu'il n'a pas ouvert sa page sur ce serveur.
  private readonly memoire = new Map<string, PuitsDAccueil>()
  private readonly verdicts = new Map<string, Verdict>()
  private ouverture: { profil: string; le: number } | null | undefined

  constructor(private readonly deps: DepsDuPuits) {}

  private unALaFois<T>(profileId: string, faire: () => Promise<T>): Promise<T> {
    const avant = this.files.get(profileId) ?? Promise.resolve()
    const apres = avant.then(faire, faire)
    const garde = apres.catch(() => {})
    this.files.set(profileId, garde)
    void garde.then(() => { if (this.files.get(profileId) === garde) this.files.delete(profileId) })
    return apres
  }

  // Une énigme ne se résout qu'une fois par processus : son verdict ne change pas.
  private verdictDe(m: MouleQuelconque, f: Fiche): Verdict {
    let v = this.verdicts.get(f.id)
    if (!v) {
      v = verifier(m, f)
      if (this.verdicts.size > 2000) this.verdicts.clear()
      this.verdicts.set(f.id, v)
    }
    return v
  }

  /**
   * Ce que le téléphone voit d'une énigme à secret, à ce point de la partie : sa fiche et son état passés par les deux
   * vues du moule, et ce que son en-tête compte. Rien pour une énigme à livre ouvert — le téléphone la rejoue lui-même.
   */
  private vueDuSecret(f: Fiche, r: Pick<Rejeu<unknown>, 'etat' | 'coups' | 'defaites'>): VueDuSecret | undefined {
    const m = secretDe(f.moule)
    return m && { fiche: m.vue(f), etat: m.voir(f, r.etat), compteur: compteurDe(m, f, this.verdictDe(m, f), r) }
  }
  /** Une partie telle qu'elle part au téléphone : ses gestes, et la vue de son secret quand elle en a un. */
  private partieVue(partie: PartieDuPuits, f: Fiche): PartieDuPuits {
    const m = MOULES[f.moule]
    const secret = m && secretDe(f.moule) ? this.vueDuSecret(f, rejouer(m, f, partie.graine, partie.gestes)) : undefined
    return { id: partie.id, corde: partie.corde, enigme: partie.enigme, origine: partie.origine, graine: partie.graine, gestes: partie.gestes, ...(secret && { secret }) }
  }

  private async lire(profileId: string): Promise<{ profil: LigneDuProfil; partie: LigneDePartie | null }> {
    const [profil, partie] = await this.deps.client.batch([{ sql: LIRE_LE_PROFIL, args: [profileId] }, { sql: LIRE_LA_PARTIE_EN_COURS, args: [profileId] }], 'read')
    return { profil: profilLu(profil!.rows[0]), partie: partieLue(partie!.rows[0]) }
  }
  private retenir(profileId: string, profil: LigneDuProfil, partie: Pick<PartieDuPuits, 'corde'> | null) {
    const titre = partie ? ficheDe(partie.corde)?.titre : undefined
    this.memoire.set(profileId, { profondeur: profil.profondeur, ...(titre && { enCours: titre }) })
  }

  /** Ce que l'accueil en dit, en mémoire seulement : la ligne ne coûte aucune lecture. */
  accueil(profileId: string): PuitsDAccueil | null {
    return this.memoire.get(profileId) ?? null
  }

  /** Qui a descellé le puits en tenant ses douze maîtres : lu une fois par processus. */
  async ouvertPar(): Promise<{ profil: string; le: number } | null> {
    if (this.ouverture !== undefined) return this.ouverture
    const lu = await this.deps.client.execute({ sql: 'SELECT value FROM meta WHERE key = ?', args: [DRAPEAU_DE_L_OUVERTURE] })
    try {
      const o = lu.rows[0] ? JSON.parse(String(lu.rows[0].value)) : null
      this.ouverture = o && typeof o.profil === 'string' && typeof o.le === 'number' ? { profil: o.profil, le: o.le } : null
    } catch { this.ouverture = null }
    return this.ouverture
  }
  /** Le premier à tenir ses douze maîtres : son nom reste, un second ne l'efface pas. Rend vrai s'il est ce premier. */
  async noterLOuverture(profileId: string): Promise<boolean> {
    const le = this.deps.maintenant()
    const ecrit = await this.deps.client.execute({ sql: 'INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO NOTHING', args: [DRAPEAU_DE_L_OUVERTURE, JSON.stringify({ profil: profileId, le })] })
    this.ouverture = undefined
    return ecrit.rowsAffected > 0
  }

  /** La page : sa profondeur, ses trois cordes, l'atelier, et la partie laissée en route. */
  async page(profileId: string, nomDe: (profileId: string) => Promise<string | null>): Promise<PageDuPuits> {
    const [{ profil, partie }, ouverture] = await Promise.all([this.lire(profileId), this.ouvertPar()])
    // Son nom se lit de la mémoire des profils : supprimé depuis, le puits reste ouvert, sans nom.
    const descelleur = ouverture ? await nomDe(ouverture.profil).catch(() => null) : null
    this.retenir(profileId, profil, partie)
    const cordes = cordesDuPalier(profileId, profil.profondeur, profil.tirages, profil.faites).flatMap(c => { const f = ficheDe(c); return f ? [proposee(c, f)] : [] })
    return {
      profondeur: profil.profondeur,
      cordes,
      atelier: ATELIER,
      moules: MOULES_VUS,
      faites: profil.faites,
      partie: (() => {
        const f = partie && ficheDe(partie.corde)
        return partie && f ? this.partieVue(partie, f) : null
      })(),
      ouvertPar: ouverture ? { nom: descelleur, le: ouverture.le } : null,
    }
  }

  /**
   * Commencer une énigme : une corde de son palier (`{ corde: 0 | 1 | 2 }`), une
   * énigme écrite de l'atelier (`{ enigme }`), ou une énigme tirée
   * (`{ moule, niveau }`). Une partie en cours sur la même énigme se reprend
   * telle quelle ; une autre est laissée là, sans rien coûter.
   */
  commencer(profileId: string, brut: unknown): Promise<PartieDuPuits | RefusDuPuits> {
    return this.unALaFois(profileId, async () => {
      const demande = (typeof brut === 'object' && brut !== null ? brut : {}) as Record<string, unknown>
      const { profil, partie } = await this.lire(profileId)
      let corde: Corde | null = null
      let origine: OrigineDUnePartie = 'atelier'
      if (Number.isInteger(demande.corde)) {
        corde = cordesDuPalier(profileId, profil.profondeur, profil.tirages, profil.faites)[demande.corde as number] ?? null
        origine = 'puits'
      } else if (typeof demande.enigme === 'string') {
        corde = FICHES.some(f => f.id === demande.enigme) ? { id: demande.enigme } : null
      } else if (typeof demande.moule === 'string' && MOULES[demande.moule]?.tirer) {
        const niveau = Number.isInteger(demande.niveau) && (demande.niveau as number) >= 1 && (demande.niveau as number) <= 5 ? (demande.niveau as Niveau) : niveauDuPalier(profil.profondeur)
        corde = { moule: demande.moule, graine: 1 + Math.floor(Math.random() * 1_000_000_000), niveau }
      }
      const f = corde && ficheDe(corde)
      if (!corde || !f) return refus(404, 'Cette énigme n’existe pas : reviens au puits')
      if (partie && partie.enigme === f.id && partie.origine === origine) {
        this.retenir(profileId, profil, partie)
        return this.partieVue(partie, f)
      }
      const t = this.deps.maintenant()
      const neuve: PartieDuPuits = { id: randomUUID(), corde, enigme: f.id, origine, graine: 1 + Math.floor(Math.random() * 2_000_000_000), gestes: [] }
      await this.deps.client.batch([
        { sql: `UPDATE puits_parties SET issue = 'laissee', finie_le = ? WHERE profile_id = ? AND issue IS NULL`, args: [t, profileId] },
        { sql: 'INSERT INTO puits_parties (id, profile_id, corde, enigme, origine, palier, graine, commencee_le) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', args: [neuve.id, profileId, JSON.stringify(corde), f.id, origine, profil.profondeur, neuve.graine, t] },
      ], 'write')
      this.retenir(profileId, profil, neuve)
      return this.partieVue(neuve, f)
    })
  }

  /**
   * Des gestes de plus (`{ depuis, gestes }`, `depuis` le nombre de gestes
   * que le téléphone croit déjà envoyés). Le serveur rejoue la partie entière :
   * un geste refusé par la règle arrête la liste là, et la fin — gagnée, ou
   * ensablée quand les essais sont épuisés — ne vient que du rejeu. Renvoyer
   * des gestes déjà reçus ne change rien : le réseau peut bégayer.
   */
  jouer(profileId: string, partieId: string, brut: unknown): Promise<IssueDesGestes | RefusDuPuits> {
    return this.unALaFois(profileId, async () => {
      const envoi = (typeof brut === 'object' && brut !== null ? brut : {}) as Record<string, unknown>
      const recus = lireDesGestes(envoi.gestes)
      const depuis = envoi.depuis
      if (!recus || !Number.isInteger(depuis) || (depuis as number) < 0) return refus(400, 'Ces coups ne se lisent pas : recharge la page')
      const { profil, partie } = await this.lire(profileId)
      if (!partie || partie.id !== partieId) return refus(409, 'Cette partie est finie : reviens au puits')
      const f = ficheDe(partie.corde)
      const m = f && MOULES[f.moule]
      if (!f || !m) return refus(409, 'Cette énigme n’existe plus : reviens au puits')
      // Le téléphone a pris de l'avance sur ce que le serveur tient : il renverra tout depuis là.
      if ((depuis as number) > partie.gestes.length) return { gestes: partie.gestes.length }
      const neufs = recus.slice(partie.gestes.length - (depuis as number))
      if (partie.gestes.length + neufs.length > GESTES_MAX) return refus(400, 'Trop de coups pour une seule énigme : recommence-la')
      const tous = [...partie.gestes, ...neufs]
      const r = rejouer(m, f, partie.graine, tous)
      const gardes = tous.slice(0, r.lus)
      const gagnee = !!r.fin && 'gagne' in r.fin
      const ensablee = !gagnee && f.essais != null && r.defaites >= f.essais
      // Une énigme à secret : sa vue d'après, et la phrase d'une défaite que ces gestes viennent de coûter — le téléphone
      // ne peut ni l'une ni l'autre, il n'a pas la règle.
      const secret = this.vueDuSecret(f, r)
      const perdu = secret && r.fin && 'perdu' in r.fin ? r.fin.perdu : undefined
      const issue: IssueDesGestes = { gestes: gardes.length, ...(r.refus && { refus: r.refus }), ...(secret && { secret }), ...(perdu && { perdu }) }
      if (!gagnee && !ensablee) {
        if (gardes.length > partie.gestes.length) await this.deps.client.execute({ sql: 'UPDATE puits_parties SET gestes = ? WHERE id = ? AND profile_id = ? AND issue IS NULL', args: [JSON.stringify(gardes), partie.id, profileId] })
        return issue
      }
      issue.fin = await this.finir(profileId, profil, partie, f, gardes, gagnee ? { etoiles: etoilesDe(m, f, this.verdictDe(m, f), r) } : null, r)
      return issue
    })
  }

  /** « Je donne ma langue au chat » : l'énigme s'ensable, et au puits ses cordes changent. */
  abandonner(profileId: string, partieId: string): Promise<FinDUnePartie | RefusDuPuits> {
    return this.unALaFois(profileId, async () => {
      const { profil, partie } = await this.lire(profileId)
      if (!partie || partie.id !== partieId) return refus(409, 'Cette partie est finie : reviens au puits')
      const f = ficheDe(partie.corde)
      if (!f) return refus(409, 'Cette énigme n’existe plus : reviens au puits')
      const m = MOULES[f.moule]
      return this.finir(profileId, profil, partie, f, partie.gestes, null, m ? rejouer(m, f, partie.graine, partie.gestes) : null)
    })
  }

  // La fin d'une partie et le résumé du profil, d'un seul lot : l'un ne s'écrit pas sans l'autre.
  private async finir(profileId: string, profil: LigneDuProfil, partie: LigneDePartie, f: Fiche, gestes: readonly Geste[], gagnee: { etoiles: 1 | 2 | 3 } | null, r: Rejeu<unknown> | null): Promise<FinDUnePartie> {
    // Une corde ne fait descendre que du palier où on l'a prise : une autre, résolue entre-temps, a déjà fait descendre.
    const chute = gagnee && partie.origine === 'puits' && partie.palier === profil.profondeur ? chuteDe(f.niveau) : 0
    const faites = { ...profil.faites }
    // Une énigme tirée ne se retient pas : il y en a sans fin. Et l'or d'une énigme ne se reprend pas.
    if (!f.tiree) {
      const avant = faites[f.id]
      if (gagnee) faites[f.id] = { e: 'or', etoiles: Math.max(gagnee.etoiles, avant?.e === 'or' ? avant.etoiles : 0) as 1 | 2 | 3 }
      else if (avant?.e !== 'or') faites[f.id] = { e: 'sable' }
    }
    // Ensablée au puits, ses cordes se retirent : on ne lui repropose pas celle qu'il vient de laisser.
    const tirages = profil.tirages + (!gagnee && partie.origine === 'puits' ? 1 : 0)
    const apres: LigneDuProfil = { profondeur: profil.profondeur + chute, tirages, faites }
    const t = this.deps.maintenant()
    const lot: InStatement[] = [
      { sql: 'UPDATE puits_parties SET gestes = ?, issue = ?, etoiles = ?, chute = ?, finie_le = ? WHERE id = ? AND profile_id = ? AND issue IS NULL', args: [JSON.stringify(gestes), gagnee ? 'gagnee' : 'ensablee', gagnee?.etoiles ?? null, chute, t, partie.id, profileId] },
      {
        sql: `INSERT INTO puits_profils (profile_id, profondeur, tirages, faites) VALUES (?, ?, ?, ?)
              ON CONFLICT(profile_id) DO UPDATE SET profondeur = excluded.profondeur, tirages = excluded.tirages, faites = excluded.faites`,
        args: [profileId, apres.profondeur, apres.tirages, JSON.stringify(apres.faites)],
      },
    ]
    await this.deps.client.batch(lot, 'write')
    this.retenir(profileId, apres, null)
    // Finie, une énigme à secret se révèle : sa réponse et son pourquoi, que le téléphone n'a jamais eus — et la phrase de sa
    // victoire, qu'il ne sait pas compter.
    const m = secretDe(f.moule)
    const revele = m && r ? (m.reveler?.(f, r.etat) ?? f.explication ?? []) : undefined
    const bilan = m && r && gagnee ? bilanDe(m, f, this.verdictDe(m, f), r) : undefined
    return { issue: gagnee ? 'gagnee' : 'ensablee', ...(gagnee && { etoiles: gagnee.etoiles }), chute, profondeur: apres.profondeur, ...(bilan && { bilan }), ...(revele && { revele }) }
  }

  /** « D'autres cordes » : les trois se retirent, sans rien coûter. */
  autresCordes(profileId: string): Promise<{ cordes: EnigmeProposee[] }> {
    return this.unALaFois(profileId, async () => {
      const { profil } = await this.lire(profileId)
      const tirages = profil.tirages + 1
      await this.deps.client.execute({
        sql: `INSERT INTO puits_profils (profile_id, profondeur, tirages, faites) VALUES (?, ?, ?, ?)
              ON CONFLICT(profile_id) DO UPDATE SET tirages = excluded.tirages`,
        args: [profileId, profil.profondeur, tirages, JSON.stringify(profil.faites)],
      })
      return { cordes: cordesDuPalier(profileId, profil.profondeur, tirages, profil.faites).flatMap(c => { const f = ficheDe(c); return f ? [proposee(c, f)] : [] }) }
    })
  }

  /** Un profil supprimé emporte ses parties et son résumé. */
  async oublierProfil(profileId: string): Promise<void> {
    await this.deps.client.batch([
      { sql: 'DELETE FROM puits_parties WHERE profile_id = ?', args: [profileId] },
      { sql: 'DELETE FROM puits_profils WHERE profile_id = ?', args: [profileId] },
    ], 'write')
    this.memoire.delete(profileId)
    // S'il avait descellé le puits, son nom ne s'y lit plus ; le puits, lui, reste ouvert.
    this.ouverture = undefined
  }
}

/** La ligne de `meta` qui retient qui a descellé le puits, et quand : `{ profil, le }`. */
export const DRAPEAU_DE_L_OUVERTURE = 'puits_ouvert_par'
