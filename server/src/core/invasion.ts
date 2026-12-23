// L'Invasion au serveur (`shared/invasion.ts` pour les règles ; la maquette,
// les décisions et le plan : `retours/2026-12-06/l-invasion/`). Ce magasin
// tient les saisons que le QG programme, les voix et les batailles du jour,
// et la carte de la saison qui tourne — refaite du journal des réponses en mémoire
// par le pli pur (`etatDeLaSaison`), gardée tant que rien ne change. Les
// assauts eux-mêmes sont des parties de la campagne (`mode = 'invasion'`,
// `CampagneStore.commencerUnAssaut`) : ce magasin juge, avant, que la saison
// tourne et que le territoire est au front.

import { randomUUID } from 'node:crypto'
import type { Client, InStatement } from '@libsql/client'
import type { PorteDeLaCampagne } from './porteDeLaCampagne'
import type { DemandeDAssaut, DemandeDeCharge } from './campagne'
import { jourAvant, jourDe, jourValide } from '../../../shared/jour'
import { minuitDe } from '../../../shared/qg'
import { nomsAffiches } from '../../../shared/homonymes'
import { SUJETS, sujetParCle } from '../../../shared/sujets'
import type { Niveau } from '../../../shared/campagne'
import {
  ANNEAUX,
  BASE,
  BATAILLE,
  OBJECTIF_PAR_TETE,
  frontsOfferts,
  lectureDeLaSaison,
  frontsDuJour,
  minuitApres,
  sujetTireAuSort,
  candidatsAuTirage,
  estTireeAuSort,
  PRESENTS_MONTRES,
  issueDuVote,
  tientUneBataille,
  voisinsDe,
  type BatailleAuQg,
  type BatailleDeDemain,
  type BatailleLue,
  type BatailleVue,
  type OuvertureDeLaSaison,
  type PropositionDeBataille,
  type VoteDeDemain,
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
  tombeAuBonus,
  vaisseauDeLaSaison,
  valeurDuHeros,
  type Anneau,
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
  PREFIXE_D_UN_PARTI,
  estUnParti,
} from '../../../shared/invasion'

/** Ce que l'Invasion demande à la campagne : ses assauts. */
export interface CampagneDeLInvasion {
  commencerUnAssaut(profileId: string, demande: DemandeDAssaut): Promise<AssautVu>
  /** `finDeLaSaison` : passé elle, l'assaut s'arrête là et sa réponse se refuse. */
  repondreALAssaut(profileId: string, id: string, index: number, choix: unknown, finDeLaSaison?: (saison: string) => number | null): Promise<ReponseDAssaut>
  /** La charge du jour (le 14 décembre 2026) : une par jour, hors quota, sur le lieu et le thème de la bataille. */
  commencerUneCharge(profileId: string, demande: DemandeDeCharge): Promise<AssautVu>
  /** L'assaut laissé en route dans la saison — jamais la charge d'hier, finie à minuit. */
  assautEnCours(profileId: string, saison: string, depuisMinuit: number): Promise<AssautVu | null>
  /**
   * L'assaut qu'il a laissé en route dans la saison, ceux qu'il a commencés depuis minuit hors charge, et les bonnes
   * réponses de sa charge du jour (null : pas menée) : d'un aller-retour.
   */
  sesAssauts(profileId: string, saison: string, depuisMinuit: number): Promise<SesAssauts>
  /** Combien chaque sujet a de questions à chaque marche : le vote d'une bataille n'admet que ceux qui tiennent son mélange. */
  marchesDesSujets(): Promise<ReadonlyMap<string, Readonly<Partial<Record<Niveau, number>>>>>
}

/** Ses assauts tels que la campagne les lit d'un aller-retour (`CampagneDeLInvasion.sesAssauts`). */
export interface SesAssauts {
  enCours: AssautVu | null
  duJour: number
  charge: number | null
}

/** Une voix pour la bataille d'un jour : le profil, son sujet, et l'instant où elle s'y est posée. */
interface VoixRec {
  jour: string
  qui: string
  sujet: string
  pose: number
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

export class InvasionStore {
  private saisons = new Map<string, SaisonRec>()
  private carte: { saison: string; modifieLe: number; assauts: number; batailles: number; le: number; etat: EtatDeLaSaison } | null = null
  /** Les voix de chaque saison, lues au réveil : une par profil et par jour, quelques milliers par saison au plus. */
  private voix = new Map<string, VoixRec[]>()
  /** Les batailles figées de chaque saison, par leur jour (`invasion_batailles`) : l'ouverture, puis une par jour voté. */
  private batailles = new Map<string, Map<string, BatailleLue>>()
  /** Chaque bataille figée, ou rendue par un profil supprimé, change la carte : elle se refait. */
  private versionDesBatailles = 0
  /**
   * Le verrou des batailles : un figeage ou un vote à la fois. Deux lectures de front après minuit n'en figent qu'un,
   * et relisent le même ; deux voix de front d'un même profil ne s'écrivent pas deux fois en mémoire ; et une voix
   * n'est jamais écrite pendant qu'on fige — ni pour un jour déjà figé.
   */
  private verrouDesBatailles: Promise<unknown> = Promise.resolve()
  /** Les jours (`saison|jour`) où aucun thème n'a pu se tirer : pas de bataille, et on ne retente pas à chaque lecture. */
  private sansTirage = new Set<string>()

  private sousLeVerrouDesBatailles<T>(geste: () => Promise<T>): Promise<T> {
    const suite = this.verrouDesBatailles.then(geste)
    this.verrouDesBatailles = suite.catch(() => undefined)
    return suite
  }
  private resistantsLus = new Map<string, { vu: Omit<ResistantVu, 'id'> | null; le: number }>()
  /** Le butin déjà rangé, de mémoire : `<saison>|<profil>|<objet>`. Un réveil l'oublie ; la base, elle, ne range rien deux fois. */
  private donnes = new Set<string>()
  private distribution: Promise<void> | null = null
  /** Les tutoriels vus, `<saison>|<profil>` : lus au réveil — une ligne par joueur et par saison, quelques centaines. */
  private tutoriels = new Set<string>()
  /** Les arrivées des Amnésiens vues, `<saison>|<profil>` : lues au réveil comme les tutoriels, autant de lignes au plus. */
  private arrivees = new Set<string>()
  /**
   * Les assauts des profils supprimés, par saison puis par identifiant (`invasion_partis`) : leurs coups restent sur la
   * carte, sous un nom tiré au hasard (`estUnParti`). Lus au réveil — quelques dizaines par profil parti.
   */
  private partis = new Map<string, Map<string, AssautLu>>()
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
        // Les appels des Généraux, partis avec eux le 13 décembre 2026, avant la première saison : la table était vide en
        // production, et elle portait un profil (`general`). Laissée dormir comme les gestes de l'Expédition
        // (`expedition_gestes`), elle aurait gardé l'identifiant d'un profil supprimé ensuite — en préproduction, où les
        // saisons s'essaient : elle part au réveil, dans ce lot, comme un index retiré (`DROP INDEX IF EXISTS`).
        'DROP TABLE IF EXISTS invasion_appels',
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
        // Une voix pour la bataille d'un jour (le jour de la bataille, pas celui du vote) : une par profil, déplaçable
        // jusqu'à minuit — elle garde son instant tant qu'elle reste sur le même sujet. Un profil supprimé l'emporte.
        `CREATE TABLE IF NOT EXISTS invasion_voix (
           saison     TEXT NOT NULL,
           jour       TEXT NOT NULL,
           profile_id TEXT NOT NULL,
           sujet      TEXT NOT NULL,
           pose_le    INTEGER NOT NULL,
           PRIMARY KEY (saison, jour, profile_id)
         )`,
        // Une bataille figée : à la première lecture après le minuit qui l'ouvre, d'après les voix de la veille — ou
        // l'ouverture, écrite à la programmation. Sa règle du jour avec elle (l'objectif par tête de chaque anneau, le
        // bonus) : un réglage de plus tard ne la rejoue pas. Son lieu n'y est que pour l'ouverture : le pli le fixe.
        `CREATE TABLE IF NOT EXISTS invasion_batailles (
           saison     TEXT NOT NULL,
           jour       TEXT NOT NULL,
           sujet      TEXT NOT NULL,
           general    TEXT,
           voix       INTEGER NOT NULL,
           objectif   TEXT NOT NULL,
           bonus      REAL NOT NULL,
           territoire TEXT,
           fige_le    INTEGER NOT NULL,
           PRIMARY KEY (saison, jour)
         )`,
        // Les assauts d'un profil supprimé (le 17 décembre 2026), gardés pour le pli : partis avec sa campagne, ils
        // faisaient reculer la carte — un territoire qu'il avait achevé redevenait envahi, et les coups portés au-delà
        // par les autres, sur un front qui n'existait plus, ne comptaient plus. Sans son identifiant : `qui` est un nom
        // tiré au hasard à sa suppression, le même pour tous ses assauts — une escouade, un tir groupé et l'objectif d'une
        // bataille comptent des résistants différents.
        `CREATE TABLE IF NOT EXISTS invasion_partis (
           saison     TEXT NOT NULL,
           assaut     TEXT NOT NULL,
           qui        TEXT NOT NULL,
           donnees    TEXT NOT NULL,
           parti_le   INTEGER NOT NULL,
           PRIMARY KEY (saison, assaut)
         )`,
      ],
      'write',
    )
    const [saisons, tutoriels, arrivees, voix, batailles, partis] = await this.client.batch(
      [
        'SELECT * FROM invasion_saisons',
        'SELECT saison, profile_id FROM invasion_tutoriels',
        'SELECT saison, profile_id FROM invasion_arrivees',
        'SELECT * FROM invasion_voix',
        'SELECT * FROM invasion_batailles',
        'SELECT saison, assaut, qui, donnees FROM invasion_partis',
      ],
      'read',
    )
    this.saisons = new Map(saisons.rows.map(r => [String(r.id), saisonDe(r)]))
    this.tutoriels = new Set(tutoriels.rows.map(r => `${String(r.saison)}|${String(r.profile_id)}`))
    this.arrivees = new Set(arrivees.rows.map(r => `${String(r.saison)}|${String(r.profile_id)}`))
    this.voix = new Map()
    for (const r of voix.rows) this.voixDe(String(r.saison)).push({ jour: String(r.jour), qui: String(r.profile_id), sujet: String(r.sujet), pose: Number(r.pose_le) })
    this.batailles = new Map()
    for (const r of batailles.rows) this.garderLaBataille(String(r.saison), batailleDe(r))
    this.partis = new Map()
    for (const r of partis.rows) {
      const a = assautParti(String(r.assaut), String(r.qui), r.donnees)
      if (a) this.partisDe(String(r.saison)).set(a.id, a)
    }
  }

  private partisDe(saison: string): Map<string, AssautLu> {
    let p = this.partis.get(saison)
    if (!p) this.partis.set(saison, (p = new Map()))
    return p
  }

  /**
   * Les assauts d'une saison tels que le pli les relit : ceux du journal, puis ceux des profils partis. Un assaut que le
   * journal tient encore passe par lui — une suppression tombée après avoir gardé ses assauts, avant que sa campagne ne
   * parte, laisse le profil et ses assauts en place : ils ne comptent pas deux fois.
   */
  private assautsDuPli(journal: { assautsDeLaSaison(saison: string): readonly AssautLu[] }, saison: string): readonly AssautLu[] {
    const lus = journal.assautsDeLaSaison(saison)
    const partis = this.partis.get(saison)
    if (!partis || partis.size === 0) return lus
    const ids = new Set(lus.map(a => a.id))
    return [...lus, ...[...partis.values()].filter(a => !ids.has(a.id))]
  }

  private voixDe(saison: string): VoixRec[] {
    let v = this.voix.get(saison)
    if (!v) this.voix.set(saison, (v = []))
    return v
  }

  private bataillesDe(saison: string): Map<string, BatailleLue> {
    let b = this.batailles.get(saison)
    if (!b) this.batailles.set(saison, (b = new Map()))
    return b
  }

  private garderLaBataille(saison: string, b: BatailleLue) {
    this.bataillesDe(saison).set(b.jour, b)
    this.versionDesBatailles++
  }

  /**
   * Un profil supprimé : ses tutoriels et ses arrivées vus s'en vont, ses voix aussi. **Ses coups restent** (le
   * 17 décembre 2026) : ses assauts, parties de la campagne, partent avec elle — appelé avant elle (`supprimerProfil`,
   * `server.ts`), ce magasin les garde d'abord, sans son identifiant (`invasion_partis`, un nom tiré au hasard,
   * `PREFIXE_D_UN_PARTI`) ; sans quoi le pli rejouait la saison sans eux, et la carte reculait : un territoire qu'il
   * avait achevé redevenait envahi, et les coups des autres portés au-delà, sur un front qui n'existait plus, ne
   * comptaient plus — une saison simulée à six joueurs passait de neuf territoires libérés à aucun quand le plus
   * assidu s'en allait. Ses coups se disent « Un résistant », comme ceux d'un masqué ; le butin ne se range pas chez
   * lui. Une bataille figée garde son thème et son compte de voix ; son Général s'en efface — `general` vidé, comme
   * l'auteur d'une question du public. Ses voix d'un jour pas encore figé ne comptent plus : le vote de ce soir-là
   * peut changer d'issue.
   */
  async oublierProfil(profileId: string): Promise<void> {
    // Le journal rattrapé : une réponse écrite à l'instant y est.
    const { journal } = await this.deps.porte.lireAvecLeJournal([])
    const qui = `${PREFIXE_D_UN_PARTI}${randomUUID()}`
    const maintenant = this.maintenant()
    const gardes: { saison: string; a: AssautLu }[] = []
    for (const s of this.saisons.values()) {
      for (const a of journal.assautsDeLaSaison(s.id)) {
        // Recopié, ce que le pli lit et rien d'autre — tel qu'un réveil le relira : le journal refait sans lui, l'objet
        // qu'il tenait ne bouge plus, mais rien ne le promet.
        if (a.qui === profileId) gardes.push({ saison: s.id, a: { id: a.id, qui, ...donneesDUnParti(a), reponses: a.reponses.map(r => ({ le: r.le, juste: r.juste, niveau: r.niveau })) } })
      }
    }
    await this.client.batch(
      [
        ...gardes.map(({ saison, a }) => ({
          // Rejouée après une suppression tombée en route, elle ne garde pas deux fois le même assaut.
          sql: 'INSERT INTO invasion_partis (saison, assaut, qui, donnees, parti_le) VALUES (?, ?, ?, ?, ?) ON CONFLICT DO NOTHING',
          args: [saison, a.id, a.qui, JSON.stringify(donneesDUnParti(a)), maintenant],
        })),
        { sql: 'DELETE FROM invasion_tutoriels WHERE profile_id = ?', args: [profileId] },
        { sql: 'DELETE FROM invasion_arrivees WHERE profile_id = ?', args: [profileId] },
        { sql: 'DELETE FROM invasion_voix WHERE profile_id = ?', args: [profileId] },
        { sql: 'UPDATE invasion_batailles SET general = NULL WHERE general = ?', args: [profileId] },
      ],
      'write',
    )
    for (const { saison, a } of gardes) {
      const deja = this.partisDe(saison)
      if (!deja.has(a.id)) deja.set(a.id, a)
    }
    for (const cle of this.tutoriels) if (cle.endsWith(`|${profileId}`)) this.tutoriels.delete(cle)
    for (const cle of this.arrivees) if (cle.endsWith(`|${profileId}`)) this.arrivees.delete(cle)
    for (const [saison, liste] of this.voix) this.voix.set(saison, liste.filter(v => v.qui !== profileId))
    for (const parJour of this.batailles.values()) for (const [jour, b] of parJour) if (b.general === profileId) parJour.set(jour, { ...b, general: null })
    this.versionDesBatailles++
    this.carte = null
    this.resistantsLus.delete(profileId)
    this.quotasLus.delete(profileId)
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
      ...(ouverte && this.batailleDeMemoire(s, maintenant)),
    }
  }

  /**
   * La bataille du jour, pour l'annonce de l'accueil, de mémoire : figée (une carte lue depuis minuit l'a figée), son
   * lieu tiré de la dernière carte lue aujourd'hui — jamais d'une carte d'hier, où il était celui de la veille — sinon
   * celui de l'ouverture, sinon tu. Rien sans bataille figée : l'accueil ne fige rien, il ne fait qu'annoncer.
   */
  private batailleDeMemoire(s: SaisonRec, maintenant: number): { bataille: NonNullable<InvasionEnVue['bataille']> } | null {
    const jour = jourDe(maintenant)
    const b = this.bataillesDe(s.id).get(jour)
    if (!b) return null
    const c = this.carte
    const lu = c && c.saison === s.id && jourDe(c.le) === jour && c.etat.bataille?.jour === jour ? c.etat.bataille.territoire : null
    const lieu = lu ?? b.territoire
    const nom = lieu ? territoire(lieu)?.nom : undefined
    return {
      bataille: {
        lieu: nom ? nom.charAt(0).toLowerCase() + nom.slice(1) : null,
        theme: sujetParCle(b.sujet)?.nom ?? b.sujet,
        tombe: tombeAuBonus(b.bonus),
      },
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
    // La charge d'hier laissée en route est finie à minuit (le 14 décembre 2026) : elle n'attend plus personne.
    if (siens.some(a => a.fin === null && !(a.charge && jourDe(a.debut) !== jour)) || assautsDuJour(siens, profileId, jour) < permis) return true
    // Sa charge du jour, gratuite, l'attend aussi : une bataille figée aujourd'hui, et aucune charge de lui au journal ce
    // jour-là. Une charge commencée sans réponse n'y est pas encore — elle est en route, et le point dit vrai.
    return this.bataillesDe(saison).has(jour) && !siens.some(a => a.charge && jourDe(a.debut) === jour)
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
      // Un profil parti n'a plus de collection où ranger quoi que ce soit.
      if (assauts < ASSAUTS_POUR_AVOIR_AIDE || estUnParti(qui)) continue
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
   * journal tient en mémoire. Gardée tant qu'aucune réponse d'assaut n'est
   * venue, et trente secondes au plus — jamais par-dessus un minuit de Paris :
   * une bataille s'y dénoue, une autre s'y ouvre, la riposte y tombe, et sans
   * bataille le lendemain rien d'autre ne l'aurait refaite (la bataille d'hier
   * restait en cours, son front accepté) ; la fin d'une saison, une fois pour
   * toutes.
   */
  private async etatDe(s: SaisonRec, a: number): Promise<EtatDeLaSaison> {
    const [{ journal }] = await Promise.all([this.deps.porte.lireAvecLeJournal([]), this.figerLesBatailles(s, a)])
    this.journalLu = journal
    const instant = Math.min(a, s.fin)
    const c = this.carte
    if (c && c.saison === s.id && c.modifieLe === s.modifieLe && c.assauts === journal.versionDesAssauts && c.batailles === this.versionDesBatailles && (c.le === instant || (instant < s.fin && instant - c.le < CARTE_GARDEE_MS && instant >= c.le && jourDe(instant) === jourDe(c.le)))) {
      return c.etat
    }
    const etat = etatDeLaSaison({ debut: s.debut, fin: s.fin, emprise: s.emprise }, this.assautsDuPli(journal, s.id), instant, [...this.bataillesDe(s.id).values()])
    this.carte = { saison: s.id, modifieLe: s.modifieLe, assauts: journal.versionDesAssauts, batailles: this.versionDesBatailles, le: instant, etat }
    return etat
  }

  // ── Les batailles ──────────────────────────────────────────────────────

  /** Le dernier jour de Paris d'une saison : sa veille ne vote plus (« La saison finit cette nuit »). */
  private dernierJour(s: SaisonRec): string {
    return jourDe(s.fin - 1)
  }

  /**
   * Les batailles des jours commencés que les voix ont choisies, figées à la
   * première lecture après le minuit qui les ouvre : le sujet le plus rallié,
   * son Général, ses voix, et la règle du jour — l'objectif par tête et le
   * bonus. Une seule à la fois : deux lectures de front attendent le même
   * figeage, et la base n'en garde qu'une (`ON CONFLICT DO NOTHING`), relue
   * dans le même lot — c'est elle que la mémoire garde. Le jour visé se lit
   * à l'horloge du serveur (invariant 6) ; un jour sans voix n'a pas de
   * bataille, et n'écrit rien : après son minuit, personne ne vote plus pour
   * lui.
   */
  private async figerLesBatailles(s: SaisonRec, maintenant: number): Promise<void> {
    if (maintenant < s.debut) return
    // Chaque jour commencé, du deuxième à aujourd'hui, qui n'a pas sa bataille : voté, il prend le plus rallié ; sans
    // une voix, un thème tiré au sort (le choix du propriétaire du 13 décembre 2026 — sur un petit serveur, la pièce
    // centrale disparaissait sans bruit). Le premier jour n'en tire jamais : son ouverture se choisit au QG, et laissée
    // vide, il n'y a pas de bataille. Un jour sans candidat se retient dans `sansTirage`, sans quoi chaque lecture
    // reprendrait le verrou et remesurerait les sujets.
    const aFiger = () => {
      const aujourdhui = jourDe(Math.min(maintenant, s.fin - 1))
      const figees = this.bataillesDe(s.id)
      const jours: string[] = []
      for (let j = jourAvant(jourDe(s.debut), -1); j <= aujourdhui; j = jourAvant(j, -1)) {
        if (!figees.has(j) && !this.sansTirage.has(`${s.id}|${j}`)) jours.push(j)
      }
      return jours
    }
    // Rien à figer — le cas ordinaire de chaque lecture — ne prend pas le verrou ; sinon on le prend, puis on relit.
    if (aFiger().length === 0) return
    await this.sousLeVerrouDesBatailles(async () => {
      const jours = aFiger()
      if (jours.length === 0) return
      const objectif = JSON.stringify(OBJECTIF_PAR_TETE)
      // Les sujets admis ne se mesurent que s'il faut tirer : un jour voté ne les attend pas.
      const aTirer = jours.some(jour => !this.voixDe(s.id).some(v => v.jour === jour))
      const admis = aTirer ? await this.sujetsDeBataille() : []
      const joues = this.sujetsJoues(s.id)
      const lignes = jours.flatMap((jour): { jour: string; sujet: string; general: string | null; voix: number }[] => {
        const voix = this.voixDe(s.id).filter(v => v.jour === jour)
        if (voix.length > 0) {
          const issue = issueDuVote(voix)
          if (issue) joues.add(issue.sujet)
          return issue ? [{ jour, ...issue }] : []
        }
        // Dans l'ordre des jours : deux jours tirés le même soir ne tirent pas le même thème.
        const sujet = sujetTireAuSort(s.id, jour, candidatsAuTirage(admis, joues))
        if (!sujet) {
          this.sansTirage.add(`${s.id}|${jour}`)
          return []
        }
        joues.add(sujet)
        return [{ jour, sujet, general: null, voix: 0 }]
      })
      if (lignes.length === 0) return
      const res = await this.client.batch(
        [
          ...lignes.map(l => ({
            sql: 'INSERT INTO invasion_batailles (saison, jour, sujet, general, voix, objectif, bonus, territoire, fige_le) VALUES (?, ?, ?, ?, ?, ?, ?, NULL, ?) ON CONFLICT DO NOTHING',
            args: [s.id, l.jour, l.sujet, l.general, l.voix, objectif, BATAILLE, maintenant],
          })),
          { sql: `SELECT * FROM invasion_batailles WHERE saison = ? AND jour IN (${jours.map(() => '?').join(', ')})`, args: [s.id, ...jours] },
        ],
        'write',
      )
      for (const r of res[res.length - 1].rows) this.garderLaBataille(s.id, batailleDe(r))
    })
  }

  /** Les sujets déjà joués en bataille dans la saison, l'ouverture comprise : seize jours, seize thèmes. */
  private sujetsJoues(saison: string): Set<string> {
    return new Set([...this.bataillesDe(saison).values()].map(b => b.sujet))
  }

  /** Les sujets que la base tient au mélange de la bataille (`tientUneBataille`), dans l'ordre du catalogue. */
  private async sujetsDeBataille(): Promise<string[]> {
    const marches = await this.deps.campagne.marchesDesSujets()
    return SUJETS.filter(x => tientUneBataille(marches.get(x.cle) ?? {})).map(x => x.cle)
  }

  /** A-t-il une voix : un assaut commencé dans la saison — celui du journal, celui d'aujourd'hui, celui en route. */
  private aUneVoix(etat: EtatDeLaSaison, assauts: SesAssauts | null, profileId: string): boolean {
    // Une charge est un assaut pour la voix (le 14 décembre 2026) : menée aujourd'hui, même sans une réponse encore lue.
    return (etat.assautsDe.get(profileId) ?? 0) > 0 || !!assauts?.enCours || (assauts?.duJour ?? 0) > 0 || (assauts?.charge ?? null) !== null
  }

  /** Les propositions d'un jour, dans l'ordre où le vote se départage : les voix, puis la plus ancienne. */
  private propositions(saison: string, jour: string): { sujet: string; voix: number; par: string }[] {
    const parSujet = new Map<string, { voix: number; par: string; pose: number }>()
    for (const v of this.voixDe(saison)) {
      if (v.jour !== jour) continue
      const p = parSujet.get(v.sujet)
      if (!p) parSujet.set(v.sujet, { voix: 1, par: v.qui, pose: v.pose })
      else {
        p.voix += 1
        if (v.pose < p.pose || (v.pose === p.pose && v.qui < p.par)) Object.assign(p, { par: v.qui, pose: v.pose })
      }
    }
    return [...parSujet]
      .sort(([a, p], [b, q]) => q.voix - p.voix || p.pose - q.pose || (a < b ? -1 : 1))
      .map(([sujet, p]) => ({ sujet, voix: p.voix, par: p.par }))
  }

  /** Le jour visé par un vote posé maintenant : demain, s'il est encore de la saison ouverte. */
  private jourVote(s: SaisonRec, maintenant: number): string | null {
    if (maintenant < s.debut || maintenant >= s.fin) return null
    const demain = jourAvant(jourDe(maintenant), -1)
    return demain <= this.dernierJour(s) ? demain : null
  }

  /** La feuille « La bataille de demain » : les propositions, sa voix, ce qu'on peut proposer. Null hors du vote. */
  async batailleDeDemain(profileId: string): Promise<BatailleDeDemain | null> {
    const maintenant = this.maintenant()
    const s = this.enCours(maintenant)
    const jour = s && this.jourVote(s, maintenant)
    if (!s || !jour) return null
    const [etat, assauts, admis] = await Promise.all([this.etatDe(s, maintenant), this.deps.campagne.sesAssauts(profileId, s.id, minuitDe(maintenant)), this.sujetsDeBataille()])
    return this.feuilleDeDemain(s, jour, maintenant, profileId, etat, this.aUneVoix(etat, assauts, profileId), admis)
  }

  /**
   * La feuille d'un jour de vote, à un instant donné — celui de la lecture, ou celui de la voix qu'on vient d'écrire :
   * relire l'heure après coup, passé minuit, rendait la feuille d'un autre jour, ou rien. Ses noms se marquent avec
   * ceux de la carte (`territoiresVus`) : un homonyme y porte la même marque.
   */
  private async feuilleDeDemain(s: SaisonRec, jour: string, maintenant: number, profileId: string, etat: EtatDeLaSaison, peutVoter: boolean, admis: readonly string[]): Promise<BatailleDeDemain> {
    const joues = this.sujetsJoues(s.id)
    const propositions = this.propositions(s.id, jour)
    const { vu } = await this.territoiresVus(etat, profileId, undefined, propositions.map(p => p.par))
    const sienne = this.voixDe(s.id).find(v => v.jour === jour && v.qui === profileId)?.sujet ?? null
    return {
      maintenant,
      moi: profileId,
      jour,
      propositions: propositions.map((p): PropositionDeBataille => ({ sujet: p.sujet, voix: p.voix, par: vu(p.par), sienne: p.sujet === sienne })),
      sienne,
      peutVoter,
      admis: admis.filter(x => !joues.has(x)),
    }
  }

  /**
   * Sa voix pour la bataille de demain : proposer — la première voix sur un
   * sujet — ou rallier. Une par profil et par jour, déplaçable jusqu'à minuit ;
   * sur le même sujet, elle garde son instant — c'est lui qui départage, et
   * qui fait le Général. Le jour visé se calcule ici, à l'horloge du serveur,
   * jamais d'après la page.
   *
   * Ce qui se lit loin de la base — la carte, ses assauts, les sujets admis —
   * se lit d'abord ; puis, sous le verrou des batailles (un vote ou un figeage
   * à la fois), l'heure se relit juste avant d'écrire : passé le minuit qui
   * ouvre le jour visé, la bataille vient de se décider, et la voix se refuse
   * en le disant — jamais écrite en silence pour un jour déjà figé. La mémoire
   * se remplace par sa clé (jour, profil), et la feuille rendue est celle de
   * l'instant de l'écriture.
   */
  async voter(profileId: string, sujet: unknown): Promise<BatailleDeDemain> {
    const lue = this.maintenant()
    const s = this.enCours(lue)
    if (!s) throw this.refusHorsSaison(lue, 'le vote attend l’ouverture de la saison')
    const jour = this.jourVote(s, lue)
    if (!jour) throw new Error('La saison finit cette nuit : plus de bataille à voter')
    if (typeof sujet !== 'string' || !sujetParCle(sujet) || !SUJETS.some(x => x.cle === sujet)) throw new Error('Ce thème n’existe pas')
    const [etat, assauts, admis] = await Promise.all([this.etatDe(s, lue), this.deps.campagne.sesAssauts(profileId, s.id, minuitDe(lue)), this.sujetsDeBataille()])
    // Lus après la carte, qui fige la bataille du jour s'il le faut : à la première lecture d'après minuit, le thème qui
    // vient de l'emporter ne se revote pas pour demain — dit tel quel, avant « pas assez de questions », que la liste des
    // admis, qui l'écarte, dirait sinon. Relu sous le verrou plus bas.
    if (this.sujetsJoues(s.id).has(sujet)) throw new Error('Ce thème a déjà eu sa bataille cette saison : choisis-en un autre')
    const peutVoter = this.aUneVoix(etat, assauts, profileId)
    if (!peutVoter) throw new Error('Mène ta charge ou un assaut pour voter')
    if (!admis.includes(sujet)) throw new Error('Ce thème n’a pas assez de questions pour une bataille : choisis-en un autre')
    const maintenant = await this.sousLeVerrouDesBatailles(async () => {
      const maintenant = this.maintenant()
      if (this.jourVote(s, maintenant) !== jour || this.bataillesDe(s.id).has(jour)) throw new Error('Trop tard : la bataille de demain vient de se décider')
      // Relu sous le verrou : un figeage passé juste avant a pu donner ce thème à la bataille du jour.
      if (this.sujetsJoues(s.id).has(sujet)) throw new Error('Ce thème a déjà eu sa bataille cette saison : choisis-en un autre')
      const liste = this.voixDe(s.id)
      const i = liste.findIndex(v => v.jour === jour && v.qui === profileId)
      const avant = i >= 0 ? liste[i] : null
      if (avant?.sujet === sujet) return maintenant
      await this.client.execute({
        sql: `INSERT INTO invasion_voix (saison, jour, profile_id, sujet, pose_le) VALUES (?, ?, ?, ?, ?)
              ON CONFLICT(saison, jour, profile_id) DO UPDATE SET pose_le = CASE WHEN invasion_voix.sujet = excluded.sujet THEN invasion_voix.pose_le ELSE excluded.pose_le END, sujet = excluded.sujet`,
        args: [s.id, jour, profileId, sujet, maintenant],
      })
      const neuve: VoixRec = { jour, qui: profileId, sujet, pose: maintenant }
      if (i >= 0) liste[i] = neuve
      else liste.push(neuve)
      return maintenant
    })
    return this.feuilleDeDemain(s, jour, maintenant, profileId, etat, peutVoter, admis)
  }

  /** La bataille du jour telle que la page la lit : son Général nommé, l'avatar qu'il porte, la marque de la carte. */
  private batailleVue(etat: EtatDeLaSaison, vu: (id: string) => ResistantVu): BatailleVue | null {
    const b = etat.bataille
    if (!b || !b.territoire) return null
    return { jour: b.jour, territoire: b.territoire, sujet: b.sujet, general: b.general ? vu(b.general) : null, tiree: b.tiree, voix: b.voix, justes: b.justes, objectif: b.objectif, resistants: b.resistants.length, bonus: b.bonus }
  }

  /** Le vote de demain en bref, pour le tableau de bord. */
  private voteDeDemain(s: SaisonRec, etat: EtatDeLaSaison, assauts: SesAssauts | null, profileId: string, maintenant: number): VoteDeDemain | null {
    const jour = this.jourVote(s, maintenant)
    if (!jour) return null
    const propositions = this.propositions(s.id, jour)
    return {
      jour,
      propositions: propositions.length,
      voix: propositions.reduce((n, p) => n + p.voix, 0),
      sienne: this.voixDe(s.id).find(v => v.jour === jour && v.qui === profileId)?.sujet ?? null,
      peutVoter: this.aUneVoix(etat, assauts, profileId),
    }
  }

  // ── Le joueur ──────────────────────────────────────────────────────────

  /** L'Invasion pour un joueur : la saison, la carte, son butin, ses assauts du jour, son assaut en route. */
  async vueDuJoueur(profileId: string): Promise<VueDeLInvasion> {
    const maintenant = this.maintenant()
    const close = await this.derniereClose(maintenant)
    const s = this.enVue(maintenant)
    const ouverte = !!s && s.debut <= maintenant && maintenant < s.fin
    const [assauts, quota] = await Promise.all([
      s ? this.deps.campagne.sesAssauts(profileId, s.id, minuitDe(maintenant)) : null,
      // Le renfort et les achats ne se lisent que la saison ouverte : close, plus rien ne part.
      ouverte ? this.quotaDe(profileId, maintenant) : { renfort: false, achetes: 0 },
    ])
    if (!s || !assauts) return { ...VUE_SANS_SAISON, maintenant, moi: profileId, plaque: null }
    const { enCours, duJour: faits, charge: chargeMenee } = assauts
    const parJour = assautsPermis(quota.renfort, quota.achetes)
    // Plus rien à lancer sans payer, et pas d'assaut en route : la fiche ne propose que l'achat, et dit ce qui manque.
    const solde = ouverte && this.deps.achats && faits >= parJour && !enCours?.question ? await this.deps.achats.soldeDe(profileId, jourDe(maintenant)).catch(() => undefined) : undefined
    // Close, la carte se fige à sa dernière minute (`etatDe` s'arrête à sa fin), et sa plaque est la sienne.
    const etat = await this.etatDe(s, maintenant)
    // Le butin, à chaque lecture de la carte tant que la saison se montre — close comprise (le 17 décembre 2026) : la
    // plaque ne le donnait qu'une fois, et une distribution déjà en route à cet instant, ou un rangement tombé, le
    // perdaient pour qui avait aidé dans les dernières minutes. Ce qui est rangé ne se range pas deux fois (`donnes`).
    this.distribuer(s, etat)
    // La carte, la bataille du jour et celle d'hier se nomment ensemble : un homonyme porte la même marque partout
    // (invariant 17).
    const hier = etat.batailles.find(b => b.territoire && (b.issue === 'gagnee' || b.issue === 'tenue') && jourAvant(b.jour, -1) === jourDe(maintenant)) ?? null
    const presents = hier ? hier.resistants.slice(0, PRESENTS_MONTRES) : []
    const carte = await this.territoiresVus(etat, profileId, undefined, [...presents, ...(hier?.general ? [hier.general] : [])], cle => this.frontsDuJourDe(s, maintenant, cle))
    return {
      maintenant,
      moi: profileId,
      saison: { id: s.id, debut: s.debut, fin: s.fin, ...jourDeLaSaison(s, maintenant) },
      ouverte,
      tutorielVu: this.tutoriels.has(`${s.id}|${profileId}`),
      territoires: carte.territoires,
      liberes: etat.liberes,
      vaisseauOuvert: etat.vaisseauOuvert,
      vaisseauTombe: etat.vaisseauTombe,
      butin: PALIERS_DU_BUTIN.map(p => ({ objet: p.objet, le: etat.butin.find(b => b.objet === p.objet)?.le ?? null })),
      sesAssauts: etat.assautsDe.get(profileId) ?? 0,
      aAide: aAide(etat, profileId),
      assautsDuJour: { faits, parJour, renfort: quota.renfort, achetes: quota.achetes, prix: PRIX_D_UN_ASSAUT, ...(solde !== undefined && { solde }) },
      enCours,
      bataille: this.batailleVue(etat, carte.vu),
      // Sa charge du jour, la bataille livrée et la saison ouverte : à mener, en route, ou menée (ses bonnes réponses).
      charge:
        ouverte && etat.bataille?.territoire
          ? enCours?.charge
            ? { etat: 'en-cours', justes: enCours.justes }
            : chargeMenee !== null
              ? { etat: 'menee', justes: chargeMenee }
              : { etat: 'a-mener', justes: 0 }
          : null,
      hier: hier && {
        jour: hier.jour,
        territoire: hier.territoire!,
        sujet: hier.sujet,
        issue: hier.issue === 'gagnee' ? 'gagnee' : 'tenue',
        bonus: hier.bonus,
        justes: hier.justes,
        objectif: hier.objectif,
        tombe: hier.tombe,
        general: hier.general ? carte.vu(hier.general) : null,
        tiree: hier.tiree,
        presents: presents.map(carte.vu),
        autres: hier.resistants.length - presents.length,
        ...(hier.tombeSur !== undefined && { tombeSur: hier.tombeSur }),
      },
      demain: this.voteDeDemain(s, etat, assauts, profileId, maintenant),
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
      batailles: {
        gagnees: etat.batailles.filter(b => b.issue === 'gagnee').length,
        livrees: etat.batailles.filter(b => b.issue === 'gagnee' || b.issue === 'tenue').length,
      },
    }
  }

  /**
   * Les deux fronts du jour d'un territoire (`frontsDuJour`), la saison ouverte seulement : close, la carte est figée,
   * et plus rien ne se lance.
   */
  private frontsDuJourDe(s: SaisonRec, maintenant: number, cle: string): readonly string[] {
    if (maintenant < s.debut || maintenant >= s.fin) return []
    return frontsDuJour({ id: s.id, debut: s.debut }, jourDe(maintenant), cle)
  }

  /**
   * Masqué pour celui qui regarde : tout autre que lui-même. Un profil parti l'est pour tous, comme un masqué : ses
   * coups restent sur la carte, mais il ne prend la place de personne aux héros ni au tableau d'honneur.
   */
  private masquePour(moi: string | null): (id: string) => boolean {
    return id => id !== moi && (estUnParti(id) || !!this.deps.masque?.(id))
  }

  /**
   * Ceux que la page nomme, gardés dix minutes (`RESISTANTS_GARDES_MS`) :
   * seuls les autres se lisent, d'un aller-retour. Les homonymes s'y marquent
   * à l'affichage (invariant 17), dans l'ordre d'arrivée de la saison
   * (`ordre` : le premier assaut de chacun) — la même marque sur toute la
   * page, qu'il soit nommé au tableau d'honneur, à une brèche ou à une escouade.
   */
  private async resistantsDe(ids: ReadonlySet<string>, moi: string | null, ordre: Iterable<string> = []): Promise<(id: string) => ResistantVu> {
    const maintenant = this.maintenant()
    const aLire = [...ids].filter(id => {
      // Un profil parti n'a pas de fiche à lire : il se dit « Un résistant ».
      if (estUnParti(id)) return false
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
  private async territoiresVus(
    etat: EtatDeLaSaison,
    moi: string | null,
    seul?: string,
    autres: Iterable<string> = [],
    duJourDe: (cle: string) => readonly string[] = () => [],
  ): Promise<{ territoires: TerritoireVu[]; vu: (id: string) => ResistantVu }> {
    const montres = seul ? TERRITOIRES.filter(x => x.cle === seul) : TERRITOIRES
    const masque = this.masquePour(moi)
    const minuit = minuitApres(this.maintenant())
    // Le Général du jour et ceux que l'appelant nomme en plus — qui propose un thème, les Généraux au QG — se marquent
    // avec la carte : lus à part, deux « Camille » se seraient dits « Camille » sur la ligne de la bataille et
    // « Camille (2) » au tableau d'honneur.
    const ids = new Set<string>(autres)
    if (etat.bataille?.general) ids.add(etat.bataille.general)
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
    const vu = await this.resistantsDe(ids, moi, etat.parts.keys())
    const territoires = montres.map(x => {
      const e = etat.territoires.get(x.cle)!
      const sur = reprises.get(x.cle)!
      return {
        cle: x.cle,
        emprise: Math.ceil(e.emprise),
        max: e.max,
        auFront: e.auFront,
        libere: e.libere ? { le: e.libere.le, dernier: vu(e.libere.dernier), par: e.libere.par.length } : null,
        escouade: e.escouade ? { echeance: e.escouade.echeance, reussis: e.escouade.reussis.map(vu), enAttente: Math.round(e.escouade.enAttente) } : null,
        resistantsDuJour: e.resistantsDuJour.length,
        honneurs: tableauDHonneur(sur, id => vu(id).prenom, masque, HONNEURS_MONTRES).map(l => ({ resistant: vu(l.id), repris: l.valeur, rang: l.rang })),
        contributeurs: [...sur.values()].filter(n => n > 0).length,
        sienne: siennes.get(x.cle) ?? null,
        duJour: duJourDe(x.cle),
        // Les seules brèches des fronts offerts ce jour-là (`frontsOfferts`) : une brèche survit un jour au front de la
        // bataille qui l'a vue s'ouvrir — et demain au thème d'hier —, et la fiche l'aurait choisie d'office. Sur un front
        // du jour, elle ne court que jusqu'à minuit : il part avec lui.
        breches: etat.breches.filter(b => b.territoire === x.cle && frontsOfferts(x.cle, etat.bataille, duJourDe(x.cle)).includes(b.front)).map(b => ({ front: b.front, jusqua: x.fronts.includes(b.front) ? b.jusqua : Math.min(b.jusqua, minuit), par: vu(b.par) })),
        toucheLe: e.toucheLe,
      }
    })
    return { territoires, vu }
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
      if (e.sorte === 'escouade' || e.sorte === 'bataille-gagnee') for (const q of e.quis) ids.add(q)
      if (e.sorte === 'bataille' && e.general) ids.add(e.general)
    }
    const vu = await this.resistantsDe(ids, profileId, etat.parts.keys())
    const evenements: EvenementVu[] = etat.evenements.map(e => {
      switch (e.sorte) {
        case 'escouade':
        case 'bataille-gagnee':
          return { ...e, quis: e.quis.map(vu) }
        case 'bataille':
          return { ...e, general: e.general ? vu(e.general) : null }
        case 'coup-du-jour':
          return { ...e, qui: vu(e.qui), repris: repriseMontree(e.repris) }
        case 'liberation':
        case 'breche':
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
    if (typeof front !== 'string') throw new Error('Ce front n’est pas sur ce territoire')
    const [etat, enCours] = await Promise.all([this.etatDe(s, maintenant), this.deps.campagne.assautEnCours(profileId, s.id, minuitDe(maintenant))])
    const e = etat.territoires.get(x.cle)!
    // L'assaut laissé sur ce front se reprend, même si le territoire est tombé depuis, la bataille finie ou le thème
    // d'hier parti à minuit : ce qu'il reste à répondre paie encore.
    // Une charge laissée ne se reprend pas en assaut : elle a son geste (`commencerLaCharge`).
    const reprise = !enCours?.charge && enCours?.territoire === x.cle && enCours.front === front
    // Les fronts du jour : les siens, les deux du jour à l'horloge du serveur (invariant 6) — le thème de la bataille,
    // sur son lieu, ne se joue qu'en charge (`commencerLaCharge`).
    if (!frontsOfferts(x.cle, etat.bataille, this.frontsDuJourDe(s, maintenant, x.cle)).includes(front) && !reprise) throw new Error('Ce thème n’est pas proposé ici aujourd’hui : recharge la carte')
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
   * La charge du jour (le 14 décembre 2026) : la saison tourne, une bataille
   * se livre, et sur ce territoire — son thème est celui de la bataille, quel
   * qu'il soit. Hors du quota : ni le renfort ni l'achat ne s'y lisent. Une
   * par jour, la reprise et l'assaut en route, la campagne les juge sous son
   * verrou (`commencerUneCharge`).
   */
  async commencerLaCharge(profileId: string, cle: unknown): Promise<AssautVu> {
    const maintenant = this.maintenant()
    const s = this.enCours(maintenant)
    if (!s) throw this.refusHorsSaison(maintenant, 'reviens à l’ouverture de la saison')
    const x = territoire(cle)
    if (!x) throw new Error('Ce territoire n’existe pas')
    const b = (await this.etatDe(s, maintenant)).bataille
    if (!b?.territoire) throw new Error('Aucune bataille aujourd’hui : vote pour celle de demain')
    if (b.territoire !== x.cle) throw new Error('La bataille du jour se livre ailleurs : touche son lieu sur la carte')
    return this.deps.campagne.commencerUneCharge(profileId, { saison: s.id, territoire: x.cle, front: b.sujet, depuisMinuit: minuitDe(maintenant) })
  }

  /**
   * Une réponse d'assaut, et le territoire tel qu'elle l'a laissé : la barre
   * baisse pendant l'assaut. À sa fin, ce qu'il a repris, poste par poste.
   */
  async repondre(profileId: string, id: string, index: number, choix: unknown): Promise<ReponseDAssautALaCarte> {
    // Sa saison finie — à son minuit, ou arrêtée au QG —, l'assaut en route s'arrête là : la carte, figée à la fin, ne
    // compterait plus sa réponse (le 17 décembre 2026). Une saison retirée n'a jamais commencé : rien à borner.
    const reponse = await this.deps.campagne.repondreALAssaut(profileId, id, index, choix, saison => {
      const s = this.saisons.get(saison)
      return s && s.retireLe === null ? s.fin : null
    })
    const s = this.saisons.get(reponse.assaut.saison)
    if (!s) return reponse
    const maintenant = this.maintenant()
    const etat = await this.etatDe(s, maintenant)
    const {
      territoires: [vu],
    } = await this.territoiresVus(etat, profileId, reponse.assaut.territoire, [], cle => this.frontsDuJourDe(s, maintenant, cle))
    const detail = reponse.assaut.finie ? etat.parAssaut.get(id) : undefined
    // Son cinquième assaut, ou un palier que sa dernière réponse a fait passer : le butin à qui a aidé.
    if (reponse.assaut.finie) this.distribuer(s, etat)
    return { ...reponse, ...(vu && { territoire: vu }), ...(detail && { detail: { ...detail } }) }
  }

  // ── Le QG ──────────────────────────────────────────────────────────────

  async pageDuQg(): Promise<PageDeLInvasionAuQg> {
    const maintenant = this.maintenant()
    await this.derniereClose(maintenant)
    const saisons: SaisonAuQg[] = []
    for (const s of this.vivantes()) {
      const etat: SaisonAuQg['etat'] = maintenant < s.debut ? 'a-venir' : maintenant < s.fin ? 'en-cours' : 'close'
      const carte = etat === 'a-venir' ? null : await this.etatDe(s, maintenant)
      // Les batailles menées, leur Général nommé — un masqué ou un profil supprimé, « Un résistant », comme sur la carte.
      const menees = carte?.batailles ?? []
      const vu = carte ? (await this.territoiresVus(carte, null, undefined, menees.flatMap(b => (b.general ? [b.general] : [])))).vu : (id: string) => ({ id, prenom: 'Un résistant', avatar: '👤' })
      const jourVote = etat === 'en-cours' ? this.jourVote(s, maintenant) : null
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
        ouverture: this.ouvertureDe(s),
        batailles: menees.map(
          (b): BatailleAuQg => ({ jour: b.jour, sujet: b.sujet, general: b.general ? vu(b.general).prenom : null, voix: b.voix, tiree: b.tiree, territoire: b.territoire, justes: b.justes, objectif: b.objectif, resistants: b.resistants.length, issue: b.issue }),
        ),
        demain: jourVote ? { jour: jourVote, propositions: this.propositions(s.id, jourVote).map(p => ({ sujet: p.sujet, voix: p.voix })) } : null,
        // Où elle en est, et le réglage proposé (`lectureDeLaSaison`) : en cours seulement — rien ne change tout seul.
        lecture: etat === 'en-cours' && carte ? lectureDeLaSaison({ debut: s.debut, fin: s.fin, emprise: empriseComplete(s.emprise) }, carte, maintenant) : null,
      })
    }
    // Une base qui ne se lit pas ne prive pas le QG de sa page : la liste des thèmes manque, rien d'autre.
    const sujetsDeBataille = await this.sujetsDeBataille().catch(() => [] as string[])
    return { aujourdhui: jourDe(maintenant), saisons, empriseDOffice: { ...EMPRISE_PAR_ANNEAU }, sujetsDeBataille }
  }

  /** La bataille d'ouverture d'une saison : celle de son premier jour, écrite à la programmation. */
  private ouvertureDe(s: SaisonRec): OuvertureDeLaSaison | null {
    const b = this.bataillesDe(s.id).get(s.jour)
    return b && b.general === null && b.voix === 0 ? { sujet: b.sujet, territoire: b.territoire } : null
  }

  /**
   * La bataille d'ouverture que le QG envoie : un sujet que la base tient au mélange de la bataille, et, s'il le veut,
   * un voisin de la France — tous y ont la même emprise. Absente, celle d'avant reste ; null, plus de bataille le
   * premier jour.
   */
  private async lireLOuverture(brut: unknown, avant: OuvertureDeLaSaison | null, commencee: boolean): Promise<OuvertureDeLaSaison | null> {
    if (brut === undefined) return avant
    if (brut === null) return null
    // Un thème envoyé seul, en chaîne, n'est pas « pas de bataille » : il se refuse en le disant.
    if (typeof brut !== 'object' || Array.isArray(brut)) throw new Error('La bataille d’ouverture se donne par son thème : { sujet, territoire? }')
    const { sujet, territoire: lieu } = brut as { sujet?: unknown; territoire?: unknown }
    if (sujet === undefined || sujet === null || sujet === '') return null
    // Commencée, elle ne bouge plus ; renvoyée telle quelle — un réglage d'emprise depuis le formulaire —, elle passe
    // sans se revérifier : la base a pu changer depuis, la bataille est jouée.
    const memeLieu = (lieu === undefined || lieu === null || lieu === '' ? null : lieu) === (avant?.territoire ?? null)
    if (commencee && avant && sujet === avant.sujet && memeLieu) return avant
    if (typeof sujet !== 'string' || !SUJETS.some(x => x.cle === sujet)) throw new Error('Ce thème n’existe pas')
    if (!(await this.sujetsDeBataille()).includes(sujet)) throw new Error('Ce thème n’a pas assez de questions pour une bataille : choisis-en un autre')
    if (lieu === undefined || lieu === null || lieu === '') return { sujet, territoire: null }
    if (typeof lieu !== 'string' || !voisinsDe(BASE.cle).includes(lieu)) throw new Error('La bataille d’ouverture se livre chez un voisin de la France')
    return { sujet, territoire: lieu }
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
    // La bataille d'ouverture : choisie avec la saison, elle se règle tant que la saison n'a pas commencé ; commencée,
    // elle est jouée ou se joue — elle ne bouge plus.
    const ouvertureAvant = avant ? this.ouvertureDe(avant) : null
    const ouverture = await this.lireLOuverture(demande.ouverture, ouvertureAvant, commencee)
    if (commencee && JSON.stringify(ouverture) !== JSON.stringify(ouvertureAvant)) throw new Error('La saison a commencé : sa bataille d’ouverture ne bouge plus')
    const s: SaisonRec = avant
      ? { ...avant, jour: demande.jour, jours, debut, fin, emprise, modifieLe: maintenant }
      : { id: randomUUID(), jour: demande.jour, jours, debut, fin, emprise, creeLe: maintenant, modifieLe: maintenant, retireLe: null, plaque: null }
    const ouvertureLue: BatailleLue | null = ouverture && { jour: s.jour, sujet: ouverture.sujet, general: null, voix: 0, objectif: { ...OBJECTIF_PAR_TETE }, bonus: BATAILLE, territoire: ouverture.territoire }
    await this.client.batch(
      [
        {
          sql: `INSERT INTO invasion_saisons (id, jour, jours, debut, fin, emprise, cree_le, modifie_le, retire_le, plaque) VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL, NULL)
                ON CONFLICT(id) DO UPDATE SET jour = excluded.jour, jours = excluded.jours, debut = excluded.debut, fin = excluded.fin, emprise = excluded.emprise, modifie_le = excluded.modifie_le`,
          args: [s.id, s.jour, s.jours, s.debut, s.fin, JSON.stringify(s.emprise), s.creeLe, s.modifieLe],
        },
        // Avant son début, une saison n'a pas d'autre bataille que son ouverture : elle se réécrit avec ses dates.
        ...(commencee
          ? []
          : [
              { sql: 'DELETE FROM invasion_batailles WHERE saison = ?', args: [s.id] },
              ...(ouvertureLue
                ? [
                    {
                      sql: 'INSERT INTO invasion_batailles (saison, jour, sujet, general, voix, objectif, bonus, territoire, fige_le) VALUES (?, ?, ?, NULL, 0, ?, ?, ?, ?)',
                      args: [s.id, s.jour, ouvertureLue.sujet, JSON.stringify(ouvertureLue.objectif), ouvertureLue.bonus, ouvertureLue.territoire, maintenant],
                    },
                  ]
                : []),
            ]),
      ],
      'write',
    )
    this.saisons.set(s.id, s)
    if (!commencee) {
      this.batailles.set(s.id, new Map())
      if (ouvertureLue) this.garderLaBataille(s.id, ouvertureLue)
      this.versionDesBatailles++
    }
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
    return { id: s.id, debut: s.debut, fin: s.fin, jour: s.jour, jours: s.jours, emprise: empriseComplete(s.emprise), etat: 'a-venir', liberes: 0, resistants: 0, assauts: 0, plaque: null, ouverture: this.ouvertureDe(s), batailles: [], demain: null }
  }
}

const VUE_SANS_SAISON: Omit<VueDeLInvasion, 'maintenant' | 'moi' | 'plaque'> = {
  hier: null,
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
  bataille: null,
  charge: null,
  demain: null,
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

/** Une bataille figée, telle que la base la garde : son objectif illisible retombe sur celui d'office, jamais sur rien. */
function batailleDe(r: Record<string, unknown>): BatailleLue {
  let objectif: Partial<Record<Anneau, number>> = {}
  try {
    const lu = JSON.parse(String(r.objectif)) as Record<string, unknown>
    for (const a of ANNEAUX) if (typeof lu[a] === 'number' && (lu[a] as number) > 0) objectif[a] = lu[a] as number
  } catch {
    objectif = {}
  }
  return {
    jour: String(r.jour),
    sujet: String(r.sujet),
    general: r.general === null || r.general === undefined ? null : String(r.general),
    voix: Number(r.voix),
    objectif,
    bonus: Number(r.bonus) || BATAILLE,
    territoire: r.territoire === null || r.territoire === undefined ? null : String(r.territoire),
  }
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

/** Ce que `invasion_partis` garde d'un assaut, hors de son identifiant et de son nom, qui ont leur colonne. */
function donneesDUnParti(a: AssautLu): Omit<AssautLu, 'id' | 'qui'> {
  return { territoire: a.territoire, front: a.front, debut: a.debut, reponses: a.reponses, breche: a.breche, fin: a.fin, ...(a.charge && { charge: true as const }) }
}

/** Un assaut gardé d'un profil parti, tel que le pli le relit ; illisible, il se tait plutôt que d'arrêter le réveil. */
function assautParti(id: string, qui: string, brut: unknown): AssautLu | null {
  try {
    const d = JSON.parse(String(brut)) as Partial<Omit<AssautLu, 'id' | 'qui'>>
    if (typeof d.territoire !== 'string' || typeof d.front !== 'string' || typeof d.debut !== 'number' || !Array.isArray(d.reponses)) return null
    const reponses = d.reponses.filter(r => r && typeof r.le === 'number' && typeof r.juste === 'boolean' && typeof r.niveau === 'string')
    return { id, qui, territoire: d.territoire, front: d.front, debut: d.debut, reponses, breche: d.breche === true, fin: typeof d.fin === 'number' ? d.fin : null, ...(d.charge === true && { charge: true as const }) }
  } catch {
    return null
  }
}
