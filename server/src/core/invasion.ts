// L'Invasion au serveur (`shared/invasion.ts` pour les règles ; la maquette,
// les décisions et le plan : `retours/2026-12-06/l-invasion/`). Ce magasin
// tient les saisons que le QG programme, les appels des Généraux, et la
// carte de la saison qui tourne — refaite du journal des réponses en mémoire
// par le pli pur (`etatDeLaSaison`), gardée tant que rien ne change. Les
// assauts eux-mêmes sont des parties de la campagne (`mode = 'invasion'`,
// `CampagneStore.commencerUnAssaut`) : ce magasin juge, avant, que la saison
// tourne et que le territoire est au front.

import { randomUUID } from 'node:crypto'
import type { Client, InStatement } from '@libsql/client'
import type { PorteDeLaCampagne } from './porteDeLaCampagne'
import type { DemandeDAssaut } from './campagne'
import { BRANCHES, type Paliers } from '../../../shared/branches'
import { maitresDe } from '../../../shared/sentiers'
import { jourAvant, jourDe, jourValide } from '../../../shared/jour'
import { minuitDe } from '../../../shared/qg'
import { nomsAffiches } from '../../../shared/homonymes'
import {
  ANNEAUX,
  APPELS_PAR_JOUR,
  ASSAUTS_PAR_JOUR,
  ASSAUTS_POUR_AVOIR_AIDE,
  PRIX_D_UN_ASSAUT,
  assautsPermis,
  CATEGORIES_DE_HEROS,
  CLES_DU_BUTIN,
  EMPRISE_PAR_ANNEAU,
  HEROS_DE_LA_PLAQUE,
  HEROS_MONTRES,
  HONNEURS_MONTRES,
  aLaPlaceDuDernier,
  JOURS_D_UNE_SAISON_MAX,
  PALIERS_DU_BUTIN,
  TERRITOIRES,
  VAISSEAU,
  aAide,
  assautsDuJour,
  etatDeLaSaison,
  jourDeLaSaison,
  rangementDeLInvasion,
  regleDeLAnneau,
  repriseMontree,
  saisonEnVue,
  tableauDHonneur,
  territoire,
  vaisseauDeLaSaison,
  valeurDuHeros,
  type Anneau,
  type AppelLu,
  type AssautLu,
  type ChroniqueDeLaSaison,
  type EvenementVu,
  type HerosDeLaSaison,
  type AssautVu,
  type DemandeDeSaison,
  type EmpriseDesAnneaux,
  type EtatDeLaSaison,
  type InvasionEnVue,
  type ObjetDuButin,
  type PageDeLInvasionAuQg,
  type PlaqueDeLaSaison,
  type PlaqueVue,
  type ReponseDAssaut,
  type ReponseDAssautALaCarte,
  type ResistantVu,
  type SaisonAuQg,
  type TerritoireVu,
  type VueDeLInvasion,
} from '../../../shared/invasion'

/** Ce que l'Invasion demande à la campagne : ses assauts, et les paliers des sentiers pour dire un Général. */
export interface CampagneDeLInvasion {
  commencerUnAssaut(profileId: string, demande: DemandeDAssaut): Promise<AssautVu>
  repondreALAssaut(profileId: string, id: string, index: number, choix: unknown): Promise<ReponseDAssaut>
  assautEnCours(profileId: string, saison: string): Promise<AssautVu | null>
  /** L'assaut qu'il a laissé en route dans la saison, et ceux qu'il a commencés depuis minuit : d'un aller-retour. */
  sesAssauts(profileId: string, saison: string, depuisMinuit: number): Promise<{ enCours: AssautVu | null; duJour: number }>
  paliersDe(profileId: string): Promise<Paliers>
}

export interface InvasionDeps {
  porte: Pick<PorteDeLaCampagne, 'client' | 'maintenant' | 'lireAvecLeJournal'>
  campagne: CampagneDeLInvasion
  /** Ceux que la carte nomme : leur prénom et l'avatar qu'ils portent. Un profil effacé n'y est pas. */
  resistants(ids: readonly string[]): Promise<ReadonlyMap<string, Omit<ResistantVu, 'id'>>>
  /** Le butin : sa voie rangée chez chacun (`ProfileStore.ranger`), et s'il l'a déjà, de mémoire. Absent, rien ne se range. */
  butin?: ButinDeLInvasion
  /**
   * Masqué du classement par l'administrateur (`JourStore.estMasque`), de
   * mémoire : il ne prend pas de place dans un tableau d'honneur, et la carte
   * le dit « Un résistant » — sauf à lui-même, comme toute liste de joueurs.
   */
  masque?(profileId: string): boolean
  /** Ses amis, pour les héros « Mes amis » (`CampagneStore.amisDe`). */
  amisDe?(profileId: string): Promise<string[]>
  /** Le renfort et l'assaut acheté (`ProfileStore`) ; absents, trois assauts par jour, et rien ne s'achète. */
  achats?: AchatsDeLInvasion
}

/**
 * Ce que l'Invasion demande aux profils pour aller au-delà de trois assauts
 * (le 12 décembre 2026) : le tampon du jour et les assauts achetés depuis
 * minuit, d'un aller-retour ; l'achat, sous le verrou des achats, qui écrit sa
 * ligne dans le lot de l'assaut ; le solde, que la fiche dit quand il ne
 * reste plus qu'à acheter.
 */
export interface AchatsDeLInvasion {
  assautsDuJourDe(profileId: string, jour: string, depuisMinuit: number): Promise<{ renfort: boolean; achetes: number }>
  acheterUnAssaut<T>(profileId: string, achat: { saison: string; prix: number; jour: string; quand: number }, lancer: (ecriture: InStatement) => Promise<T>): Promise<T>
  soldeDe(profileId: string, jour: string): Promise<number>
}

export interface ButinDeLInvasion {
  ranger(profileId: string, sous: string, cles: readonly string[], quand: number): Promise<string[]>
  /** Ce que la mémoire du profil en sait : faux pour un profil qu'elle n'a pas lu, et la base, qui ne range rien deux fois, tranche. */
  deja(profileId: string, cle: string): boolean
  /** Le compagnon du butin, installé chez lui (`offrirUnCompagnon`) — branché quand le catalogue l'a. */
  offrirLeCompagnon?(profileId: string, quand: number): Promise<boolean>
}

interface SaisonRec {
  id: string
  jour: string
  jours: number
  debut: number
  fin: number
  emprise: EmpriseDesAnneaux
  creeLe: number
  modifieLe: number
  retireLe: number | null
  plaque: PlaqueDeLaSaison | null
}

/**
 * Une carte se refait au plus toutes les trente secondes quand rien n'a été
 * joué : ce qui avance seul — une escouade qui échoit, une brèche qui se
 * referme, la riposte de minuit — attend au plus autant.
 */
const CARTE_GARDEE_MS = 30_000

/**
 * Les résistants que la carte nomme se gardent dix minutes, comme les
 * lectures de l'accueil (`LECTURES_GARDEES_MS`) : chaque réponse d'assaut
 * redit son territoire, et sur un bastion à escouade ou une brèche, elle
 * relisait leurs profils à chaque question. Un prénom ou un avatar changé
 * s'y voit au plus dix minutes après.
 */
const RESISTANTS_GARDES_MS = 10 * 60_000

/** Tenir les douze maîtres fait un Général : autant que de sentiers. */
export const MAITRES_D_UN_GENERAL = BRANCHES.length

export class InvasionStore {
  private saisons = new Map<string, SaisonRec>()
  private appels = new Map<string, AppelLu[]>()
  private versionDesAppels = 0
  private carte: { saison: string; modifieLe: number; assauts: number; appels: number; le: number; etat: EtatDeLaSaison } | null = null
  private resistantsLus = new Map<string, { vu: Omit<ResistantVu, 'id'> | null; le: number }>()
  /** Le butin déjà rangé, de mémoire : `<saison>|<profil>|<objet>`. Un réveil l'oublie ; la base, elle, ne range rien deux fois. */
  private donnes = new Set<string>()
  private distribution: Promise<void> | null = null
  /** Les tutoriels vus, `<saison>|<profil>` : lus au réveil — une ligne par joueur et par saison, quelques centaines. */
  private tutoriels = new Set<string>()
  /** Les arrivées des Amnésiens vues, `<saison>|<profil>` : lues au réveil comme les tutoriels, autant de lignes au plus. */
  private arrivees = new Set<string>()
  /** Le journal des réponses tel que la dernière carte l'a lu : le point d'or de l'accueil s'y lit sans aller-retour. */
  private journalLu: { assautsDeLaSaison(saison: string): readonly AssautLu[] } | null = null
  /**
   * Le quota du jour tel que la carte l'a lu pour chacun (`<jour>`, son renfort, ses assauts achetés) : le point d'or
   * de l'accueil le lit de mémoire. Un renfort gagné sans que la carte s'ouvre ensuite ne l'allume pas — la carte, si.
   */
  private quotasLus = new Map<string, { jour: string; renfort: boolean; achetes: number }>()

  constructor(private readonly deps: InvasionDeps) {}

  private get client(): Client {
    return this.deps.porte.client
  }

  private maintenant(): number {
    return this.deps.porte.maintenant()
  }

  async init(): Promise<void> {
    await this.client.batch(
      [
        // Une saison : ses dates — de minuit à minuit, à Paris —, l'emprise de ses anneaux, et sa plaque une fois close.
        `CREATE TABLE IF NOT EXISTS invasion_saisons (
           id         TEXT PRIMARY KEY,
           jour       TEXT NOT NULL,
           jours      INTEGER NOT NULL,
           debut      INTEGER NOT NULL,
           fin        INTEGER NOT NULL,
           emprise    TEXT NOT NULL,
           cree_le    INTEGER NOT NULL,
           modifie_le INTEGER NOT NULL,
           retire_le  INTEGER,
           plaque     TEXT
         )`,
        // Un appel d'un Général : le jour où il vaut, le territoire, qui l'a posé et quand — les deux premiers d'un jour valent.
        `CREATE TABLE IF NOT EXISTS invasion_appels (
           saison     TEXT NOT NULL,
           jour       TEXT NOT NULL,
           territoire TEXT NOT NULL,
           general    TEXT NOT NULL,
           pose_le    INTEGER NOT NULL,
           PRIMARY KEY (saison, jour, territoire)
         )`,
        // Le tutoriel vu, par saison : une saison qui revient se raconte de nouveau, une fois, sur tous ses appareils.
        `CREATE TABLE IF NOT EXISTS invasion_tutoriels (
           saison     TEXT NOT NULL,
           profile_id TEXT NOT NULL,
           vu_le      INTEGER NOT NULL,
           PRIMARY KEY (saison, profile_id)
         )`,
        // L'arrivée des Amnésiens vue, par saison, comme le tutoriel : marquée dès qu'elle commence — une page qui plante en
        // route ne la rejoue pas en boucle —, elle ne se rejoue plus d'elle-même sur aucun de ses appareils.
        `CREATE TABLE IF NOT EXISTS invasion_arrivees (
           saison     TEXT NOT NULL,
           profile_id TEXT NOT NULL,
           vue_le     INTEGER NOT NULL,
           PRIMARY KEY (saison, profile_id)
         )`,
      ],
      'write',
    )
    const [saisons, appels, tutoriels, arrivees] = await this.client.batch(
      ['SELECT * FROM invasion_saisons', 'SELECT * FROM invasion_appels', 'SELECT saison, profile_id FROM invasion_tutoriels', 'SELECT saison, profile_id FROM invasion_arrivees'],
      'read',
    )
    this.saisons = new Map(saisons.rows.map(r => [String(r.id), saisonDe(r)]))
    this.appels = new Map()
    for (const r of appels.rows) this.ajouterLAppel(String(r.saison), { jour: String(r.jour), territoire: String(r.territoire), general: String(r.general), pose: Number(r.pose_le) })
    this.tutoriels = new Set(tutoriels.rows.map(r => `${String(r.saison)}|${String(r.profile_id)}`))
    this.arrivees = new Set(arrivees.rows.map(r => `${String(r.saison)}|${String(r.profile_id)}`))
  }

  /** Un profil supprimé : ses appels, ses tutoriels et ses arrivées vus s'en vont ; ses assauts, parties de la campagne, partent avec elle. */
  async oublierProfil(profileId: string): Promise<void> {
    await this.client.batch(
      [
        { sql: 'DELETE FROM invasion_appels WHERE general = ?', args: [profileId] },
        { sql: 'DELETE FROM invasion_tutoriels WHERE profile_id = ?', args: [profileId] },
        { sql: 'DELETE FROM invasion_arrivees WHERE profile_id = ?', args: [profileId] },
      ],
      'write',
    )
    for (const cle of this.tutoriels) if (cle.endsWith(`|${profileId}`)) this.tutoriels.delete(cle)
    for (const cle of this.arrivees) if (cle.endsWith(`|${profileId}`)) this.arrivees.delete(cle)
    for (const [saison, liste] of this.appels) this.appels.set(saison, liste.filter(a => a.general !== profileId))
    this.versionDesAppels++
    this.carte = null
    this.resistantsLus.delete(profileId)
    this.quotasLus.delete(profileId)
  }

  private ajouterLAppel(saison: string, a: AppelLu) {
    const liste = this.appels.get(saison) ?? []
    liste.push(a)
    this.appels.set(saison, liste)
    this.versionDesAppels++
  }

  // ── Les saisons ────────────────────────────────────────────────────────

  private vivantes(): SaisonRec[] {
    return [...this.saisons.values()].filter(s => s.retireLe === null).sort((a, b) => a.debut - b.debut)
  }

  /** La saison qui tourne à cet instant. */
  private enCours(maintenant: number): SaisonRec | null {
    return this.vivantes().find(s => s.debut <= maintenant && maintenant < s.fin) ?? null
  }

  /**
   * L'Invasion pour l'accueil (`InvasionEnVue`) : null hors de ses jours
   * (`saisonEnVue`) — ni l'épingle ni l'annonce. Sinon, son point d'or — un
   * assaut l'attend : il lui en reste un du jour, ou en a laissé un en route
   * (`pointDeMemoire`) — et s'il a vu le tutoriel. Rien ne s'y lit en base :
   * l'accueil se lit d'un lot par magasin (règle `profil.md`).
   */
  enVuePour(profileId: string): InvasionEnVue | null {
    const maintenant = this.maintenant()
    const s = this.enVue(maintenant)
    if (!s) return null
    const ouverte = s.debut <= maintenant && maintenant < s.fin
    return {
      saison: s.id,
      ouverte,
      point: ouverte && this.pointDeMemoire(s.id, profileId, maintenant),
      tutorielVu: this.tutoriels.has(`${s.id}|${profileId}`),
      arriveeVue: this.arrivees.has(`${s.id}|${profileId}`),
    }
  }

  /**
   * Le point d'or de l'épingle de l'accueil, de mémoire : ses assauts tels
   * que la dernière carte lue les a trouvés au journal — l'accueil se lit d'un
   * lot par magasin (règle `profil.md`), et `sesAssauts` serait un
   * aller-retour de plus. Exact pour ce qui compte : un assaut commencé sans
   * réponse n'est pas au journal, mais il est en route, et le point s'allume
   * de toute façon. Le journal peut avoir quelques secondes de retard sur la
   * dernière réponse écrite — la carte qui suit la fin d'un assaut le rattrape.
   * Sans carte lue depuis le réveil, on ne sait pas : allumé, il mène à une
   * page qui dit la vérité.
   */
  private pointDeMemoire(saison: string, profileId: string, maintenant: number): boolean {
    if (!this.journalLu) return true
    const siens = this.journalLu.assautsDeLaSaison(saison).filter(a => a.qui === profileId)
    const jour = jourDe(maintenant)
    // Un assaut qu'il faudrait acheter ne l'allume pas : le point dit qu'un assaut l'attend, pas qu'il peut payer.
    const lu = this.quotasLus.get(profileId)
    const permis = lu?.jour === jour ? assautsPermis(lu.renfort, lu.achetes) : ASSAUTS_PAR_JOUR
    return siens.some(a => a.fin === null) || assautsDuJour(siens, profileId, jour) < permis
  }

  /** Son quota du jour : le tampon de ses missions et ses assauts achetés depuis minuit — trois, sans magasin des achats. */
  private async quotaDe(profileId: string, maintenant: number): Promise<{ renfort: boolean; achetes: number }> {
    const jour = jourDe(maintenant)
    const lu = this.deps.achats ? await this.deps.achats.assautsDuJourDe(profileId, jour, minuitDe(maintenant)) : { renfort: false, achetes: 0 }
    this.quotasLus.set(profileId, { jour, ...lu })
    return lu
  }

  /**
   * Le tutoriel vu, pour la saison en vue : il ne se rouvre plus de lui-même,
   * sur aucun de ses appareils, et l'annonce de l'accueil s'efface. Rien hors
   * de ses jours ; une seconde fois, rien de plus (`ON CONFLICT DO NOTHING`).
   */
  async voirLeTutoriel(profileId: string): Promise<void> {
    const maintenant = this.maintenant()
    const s = this.enVue(maintenant)
    if (!s) return
    const cle = `${s.id}|${profileId}`
    if (this.tutoriels.has(cle)) return
    await this.client.execute({ sql: 'INSERT INTO invasion_tutoriels (saison, profile_id, vu_le) VALUES (?, ?, ?) ON CONFLICT DO NOTHING', args: [s.id, profileId, maintenant] })
    this.tutoriels.add(cle)
  }

  /**
   * L'arrivée des Amnésiens vue, pour la saison qui tourne : l'accueil ne la
   * rejoue plus d'elle-même, sur aucun de ses appareils (le propriétaire, le
   * 12 décembre 2026 : « Elle se lance au déclenchement de la saison,
   * passable »). La page l'écrit dès qu'elle commence, pas à sa fin : une page
   * qui plante en route ne la rejoue pas en boucle. Rien hors de la saison
   * ouverte — close, l'accueil ne la joue plus ; une seconde fois, rien de plus.
   */
  async voirLArrivee(profileId: string): Promise<void> {
    const maintenant = this.maintenant()
    const s = this.enCours(maintenant)
    if (!s) return
    const cle = `${s.id}|${profileId}`
    if (this.arrivees.has(cle)) return
    await this.client.execute({ sql: 'INSERT INTO invasion_arrivees (saison, profile_id, vue_le) VALUES (?, ?, ?) ON CONFLICT DO NOTHING', args: [s.id, profileId, maintenant] })
    this.arrivees.add(cle)
  }

  /**
   * Le butin atteint, à tous ceux qui ont aidé (`ASSAUTS_POUR_AVOIR_AIDE`) :
   * au passage d'un palier pour qui avait déjà aidé, à son cinquième assaut
   * pour qui vient d'aider — tout ce qui est déjà atteint. Une voie rangée
   * sous la saison (`CLES_DU_BUTIN`, `rangementDeLInvasion`), qui ne se
   * reprend jamais. En fond, une distribution à la fois : la requête qui la
   * déclenche — une fin d'assaut, une lecture de la carte, la plaque — ne
   * l'attend pas, et ce qu'elle manque, la suivante le donne.
   */
  private distribuer(s: SaisonRec, etat: EtatDeLaSaison): void {
    const butin = this.deps.butin
    if (!butin || etat.butin.length === 0 || this.distribution) return
    const aDonner = new Map<string, ObjetDuButin[]>()
    for (const [qui, assauts] of etat.assautsDe) {
      if (assauts < ASSAUTS_POUR_AVOIR_AIDE) continue
      for (const { objet } of etat.butin) {
        const cle = `${s.id}|${qui}|${objet}`
        if (this.donnes.has(cle)) continue
        if (butin.deja(qui, CLES_DU_BUTIN[objet])) this.donnes.add(cle)
        else aDonner.set(qui, [...(aDonner.get(qui) ?? []), objet])
      }
    }
    if (aDonner.size === 0) return
    const quand = this.maintenant()
    this.distribution = (async () => {
      for (const [qui, objets] of aDonner) {
        try {
          await butin.ranger(qui, rangementDeLInvasion(s.id), objets.map(o => CLES_DU_BUTIN[o]), quand)
          if (objets.includes('compagnon')) await butin.offrirLeCompagnon?.(qui, quand)
          for (const o of objets) this.donnes.add(`${s.id}|${qui}|${o}`)
        } catch (e) {
          console.error('[invasion] butin non rangé, la prochaine lecture le redonne :', e)
        }
      }
    })().finally(() => {
      this.distribution = null
    })
  }

  /** La distribution en route, s'il y en a une : les épreuves l'attendent avant de lire ce qu'elle a rangé. */
  async butinRange(): Promise<void> {
    await this.distribution
  }

  /**
   * La saison qui tourne, sinon celle qui vient de finir, ses trois jours
   * durant (`saisonEnVue`). Jamais la prochaine : programmée, elle reste une
   * surprise jusqu'à sa première minute.
   */
  private enVue(maintenant: number): SaisonRec | null {
    const vivantes = this.vivantes()
    return this.enCours(maintenant) ?? vivantes.filter(s => s.fin <= maintenant && saisonEnVue(s, maintenant)).pop() ?? null
  }

  /** La dernière saison close : sa plaque, écrite une fois à la première demande après sa fin. */
  private async derniereClose(maintenant: number): Promise<SaisonRec | null> {
    const closes = this.vivantes().filter(s => s.fin <= maintenant)
    const s = closes[closes.length - 1] ?? null
    if (s && !s.plaque) await this.ecrireLaPlaque(s)
    return s
  }

  private async ecrireLaPlaque(s: SaisonRec): Promise<void> {
    const etat = await this.etatDe(s, s.fin)
    // Un palier passé dans ses dernières minutes, sans une lecture d'après : la plaque le donne encore.
    this.distribuer(s, etat)
    const plaque = plaqueDe(s.id, etat)
    await this.client.execute({ sql: 'UPDATE invasion_saisons SET plaque = ? WHERE id = ? AND plaque IS NULL', args: [JSON.stringify(plaque), s.id] })
    s.plaque = plaque
  }

  /**
   * La carte d'une saison à un instant : le pli sur ses assauts, que le
   * journal tient en mémoire. Gardée tant qu'aucune réponse d'assaut ni aucun
   * appel n'est venu, et trente secondes au plus ; la fin d'une saison, une
   * fois pour toutes.
   */
  private async etatDe(s: SaisonRec, a: number): Promise<EtatDeLaSaison> {
    const { journal } = await this.deps.porte.lireAvecLeJournal([])
    this.journalLu = journal
    const instant = Math.min(a, s.fin)
    const c = this.carte
    if (c && c.saison === s.id && c.modifieLe === s.modifieLe && c.assauts === journal.versionDesAssauts && c.appels === this.versionDesAppels && (c.le === instant || (instant < s.fin && instant - c.le < CARTE_GARDEE_MS && instant >= c.le))) {
      return c.etat
    }
    const etat = etatDeLaSaison({ debut: s.debut, fin: s.fin, emprise: s.emprise }, journal.assautsDeLaSaison(s.id), this.appels.get(s.id) ?? [], instant)
    this.carte = { saison: s.id, modifieLe: s.modifieLe, assauts: journal.versionDesAssauts, appels: this.versionDesAppels, le: instant, etat }
    return etat
  }

  // ── Le joueur ──────────────────────────────────────────────────────────

  private async estGeneral(profileId: string): Promise<boolean> {
    return maitresDe(await this.deps.campagne.paliersDe(profileId)).length >= MAITRES_D_UN_GENERAL
  }

  /** L'Invasion pour un joueur : la saison, la carte, son butin, ses assauts du jour, son assaut en route. */
  async vueDuJoueur(profileId: string): Promise<VueDeLInvasion> {
    const maintenant = this.maintenant()
    const close = await this.derniereClose(maintenant)
    const s = this.enVue(maintenant)
    const ouverte = !!s && s.debut <= maintenant && maintenant < s.fin
    const [general, assauts, quota] = await Promise.all([
      this.estGeneral(profileId),
      s ? this.deps.campagne.sesAssauts(profileId, s.id, minuitDe(maintenant)) : null,
      // Le renfort et les achats ne se lisent que la saison ouverte : close, plus rien ne part.
      ouverte ? this.quotaDe(profileId, maintenant) : { renfort: false, achetes: 0 },
    ])
    if (!s || !assauts) return { ...VUE_SANS_SAISON, maintenant, moi: profileId, general, plaque: null }
    const { enCours, duJour: faits } = assauts
    const parJour = assautsPermis(quota.renfort, quota.achetes)
    // Plus rien à lancer sans payer, et pas d'assaut en route : la fiche ne propose que l'achat, et dit ce qui manque.
    const solde = ouverte && this.deps.achats && faits >= parJour && !enCours?.question ? await this.deps.achats.soldeDe(profileId, jourDe(maintenant)).catch(() => undefined) : undefined
    // Close, la carte se fige à sa dernière minute (`etatDe` s'arrête à sa fin), et sa plaque est la sienne.
    const etat = await this.etatDe(s, maintenant)
    if (ouverte) this.distribuer(s, etat)
    const aujourdhui = jourDe(maintenant)
    const demain = jourAvant(aujourdhui, -1)
    const appels = this.appels.get(s.id) ?? []
    return {
      maintenant,
      moi: profileId,
      saison: { id: s.id, debut: s.debut, fin: s.fin, ...jourDeLaSaison(s, maintenant) },
      ouverte,
      tutorielVu: this.tutoriels.has(`${s.id}|${profileId}`),
      territoires: await this.territoiresVus(etat, appelsDuJour(appels, aujourdhui), profileId),
      liberes: etat.liberes,
      vaisseauOuvert: etat.vaisseauOuvert,
      vaisseauTombe: etat.vaisseauTombe,
      butin: PALIERS_DU_BUTIN.map(p => ({ objet: p.objet, le: etat.butin.find(b => b.objet === p.objet)?.le ?? null })),
      sesAssauts: etat.assautsDe.get(profileId) ?? 0,
      aAide: aAide(etat, profileId),
      assautsDuJour: { faits, parJour, renfort: quota.renfort, achetes: quota.achetes, prix: PRIX_D_UN_ASSAUT, ...(solde !== undefined && { solde }) },
      enCours,
      general,
      appelsDeDemain: appelsDuJour(appels, demain).map(a => a.territoire),
      plaque: !ouverte && close?.id === s.id && close.plaque ? await this.plaqueVue(close.plaque, etat, profileId) : null,
    }
  }

  /**
   * La plaque d'une saison close, ses noms posés : les héros de chaque
   * catégorie tirés du pli figé à sa fin, à leur rang partagé (invariant 15),
   * un masqué écarté sauf pour lui-même ; qui a ouvert le vaisseau-mère, qui
   * l'a abattu — « Un résistant » s'il est masqué, comme à la chronique.
   */
  private async plaqueVue(plaque: PlaqueDeLaSaison, etat: EtatDeLaSaison, moi: string): Promise<PlaqueVue> {
    const masque = this.masquePour(moi)
    const valeurs = CATEGORIES_DE_HEROS.map(c => [c.cle, new Map([...etat.parts].map(([qui, p]) => [qui, valeurDuHeros(c.cle, p)] as const))] as const)
    // Les ex æquo se rangent sur le nom affiché (`classer`) : on lit tous ceux qui atteignent la valeur du troisième.
    const ids = new Set<string>()
    for (const [, v] of valeurs) {
      const tete = tableauDHonneur(v, id => id, masque, Infinity)
      const seuil = tete[HEROS_DE_LA_PLAQUE - 1]?.valeur ?? 0
      for (const l of tete) if (l.valeur >= seuil) ids.add(l.id)
    }
    const { ouvertPar, tombePar } = vaisseauDeLaSaison(etat)
    if (ouvertPar) ids.add(ouvertPar)
    if (tombePar) ids.add(tombePar)
    const vu = await this.resistantsDe(ids, moi, etat.parts.keys())
    return {
      ...plaque,
      heros: valeurs.flatMap(([cle, v]) => {
        const classes = tableauDHonneur(v, id => vu(id).prenom, masque, Infinity)
        const montres = classes.slice(0, HEROS_DE_LA_PLAQUE)
        const dernier = montres[montres.length - 1]
        if (!dernier) return []
        return [
          {
            cle,
            lignes: montres.map(l => ({ resistant: vu(l.id), valeur: l.valeur, rang: l.rang })),
            exAequo: classes.slice(HEROS_DE_LA_PLAQUE).filter(l => l.rang === dernier.rang).length,
          },
        ]
      }),
      ouvertPar: ouvertPar ? vu(ouvertPar) : null,
      tombePar: tombePar ? vu(tombePar) : null,
      resistants: etat.parts.size,
    }
  }

  /** Masqué pour celui qui regarde : tout autre que lui-même. */
  private masquePour(moi: string | null): (id: string) => boolean {
    return id => id !== moi && !!this.deps.masque?.(id)
  }

  /**
   * Ceux que la page nomme, gardés dix minutes (`RESISTANTS_GARDES_MS`) :
   * seuls les autres se lisent, d'un aller-retour. Les homonymes s'y marquent
   * à l'affichage (invariant 17), dans l'ordre d'arrivée de la saison
   * (`ordre` : le premier assaut de chacun) — la même marque sur toute la
   * page, qu'il soit nommé au tableau d'honneur, à une brèche ou au Général.
   */
  private async resistantsDe(ids: ReadonlySet<string>, moi: string | null, ordre: Iterable<string> = []): Promise<(id: string) => ResistantVu> {
    const maintenant = this.maintenant()
    const aLire = [...ids].filter(id => {
      const garde = this.resistantsLus.get(id)
      return !garde || maintenant - garde.le >= RESISTANTS_GARDES_MS || maintenant < garde.le
    })
    if (aLire.length > 0) {
      const lus = await this.deps.resistants(aLire)
      for (const id of aLire) this.resistantsLus.set(id, { vu: lus.get(id) ?? null, le: maintenant })
    }
    const masque = this.masquePour(moi)
    const nommes = new Set([...ordre].filter(id => ids.has(id)))
    for (const id of ids) nommes.add(id)
    const marques = nomsAffiches(
      [...nommes].flatMap(id => {
        const v = this.resistantsLus.get(id)?.vu
        return v && !masque(id) ? [{ id, name: v.prenom, avatar: v.avatar, legendaire: v.legendaire }] : []
      }),
    )
    return id => {
      const v = this.resistantsLus.get(id)?.vu
      // Un profil effacé depuis, ou masqué pour qui regarde : ses coups restent sur la carte, son nom non.
      if (!v || masque(id)) return { id, prenom: 'Un résistant', avatar: '👤' }
      return { id, ...v, prenom: marques.get(id) ?? v.prenom }
    }
  }

  /**
   * La carte telle que la page la reçoit — un seul territoire, pour la
   * réponse d'un assaut —, pour `moi` : un masqué s'y voit, les autres ne le
   * voient pas.
   */
  private async territoiresVus(etat: EtatDeLaSaison, appeles: readonly AppelDuJour[], moi: string | null, seul?: string): Promise<TerritoireVu[]> {
    const montres = seul ? TERRITOIRES.filter(x => x.cle === seul) : TERRITOIRES
    const masque = this.masquePour(moi)
    const ids = new Set<string>()
    // Le tableau d'honneur se range sur le nom affiché à valeur égale (`classer`), qu'on ne connaît qu'une fois les
    // profils lus : on lit donc tous ceux qui atteignent la valeur du cinquième — des ex æquo à la cinquième place,
    // départagés par le nom, en écarteraient un qu'on n'aurait pas lu.
    const reprises = new Map<string, Map<string, number>>()
    const siennes = new Map<string, { repris: number; rang: number }>()
    for (const x of montres) {
      const e = etat.territoires.get(x.cle)!
      if (e.libere) ids.add(e.libere.dernier)
      for (const r of e.escouade?.reussis ?? []) ids.add(r)
      const sur = new Map([...(etat.reprisSur.get(x.cle) ?? [])].map(([qui, n]) => [qui, repriseMontree(n)] as const))
      reprises.set(x.cle, sur)
      const tete = tableauDHonneur(sur, id => id, masque, Infinity)
      const seuil = tete[HONNEURS_MONTRES - 1]?.valeur ?? 0
      for (const l of tete) if (l.valeur >= seuil) ids.add(l.id)
      const lui = moi ? tete.find(l => l.id === moi) : undefined
      if (lui) siennes.set(x.cle, { repris: lui.valeur, rang: lui.rang })
    }
    for (const b of etat.breches) if (!seul || b.territoire === seul) ids.add(b.par)
    for (const a of appeles) if (!seul || a.territoire === seul) ids.add(a.general)
    const vu = await this.resistantsDe(ids, moi, etat.parts.keys())
    return montres.map(x => {
      const e = etat.territoires.get(x.cle)!
      const appel = appeles.find(a => a.territoire === x.cle)
      const sur = reprises.get(x.cle)!
      return {
        cle: x.cle,
        emprise: Math.ceil(e.emprise),
        max: e.max,
        auFront: e.auFront,
        libere: e.libere ? { le: e.libere.le, dernier: vu(e.libere.dernier), par: e.libere.par.length } : null,
        escouade: e.escouade ? { echeance: e.escouade.echeance, reussis: e.escouade.reussis.map(vu), enAttente: Math.round(e.escouade.enAttente) } : null,
        resistantsDuJour: e.resistantsDuJour.length,
        appele: !!appel,
        appelePar: appel ? vu(appel.general) : null,
        honneurs: tableauDHonneur(sur, id => vu(id).prenom, masque, HONNEURS_MONTRES).map(l => ({ resistant: vu(l.id), repris: l.valeur, rang: l.rang })),
        contributeurs: [...sur.values()].filter(n => n > 0).length,
        sienne: siennes.get(x.cle) ?? null,
        breches: etat.breches.filter(b => b.territoire === x.cle).map(b => ({ front: b.front, jusqua: b.jusqua, par: vu(b.par) })),
        toucheLe: e.toucheLe,
      }
    })
  }

  /**
   * La chronique de la saison en vue, ses résistants nommés — un masqué « Un
   * résistant » pour les autres, comme sur la carte —, du plus récent au plus
   * ancien. Null hors de ses jours. Rien ne se lit en base que les profils
   * qu'elle nomme et que la carte n'a pas lus depuis dix minutes.
   */
  async chronique(profileId: string): Promise<ChroniqueDeLaSaison | null> {
    const maintenant = this.maintenant()
    const s = this.enVue(maintenant)
    if (!s) return null
    const etat = await this.etatDe(s, maintenant)
    const ids = new Set<string>()
    for (const e of etat.evenements) {
      if ('qui' in e) ids.add(e.qui)
      if (e.sorte === 'escouade') for (const q of e.quis) ids.add(q)
    }
    const vu = await this.resistantsDe(ids, profileId, etat.parts.keys())
    const evenements: EvenementVu[] = etat.evenements.map(e => {
      switch (e.sorte) {
        case 'escouade':
          return { ...e, quis: e.quis.map(vu) }
        case 'coup-du-jour':
          return { ...e, qui: vu(e.qui), repris: repriseMontree(e.repris) }
        case 'liberation':
        case 'breche':
        case 'appel':
          return { ...e, qui: vu(e.qui) }
        default:
          return e
      }
    })
    return { maintenant, moi: profileId, evenements: evenements.reverse() }
  }

  /**
   * Les héros de la saison en vue : sa part, puis chaque catégorie
   * (`CATEGORIES_DE_HEROS`) parmi tous et parmi ses amis, à leur rang
   * partagé (invariant 15) — un masqué n'y prend pas de place, sauf pour
   * lui-même. Null hors de ses jours. Ses amis se lisent de front avec la
   * carte ; une lecture qui tombe ne coûte que leur classement.
   */
  async heros(profileId: string): Promise<HerosDeLaSaison | null> {
    const maintenant = this.maintenant()
    const s = this.enVue(maintenant)
    if (!s) return null
    const [etat, amisLus] = await Promise.all([this.etatDe(s, maintenant), this.deps.amisDe ? this.deps.amisDe(profileId).catch((): string[] => []) : Promise.resolve([] as string[])])
    const masque = this.masquePour(profileId)
    const amis = new Set([...amisLus, profileId])
    const valeurs = new Map(CATEGORIES_DE_HEROS.map(c => [c.cle, new Map([...etat.parts].map(([qui, p]) => [qui, valeurDuHeros(c.cle, p)] as const))] as const))
    const parmiSesAmis = (v: ReadonlyMap<string, number>) => new Map([...v].filter(([qui]) => amis.has(qui)))
    // Les noms départagent l'ordre d'affichage des ex æquo (`classer`), et ne se connaissent qu'une fois les profils lus :
    // on lit tous ceux qui atteignent la valeur du dixième, parmi tous et parmi ses amis — et lui.
    const ids = new Set<string>([profileId])
    const aLire = (v: ReadonlyMap<string, number>) => {
      const tete = tableauDHonneur(v, id => id, masque, Infinity)
      const seuil = tete[HEROS_MONTRES - 1]?.valeur ?? 0
      for (const l of tete) if (l.valeur >= seuil) ids.add(l.id)
    }
    for (const v of valeurs.values()) {
      aLire(v)
      aLire(parmiSesAmis(v))
    }
    const vu = await this.resistantsDe(ids, profileId, etat.parts.keys())
    const nom = (id: string) => vu(id).prenom
    const lignes = (v: ReadonlyMap<string, number>) => tableauDHonneur(v, nom, masque, HEROS_MONTRES).map(l => ({ resistant: vu(l.id), valeur: l.valeur, rang: l.rang }))
    const rangDe = (v: ReadonlyMap<string, number>) => tableauDHonneur(v, id => id, masque, Infinity).find(l => l.id === profileId)
    const sienne = etat.parts.get(profileId)
    return {
      moi: profileId,
      toi: vu(profileId),
      part: sienne ? { ...sienne, repris: repriseMontree(sienne.repris), territoires: [...sienne.territoires] } : null,
      resistants: etat.parts.size,
      aDesAmis: amisLus.length > 0,
      categories: CATEGORIES_DE_HEROS.map(c => {
        const v = valeurs.get(c.cle)!
        const lui = rangDe(v)
        const entreAmis = rangDe(parmiSesAmis(v))
        // Ce que la page ne montre pas se compte comme ce qu'elle montre : sans les masqués, sauf lui pour lui-même. Le rang
        // ne dépend que des valeurs : celui du dixième, lu sur le tableau entier, est celui que la page montre.
        const classes = (w: ReadonlyMap<string, number>) => [...w].filter(([id, n]) => n > 0 && !masque(id)).length
        const aLaDerniere = (w: ReadonlyMap<string, number>) => aLaPlaceDuDernier(tableauDHonneur(w, id => id, masque, Infinity), HEROS_MONTRES)
        return {
          cle: c.cle,
          tous: lignes(v),
          amis: lignes(parmiSesAmis(v)),
          moi: lui && entreAmis ? { valeur: lui.valeur, rang: lui.rang, rangParmiSesAmis: entreAmis.rang } : null,
          combien: { tous: classes(v), amis: classes(parmiSesAmis(v)), derniers: { tous: aLaDerniere(v), amis: aLaDerniere(parmiSesAmis(v)) } },
        }
      }),
    }
  }

  /**
   * Un assaut : la saison tourne, le territoire est au front, le front est
   * l'un des siens. Le départ, ses trois par jour et l'assaut laissé en route,
   * la campagne les juge sous son verrou.
   */
  /** Le refus d'un geste hors saison : la saison close se montre encore trois jours, elle ne se dit pas « pas commencée ». */
  private refusHorsSaison(maintenant: number, apres: string): Error {
    return new Error(this.enVue(maintenant) ? 'La saison est finie : rendez-vous à la prochaine' : `L’Invasion n’a pas commencé : ${apres}`)
  }

  /**
   * `achat` : il achète cet assaut (`PRIX_D_UN_ASSAUT`) — la fiche ne le
   * propose qu'une fois ses assauts du jour faits, renfort compris, et le
   * serveur le refuse s'il en reste un à lancer sans payer. Sans `achat`, ses
   * assauts du jour : trois, le renfort, ceux qu'il a déjà achetés.
   */
  async commencer(profileId: string, cle: unknown, front: unknown, achat?: unknown): Promise<AssautVu> {
    const maintenant = this.maintenant()
    const s = this.enCours(maintenant)
    if (!s) throw this.refusHorsSaison(maintenant, 'reviens à l’ouverture de la saison')
    const x = territoire(cle)
    if (!x) throw new Error('Ce territoire n’existe pas')
    if (typeof front !== 'string' || !x.fronts.includes(front)) throw new Error('Ce front n’est pas sur ce territoire')
    const etat = await this.etatDe(s, maintenant)
    const e = etat.territoires.get(x.cle)!
    // L'assaut laissé sur ce front se reprend, même si le territoire est tombé depuis : ce qu'il reste à répondre paie encore.
    const enCours = await this.deps.campagne.assautEnCours(profileId, s.id)
    const reprise = enCours?.territoire === x.cle && enCours.front === front
    if (!reprise) {
      if (e.libere) throw new Error(`${x.nom} est déjà libre : choisis un autre territoire`)
      if (!e.auFront) throw new Error(x.cle === VAISSEAU ? 'Le vaisseau-mère s’ouvre quand vingt territoires sont libres' : `${x.nom} n’est pas encore au front : libère d’abord un de ses voisins`)
    }
    const demande = { saison: s.id, territoire: x.cle, front, regle: regleDeLAnneau(x.anneau), depuisMinuit: minuitDe(maintenant) }
    if (achat !== true) {
      const { renfort, achetes } = await this.quotaDe(profileId, maintenant)
      return this.deps.campagne.commencerUnAssaut(profileId, { ...demande, parJour: assautsPermis(renfort, achetes) })
    }
    const achats = this.deps.achats
    if (!achats) throw new Error('Les assauts ne s’achètent pas ici')
    // Sous le verrou des achats : le solde, puis le quota relu — un achat parti juste avant compte déjà —, puis l'assaut
    // et son achat d'un seul lot. Ce que la campagne refuse (un assaut gratuit qui reste, un autre en route) ne coûte rien.
    return achats.acheterUnAssaut(profileId, { saison: s.id, prix: PRIX_D_UN_ASSAUT, jour: jourDe(maintenant), quand: maintenant }, async ecriture => {
      const { renfort, achetes } = await this.quotaDe(profileId, maintenant)
      return this.deps.campagne.commencerUnAssaut(profileId, { ...demande, parJour: assautsPermis(renfort, achetes) + 1, achat: ecriture })
    })
  }

  /**
   * Une réponse d'assaut, et le territoire tel qu'elle l'a laissé : la barre
   * baisse pendant l'assaut. À sa fin, ce qu'il a repris, poste par poste.
   */
  async repondre(profileId: string, id: string, index: number, choix: unknown): Promise<ReponseDAssautALaCarte> {
    const reponse = await this.deps.campagne.repondreALAssaut(profileId, id, index, choix)
    const s = this.saisons.get(reponse.assaut.saison)
    if (!s) return reponse
    const maintenant = this.maintenant()
    const etat = await this.etatDe(s, maintenant)
    const [vu] = await this.territoiresVus(etat, appelsDuJour(this.appels.get(s.id) ?? [], jourDe(maintenant)), profileId, reponse.assaut.territoire)
    const detail = reponse.assaut.finie ? etat.parAssaut.get(id) : undefined
    // Son cinquième assaut, ou un palier que sa dernière réponse a fait passer : le butin à qui a aidé.
    if (reponse.assaut.finie) this.distribuer(s, etat)
    return { ...reponse, ...(vu && { territoire: vu }), ...(detail && { detail: { ...detail } }) }
  }

  /**
   * Les appels d'un Général pour demain : un ou deux territoires encore
   * envahis. Deux par jour en tout, tous Généraux ensemble : les deux
   * premiers posés valent, un appel de plus se refuse.
   */
  async appeler(profileId: string, territoires: unknown): Promise<VueDeLInvasion> {
    const maintenant = this.maintenant()
    const s = this.enCours(maintenant)
    if (!s) throw this.refusHorsSaison(maintenant, 'les appels attendent l’ouverture de la saison')
    if (!(await this.estGeneral(profileId))) throw new Error('Seuls les Généraux appellent : il faut tenir les douze maîtres des sentiers')
    const voulus = Array.isArray(territoires) ? [...new Set(territoires.filter((t): t is string => typeof t === 'string'))] : []
    if (voulus.length === 0) throw new Error('Choisis un ou deux territoires')
    const demain = jourAvant(jourDe(maintenant), -1)
    if (demain >= jourDe(s.fin)) throw new Error('La saison finit cette nuit : plus d’appel à poser')
    const deja = appelsDuJour(this.appels.get(s.id) ?? [], demain).map(a => a.territoire)
    const etat = await this.etatDe(s, maintenant)
    const neufs = voulus.filter(t => !deja.includes(t))
    for (const t of neufs) {
      const x = territoire(t)
      if (!x) throw new Error('Ce territoire n’existe pas')
      if (etat.territoires.get(x.cle)?.libere) throw new Error(`${x.nom} est déjà libre : appelle ailleurs`)
    }
    if (deja.length + neufs.length > APPELS_PAR_JOUR) throw new Error(deja.length >= APPELS_PAR_JOUR ? 'Les deux appels de demain sont déjà posés' : 'Un seul appel reste pour demain')
    if (neufs.length > 0) {
      await this.client.batch(
        neufs.map(t => ({ sql: 'INSERT INTO invasion_appels (saison, jour, territoire, general, pose_le) VALUES (?, ?, ?, ?, ?) ON CONFLICT DO NOTHING', args: [s.id, demain, t, profileId, maintenant] })),
        'write',
      )
      for (const t of neufs) this.ajouterLAppel(s.id, { jour: demain, territoire: t, general: profileId, pose: maintenant })
    }
    return this.vueDuJoueur(profileId)
  }

  // ── Le QG ──────────────────────────────────────────────────────────────

  async pageDuQg(): Promise<PageDeLInvasionAuQg> {
    const maintenant = this.maintenant()
    await this.derniereClose(maintenant)
    const saisons: SaisonAuQg[] = []
    for (const s of this.vivantes()) {
      const etat: SaisonAuQg['etat'] = maintenant < s.debut ? 'a-venir' : maintenant < s.fin ? 'en-cours' : 'close'
      const carte = etat === 'a-venir' ? null : await this.etatDe(s, maintenant)
      saisons.push({
        id: s.id,
        debut: s.debut,
        fin: s.fin,
        jour: s.jour,
        jours: s.jours,
        emprise: empriseComplete(s.emprise),
        etat,
        liberes: carte?.liberes ?? 0,
        resistants: carte?.assautsDe.size ?? 0,
        assauts: carte ? [...carte.assautsDe.values()].reduce((n, k) => n + k, 0) : 0,
        plaque: s.plaque,
      })
    }
    return { aujourdhui: jourDe(maintenant), saisons, empriseDOffice: { ...EMPRISE_PAR_ANNEAU } }
  }

  /**
   * Programmer une saison, ou la régler. Avant son début, tout se change ;
   * pendant, seule l'emprise d'un anneau que le front n'a pas encore atteint
   * — un territoire libéré ne se perd jamais (`docs/reference/baremes.md`).
   * Deux saisons ne se chevauchent pas.
   */
  async programmer(demande: Partial<DemandeDeSaison>): Promise<SaisonAuQg> {
    const maintenant = this.maintenant()
    if (!jourValide(demande.jour)) throw new Error('Choisis le premier jour de la saison')
    const jours = Number(demande.jours)
    if (!Number.isInteger(jours) || jours < 1 || jours > JOURS_D_UNE_SAISON_MAX) throw new Error(`Une saison dure de 1 à ${JOURS_D_UNE_SAISON_MAX} jours`)
    const avant = demande.id !== undefined ? this.saisons.get(String(demande.id)) : undefined
    if (demande.id !== undefined && (!avant || avant.retireLe !== null)) throw new Error('Cette saison est introuvable')
    // Ce que le QG n'envoie pas garde ce que la saison avait : réglée, elle ne retombe pas sur l'emprise d'office.
    const emprise = lireLEmprise(demande.emprise, avant?.emprise)
    if (avant && avant.fin <= maintenant) throw new Error('Cette saison est close : elle ne se règle plus')
    const commencee = !!avant && avant.debut <= maintenant
    // Commencée, elle garde son départ — à minuit, ou à l'instant où on l'a lancée ; lancée maintenant, elle part à l'instant.
    const deSuite = !commencee && demande.maintenant === true
    const debut = commencee ? avant.debut : deSuite ? maintenant : minuitDuJour(demande.jour)
    const fin = minuitDuJour(jourAvant(demande.jour, -jours))
    if (commencee) {
      if (avant.jour !== demande.jour || avant.jours !== jours) throw new Error('La saison a commencé : ses dates ne bougent plus')
      const etat = await this.etatDe(avant, maintenant)
      for (const anneau of ANNEAUX) {
        if ((emprise[anneau] ?? EMPRISE_PAR_ANNEAU[anneau]) === (avant.emprise[anneau] ?? EMPRISE_PAR_ANNEAU[anneau])) continue
        const atteint = TERRITOIRES.some(x => x.anneau === anneau && (etat.territoires.get(x.cle)?.auFront || etat.territoires.get(x.cle)?.libere))
        if (atteint) throw new Error(`Le front a atteint l’anneau ${anneau} : son emprise ne bouge plus`)
      }
    } else if (deSuite) {
      if (demande.jour !== jourDe(maintenant)) throw new Error('Une saison lancée maintenant commence aujourd’hui')
    } else if (debut <= maintenant) {
      throw new Error('Une saison commence au plus tôt demain — ou lance-la maintenant')
    }
    for (const autre of this.vivantes()) {
      if (autre.id !== avant?.id && autre.debut < fin && debut < autre.fin) throw new Error('Une autre saison tombe sur ces jours')
    }
    const s: SaisonRec = avant
      ? { ...avant, jour: demande.jour, jours, debut, fin, emprise, modifieLe: maintenant }
      : { id: randomUUID(), jour: demande.jour, jours, debut, fin, emprise, creeLe: maintenant, modifieLe: maintenant, retireLe: null, plaque: null }
    await this.client.execute({
      sql: `INSERT INTO invasion_saisons (id, jour, jours, debut, fin, emprise, cree_le, modifie_le, retire_le, plaque) VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL, NULL)
            ON CONFLICT(id) DO UPDATE SET jour = excluded.jour, jours = excluded.jours, debut = excluded.debut, fin = excluded.fin, emprise = excluded.emprise, modifie_le = excluded.modifie_le`,
      args: [s.id, s.jour, s.jours, s.debut, s.fin, JSON.stringify(s.emprise), s.creeLe, s.modifieLe],
    })
    this.saisons.set(s.id, s)
    this.carte = null
    const page = await this.pageDuQg()
    return page.saisons.find(x => x.id === s.id)!
  }

  /**
   * Arrêter une saison en cours : elle se ferme à l'instant, pour tous — un
   * essai de préproduction qu'on referme, ou une saison qu'on veut finir.
   * Ce qui est joué reste : la carte se fige où elle en est, sa plaque
   * s'écrit à la première demande d'après, et le butin déjà rangé ne se
   * reprend pas. Rien ne la rouvre.
   */
  async arreter(id: string): Promise<SaisonRec | null> {
    const s = this.saisons.get(id)
    if (!s || s.retireLe !== null) return null
    const maintenant = this.maintenant()
    if (s.debut > maintenant) throw new Error('Cette saison n’a pas commencé : retire-la plutôt')
    if (s.fin <= maintenant) throw new Error('Cette saison est déjà close')
    // Ses jours sont ceux qu'elle a vécus, aujourd'hui compris.
    let jours = 1
    for (let j = s.jour; j < jourDe(maintenant); j = jourAvant(j, -1)) jours += 1
    await this.client.execute({ sql: 'UPDATE invasion_saisons SET fin = ?, jours = ?, modifie_le = ? WHERE id = ?', args: [maintenant, jours, maintenant, id] })
    Object.assign(s, { fin: maintenant, jours, modifieLe: maintenant })
    this.carte = null
    return s
  }

  /** Retirer une saison avant son début ; commencée, elle va au bout. */
  async retirer(id: string): Promise<SaisonAuQg | null> {
    const s = this.saisons.get(id)
    if (!s || s.retireLe !== null) return null
    const maintenant = this.maintenant()
    if (s.debut <= maintenant) throw new Error('La saison a commencé : elle va au bout')
    await this.client.execute({ sql: 'UPDATE invasion_saisons SET retire_le = ? WHERE id = ?', args: [maintenant, id] })
    s.retireLe = maintenant
    return { id: s.id, debut: s.debut, fin: s.fin, jour: s.jour, jours: s.jours, emprise: empriseComplete(s.emprise), etat: 'a-venir', liberes: 0, resistants: 0, assauts: 0, plaque: null }
  }
}

const VUE_SANS_SAISON: Omit<VueDeLInvasion, 'maintenant' | 'moi' | 'general' | 'plaque'> = {
  saison: null,
  ouverte: false,
  tutorielVu: false,
  territoires: [],
  liberes: 0,
  vaisseauOuvert: false,
  vaisseauTombe: false,
  butin: PALIERS_DU_BUTIN.map(p => ({ objet: p.objet, le: null })),
  sesAssauts: 0,
  aAide: false,
  assautsDuJour: { faits: 0, parJour: ASSAUTS_PAR_JOUR, renfort: false, achetes: 0, prix: PRIX_D_UN_ASSAUT },
  enCours: null,
  appelsDeDemain: [],
}

/** Un appel qui vaut un jour : son territoire, et le Général qui l'a posé — la page dit son nom. */
interface AppelDuJour {
  territoire: string
  general: string
}

/** Les appels d'un jour : les deux premiers posés. */
function appelsDuJour(appels: readonly AppelLu[], jour: string): AppelDuJour[] {
  return appels
    .filter(a => a.jour === jour)
    .sort((a, b) => a.pose - b.pose)
    .slice(0, APPELS_PAR_JOUR)
    .map(a => ({ territoire: a.territoire, general: a.general }))
}

/** Le minuit de Paris qui ouvre un jour : lu dans le jour lui-même, à midi de Greenwich, toujours ce jour-là à Paris. */
function minuitDuJour(jour: string): number {
  const [a, m, j] = jour.split('-').map(Number)
  return minuitDe(Date.UTC(a, m - 1, j, 12))
}

/**
 * L'emprise que le QG envoie : un entier de 1 à 100 000 par anneau, ou rien —
 * celle d'office. Rendue entière, chaque anneau écrit : une saison garde
 * l'emprise de sa programmation, et un `EMPRISE_PAR_ANNEAU` recalibré dans le
 * code ne change pas celle qui tourne — relue dans le pli, plus haute, elle
 * défaisait des libérations.
 */
function lireLEmprise(brut: unknown, avant?: EmpriseDesAnneaux): Record<Anneau, number> {
  const lue = empriseComplete(avant ?? {})
  if (!brut || typeof brut !== 'object') return lue
  for (const anneau of ANNEAUX) {
    const v = (brut as Record<string, unknown>)[anneau]
    if (v === undefined || v === null || v === '') continue
    const n = Number(v)
    if (!Number.isInteger(n) || n < 1 || n > 100_000) throw new Error(`L’emprise de l’anneau ${anneau} va de 1 à 100 000`)
    lue[anneau] = n
  }
  return lue
}

const empriseComplete = (e: EmpriseDesAnneaux): Record<Anneau, number> =>
  Object.fromEntries(ANNEAUX.map(a => [a, e[a] ?? EMPRISE_PAR_ANNEAU[a]])) as Record<Anneau, number>

/** Ce que dit la plaque d'une saison close : jusqu'où le front est allé. */
function plaqueDe(saison: string, etat: EtatDeLaSaison): PlaqueDeLaSaison {
  let dernier: { cle: string; le: number } | null = null
  let auBord: { cle: string; part: number } | null = null
  for (const e of etat.territoires.values()) {
    if (e.libere && (!dernier || e.libere.le > dernier.le)) dernier = { cle: e.cle, le: e.libere.le }
    if (e.auFront && (!auBord || e.emprise / e.max < auBord.part)) auBord = { cle: e.cle, part: e.emprise / e.max }
  }
  return { saison, liberes: etat.liberes, vaisseauTombe: etat.vaisseauTombe, dernier: dernier?.cle ?? null, auBord: auBord?.cle ?? null }
}

function saisonDe(r: Record<string, unknown>): SaisonRec {
  let emprise: EmpriseDesAnneaux = {}
  let plaque: PlaqueDeLaSaison | null = null
  try {
    emprise = lireLEmprise(JSON.parse(String(r.emprise)))
  } catch {
    emprise = {}
  }
  try {
    plaque = typeof r.plaque === 'string' ? (JSON.parse(r.plaque) as PlaqueDeLaSaison) : null
  } catch {
    plaque = null
  }
  return {
    id: String(r.id),
    jour: String(r.jour),
    jours: Number(r.jours),
    debut: Number(r.debut),
    fin: Number(r.fin),
    emprise,
    creeLe: Number(r.cree_le),
    modifieLe: Number(r.modifie_le),
    retireLe: r.retire_le === null || r.retire_le === undefined ? null : Number(r.retire_le),
    plaque,
  }
}
