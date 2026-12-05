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
import { createHash, randomUUID } from 'node:crypto'
import type { Client, InStatement, Row } from '@libsql/client'
import { FICHES_OUVERTES, MOULES_OUVERTS, REGLES_DU_PUITS, ficheOuverte, type Corde } from '../../../shared/puits/catalogue'
import { TROP_DE_COUPS, bilanDe, compteurDe, resteDit } from '../../../shared/puits/dire'
import { CHUTE_DE_L_ATELIER, alea, chuteDe, chuteHorsDUneCorde, compteDe, entier, etoilesDe, genreFini, graineDe, melanger, niveauDuPalier, peutDescendre, niveauxDuPalier, parmi, rejouer, sorteDeCorde, sortesDuPalier, tasser, verifier, type Fiche, type Geste, type MouleQuelconque, type Niveau, type Rejeu, type Report, type SecretQuelconque, type Verdict } from '../../../shared/puits/socle'
import { FICHES_A_SECRET, MOULES_A_SECRET, NOMS_QUITTES_DES_SECRETS, empreinteDuNom } from './secretsDuPuits'
import { cleDUneReponse, estJuste, telleQueLaPartieLaJuge, type FicheDeDevinette } from './secretsDuPuits/devinette'
import { tronquer } from '../../../shared/avatars'
import { jourDe, type PalierTombe } from '../../../shared/jour'
import type { DivinDescendu } from '../../../shared/divins'
import { divinsDuPuits, estUnDivin, raconter } from './divins'
import { CHANCE_ECLAT_DU_PUITS } from '../../../shared/profil'
import {
  AUCUN_COMPTE,
  ENIGMES_TIREES_PAYEES_PAR_JOUR,
  CORDES_SANS_FILET,
  DEFAITES_DE_L_ENTETE,
  EXPLOIT_DE_L_ENTETE,
  EXPLOIT_DES_GENRES,
  EXPLOIT_DU_CHAT,
  EXPLOIT_DU_LIVRE,
  EXPLOIT_DU_PREMIER_REGARD,
  EXPLOIT_SANS_FILET,
  LANGUES_AU_CHAT_DU_CHAT,
  NIVEAU_DU_PREMIER_REGARD,
  NIVEAU_DU_VIRTUOSE,
  apresLaSolution,
  apresUnePartie,
  comptesRelus,
  confettisDuPuits,
  etoilesPayees,
  filetApres,
  enigmesQuiNourrissent,
  livreReferme,
  statsDuPuits,
  xpDuPuits,
  type ComptesDuPuits,
  type GainsDuPuits,
  type ResumeDuPuits,
  type StatsDuPuits,
} from '../../../shared/puits/gains'
import {
  AUCUN_POUCE,
  AUCUNE_PARTIE,
  compter,
  issueLue,
  type ContesteeAuQg,
  type EcriteAuQg,
  type FamilleAuQg,
  type GenreAuQg,
  type PoucesAuQg,
  type ReponsesContesteesAuQg,
  type ReponseTrancheeAuQg,
} from '../../../shared/qgPuits'
import {
  CONTESTATIONS_PAR_JOUR,
  ENIGMES_EN_ROUTE_MAX,
  GESTES_MAX,
  type CordeDuSphinx,
  type EnigmeEnRoute,
  type EnigmeFaite,
  type EnigmeProposee,
  type FinDUnePartie,
  type IssueDesGestes,
  type MouleDuPuits,
  type OrigineDUnePartie,
  type PageDuPuits,
  type PartieDuPuits,
  type Pouce,
  type PuitsDAccueil,
  type ReponseContestee,
  type VueDuSecret,
} from '../../../shared/puits/vues'
import { prochainPalier } from '../../../shared/puits/prochain'
import type { PartieDuPuitsLue } from '../../../shared/qgModes'

/**
 * Les tables du puits, posées dans le premier lot du réveil de la campagne
 * (`CampagneStore.init`) comme celles du Cabinet : pas d'`init` à lui, donc
 * pas un aller-retour de plus avant que le port s'ouvre.
 *
 * L'index partiel ne tient que les parties en route — `ENIGMES_EN_ROUTE_MAX`
 * par profil au plus — : la page les lit par lui, sans jamais relire ses
 * parties finies.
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
  // La page du QG (`auQg`) : ses trente jours se lisent par la date de départ, et ses comptes de tout temps sans
  // toucher la table — chaque ligne y porte ses gestes, des centaines parfois. L'index tient tout ce qu'elle lit
  // (`COVERING INDEX`, `qg-charge.test.ts`) ; il ne bouge qu'au départ et à la fin d'une partie, jamais à un coup.
  'CREATE INDEX IF NOT EXISTS idx_puits_parties_qg ON puits_parties(commencee_le, issue, origine, etoiles, profile_id, corde)',
  // Le puits, sixième mode du QG (le 1er décembre 2026) : ses parties datées — qui, quand, son issue, sa fin — que le
  // poste de commande, les modes côte à côte, la mémoire et la fiche d'un joueur lisent avec les parties du jour et les
  // séries (`partiesDepuis`, `partiesEntre`), par leur date. Couvrant : `finie_le` n'est pas dans celui de la page, et sans
  // lui chaque partie relirait sa ligne et ses gestes. Pas d'index du profil en tête : sans statistiques, SQLite le
  // prenait pour compter les joueurs de la page (`COUNT(DISTINCT profile_id)`) et parcourait toutes les parties de tout
  // temps (`qg-charge.test.ts`) — la fiche d'un joueur lit ses trente jours par leur date, ceux de tous comptés.
  'CREATE INDEX IF NOT EXISTS idx_puits_parties_journal ON puits_parties(commencee_le, profile_id, issue, finie_le)',
  // Les missions du jour (`campagne.activiteDepuis`) : ses cordes résolues qui l'ont fait descendre, par sa date de fin.
  // Partiel et couvrant (`issue`, `chute` et `origine` y sont aussi : sans eux, SQLite relit la table pour les tester) — il
  // ne tient que les parties gagnées qui ont fait descendre —, pour que la ligne des missions ne lise jamais les gestes
  // (des centaines de lignes pesantes). `origine` y est depuis le 5 décembre 2026 : une énigme écrite de l'atelier fait
  // descendre aussi, et la mission ne veut qu'une vraie corde (`origine = 'puits'`). Il remplace celui d'avant, qui ne
  // la tenait pas — retiré ici même : deux index au même début, et SQLite sans statistiques choisit entre eux à l'aveugle.
  `CREATE INDEX IF NOT EXISTS idx_puits_parties_descentes ON puits_parties(profile_id, finie_le, issue, chute, origine) WHERE issue = 'gagnee' AND chute > 0`,
  'DROP INDEX IF EXISTS idx_puits_parties_resolues',
  // Ce qui se compte de son puits (`ComptesDuPuits`), une ligne courte par joueur : relue tout entière au réveil, dans le
  // lot de la campagne, pour que son solde, sa carte, ses trophées et le classement se lisent de mémoire. À part de
  // `puits_profils`, dont les énigmes faites pèsent cent fois plus — et née en table plutôt qu'en colonne : une colonne
  // venue après sa table n'existe pas encore dans le lot du réveil qui la lirait.
  `CREATE TABLE IF NOT EXISTS puits_comptes (
     profile_id TEXT PRIMARY KEY,
     profondeur INTEGER NOT NULL DEFAULT 0,
     comptes    TEXT NOT NULL DEFAULT '{}'
   )`,
  // « Ma réponse était juste ? » (le 29 novembre 2026) : une réponse qu'une devinette a refusée, contestée — une ligne
  // par réponse et par partie (`cle`, la réponse lue comme le Sphinx la juge), lue dans les gestes de la partie, jamais
  // sur la parole du téléphone. `issue` reste vide tant que le QG ne l'a pas tranchée.
  `CREATE TABLE IF NOT EXISTS puits_contestations (
     partie_id   TEXT NOT NULL,
     cle         TEXT NOT NULL,
     profile_id  TEXT NOT NULL,
     enigme      TEXT NOT NULL,
     reponse     TEXT NOT NULL,
     jour        TEXT NOT NULL,
     proposee_le INTEGER NOT NULL,
     issue       TEXT,
     traitee_le  INTEGER,
     PRIMARY KEY (partie_id, cle)
   )`,
  // Le plafond du jour se compte par lui, sans relire ses contestations d'avant.
  'CREATE INDEX IF NOT EXISTS idx_puits_contestations_profil ON puits_contestations(profile_id, jour)',
  // Celles qui attendent le QG, et elles seules : la page les compte par devinette sans toucher la table, le geste les relit.
  // `issue` y est, bien que toujours nulle : sans elle, SQLite relisait la table pour vérifier la condition de l'index.
  'CREATE INDEX IF NOT EXISTS idx_puits_contestations_a_relire ON puits_contestations(enigme, proposee_le, issue) WHERE issue IS NULL',
  // Les réponses que le QG a acceptées : justes pour les parties à venir, relues en mémoire au réveil (`lectureDesAcceptees`),
  // jamais au téléphone. À part des contestations : un profil supprimé emporte les siennes, pas ce qui est devenu juste.
  `CREATE TABLE IF NOT EXISTS puits_acceptees (
     enigme      TEXT NOT NULL,
     cle         TEXT NOT NULL,
     reponse     TEXT NOT NULL,
     acceptee_le INTEGER NOT NULL,
     PRIMARY KEY (enigme, cle)
   )`,
  // Le pouce d'un profil sur une énigme : une voix par énigme écrite (`enigme`, son nom de code), par genre pour une
  // énigme inventée (`enigme` vide) — il y en a sans fin. `pouce` : 1 levé, -1 baissé ; retiré, la ligne s'efface.
  `CREATE TABLE IF NOT EXISTS puits_avis (
     profile_id TEXT NOT NULL,
     moule      TEXT NOT NULL,
     enigme     TEXT NOT NULL,
     pouce      INTEGER NOT NULL,
     le         INTEGER NOT NULL,
     PRIMARY KEY (profile_id, moule, enigme)
   )`,
  // La page du QG les compte par énigme et par genre sans toucher la table.
  'CREATE INDEX IF NOT EXISTS idx_puits_avis_qg ON puits_avis(moule, enigme, pouce)',
]

/**
 * Ce que le puits demande au magasin des profils (`ProfileStore`), et rien de
 * plus : il n'en connaît ni les tables ni les règles.
 */
export interface ProfilsDuPuits {
  /** Sa ligne d'expérience du puits, réécrite entière : rejouer un crédit redonne la même somme. */
  ecrireXpDuPuits(profileId: string, xp: number): Promise<unknown>
  /** Ses trophées du puits, d'après ses statistiques ; ses exploits, chacun sous la partie qui l'a donné. Rend ce qui vient de tomber. */
  accorderLesTropheesDuPuits(profileId: string, sous: string, stats: StatsDuPuits, exploits: Readonly<Record<string, string>>, quand: number): Promise<{ recompenses: PalierTombe[]; legendaires: string[] }>
  /** Un tirage de l'Éclat, rangé sous `sous` : l'avatar où il tombe, ou rien. */
  tirerUnEclat(profileId: string, sous: string, chance: number): Promise<{ avatar: string } | null>
  /** Range ce qu'une partie fait descendre, sous elle (`ProfileStore.ranger`) : un Divin ne s'y range qu'une fois. Rend ce qui est neuf. */
  ranger(profileId: string, sous: string, cles: readonly string[], quand?: number): Promise<string[]>
  /** Le compagnon de sa niche, de mémoire (`ProfileStore.compagnonDeLaNicheDe`) : chaque énigme trouvée le nourrit. */
  compagnonDeLaNicheDe?(profileId: string): string | null
  /** Fait grandir le compagnon de sa niche, si ses énigmes l'ont mené plus loin (`ProfileStore.faireGrandir`). */
  faireGrandir?(profileId: string): Promise<boolean>
}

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
/** L'énigme qu'une corde désigne, ouverte ou à secret : au serveur seul, qui tient les deux. */
export function ficheDe(c: Corde): Fiche | null {
  const ouverte = ficheOuverte(c)
  if (ouverte) return ouverte
  if ('id' in c) return SECRETES.get(c.id) ?? null
  const m = MOULES_A_SECRET[c.moule]
  return m?.tirer ? m.tirer(c.graine, c.niveau) : null
}
/** Le moule à secret de cette clé, ou rien : c'est lui qui dit ce que le téléphone peut voir. */
const secretDe = (cle: string): SecretQuelconque | undefined => (Object.hasOwn(MOULES_A_SECRET, cle) ? MOULES_A_SECRET[cle] : undefined)

const ECRITES = new Map(FICHES.map(f => [f.id, f]))
/** Ce que les comptes lisent d'une énigme écrite : son niveau et son moule. */
const ecriteDe = (enigme: string) => ECRITES.get(enigme)
const socleDuMoule = (moule: string) => (Object.hasOwn(MOULES, moule) ? MOULES[moule]!.socle : undefined)
const NOMBRE_DE_GENRES = Object.keys(MOULES).length
/** Ce que le livre tient d'énigmes écrites, moule par moule : Le Livre refermé (`livreReferme`) les veut toutes, devinettes à part. */
const LIVRE: Readonly<Record<string, number>> = FICHES.reduce<Record<string, number>>((n, f) => ({ ...n, [f.moule]: (n[f.moule] ?? 0) + 1 }), {})
/** Les énigmes écrites de chaque genre, sous leur nom : celles qu'il faut avoir finies pour que le Sphinx y invente à l'atelier (`genreFini`). */
const ECRITES_DU_GENRE: ReadonlyMap<string, readonly string[]> = FICHES.reduce((par, f) => par.set(f.moule, [...(par.get(f.moule) ?? []), f.id]), new Map<string, string[]>())
/** Son Livre est-il fini dans ce genre ? Les énigmes écrites du genre, toutes résolues — trouvées ou apprises. */
const aFiniLeGenre = (moule: string, faites: LigneDuProfil['faites']): boolean => genreFini(ECRITES_DU_GENRE.get(moule) ?? [], faites)

/* ------------------------------------------------------------------ */
/* Les noms d'une énigme                                               */
/* ------------------------------------------------------------------ */

const cleOpaque = (id: string) => createHash('sha256').update(`puits|${id}`).digest('hex').slice(0, 12)
const CLES = new Map(FICHES_A_SECRET.map(f => [f.id, cleOpaque(f.id)]))
const PAR_LEUR_CLE = new Map([...CLES].map(([id, cle]) => [cle, id]))

/**
 * Le nom sous lequel le téléphone connaît une énigme. Une énigme à livre ouvert garde le sien : sa fiche, nom compris,
 * est déjà dans le paquet du téléphone (`ficheOuverte`). Une énigme à secret part sous une clé opaque tirée de son nom,
 * et son nom ne quitte plus le serveur : treize devinettes nommées « auteur-année-réponse » donnaient la leur dans la
 * réponse de la page (le 29 novembre 2026), et la clé garde le secret même d'un nom mal choisi plus tard. La même sur
 * chaque serveur et à chaque démarrage : la page la renvoie telle quelle, et un brouillon s'y range.
 */
export function nomAuTelephone(f: Pick<Fiche, 'id' | 'moule'>): string {
  if (!secretDe(f.moule)) return f.id
  return CLES.get(f.id) ?? cleOpaque(f.id)
}

/**
 * Les noms qu'une énigme écrite a quittés : l'empreinte de l'ancien (`empreinteDuNom`), et son nom d'aujourd'hui.
 * Jamais l'ancien nom lui-même : il disait la réponse. Seules des devinettes en ont changé (`renommees`,
 * `devinettes.json`, que `puits-devinettes.ts` tient) ; une épreuve y pose les siens.
 */
export const NOMS_QUITTES = new Map<string, string>(NOMS_QUITTES_DES_SECRETS)

/**
 * Le nom d'aujourd'hui de l'énigme écrite qu'un nom désigne, d'où qu'il vienne : la clé que le téléphone a reçue
 * (`nomAuTelephone`), son nom de code — celui d'une page ouverte avant que la clé existe —, ou un nom qu'elle a quitté
 * (`NOMS_QUITTES`) : une partie ou un résumé écrits sous l'ancien la retrouvent. Relu ainsi plutôt que réécrit au
 * démarrage : pas un aller-retour de plus avant que le port s'ouvre, et ce que l'autre serveur d'une mise en ligne
 * écrit encore sous l'ancien nom se relit aussi. Un nom inconnu revient tel quel : une énigme tirée, ou retirée.
 */
export function nomDuJour(nom: string): string {
  if (ECRITES.has(nom)) return nom
  return PAR_LEUR_CLE.get(nom) ?? NOMS_QUITTES.get(empreinteDuNom(nom)) ?? nom
}

/** Deux lignes pour une même énigme faite — sous son ancien nom, et sous le neuf, rejouée entre-temps : la meilleure paie, l'or ne se reprend jamais. */
function laMeilleure(a: EnigmeFaite, b: EnigmeFaite): EnigmeFaite {
  if (a.e !== 'or') return b
  if (b.e !== 'or') return a
  const [pa, pb] = [etoilesPayees(a), etoilesPayees(b)]
  return pb.xp + pb.confettis > pa.xp + pa.confettis ? b : a
}

/**
 * Ses énigmes faites, sous leur nom d'aujourd'hui : lue sous l'ancien, une devinette renommée ne comptait plus
 * (`comptesRelus` l'écartait comme retirée), et son or partait à la fin de partie suivante. Le résumé se réécrit sous
 * les noms neufs à cette fin-là.
 */
function faitesDuJour(faites: Record<string, EnigmeFaite>): Record<string, EnigmeFaite> {
  if (Object.keys(faites).every(nom => ECRITES.has(nom))) return faites
  const lues: Record<string, EnigmeFaite> = {}
  for (const [nom, faite] of Object.entries(faites)) {
    const id = nomDuJour(nom)
    lues[id] = Object.hasOwn(lues, id) ? laMeilleure(lues[id]!, faite) : faite
  }
  return lues
}

/** Ses énigmes faites telles que le téléphone les lit, sous le nom qu'il leur connaît ; une énigme retirée du catalogue ne part pas — elle ne compte plus. */
const faitesVues = (faites: Readonly<Record<string, EnigmeFaite>>): Record<string, EnigmeFaite> =>
  Object.fromEntries(Object.entries(faites).flatMap(([id, faite]) => { const f = ECRITES.get(id); return f ? [[nomAuTelephone(f), faite]] : [] }))

/** Une corde telle que le téléphone la reçoit : une énigme écrite sous le nom qu'il lui connaît, une tirée telle quelle — et les règles de son départ, qu'il rejoue (`Corde.regles`). */
const cordeVue = (corde: Corde, f: Fiche): Corde => ('id' in corde ? { id: nomAuTelephone(f), ...(corde.regles && { regles: corde.regles }) } : corde)

/** Une énigme telle que la page la propose ; sa chute se lit au palier où elle se prendrait — à l'atelier, ce qu'une énigme écrite y vaut la première fois qu'on la trouve. */
const proposee = (corde: Corde, f: Fiche, palier: number | null): EnigmeProposee => ({ corde: cordeVue(corde, f), enigme: nomAuTelephone(f), moule: f.moule, titre: f.titre, niveau: f.niveau, source: f.source, chute: palier == null ? CHUTE_DE_L_ATELIER : chuteDe(f.niveau, palier), ...(f.famille && { famille: f.famille }) })
const MOULES_VUS: MouleDuPuits[] = Object.values(MOULES).map(m => ({
  cle: m.cle,
  nom: m.nom,
  socle: m.socle,
  sorte: sorteDeCorde(m),
  tire: !!m.tirer,
  ...(m.familles && { familles: Object.entries(m.familles).map(([cle, x]) => ({ cle, nom: x.nom, dit: x.dit })) }),
}))
const ATELIER: EnigmeProposee[] = FICHES.map(f => proposee({ id: f.id }, f, null))

/**
 * Ce qu'une énigme demande de jouer : sa fiche sans son nom, ses mots, son niveau ni ce qu'elle accorde d'essais ou de
 * coups — deux énigmes qui se jouent pareil ont la même, écrite ou tirée.
 */
const joueeDe = (f: Fiche): string =>
  JSON.stringify({ ...f, id: undefined, titre: undefined, source: undefined, recit: undefined, regle: undefined, explication: undefined, tiree: undefined, niveau: undefined, essais: undefined, coupsMax: undefined })
/** Une sonde tire son secret de son nom et du tour (`depart`), pas de sa fiche : deux salles aux mêmes mesures ne sont pas la même énigme. */
const seReconnaitASaFiche = (m: MouleQuelconque | undefined): m is MouleQuelconque => !!m?.tirer && m.socle !== 'sonde'
/** Les énigmes du Livre que leur tirage pourrait refaire, et à quels niveaux il le pourrait : là seulement, une graine se vérifie. */
const DU_LIVRE: ReadonlySet<string> = new Set(FICHES.filter(f => seReconnaitASaFiche(MOULES[f.moule])).map(joueeDe))
const ECRITES_A_CE_NIVEAU: ReadonlySet<string> = new Set(FICHES.filter(f => seReconnaitASaFiche(MOULES[f.moule])).map(f => `${f.moule}|${f.niveau}`))
const GRAINES_SURES = new Map<string, number>()
/** Combien de graines voisines on essaie : la deuxième suffit presque toujours, et la boucle doit finir. */
const GRAINES_ESSAYEES = 20

/**
 * Une graine dont le tirage ne refait pas une énigme du Livre : celle qu'on propose, sinon la première de ses voisines
 * qui en sort (le 5 décembre 2026, quand chaque genre a reçu ses énigmes écrites). Une invention identique à une énigme
 * écrite en aurait montré la solution après la langue au chat — une étoile de plus et un palier pour qui la rejoue au
 * Livre. Mesuré : une graine sur trois mille refaisait une salle écrite du scarabée, qui n'en a que deux cents et
 * quelques au niveau 3. **La garde est ici, où le serveur choisit une graine** — une corde, celle du Sphinx, une
 * invention de l'atelier —, jamais dans `tirer` : le tirage ne change pas, et une partie en route se rejoue telle
 * quelle. Gardée en mémoire : les cordes d'un palier se retirent à chaque page.
 */
export function graineHorsDuLivre(moule: string, niveau: Niveau, graine: number): number {
  const m = MOULES[moule]
  if (!seReconnaitASaFiche(m) || !ECRITES_A_CE_NIVEAU.has(`${moule}|${niveau}`)) return graine
  const cle = `${moule}|${niveau}|${graine}`
  const deja = GRAINES_SURES.get(cle)
  if (deja !== undefined) return deja
  let sure = graine
  for (let essai = 0; essai < GRAINES_ESSAYEES && DU_LIVRE.has(joueeDe(m.tirer!(sure, niveau) as Fiche)); essai++) sure = (sure % 1_000_000_000) + 1
  if (GRAINES_SURES.size >= 4000) GRAINES_SURES.clear()
  GRAINES_SURES.set(cle, sure)
  return sure
}

/** Une corde lue de la base : sa forme, rien de plus — et une énigme écrite sous son nom d'aujourd'hui. */
function lireUneCorde(brut: unknown): Corde | null {
  if (typeof brut !== 'object' || brut === null) return null
  const c = brut as Record<string, unknown>
  // Les règles de son départ, si elle en porte (`Corde.regles`) : sans elles, celles d'avant.
  const regles = Number.isInteger(c.regles) && (c.regles as number) >= 2 ? { regles: c.regles as number } : {}
  if (typeof c.id === 'string' && c.id.length <= 80) return { id: nomDuJour(c.id), ...regles }
  if (typeof c.moule === 'string' && Number.isInteger(c.graine) && Number.isInteger(c.niveau) && (c.niveau as number) >= 1 && (c.niveau as number) <= 5) {
    return { moule: c.moule, graine: c.graine as number, niveau: c.niveau as Niveau, ...regles }
  }
  return null
}

/**
 * Les trois cordes d'un palier : trois énigmes de moules différents, aux trois
 * niveaux que ce palier tend (`niveauxDuPalier`) — la plus sage, celle à sa
 * mesure, la plus dure, qui font descendre d'un, deux et trois paliers.
 * **Une de chaque sorte** (le choix du propriétaire du 5 décembre 2026,
 * `sorteDeCorde`) : une à deviner, une à déduire, une à manœuvrer, le risque
 * tournant entre elles de palier en palier (`sortesDuPalier`). **Dans sa sorte,
 * le genre d'abord, chacun la même chance** (son choix du 1er décembre), **et
 * les originaux d'abord** (celui du 5) : tant qu'il lui reste une énigme écrite
 * de la sorte à ce niveau, la corde en tend une, d'un genre tiré parmi ceux qui
 * en ont encore — **au niveau exact** : à un cran près, deux cordes voisines
 * tombaient au même niveau et la margelle promettait deux risques différents
 * pour une même difficulté — ; quand il n'en reste aucune, une énigme tirée,
 * d'un genre qui invente, et c'est par elles que le puits n'a pas de fond. Les devinettes ne s'inventent pas : leur niveau
 * épuisé, la corde à deviner tend la plus proche qui lui reste ; toutes
 * trouvées, une énigme inventée d'une autre sorte la remplace. Les mêmes à
 * chaque visite : le hasard se tire du profil, de sa profondeur et du nombre de
 * fois où il a demandé d'autres cordes.
 */
export function cordesDuPalier(profileId: string, profondeur: number, tirages: number, faites: Readonly<Record<string, unknown>>): Corde[] {
  const hasard = alea(graineDe(`${profileId}|${profondeur}|${tirages}`))
  const pris = new Set<string>()
  const cordes: Corde[] = []
  const niveaux = niveauxDuPalier(profondeur)
  const sortes = sortesDuPalier(profondeur)
  // Jamais une graine qui referait une énigme du Livre (`graineHorsDuLivre`) : la même à chaque visite, comme le reste.
  const tiree = (moule: string, niveau: Niveau): Corde => ({ moule, graine: graineHorsDuLivre(moule, niveau, entier(hasard, 1, 1_000_000_000)), niveau })
  for (const [rang, cible] of niveaux.entries()) {
    const sorte = sortes[rang]!
    const genres = Object.values(MOULES).filter(m => !pris.has(m.cle) && sorteDeCorde(m) === sorte)
    // Le genre d'abord, puis l'énigme : tirées parmi toutes les énigmes écrites, les genres à beaucoup d'énigmes auraient
    // tenu presque chaque corde (mesuré le 1er décembre 2026). **Les originaux d'abord** (le choix du propriétaire du
    // 5 décembre 2026, « je valide ta recommandation ») : tant qu'il lui reste une énigme écrite à ce niveau dans la
    // sorte, la corde en tend une — en lice, les seuls genres qui en ont encore, chacun la même chance — ; elle
    // n'invente que lorsqu'il n'en reste aucune, et alors dans tout genre qui invente. Aucun palier sans corde, aucun
    // niveau fermé : verrouiller les inventions genre par genre, comme à l'atelier, tarissait les cordes du plus haut
    // niveau — cinq genres seulement ont une énigme écrite de niveau 5.
    const aCeNiveau = FICHES.filter(f => !faites[f.id] && f.niveau === cible)
    const ecrites = new Set(aCeNiveau.map(f => f.moule))
    const auLivre = genres.filter(m => ecrites.has(m.cle)).map(m => m.cle).sort()
    const enLice = auLivre.length ? auLivre : genres.filter(m => m.tirer).map(m => m.cle).sort()
    if (enLice.length) {
      const genre = parmi(hasard, enLice)
      pris.add(genre)
      const siennes = aCeNiveau.filter(f => f.moule === genre)
      cordes.push(siennes.length ? { id: parmi(hasard, siennes).id } : tiree(genre, cible))
      continue
    }
    // Plus rien de cette sorte à ce niveau, et rien qui s'y invente — les devinettes : la plus proche qui lui reste, par
    // son niveau (sa chute se lira à son rang le plus proche, `chuteDe`).
    const restantes = FICHES.filter(f => !faites[f.id] && genres.some(m => m.cle === f.moule))
    if (restantes.length) {
      const ecart = Math.min(...restantes.map(f => Math.abs(f.niveau - cible)))
      const proche = parmi(hasard, restantes.filter(f => Math.abs(f.niveau - cible) === ecart))
      pris.add(proche.moule)
      cordes.push({ id: proche.id })
      continue
    }
    // Toute la sorte faite — les quatre cents devinettes trouvées : une énigme inventée d'un autre genre tient sa corde.
    const tireurs = Object.values(MOULES).filter(m => m.tirer && !pris.has(m.cle) && !sortes.slice(rang + 1).includes(sorteDeCorde(m)))
    const autres = tireurs.length ? tireurs : Object.values(MOULES).filter(m => m.tirer && !pris.has(m.cle))
    if (autres.length) {
      const m = parmi(hasard, autres.map(x => x.cle).sort())
      pris.add(m)
      cordes.push(tiree(m, cible))
      continue
    }
    // Ni énigme à faire, ni moule qui en tire : on reprend une énigme écrite, la plus proche du niveau visé.
    const reprise = [...FICHES].sort((a, b) => Math.abs(a.niveau - cible) - Math.abs(b.niveau - cible)).find(f => !cordes.some(c => 'id' in c && c.id === f.id)) ?? FICHES[0]!
    cordes.push({ id: reprise.id })
  }
  return cordes
}

/**
 * La quatrième corde, « Le Sphinx en invente une » (le choix du propriétaire du
 * 29 novembre 2026 : « trois cordes mais aussi un bouton de génération
 * aléatoire », et elle fait descendre comme les autres) : une énigme tirée, au
 * niveau de la corde du milieu — à sa mesure, deux paliers —, d'un moule que
 * ses trois cordes n'ont pas pris. La même à chaque visite, comme ses sœurs :
 * elle change quand il descend ou demande d'autres cordes.
 *
 * **Parmi les genres finis seulement** (le choix du propriétaire du 5 décembre
 * 2026, « je valide ta recommandation ») : le verrou des inventions vaut pour
 * elle comme pour l'atelier (`genreFini`). Tant qu'aucun genre n'est fini, elle
 * n'existe pas — la margelle d'un nouveau venu a une ligne de moins —, puis
 * elle invente dans ceux qu'il a finis : c'est, au puits même, ce qu'un genre
 * fini lui ouvre. Jusque-là elle inventait dans tout genre dès le premier jour,
 * avant qu'on ait ouvert une seule énigme écrite.
 */
export function cordeDuSphinx(profileId: string, profondeur: number, tirages: number, cordes: readonly Corde[], faites: LigneDuProfil['faites']): Corde | null {
  const tireurs = Object.values(MOULES).filter(m => m.tirer && aFiniLeGenre(m.cle, faites))
  if (!tireurs.length) return null
  const hasard = alea(graineDe(`${profileId}|${profondeur}|${tirages}|sphinx`))
  const pris = new Set(cordes.map(c => ficheDe(c)?.moule))
  const libres = tireurs.filter(m => !pris.has(m.cle))
  const m = parmi(hasard, libres.length ? libres : tireurs)
  const niveau = niveauxDuPalier(profondeur)[1]
  return { moule: m.cle, graine: graineHorsDuLivre(m.cle, niveau, entier(hasard, 1, 1_000_000_000)), niveau }
}

/**
 * Les gestes d'un envoi, lus d'un téléphone : une liste d'objets, chacun un coup (soufflé ou non), un « recommencer »
 * ou un « annuler ». Recopiés champ par champ : un champ de plus, venu d'ailleurs, n'entre pas dans le journal.
 * **Jamais un report** : le serveur seul en écrit (`tasser`) — venu d'un téléphone, il effacerait ses défaites et ses
 * pas soufflés, trois étoiles au bout.
 */
function lireDesGestes(brut: unknown): Geste[] | null {
  if (!Array.isArray(brut) || brut.length > GESTES_MAX) return null
  const gestes: Geste[] = []
  for (const g of brut) {
    if (typeof g !== 'object' || g === null) return null
    if ((g as { recommence?: unknown }).recommence === true) gestes.push({ recommence: true })
    else if ((g as { annule?: unknown }).annule === true) gestes.push({ annule: true })
    else if ('coup' in g) gestes.push((g as { indice?: unknown }).indice === true ? { coup: (g as { coup: unknown }).coup, indice: true } : { coup: (g as { coup: unknown }).coup })
    else return null
  }
  return gestes
}

/** Le report d'une liste tassée, relu de la base : des entiers, rien d'autre. */
function reportLu(brut: unknown): Report | null {
  const r = typeof brut === 'object' && brut !== null ? (brut as { report?: unknown }).report : undefined
  if (typeof r !== 'object' || r === null) return null
  const { avant, tours, defaites, indices } = r as Record<string, unknown>
  const compte = (n: unknown): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 0
  return compte(avant) && avant >= 1 && compte(tours) && compte(defaites) && compte(indices) ? { avant, tours, defaites, indices } : null
}
/**
 * Les gestes d'une partie, relus de la base : ceux d'un envoi, sous le report que le serveur a pu mettre en tête en la
 * tassant (`tasser`) — là seulement, et lu à part : `lireDesGestes`, qui lit aussi les téléphones, n'en laisse passer aucun.
 */
function gestesGardes(brut: unknown): Geste[] | null {
  if (!Array.isArray(brut)) return null
  const report = reportLu(brut[0])
  const suite = lireDesGestes(report ? brut.slice(1) : brut)
  return suite && report ? [{ report }, ...suite] : suite
}

interface LigneDuProfil { profondeur: number; tirages: number; faites: Record<string, EnigmeFaite> }
/** `commencee` : une partie se juge aux réponses que le Sphinx acceptait à son départ (`jugee`) — son rejeu ne change jamais. */
interface LigneDePartie extends PartieDuPuits { palier: number; commencee: number }

const PROFIL_NEUF: LigneDuProfil = { profondeur: 0, tirages: 0, faites: {} }
function profilLu(ligne: Row | undefined): LigneDuProfil {
  if (!ligne) return { ...PROFIL_NEUF, faites: {} }
  let faites: Record<string, EnigmeFaite> = {}
  try {
    const lu: unknown = JSON.parse(String(ligne.faites))
    if (typeof lu === 'object' && lu !== null && !Array.isArray(lu)) faites = faitesDuJour(lu as Record<string, EnigmeFaite>)
  } catch { /* un résumé illisible se refait de ses parties suivantes */ }
  return { profondeur: Number(ligne.profondeur), tirages: Number(ligne.tirages), faites }
}
function partieLue(ligne: Row | undefined): LigneDePartie | null {
  if (!ligne) return null
  try {
    const corde = lireUneCorde(JSON.parse(String(ligne.corde)))
    const gestes = gestesGardes(JSON.parse(String(ligne.gestes)))
    if (!corde || !gestes) return null
    return { id: String(ligne.id), corde, enigme: nomDuJour(String(ligne.enigme)), origine: ligne.origine === 'puits' ? 'puits' : 'atelier', graine: Number(ligne.graine), gestes, palier: Number(ligne.palier), commencee: Number(ligne.commencee_le) || 0 }
  } catch { return null }
}

/**
 * Ses comptes relus d'une ligne : ce qui manque ou ne se lit pas vaut zéro — ils se refont de ses énigmes à la partie
 * suivante. Chaque champ de `ComptesDuPuits` se relit ici : jusqu'au 30 novembre 2026, `legers` n'y était pas, et au
 * réveil les confettis des devinettes sortaient du solde jusqu'à la partie suivante (`puits-recompenses.test.ts`) ; un
 * compteur qui ne se refait pas de ses énigmes — Sans filet, Le Chat du Sphinx — serait reparti de zéro à chaque réveil.
 */
function comptesLus(brut: unknown): ComptesDuPuits {
  let lu: Partial<ComptesDuPuits> = {}
  try { const o = JSON.parse(String(brut ?? '{}')); if (typeof o === 'object' && o !== null) lu = o } catch { /* illisible : zéro */ }
  const nombre = (n: unknown) => (typeof n === 'number' && Number.isFinite(n) && n > 0 ? Math.floor(n) : 0)
  const parMoule = (o: unknown) => Object.fromEntries(Object.entries(typeof o === 'object' && o !== null ? o : {}).flatMap(([cle, n]) => (nombre(n) > 0 ? [[cle, nombre(n)]] : [])))
  const exploits = Object.fromEntries(Object.entries(typeof lu.exploits === 'object' && lu.exploits !== null ? lu.exploits : {}).filter(([, sous]) => typeof sous === 'string'))
  const legers = typeof lu.legers === 'object' && lu.legers !== null ? (lu.legers as Partial<NonNullable<ComptesDuPuits['legers']>>) : null
  return {
    ...AUCUN_COMPTE,
    resolues: nombre(lu.resolues), trois: nombre(lu.trois), points: nombre(lu.points), deux: nombre(lu.deux),
    ecrites: parMoule(lu.ecrites), tirees: parMoule(lu.tirees), payees: nombre(lu.payees),
    ...(legers && { legers: { points: nombre(legers.points), trois: nombre(legers.trois) } }),
    ...(lu.trouvees !== undefined && { trouvees: parMoule(lu.trouvees) }),
    ...(typeof lu.jour === 'string' && { jour: lu.jour, duJour: nombre(lu.duJour) }),
    ...(typeof lu.eclat === 'string' && { eclat: lu.eclat }),
    ...(nombre(lu.cinq) > 0 && { cinq: nombre(lu.cinq) }),
    // Le Virtuose : ses tirées au plus haut niveau ne se refont pas de ses énigmes — perdues ici, sa piste reculait au réveil.
    ...(nombre(lu.tireesAuCinq) > 0 && { tireesAuCinq: nombre(lu.tireesAuCinq) }),
    ...(nombre(lu.filet) > 0 && { filet: nombre(lu.filet) }),
    ...(nombre(lu.chats) > 0 && { chats: nombre(lu.chats) }),
    ...(Object.keys(exploits).length > 0 && { exploits }),
    // Ses énigmes par compagnon ne se refont pas de ses énigmes : perdues ici, son compagnon aurait rapetissé au réveil.
    ...(Object.keys(parMoule(lu.compagnons)).length > 0 && { compagnons: parMoule(lu.compagnons) }),
    // Le rattrapage de l'atelier ne passe qu'une fois : oublié ici, chaque réveil recréditerait ses énigmes déjà trouvées.
    ...(lu.atelierCredite === true && { atelierCredite: true as const }),
  }
}

/**
 * Ce qu'une partie ferait descendre, trouvée dans ses essais : la chute de sa corde, prise à son palier d'aujourd'hui ;
 * sinon — à l'atelier, ou une corde d'un palier qu'il a quitté — ce qu'une énigme écrite jamais faite y vaut
 * (`chuteHorsDUneCorde`, le 5 décembre 2026). Une seule règle pour la fin de la partie, le compteur de ses essais et
 * la phrase d'une défaite : à trois endroits, l'un d'eux aurait promis une descente que la fin ne donne pas.
 */
function promesseDe(profil: LigneDuProfil, partie: Pick<LigneDePartie, 'origine' | 'palier'>, f: Pick<Fiche, 'id' | 'niveau' | 'tiree'>): number {
  if (partie.origine === 'puits' && partie.palier === profil.profondeur) return chuteDe(f.niveau, partie.palier)
  return chuteHorsDUneCorde(f, profil.faites[f.id])
}
/** Une énigme écrite qu'il a trouvée lui-même — sans en avoir vu la solution avant (`gel` à 0) — : ce que le rattrapage de l'atelier crédite. */
const trouvee = (faite: EnigmeFaite | undefined): boolean => faite?.e === 'or' && faite.gel !== 0

/**
 * Une énigme n'est « en route » qu'une fois un coup joué : ouverte puis quittée
 * sans y toucher, elle n'a rien gardé — la dire en route encombrait la margelle
 * d'un « Reprendre » pour une énigme seulement regardée. Sa ligne reste : la
 * rouvrir reprend la même partie.
 */
const aDesCoups = (p: Pick<PartieDuPuits, 'gestes'>) => p.gestes.length > 0

/** Ce qu'un geste répond, s'il répond : le texte tapé d'une devinette (`{ coup: { repond } }`). */
function reponseDuGeste(g: Geste): string | null {
  if (!('coup' in g) || typeof g.coup !== 'object' || g.coup === null) return null
  const repond = (g.coup as { repond?: unknown }).repond
  return typeof repond === 'string' ? repond : null
}

/** Une réponse se conteste dans la catégorie où l'on tape un mot, et elle seule : les autres se jugent sur des coups. */
const SE_CONTESTE = 'devinette'
/** Ce qu'une contestation peut porter de texte : la réponse la plus longue qu'une devinette prend (40), et de la marge. */
const REPONSE_CONTESTEE_MAX = 80

/**
 * Où se range le pouce d'une partie : sous son énigme écrite, par son nom de code ; sous son genre seul pour une énigme
 * inventée — il y en a sans fin, et c'est son générateur que le QG juge.
 */
const ouSeRangeLePouce = (corde: Corde, f: Fiche): { moule: string; enigme: string } => ({ moule: f.moule, enigme: 'id' in corde ? f.id : '' })
const pouceLu = (n: unknown): Pouce | undefined => (Number(n) > 0 ? 'haut' : Number(n) < 0 ? 'bas' : undefined)
/** Les issues d'une partie qu'on a vue finir : une partie en route, ou laissée pour une autre, ne se juge pas encore. */
const ISSUES_QUI_SE_JUGENT: ReadonlySet<unknown> = new Set(['gagnee', 'ensablee', 'chat'])

const LIRE_LE_PROFIL = 'SELECT profondeur, tirages, faites FROM puits_profils WHERE profile_id = ?'
const LIRE_LES_COMPTES = 'SELECT comptes FROM puits_comptes WHERE profile_id = ?'
/** Le résumé et les comptes d'une fin de partie : ils ne s'écrivent que si elle vient de se finir ici — deux serveurs pendant une mise en ligne, un seul la finit. */
const SI_ELLE_VIENT_DE_FINIR = 'WHERE EXISTS (SELECT 1 FROM puits_parties WHERE id = ? AND profile_id = ? AND finie_le = ? AND issue = ?)'
const COLONNES_D_UNE_PARTIE = 'id, corde, enigme, origine, palier, graine, gestes, commencee_le'
// Par l'index partiel. La borne n'est qu'un filet : `commencer` n'en laisse jamais plus de `ENIGMES_EN_ROUTE_MAX`.
const LIRE_LES_PARTIES_EN_ROUTE = `SELECT ${COLONNES_D_UNE_PARTIE} FROM puits_parties WHERE profile_id = ? AND issue IS NULL ORDER BY commencee_le DESC, id LIMIT ${ENIGMES_EN_ROUTE_MAX * 2}`
const LIRE_UNE_PARTIE_EN_ROUTE = `SELECT ${COLONNES_D_UNE_PARTIE} FROM puits_parties WHERE id = ? AND profile_id = ? AND issue IS NULL`
/** Une de ses parties, en route ou finie : une réponse refusée se conteste aussi une fois la devinette ensablée. */
const LIRE_UNE_DE_SES_PARTIES = `SELECT ${COLONNES_D_UNE_PARTIE} FROM puits_parties WHERE id = ? AND profile_id = ?`
const LIRE_L_OUVERTURE = 'SELECT value FROM meta WHERE key = ?'
// Ses contestations du jour de Paris, par leur index : le plafond, sans relire celles d'avant.
const CONTESTATIONS_DU_JOUR = 'SELECT COUNT(*) AS n FROM puits_contestations WHERE profile_id = ? AND jour = ?'
// Celles qui attendent le QG, toutes — par l'index partiel, qui ne tient qu'elles : le geste du QG trie par devinette en
// mémoire, une devinette renommée relue sous son nom d'aujourd'hui (`nomDuJour`).
const CONTESTATIONS_A_RELIRE = 'SELECT partie_id, cle, enigme, reponse, proposee_le FROM puits_contestations WHERE issue IS NULL'

// La page du QG (`auQg`) : des comptes que la base fait, par l'index qui tient tout ce qu'elles lisent
// (`idx_puits_parties_qg`) — jamais une ligne de la table, ni ses gestes. Ses jours se comptent à l'heure : la base ne
// sait pas où tombe minuit à Paris, `partiesParJour` si. Ses comptes de tout temps se rangent par énigme écrite (`$.id`
// de sa corde) ou par genre tiré (`$.moule`) : l'`enigme` d'une partie tirée porte sa graine, et compter par elle
// rendrait une ligne par partie.
const JOUEURS_DU_QG = 'SELECT COUNT(DISTINCT profile_id) AS n FROM puits_parties WHERE commencee_le >= ?'
const PARTIES_PAR_HEURE = 'SELECT commencee_le / 3600000 AS heure, issue, COUNT(*) AS n FROM puits_parties WHERE commencee_le >= ? GROUP BY heure, issue'
const PARTIES_PAR_CORDE = `SELECT json_extract(corde, '$.id') AS ecrite, json_extract(corde, '$.moule') AS tiree, origine, issue, commencee_le >= ? AS recente,
  COUNT(*) AS n, COALESCE(SUM(etoiles), 0) AS etoiles FROM puits_parties GROUP BY ecrite, tiree, origine, issue, recente`
// Les réponses contestées qui attendent, comptées par devinette : l'index partiel tient tout ce qu'elle lit — jamais une
// réponse, que la page ne reçoit pas.
const CONTESTEES_DU_QG = 'SELECT enigme, COUNT(*) AS n, MAX(proposee_le) AS derniere FROM puits_contestations WHERE issue IS NULL GROUP BY enigme'
// Les pouces de tous, par énigme et par sens : une ligne par énigme jugée — et par genre pour les inventées —, jamais une voix.
const POUCES_DU_QG = 'SELECT moule, enigme, pouce, COUNT(*) AS n FROM puits_avis GROUP BY moule, enigme, pouce'

// Le puits, mode du QG parmi les autres (`partiesDepuis`, `partiesEntre`) : chaque partie, qui, quand, et sa fin quand
// elle s'est finie d'elle-même — résolue, ensablée, la langue au chat (`ISSUES_QUI_SE_JUGENT`) ; une partie laissée pour
// une autre n'a rien fini, une en route non plus. En un seul texte JSON, comme les séries de la campagne : trente jours de
// parties ne se décodent pas ligne à ligne. Par l'index qui tient ce qu'elles lisent (`idx_puits_parties_journal`) :
// jamais une ligne de la table, ni ses gestes.
const FIN_D_UNE_PARTIE = `CASE WHEN issue IN (${[...ISSUES_QUI_SE_JUGENT].map(i => `'${String(i)}'`).join(', ')}) THEN finie_le END`
const PARTIES_EN_JOURNAL = `SELECT json_group_array(json_array(profile_id, commencee_le, ${FIN_D_UNE_PARTIE})) AS lignes FROM puits_parties`
const PARTIES_DEPUIS = `${PARTIES_EN_JOURNAL} WHERE commencee_le >= ?`
const PARTIES_D_UN_PROFIL_DEPUIS = `${PARTIES_EN_JOURNAL} WHERE commencee_le >= ? AND profile_id = ?`
const PARTIES_ENTRE = `${PARTIES_EN_JOURNAL} WHERE commencee_le >= ? AND commencee_le < ?`

/** Les parties d'un texte JSON de `PARTIES_EN_JOURNAL` ; illisible, aucune — la page du QG part quand même. */
function partiesEnJournal(ligne: Row | undefined): PartieDuPuitsLue[] {
  let lues: unknown
  try {
    lues = JSON.parse(String(ligne?.lignes ?? '[]'))
  } catch {
    return []
  }
  if (!Array.isArray(lues)) return []
  return lues.flatMap((l): PartieDuPuitsLue[] =>
    Array.isArray(l) && typeof l[0] === 'string' && Number.isFinite(Number(l[1])) ? [{ qui: l[0], quand: Number(l[1]), fin: l[2] === null || l[2] === undefined ? null : Number(l[2]) }] : [],
  )
}

/** Qui a descellé le puits, lu de sa ligne de `meta` : illisible, personne. */
function ouvertureLue(ligne: Row | undefined): { profil: string; le: number } | null {
  try {
    const o = ligne ? JSON.parse(String(ligne.value)) : null
    return o && typeof o.profil === 'string' && typeof o.le === 'number' ? { profil: o.profil, le: o.le } : null
  } catch {
    return null
  }
}

/** Ce que la page du puits au QG lit (`PuitsStore.auQg`) : des comptes, et des identifiants de profils que la route nomme. */
export interface LecturesDuPuitsAuQg {
  /** Les profils distincts qui ont commencé une partie depuis `depuis`. */
  joueurs: number
  /** Les parties commencées depuis `depuis`, heure par heure (l'heure : l'instant sur 3 600 000), par leur issue brute. */
  parHeure: { heure: number; issue: unknown; n: number }[]
  /** Chaque genre, ses parties commencées depuis `depuis`. */
  genres: GenreAuQg[]
  /** Chaque énigme écrite, ses parties de tout temps. */
  ecrites: EcriteAuQg[]
  ouverture: { profil: string; le: number } | null
  profondeurs: { profileId: string; profondeur: number }[]
  /** Les devinettes dont des réponses contestées attendent, la plus récente d'abord. */
  contestees: ContesteeAuQg[]
}

export interface DepsDuPuits {
  client: Client
  maintenant: () => number
  /** Le magasin des profils, pour ce que le puits rapporte ; sans lui — une épreuve du magasin seul —, il ne paie rien. */
  profils?: ProfilsDuPuits
}

/** Ce qu'une lecture rend d'un profil avant une écriture : son résumé, ses comptes tels que la base les tient. */
interface ProfilEtComptes { profil: LigneDuProfil; comptes: ComptesDuPuits }

export class PuitsStore {
  // Une écriture à la fois par profil : le résumé se réécrit d'après ce qu'on vient d'en lire.
  private readonly files = new Map<string, Promise<unknown>>()
  // Ce que l'accueil en dit, sans aller-retour : rien tant qu'il n'a pas ouvert sa page sur ce serveur. Ses énigmes en
  // route, la dernière commencée d'abord : finie, une partie s'en retire sans rien relire.
  private readonly memoire = new Map<string, { profondeur: number; enRoute: { partie: string; titre: string }[] }>()
  private readonly verdicts = new Map<string, Verdict>()
  private ouverture: { profil: string; le: number } | null | undefined
  // Les comptes de tous, relus au réveil et tenus à jour par chaque fin de partie écrite ici : le solde, la carte, les
  // trophées et le classement les lisent sans aller-retour. Ceux de l'autre serveur d'une mise en ligne n'y sont pas
  // encore — une écriture relit donc toujours les siens dans la base, jamais ici.
  private readonly comptes = new Map<string, { profondeur: number; comptes: ComptesDuPuits }>()
  // Les réponses que le QG a acceptées après une contestation, devinette par devinette, et quand : relues au réveil, tenues
  // par chaque acceptation faite ici. L'autre serveur d'une mise en ligne les apprend à son réveil suivant.
  private readonly acceptees = new Map<string, { reponse: string; le: number }[]>()

  constructor(private readonly deps: DepsDuPuits) {}

  /** Ce que le réveil relit des réponses acceptées au QG, dans le même lot que les comptes (`CeQueLeReveilAjoute.lecturesEnPlus`). */
  lectureDesAcceptees(): { sql: string; recevoir: (lignes: readonly Row[]) => void } {
    return {
      sql: 'SELECT enigme, reponse, acceptee_le FROM puits_acceptees',
      recevoir: lignes => {
        for (const l of lignes) this.retenirUneAcceptee(nomDuJour(String(l.enigme)), String(l.reponse), Number(l.acceptee_le) || 0)
      },
    }
  }

  private retenirUneAcceptee(enigme: string, reponse: string, le: number) {
    const siennes = this.acceptees.get(enigme) ?? []
    if (!siennes.some(a => cleDUneReponse(a.reponse) === cleDUneReponse(reponse))) siennes.push({ reponse, le })
    this.acceptees.set(enigme, siennes)
  }

  /**
   * La fiche telle que le serveur juge une partie : une devinette avec les réponses que le QG avait acceptées **à son
   * départ** — pour les parties à venir, jamais derrière le dos d'une partie en route. Son rejeu ne change donc jamais,
   * comme le tirage d'une énigme inventée : une réponse refusée hier ne gagne pas aujourd'hui une partie qu'on reprend.
   */
  private jugee(f: Fiche, depuis: number): Fiche {
    if (f.moule !== SE_CONTESTE) return f
    // Aux règles de son départ : les réponses que le QG avait acceptées alors, et la faute de frappe pardonnée si elle a
    // commencé depuis qu'elle l'est (`telleQueLaPartieLaJuge`, `FAUTES_PARDONNEES_DEPUIS`).
    const enPlus = (this.acceptees.get(f.id) ?? []).filter(a => a.le <= depuis).map(a => a.reponse)
    return telleQueLaPartieLaJuge(f as FicheDeDevinette, enPlus, depuis) as Fiche
  }

  /** Ce que le réveil de la campagne relit pour lui, dans son premier lot (`CeQueLeReveilAjoute.lecturesEnPlus`). */
  lectureDuReveil(): { sql: string; recevoir: (lignes: readonly Row[]) => void } {
    return {
      sql: 'SELECT profile_id, profondeur, comptes FROM puits_comptes',
      recevoir: lignes => {
        for (const l of lignes) this.comptes.set(String(l.profile_id), { profondeur: Number(l.profondeur) || 0, comptes: comptesLus(l.comptes) })
      },
    }
  }

  /**
   * Qui a descellé le puits, relu au réveil dans le même lot que les comptes : l'accueil l'annonce (`annonceDuPuits`) sans
   * aller-retour, et `ouvertPar` n'a plus à le lire pour la page. Aucune ligne — le QG l'a ouvert, ou il est scellé —, personne.
   */
  lectureDeLOuvertureAuReveil(): { sql: string; recevoir: (lignes: readonly Row[]) => void } {
    return {
      sql: `SELECT value FROM meta WHERE key = '${DRAPEAU_DE_L_OUVERTURE}'`,
      recevoir: lignes => {
        this.ouverture = ouvertureLue(lignes[0])
      },
    }
  }

  /** Qui l'a descellé, de mémoire : `undefined` tant que ce processus ne l'a pas lu (l'accueil ne dit alors rien de plus). */
  ouvertureEnMemoire(): { profil: string; le: number } | null | undefined {
    return this.ouverture
  }

  /** Ce que le reste de l'application lit de son puits, de mémoire ; rien pour qui n'y a rien fait. */
  resumeDe(profileId: string): ResumeDuPuits | null {
    const tenu = this.comptes.get(profileId)
    if (!tenu) return null
    const stats = statsDuPuits(tenu.profondeur, tenu.comptes, socleDuMoule)
    if (stats.profondeur <= 0 && stats.genres === 0) return null
    const compagnons = tenu.comptes.compagnons
    return { stats, confettis: confettisDuPuits(tenu.profondeur, tenu.comptes), ...(compagnons && { compagnons: { ...compagnons } }) }
  }

  /** La profondeur de chacun, de mémoire : de quoi classer les plus profonds. */
  profondeursDeTous(): { profileId: string; profondeur: number }[] {
    return [...this.comptes].flatMap(([profileId, tenu]) => (tenu.profondeur > 0 ? [{ profileId, profondeur: tenu.profondeur }] : []))
  }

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
   * vues du moule, et ce que son en-tête compte — pour une partie qui ferait descendre (`descend`, `promesseDe`), les
   * essais qu'il lui reste pour descendre. Rien pour une énigme à livre ouvert — le téléphone la rejoue lui-même.
   */
  private vueDuSecret(f: Fiche, r: Pick<Rejeu<unknown>, 'etat' | 'coups' | 'defaites' | 'indices'>, descend: boolean): VueDuSecret | undefined {
    const m = secretDe(f.moule)
    // Ce que le Sphinx a soufflé se lit du compte des pas de toute la partie : une réponse fausse fait repartir l'état, pas lui.
    // Sa fiche vue porte la clé que le téléphone lui connaît, jamais son nom (`nomAuTelephone`).
    return m && { fiche: { ...m.vue(f), id: nomAuTelephone(f) }, etat: m.voir(f, r.etat, r.indices), compteur: compteurDe(m, f, this.verdictDe(m, f), r, descend), ...(m.souffle && { souffle: { max: m.souffle.max, deja: Math.min(r.indices, m.souffle.max) } }) }
  }
  /** Une partie telle qu'elle part au téléphone : ses gestes, ce qu'elle ferait descendre, la vue de son secret quand elle en a un, et le nom qu'il lui connaît. */
  private partieVue(profil: LigneDuProfil, partie: LigneDePartie, f: Fiche): PartieDuPuits {
    const m = MOULES[f.moule]
    const jugee = this.jugee(f, partie.commencee)
    const chute = promesseDe(profil, partie, f)
    const secret = m && secretDe(f.moule) ? this.vueDuSecret(jugee, rejouer(m, jugee, partie.graine, partie.gestes), chute > 0) : undefined
    return { id: partie.id, corde: cordeVue(partie.corde, f), enigme: nomAuTelephone(f), origine: partie.origine, chute, graine: partie.graine, gestes: partie.gestes, ...(secret && { secret }) }
  }

  /** Son résumé et ses énigmes en route, d'un aller-retour. */
  private async lire(profileId: string): Promise<{ profil: LigneDuProfil; parties: LigneDePartie[] }> {
    const [profil, parties] = await this.deps.client.batch([{ sql: LIRE_LE_PROFIL, args: [profileId] }, { sql: LIRE_LES_PARTIES_EN_ROUTE, args: [profileId] }], 'read')
    return { profil: profilLu(profil!.rows[0]), parties: parties!.rows.flatMap(l => partieLue(l) ?? []) }
  }
  /** Son résumé, ses comptes et une de ses parties en route, celle qu'il joue : les autres n'ont pas à voyager. */
  private async lireUne(profileId: string, partieId: string): Promise<ProfilEtComptes & { partie: LigneDePartie | null }> {
    const [profil, comptes, partie] = await this.deps.client.batch([{ sql: LIRE_LE_PROFIL, args: [profileId] }, { sql: LIRE_LES_COMPTES, args: [profileId] }, { sql: LIRE_UNE_PARTIE_EN_ROUTE, args: [partieId, profileId] }], 'read')
    return { profil: profilLu(profil!.rows[0]), comptes: comptesLus(comptes!.rows[0]?.comptes), partie: partieLue(partie!.rows[0]) }
  }
  private retenir(profileId: string, profil: LigneDuProfil, parties: readonly Pick<PartieDuPuits, 'id' | 'corde' | 'gestes'>[]) {
    this.memoire.set(profileId, { profondeur: profil.profondeur, enRoute: parties.filter(aDesCoups).flatMap(p => { const titre = ficheDe(p.corde)?.titre; return titre ? [{ partie: p.id, titre }] : [] }) })
  }
  /** Son premier coup gardé : l'énigme est désormais en route, et l'accueil le dit sans relire la page. */
  private retenirEnRoute(profileId: string, partieId: string, titre: string) {
    const tenu = this.memoire.get(profileId)
    if (tenu && !tenu.enRoute.some(p => p.partie === partieId)) tenu.enRoute.unshift({ partie: partieId, titre })
  }

  /** Ce que l'accueil en dit, en mémoire seulement : la ligne ne coûte aucune lecture. */
  accueil(profileId: string): PuitsDAccueil | null {
    const m = this.memoire.get(profileId)
    return m ? { profondeur: m.profondeur, ...(m.enRoute[0] && { enCours: m.enRoute[0].titre }) } : null
  }

  /** Qui a descellé le puits en tenant ses douze maîtres : lu une fois par processus. */
  async ouvertPar(): Promise<{ profil: string; le: number } | null> {
    if (this.ouverture !== undefined) return this.ouverture
    const lu = await this.deps.client.execute({ sql: LIRE_L_OUVERTURE, args: [DRAPEAU_DE_L_OUVERTURE] })
    this.ouverture = ouvertureLue(lu.rows[0])
    return this.ouverture
  }

  /**
   * Ce que la page du puits au QG lit (`GET /api/admin/puits`), d'un lot : ses
   * joueurs et ses parties heure par heure sur trente jours, et ses parties de
   * tout temps comptées par énigme écrite ou par genre tiré, par origine et par
   * issue — des comptes que la base fait, jamais une partie, jamais ses gestes
   * (l'index de la page tient tout ce qu'il lit) —, qui l'a descellé s'il ne
   * l'a pas encore lu, et la profondeur de tous, de mémoire. Une énigme écrite
   * part champ par champ — son titre, son genre, sa famille, son niveau —,
   * jamais sa fiche : la fiche d'une énigme à secret porte sa réponse, et son
   * nom de code la dit parfois.
   */
  async auQg(depuis: number): Promise<LecturesDuPuitsAuQg> {
    const lireLOuverture = this.ouverture === undefined
    const [joueurs, parHeure, parCorde, ouverture, contestations, pouces] = await this.deps.client.batch(
      [
        { sql: JOUEURS_DU_QG, args: [depuis] },
        { sql: PARTIES_PAR_HEURE, args: [depuis] },
        { sql: PARTIES_PAR_CORDE, args: [depuis] },
        lireLOuverture ? { sql: LIRE_L_OUVERTURE, args: [DRAPEAU_DE_L_OUVERTURE] } : 'SELECT 1 WHERE 0',
        CONTESTEES_DU_QG,
        POUCES_DU_QG,
      ],
      'read',
    )
    if (lireLOuverture) this.ouverture = ouvertureLue(ouverture!.rows[0])
    const genres = new Map(
      Object.values(MOULES).map((m): [string, GenreAuQg] => [
        m.cle,
        {
          moule: m.cle,
          nom: m.nom,
          tire: !!m.tirer,
          ...AUCUNE_PARTIE,
          tirees: 0,
          atelier: 0,
          ...(m.familles && { familles: Object.entries(m.familles).map(([cle, x]): FamilleAuQg => ({ cle, nom: x.nom, ...AUCUNE_PARTIE })) }),
          pouces: { ...AUCUN_POUCE },
          poucesDesInventees: { ...AUCUN_POUCE },
        },
      ]),
    )
    const ecrites = new Map(
      FICHES.map((f, n): [string, EcriteAuQg] => [f.id, { n, titre: f.titre, moule: f.moule, ...(f.famille && { famille: f.famille }), niveau: f.niveau, ...AUCUNE_PARTIE, pouces: { ...AUCUN_POUCE } }]),
    )
    for (const l of parCorde!.rows) {
      const issue = issueLue(l.issue)
      if (!issue) continue
      const n = Number(l.n)
      const etoiles = Number(l.etoiles) || 0
      // Une énigme écrite qui a quitté le catalogue n'a plus ni ligne ni genre : ses parties restent au jour par jour. Une
      // qui a changé de nom, si : ses parties d'avant se comptent avec les neuves.
      const ecrite = typeof l.ecrite === 'string' ? ecrites.get(nomDuJour(l.ecrite)) : undefined
      if (ecrite) compter(ecrite, issue, n, etoiles)
      if (!Number(l.recente)) continue
      const moule = ecrite ? ecrite.moule : typeof l.tiree === 'string' ? l.tiree : null
      const genre = moule === null ? undefined : genres.get(moule)
      if (!genre) continue
      compter(genre, issue, n, etoiles)
      if (!ecrite) genre.tirees += n
      if (l.origine === 'atelier') genre.atelier += n
      const famille = ecrite?.famille ? genre.familles?.find(x => x.cle === ecrite.famille) : undefined
      if (famille) compter(famille, issue, n, etoiles)
    }
    // Les pouces : chaque énigme écrite les siens, chaque genre tous les siens — ceux de ses inventées aussi à part, son
    // générateur jugé seul. Une énigme écrite retirée du catalogue garde les siens dans son genre.
    for (const l of pouces!.rows) {
      const sens: keyof PoucesAuQg | null = Number(l.pouce) > 0 ? 'haut' : Number(l.pouce) < 0 ? 'bas' : null
      const n = Number(l.n) || 0
      if (!sens || !n) continue
      const inventee = !l.enigme
      const ecrite = inventee ? undefined : ecrites.get(nomDuJour(String(l.enigme)))
      if (ecrite) ecrite.pouces[sens] += n
      const genre = genres.get(String(l.moule))
      if (!genre) continue
      genre.pouces[sens] += n
      if (inventee) genre.poucesDesInventees[sens] += n
    }
    // Les réponses contestées, comptées par devinette — sous son nom d'aujourd'hui, et sa clé seule part : ni son nom de
    // code, ni une réponse.
    const aRelire = new Map<string, { n: number; derniere: number }>()
    for (const l of contestations!.rows) {
      const id = nomDuJour(String(l.enigme))
      const avant = aRelire.get(id)
      aRelire.set(id, { n: (avant?.n ?? 0) + (Number(l.n) || 0), derniere: Math.max(avant?.derniere ?? 0, Number(l.derniere) || 0) })
    }
    const contestees = [...aRelire].flatMap(([id, c]): ContesteeAuQg[] => {
      const e = ecrites.get(id)
      const f = ECRITES.get(id)
      return e && f ? [{ enigme: nomAuTelephone(f), n: e.n, titre: e.titre, ...(e.famille && { famille: e.famille }), niveau: e.niveau, contestations: c.n, derniere: c.derniere }] : []
    })
    return {
      joueurs: Number(joueurs!.rows[0]?.n ?? 0),
      parHeure: parHeure!.rows.map(l => ({ heure: Number(l.heure), issue: l.issue, n: Number(l.n) })),
      genres: [...genres.values()],
      ecrites: [...ecrites.values()],
      ouverture: this.ouverture ?? null,
      profondeurs: this.profondeursDeTous(),
      contestees: contestees.sort((a, b) => b.derniere - a.derniere || a.n - b.n),
    }
  }

  /**
   * Ce que « À traiter » dit des réponses contestées (`ATraiterDuQg.puits`) : combien de devinettes en attendent, et
   * combien de réponses — la requête de la page (`CONTESTEES_DU_QG`, par l'index partiel), comptée comme elle : sous le
   * nom d'aujourd'hui, et seules les devinettes du catalogue, sans quoi la ligne en promettrait une que la page ne montre
   * pas. Des nombres, jamais un titre : la vue d'ensemble part aussi au point du matin.
   */
  async aRelireAuQg(): Promise<{ devinettes: number; contestations: number }> {
    const res = await this.deps.client.execute(CONTESTEES_DU_QG)
    const devinettes = new Set<string>()
    let contestations = 0
    for (const l of res.rows) {
      const id = nomDuJour(String(l.enigme))
      if (!ECRITES.has(id)) continue
      devinettes.add(id)
      contestations += Number(l.n) || 0
    }
    return { devinettes: devinettes.size, contestations }
  }

  /**
   * Les parties commencées depuis un instant — qui, quand, et leur fin quand
   * elles se sont finies d'elles-mêmes —, que le QG compte avec les parties du
   * jour et les séries de la campagne (le 1er décembre 2026, le puits sixième
   * mode du QG : « avoir tous les logs du puits, comme pour campagne, cabinet,
   * quiz du jour, duels ») : le poste de commande, les modes côte à côte, les
   * plus assidus. `qui` : celles d'un seul profil, sa fiche au QG — lues par
   * leur date, comme celles de tous. Ni l'énigme, ni ses gestes, ni son issue :
   * des faits datés.
   */
  async partiesDepuis(depuis: number, qui?: string): Promise<PartieDuPuitsLue[]> {
    const res = await this.deps.client.execute(qui === undefined ? { sql: PARTIES_DEPUIS, args: [depuis] } : { sql: PARTIES_D_UN_PROFIL_DEPUIS, args: [depuis, qui] })
    return partiesEnJournal(res.rows[0])
  }

  /** Les parties commencées entre deux instants, la fin exclue : la mémoire du QG, qui écrit chaque jour fini une fois (`joueursDuQg.ts`). */
  async partiesEntre(debut: number, fin: number): Promise<PartieDuPuitsLue[]> {
    const res = await this.deps.client.execute({ sql: PARTIES_ENTRE, args: [debut, fin] })
    return partiesEnJournal(res.rows[0])
  }

  /**
   * « Voir les réponses proposées », au QG : les réponses contestées d'une devinette, et de quoi les juger — ses vers, sa
   * réponse, celles que le Sphinx accepte, celles qui brûlent —, après l'avoir comptée pour vue sur le profil que tient
   * le compte d'administration, comme « Voir la réponse » du Sphinx : une réponse proposée juste lui dirait la solution,
   * et le propriétaire joue aussi. Comptée pour vue, une devinette faite fige sa note (`apresLaSolution`) ; jamais faite,
   * elle s'ensable — sa solution vue, comme après la langue au chat —, et le puits ne la lui tend plus en corde. Sans
   * profil, rien où la ranger : 409 ; celle qu'il joue en ce moment, 409 aussi — il la finirait en la sachant.
   */
  reponsesContestees(dite: string, profileId: string | null): Promise<ReponsesContesteesAuQg | RefusDuPuits> {
    const id = nomDuJour(dite)
    const f = ECRITES.get(id)
    if (!f || f.moule !== SE_CONTESTE) return Promise.resolve(refus(404, 'Cette devinette n’est plus au puits : recharge la page.'))
    if (!profileId) return Promise.resolve(refus(409, 'Ton compte n’a pas de profil où ranger cette devinette : connecte-toi à ton profil, puis reviens.'))
    return this.unALaFois(profileId, async () => {
      const [profil, parties, enAttente] = await this.deps.client.batch([{ sql: LIRE_LE_PROFIL, args: [profileId] }, { sql: LIRE_LES_PARTIES_EN_ROUTE, args: [profileId] }, CONTESTATIONS_A_RELIRE], 'read')
      if (parties!.rows.some(l => partieLue(l)?.enigme === id)) return refus(409, 'Tu la joues en ce moment : finis-la, ou donne ta langue au chat, avant de lire ses réponses ici.')
      const { faites } = profilLu(profil!.rows[0])
      const avant = faites[id]
      const vue: EnigmeFaite = avant?.e === 'or' ? apresLaSolution(avant)! : { e: 'sable' }
      if (JSON.stringify(vue) !== JSON.stringify(avant)) {
        // Seule sa ligne de `faites` change : une devinette ensablée ne paie rien, une figée paie ce qu'elle payait.
        await this.deps.client.execute({
          sql: `INSERT INTO puits_profils (profile_id, profondeur, tirages, faites) VALUES (?, 0, 0, ?)
                ON CONFLICT(profile_id) DO UPDATE SET faites = excluded.faites`,
          args: [profileId, JSON.stringify({ ...faites, [id]: vue })],
        })
      }
      // Chaque réponse proposée une fois, comme le Sphinx la lit : combien de fois, la forme tapée en dernier, et quand.
      const proposees = new Map<string, { reponse: string; fois: number; derniere: number }>()
      for (const l of enAttente!.rows) {
        if (nomDuJour(String(l.enigme)) !== id) continue
        const le = Number(l.proposee_le) || 0
        const avantElle = proposees.get(String(l.cle))
        proposees.set(String(l.cle), {
          reponse: !avantElle || le >= avantElle.derniere ? String(l.reponse) : avantElle.reponse,
          fois: (avantElle?.fois ?? 0) + 1,
          derniere: Math.max(avantElle?.derniere ?? 0, le),
        })
      }
      const d = f as FicheDeDevinette
      return {
        enigme: nomAuTelephone(f),
        titre: f.titre,
        vers: [...d.vers],
        solution: d.solution,
        acceptees: [...d.acceptees, ...(this.acceptees.get(id) ?? []).map(a => a.reponse)],
        presque: [...d.presque],
        proposees: [...proposees.values()].sort((a, b) => b.fois - a.fois || b.derniere - a.derniere),
        deja: avant !== undefined,
      }
    })
  }

  /**
   * « L'accepter », « La refuser » : une réponse proposée pour une devinette, tranchée — toutes ses contestations closes
   * d'un lot. Acceptée, elle rejoint les réponses que le Sphinx tient pour justes, **pour les parties à venir** (`jugee`) :
   * gardée en base, relue au réveil, jamais au téléphone. Seule une réponse qui attend d'être relue se tranche : le QG
   * n'ajoute pas une réponse de lui-même.
   */
  async trancher(dite: string, brut: unknown, issue: ReponseTrancheeAuQg['issue']): Promise<(ReponseTrancheeAuQg & { titre: string }) | RefusDuPuits> {
    const id = nomDuJour(dite)
    const f = ECRITES.get(id)
    if (!f || f.moule !== SE_CONTESTE) return refus(404, 'Cette devinette n’est plus au puits : recharge la page.')
    const texte = typeof brut === 'object' && brut !== null && !Array.isArray(brut) ? (brut as { reponse?: unknown }).reponse : undefined
    if (typeof texte !== 'string' || texte.length > REPONSE_CONTESTEE_MAX || !cleDUneReponse(texte)) return refus(400, 'Cette réponse ne se lit pas : recharge la page.')
    const cle = cleDUneReponse(texte)
    const siennes = (await this.deps.client.execute(CONTESTATIONS_A_RELIRE)).rows.filter(l => String(l.cle) === cle && nomDuJour(String(l.enigme)) === id)
    if (siennes.length === 0) return refus(404, 'Cette réponse n’attend plus d’être relue : recharge la page.')
    // La forme tapée en dernier, comme le geste l'a montrée.
    const reponse = String([...siennes].sort((a, b) => Number(b.proposee_le) - Number(a.proposee_le))[0]!.reponse)
    const t = this.deps.maintenant()
    await this.deps.client.batch(
      [
        ...siennes.map((l): InStatement => ({ sql: 'UPDATE puits_contestations SET issue = ?, traitee_le = ? WHERE partie_id = ? AND cle = ? AND issue IS NULL', args: [issue, t, String(l.partie_id), cle] })),
        ...(issue === 'acceptee' ? [{ sql: 'INSERT INTO puits_acceptees (enigme, cle, reponse, acceptee_le) VALUES (?, ?, ?, ?) ON CONFLICT(enigme, cle) DO NOTHING', args: [id, cle, reponse, t] }] : []),
      ],
      'write',
    )
    if (issue === 'acceptee') this.retenirUneAcceptee(id, reponse, t)
    return { issue, contestations: siennes.length, titre: f.titre }
  }

  /**
   * « Ma réponse était juste ? » : une réponse que le Sphinx a refusée dans cette partie, contestée — lue dans les gestes
   * que la partie a gardés, jamais sur la seule parole du téléphone, et refusée au sens où il jugeait la partie. Une
   * contestation par réponse et par partie, `CONTESTATIONS_PAR_JOUR` par jour de Paris. Rend la réponse telle que la
   * partie l'a gardée.
   */
  contester(profileId: string, partieId: string, brut: unknown): Promise<ReponseContestee | RefusDuPuits> {
    return this.unALaFois(profileId, async () => {
      const dite = typeof brut === 'object' && brut !== null && !Array.isArray(brut) ? (brut as { reponse?: unknown }).reponse : undefined
      if (typeof dite !== 'string' || dite.length > REPONSE_CONTESTEE_MAX || !cleDUneReponse(dite)) return refus(400, 'Cette réponse ne se lit pas : recharge la page.')
      const cle = cleDUneReponse(dite)
      const t = this.deps.maintenant()
      const jour = jourDe(t)
      const dejaContestee = { sql: 'SELECT 1 FROM puits_contestations WHERE partie_id = ? AND cle = ?', args: [partieId, cle] }
      const [partie, duJour, deja] = await this.deps.client.batch([{ sql: LIRE_UNE_DE_SES_PARTIES, args: [partieId, profileId] }, { sql: CONTESTATIONS_DU_JOUR, args: [profileId, jour] }, dejaContestee], 'read')
      // La partie d'un autre ne se distingue pas d'une partie qui n'existe pas.
      const lue = partieLue(partie!.rows[0])
      if (!lue) return refus(404, 'Cette partie est introuvable : reviens au puits.')
      const brute = ficheDe(lue.corde)
      if (!brute || brute.moule !== SE_CONTESTE) return refus(400, 'Seule la réponse d’une devinette se conteste.')
      const jugee = this.jugee(brute, lue.commencee) as FicheDeDevinette
      const refusee = lue.gestes.map(reponseDuGeste).find((r): r is string => r !== null && cleDUneReponse(r) === cle && !estJuste(jugee, r))
      if (refusee === undefined) return refus(404, 'Le Sphinx n’a pas refusé cette réponse dans cette partie.')
      const dejaDite = refus(409, 'Tu as déjà signalé cette réponse : merci, on la relit.')
      const assezPourAujourdhui = refus(429, 'Tu as signalé assez de réponses pour aujourd’hui : merci, reviens demain.')
      if (deja!.rows.length > 0) return dejaDite
      if (Number(duJour!.rows[0]?.n ?? 0) >= CONTESTATIONS_PAR_JOUR) return assezPourAujourdhui
      const reponse = tronquer(refusee.trim(), 40)
      // Le plafond se relit dans l'écriture même : l'autre serveur d'une mise en ligne a pu en écrire une entre-temps.
      const ecrit = await this.deps.client.execute({
        sql: `INSERT INTO puits_contestations (partie_id, cle, profile_id, enigme, reponse, jour, proposee_le)
              SELECT ?, ?, ?, ?, ?, ?, ? WHERE (SELECT COUNT(*) FROM puits_contestations WHERE profile_id = ? AND jour = ?) < ?
              ON CONFLICT(partie_id, cle) DO NOTHING`,
        args: [partieId, cle, profileId, brute.id, reponse, jour, t, profileId, jour, CONTESTATIONS_PAR_JOUR],
      })
      // Rien d'écrit : entre la lecture et l'écriture, l'autre serveur l'a écrite, ou a pris la dernière place du jour.
      if (ecrit.rowsAffected === 0) return (await this.deps.client.execute(dejaContestee)).rows.length > 0 ? dejaDite : assezPourAujourdhui
      return { contestee: reponse }
    })
  }

  /**
   * Le pouce d'une partie finie (`{ pouce: 'haut' | 'bas' | null }`) : une voix par profil et par énigme écrite — par
   * genre pour une énigme inventée —, qu'il change ou retire (`null`). La partie d'un autre vaut « introuvable » ; une
   * partie en route ne se juge pas encore.
   */
  donnerSonPouce(profileId: string, partieId: string, brut: unknown): Promise<{ pouce: Pouce | null } | RefusDuPuits> {
    const voulu = typeof brut === 'object' && brut !== null && !Array.isArray(brut) ? (brut as { pouce?: unknown }).pouce : undefined
    if (voulu !== 'haut' && voulu !== 'bas' && voulu !== null) return Promise.resolve(refus(400, 'Ce pouce ne se lit pas : recharge la page.'))
    return this.unALaFois(profileId, async () => {
      const l = (await this.deps.client.execute({ sql: 'SELECT corde, issue FROM puits_parties WHERE id = ? AND profile_id = ?', args: [partieId, profileId] })).rows[0]
      if (!l) return refus(404, 'Cette partie est introuvable : reviens au puits.')
      if (!ISSUES_QUI_SE_JUGENT.has(l.issue)) return refus(409, 'Finis l’énigme avant de dire si elle t’a plu.')
      let corde: Corde | null = null
      try {
        corde = lireUneCorde(JSON.parse(String(l.corde)))
      } catch {
        // Une corde illisible : l'énigme ne se retrouve plus, comme une énigme retirée.
      }
      const f = corde && ficheDe(corde)
      if (!corde || !f) return refus(409, 'Cette énigme n’existe plus : reviens au puits.')
      const { moule, enigme } = ouSeRangeLePouce(corde, f)
      await this.deps.client.execute(
        voulu === null
          ? { sql: 'DELETE FROM puits_avis WHERE profile_id = ? AND moule = ? AND enigme = ?', args: [profileId, moule, enigme] }
          : {
              sql: `INSERT INTO puits_avis (profile_id, moule, enigme, pouce, le) VALUES (?, ?, ?, ?, ?)
                    ON CONFLICT(profile_id, moule, enigme) DO UPDATE SET pouce = excluded.pouce, le = excluded.le`,
              args: [profileId, moule, enigme, voulu === 'haut' ? 1 : -1, this.deps.maintenant()],
            },
      )
      return { pouce: voulu }
    })
  }
  /** Le premier à tenir ses douze maîtres : son nom reste, un second ne l'efface pas. Rend vrai s'il est ce premier. */
  async noterLOuverture(profileId: string): Promise<boolean> {
    const le = this.deps.maintenant()
    const [ecrit, lu] = await this.deps.client.batch(
      [
        { sql: 'INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO NOTHING', args: [DRAPEAU_DE_L_OUVERTURE, JSON.stringify({ profil: profileId, le })] },
        { sql: LIRE_L_OUVERTURE, args: [DRAPEAU_DE_L_OUVERTURE] },
      ],
      'write',
    )
    // Relu dans le même lot : le nom gardé est celui du premier, pas forcément le nôtre — l'accueil qui suit l'annonce de mémoire.
    this.ouverture = ouvertureLue(lu!.rows[0])
    return ecrit!.rowsAffected > 0
  }

  /** Les cordes d'un palier telles que la page les montre : ses trois énigmes, et celle que le Sphinx inventerait. */
  private cordesVues(profileId: string, profil: LigneDuProfil): { cordes: EnigmeProposee[]; inventee: CordeDuSphinx | null } {
    const trois = cordesDuPalier(profileId, profil.profondeur, profil.tirages, profil.faites)
    const quatrieme = cordeDuSphinx(profileId, profil.profondeur, profil.tirages, trois, profil.faites)
    const f = quatrieme && ficheDe(quatrieme)
    return {
      cordes: trois.flatMap(c => { const fiche = ficheDe(c); return fiche ? [proposee(c, fiche, profil.profondeur)] : [] }),
      // Ni son moule ni son titre : on ne sait pas ce qu'il invente avant de tirer sa corde.
      inventee: f ? { enigme: nomAuTelephone(f), niveau: f.niveau, chute: chuteDe(f.niveau, profil.profondeur) } : null,
    }
  }

  /** La page : sa profondeur, ses cordes, l'atelier, et ses énigmes laissées en route. */
  async page(profileId: string, nomDe: (profileId: string) => Promise<string | null>): Promise<PageDuPuits> {
    const [lu, ouverture] = await Promise.all([this.lire(profileId), this.ouvertPar()])
    const { parties } = lu
    let { profil } = lu
    // Son nom se lit de la mémoire des profils : supprimé depuis, le puits reste ouvert, sans nom.
    const descelleur = ouverture ? await nomDe(ouverture.profil).catch(() => null) : null
    this.retenir(profileId, profil, parties)
    // Un profil d'avant le barème : ses comptes, sa ligne d'expérience et ses trophées se refont une fois. Sous son verrou — une fin de partie en route passe d'abord.
    if (!this.comptes.has(profileId)) await this.unALaFois(profileId, () => this.rattraper(profileId, profil)).catch(e => console.error('[puits] le rattrapage des comptes n’a pas pu se faire :', e))
    // Ses énigmes écrites trouvées avant que l'atelier ne fasse descendre : leur palier, une fois (le 5 décembre 2026).
    // De la mémoire, sans rien lire : seul un profil qui en a et n'a pas été crédité va à la base, sous son verrou.
    let rattrape = 0
    if (this.comptes.get(profileId)?.comptes.atelierCredite !== true && Object.values(profil.faites).some(trouvee)) {
      const credit = await this.unALaFois(profileId, () => this.crediterLAtelier(profileId)).catch(e => void console.error('[puits] le rattrapage de l’atelier n’a pas pu se faire :', e))
      if (credit) {
        rattrape = credit.paliers
        profil = { ...profil, profondeur: credit.profondeur }
        this.retenir(profileId, profil, parties)
      }
    }
    return {
      profondeur: profil.profondeur,
      ...(rattrape > 0 && { rattrape }),
      ...this.cordesVues(profileId, profil),
      atelier: ATELIER,
      moules: MOULES_VUS,
      faites: faitesVues(profil.faites),
      enRoute: parties.filter(aDesCoups).flatMap((p): EnigmeEnRoute[] => {
        const f = ficheDe(p.corde)
        // « Une corde du puits » ne se dit que de celle qui ferait encore descendre : prise à un palier qu'il a quitté depuis, elle se finit comme à l'atelier.
        const origine: OrigineDUnePartie = p.origine === 'puits' && p.palier === profil.profondeur ? 'puits' : 'atelier'
        return f ? [{ partie: p.id, enigme: nomAuTelephone(f), moule: f.moule, titre: f.titre, niveau: f.niveau, origine, gestes: compteDe(p.gestes) }] : []
      }),
      ouvertPar: ouverture ? { nom: descelleur, le: ouverture.le } : null,
      // Ce que le palier suivant qui ouvre quelque chose lui garde : la margelle l'annonce, le Sphinx le détaille.
      prochain: prochainPalier(profil.profondeur),
    }
  }

  /**
   * Commencer une énigme : une corde de son palier (`{ corde: 0 | 1 | 2 }`),
   * celle que le Sphinx invente (`{ invente: true }`), une énigme écrite de
   * l'atelier (`{ enigme }`), une énigme tirée (`{ moule, niveau }`) — ou en
   * rouvrir une laissée en route (`{ partie }`).
   *
   * **Chaque énigme garde ses coups** (le souhait du propriétaire du
   * 29 novembre 2026 : quitter pour en faire une autre, sans voir la solution
   * de la première ni la perdre). Une énigme déjà en route se reprend telle
   * quelle, d'où qu'on la rouvre ; prise comme corde, elle devient une corde
   * de ce palier, et fera descendre. La neuvième fait oublier la plus
   * ancienne, sans rien coûter.
   */
  commencer(profileId: string, brut: unknown): Promise<PartieDuPuits | RefusDuPuits> {
    return this.unALaFois(profileId, async () => {
      const demande = (typeof brut === 'object' && brut !== null ? brut : {}) as Record<string, unknown>
      const { profil, parties } = await this.lire(profileId)
      if (typeof demande.partie === 'string') {
        const reprise = parties.find(p => p.id === demande.partie)
        const fiche = reprise && ficheDe(reprise.corde)
        if (!reprise || !fiche) return refus(409, 'Cette énigme n’est plus en route : reviens au puits')
        return this.partieVue(profil, reprise, fiche)
      }
      let corde: Corde | null = null
      let origine: OrigineDUnePartie = 'atelier'
      if (Number.isInteger(demande.corde)) {
        corde = cordesDuPalier(profileId, profil.profondeur, profil.tirages, profil.faites)[demande.corde as number] ?? null
        origine = 'puits'
      } else if (demande.invente === true) {
        corde = cordeDuSphinx(profileId, profil.profondeur, profil.tirages, cordesDuPalier(profileId, profil.profondeur, profil.tirages, profil.faites), profil.faites)
        // Aucun genre fini : la quatrième corde n'existe pas encore. La margelle ne la montre pas ; ce refus est pour la
        // page d'avant la mise en ligne, qui la tend toujours.
        if (!corde) return refus(409, 'Finis d’abord un genre de mon Livre : j’inventerai dans celui-là')
        origine = 'puits'
      } else if (typeof demande.enigme === 'string') {
        // Le nom que la page lui connaît — la clé d'une énigme à secret —, et la partie l'écrit sous son vrai nom.
        const nom = nomDuJour(demande.enigme)
        corde = ECRITES.has(nom) ? { id: nom } : null
      } else if (typeof demande.moule === 'string' && MOULES[demande.moule]?.tirer) {
        // Le verrou des inventions (le 5 décembre 2026, « que d'abord les gens finissent toutes les énigmes dans
        // l'original avant de pouvoir inventer ») : à l'atelier, le Sphinx n'invente dans un genre qu'une fois son Livre
        // fini. La page dessine le verrou de la même règle (`genreFini`) ; ce refus est pour celle d'avant la mise en
        // ligne, qui offre encore ses cinq niveaux. Une invention déjà en route se rouvre par sa partie, plus haut.
        if (!aFiniLeGenre(demande.moule, profil.faites)) return refus(409, 'Finis d’abord mes énigmes écrites de ce genre : elles sont au Livre')
        const niveau = Number.isInteger(demande.niveau) && (demande.niveau as number) >= 1 && (demande.niveau as number) <= 5 ? (demande.niveau as Niveau) : niveauDuPalier(profil.profondeur)
        corde = { moule: demande.moule, graine: graineHorsDuLivre(demande.moule, niveau, 1 + Math.floor(Math.random() * 1_000_000_000)), niveau }
      }
      // Les règles que sa page sait jouer s'écrivent dans la corde d'une partie neuve (`REGLES_DU_PUITS`) : sans elles —
      // une page ouverte avant la mise en ligne —, la partie se joue aux règles d'avant, des deux côtés.
      const regles = Number.isInteger(demande.regles) && (demande.regles as number) >= 2 ? Math.min(demande.regles as number, REGLES_DU_PUITS) : null
      if (corde && regles) corde = { ...corde, regles }
      const f = corde && ficheDe(corde)
      if (!corde || !f) return refus(404, 'Cette énigme n’existe pas : reviens au puits')
      const enRoute = parties.find(p => p.enigme === f.id)
      if (enRoute) {
        // Commencée à l'atelier, ou à un palier qu'il a quitté depuis : tirée comme corde, elle est de ce palier.
        if (origine === 'puits' && (enRoute.origine !== 'puits' || enRoute.palier !== profil.profondeur)) {
          await this.deps.client.execute({ sql: `UPDATE puits_parties SET origine = 'puits', palier = ? WHERE id = ? AND profile_id = ? AND issue IS NULL`, args: [profil.profondeur, enRoute.id, profileId] })
          enRoute.origine = 'puits'
          enRoute.palier = profil.profondeur
        }
        this.retenir(profileId, profil, parties)
        return this.partieVue(profil, enRoute, f)
      }
      const t = this.deps.maintenant()
      const neuve: LigneDePartie = { id: randomUUID(), corde, enigme: f.id, origine, graine: 1 + Math.floor(Math.random() * 2_000_000_000), gestes: [], palier: profil.profondeur, commencee: t }
      // Lues de la plus récente à la plus ancienne : ce qui dépasse la borne est au bout.
      const gardees = parties.slice(0, ENIGMES_EN_ROUTE_MAX - 1)
      const oubliees = parties.slice(ENIGMES_EN_ROUTE_MAX - 1)
      await this.deps.client.batch([
        ...oubliees.map((p): InStatement => ({ sql: `UPDATE puits_parties SET issue = 'laissee', finie_le = ? WHERE id = ? AND profile_id = ? AND issue IS NULL`, args: [t, p.id, profileId] })),
        { sql: 'INSERT INTO puits_parties (id, profile_id, corde, enigme, origine, palier, graine, commencee_le) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', args: [neuve.id, profileId, JSON.stringify(corde), f.id, origine, profil.profondeur, neuve.graine, t] },
      ], 'write')
      this.retenir(profileId, profil, [neuve, ...gardees])
      return this.partieVue(profil, neuve, f)
    })
  }

  /**
   * Des gestes de plus (`{ depuis, gestes }`, `depuis` le nombre de gestes
   * que le téléphone croit déjà envoyés). Le serveur rejoue la partie entière :
   * un geste refusé par la règle arrête la liste là, et la fin — gagnée, ou
   * ensablée quand les essais sont épuisés — ne vient que du rejeu. Renvoyer
   * des gestes déjà reçus ne change rien : le réseau peut bégayer.
   *
   * **La borne ne compte que l'essai en cours** (`GESTES_MAX`, le 5 décembre
   * 2026) : une liste trop longue se tasse — ce qui précède son dernier départ
   * devient un report —, et seul un essai trop long à lui seul est refusé. Les
   * rangs que le téléphone et le serveur se disent se comptent depuis le départ
   * de la partie (`compteDe`), jamais à la longueur d'une liste : le téléphone
   * garde la sienne entière pendant que le serveur tasse. Et **une énigme
   * résolue ne se refuse pas pour sa longueur** : elle finit, sa liste ne
   * grandira plus.
   */
  jouer(profileId: string, partieId: string, brut: unknown): Promise<IssueDesGestes | RefusDuPuits> {
    return this.unALaFois(profileId, async () => {
      const envoi = (typeof brut === 'object' && brut !== null ? brut : {}) as Record<string, unknown>
      const recus = lireDesGestes(envoi.gestes)
      const depuis = envoi.depuis
      if (!recus || !Number.isInteger(depuis) || (depuis as number) < 0) return refus(400, 'Ces coups ne se lisent pas : recharge la page')
      const lu = await this.lireUne(profileId, partieId)
      const { partie } = lu
      if (!partie) return refus(409, 'Cette partie est finie : reviens au puits')
      // Jugée aux réponses que le Sphinx acceptait à son départ : son rejeu ne change jamais.
      const brute = ficheDe(partie.corde)
      const f = brute && this.jugee(brute, partie.commencee)
      const m = f && MOULES[f.moule]
      if (!f || !m) return refus(409, 'Cette énigme n’existe plus : reviens au puits')
      const tenus = compteDe(partie.gestes)
      // Le téléphone a pris de l'avance sur ce que le serveur tient : il renverra tout depuis là.
      if ((depuis as number) > tenus) return { gestes: tenus }
      const neufs = recus.slice(tenus - (depuis as number))
      const tous = [...partie.gestes, ...neufs]
      const r = rejouer(m, f, partie.graine, tous)
      const lus = tous.slice(0, r.lus)
      const gagnee = !!r.fin && 'gagne' in r.fin
      // Trop longue, la liste se tasse : l'essai en cours, sous le report de ceux d'avant. `r` s'est arrêté où `lus`
      // s'arrête : son départ et son report sont ceux de cette liste-là.
      const gardes = lus.length > GESTES_MAX ? tasser(lus, r) : lus
      if (gardes.length > GESTES_MAX && !gagnee) return refus(400, TROP_DE_COUPS)
      // Une énigme à secret : sa vue d'après, et la phrase d'une défaite que ces gestes viennent de coûter — le téléphone
      // ne peut ni l'une ni l'autre, il n'a pas la règle. Des essais épuisés ne l'ensablent plus (`rejouer`) : là où elle
      // ferait descendre — une corde, une énigme écrite jamais faite —, le Sphinx dit ce qu'il reste pour descendre,
      // puis, une fois, qu'on peut chercher encore.
      const descend = promesseDe(lu.profil, partie, f) > 0
      const secret = this.vueDuSecret(f, r, descend)
      const defaite = secret && r.fin && 'perdu' in r.fin ? r.fin.perdu : undefined
      const perdu = defaite && descend && f.essais != null && r.defaites <= f.essais ? `${defaite} ${resteDit(f.essais - r.defaites)}` : defaite
      const issue: IssueDesGestes = { gestes: compteDe(gardes), ...(r.refus && { refus: r.refus }), ...(secret && { secret }), ...(perdu && { perdu }) }
      if (!gagnee) {
        if (compteDe(gardes) > tenus) {
          await this.deps.client.execute({ sql: 'UPDATE puits_parties SET gestes = ? WHERE id = ? AND profile_id = ? AND issue IS NULL', args: [JSON.stringify(gardes), partie.id, profileId] })
          this.retenirEnRoute(profileId, partie.id, f.titre)
        }
        return issue
      }
      issue.fin = await this.finir(profileId, lu, partie, f, gardes, gagnee ? { etoiles: etoilesDe(m, f, this.verdictDe(m, f), r) } : null, r)
      return issue
    })
  }

  /** « Je donne ma langue au chat » : l'énigme s'ensable, et au puits ses cordes changent. */
  abandonner(profileId: string, partieId: string): Promise<FinDUnePartie | RefusDuPuits> {
    return this.unALaFois(profileId, async () => {
      const lu = await this.lireUne(profileId, partieId)
      const { partie } = lu
      if (!partie) return refus(409, 'Cette partie est finie : reviens au puits')
      const brute = ficheDe(partie.corde)
      const f = brute && this.jugee(brute, partie.commencee)
      if (!f) return refus(409, 'Cette énigme n’existe plus : reviens au puits')
      const m = MOULES[f.moule]
      return this.finir(profileId, lu, partie, f, partie.gestes, null, m ? rejouer(m, f, partie.graine, partie.gestes) : null, { langueAuChat: true })
    })
  }

  /**
   * « Tu veux voir la plus courte ? » : la solution d'une énigme écrite qu'il a
   * déjà résolue lui est montrée, et ses gains s'arrêtent à sa note — la
   * rejouer pour trois étoiles ne prouverait plus rien. C'est la page qui le
   * dit, et sa parole suffit : elle ne peut que lui retirer.
   */
  voirLaSolution(profileId: string, brut: unknown): Promise<{ vue: boolean }> {
    return this.unALaFois(profileId, async () => {
      const dite = typeof brut === 'object' && brut !== null ? (brut as { enigme?: unknown }).enigme : undefined
      // Le nom que la page lui connaît : sa clé, pour une énigme à secret (`nomAuTelephone`).
      const enigme = typeof dite === 'string' ? nomDuJour(dite) : undefined
      if (enigme === undefined || !ECRITES.has(enigme)) return { vue: false }
      const { profil } = await this.lire(profileId)
      const avant = profil.faites[enigme]
      // Pas résolue, ou sa note déjà figée : rien à retenir. Ses comptes ne bougent pas — figée à sa note, elle paie ce qu'elle payait.
      if (avant?.e !== 'or' || avant.gel !== undefined) return { vue: false }
      await this.deps.client.execute({ sql: 'UPDATE puits_profils SET faites = ? WHERE profile_id = ?', args: [JSON.stringify({ ...profil.faites, [enigme]: apresLaSolution(avant) }), profileId] })
      return { vue: true }
    })
  }

  /**
   * La fin d'une partie, le résumé du profil et ses comptes, d'un seul lot :
   * l'un ne s'écrit pas sans l'autre. Puis ce qu'elle rapporte, pas à pas —
   * chaque pas qui tombe le dit au journal et laisse passer le suivant : sa
   * ligne d'expérience et ses trophées se refont entiers à la fin suivante.
   */
  private async finir(
    profileId: string,
    lu: ProfilEtComptes,
    partie: LigneDePartie,
    f: Fiche,
    gestes: readonly Geste[],
    gagnee: { etoiles: 1 | 2 | 3 } | null,
    r: Rejeu<unknown> | null,
    comment?: { langueAuChat: true },
  ): Promise<FinDUnePartie> {
    const { profil } = lu
    // Une corde ne fait descendre de sa chute que du palier où on l'a prise : une autre, résolue entre-temps, a déjà fait
    // descendre. Ailleurs — à l'atelier, ou reprise d'un palier quitté —, une énigme écrite fait descendre d'un palier la
    // première fois qu'on la trouve (`promesseDe`, le 5 décembre 2026) ; une inventée, jamais. Et toujours trouvée dans
    // ses essais (`peutDescendre`) : au-delà, elle se résout, mais on reste au palier — des essais sans fin auraient fait
    // descendre à coup sûr.
    const duPalier = partie.origine === 'puits' && partie.palier === profil.profondeur
    const deSonPalier = !!gagnee && duPalier
    const promise = gagnee ? promesseDe(profil, partie, f) : 0
    const horsDesEssais = promise > 0 && !!r && !peutDescendre(f, r)
    const chute = horsDesEssais ? 0 : promise
    const t = this.deps.maintenant()
    const jour = jourDe(t)
    const sous = cleDeLaPartie(partie.id)
    const faites = { ...profil.faites }
    // Ses comptes d'avant, relus de ses énigmes : un profil d'avant le barème n'a pas encore sa ligne, et sa première fin ne doit pas lui dire tout son passé gagné d'un coup.
    const avant = comptesRelus(lu.comptes, profil.faites, ecriteDe)
    let comptes: ComptesDuPuits = { ...avant, tirees: { ...avant.tirees } }
    // À sa première tentative : jamais faite — ni résolue, ni ensablée —, sans malheur ni « recommencer », ni pas soufflé.
    // Lu de ses tours, pas de ses gestes : une liste tassée ne garde plus ses « recommencer » (`tasser`).
    const premiereTentative = !!r && r.defaites === 0 && r.indices === 0 && r.tours === 0 && (f.tiree || profil.faites[f.id] === undefined)
    if (!f.tiree) {
      // L'or d'une énigme ne se reprend pas ; sa note payée, elle, suit ce qu'il en a vu (`apresUnePartie`).
      faites[f.id] = apresUnePartie(faites[f.id], socleDuMoule(f.moule) ?? 'chemin', gagnee)
    } else if (gagnee) {
      // Une énigme tirée ne se retient pas une à une : il y en a sans fin. Elle compte pour son genre ; et à l'atelier, où
      // elle ne fait pas descendre, les premières du jour paient.
      comptes.tirees[f.moule] = (comptes.tirees[f.moule] ?? 0) + 1
      // Le Virtuose : au plus haut niveau, à trois étoiles — au puits comme à l'atelier, comme les pistes de socle.
      if (gagnee.etoiles === 3 && f.niveau === NIVEAU_DU_VIRTUOSE) comptes.tireesAuCinq = (comptes.tireesAuCinq ?? 0) + 1
      const duJour = comptes.jour === jour ? (comptes.duJour ?? 0) : 0
      if (partie.origine === 'atelier' && duJour < ENIGMES_TIREES_PAYEES_PAR_JOUR) comptes = { ...comptes, payees: comptes.payees + 1, jour, duJour: duJour + 1 }
    }
    // Ensablée au puits, ses cordes se retirent : on ne lui repropose pas celle qu'il vient de laisser.
    const tirages = profil.tirages + (!gagnee && partie.origine === 'puits' ? 1 : 0)
    const apres: LigneDuProfil = { profondeur: profil.profondeur + chute, tirages, faites }
    comptes = comptesRelus(comptes, faites, ecriteDe)
    // Sans filet ne compte que les cordes de son palier — une énigme de l'atelier, ou d'un palier d'avant, n'y touche
    // pas — ; Le Chat du Sphinx, chaque langue au chat, où qu'elle soit donnée.
    if (duPalier) comptes.filet = filetApres(comptes.filet, chute)
    if (comment?.langueAuChat) comptes.chats = (comptes.chats ?? 0) + 1
    // Rien à lui rattraper de l'atelier d'avant : aucune énigme écrite trouvée avant cette partie — celle-ci descend déjà
    // à la règle du jour. Sinon le rattrapage attend sa prochaine visite de la page (`crediterLAtelier`), et le pose.
    if (!comptes.atelierCredite && !Object.values(profil.faites).some(trouvee)) comptes.atelierCredite = true
    // Son compagnon grandit au puits comme ailleurs : ce qu'il trouve lui-même le nourrit, retenu sous celui de sa niche
    // dans le lot même de la fin — rejouée, elle ne nourrit pas deux fois.
    const nourrit = enigmesQuiNourrissent(avant, comptes, gagnee && f.tiree ? { origine: partie.origine } : null)
    const niche = nourrit > 0 ? (this.deps.profils?.compagnonDeLaNicheDe?.(profileId) ?? null) : null
    if (niche) comptes.compagnons = { ...comptes.compagnons, [niche]: (comptes.compagnons?.[niche] ?? 0) + nourrit }
    const stats = statsDuPuits(apres.profondeur, comptes, socleDuMoule)
    const exploits = { ...comptes.exploits }
    if (gagnee?.etoiles === 3 && f.niveau === NIVEAU_DU_PREMIER_REGARD && premiereTentative) exploits[EXPLOIT_DU_PREMIER_REGARD] ??= sous
    if (stats.genres >= NOMBRE_DE_GENRES) exploits[EXPLOIT_DES_GENRES] ??= sous
    if ((comptes.filet ?? 0) >= CORDES_SANS_FILET) exploits[EXPLOIT_SANS_FILET] ??= sous
    if (livreReferme(comptes, LIVRE)) exploits[EXPLOIT_DU_LIVRE] ??= sous
    if (gagnee && r && r.defaites >= DEFAITES_DE_L_ENTETE) exploits[EXPLOIT_DE_L_ENTETE] ??= sous
    if ((comptes.chats ?? 0) >= LANGUES_AU_CHAT_DU_CHAT) exploits[EXPLOIT_DU_CHAT] ??= sous
    // Un exploit qui tombe sans victoire — Le Chat du Sphinx, à une langue au chat — se paie aussi sur-le-champ : sans
    // quoi il attendait la prochaine énigme résolue pour se dire.
    const exploitNeuf = Object.keys(exploits).some(cle => !Object.hasOwn(comptes.exploits ?? {}, cle))
    if (Object.keys(exploits).length > 0) comptes.exploits = exploits
    // L'Éclat : une fois par jour de Paris, à la première corde du puits résolue — le jour se retient dans le lot même, le tirage vient après.
    const tireLEclat = !!gagnee && partie.origine === 'puits' && comptes.eclat !== jour
    if (tireLEclat) comptes.eclat = jour
    // La dernière énigme écrite de son genre : son Livre y est fini, le Sphinx y invente désormais à l'atelier, et la fin
    // le dit. Un genre qui n'invente pas — les devinettes — n'a rien à ouvrir.
    const finitLeGenre = !!gagnee && !f.tiree && !!MOULES[f.moule]?.tirer && !aFiniLeGenre(f.moule, profil.faites) && aFiniLeGenre(f.moule, faites)
    const issue = gagnee ? 'gagnee' : 'ensablee'
    // Le joueur lit la même fin — l'énigme s'ensable —, mais le journal distingue la langue au chat des essais épuisés :
    // le QG y lit une énigme trop dure, ou une qu'on ne comprend pas (`issueLue`, `shared/qgPuits.ts`).
    const issueEcrite = gagnee ? 'gagnee' : comment?.langueAuChat ? 'chat' : 'ensablee'
    const siFinie = [partie.id, profileId, t, issueEcrite]
    const rangement = ouSeRangeLePouce(partie.corde, f)
    // Une corde prise à un palier qu'il a quitté se finit comme à l'atelier, et s'écrit telle : `origine = 'puits'` avec une
    // chute ne dit plus qu'une corde de son palier — ce que la mission du jour compte (`campagne.activiteDepuis`), et pas
    // l'atelier, qui fait descendre aussi.
    const origineEcrite: OrigineDUnePartie = duPalier ? 'puits' : 'atelier'
    const lot: InStatement[] = [
      { sql: 'UPDATE puits_parties SET gestes = ?, issue = ?, etoiles = ?, chute = ?, origine = ?, finie_le = ? WHERE id = ? AND profile_id = ? AND issue IS NULL', args: [JSON.stringify(gestes), issueEcrite, gagnee?.etoiles ?? null, chute, origineEcrite, t, partie.id, profileId] },
      {
        sql: `INSERT INTO puits_profils (profile_id, profondeur, tirages, faites) SELECT ?, ?, ?, ? ${SI_ELLE_VIENT_DE_FINIR}
              ON CONFLICT(profile_id) DO UPDATE SET profondeur = excluded.profondeur, tirages = excluded.tirages, faites = excluded.faites`,
        args: [profileId, apres.profondeur, apres.tirages, JSON.stringify(apres.faites), ...siFinie],
      },
      {
        sql: `INSERT INTO puits_comptes (profile_id, profondeur, comptes) SELECT ?, ?, ? ${SI_ELLE_VIENT_DE_FINIR}
              ON CONFLICT(profile_id) DO UPDATE SET profondeur = excluded.profondeur, comptes = excluded.comptes`,
        args: [profileId, apres.profondeur, JSON.stringify(comptes), ...siFinie],
      },
      // Son pouce sur cette énigme, s'il en a déjà donné un — rejouée à l'atelier, l'écran de fin le montre pressé : dans
      // ce lot, pas un aller-retour de plus.
      { sql: 'SELECT pouce FROM puits_avis WHERE profile_id = ? AND moule = ? AND enigme = ?', args: [profileId, rangement.moule, rangement.enigme] },
    ]
    const ecrits = await this.deps.client.batch(lot, 'write')
    const pouce = pouceLu(ecrits[3]?.rows[0]?.pouce)
    // Finie ailleurs entre sa lecture et ce lot — l'autre serveur d'une mise en ligne — : rien ne s'est écrit, et rien ne se paie deux fois.
    const ecrite = (ecrits[0]?.rowsAffected ?? 0) > 0
    // Ses autres énigmes en route attendent toujours : seule celle-ci quitte la mémoire de l'accueil.
    const tenu = this.memoire.get(profileId)
    this.memoire.set(profileId, { profondeur: ecrite ? apres.profondeur : (tenu?.profondeur ?? profil.profondeur), enRoute: (tenu?.enRoute ?? []).filter(p => p.partie !== partie.id) })
    let gains: GainsDuPuits | undefined
    let divins: DivinDescendu[] = []
    if (ecrite) {
      this.comptes.set(profileId, { profondeur: apres.profondeur, comptes })
      const du = { xp: xpDuPuits(apres.profondeur, comptes) - xpDuPuits(profil.profondeur, avant), confettis: confettisDuPuits(apres.profondeur, comptes) - confettisDuPuits(profil.profondeur, avant) }
      const paye: Pick<GainsDuPuits, 'recompenses' | 'legendaires' | 'eclat'> = gagnee || exploitNeuf ? await this.payer(profileId, sous, { profondeur: apres.profondeur, comptes, stats }, t, tireLEclat ? jour : null) : {}
      if (du.xp > 0 || du.confettis > 0 || paye.recompenses?.length || paye.legendaires?.length || paye.eclat) gains = { xp: Math.max(0, du.xp), confettis: Math.max(0, du.confettis), ...paye }
      // Ce qu'une corde qui a fait descendre fait descendre à son tour : le puits apporte ses faits, `core/divins.ts` juge
      // (invariant 21) — jamais un seuil recopié ici. Rangé sous la partie, une seule fois ; sa fin l'annonce à part de ses trophées.
      // Une corde de son palier seulement : le palier de l'atelier ne se présente à aucun juge — on y choisit son énigme.
      if (deSonPalier && chute > 0) divins = await this.divinsDeLaCorde(profileId, sous, { avant: profil.profondeur, apres: apres.profondeur, niveau: f.niveau, etoiles: gagnee.etoiles, premiereTentative }, t)
      // Nourri, il grandit à la fin, jamais pendant l'énigme ; une panne le laisse grandir à la lecture suivante de sa niche.
      if (niche) {
        try {
          await this.deps.profils?.faireGrandir?.(profileId)
        } catch (e) {
          console.error('[puits] le compagnon n’a pas pu grandir :', e)
        }
      }
    }
    // Finie, une énigme à secret se révèle : sa réponse et son pourquoi, que le téléphone n'a jamais eus — et la phrase de sa
    // victoire, qu'il ne sait pas compter.
    const m = secretDe(f.moule)
    const revele = m && r ? (m.reveler?.(f, r.etat) ?? f.explication ?? []) : undefined
    const bilan = m && r && gagnee ? bilanDe(m, f, this.verdictDe(m, f), r) : undefined
    return {
      issue,
      ...(gagnee && { etoiles: gagnee.etoiles }),
      chute,
      profondeur: ecrite ? apres.profondeur : profil.profondeur,
      ...(horsDesEssais && { horsDesEssais: true as const }),
      ...(finitLeGenre && ecrite && { genreFini: true as const }),
      ...(bilan && { bilan }),
      ...(revele && { revele }),
      ...(gains && { gains }),
      ...(divins.length > 0 && { divins }),
      ...(pouce && { pouce }),
    }
  }

  /** Les Divins qu'une corde résolue fait descendre, rangés sous elle et racontés à leur porteur. Sous son filet, comme chaque pas de `payer` : une panne se dit au journal, la partie reste gagnée. */
  private async divinsDeLaCorde(profileId: string, sous: string, corde: Parameters<typeof divinsDuPuits>[0], quand: number): Promise<DivinDescendu[]> {
    const cles = divinsDuPuits(corde)
    if (cles.length === 0 || !this.deps.profils) return []
    try {
      return raconter((await this.deps.profils.ranger(profileId, sous, cles, quand)).filter(estUnDivin))
    } catch (e) {
      console.error('[puits] un Divin n’a pas pu se ranger :', e)
      return []
    }
  }

  /**
   * Ce qu'une énigme résolue fait tomber, au magasin des profils : sa ligne
   * d'expérience réécrite entière, ses trophées jugés sur ses statistiques, et
   * l'Éclat du jour. Chaque pas sous son filet : une panne se dit au journal,
   * la partie reste gagnée, et la fin suivante refait la ligne et les trophées.
   */
  private async payer(profileId: string, sous: string, apres: { profondeur: number; comptes: ComptesDuPuits; stats: StatsDuPuits }, quand: number, jourDeLEclat: string | null): Promise<Pick<GainsDuPuits, 'recompenses' | 'legendaires' | 'eclat'>> {
    const profils = this.deps.profils
    if (!profils) return {}
    const paye: Pick<GainsDuPuits, 'recompenses' | 'legendaires' | 'eclat'> = {}
    const tenter = async (quoi: string, faire: () => Promise<void>) => { try { await faire() } catch (e) { console.error(`[puits] ${quoi} n’a pas pu s’écrire :`, e) } }
    await tenter('la ligne d’expérience', async () => void (await profils.ecrireXpDuPuits(profileId, xpDuPuits(apres.profondeur, apres.comptes))))
    await tenter('les trophées', async () => {
      const tombes = await profils.accorderLesTropheesDuPuits(profileId, sous, apres.stats, apres.comptes.exploits ?? {}, quand)
      if (tombes.recompenses.length > 0) paye.recompenses = tombes.recompenses
      if (tombes.legendaires.length > 0) paye.legendaires = tombes.legendaires
    })
    // Jamais rejoué : le jour est déjà retenu dans le lot de la fin, une panne ici perd le tirage, pas deux.
    if (jourDeLEclat) await tenter('l’Éclat du jour', async () => { const eclat = await profils.tirerUnEclat(profileId, cleDuJourAuPuits(jourDeLEclat), CHANCE_ECLAT_DU_PUITS); if (eclat) paye.eclat = eclat.avatar })
    return paye
  }

  /**
   * Un profil qui avait joué avant le barème n'a pas encore sa ligne de comptes :
   * elle se refait une fois de ses énigmes faites, sa ligne d'expérience et ses
   * trophées avec. Appelé à la page, quand la mémoire ne le connaît pas.
   */
  private async rattraper(profileId: string, profil: LigneDuProfil): Promise<void> {
    if (this.comptes.has(profileId) || (profil.profondeur <= 0 && Object.keys(profil.faites).length === 0)) return
    // L'autre serveur d'une mise en ligne a pu l'écrire depuis le réveil d'ici : sa ligne fait foi, et rien ne se repaie.
    const deja = (await this.deps.client.execute({ sql: 'SELECT profondeur, comptes FROM puits_comptes WHERE profile_id = ?', args: [profileId] })).rows[0]
    if (deja) return void this.comptes.set(profileId, { profondeur: Number(deja.profondeur) || 0, comptes: comptesLus(deja.comptes) })
    const comptes = comptesRelus(AUCUN_COMPTE, profil.faites, ecriteDe)
    await this.deps.client.execute({ sql: 'INSERT INTO puits_comptes (profile_id, profondeur, comptes) VALUES (?, ?, ?) ON CONFLICT(profile_id) DO NOTHING', args: [profileId, profil.profondeur, JSON.stringify(comptes)] })
    this.comptes.set(profileId, { profondeur: profil.profondeur, comptes })
    await this.payer(profileId, CLE_DU_RATTRAPAGE, { profondeur: profil.profondeur, comptes, stats: statsDuPuits(profil.profondeur, comptes, socleDuMoule) }, this.deps.maintenant(), null)
  }

  /**
   * Le rattrapage de l'atelier (le 5 décembre 2026, « les originaux déjà résolus à l'atelier sont crédités
   * rétroactivement d'un palier chacun », validé par le propriétaire) : depuis ce jour, une énigme écrite fait
   * descendre d'un palier la première fois qu'on la trouve hors d'une corde ; celles qu'il avait trouvées avant sans
   * descendre — à l'atelier, ou d'un palier quitté — lui rendent ce palier, une fois. Trouvée, pas apprise (`trouvee`),
   * et jamais une énigme dont une partie a déjà fait descendre : son palier est pris. Ce qu'il a trouvé après ses
   * essais compte aussi — le journal ne le dit pas sans rejouer chaque partie, et le doute profite au joueur.
   *
   * Relu de la base, sous le verrou du profil : l'autre serveur d'une mise en ligne a pu le faire. Le drapeau
   * (`ComptesDuPuits.atelierCredite`) et les paliers s'écrivent d'un lot, chacun gardé par le drapeau même : rejoué,
   * rien ne se crédite deux fois. Puis sa ligne d'expérience et ses trophées de profondeur, par `payer` — aucun Divin :
   * ce n'est pas une corde. Rend ce qu'il a crédité, ou rien.
   */
  private async crediterLAtelier(profileId: string): Promise<{ paliers: number; profondeur: number } | null> {
    const [resume, ligne, descendues] = await this.deps.client.batch(
      [
        { sql: LIRE_LE_PROFIL, args: [profileId] },
        { sql: 'SELECT profondeur, comptes FROM puits_comptes WHERE profile_id = ?', args: [profileId] },
        // Par l'index des descentes, puis la ligne de chacune pour son énigme : une fois par profil, jamais sur un chemin de jeu.
        { sql: `SELECT enigme FROM puits_parties WHERE profile_id = ? AND issue = 'gagnee' AND chute > 0`, args: [profileId] },
      ],
      'read',
    )
    const profil = profilLu(resume!.rows[0])
    const comptes = comptesLus(ligne!.rows[0]?.comptes)
    // Déjà fait — ici à une visite d'avant, ou par l'autre serveur : la mémoire l'apprend, et ne reviendra plus.
    if (comptes.atelierCredite) {
      this.comptes.set(profileId, { profondeur: Number(ligne!.rows[0]?.profondeur) || 0, comptes })
      return null
    }
    const prises = new Set(descendues!.rows.map(l => nomDuJour(String(l.enigme))))
    const paliers = Object.entries(profil.faites).filter(([enigme, faite]) => ECRITES.has(enigme) && trouvee(faite) && !prises.has(enigme)).length * CHUTE_DE_L_ATELIER
    const profondeur = profil.profondeur + paliers
    const apres: ComptesDuPuits = { ...comptesRelus(comptes, profil.faites, ecriteDe), atelierCredite: true }
    const pasEncore = `json_extract(comptes, '$.atelierCredite') IS NULL`
    const ecrits = await this.deps.client.batch(
      [
        // D'abord le résumé, tant que le drapeau n'est pas posé ; puis le drapeau. Dans cet ordre : le second fermerait la porte du premier.
        { sql: `UPDATE puits_profils SET profondeur = profondeur + ? WHERE profile_id = ? AND NOT EXISTS (SELECT 1 FROM puits_comptes WHERE profile_id = ? AND NOT (${pasEncore}))`, args: [paliers, profileId, profileId] },
        {
          sql: `INSERT INTO puits_comptes (profile_id, profondeur, comptes) VALUES (?, ?, ?)
                ON CONFLICT(profile_id) DO UPDATE SET profondeur = excluded.profondeur, comptes = excluded.comptes WHERE json_extract(puits_comptes.comptes, '$.atelierCredite') IS NULL`,
          args: [profileId, profondeur, JSON.stringify(apres)],
        },
      ],
      'write',
    )
    // Crédité ailleurs entre la lecture et ce lot : rien ne s'est écrit ici, et la mémoire le saura à sa fin de partie suivante.
    if ((ecrits[1]?.rowsAffected ?? 0) === 0) return null
    this.comptes.set(profileId, { profondeur, comptes: apres })
    if (paliers === 0) return null
    await this.payer(profileId, CLE_DU_CREDIT_DE_L_ATELIER, { profondeur, comptes: apres, stats: statsDuPuits(profondeur, apres, socleDuMoule) }, this.deps.maintenant(), null)
    return { paliers, profondeur }
  }

  /** « D'autres cordes » : les trois se retirent, et celle du Sphinx avec elles, sans rien coûter. */
  autresCordes(profileId: string): Promise<{ cordes: EnigmeProposee[]; inventee: CordeDuSphinx | null }> {
    return this.unALaFois(profileId, async () => {
      const { profil } = await this.lire(profileId)
      const tirages = profil.tirages + 1
      await this.deps.client.execute({
        sql: `INSERT INTO puits_profils (profile_id, profondeur, tirages, faites) VALUES (?, ?, ?, ?)
              ON CONFLICT(profile_id) DO UPDATE SET tirages = excluded.tirages`,
        args: [profileId, profil.profondeur, tirages, JSON.stringify(profil.faites)],
      })
      return this.cordesVues(profileId, { ...profil, tirages })
    })
  }

  /** Un profil supprimé emporte ses parties et son résumé. */
  async oublierProfil(profileId: string): Promise<void> {
    await this.deps.client.batch([
      { sql: 'DELETE FROM puits_parties WHERE profile_id = ?', args: [profileId] },
      { sql: 'DELETE FROM puits_profils WHERE profile_id = ?', args: [profileId] },
      { sql: 'DELETE FROM puits_comptes WHERE profile_id = ?', args: [profileId] },
      // Ses pouces et ses contestations : ce qu'il a dit. Une réponse déjà acceptée reste juste — c'est devenu le contenu.
      { sql: 'DELETE FROM puits_avis WHERE profile_id = ?', args: [profileId] },
      { sql: 'DELETE FROM puits_contestations WHERE profile_id = ?', args: [profileId] },
    ], 'write')
    this.memoire.delete(profileId)
    this.comptes.delete(profileId)
    // S'il avait descellé le puits, son nom ne s'y lit plus (la lecture du nom ne trouve plus personne) ; le puits, lui,
    // reste ouvert, et la date de son ouverture avec.
  }
}

// Sous quoi se range ce que le puits fait tomber : jamais le nom d'une soirée — une soirée retirée n'emporte rien du puits.
/** Les trophées d'une partie, et l'exploit qu'elle a donné. */
const cleDeLaPartie = (partieId: string) => `#puits:${partieId}`
/** L'Éclat d'un jour de Paris. */
const cleDuJourAuPuits = (jour: string) => `#puits:${jour}`
/** Ce qu'un profil d'avant le barème tenait déjà, donné une fois. */
const CLE_DU_RATTRAPAGE = '#puits:rattrapage'
/** Ce que les paliers rendus par l'atelier font tomber (`crediterLAtelier`), une fois. */
const CLE_DU_CREDIT_DE_L_ATELIER = '#puits:atelier'

/** La ligne de `meta` qui retient qui a descellé le puits, et quand : `{ profil, le }`. */
export const DRAPEAU_DE_L_OUVERTURE = 'puits_ouvert_par'
