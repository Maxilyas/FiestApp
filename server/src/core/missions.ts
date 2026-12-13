import type { LigneDeMission, ProfileStore } from '../auth/profiles'
import type { CampagneStore } from './campagne'
import type { JourStore } from './jour'
import type { Sphinx } from './sphinx'
import { jourAvant, jourDe, minutesAvantMinuit } from '../../../shared/jour'
import { minuitDe } from '../../../shared/qg'
import { releve } from './pouls'
import { coffreOffertValide, moisDuCoffreValide, rangDuCoffre, rangDuCoffreDuMois, semaineValide, type CoffreEnAttente, type CoffreOuvert, type RangDuCoffre } from '../../../shared/coffre'
import { moisDe } from '../../../shared/jour'
import {
  activiteDesJours,
  AUCUNE_ACTIVITE,
  avancement,
  FAMILLES_DES_DEFIS,
  joursDeLaSemaine,
  lundiDe,
  MISSIONS_PAR_JOUR,
  RANG_DES_TROIS,
  tirerLesMissions,
  vueDeLaMission,
  type ActiviteDuJour,
  type ContexteDuTirage,
  type MissionsDuJour,
  type SorteDeMission,
} from '../../../shared/missions'
import { SUJETS, estRemplace } from '../../../shared/sujets'

// Les missions du jour et le coffre de la semaine, côté serveur
// (`shared/missions.ts`, `shared/coffre.ts`) : lire ce que ses journaux disent
// de ses derniers jours — quiz du jour, campagne, soirées —, tirer ses
// missions à sa première visite du jour, retenir ce qui est fait, ouvrir ses
// coffres. Ce module connaît les trois magasins ; chacun ne connaît que ses
// tables.

export interface DepsDesMissions {
  profiles: Pick<
    ProfileStore,
    'lecturesDesMissions' | 'tirerLesMissions' | 'accomplirDesMissions' | 'joursAuxTrois' | 'coffreDe' | 'ouvrirUnCoffre' | 'coffresOfferts' | 'aQuiDefier'
  >
  jour: Pick<JourStore, 'activiteDepuis' | 'coffresDuMois'>
  campagne: Pick<CampagneStore, 'activiteDepuis' | 'aRevoirDe'>
  /**
   * Le Cabinet de curiosités se joue-t-il ici, en ce moment — ouvert sur ce
   * serveur, ni en maintenance ni bientôt disponible ? Sa mission ne se tire
   * qu'alors. Absent, jamais : un banc qui ne l'ouvre pas.
   */
  cabinetOuvert?: () => boolean
  /** L'horloge du quiz du jour, que les tests font passer minuit et lundi. */
  maintenant: () => number
  /** Le hasard du coffre, dans [0, 1[ : les tests le fixent. */
  hasard?: () => number
  /** Ce qu'une lecture dure au plus (`DUREE_D_UNE_LECTURE_MS`) : les tests le raccourcissent. */
  dureeMaxMs?: number
  /**
   * Le Sphinx de l'accueil (`core/sphinx.ts`) : la ligne des missions dit s'il
   * passe (`MissionsDuJour.sphinx`), dans la même lecture. Absent, jamais.
   */
  sphinx?: Pick<Sphinx, 'pret' | 'decider' | 'appliquer' | 'noterLHabitue'>
}

/**
 * Ce qu'une lecture des missions — ou l'ouverture d'un coffre — dure au plus.
 * Chaque requête vers la base tombe à dix secondes (`DELAI_DISTANT_MS`) : une
 * lecture n'a aucune raison d'en prendre davantage. Restée en route, elle
 * retenait toutes les suivantes du même profil (`unALaFois`) : le 15 octobre
 * 2026, la route du propriétaire « charge sans fin » et la ligne de son
 * accueil restait vide jusqu'au redémarrage du serveur, sans une erreur au
 * journal. Elle échoue maintenant, et dit à quelle étape elle en était —
 * avant les vingt secondes au bout desquelles la page abandonne d'elle-même
 * (`DELAI_REQUETE_MS`, `client/src/api.ts`) : la suivante passe à temps.
 */
export const DUREE_D_UNE_LECTURE_MS = 15_000

/** Une lecture restée en route au-delà de sa durée : une erreur du serveur, comptée au relevé, jamais un message pour l'invité. */
export class LectureEnRoute extends Error {
  constructor(etape: string, ms: number) {
    super(`lecture des missions restée en route ${Math.round(ms / 1000)} s, à l’étape « ${etape} »`)
    this.name = 'LectureEnRoute'
  }
}

/** Le premier instant d'un jour de Paris (« 2026-10-14 ») : midi en temps universel tombe toujours dans le même jour de Paris. */
function minuitDuJour(jour: string): number {
  const [a, m, j] = jour.split('-').map(Number)
  return minuitDe(Date.UTC(a, m - 1, j, 12))
}

/** Les découvertes qu'une journée a jouées : le tirage vise d'abord les autres. Ni les sentiers ni le Cabinet : ils ont l'aventure, chaque jour (`DECOUVERTES`). */
function decouvertesDe(a: ActiviteDuJour): SorteDeMission[] {
  return [
    ...(a.meilleureSerie > 0 ? (['serie'] as const) : []),
    ...(a.duels > 0 ? (['duel'] as const) : []),
    ...(a.etapes > 0 ? (['parcours'] as const) : []),
    ...(a.defis > 0 ? (['defi'] as const) : []),
    ...(a.revues > 0 ? (['revision'] as const) : []),
    ...(a.duelsLances > 0 ? (['defier'] as const) : []),
    ...(a.cordesDuPuits > 0 ? (['puits'] as const) : []),
  ]
}

/**
 * Les thèmes qu'un duel à lancer peut viser : le catalogue des sujets, ses
 * familles choisies (`FAMILLES_DES_DEFIS`), sans ce qui s'est redécoupé —
 * chacun a ses cent questions sur la base livrée (`campagne-sujets.test.ts`),
 * de quoi tirer un duel. Lu ici, au serveur : le catalogue ne part ni avec
 * l'accueil ni avec le Cabinet, qui lisent `shared/missions.ts`.
 */
export const THEMES_DES_DEFIS: readonly { cle: string; nom: string }[] = SUJETS.filter(s => FAMILLES_DES_DEFIS.includes(s.famille) && !estRemplace(s.cle)).map(s => ({
  cle: s.cle,
  nom: s.nom,
}))

/**
 * Ce qui est fait et pas encore retenu, jour par jour : chaque mission à sa
 * cible, puis la ligne des trois quand ses trois missions le sont. Une
 * mission d'aujourd'hui se date à l'instant ; celle d'un jour passé — jouée
 * à 23 h 50, lue le lendemain — au dernier instant de son jour : le QG la
 * range à son jour.
 *
 * `puitsFerme` : le puits se ferme pour lui après le tirage du jour — une
 * maintenance, un retour à « bientôt » —, et sa mission du puits d'aujourd'hui,
 * qu'il ne peut plus faire, compte pour faite, comme le Sphinx se tait quand sa
 * page se ferme : elle ne retient ni ses trois missions, ni son tampon, ni son
 * coffre. Un jour passé ne se dispense pas : la porte d'alors était ouverte.
 */
export function faitesARetenir(
  lignes: readonly LigneDeMission[],
  activites: ReadonlyMap<string, ActiviteDuJour>,
  aujourdhui: string,
  maintenant: number,
  puitsFerme = false,
): { jour: string; rang: number; quand: number }[] {
  const parJour = new Map<string, LigneDeMission[]>()
  for (const l of lignes) parJour.set(l.jour, [...(parJour.get(l.jour) ?? []), l])
  const faites: { jour: string; rang: number; quand: number }[] = []
  for (const [jour, siennes] of parJour) {
    const quand = jour === aujourdhui ? maintenant : minuitDuJour(jourAvant(jour, -1)) - 1
    const activite = activites.get(jour) ?? AUCUNE_ACTIVITE
    const missions = siennes.filter(l => l.rang < MISSIONS_PAR_JOUR)
    let toutes = missions.length === MISSIONS_PAR_JOUR
    for (const l of missions) {
      if (l.faiteLe !== null) continue
      const dispensee = puitsFerme && jour === aujourdhui && l.mission?.sorte === 'puits'
      if (l.mission && (dispensee || avancement(l.mission, activite) >= l.mission.cible)) faites.push({ jour, rang: l.rang, quand })
      else toutes = false
    }
    const trois = siennes.find(l => l.rang === RANG_DES_TROIS)
    if (toutes && trois && trois.faiteLe === null) faites.push({ jour, rang: RANG_DES_TROIS, quand })
  }
  return faites
}

/** Les coffres qui attendent : chaque semaine passée qui a des tampons et pas encore de coffre ouvert, la plus ancienne d'abord. */
export function coffresEnAttente(joursAuxTrois: readonly string[], ouverts: ReadonlySet<string>): CoffreEnAttente[] {
  const parSemaine = new Map<string, number>()
  for (const j of joursAuxTrois) parSemaine.set(lundiDe(j), (parSemaine.get(lundiDe(j)) ?? 0) + 1)
  return [...parSemaine]
    .filter(([semaine]) => !ouverts.has(semaine))
    .sort(([a], [b]) => a.localeCompare(b))
    .flatMap(([semaine, tampons]) => {
      const rang = rangDuCoffre(tampons)
      return rang ? [{ semaine, tampons, rang }] : []
    })
}

/**
 * Les coffres de mois qui attendent : chaque mois clos où il était classé
 * (`JourStore.coffresDuMois`) et dont il n'a pas encore ouvert le coffre, le
 * plus ancien d'abord. Son rang vient de sa place, relue ici.
 */
export function coffresDuMoisEnAttente(classes: readonly { mois: string; place: number }[], ouverts: ReadonlySet<string>): CoffreEnAttente[] {
  return classes
    .filter(c => !ouverts.has(c.mois))
    .sort((a, b) => a.mois.localeCompare(b.mois))
    .map(c => ({ semaine: c.mois, tampons: 0, rang: rangDuCoffreDuMois(c.place), place: c.place }))
}

/** Les coffres offerts qui attendent (`ProfileStore.coffresOfferts`) : ceux qui ne sont pas encore ouverts, dans l'ordre où ils sont arrivés. */
export function coffresOffertsEnAttente(offerts: readonly { cle: string; rang: RangDuCoffre; mot: string | null }[], ouverts: ReadonlySet<string>): CoffreEnAttente[] {
  return offerts.filter(o => !ouverts.has(o.cle)).map(o => ({ semaine: o.cle, tampons: 0, rang: o.rang, offert: { mot: o.mot } }))
}

/** Le drapeau, dans `meta`, qui dit que les missions d'étoiles des jours passés sont rattrapées (`rattraperLesEtoiles`). */
export const DRAPEAU_DES_ETOILES = 'missions_etoiles_rattrapees'

/**
 * Le rattrapage du 31 octobre 2026 : une mission d'étoiles d'un jour passé,
 * dont la partie du quiz du jour est finie, se juge comme l'habitude
 * (`avancement`) — elle est faite, au dernier instant de son jour, et la
 * ligne des trois avec si les deux autres l'étaient : le tampon revient,
 * son expérience et ses confettis aussi (`accomplirDesMissions`). Les deux
 * dernières semaines se jugent d'elles-mêmes à la prochaine lecture ; celles
 * d'avant, ici, une fois. Un coffre déjà ouvert garde ce qu'il a donné ;
 * celui qui attend compte ses tampons à son ouverture.
 */
export async function rattraperLesEtoiles(
  profiles: Pick<ProfileStore, 'drapeau' | 'poserDrapeau' | 'etoilesARattraper' | 'accomplirDesMissions'>,
  maintenant: number,
): Promise<number> {
  if (await profiles.drapeau(DRAPEAU_DES_ETOILES)) return 0
  const aujourdhui = jourDe(maintenant)
  let rattrapees = 0
  for (const [profileId, lignes] of await profiles.etoilesARattraper(aujourdhui)) {
    // Seule la partie finie compte : le reste de leur journée ne se relit pas ici, et ce qui n'est pas fait le reste.
    const activites = new Map([...new Set(lignes.map(l => l.jour))].map(j => [j, { ...AUCUNE_ACTIVITE, quizDuJour: { finie: true, justes: 0, questions: 0 } }]))
    rattrapees += (await profiles.accomplirDesMissions(profileId, faitesARetenir(lignes, activites, aujourdhui, maintenant))).length
  }
  await profiles.poserDrapeau(DRAPEAU_DES_ETOILES)
  if (rattrapees > 0) console.log(`[missions] ${rattrapees} mission(s) d'étoiles et tampon(s) rattrapé(s)`)
  return rattrapees
}

export class Missions {
  /** Une lecture à la fois par profil : deux onglets qui tirent et retiennent ensemble ne se croisent pas. */
  private enCours = new Map<string, Promise<unknown>>()
  /**
   * Le jour où l'on sait ses missions tirées, par profil : jusque-là, son
   * carnet — que seul le tirage lit — part avec ses journaux, au lieu de
   * coûter son propre aller-retour derrière eux. Oublié au redémarrage : la
   * première lecture d'après le lit pour rien, une fois.
   */
  private tireesLe = new Map<string, string>()

  constructor(private deps: DepsDesMissions) {}

  /**
   * Le travail d'un profil après celui d'avant, borné (`DUREE_D_UNE_LECTURE_MS`) :
   * au-delà, il échoue — `LectureEnRoute`, avec l'étape qu'il a dite en dernier
   * (`etape`) — et le suivant passe. Ce qu'il attendait continue sans retenir
   * personne.
   */
  private unALaFois<T>(profileId: string, travail: (etape: (ou: string) => void) => Promise<T>): Promise<T> {
    const avant = this.enCours.get(profileId) ?? Promise.resolve()
    const dureeMs = this.deps.dureeMaxMs ?? DUREE_D_UNE_LECTURE_MS
    const suite = avant.then(() => {
      let ou = 'au départ'
      let minuteur: ReturnType<typeof setTimeout> | undefined
      const enRoute = new Promise<never>((_, rejeter) => {
        minuteur = setTimeout(() => {
          const enRetard = new LectureEnRoute(ou, dureeMs)
          // Au relevé de l'heure aussi, sous son étape — sans un nom : la page « Le serveur » du QG le dira.
          releve.erreur(`missions en route · ${ou}`, enRetard)
          rejeter(enRetard)
        }, dureeMs)
      })
      return Promise.race([travail(e => (ou = e)), enRoute]).finally(() => clearTimeout(minuteur))
    })
    const fin = suite.catch(() => {})
    this.enCours.set(profileId, fin)
    void fin.then(() => {
      if (this.enCours.get(profileId) === fin) this.enCours.delete(profileId)
    })
    return suite
  }

  /**
   * Ses missions du jour : tirées à sa première visite du jour, jugées sur
   * ses journaux, ce qui vient d'être fait retenu — et dit (`nouvelles`) :
   * l'accueil, leur feuille et la fin de chaque partie la lisent. La semaine
   * passée se juge encore jusqu'à lundi : une mission faite à 23 h 50
   * dimanche, lue lundi, remplit son coffre.
   *
   * D'un aller-retour à la base, deux à la première lecture du jour — le
   * tirage s'écrit — et ce qui vient d'être fait s'écrit derrière : la ligne
   * de l'accueil attendait ses tampons et ses coffres derrière ses journaux,
   * et le tirage son carnet, quatre allers-retours l'un après l'autre le
   * matin (le 15 octobre 2026 : « c'est le texte qui s'affiche après »). Et
   * d'un lot par magasin — son profil, le quiz du jour, la campagne — : huit
   * allers-retours de front jusqu'au 2 novembre 2026.
   */
  duJour(profileId: string, { sphinx: avecLeSphinx = false, puits: avecLePuits = false }: { sphinx?: boolean; puits?: boolean } = {}): Promise<MissionsDuJour> {
    return this.unALaFois(profileId, async etape => {
      const { profiles, jour, campagne } = this.deps
      etape('ses journaux')
      const maintenant = this.deps.maintenant()
      const aujourdhui = jourDe(maintenant)
      const lundi = lundiDe(aujourdhui)
      const depuis = jourAvant(lundi, 7)
      const debut = minuitDuJour(depuis)
      // Ce que seul le tirage lit — son carnet, quelqu'un à défier —, parti avec ses journaux tant qu'on ne sait pas ses missions tirées.
      const tirage = this.tireesLe.get(profileId) === aujourdhui ? null : this.ceQueLeTirageLit(profileId)
      // Le Sphinx, sa page ouverte pour lui : ses visites dans le lot du profil, les mots de tous lus de front — en
      // mémoire après la première fois. Pas un aller-retour de plus à la suite des autres (`missions-charge.test.ts`).
      const sphinx = avecLeSphinx ? this.deps.sphinx : undefined
      const [{ lignes, soirees, auxTrois, ouverts, offerts, sphinx: visites }, { coffresDuMois: deMois, ...duJour }, deCampagne, sphinxPret] = await Promise.all([
        profiles.lecturesDesMissions(profileId, { depuis, debut, lundi, sphinx: !!sphinx }),
        jour.activiteDepuis(profileId, depuis),
        // Ses cordes du puits dans le même lot, quand sa porte lui est ouverte : ailleurs, la table n'existe pas.
        campagne.activiteDepuis(profileId, debut, { puits: avecLePuits }),
        // Les mots de tous illisibles taisent le Sphinx, pas les missions.
        sphinx?.pret().then(
          () => true,
          e => {
            console.error('[sphinx] les mots de tous ne se lisent pas :', e)
            return false
          },
        ) ?? false,
      ])
      const activites = activiteDesJours({ ...duJour, ...deCampagne, soirees })
      const decision = sphinx && sphinxPret ? sphinx.decider(profileId, aujourdhui, activites, visites) : null
      // Sa page fermée pour lui, le Sphinx retient quand même s'il est un habitué : l'audience du QG la compte avant de
      // l'ouvrir à tous, de ses jours déjà lus ici (`decider` le fait de lui-même).
      if (!decision) this.deps.sphinx?.noterLHabitue(profileId, aujourdhui, activites)
      // La visite tirée à cette lecture se pose tout de suite — ou ce qu'elle décide de la manche des trois énigmes, l'énigme
      // qu'elle lui confie —, de front avec ce qui suit — le tirage des missions, ce qui est fait : la première lecture du
      // jour n'attend pas un aller-retour de plus. Elle échoue : le champ se tait, et la lecture de la visite la reposera.
      const visitePosee =
        sphinx && decision && (decision.aPoser || decision.manche)
          ? sphinx.appliquer(profileId, decision).then(
              () => true,
              e => {
                console.error('[sphinx] la visite ne se pose pas :', e)
                return false
              },
            )
          : Promise.resolve(true)
      let siennes = lignes
      if (!lignes.some(l => l.jour === aujourdhui)) {
        etape('son carnet')
        const contexte = this.contexte(aujourdhui, lundi, activites, lignes, deCampagne.series, await (tirage ?? this.ceQueLeTirageLit(profileId)), avecLePuits)
        etape('le tirage')
        const tirees = await profiles.tirerLesMissions(profileId, aujourdhui, tirerLesMissions(`${profileId}|${aujourdhui}`, contexte), maintenant)
        siennes = [...lignes, ...tirees]
      }
      this.tireesLe.set(profileId, aujourdhui)
      etape('ce qui est fait')
      const retenues = await profiles.accomplirDesMissions(profileId, faitesARetenir(siennes, activites, aujourdhui, maintenant, !avecLePuits))
      const faites = new Set([...siennes.filter(l => l.faiteLe !== null), ...retenues].map(l => `${l.jour}|${l.rang}`))
      const estFaite = (j: string, rang: number) => faites.has(`${j}|${rang}`)
      // Ses tampons d'avant cette semaine, lus avec ses journaux : un dimanche
      // que cette lecture vient de retenir — joué à 23 h 50, lu lundi — compte déjà.
      const joursAuxTrois = [...auxTrois, ...retenues.filter(r => r.rang === RANG_DES_TROIS && r.jour < lundi).map(r => r.jour)]
      const activite = activites.get(aujourdhui) ?? AUCUNE_ACTIVITE
      etape('le Sphinx')
      const champDuSphinx = decision?.champ && (await visitePosee) ? decision.champ : undefined
      return {
        jour: aujourdhui,
        missions: siennes
          .filter(l => l.jour === aujourdhui && l.rang < MISSIONS_PAR_JOUR && l.mission)
          .map(l => vueDeLaMission(l.rang, l.mission!, activite, estFaite(aujourdhui, l.rang))),
        trois: estFaite(aujourdhui, RANG_DES_TROIS),
        nouvelles: retenues.filter(r => r.jour === aujourdhui).map(r => r.rang),
        semaine: { lundi, tampons: joursDeLaSemaine(lundi).map(j => estFaite(j, RANG_DES_TROIS)) },
        // Un coffre offert d'abord, puis celui du mois : il vient de loin, et vaut plus qu'un lundi.
        coffres: [...coffresOffertsEnAttente(offerts, ouverts), ...coffresDuMoisEnAttente(deMois, ouverts), ...coffresEnAttente(joursAuxTrois, ouverts)],
        minutesAvantMinuit: minutesAvantMinuit(maintenant),
        ...(champDuSphinx && { sphinx: champDuSphinx }),
      }
    })
  }

  /**
   * Ce que seul le tirage lit, de front : les questions de son carnet à revoir
   * aujourd'hui, et s'il a quelqu'un à défier. Une lecture qui échoue ôte sa
   * mission — ni révision, ni duel à lancer —, le reste du tirage tient.
   */
  private ceQueLeTirageLit(profileId: string): Promise<{ aRevoir: number; adversaires: boolean }> {
    const sansPlanter = async <T>(quoi: string, lire: () => Promise<T>, sinon: T): Promise<T> => {
      try {
        return await lire()
      } catch (e) {
        console.error(`[missions] ${quoi} :`, e)
        return sinon
      }
    }
    return Promise.all([
      sansPlanter('carnet illisible', () => this.deps.campagne.aRevoirDe(profileId), 0),
      sansPlanter('adversaires illisibles', () => this.deps.profiles.aQuiDefier(profileId), false),
    ]).then(([aRevoir, adversaires]) => ({ aRevoir, adversaires }))
  }

  /** Ce que le tirage du jour sait de lui : ses sept derniers jours, son défi, son carnet, ses missions d'hier et d'avant-hier, le Cabinet, qui défier. */
  private contexte(
    aujourdhui: string,
    lundi: string,
    activites: ReadonlyMap<string, ActiviteDuJour>,
    lignes: readonly LigneDeMission[],
    series: readonly { mode: string; finieLe: number | null }[],
    lu: { aRevoir: number; adversaires: boolean },
    puits: boolean,
  ): ContexteDuTirage {
    const septJours = Array.from({ length: 7 }, (_, i) => activites.get(jourAvant(aujourdhui, i + 1)) ?? AUCUNE_ACTIVITE)
    // Ses lignes remontent au lundi de la semaine passée (`depuis`) : hier et avant-hier y sont toujours.
    const tireesLe = (jour: string) => lignes.filter(l => l.jour === jour && l.mission).map(l => l.mission!)
    return {
      decouvertesJouees: new Set(septJours.flatMap(decouvertesDe)),
      defiFini: series.some(s => s.mode === 'defi' && s.finieLe !== null && jourDe(s.finieLe) >= lundi),
      aRevoir: lu.aRevoir,
      hier: tireesLe(jourAvant(aujourdhui, 1)),
      avantHier: tireesLe(jourAvant(aujourdhui, 2)),
      cabinet: this.deps.cabinetOuvert?.() ?? false,
      adversaires: lu.adversaires,
      themes: THEMES_DES_DEFIS,
      puits,
    }
  }

  /**
   * Ouvre le coffre d'une semaine passée : le tirage, une fois — rouvert, il
   * redonne ce qu'il a donné. Refusé en clair : une semaine qui n'est pas
   * finie, une semaine sans tampon.
   */
  ouvrirLeCoffre(profileId: string, brut: unknown): Promise<CoffreOuvert> {
    if (typeof brut !== 'string' || !(moisDuCoffreValide(brut) || semaineValide(brut) || coffreOffertValide(brut)))
      return Promise.reject(new Error('Ce coffre n’existe pas : recharge la page.'))
    const semaine: string = brut
    const duMois = moisDuCoffreValide(semaine)
    return this.unALaFois(profileId, async etape => {
      const { profiles, jour } = this.deps
      const maintenant = this.deps.maintenant()
      const aujourdhui = jourDe(maintenant)
      etape('le coffre')
      if (coffreOffertValide(semaine)) {
        // Un coffre offert : son rang est celui qu'on lui a choisi.
        const deja = await profiles.coffreDe(profileId, semaine)
        if (deja) return deja
        const offert = (await profiles.coffresOfferts(profileId)).find(o => o.cle === semaine)
        if (!offert) throw new Error('Ce coffre n’existe pas : recharge la page.')
        return profiles.ouvrirUnCoffre(profileId, semaine, 0, { hasard: this.deps.hasard ?? Math.random, jour: aujourdhui, quand: maintenant, rang: offert.rang })
      }
      if (duMois) {
        // Le coffre d'un mois clos : sa place, figée à la clôture, fait son rang.
        const deja = await profiles.coffreDe(profileId, semaine)
        if (deja) return deja
        if (semaine >= moisDe(aujourdhui)) throw new Error('Ce coffre s’ouvre à la fin du mois : d’ici là, grimpe au classement.')
        const place = (await jour.coffresDuMois(profileId)).find(c => c.mois === semaine)?.place
        if (!place) throw new Error('Pas de coffre pour ce mois-là : tu n’étais pas classé au quiz du jour.')
        return profiles.ouvrirUnCoffre(profileId, semaine, place, { hasard: this.deps.hasard ?? Math.random, jour: aujourdhui, quand: maintenant })
      }
      if (semaine >= lundiDe(aujourdhui)) throw new Error('Ce coffre s’ouvre lundi : d’ici là, remplis ta carte.')
      const deja = await profiles.coffreDe(profileId, semaine)
      if (deja) return deja
      const tampons = (await profiles.joursAuxTrois(profileId, jourAvant(semaine, -7))).filter(j => j >= semaine).length
      if (tampons === 0) throw new Error('Pas de coffre cette semaine-là : aucun jour aux trois missions.')
      return profiles.ouvrirUnCoffre(profileId, semaine, tampons, { hasard: this.deps.hasard ?? Math.random, jour: aujourdhui, quand: maintenant })
    })
  }
}
