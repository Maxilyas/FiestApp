// L'Invasion, sa page (`/invasion`) : tout le serveur contre les Amnésiens,
// sur une carte du monde. Le second volet des sentiers du 6 au 7 décembre
// 2026 (« Je mettrais le jeu dans l'onglet sentier »), puis sa page, son
// épingle sur l'accueil, la chronique et les héros (le 7 décembre 2026 :
// « mettre en valeur les actions des gens qui aident à l'effort de guerre »),
// puis, le 10 décembre 2026, la carte plein écran : « lorsque l'on clique sur
// l'invasion on soit vraiment dans la carte, et que l'on bouge pour voir les
// pays » (`MondeDeLInvasion`) — la tête et le tableau de bord posés sur elle,
// la fiche d'un territoire qui monte du bas sans la cacher, la chronique, les
// héros, les fronts et la saison en feuilles. Les règles vivent dans
// `shared/invasion.ts`, la carte se refait au serveur des réponses de la
// saison (`core/invasion.ts`) : la page ne fait que montrer, et la bonne
// réponse d'une question n'arrive qu'avec la sienne (invariant 1).
//
// La maquette et les décisions : `retours/2026-12-06/l-invasion/`.

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react'
import { api, motifDe } from '../api'
import { Icon, type IconName } from '../components/Icon'
import { Shape } from '../components/Shape'
import { Feuille, Sortie, SousLePouce } from '../components/Pieces'
import { Onglets } from '../components/Onglets'
import { Avatar, AvatarEnLigne } from '../components/Avatar'
import { FeuilleDuChoix } from '../components/ChoixDuTheme'
import { Ecrin } from '../components/Plaque'
import { PodiumDuClassement, surLePodium } from '../components/PodiumDuClassement'
import { Rank } from '../components/Rank'
import { NomLaure } from '../components/Laurier'
import { CeQueTuGagnes, MissionsAccomplies, useNiveauRelu } from '../components/Gains'
import { GerbeDeJuste } from '../components/Gerbe'
import { NicheALaRevelation } from '../components/NicheReagit'
import { SignalerLaQuestion } from '../components/SignalerLaQuestion'
import { SerieCorrigee } from '../components/SerieCorrigee'
import { nicheRetientSonSouffle } from '../niche'
import { relireLesMissions } from '../missions'
import { espacesFines } from '../format'
import { formatNumber } from '../../../shared/typographie'
import { showToast } from '../state'
import { answersSizeClass, questionSizeClass } from '../games/quiz/questionSize'
import { toucher } from '../toucher'
import { BarreDEpreuve } from './Sentiers'
import { Vies } from '../components/Vies'
import { FigureDeLInvasion, type Occupant } from '../components/FigureDeLInvasion'
import { MondeDeLInvasion, type PiloteDuMonde } from '../components/MondeDeLInvasion'
import { TutorielDeLInvasion } from './TutorielDeLInvasion'
import { useModale } from '../modale'
import { RevoirLArrivee } from '../components/RevoirLArrivee'
import { iconeDuSujet } from '../iconeDuSujet'
import { PAGE_DE_L_INVASION } from '../../../shared/depart'
import { rareEnCampagne, reactionDuSolo } from '../../../shared/niche'
import { partsDeLXp } from '../../../shared/gains'
import { difficulteDuMelange } from '../../../shared/sentiers'
import { sujetParCle, type Sujet } from '../../../shared/sujets'
import { jourAvant, jourDe, jourEnToutesLettres, minutesDeParis } from '../../../shared/jour'
import { NOM_NIVEAU, QUESTION_A_LA_MARCHE, type CorrectionDeCampagne, type Niveau, type QuestionDeCampagne } from '../../../shared/campagne'
import type { QuestionSignalee } from '../../../shared/signalement'
import { gesteAccepte } from '../../../shared/console'
import {
  ASSAUTS_PAR_JOUR,
  ASSAUTS_POUR_AVOIR_AIDE,
  BASE,
  BATAILLE,
  ECHELLE_DE_LA_CHARGE,
  BRECHE,
  CATEGORIES_DE_HEROS,
  RESISTANTS_D_UNE_BATAILLE,
  DEGATS,
  ESCOUADE,
  ESCOUADE_COMPLETE,
  NOM_DE_L_ANNEAU,
  PALIERS_DU_BUTIN,
  QUESTIONS_PAR_ASSAUT,
  RESISTANTS_DU_TIR_GROUPE,
  SEUIL_D_UN_ASSAUT,
  TERRITOIRES,
  VAISSEAU,
  VAISSEAU_A,
  bonusDit,
  ceQuiManqueALaBataille,
  frontsDeLaFiche,
  minuitApres,
  recalageDeLAssaut,
  vueApresLaFin,
  regleDeLAnneau,
  resteAVoter,
  territoire,
  tombeAuBonus,
  voisinsDe,
  voteASignaler,
  voteVuApresLaFeuille,
  type AssautVu,
  type BatailleDeDemain,
  type BatailleVue,
  type CategorieDeHeros,
  type DenouementVu,
  type EvenementVu,
  type HerosDeLaSaison,
  type ObjetDuButin,
  type PlaqueVue,
  type ReponseDAssautALaCarte,
  type ResistantVu,
  type TerritoireVu,
  type VueDeLInvasion,
} from '../../../shared/invasion'

// ── La page ───────────────────────────────────────────────────────────────

/**
 * Les feuilles posées sur la carte : la liste des fronts — le chemin du
 * clavier et du lecteur d'écran —, la chronique, les héros, la saison (son
 * butin, ses derniers exploits, sa plaque une fois close).
 */
type Volet = 'fronts' | 'chronique' | 'heros' | 'saison' | 'demain'

/** La chronique et les héros ont leur adresse, celle de leur onglet d'avant : un lien les ouvre. */
const ADRESSES_DES_VOLETS: Partial<Record<Volet, string>> = { chronique: '#chronique', heros: '#heros' }
const voletDe = (hash: string): Volet | null => (hash === '#chronique' ? 'chronique' : hash === '#heros' ? 'heros' : null)

const TITRES_DES_VOLETS: Record<Volet, string> = { fronts: 'Les fronts', chronique: 'La chronique', heros: 'Les héros', saison: 'La saison', demain: 'La bataille de demain' }

/** Hors de ses jours, l'Invasion n'existe pas : ni la prochaine saison, ni celle d'il y a un mois. */
function HorsDeSesJours() {
  return (
    <div className="player-shell campagne inv-page">
      <Sortie />
      <TeteDeLInvasion etiquette="Hors saison" />
      <p className="card">Les Amnésiens ne sont pas là en ce moment. L’Invasion reviendra : l’accueil te le dira.</p>
      <a className="btn btn-primary btn-big btn-block" href="/">
        <Icon name="home" />
        Revenir à l’accueil
      </a>
    </div>
  )
}

// ── Ce que la page se dit ─────────────────────────────────────────────────

/** Les terres de la carte, sans le vaisseau-mère : « 10 territoires libérés sur 25 ». */
const TERRES = TERRITOIRES.filter(x => x.cle !== VAISSEAU).length

const NOM_DE_L_OBJET: Record<ObjetDuButin, string> = { fond: 'le fond', theme: 'le thème', compagnon: 'le compagnon', avatar: 'l’avatar' }

/** « La Grèce » dans une phrase : « la Grèce ». Chaque nom de la carte commence par son article. */
const dansUnePhrase = (nom: string) => nom.charAt(0).toLowerCase() + nom.slice(1)
/** Et en tête de phrase : « La Grèce et le Canada ». */
const enCapitale = (texte: string) => texte.charAt(0).toUpperCase() + texte.slice(1)
const nomDe = (cle: string) => territoire(cle)?.nom ?? cle
const nomDuFront = (front: string) => sujetParCle(front)?.nom ?? front
/**
 * Serré sur la rangée d’un jour de bataille, un front se dit sans son article : la place tient sept lettres, et
 * « Les inventions » y devenait « Les in… », « Le Nouvel An » « Le N… ».
 */
const nomSerre = (front: string) => {
  const nom = nomDuFront(front).replace(/^(?:Les|Le|La)\s+|^L[’']/, '')
  return nom.charAt(0).toUpperCase() + nom.slice(1)
}

/** « a », « a et b », « a, b et c ». */
function enUneListe(mots: readonly string[]): string {
  if (mots.length <= 1) return mots[0] ?? ''
  return `${mots.slice(0, -1).join(', ')} et ${mots[mots.length - 1]}`
}

/** « repoussés jusqu'au Japon », « jusqu'à la Grèce », « jusqu'aux États-Unis ». */
function jusqua(nom: string): string {
  if (nom.startsWith('Les ')) return `jusqu’aux ${nom.slice(4)}`
  if (nom.startsWith('Le ')) return `jusqu’au ${nom.slice(3)}`
  return `jusqu’à ${dansUnePhrase(nom)}`
}

/** « 21 h », « 21 h 40 », à Paris — sans `Intl`, que la page n'a pas à charger pour une heure (règle `client.md`). */
function heureDe(instant: number): string {
  const m = minutesDeParis(instant)
  const minutes = m % 60
  // Insécables : « jusqu'à 10 » en bout de ligne et « h. » seul dessous, dans les détails d'un territoire.
  return `${Math.floor(m / 60)} h${minutes > 0 ? ` ${String(minutes).padStart(2, '0')}` : ''}`
}

/** « jusqu'à 21 h », « jusqu'à demain 9 h » : lu à l'heure du serveur que la vue porte (invariant 6). */
function jusquaLHeure(instant: number, maintenant: number): string {
  return jourDe(instant) === jourDe(maintenant) ? `jusqu’à ${heureDe(instant)}` : `jusqu’à demain ${heureDe(instant)}`
}

const pourcent = (t: Pick<TerritoireVu, 'emprise' | 'max'>) => Math.round((100 * t.emprise) / Math.max(1, t.max))

/** Les territoires au front. */
const frontsDe = (vue: VueDeLInvasion) => vue.territoires.filter(t => t.auFront && !t.libere)

/** La bataille du jour, si elle se livre sur ce territoire. */
const batailleSur = (vue: VueDeLInvasion | null, cle: string): BatailleVue | null => (vue?.ouverte && vue.bataille?.territoire === cle ? vue.bataille : null)

/**
 * « La bataille de Grèce », « d'Irlande », « du Royaume-Uni », « des Pays-Bas » : comme on dit la bataille d'Angleterre —
 * chaque nom de la carte commence par son article, que « de » remplace devant un nom féminin ou élidé.
 */
function laBatailleDe(cle: string): string {
  const nom = nomDe(cle)
  if (nom.startsWith('La ')) return `La bataille de ${nom.slice(3)}`
  if (nom.startsWith('L’')) return `La bataille d’${nom.slice(2)}`
  return `La bataille ${deDans(nom)}`
}

/**
 * Ce que vaut une bonne réponse sur ce front, telle que la page la dit
 * (« −4 d'emprise · moyenne : 2, brèche ×2 ») : sa marche, et le plus fort
 * bonus du front — ils ne s'additionnent pas. Le tir groupé et la réussite
 * de l'assaut se disent à sa fin, où le serveur les a comptés
 * (`DetailDUnAssaut`). Sur un bastion, elle attend son escouade.
 */
function valeurDUneJuste(niveau: Niveau, t: TerritoireVu | null, front: string, bataille = false): { valeur: number; texte: string; enAttente: boolean; minuit: boolean } {
  const base = DEGATS[niveau]
  const breche = !!t?.breches.some(b => b.front === front)
  const bonus = breche ? BRECHE : 1
  const pourquoi = breche ? 'brèche ×2' : null
  const marche = `${NOM_NIVEAU[niveau].toLowerCase()} : ${base}`
  return {
    valeur: base * bonus,
    texte: pourquoi ? `${marche}, ${pourquoi}` : marche,
    // Une charge attend minuit ; un assaut sur un bastion, son escouade — même sous la bataille, depuis la charge.
    enAttente: bataille || (!!t && !!territoire(t.cle)?.bastion),
    minuit: bataille,
  }
}

/** La marche de la n-ième question d'une charge, au pluriel : « faciles », « moyennes », « difficiles », « expertes ». */
function marcheAtteinte(n: number): string | null {
  let k = n
  for (const m of ECHELLE_DE_LA_CHARGE) {
    if (k <= m.questions) return k > 0 ? PLURIEL_DES_MARCHES[m.niveau] : null
    k -= m.questions
  }
  return PLURIEL_DES_MARCHES.expert
}
const PLURIEL_DES_MARCHES: Readonly<Record<Niveau, string>> = { facile: 'faciles', moyen: 'moyennes', difficile: 'difficiles', expert: 'expertes' }

/** Un nombre d'emprise, tel qu'on le lit : entier, la virgule s'il le faut (« 1,5 »). */
const emprise = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1).replace('.', ','))

function phraseDuTirGroupe(n: number): string {
  if (n >= RESISTANTS_DU_TIR_GROUPE) return `Tir groupé : ${n} résistants y sont passés aujourd’hui, +25 % pour tous leurs assauts du jour ici.`
  const manque = RESISTANTS_DU_TIR_GROUPE - n
  const qui = n === 0 ? 'Personne n’y est passé aujourd’hui.' : `${n === 1 ? 'Un résistant y est passé' : `${n} résistants y sont passés`} aujourd’hui.`
  return `${qui} Encore ${manque === 1 ? 'un' : manque}, et c’est le tir groupé : +25 % pour tous les assauts du jour ici.`
}

/**
 * Ce qu'une bonne réponse a fait de l'escouade d'un bastion : complétée — tout est tombé avec elle —, ou venue après, le
 * territoire déjà libre (le 22 décembre 2026) : la page y disait encore « 3 d'emprise attendent l'escouade ».
 */
function suiteDeLEscouade(avant: TerritoireVu | null, apres: TerritoireVu | null, charge: boolean): 'complete' | 'deja-libre' | null {
  if (charge || !apres || !territoire(apres.cle)?.bastion) return null
  if (avant?.libere) return 'deja-libre'
  return apres.libere || !apres.escouade ? 'complete' : null
}

/** Ce qui manque à une escouade, en bref : « il manque 1 joueur à 7/10 » — « 7 sur 10 » passait sur deux lignes en 360 px. */
const manqueALEscouade = (t: TerritoireVu): string => {
  const n = Math.max(1, ESCOUADE.resistants - (t.escouade?.reussis.length ?? 0))
  return `il manque ${n} joueur${n > 1 ? 's' : ''} à\u00a0${SEUIL_D_UN_ASSAUT}/${QUESTIONS_PAR_ASSAUT}`
}

// ── La page de l'Invasion ─────────────────────────────────────────────────

/** Une entrée d'historique posée par une fiche ou une feuille : le retour du téléphone ramène à la carte. */
const OUVERT_ICI = 'fiestappInvasionOuverte'

/** Ce qui est ouvert sur la carte : la fiche d'un territoire, ou une feuille. */
type Panneau = { e: 'territoire'; cle: string } | { e: 'feuille'; quoi: Volet } | null

type Ecran =
  | { e: 'carte' }
  | {
      e: 'assaut'
      assaut: AssautVu
      question: QuestionDeCampagne
      reponse: ReponseDAssautALaCarte | null
      choix: number | null
      /** Le territoire tel que la dernière réponse l'a laissé : la barre baisse pendant l'assaut. */
      territoire: TerritoireVu | null
      /** Tel qu'il était au départ : la fin dit « 103 → 77 ». */
      avant: TerritoireVu | null
      /** Les territoires au front au départ : la fin dit ceux qu'une libération ouvre. */
      frontsAvant: string[]
      /**
       * La bataille du jour sur son territoire, au départ : un assaut lancé à 23 h 58 et fini à 0 h 03 tombe avec elle,
       * quand la carte relue n'en sait plus rien — sa fin nommait le bonus « L'escouade complète ×1,5 ».
       */
      bataille: BatailleVue | null
      /** Ce que vaut sa dernière bonne réponse, lu sur le territoire d'avant elle. */
      gain: (ReturnType<typeof valeurDUneJuste> & { escouade: ReturnType<typeof suiteDeLEscouade> }) | null
      repris: number
      xp: number
      justesIci: number
    }
  | {
      e: 'fin'
      reponse: ReponseDAssautALaCarte
      territoire: TerritoireVu | null
      avant: TerritoireVu | null
      frontsAvant: string[]
      bataille: BatailleVue | null
      xp: number
      justesIci: number
      correction: CorrectionDeCampagne[] | null
    }

/** Le retour sur la page ne la relit pas plus souvent : passer d'une application à l'autre et revenir ne coûte rien. */
const RELUE_AU_PLUS_TOUTES_LES_MS = 15_000
/**
 * La relecture de minuit attend ce délai, puis jusqu'à autant au hasard : la première lecture d'après minuit fige la
 * bataille du jour au serveur, et tous les téléphones ouverts n'ont pas à y arriver dans la même seconde.
 */
const APRES_MINUIT_MS = 5_000

/** Ce que dit la carte d'un assaut qui n'est plus en route quand la page le croyait encore. */
const DIT_DE_LA_FIN = {
  charge: 'Ta charge est finie : la carte est à jour',
  assaut: 'Ton assaut est allé au bout : la carte est à jour',
  saison: 'La saison est finie : ce que tu as repris reste',
} as const

/**
 * La page de l'Invasion (`/invasion`, `InvasionApp.tsx`) — **dans ses jours
 * seulement** (`saisonEnVue` : de l'ouverture de sa saison à trois jours
 * après sa fin ; le propriétaire, le 6 décembre 2026 : « que l'onglet ne soit
 * pas visible pour permettre la surprise […] et surtout de pouvoir le faire
 * disparaître lorsqu'il n'y a pas d'invasion »). L'accueil y mène par son
 * épingle, qu'il ne pose que dans ces jours-là ; tapée hors d'eux, elle le
 * dit et ramène à l'accueil.
 */
export function PageDeLInvasion() {
  const [vue, setVueBrute] = useState<VueDeLInvasion | null>(null)
  const [refus, setRefus] = useState('')
  const [absente, setAbsente] = useState(false)
  const [ecran, setEcranBrut] = useState<Ecran>({ e: 'carte' })
  const [busy, setBusy] = useState(false)
  const [erreur, setErreur] = useState('')
  const setVue = (v: VueDeLInvasion) => {
    // Hors de ses jours, l'Invasion n'existe pas : la page le dit, et ramène à l'accueil (`HorsDeSesJours`).
    if (!v.saison) return setAbsente(true)
    setVueBrute(v)
    setRefus('')
  }
  // Ce qui est ouvert sur la carte ; la chronique et les héros s'ouvrent aussi de leur adresse (`#chronique`, `#heros`).
  const [panneau, setPanneauBrut] = useState<Panneau>(() => {
    const v = voletDe(window.location.hash)
    return v ? { e: 'feuille', quoi: v } : null
  })
  const pilote = useRef<PiloteDuMonde>(null)
  // Chaque écran commence en haut, comme une page qu'on ouvre.
  const setEcran = (e: Ecran) => {
    setEcranBrut(e)
    window.scrollTo(0, 0)
  }
  // Le tutoriel : de lui-même à la première visite d'une saison ouverte, puis de « Revoir le tuto ». Vu ou passé, le
  // serveur le retient pour tous ses appareils ; un envoi perdu le redit à la visite suivante, rien d'autre.
  const [tuto, setTuto] = useState(false)
  const tutoOuvert = useRef(false)
  useEffect(() => {
    if (!vue || tutoOuvert.current || !vue.ouverte || vue.tutorielVu) return
    tutoOuvert.current = true
    setTuto(true)
  }, [vue])
  const finirLeTuto = () => {
    setTuto(false)
    if (vue && !vue.tutorielVu) {
      setVueBrute({ ...vue, tutorielVu: true })
      void api.campagne.invasion.tutoriel().catch(() => {})
    }
  }
  // Le dénouement de la bataille d'hier, à la première visite du jour, après le tutoriel : retenu sur ce téléphone, un
  // dénouement par jour. Pas pendant un assaut, ni par-dessus une fiche — seulement la carte au repos.
  const [hierVu, setHierVu] = useState(denouementVu)
  const cleDuDenouement = vue?.hier && vue.saison ? `${vue.saison.id}|${vue.hier.jour}` : null
  const hierAMontrer = !!vue && !!cleDuDenouement && cleDuDenouement !== hierVu && (vue.tutorielVu || !vue.ouverte) && ecran.e === 'carte' && !panneau
  const finirLeDenouement = () => {
    if (!cleDuDenouement) return
    setHierVu(cleDuDenouement)
    retenirLeDenouement(cleDuDenouement)
  }
  // Le vote de demain qui reste à poser se signale — la pastille d'or de son bouton, le geste à la fin d'un assaut —
  // tant que sa feuille n'a pas été ouverte : retenue sur ce téléphone, comme le dénouement. Rien ne bloque.
  const [voteVu, setVoteVu] = useState(voteDejaVu)
  const voteSignale = !!vue?.saison && vue.ouverte && voteASignaler(vue.demain, vue.saison.id, voteVu)
  // Préchargée avec la page (`donneesDeDepart`) : c'est ici, à l'ouverture, qu'elle se reprend. Elle rend la vue lue, ou
  // rien si la lecture tombe.
  const lueLe = useRef(-Infinity)
  const relire = (): Promise<VueDeLInvasion | null> => {
    lueLe.current = performance.now()
    return api.campagne.invasion.etat().then(
      v => {
        setVue(v)
        return v
      },
      e => {
        setRefus(motifDe(e))
        return null
      },
    )
  }
  const renfortVu = useRef(false)
  renfortVu.current = !!vue?.assautsDuJour.renfort
  useEffect(() => {
    // La carte, et les missions avec elle : le renfort tient au tampon de ses trois missions, qui ne s'écrit qu'à une
    // lecture des missions — relues ici, elles le posent, et la carte se relit s'il vient d'être gagné ; sinon « j'ai
    // fini mes missions, où est mon renfort ? ».
    const reprendre = () => {
      void relire()
      void relireLesMissions()
        .then(m => {
          if (m.trois && !renfortVu.current) void relire()
        })
        .catch(() => {})
    }
    reprendre()
    // Le retour du téléphone, d'une fiche ou d'une feuille : la carte. Un assaut, lui, reste à l'écran — « ← Partir »
    // le laisse.
    const suivre = () => {
      setEcranBrut(e => (e.e === 'fin' ? { e: 'carte' } : e))
      const v = voletDe(window.location.hash)
      setPanneauBrut(v ? { e: 'feuille', quoi: v } : null)
    }
    // Le retour sur la page la relit (le 17 décembre 2026) : le téléphone rallumé le lendemain, l'onglet repris, la page
    // rendue par le retour du navigateur depuis son cache — « Renfort aux missions » mène à l'accueil, et le retour la
    // rendait telle quelle, sans le renfort que ses missions venaient de gagner. Elle ne se relisait qu'à l'ouverture et
    // après un geste : restée ouverte d'un jour à l'autre, elle montrait au matin la bataille d'hier à mener, ses
    // assauts faits, la surprise d'hier, et chaque geste se faisait refuser. Pas plus d'une fois en quinze secondes :
    // passer d'une application à l'autre ne la relit pas à chaque fois.
    const auRetour = () => {
      if (document.visibilityState === 'visible' && performance.now() - lueLe.current > RELUE_AU_PLUS_TOUTES_LES_MS) reprendre()
    }
    const rendue = (e: PageTransitionEvent) => {
      if (e.persisted) reprendre()
    }
    window.addEventListener('popstate', suivre)
    document.addEventListener('visibilitychange', auRetour)
    window.addEventListener('pageshow', rendue)
    return () => {
      window.removeEventListener('popstate', suivre)
      document.removeEventListener('visibilitychange', auRetour)
      window.removeEventListener('pageshow', rendue)
    }
  }, [])
  // Et à minuit, la carte se relit d'elle-même, la page sous les yeux : la bataille d'hier dénouée, celle du jour, les
  // assauts revenus. L'échéance se compte de l'heure du serveur que la vue porte (`vue.maintenant`, invariant 6),
  // jamais de celle du téléphone ; chaque téléphone la passe d'un peu, au hasard, pour ne pas tous relire au même instant.
  const maintenantLu = vue?.maintenant
  useEffect(() => {
    if (maintenantLu === undefined) return
    const dans = minuitApres(maintenantLu) - maintenantLu
    if (!(dans > 0)) return
    const minuteur = window.setTimeout(
      () => {
        if (document.visibilityState === 'visible') void relire()
      },
      dans + APRES_MINUIT_MS + Math.floor(Math.random() * APRES_MINUIT_MS),
    )
    return () => window.clearTimeout(minuteur)
  }, [maintenantLu])

  /** Une entrée de plus : le retour du téléphone ramène à la carte, pas à l'accueil — une seule, quoi qu'on ouvre ensuite. */
  const empiler = (hash = '') => {
    const etat = history.state as Record<string, unknown> | null
    if (etat?.[OUVERT_ICI] === true) history.replaceState(etat, '', `${PAGE_DE_L_INVASION}${hash}`)
    else history.pushState({ ...(etat ?? {}), [OUVERT_ICI]: true }, '', `${PAGE_DE_L_INVASION}${hash}`)
  }
  const depiler = () => {
    if ((history.state as Record<string, unknown> | null)?.[OUVERT_ICI] === true) history.back()
    else if (window.location.hash) history.replaceState(history.state, '', PAGE_DE_L_INVASION)
  }
  /** La fiche d'un territoire, sur la carte : elle y vole, le territoire au-dessus de la fiche (`CarteEnGrand`). */
  const ouvrirLeTerritoire = (cle: string) => {
    empiler()
    setErreur('')
    setPanneauBrut({ e: 'territoire', cle })
  }
  const ouvrirLeVolet = (quoi: Volet) => {
    empiler(ADRESSES_DES_VOLETS[quoi] ?? '')
    setPanneauBrut({ e: 'feuille', quoi })
    // La feuille du vote ouverte, son signal se tait jusqu'au vote du lendemain — voté ou non ; ouverte sans voix, elle
    // n'éteint rien (`voteVuApresLaFeuille`).
    if (quoi === 'demain' && vue?.saison && vue.ouverte) {
      const cle = voteVuApresLaFeuille(vue.demain, vue.saison.id, voteVu)
      if (cle && cle !== voteVu) {
        setVoteVu(cle)
        retenirLeVote(cle)
      }
    }
  }
  /**
   * De la fin d'un assaut à la feuille du vote : la carte dessous, la feuille dessus. L'entrée d'historique de l'assaut
   * devient celle de la feuille (`empiler` n'en pousse jamais deux) : le retour du téléphone la referme sur la carte.
   */
  const versLeVote = () => {
    setErreur('')
    ouvrirLeVolet('demain')
    setEcran({ e: 'carte' })
  }
  const fermer = () => {
    depiler()
    setErreur('')
    setPanneauBrut(null)
  }
  /** « ← La carte » : d'un cran si c'est d'ici qu'on l'a quittée, sans entrée en double sinon. */
  const versLaCarte = () => {
    depiler()
    setErreur('')
    setPanneauBrut(null)
    setEcran({ e: 'carte' })
  }

  const lancer = async (cle: string, front: string, achat = false) => {
    if (busy || !vue) return
    setBusy(true)
    setErreur('')
    try {
      // Le thème de la bataille, sur son lieu, ne se joue qu'en charge (le 14 décembre 2026) — sauf un assaut ordinaire
      // laissé hier sur ce front, qui se reprend en assaut.
      const reprise = vue.enCours && !vue.enCours.charge && vue.enCours.territoire === cle && vue.enCours.front === front
      const charge = !reprise && batailleSur(vue, cle)?.sujet === front
      const assaut = charge ? await api.campagne.invasion.charger(cle) : await api.campagne.invasion.commencer(cle, front, achat)
      const t = vue.territoires.find(x => x.cle === cle) ?? null
      // Un assaut neuf compte parmi ceux du jour ; repris, non — une charge jamais, hors du quota. Acheté, il élargit le
      // jour d'autant ; le solde se relira.
      const neuf = vue.enCours?.id !== assaut.id && !assaut.charge
      const j = vue.assautsDuJour
      const paye = neuf && achat
      setVue({
        ...vue,
        enCours: assaut,
        assautsDuJour: { ...j, faits: j.faits + (neuf ? 1 : 0), parJour: j.parJour + (paye ? 1 : 0), achetes: j.achetes + (paye ? 1 : 0), solde: undefined },
        ...(assaut.charge && { charge: { etat: 'en-cours' as const, justes: assaut.justes } }),
      })
      if (!assaut.question) {
        void relire()
        return setEcran({ e: 'carte' })
      }
      setEcran({
        e: 'assaut',
        assaut,
        question: assaut.question,
        reponse: null,
        choix: null,
        territoire: t,
        avant: t,
        frontsAvant: frontsDe(vue).map(x => x.cle),
        bataille: batailleSur(vue, cle),
        gain: null,
        repris: 0,
        xp: 0,
        justesIci: 0,
      })
    } catch (e) {
      setErreur(motifDe(e))
    } finally {
      setBusy(false)
    }
  }

  const repondre = async (choix: number) => {
    if (ecran.e !== 'assaut' || ecran.reponse || busy) return
    // Sa niche retient son souffle jusqu'au verdict du serveur.
    nicheRetientSonSouffle()
    setBusy(true)
    setErreur('')
    try {
      const r = await api.campagne.invasion.repondre(ecran.assaut.id, ecran.question.index, choix)
      // Seule la charge attend minuit : un assaut ordinaire sur le lieu de la bataille tombe tout de suite (le 14 décembre 2026).
      const gain = r.juste ? { ...valeurDUneJuste(ecran.question.niveau, ecran.territoire, ecran.assaut.front, !!ecran.assaut.charge), escouade: suiteDeLEscouade(ecran.territoire, r.territoire ?? null, !!ecran.assaut.charge) } : null
      setEcranBrut({
        ...ecran,
        reponse: r,
        choix,
        assaut: r.assaut,
        territoire: r.territoire ?? ecran.territoire,
        gain,
        repris: ecran.repris + (gain && !gain.enAttente ? gain.valeur : 0),
        xp: ecran.xp + r.xp,
        justesIci: ecran.justesIci + (r.juste ? 1 : 0),
      })
    } catch (e) {
      // Refusée ou perdue en route (le 17 décembre 2026) : le serveur a pu l'écrire sans que son accusé revienne — la
      // 4G, le réveil de l'hébergeur —, et chaque nouveau toucher recevait « Cette question est passée », sans autre
      // sortie que « ← Partir » ; une charge que minuit avait finie, « Cet assaut est fini ». La carte relue dit où en
      // est l'assaut (`recalageDeLAssaut`) : la question d'après, la même — l'erreur se dit, on la redonne —, ou plus
      // rien à jouer. La révélation de la réponse partie, elle, est perdue.
      const motif = motifDe(e)
      const { id, charge } = ecran.assaut
      const v = await relire()
      const recalage = v ? recalageDeLAssaut(id, ecran.question.index, v.enCours) : ({ e: 'meme' } as const)
      if (recalage.e === 'suivante') {
        setEcranBrut(x => (x.e === 'assaut' && x.assaut.id === id ? { ...x, assaut: recalage.assaut, question: recalage.assaut.question!, reponse: null, choix: null, gain: null } : x))
        showToast({ kind: 'info', message: 'Ta réponse était bien partie : voici la question suivante' })
      } else if (recalage.e === 'fini') {
        setEcranBrut(x => (x.e === 'assaut' && x.assaut.id === id ? { e: 'carte' } : x))
        window.scrollTo(0, 0)
        // La saison finie en route, le serveur l'a arrêté là (`repondreALAssaut`, `finDeLaSaison`) : la carte le dit.
        showToast({ kind: 'info', message: v && !v.ouverte ? DIT_DE_LA_FIN.saison : charge ? DIT_DE_LA_FIN.charge : DIT_DE_LA_FIN.assaut })
      } else setErreur(motif)
    } finally {
      setBusy(false)
    }
  }

  const suivante = () => {
    if (ecran.e !== 'assaut' || !ecran.reponse) return
    const r = ecran.reponse
    if (r.assaut.finie || !r.assaut.question) {
      // Fini, il n'est plus en route sur la carte qu'on tient, sans attendre qu'elle se relise (`vueApresLaFin`).
      if (vue && r.assaut.finie) setVueBrute(vueApresLaFin(vue, r.assaut))
      setEcran({ e: 'fin', reponse: r, territoire: ecran.territoire, avant: ecran.avant, frontsAvant: ecran.frontsAvant, bataille: ecran.bataille, xp: ecran.xp, justesIci: ecran.justesIci, correction: null })
      // La carte d'après : ce qu'il a libéré, ce qui s'ouvre, ses assauts du jour.
      void relire()
      return
    }
    setEcran({ ...ecran, question: r.assaut.question, reponse: null, choix: null, gain: null })
  }

  // « Signaler une erreur » : la même feuille que la série et les parcours — un assaut est une série d'un autre mode.
  const [aSignaler, setASignaler] = useState<{ serie: string; index: number; question: QuestionSignalee } | null>(null)
  const signaler = async (serie: string, index: number, texte: string) => {
    try {
      await api.campagne.signaler(serie, index, texte)
    } catch (e) {
      // Le motif se dit dans la feuille, qui reste ouverte avec ce qu'il a corrigé.
      throw new Error(motifDe(e))
    }
    setASignaler(null)
    showToast({ kind: 'info', message: 'Merci : c’est envoyé' })
  }

  if (ecran.e === 'assaut') {
    const { question: q, reponse: r } = ecran
    return (
      <>
        <EcranDeLAssaut
          ecran={ecran}
          vue={vue}
          busy={busy}
          erreur={erreur}
          onRepondre={i => void repondre(i)}
          onSuivante={suivante}
          onPartir={() => {
            const { id, charge } = ecran.assaut
            setEcran({ e: 'carte' })
            // Ce qu'en dit le toast se lit sur la carte relue : une charge que minuit a finie ne l'attend plus — il disait
            // « Ta charge t'attend jusqu'à minuit » à 0 h 05. Sans réponse du serveur, il attend, comme avant.
            void relire().then(v => {
              // La saison finie, plus rien ne se reprend.
              if (v && !v.ouverte) return showToast({ kind: 'info', message: DIT_DE_LA_FIN.saison })
              if (v && v.enCours?.id !== id) return showToast({ kind: 'info', message: charge ? DIT_DE_LA_FIN.charge : DIT_DE_LA_FIN.assaut })
              showToast({ kind: 'info', message: charge ? 'Ta charge t’attend jusqu’à minuit : reprends-la depuis la carte' : 'Ton assaut t’attend : reprends-le depuis la carte' })
            })
          }}
          onSignaler={() => {
            if (!r) return
            setASignaler({
              serie: ecran.assaut.id,
              index: q.index,
              // Telle qu'il l'a lue : ses réponses dans l'ordre de l'assaut, la bonne que sa réponse a dite.
              question: { texte: q.texte, reponses: q.reponses, bonne: r.bonne, anecdote: r.anecdote, categorie: q.categorie, marche: QUESTION_A_LA_MARCHE[q.niveau] },
            })
          }}
        />
        {aSignaler && (
          <SignalerLaQuestion question={aSignaler.question} onEnvoyer={texte => signaler(aSignaler.serie, aSignaler.index, texte)} onFermer={() => setASignaler(null)} />
        )}
      </>
    )
  }

  if (ecran.e === 'fin') {
    const voirCorrection = async () => {
      try {
        setEcranBrut({ ...ecran, correction: await api.campagne.correction(ecran.reponse.assaut.id) })
      } catch (e) {
        setErreur(motifDe(e))
      }
    }
    return (
      <FinDeLAssaut
        fin={ecran}
        vue={vue}
        busy={busy}
        erreur={erreur}
        onCorrection={() => void voirCorrection()}
        onRelancer={() => void lancer(ecran.reponse.assaut.territoire, ecran.reponse.assaut.front)}
        onCarte={versLaCarte}
        onVoter={voteSignale ? versLeVote : null}
      />
    )
  }

  if (absente) return <HorsDeSesJours />

  // En l'attendant, la page a déjà sa forme : la nuit de la carte, sa tête.
  if (!vue) {
    return (
      <div className="inv-plein-ecran" aria-busy={!refus || undefined}>
        <div className="inv-monde inv-monde-vide" aria-hidden="true" />
        <TeteDeLaCarte etiquette="L’Invasion" />
        {refus && (
          <div className="inv-hud-bas">
            <p className="error inv-bord" role="alert">
              {refus}
            </p>
          </div>
        )}
      </div>
    )
  }

  return (
    <>
      <CarteEnGrand
        vue={vue}
        panneau={panneau}
        pilote={pilote}
        busy={busy}
        erreur={erreur}
        voteSignale={voteSignale}
        onTerritoire={ouvrirLeTerritoire}
        onVolet={ouvrirLeVolet}
        onFermer={fermer}
        onLancer={(cle, front, achat) => void lancer(cle, front, achat)}
        onRelire={() => void relire()}
        onTuto={() => setTuto(true)}
      />
      {tuto && <TutorielDeLInvasion onFini={finirLeTuto} />}
      {!tuto && hierAMontrer && vue.hier && <DenouementDeLaBataille d={vue.hier} onFini={finirLeDenouement} />}
    </>
  )
}

const CLE_DU_VOTE_VU = 'invasion:vote-vu'

/** Le vote dont ce téléphone a déjà ouvert la feuille (`cleDuVote`) ; sans stockage, aucun — le signal revient à la page suivante. */
function voteDejaVu(): string | null {
  try {
    return localStorage.getItem(CLE_DU_VOTE_VU)
  } catch {
    return null
  }
}

function retenirLeVote(cle: string): void {
  try {
    localStorage.setItem(CLE_DU_VOTE_VU, cle)
  } catch {
    // Cookies bloqués : la page le retient seule, le temps de sa visite.
  }
}

const CLE_DU_DENOUEMENT_VU = 'invasion:denouement-vu'

/** Le dénouement que ce téléphone a déjà raconté (`saison|jour`) ; sans stockage, aucun — il se redira à la page suivante. */
function denouementVu(): string | null {
  try {
    return localStorage.getItem(CLE_DU_DENOUEMENT_VU)
  } catch {
    return null
  }
}

function retenirLeDenouement(cle: string): void {
  try {
    localStorage.setItem(CLE_DU_DENOUEMENT_VU, cle)
  } catch {
    // Cookies bloqués : la page le retient seule, le temps de sa visite.
  }
}

/**
 * La carte du dénouement, à la première visite du lendemain : la bataille d'hier gagnée (« La bataille de Grèce :
 * gagnée ! ») ou tenue (« Les Amnésiens ont tenu la Grèce » — jamais le nom de qui l'a proposée), le coup tombé à
 * minuit sur son ennemi, ceux qui y étaient et le Général du jour. Plein écran, sur le voile du tutoriel — qui retire
 * le décor du thème (règle `css.md`) — et comme lui, sous « moins de mouvement », sa dernière image.
 */
function DenouementDeLaBataille({ d, onFini }: { d: DenouementVu; onFini: () => void }) {
  const boite = useRef<HTMLDivElement>(null)
  useModale(boite, onFini)
  const gagnee = d.issue === 'gagnee'
  const titre = gagnee ? `${laBatailleDe(d.territoire)} : gagnée !` : `Les Amnésiens ont tenu ${dansUnePhrase(nomDe(d.territoire))}`
  return (
    <div className="inv-tuto-voile">
      <div ref={boite} className={'inv-tuto inv-denouement' + (gagnee ? ' gagnee' : '')} role="dialog" aria-modal="true" aria-label={titre} tabIndex={-1}>
        <div className="inv-tuto-carte">
          <span className="inv-tuto-numero">La bataille d’hier</span>
          <div className="inv-denouement-scene" aria-hidden="true">
            <FigureDeLInvasion qui={occupantDe(d.territoire)} className="inv-denouement-ennemi" />
            {gagnee ? (
              <b className="inv-denouement-coup">
                <Icon name="swords" />
                {bonusDit(d.bonus)}
              </b>
            ) : (
              <b className="inv-denouement-bouclier">
                <Icon name="shield" />
              </b>
            )}
            {d.tombe >= 0.5 && <span className="inv-denouement-tombe">{`−${emprise(Math.round(d.tombe))}`}</span>}
          </div>
          <h2>{titre}</h2>
          <span className="inv-denouement-sujet">
            <Icon name={iconeDuFront(d.sujet)} />
            {nomDuSujet(d.sujet)}
          </span>
          <p>
            {/* Le « : » insécable : en bout de ligne, il passait seul en tête de la suivante. */}
            {`${d.justes} bonnes réponses sur ${d.objectif} : ${gagnee ? `tout est tombé ${tombeAuBonus(d.bonus)}` : 'tout est tombé tel quel, rien ne s’est perdu'}`}
            {d.tombe >= 0.5 && <span className="sr-only">{`, ${emprise(Math.round(d.tombe))} d’emprise reprise d’un coup`}</span>}
            .
          </p>
          {/* Son lieu tombé dans la journée : le coup est allé à l'ennemi le plus fort du front — une ligne, seulement alors. */}
          {d.tombeSur !== undefined && (
            <p className="small">{d.tombeSur ? `Le coup est tombé sur ${dansUnePhrase(nomDe(d.tombeSur))}.` : 'Plus aucun front : le coup s’est perdu.'}</p>
          )}
          {d.presents.length > 0 && (
            <ul className="inv-denouement-presents" aria-label="Ceux qui ont mené leur charge">
              {d.presents.map(r => (
                <li key={r.id}>
                  <AvatarEnLigne de={r} />
                  {r.prenom}
                </li>
              ))}
              {d.autres > 0 && <li className="inv-denouement-autres">{`et ${d.autres} autre${d.autres > 1 ? 's' : ''}`}</li>}
            </ul>
          )}
          {d.general ? (
            <p className="inv-denouement-general">
              <AvatarEnLigne de={d.general} /> Général du jour : <b>{d.general.prenom}</b>
            </p>
          ) : (
            d.tiree && (
              <p className="inv-denouement-general">
                <Icon name="dice" /> Tirée au sort : personne n’avait voté
              </p>
            )
          )}
        </div>
        <div className="inv-tuto-pied">
          <button type="button" className="btn btn-primary btn-big inv-tuto-suivant" onClick={onFini}>
            Voir la carte
          </button>
        </div>
      </div>
    </div>
  )
}

/**
 * La tête posée sur la carte : le retour à l'accueil, le nom et le jour de la
 * saison, le tutoriel à rejouer (« quitte à pouvoir le rejouer après via un
 * bouton »). Le coin haut droit reste à la niche du compagnon (règle
 * `css.md`) : rien n'y va.
 */
function TeteDeLaCarte({ etiquette, onTuto }: { etiquette: string; onTuto?: () => void }) {
  return (
    <header className="inv-hud-haut">
      <a className="inv-hud-rond" href="/" aria-label="Revenir à l’accueil">
        <Icon name="arrow-left" />
      </a>
      <div className="inv-hud-titre">
        <h1>L’Invasion</h1>
        <span>{etiquette}</span>
      </div>
      {onTuto && (
        <button type="button" className="inv-hud-rond" aria-label="Revoir le tuto" onClick={onTuto}>
          <Icon name="play" />
        </button>
      )}
      {/* L'arrivée des Amnésiens, à côté du tutoriel : elle se revoit d'ici (`RevoirLArrivee`), à la demande. */}
      {onTuto && <RevoirLArrivee />}
    </header>
  )
}

/**
 * La carte plein écran et ce qui se pose dessus : sa tête, en bas le tableau
 * de bord — ses assauts du jour, le butin, le geste du moment, les feuilles —
 * ou la fiche du territoire touché, qui monte du bas sans cacher la carte ; la
 * carte cadre ce qu'elles lui laissent (`haut`, `bas`). Ce qui a été libéré
 * depuis sa dernière visite sur ce téléphone se lit une fois, à l'ouverture,
 * et la carte rejoue son avancée.
 */
function CarteEnGrand({
  vue,
  panneau,
  pilote,
  busy,
  erreur,
  voteSignale,
  onTerritoire,
  onVolet,
  onFermer,
  onLancer,
  onRelire,
  onTuto,
}: {
  vue: VueDeLInvasion
  panneau: Panneau
  pilote: RefObject<PiloteDuMonde | null>
  busy: boolean
  erreur: string
  voteSignale: boolean
  onTerritoire: (cle: string) => void
  onVolet: (quoi: Volet) => void
  onFermer: () => void
  onLancer: (cle: string, front: string, achat?: boolean) => void
  onRelire: () => void
  onTuto: () => void
}) {
  const fronts = frontsDe(vue)
  const liberes = vue.territoires.filter(t => t.libere).map(t => t.cle)
  // Lu une fois, à l'ouverture de la carte — la première visite d'une saison n'a rien de neuf, le tutoriel la raconte.
  const [neufs] = useState<ReadonlySet<string>>(() => {
    const vus = vue.saison ? liberesVus(vue.saison.id) : null
    return new Set(vus ? liberes.filter(c => !vus.has(c)) : [])
  })
  const saisonVue = vue.saison?.id
  const lesLiberes = liberes.join(',')
  useEffect(() => {
    if (saisonVue) retenirLesLiberes(saisonVue, lesLiberes ? lesLiberes.split(',') : [])
  }, [saisonVue, lesLiberes])
  // Ce que la tête et le bas couvrent : la carte cadre ce qu'il reste.
  const tete = useRef<HTMLDivElement>(null)
  const pied = useRef<HTMLDivElement>(null)
  const [marges, setMarges] = useState({ haut: 72, bas: 200 })
  useLayoutEffect(() => {
    const mesurer = () => setMarges({ haut: tete.current?.getBoundingClientRect().height ?? 72, bas: pied.current?.getBoundingClientRect().height ?? 200 })
    mesurer()
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(mesurer) : null
    if (tete.current) ro?.observe(tete.current)
    if (pied.current) ro?.observe(pied.current)
    return () => ro?.disconnect()
  }, [])
  // « Choisir un territoire » passe d'un front au suivant : l'assaut en route d'abord, puis ceux qu'un bonus porte.
  const ordre = [...fronts].sort((a, b) => rangDuFront(vue, a) - rangDuFront(vue, b))
  const suivant = useRef(0)
  const versUnFront = () => {
    if (!ordre.length) return
    const t = ordre[suivant.current % ordre.length]
    suivant.current += 1
    onTerritoire(t.cle)
  }
  const choisi = panneau?.e === 'territoire' ? panneau.cle : null
  // La carte vole au territoire une fois la fiche posée : avant, elle ne savait pas ce que la fiche couvrirait, et les
  // Pays-Bas finissaient dessous.
  useEffect(() => {
    if (choisi) pilote.current?.voler(choisi)
  }, [choisi, marges.bas, pilote])
  const toucherAilleurs = (cle: string | null) => {
    if (cle) showToast({ kind: 'info', message: `${nomDe(cle)} est encore dans le brouillard : libère d’abord un de ses voisins` })
    if (choisi) onFermer()
  }
  return (
    <>
    <div className="inv-plein-ecran" style={{ '--inv-bas': `${marges.bas}px` } as CSSProperties}>
      <MondeDeLInvasion
        ref={pilote}
        vue={vue}
        choisi={choisi}
        neufs={neufs}
        haut={marges.haut}
        bas={marges.bas}
        onTerritoire={onTerritoire}
        onAilleurs={toucherAilleurs}
      />
      <div ref={tete} className="inv-hud-tete">
        <TeteDeLaCarte etiquette={etiquetteDeLaSaison(vue)} onTuto={onTuto} />
        {neufs.size > 0 && (
          <p className="inv-depuis" role="status">
            <Icon name="sparkles" />
            {/* « Repris : » devant, jamais un participe accordé derrière : « l'Italie et le Japon reprises » ne se dit pas. */}
            {`Repris depuis ta visite : ${enUneListe([...neufs].map(c => dansUnePhrase(nomDe(c))))}`}
          </p>
        )}
      </div>
      <div ref={pied} className="inv-hud-bas">
        {choisi ? (
          <FicheDuTerritoire key={choisi} vue={vue} cle={choisi} busy={busy} erreur={erreur} onFermer={onFermer} onLancer={onLancer} />
        ) : (
          <TableauDeBord vue={vue} fronts={fronts.length} erreur={erreur} voteSignale={voteSignale} onFront={versUnFront} onReprendre={() => vue.enCours && onLancer(vue.enCours.territoire, vue.enCours.front)} onVolet={onVolet} onTerritoire={onTerritoire} />
        )}
      </div>
      </div>
      {/* Hors de la carte, qui écrit en clair sur sa nuit : une feuille prend les couleurs du thème, comme partout. La bataille
          de demain a la sienne, qui cède la place à la feuille du choix quand on propose un thème : jamais deux voiles. */}
      {panneau?.e === 'feuille' && panneau.quoi === 'demain' && <FeuilleDeLaBataille onFermer={onFermer} onVote={onRelire} />}
      {panneau?.e === 'feuille' && panneau.quoi !== 'demain' && (
        <Feuille titre={TITRES_DES_VOLETS[panneau.quoi]} onFermer={onFermer} className="inv-feuille">
          {panneau.quoi === 'chronique' ? (
            <ChroniqueDeLInvasion />
          ) : panneau.quoi === 'heros' ? (
            <HerosDeLInvasion />
          ) : panneau.quoi === 'fronts' ? (
            <LesFronts vue={vue} onOuvrir={onTerritoire} />
          ) : (
            <LaSaison vue={vue} />
          )}
        </Feuille>
      )}
    </>
  )
}

/** L'ordre où « Choisir un territoire » passe les fronts : l'assaut en route, la bataille du jour, une brèche, une escouade, puis le plus entamé. */
function rangDuFront(vue: VueDeLInvasion, t: TerritoireVu): number {
  if (vue.enCours?.territoire === t.cle) return -4
  if (batailleSur(vue, t.cle)) return -3
  if (t.breches.length) return -2 + pourcent(t) / 1000
  if (t.escouade) return -1 + pourcent(t) / 1000
  return pourcent(t) / 100
}

/**
 * Le tableau de bord du bas de la carte, sans fiche ouverte : ses assauts du
 * jour et le butin du serveur en une ligne ; la bataille du jour — ou, sans
 * elle, le vote de demain — sur la ligne qu'avait l'appel du Général ; le
 * geste du moment — reprendre l'assaut laissé, choisir un front, ou, la
 * saison close, sa plaque — ; et les feuilles, le vote de demain parmi elles
 * le jour d'une bataille, à la place qu'avait « Appel ».
 */
function TableauDeBord({
  vue,
  fronts,
  erreur,
  voteSignale,
  onFront,
  onReprendre,
  onVolet,
  onTerritoire,
}: {
  vue: VueDeLInvasion
  fronts: number
  erreur: string
  voteSignale: boolean
  onFront: () => void
  onReprendre: () => void
  onVolet: (quoi: Volet) => void
  onTerritoire: (cle: string) => void
}) {
  const enCours = vue.enCours?.question ? vue.enCours : null
  const { faits, parJour, renfort } = vue.assautsDuJour
  const reste = Math.max(0, parJour - faits)
  const bataille = vue.ouverte ? vue.bataille : null
  const demain = vue.ouverte ? vue.demain : null
  // Sa charge du jour qui reste à mener (le 14 décembre 2026) : la pastille d'or du vote sur la ligne de la bataille, et,
  // ses assauts faits, le gros bouton la propose.
  const chargeAMener = !!bataille && vue.charge?.etat === 'a-mener'
  return (
    <section className="inv-bord" aria-label="Le tableau de bord">
      <div className="inv-bord-ligne">
        {vue.ouverte ? (
          <span className="inv-bord-assauts">
            <PionsDuJour vue={vue} />
            {/* Ses trois faits sans renfort : il se gagne aux missions, où la ligne mène — seuls ceux qui vont au bout de
                leurs trois la lisent ; le renfort pris, minuit. Jamais un pion gris pour ce qu'il n'a pas. */}
            {reste > 0 ? (
              `${reste} assaut${reste > 1 ? 's' : ''} aujourd’hui`
            ) : renfort ? (
              // Court : avec le losange du renfort et les achetés, « Assauts faits · à minuit » passait sur deux lignes.
              <span className="inv-bord-minuit">Faits · à minuit</span>
            ) : (
              <a className="inv-bord-renfort" href="/#missions">
                Renfort aux missions
              </a>
            )}
          </span>
        ) : (
          <span className="inv-bord-assauts">Saison finie</span>
        )}
        <button type="button" className="inv-bord-butin" onClick={() => onVolet('saison')}>
          <b>{vue.liberes}</b>
          {`/${TERRES} libérés`}
          <Icon name="chevron-right" />
        </button>
      </div>
      {bataille ? (
        <LigneDeLaBataille b={bataille} chargeAMener={chargeAMener} onOuvrir={() => onTerritoire(bataille.territoire)} />
      ) : demain ? (
        <button type="button" className="inv-bord-bataille inv-bord-vote" onClick={() => onVolet('demain')}>
          <Icon name="swords" />
          <span className="inv-bord-bataille-texte">{phraseDuVote(demain.propositions)}</span>
          {voteSignale && <PastilleDuVote />}
          <Icon name="chevron-right" />
        </button>
      ) : null}
      {erreur && (
        <p className="error" role="alert">
          {erreur}
        </p>
      )}
      {vue.ouverte && enCours ? (
        <SousLePouce>
          <button type="button" className="btn btn-primary btn-big btn-block" onClick={onReprendre}>
            <Icon name="play" />
            {enCours.charge ? 'Reprendre la charge' : 'Reprendre l’assaut'}
          </button>
        </SousLePouce>
      ) : vue.ouverte && reste > 0 && fronts > 0 ? (
        <SousLePouce>
          <button type="button" className="btn btn-primary btn-big btn-block" onClick={onFront}>
            <Icon name="swords" />
            Choisir un territoire
          </button>
        </SousLePouce>
      ) : chargeAMener && bataille ? (
        // Ses assauts faits, la charge reste : le gros bouton vole à son lieu, sa fiche ouverte — gratuite, jamais l'achat.
        <SousLePouce>
          <button type="button" className="btn btn-primary btn-big btn-block" onClick={() => onTerritoire(bataille.territoire)}>
            <Icon name="swords" />
            Mener la charge
          </button>
        </SousLePouce>
      ) : !vue.ouverte ? (
        <button type="button" className="btn btn-primary btn-big btn-block" onClick={() => onVolet('saison')}>
          <Icon name="award" />
          La plaque de la saison
        </button>
      ) : null}
      <nav className="inv-bord-volets" aria-label="Ce qui se lit">
        <button type="button" onClick={() => onVolet('fronts')}>
          <Icon name="list" />
          {`Fronts · ${fronts}`}
        </button>
        <button type="button" onClick={() => onVolet('chronique')}>
          <Icon name="book" />
          Chronique
        </button>
        <button type="button" onClick={() => onVolet('heros')}>
          <Icon name="medal" />
          Héros
        </button>
        {/* Le jour d'une bataille, sa ligne la dit : le vote de demain passe ici, où était « Appel ». */}
        {/* Tant qu'il lui reste à voter, le bouton dit le geste (« Voter ») ; sa pastille d'or, elle, se tait dès la
            feuille ouverte une fois (`voteASignaler`) — rien d'obligatoire, personne n'est relancé toute la journée. */}
        {bataille && demain && (
          <button type="button" className="inv-bord-vote" onClick={() => onVolet('demain')}>
            <Icon name="swords" />
            {`${resteAVoter(demain) ? 'Voter' : 'Demain'}${demain.propositions > 0 ? ` · ${demain.propositions}` : ''}`}
            {voteSignale && <PastilleDuVote />}
          </button>
        )}
      </nav>
    </section>
  )
}

/**
 * La pastille d'or du vote qui reste à poser : le point de l'épingle de l'accueil — « il te reste quelque chose à
 * faire » —, sur le coin de l'icône du bouton. Le lecteur d'écran l'entend à la suite du libellé.
 */
function PastilleDuVote() {
  return (
    <>
      <i className="inv-pastille-du-vote" aria-hidden="true" />
      <span className="sr-only"> : ton vote n’est pas posé</span>
    </>
  )
}

/**
 * Sa sœur, pour la charge du jour qui reste à mener (le 14 décembre 2026) : le même point d'or, sur la ligne de la
 * bataille, jusqu'à ce qu'elle parte. Sa classe à elle : le signal du vote se tait la feuille ouverte, pas celui-ci.
 */
function PastilleDeLaCharge() {
  return (
    <>
      <i className="inv-pastille-de-la-charge" aria-hidden="true" />
      <span className="sr-only"> : ta charge du jour reste à mener</span>
    </>
  )
}

/** « Propose le thème de demain », ou combien en sont proposés : l'entrée du vote, sur le tableau de bord. */
const phraseDuVote = (propositions: number) =>
  propositions === 0 ? 'Propose le thème de demain' : `Demain : ${propositions} thème${propositions > 1 ? 's' : ''} proposé${propositions > 1 ? 's' : ''}`

const nomDuSujet = (cle: string) => sujetParCle(cle)?.nom ?? cle

const PLUS_DE_VOTE = 'Plus de vote ce soir : reviens demain sur la carte.'

/**
 * La bataille du jour, sur la ligne du tableau de bord qu'avait l'appel du
 * Général : son Général et l'avatar qu'il porte — l'ouverture, choisie au QG,
 * n'en a pas : deux épées —, son lieu, son thème, sa jauge. Touchée, la carte
 * vole au territoire et ouvre sa fiche.
 */
function LigneDeLaBataille({ b, chargeAMener, onOuvrir }: { b: BatailleVue; chargeAMener: boolean; onOuvrir: () => void }) {
  // D'or seulement gagnée d'avance — la jauge pleine et trois résistants : à deux, la jauge pleine passait en or et la
  // bataille tombait à minuit sans son bonus. La jauge pleine sans eux, la ligne dit ce qui manque à la place du compte.
  const manque = ceQuiManqueALaBataille(b)
  const gagnee = manque === null
  const dit = b.justes >= b.objectif && manque ? manque : `${b.justes} / ${b.objectif}`
  return (
    <button type="button" className={'inv-bord-bataille' + (gagnee ? ' pleine' : '')} onClick={onOuvrir}>
      {/* Tirée au sort, personne n'ayant voté : le dé à la place du Général — jamais pour l'ouverture, choisie au QG. */}
      {b.general ? <AvatarEnLigne de={b.general} /> : <Icon name={b.tiree ? 'dice' : 'swords'} />}
      {/* Sa charge du jour reste à mener : la pastille du vote, le même point d'or — jusqu'à ce qu'elle parte. */}
      {chargeAMener && <PastilleDeLaCharge />}
      <span className="inv-bord-bataille-texte">
        {/* L'espace du bout est insécable : en fin d'un élément de boîte souple, une espace ordinaire disparaît. */}
        <span className="inv-bord-bataille-lieu">{`Bataille · ${territoire(b.territoire)?.court ?? b.territoire} ·\u00a0`}</span>
        <span className="inv-bord-bataille-sujet">{nomDuSujet(b.sujet)}</span>
      </span>
      <b className="inv-bord-bataille-jauge">
        {dit}
        <span className="sr-only">
          {(dit === manque ? '' : ` bonnes réponses : ${manque ?? `gagnée, tout tombera ${tombeAuBonus(b.bonus)} à minuit`}`) + (b.general ? `, Général du jour : ${b.general.prenom}` : b.tiree ? ', tirée au sort' : '')}
        </span>
      </b>
    </button>
  )
}

/**
 * La feuille « La bataille de demain » : les propositions par nombre de voix,
 * chacune avec l'avatar de qui l'a proposée, « Rallier », la sienne marquée ;
 * « Proposer un thème », la feuille du choix réduite aux sujets que le serveur
 * admet. Lue à son ouverture ; sa voix posée, la carte se relit. Qui n'a pas
 * encore mené d'assaut lit le geste éteint qui lui dit quoi faire.
 */
function FeuilleDeLaBataille({ onFermer, onVote }: { onFermer: () => void; onVote: () => void }) {
  const [lu, setLu] = useState<BatailleDeDemain | null>(null)
  const [refus, setRefus] = useState('')
  const [busy, setBusy] = useState(false)
  const [choisir, setChoisir] = useState(false)
  useEffect(() => {
    let vivant = true
    // Une réponse vide se dit, comme une erreur : la feuille restait sur « Chargement… » la dernière nuit, quand la
    // route répondait `200 null` après minuit.
    api.campagne.invasion.bataille().then(
      x => vivant && (x ? setLu(x) : setRefus(PLUS_DE_VOTE)),
      e => vivant && setRefus(motifDe(e)),
    )
    return () => {
      vivant = false
    }
  }, [])
  const voter = async (sujet: string) => {
    if (busy) return
    setBusy(true)
    setRefus('')
    try {
      const x = await api.campagne.invasion.voter(sujet)
      // Vide, la réponse se dit comme un refus : `setLu(null)` remettait la feuille sur « Chargement… », pour toujours.
      if (!x) throw new Error(PLUS_DE_VOTE)
      setLu(x)
      onVote()
    } catch (e) {
      setRefus(motifDe(e))
    } finally {
      setBusy(false)
    }
  }
  if (choisir && lu) {
    const admis = lu.admis.flatMap(c => sujetParCle(c) ?? []) as Sujet[]
    return (
      <FeuilleDuChoix
        categoriesJouables={[]}
        sujets={admis}
        categories={[]}
        sujet={null}
        seulementLesSujets={{ titre: 'Le thème de demain', geste: 'Proposer' }}
        onChoisir={(_, sujet) => sujet && void voter(sujet)}
        onFermer={() => setChoisir(false)}
      />
    )
  }
  const peut = !!lu?.peutVoter
  return (
    <Feuille
      titre={TITRES_DES_VOLETS.demain}
      onFermer={onFermer}
      className="inv-feuille"
      pied={
        lu && (
          // Sans voix, le geste éteint dit quoi faire — sans l'or d'un geste qui part, comme « Il te manque… » sur la fiche.
          <button
            type="button"
            className={'btn btn-block' + (peut ? ' btn-primary' : '')}
            aria-disabled={!peut || busy || lu.admis.length === 0 || undefined}
            onClick={() => peut && !busy && lu.admis.length > 0 && setChoisir(true)}
          >
            <Icon name={peut ? 'plus' : 'swords'} />
            {peut ? (lu.sienne ? 'Proposer un autre thème' : 'Proposer un thème') : 'Mène ta charge ou un assaut pour voter'}
          </button>
        )
      }
    >
      <div className="inv-demain">
        <p className="small muted">
          {`Chacun a une voix, jusqu’à minuit. Le thème le plus rallié devient celui de la bataille ${lu ? `du ${jourEnToutesLettres(lu.jour)}` : 'de demain'}, où chacun mène sa charge, une fois ; son lieu se fixe à minuit, sur l’ennemi le plus fort du front. Jauge pleine : tout ce que les charges reprennent y tombe ${tombeAuBonus(BATAILLE)}, d’un coup.`}
        </p>
        {refus && (
          <p className="error" role="alert">
            {refus}
          </p>
        )}
        {!lu ? (
          !refus && <p className="muted inv-attente">Chargement…</p>
        ) : lu.propositions.length === 0 ? (
          <p className="card small">Aucun thème proposé pour l’instant. Sans vote ce soir, le thème de demain sera tiré au sort.</p>
        ) : (
          <ol className="inv-propositions">
            {lu.propositions.map(p => (
              <li key={p.sujet} className={p.sienne ? 'inv-moi' : undefined}>
                <span className="inv-proposition-icone" aria-hidden="true">
                  <Icon name={iconeDuFront(p.sujet)} />
                </span>
                <span className="inv-proposition-corps">
                  <b>{nomDuSujet(p.sujet)}</b>
                  <span className="small muted">
                    <AvatarEnLigne de={p.par} /> {`${p.par.prenom} · ${p.voix} voix`}
                  </span>
                </span>
                {p.sienne ? (
                  <span className="inv-pastille or">
                    <Icon name="check" />
                    Ta voix
                  </span>
                ) : peut ? (
                  <button type="button" className="btn btn-small" aria-disabled={busy || undefined} onClick={() => void voter(p.sujet)}>
                    Rallier
                  </button>
                ) : null}
              </li>
            ))}
          </ol>
        )}
      </div>
    </Feuille>
  )
}

/** Les fronts en liste, dans une feuille : le chemin du clavier et du lecteur d'écran, et de qui cherche un nom. */
function LesFronts({ vue, onOuvrir }: { vue: VueDeLInvasion; onOuvrir: (cle: string) => void }) {
  const fronts = [...frontsDe(vue)].sort((a, b) => rangDuFront(vue, a) - rangDuFront(vue, b))
  return (
    <section className="inv-fronts" aria-label="Les territoires au front">
      {fronts.length === 0 && <p className="muted">Aucun front ouvert en ce moment.</p>}
      {fronts.map(t => (
        <LigneDeFront key={t.cle} t={t} bataille={batailleSur(vue, t.cle)} onOuvrir={() => onOuvrir(t.cle)} />
      ))}
    </section>
  )
}

/** La saison : sa plaque une fois close, le butin du serveur, ses derniers exploits, ses assauts. */
function LaSaison({ vue }: { vue: VueDeLInvasion }) {
  return (
    <div className="inv-saison">
      {!vue.ouverte && vue.plaque && <PlaqueDeLaSaisonVue plaque={vue.plaque} moi={vue.moi} />}
      <Butin vue={vue} />
      {vue.ouverte && <SesAssauts vue={vue} />}
      <DerniersExploits vue={vue} />
    </div>
  )
}

/** La tête de la carte, et le tutoriel à rejouer au bout de son titre (« quitte à pouvoir le rejouer après via un bouton »). */
function TeteDeLInvasion({ etiquette, onTuto, children }: { etiquette: string; onTuto?: () => void; children?: ReactNode }) {
  return (
    <header className="inv-tete">
      <span className="label">{etiquette}</span>
      <div className="inv-tete-ligne">
        <h1>L’Invasion</h1>
        {onTuto && (
          <button type="button" className="inv-revoir" onClick={onTuto}>
            <Icon name="play" />
            Revoir le tuto
          </button>
        )}
      </div>
      {/* L'espace fine insécable devant les deux-points : en 360 de large, ils passaient seuls en tête de la seconde ligne. */}
      <p className="muted">{espacesFines('Les Amnésiens dévorent le savoir du monde : chaque bonne réponse lui en rend.')}</p>
      {children}
    </header>
  )
}

function etiquetteDeLaSaison(vue: VueDeLInvasion): string {
  const s = vue.saison
  if (!s) return 'L’Invasion'
  if (vue.ouverte) return `Saison en cours · jour ${s.jour} sur ${s.sur}`
  // Close, elle se montre encore trois jours (`saisonEnVue`) : la carte figée, sa plaque.
  return `Saison finie le ${jourEnToutesLettres(jourDe(s.fin - 1))}`
}

/**
 * Ce qui reste d'une saison close, pour tous : jusqu'où le serveur a repoussé
 * les Amnésiens, et qui (le propriétaire, le 7 décembre 2026 : « mettre en
 * valeur justement les actions des gens qui aident à l'effort de guerre ») —
 * qui a ouvert le vaisseau-mère et qui l'a abattu, les trois premiers de
 * chaque façon d'aider, sur une ligne chacune, à leur rang partagé, et le
 * merci à tous. Le détail, chiffres compris, est à l'onglet des héros.
 */
function PlaqueDeLaSaisonVue({ plaque, moi }: { plaque: PlaqueVue; moi: string }) {
  const loin = plaque.vaisseauTombe ? 'Le vaisseau-mère est tombé' : plaque.dernier ? `Repoussés ${jusqua(nomDe(plaque.dernier))}` : 'Les Amnésiens ont tenu'
  const vaisseau = [
    ...(plaque.ouvertPar ? [{ qui: plaque.ouvertPar, lui: 'a ouvert le vaisseau-mère', toi: 'Tu as ouvert le vaisseau-mère' }] : []),
    ...(plaque.tombePar ? [{ qui: plaque.tombePar, lui: 'l’a abattu', toi: 'Tu l’as abattu' }] : []),
  ]
  return (
    <section className="card inv-plaque" aria-labelledby="inv-plaque-titre">
      <h2 id="inv-plaque-titre" className="label">
        La plaque de la saison
      </h2>
      <b className="inv-plaque-loin">{loin}</b>
      <span className="small muted">{`${plaque.liberes} territoire${plaque.liberes > 1 ? 's' : ''} libéré${plaque.liberes > 1 ? 's' : ''} sur ${TERRES}`}</span>
      {/* Une plaque d'un serveur d'avant n'en dit rien : la ligne se tait. */}
      {plaque.batailles && plaque.batailles.livrees > 0 && <span className="small muted">{phraseDesBatailles(plaque.batailles)}</span>}
      {vaisseau.length > 0 && (
        <ul className="inv-plaque-vaisseau">
          {vaisseau.map(v => (
            <li key={v.lui} className={v.qui.id === moi ? 'inv-moi' : undefined}>
              <AvatarEnLigne de={v.qui} />
              <span>{v.qui.id === moi ? v.toi : <><b>{v.qui.prenom}</b> {v.lui}</>}</span>
            </li>
          ))}
        </ul>
      )}
      {plaque.heros.length > 0 && (
        <dl className="inv-plaque-heros">
          {plaque.heros.map(h => (
            <div key={h.cle}>
              <dt>{CATEGORIES_DE_HEROS.find(c => c.cle === h.cle)!.nom}</dt>
              <dd>
                <ol>
                  {h.lignes.map(l => (
                    <li key={l.resistant.id} className={l.resistant.id === moi ? 'inv-moi' : undefined}>
                      <span className="inv-honneur-rang">{l.rang}</span>
                      <AvatarEnLigne de={l.resistant} />
                      <span>
                        {l.resistant.id === moi ? 'Toi' : l.resistant.prenom}
                        <span className="sr-only">{`, ${valeurDite(h.cle, l.valeur)}`}</span>
                      </span>
                    </li>
                  ))}
                </ol>
                {h.exAequo > 0 && <span className="small muted">{`et ${h.exAequo > 1 ? `${h.exAequo} autres` : 'un autre'} ex æquo`}</span>}
              </dd>
            </div>
          ))}
        </dl>
      )}
      {plaque.resistants > 0 && <span className="small muted">{merciAuxResistants(plaque.resistants)}</span>}
    </section>
  )
}

/** « 5 batailles gagnées sur 8 », « 1 bataille gagnée sur 1 », « Aucune bataille gagnée sur 3 ». */
function phraseDesBatailles({ gagnees, livrees }: { gagnees: number; livrees: number }): string {
  const s = gagnees > 1 ? 's' : ''
  return gagnees === 0 ? `Aucune bataille gagnée sur ${livrees}` : `${gagnees} bataille${s} gagnée${s} sur ${livrees}`
}

/** Qui tient un territoire : le vaisseau-mère au bout, un Colosse sur un bastion, des Amnésiens ailleurs. */
const occupantDe = (cle: string): Occupant => (cle === VAISSEAU ? 'vaisseau' : territoire(cle)?.bastion ? 'colosse' : 'amnesien')

/** « à l'instant », « il y a 2 h », « hier », « le 21 décembre » : lu à l'heure du serveur que la vue porte (invariant 6). */
function ilYA(instant: number, maintenant: number): string {
  const minutes = Math.max(0, Math.round((maintenant - instant) / 60_000))
  if (minutes < 2) return 'à l’instant'
  if (minutes < 60) return `il y a ${minutes} min`
  if (jourDe(instant) === jourDe(maintenant)) return `il y a ${Math.round(minutes / 60)} h`
  if (jourDe(instant) === jourAvant(jourDe(maintenant), 1)) return 'hier'
  return `le ${jourEnToutesLettres(jourDe(instant))}`
}


/** Les derniers territoires repris, et qui y a porté le dernier coup : « qui a repoussé, et à quel endroit ». */
function DerniersExploits({ vue }: { vue: VueDeLInvasion }) {
  const derniers = vue.territoires
    .filter((t): t is TerritoireVu & { libere: NonNullable<TerritoireVu['libere']> } => !!t.libere)
    .sort((a, b) => b.libere.le - a.libere.le)
    .slice(0, EXPLOITS_MONTRES)
  if (derniers.length === 0) return null
  return (
    <section className="inv-exploits" aria-labelledby="inv-exploits-titre">
      <h2 id="inv-exploits-titre" className="label">
        Ils les ont repoussés
      </h2>
      <ul>
        {derniers.map(t => (
          <li key={t.cle}>
            {t.libere.dernier ? <AvatarEnLigne de={t.libere.dernier} /> : <Icon name="star" />}
            <span>
              <b>{t.libere.dernier?.prenom ?? 'Un résistant'}</b>
              {` a libéré ${dansUnePhrase(nomDe(t.cle))}`}
              <span className="muted">{` · ${ilYA(t.libere.le, vue.maintenant)}`}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** Trois exploits sous la carte : assez pour voir qui se bat, pas assez pour pousser les fronts sous le pouce. */
const EXPLOITS_MONTRES = 3

/**
 * Le tableau d'honneur d'un territoire : ceux qui y ont repris le plus
 * d'emprise, à leur rang partagé, puis combien d'autres — et sa propre ligne
 * dessous quand il n'y est pas. « Leurs noms restent sur la carte » se
 * promettait sans qu'un seul nom n'y reste : c'est ici qu'ils restent.
 */
function TableauDHonneur({ t, moi, titre, dansUneCarte = false }: { t: TerritoireVu; moi: string; titre: string; dansUneCarte?: boolean }) {
  if (t.honneurs.length === 0) return null
  const dedans = t.honneurs.some(h => h.resistant.id === moi)
  const sienneEnPlus = !dedans && !!t.sienne
  const autres = Math.max(0, t.contributeurs - t.honneurs.length - (sienneEnPlus ? 1 : 0))
  return (
    // Dans la carte d'un territoire libéré, il en est la suite : une carte dans une carte ferait deux cadres.
    <section className={'inv-honneurs' + (dansUneCarte ? '' : ' card')} aria-labelledby={`inv-honneurs-${t.cle}`}>
      <h2 id={`inv-honneurs-${t.cle}`} className="label">
        {titre}
      </h2>
      <ol>
        {t.honneurs.map(h => (
          <li key={h.resistant.id} className={h.resistant.id === moi ? 'inv-moi' : undefined}>
            <span className="inv-honneur-rang">{h.rang}</span>
            <AvatarEnLigne de={h.resistant} />
            <b className="inv-honneur-nom">
              {h.resistant.prenom}
              {h.resistant.id === moi && <span className="inv-toi"> · toi</span>}
            </b>
            <span className="inv-honneur-repris">
              {`−${h.repris}`}
              <span className="sr-only"> d’emprise</span>
            </span>
          </li>
        ))}
        {sienneEnPlus && t.sienne && (
          <li className="inv-moi inv-honneur-sienne">
            <span className="inv-honneur-rang">{t.sienne.rang}</span>
            <b className="inv-honneur-nom">Toi</b>
            <span className="inv-honneur-repris">
              {`−${t.sienne.repris}`}
              <span className="sr-only"> d’emprise</span>
            </span>
          </li>
        )}
      </ol>
      {autres > 0 && <p className="small muted">{`${autres > 1 ? `Et ${autres} autres résistants` : 'Et un autre résistant'} y ont porté leurs coups.`}</p>}
    </section>
  )
}

// ── La chronique ──────────────────────────────────────────────────────────


/** Une lecture d'onglet : à son ouverture, une fois — la carte, relue après chaque assaut, ne la porte pas. */
function useLecture<T>(lire: () => Promise<T>): { lu: T | null; refus: string } {
  const [lu, setLu] = useState<T | null>(null)
  const [refus, setRefus] = useState('')
  useEffect(() => {
    let vivant = true
    lire().then(
      x => vivant && setLu(x),
      e => vivant && setRefus(motifDe(e)),
    )
    return () => {
      vivant = false
    }
    // Lue à l'ouverture de l'onglet, une fois : le composant se remonte à chaque fois qu'on y revient.
  }, [])
  return { lu, refus }
}

/**
 * La chronique de la saison (`ChroniqueDeLaSaison`) : ses derniers faits
 * d'armes — qui a libéré quoi, les brèches, les escouades, le coup du jour, le vaisseau-mère, le butin —, sa propre ligne
 * sur l'or pâle ; puis toute la saison dans une feuille, jour par jour.
 */
function ChroniqueDeLInvasion() {
  const { lu: chronique, refus } = useLecture(() => api.campagne.invasion.chronique())
  if (refus) {
    return (
      <p className="error" role="alert">
        {refus}
      </p>
    )
  }
  if (!chronique) return <p className="muted inv-attente">Chargement de la chronique…</p>
  const { evenements, maintenant, moi } = chronique
  if (evenements.length === 0) return <p className="card">Rien encore : le premier fait d’armes de la saison peut être le tien.</p>
  // Dans sa feuille, toute la saison, jour par jour, du plus récent au plus ancien : la feuille défile, la carte reste dessous.
  return (
    <div className="inv-chronique">
      {parJour(evenements).map(([jour, faits]) => (
        <section key={jour} className="inv-chronique-jour" aria-labelledby={`inv-jour-${jour}`}>
          <h3 id={`inv-jour-${jour}`} className="label">
            {enCapitale(jourEnToutesLettres(jour))}
          </h3>
          <ol className="inv-faits">
            {faits.map((e, i) => (
              <FaitDArmes key={i} e={e} moi={moi} maintenant={maintenant} sansQuand={jour !== jourDe(maintenant)} />
            ))}
          </ol>
        </section>
      ))}
    </div>
  )
}

/** Les faits d'armes rangés par jour de Paris, dans l'ordre où la chronique les donne — le plus récent d'abord. */
function parJour(evenements: readonly EvenementVu[]): [string, EvenementVu[]][] {
  const jours = new Map<string, EvenementVu[]>()
  for (const e of evenements) {
    const jour = jourDe(e.le)
    jours.set(jour, [...(jours.get(jour) ?? []), e])
  }
  return [...jours]
}

const NOM_DE_L_OBJET_EN_TETE: Record<ObjetDuButin, string> = { fond: 'Le fond', theme: 'Le thème', compagnon: 'Le compagnon', avatar: 'L’avatar' }

/** Un fait d'armes en une ligne : qui, ce qu'il a fait, où — et quand, hors de la feuille qui range déjà par jour. */
function FaitDArmes({ e, moi, maintenant, sansQuand = false }: { e: EvenementVu; moi: string; maintenant: number; sansQuand?: boolean }) {
  const quis: ResistantVu[] = e.sorte === 'escouade' || e.sorte === 'bataille-gagnee' ? e.quis : e.sorte === 'bataille' ? (e.general ? [e.general] : []) : 'qui' in e ? [e.qui] : []
  const sien = quis.some(q => q.id === moi)
  let icone: IconName
  let texte: ReactNode
  switch (e.sorte) {
    case 'liberation':
      icone = 'flag'
      texte = (
        <>
          <b>{e.qui.prenom}</b>
          {` a libéré ${dansUnePhrase(nomDe(e.territoire))}`}
          <span className="muted">{` · ${e.par} résistant${e.par > 1 ? 's' : ''}`}</span>
        </>
      )
      break
    case 'breche':
      icone = 'zap'
      texte = (
        <>
          <b>{e.qui.prenom}</b>
          {` a ouvert une brèche sur ${dansUnePhrase(nomDe(e.territoire))}`}
          {nomDuFront(e.front) !== nomDe(e.territoire) && <span className="muted">{` · ${nomDuFront(e.front)}`}</span>}
        </>
      )
      break
    case 'escouade':
      icone = 'users'
      texte = (
        <>
          <b>{enUneListe(e.quis.map(q => q.prenom))}</b>
          {` ont complété l’escouade ${deDans(nomDe(e.territoire))}`}
        </>
      )
      break
    case 'coup-du-jour':
      icone = 'star'
      texte = (
        <>
          {'Coup du jour : '}
          <b>{e.qui.prenom}</b>
          {` a repris ${e.repris} d’emprise sur ${dansUnePhrase(nomDe(e.territoire))}`}
        </>
      )
      break
    case 'bataille':
      icone = 'swords'
      texte = (
        <>
          {`${laBatailleDe(e.territoire)} · ${nomDuSujet(e.sujet)}`}
          {e.general ? (
            <>
              {' · le Général du jour : '}
              <b>{e.general.prenom}</b>
            </>
          ) : (
            e.tiree && ' · tirée au sort'
          )}
        </>
      )
      break
    case 'bataille-gagnee':
      icone = 'swords'
      // Ceux qu'elle nomme sont ceux qui ont mené leur charge (le 14 décembre 2026) : ce sont elles qui sont tombées.
      texte = <b>{`${laBatailleDe(e.territoire)} : gagnée ! Leurs charges sont tombées ${tombeAuBonus(e.bonus)}${e.tombeSur ? ` sur ${dansUnePhrase(nomDe(e.tombeSur))}` : ''}`}</b>
      break
    case 'bataille-tenue':
      // Jamais « la bataille de Léa est perdue » : ce sont les Amnésiens qui ont tenu.
      icone = 'shield'
      texte = `Les Amnésiens ont tenu ${dansUnePhrase(nomDe(e.territoire))}${e.tombeSur ? ` · le coup est tombé sur ${dansUnePhrase(nomDe(e.tombeSur))}` : ''}`
      break
    case 'vaisseau-ouvert':
      icone = 'sparkles'
      texte = <b>{`${VAISSEAU_A} territoires libres : le vaisseau-mère s’est ouvert`}</b>
      break
    case 'butin':
      icone = 'coffre'
      texte = <b>{`Palier du butin atteint · ${NOM_DE_L_OBJET_EN_TETE[e.objet]}`}</b>
      break
  }
  return (
    <li className={'inv-fait' + (sien ? ' inv-moi' : '')}>
      <span className="inv-fait-qui" aria-hidden={quis.length === 0 || undefined}>
        {quis.length > 0 ? quis.slice(0, 3).map(q => <AvatarEnLigne key={q.id} de={q} />) : <Icon name={icone} />}
      </span>
      <span className="inv-fait-texte">
        {texte}
        {sien && <span className="inv-toi"> · toi</span>}
        {!sansQuand && <span className="muted">{` · ${ilYA(e.le, maintenant)}`}</span>}
      </span>
    </li>
  )
}

/** « de l'Irlande », « des Pays-Bas », « du Canada » : chaque nom de la carte commence par son article. */
function deDans(nom: string): string {
  if (nom.startsWith('Le ')) return `du ${nom.slice(3)}`
  if (nom.startsWith('Les ')) return `des ${nom.slice(4)}`
  return `de ${dansUnePhrase(nom)}`
}

// ── Les héros ─────────────────────────────────────────────────────────────

/** Ce qu'une valeur de héros se dit, catégorie par catégorie : « −86 d'emprise », « 3 territoires libérés ». */
function valeurDite(cle: CategorieDeHeros, n: number): string {
  const s = n > 1 ? 's' : ''
  switch (cle) {
    case 'belier':
      return `−${n} d’emprise`
    case 'liberateur':
      return `${n} territoire${s} libéré${s}`
    case 'eclaireur':
      return `${n} brèche${s}`
    case 'escouade':
      return `${n} escouade${s}`
    case 'fidele':
      return `${n} jour${s}`
  }
}

/** L'icône de chaque façon d'aider — celle que la carte lui donne déjà, quand elle en a une : la brèche, l'escouade. */
const ICONE_DU_HEROS: Record<CategorieDeHeros, IconName> = { belier: 'swords', liberateur: 'flag', eclaireur: 'zap', escouade: 'shield', fidele: 'calendar' }
/** « Le Bélier » → « Bélier » : cinq noms sous leur icône, sur une rangée de téléphone. */
const nomCourt = (nom: string) => nom.replace(/^(?:Le |La |L’)/, '')

/** Ce qu'une ligne de héros dit au bout, en court : le nombre, et son unité en petit (« −75 », « 3 jours »). */
function ValeurDuHeros({ cle, n }: { cle: CategorieDeHeros; n: number }) {
  const s = n > 1 ? 's' : ''
  const unite = { belier: 'emprise', liberateur: `libéré${s}`, eclaireur: `brèche${s}`, escouade: `escouade${s}`, fidele: `jour${s}` }[cle]
  return (
    <>
      {cle === 'belier' ? `−${n}` : n}
      <span className="inv-heros-unite" aria-hidden="true">
        {` ${unite}`}
      </span>
      <span className="sr-only">{`, ${valeurDite(cle, n)}`}</span>
    </>
  )
}

/** Son avatar tel qu'il le porte, sur sa marche comme dans sa ligne (`un-seul-avatar.test.ts`). */
const avatarDuHeros = (r: ResistantVu) => <Avatar className="lb-avatar" avatar={r.avatar} finition={r.finition} legendaire={r.legendaire} sceau={r.sceau} eclat={r.eclat} />

/** Une ligne des héros, sous le podium : son rang, son avatar dans son écrin, son prénom, ce qu'il a fait. */
function LigneDeHerosVue({ r, rang, valeur, cle, moi }: { r: ResistantVu; rang: number; valeur: number; cle: CategorieDeHeros; moi: boolean }) {
  return (
    <div className={'lb-row' + (moi ? ' me' : '')} role="listitem">
      <Rank n={rang} />
      <Ecrin plaque={r.plaque}>{avatarDuHeros(r)}</Ecrin>
      <span className="lb-name">
        {/* Sa marque d'homonyme reste lisible quand le prénom se coupe (« Camille (2) ») : `NomLaure`, comme tout classement. */}
        <NomLaure nom={r.prenom} />
        {moi && <span className="inv-toi"> · toi</span>}
      </span>
      <span className="lb-score inv-heros-valeur">
        <ValeurDuHeros cle={cle} n={valeur} />
      </span>
    </div>
  )
}

/**
 * Les ex æquo d'une même place, à partir de quatre, tiennent en une ligne :
 * leurs avatars en éventail, leurs prénoms dessous. Au début d'une saison,
 * au Fidèle, tous à un jour, dix lignes pareilles faisaient un mur.
 */
const EX_AEQUO_EN_UNE_LIGNE = 4
const EN_EVENTAIL = 5

type LigneVue = { resistant: ResistantVu; valeur: number; rang: number }

/**
 * Une place partagée par beaucoup : son rang, leurs avatars en éventail, « Adam, Ben, Hugo et 17 autres », leur
 * valeur. `combien` : tous ceux de la place, nommés ou non — la liste n'en reçoit que dix.
 */
function ExAequoDesHeros({ lignes, combien, cle, moi }: { lignes: readonly LigneVue[]; combien: number; cle: CategorieDeHeros; moi: string }) {
  const { rang, valeur } = lignes[0]
  const lui = lignes.find(l => l.resistant.id === moi)
  // Lui d'abord s'il y est : c'est lui qu'il cherche dans la foule.
  const ordre = lui ? [lui, ...lignes.filter(l => l !== lui)] : [...lignes]
  const noms = ordre.map(l => (l === lui ? 'toi' : l.resistant.prenom))
  const dits = noms.slice(0, 3)
  const reste = Math.max(noms.length, combien) - dits.length
  const autres = reste > 0 ? [`${reste} autre${reste > 1 ? 's' : ''}`] : []
  return (
    <div className={'lb-row inv-heros-ex-aequo' + (lui ? ' me' : '')} role="listitem" aria-label={`Rang ${rang}, ex æquo : ${enUneListe([...noms, ...(combien > noms.length ? [`${combien - noms.length} autres`] : [])])} — ${valeurDite(cle, valeur)}`}>
      <Rank n={rang} />
      <span className="inv-heros-foule" aria-hidden="true">
        <span className="inv-heros-eventail">
          {ordre.slice(0, EN_EVENTAIL).map(l => (
            <AvatarEnLigne key={l.resistant.id} de={l.resistant} />
          ))}
        </span>
        <span className="inv-heros-noms">{enCapitale(enUneListe([...dits, ...autres]))}</span>
      </span>
      <span className="lb-score inv-heros-valeur" aria-hidden="true">
        <ValeurDuHeros cle={cle} n={valeur} />
      </span>
    </div>
  )
}

/**
 * La liste sous le podium, les ex æquo nombreux d'une même place en une ligne. La dernière place peut compter plus de
 * monde que la liste n'en a reçu (`derniers`) : sa ligne les compte tous.
 */
function ListeDesHeros({ lignes, derniers, cle, moi }: { lignes: readonly LigneVue[]; derniers: { rang: number; combien: number } | null; cle: CategorieDeHeros; moi: string }) {
  const groupes: LigneVue[][] = []
  for (const l of lignes) {
    const dernier = groupes[groupes.length - 1]
    if (dernier && dernier[0].rang === l.rang) dernier.push(l)
    else groupes.push([l])
  }
  return (
    <>
      {groupes.flatMap(g => {
        const combien = derniers && g[0].rang === derniers.rang ? Math.max(g.length, derniers.combien) : g.length
        return combien >= EX_AEQUO_EN_UNE_LIGNE ? (
          <ExAequoDesHeros key={`${g[0].rang}-ex-aequo`} lignes={g} combien={combien} cle={cle} moi={moi} />
        ) : (
          g.map(l => <LigneDeHerosVue key={l.resistant.id} r={l.resistant} rang={l.rang} valeur={l.valeur} cle={cle} moi={l.resistant.id === moi} />)
        )
      })}
    </>
  )
}

/**
 * Les héros de la saison (`HerosDeLaSaison`) : sa part de l'effort de
 * guerre d'abord, puis, catégorie par catégorie, les dix premiers parmi tous
 * ou parmi ses amis, à leur rang partagé, et sa ligne s'il n'y est pas. Rien
 * n'y rapporte rien : c'est un merci, pas un trophée.
 *
 * **Elle tient à vingt comme à deux cents** (le propriétaire, le
 * 10 décembre 2026 : « si par exemple il y a 20 personnes est ce que c'est
 * encore possible ? Comment faire pour que ça soit esthétique ? ») : les
 * trois premiers montent sur le podium peint de leur plaque, comme à tout
 * classement hors d'une soirée (`PodiumDuClassement`, règle `themes.md`) —
 * sauf quand plus de trois se partagent ces places, au début d'une saison :
 * la liste les garde tous —, la liste reprend dessous, chacun dans son écrin,
 * les ex æquo nombreux d'une place en une ligne (`ExAequoDesHeros`), sa
 * propre ligne au bout, puis « Et 12 autres » (`combien`). Les cinq façons
 * d'aider tiennent sur une rangée, une icône chacune.
 */
function HerosDeLInvasion() {
  const { lu: heros, refus } = useLecture(() => api.campagne.invasion.heros())
  const [categorie, setCategorie] = useState<CategorieDeHeros>('belier')
  const [cercle, setCercle] = useState<'tous' | 'amis'>('tous')
  if (refus) {
    return (
      <p className="error" role="alert">
        {refus}
      </p>
    )
  }
  if (!heros) return <p className="muted inv-attente">Chargement des héros…</p>
  const c = heros.categories.find(x => x.cle === categorie)!
  const cat = CATEGORIES_DE_HEROS.find(x => x.cle === categorie)!
  const lignes = cercle === 'amis' ? c.amis : c.tous
  const rangDuMoi = cercle === 'amis' ? c.moi?.rangParmiSesAmis : c.moi?.rang
  const dedans = lignes.some(l => l.resistant.id === heros.moi)
  const sienne = !dedans && c.moi && rangDuMoi !== undefined ? { rang: rangDuMoi, valeur: c.moi.valeur } : null
  // Ceux qu'on ne nomme pas : la catégorie entière, moins les dix et sa ligne. Une page d'avant le serveur n'en sait rien.
  const total = c.combien ? (cercle === 'amis' ? c.combien.amis : c.combien.tous) : 0
  // La dernière place montrée peut en compter plus que la liste n'en a reçu : sa ligne d'ex æquo les compte tous, et sa
  // propre ligne la rejoint s'il en est (« Toi, Adam, Ben et 17 autres ») plutôt que de se poser seule dessous.
  const dernierRang = lignes.length > 0 ? lignes[lignes.length - 1].rang : null
  const aLaDerniere = c.combien ? (cercle === 'amis' ? c.combien.derniers.amis : c.combien.derniers.tous) : 0
  const montresALaDerniere = lignes.filter(l => l.rang === dernierRang).length
  const enFoule = dernierRang !== null && Math.max(montresALaDerniere, aLaDerniere) >= EX_AEQUO_EN_UNE_LIGNE
  const dansLaFoule = !!sienne && enFoule && sienne.rang === dernierRang && !!heros.toi
  const cachesALaDerniere = enFoule ? Math.max(0, aLaDerniere - montresALaDerniere - (dansLaFoule ? 1 : 0)) : 0
  const autres = Math.max(0, total - lignes.length - (sienne ? 1 : 0) - cachesALaDerniere)
  const { podium, liste } = surLePodium(lignes)
  const listeVue = dansLaFoule && sienne && heros.toi ? [...liste, { resistant: heros.toi, valeur: sienne.valeur, rang: sienne.rang }] : liste
  const sienneSeule = dansLaFoule ? null : sienne
  const moi = (r: ResistantVu) => r.id === heros.moi
  return (
    <>
      <TaPart heros={heros} />
      <section className="inv-heros" aria-labelledby="inv-heros-titre">
        <div className="inv-heros-tete">
          <h2 id="inv-heros-titre" className="label">
            Les héros de la saison
          </h2>
          {heros.aDesAmis && (
            <Onglets
              onglets={[
                { id: 'tous', nom: 'Tous' },
                { id: 'amis', nom: 'Mes amis' },
              ]}
              actif={cercle}
              onChoisir={setCercle}
              label="Qui classer"
              idOnglet={x => `heros-cercle-${x}`}
              idPanneau={() => 'heros-panneau'}
              className="onglets-puces inv-puces"
            />
          )}
        </div>
        <Onglets
          onglets={CATEGORIES_DE_HEROS.map(x => ({ id: x.cle, nom: nomCourt(x.nom), icone: ICONE_DU_HEROS[x.cle] }))}
          actif={categorie}
          onChoisir={setCategorie}
          label="Les catégories de héros"
          idOnglet={x => `heros-${x}`}
          idPanneau={() => 'heros-panneau'}
          className="inv-heros-categories"
        />
        <div id="heros-panneau" className="inv-heros-panneau" role="tabpanel" aria-labelledby={`heros-${categorie}`}>
          <p className="inv-heros-ce">
            <b>{cat.nom}</b>
            {` · ${cat.ce.charAt(0).toLowerCase()}${cat.ce.slice(1)}`}
          </p>
          {lignes.length === 0 ? (
            <p className="small muted">Personne encore : la place est à prendre.</p>
          ) : (
            <>
              <PodiumDuClassement
                marches={podium.map(l => ({
                  profileId: l.resistant.id,
                  rang: l.rang,
                  plaque: l.resistant.plaque,
                  moi: moi(l.resistant),
                  label: `${l.resistant.prenom} — rang ${l.rang}, ${valeurDite(categorie, l.valeur)}`,
                  visage: avatarDuHeros(l.resistant),
                  nom: <NomLaure nom={l.resistant.prenom} />,
                  valeur: <ValeurDuHeros cle={categorie} n={l.valeur} />,
                }))}
              />
              {(listeVue.length > 0 || sienneSeule) && (
                <div className="leaderboard inv-heros-liste" role="list" aria-label={podium.length > 0 ? 'La suite du classement' : 'Le classement'}>
                  <ListeDesHeros lignes={listeVue} derniers={dernierRang !== null ? { rang: dernierRang, combien: aLaDerniere } : null} cle={categorie} moi={heros.moi} />
                  {sienneSeule && heros.toi && <LigneDeHerosVue r={heros.toi} rang={sienneSeule.rang} valeur={sienneSeule.valeur} cle={categorie} moi />}
                </div>
              )}
              {autres > 0 && <p className="small muted centre inv-heros-autres">{`Et ${autres} autre${autres > 1 ? 's' : ''} ${autres > 1 ? 'y ont' : 'y a'} aidé.`}</p>}
            </>
          )}
        </div>
        {heros.resistants > 0 && <p className="small muted centre">{merciAuxResistants(heros.resistants)}</p>}
      </section>
    </>
  )
}

/**
 * Sa part de l'effort de guerre, d'un coup d'œil : l'emprise reprise en
 * grand et sa place de Bélier, puis les quatre autres façons d'aider, une
 * icône chacune, et sa place quand il en a une.
 */
function TaPart({ heros }: { heros: HerosDeLaSaison }) {
  const p = heros.part
  if (!p || p.assauts === 0) {
    return <p className="card inv-part">Ta part de l’effort de guerre s’écrira ici dès ton premier assaut.</p>
  }
  const rang = (cle: CategorieDeHeros) => heros.categories.find(c => c.cle === cle)?.moi?.rang
  const chiffres: { cle: CategorieDeHeros; n: number; nom: string }[] = [
    { cle: 'liberateur', n: p.coups, nom: p.coups > 1 ? 'coups de grâce' : 'coup de grâce' },
    { cle: 'eclaireur', n: p.breches, nom: p.breches > 1 ? 'brèches' : 'brèche' },
    { cle: 'escouade', n: p.escouades, nom: p.escouades > 1 ? 'escouades' : 'escouade' },
    { cle: 'fidele', n: p.jours, nom: p.jours > 1 ? 'jours au front' : 'jour au front' },
  ]
  const s = p.territoires.length > 1 ? 's' : ''
  const belier = rang('belier')
  return (
    <section className="card inv-part" aria-labelledby="inv-part-titre">
      <h2 id="inv-part-titre" className="label">
        Ta part de l’effort de guerre
      </h2>
      <div className="inv-part-repris">
        <b>{`−${p.repris}`}</b>
        <span className="inv-part-quoi">
          d’emprise reprise
          <span className="small muted">{`${p.territoires.length > 0 ? `${p.territoires.length} territoire${s} · ` : ''}${p.assauts} assaut${p.assauts > 1 ? 's' : ''}`}</span>
        </span>
        {belier !== undefined && <span className="inv-pastille or">{`${rangEnLettres(belier)} Bélier`}</span>}
      </div>
      <ul className="inv-part-chiffres">
        {chiffres.map(x => (
          <li key={x.cle} className={x.n > 0 ? undefined : 'vide'}>
            <span className="inv-part-chiffre">
              <Icon name={ICONE_DU_HEROS[x.cle]} />
              <b>{x.n}</b>
            </span>
            <span>{x.nom}</span>
            {x.n > 0 && rang(x.cle) !== undefined && <span className="inv-part-rang">{rangEnLettres(rang(x.cle)!)}</span>}
          </li>
        ))}
      </ul>
    </section>
  )
}

/** « 1ᵉʳ », « 2ᵉ » : le rang au masculin du héros (« 1ᵉʳ Bélier »). */
const rangEnLettres = (n: number) => (n === 1 ? '1ᵉʳ' : `${n}ᵉ`)

/** Le merci des héros et de la plaque : « aux 84 résistants », « au résistant » d'une saison menée seul. */
const merciAuxResistants = (n: number) => (n > 1 ? `Merci aux ${n} résistants de la saison.` : 'Merci au résistant de la saison.')

/** Les territoires repris que ce téléphone a déjà vus, par saison : ceux d'après éclatent une fois sur la carte. */
const cleDesVus = (saison: string) => `quizz.invasion.vus.${saison}`
function liberesVus(saison: string): Set<string> | null {
  try {
    const v = localStorage.getItem(cleDesVus(saison))
    return v ? new Set(JSON.parse(v) as string[]) : null
  } catch {
    return null
  }
}
function retenirLesLiberes(saison: string, cles: readonly string[]) {
  try {
    localStorage.setItem(cleDesVus(saison), JSON.stringify(cles))
  } catch {
    // Des cookies bloqués : rien n'éclate, rien ne se perd.
  }
}

/** Ce que le front a repris, et le butin qui vient : le fond à 7, le thème à 13, le compagnon à 19, l'avatar au vaisseau-mère. */
function Butin({ vue }: { vue: VueDeLInvasion }) {
  const pct = Math.round((100 * vue.liberes) / TERRES)
  const manque = Math.max(0, ASSAUTS_POUR_AVOIR_AIDE - vue.sesAssauts)
  return (
    <section className="inv-butin" aria-label="Le butin du serveur">
      <div className="inv-butin-tete">
        <span>
          <b>{vue.liberes}</b>
          {` territoire${vue.liberes > 1 ? 's' : ''} libéré${vue.liberes > 1 ? 's' : ''} sur ${TERRES}`}
        </span>
        <span className="muted">{`${pct} %`}</span>
      </div>
      <div className="inv-progres" aria-hidden="true">
        <i style={{ width: `${pct}%` }} />
        {PALIERS_DU_BUTIN.map(p => (p.liberes ? <span key={p.objet} className="inv-cran" style={{ left: `${(100 * p.liberes) / TERRES}%` }} /> : null))}
      </div>
      <ol className="inv-paliers">
        {PALIERS_DU_BUTIN.map(p => {
          const atteint = vue.butin.some(b => b.objet === p.objet && b.le !== null)
          return (
            <li key={p.objet} className={atteint ? 'atteint' : undefined}>
              <b>{p.liberes ?? 'Vaisseau'}</b>
              <span>{NOM_DE_L_OBJET[p.objet]}</span>
            </li>
          )
        })}
      </ol>
      <p className="small muted">
        {/* Close, plus rien ne vient ni ne se gagne : la page ne promet plus d'assaut. */}
        {vue.aAide
          ? vue.ouverte
            ? 'Tu as aidé : tout le butin atteint est à toi, et ce qui viendra aussi.'
            : 'Tu as aidé : tout le butin atteint est à toi.'
          : vue.ouverte
            ? `Encore ${manque} assaut${manque > 1 ? 's' : ''} dans la saison pour avoir ta part du butin.`
            : `Le butin allait à qui avait mené ${ASSAUTS_POUR_AVOIR_AIDE} assauts : à la prochaine saison.`}
      </p>
    </section>
  )
}

/**
 * Ses assauts du jour en pions : les trois, puis le renfort, d'or en losange,
 * une fois gagné — jamais une case grise pour ce qu'il n'a pas (invariant 8 :
 * l'absence, pas l'infériorité) —, les faits d'abord, creux. Les assauts
 * achetés, déjà menés, se comptent à la suite (« +2 ») : un pion chacun
 * allongerait la ligne sans fin.
 */
function PionsDuJour({ vue }: { vue: VueDeLInvasion }) {
  const { faits, parJour, renfort, achetes } = vue.assautsDuJour
  const gratuits = parJour - achetes
  const menes = Math.min(gratuits, Math.max(0, faits - achetes))
  return (
    <span className="inv-pions" aria-hidden="true">
      {Array.from({ length: gratuits }, (_, i) => (
        <i key={i} className={[i >= menes ? 'reste' : '', renfort && i === gratuits - 1 ? 'renfort' : ''].filter(Boolean).join(' ') || undefined} />
      ))}
      {achetes > 0 && <b className="inv-pions-achetes">{`+${achetes}`}</b>}
    </span>
  )
}

function SesAssauts({ vue }: { vue: VueDeLInvasion }) {
  const { faits, parJour, renfort } = vue.assautsDuJour
  const reste = Math.max(0, parJour - faits)
  return (
    <div className="inv-assauts">
      <span className="label">Tes assauts</span>
      <PionsDuJour vue={vue} />
      <span className="small muted">
        {`${reste > 0 ? `Encore ${reste} aujourd’hui` : 'Faits pour aujourd’hui'} · ${ASSAUTS_PAR_JOUR} de nouveau à minuit${renfort ? '' : ' · un de plus, tes trois missions du jour faites'}`}
      </span>
      {vue.enCours?.question && (
        <span className="small inv-en-route">{`Ton assaut sur ${dansUnePhrase(nomDe(vue.enCours.territoire))} t’attend · question ${vue.enCours.question.index + 1} sur ${vue.enCours.total}`}</span>
      )}
    </div>
  )
}

/** Un front en ligne, sa figure devant : la liste nomme ce que la carte montre. */
function LigneDeFront({ t, bataille, onOuvrir }: { t: TerritoireVu; bataille: BatailleVue | null; onOuvrir: () => void }) {
  const x = territoire(t.cle)!
  const signes = [`Anneau ${x.anneau}`, difficulteDuMelange(regleDeLAnneau(x.anneau).melange)]
  // La bataille d'abord : c'est là qu'on se retrouve aujourd'hui — la liste est le chemin du clavier et du lecteur d'écran.
  if (bataille) signes.unshift(`Bataille ${bonusDit(bataille.bonus)} · ${bataille.justes} sur ${bataille.objectif}`)
  // L'escouade d'un bastion se dit même un jour de bataille : depuis la charge, elle s'y complète comme un autre jour.
  if (x.bastion) signes.push(t.escouade ? `escouade ${t.escouade.reussis.length} sur ${ESCOUADE.resistants}` : 'bastion')
  if (t.breches.length > 0) signes.push('brèche ×2')
  if (t.resistantsDuJour > 0) signes.push(`${t.resistantsDuJour} aujourd’hui`)
  return (
    <button type="button" className="inv-ligne" onClick={onOuvrir}>
      <span className="inv-ligne-figure" aria-hidden="true">
        <FigureDeLInvasion qui={occupantDe(t.cle)} />
      </span>
      <span className="inv-ligne-corps">
        <b>{x.nom}</b>
        <span className="inv-ligne-signes">{signes.join(' · ')}</span>
        <span className="inv-jauge" aria-hidden="true">
          <i style={{ width: `${pourcent(t)}%` }} />
        </span>
      </span>
      <span className="inv-ligne-pct">
        {`${pourcent(t)} %`}
        <span className="sr-only"> d’emprise</span>
      </span>
      <Icon name="chevron-right" />
    </button>
  )
}

// ── Un territoire ─────────────────────────────────────────────────────────

function JaugeDEmprise({ t, titre, avant }: { t: TerritoireVu; titre: string; avant?: TerritoireVu | null }) {
  return (
    <div className="inv-emprise">
      <div className="inv-emprise-tete">
        <span className="label">{titre}</span>
        <span>
          {avant && avant.emprise !== t.emprise ? (
            <>
              {`${avant.emprise} → `}
              <b>{t.emprise}</b>
            </>
          ) : (
            <b>{t.emprise}</b>
          )}
          {` sur ${t.max}`}
        </span>
      </div>
      <span className="inv-jauge inv-jauge-grande" aria-hidden="true">
        <i style={{ width: `${pourcent(t)}%` }} />
      </span>
    </div>
  )
}

/** L'icône d'un front, celle de son sujet — la série et les parcours de thème la montrent déjà : un drapeau, un ballon. */
const iconeDuFront = (front: string): IconName => {
  const s = sujetParCle(front)
  return s ? iconeDuSujet(s) : 'flag'
}

type PropsDeLaFiche = { vue: VueDeLInvasion; cle: string; busy: boolean; erreur: string; onFermer: () => void; onLancer: (cle: string, front: string, achat?: boolean) => void }

/**
 * La fiche d'un territoire touché sur la carte, qui monte du bas sans la
 * cacher (le choix du propriétaire du 10 décembre 2026 : « une fiche monte du
 * bas »). **Elle tient sans défiler** (le même, le soir : « que les fronts et
 * lancer l'assaut tienne sans avoir besoin de Scroll […] mettre les détails
 * dans un petit bouton "i" […] favoriser l'esthétique et la compréhension
 * rapide visuel car en général trop de texte et les gens ne lisent pas ») : à
 * l'œil, sa figure et son nom, l'emprise en une barre, ce qui la porte en
 * pastilles, ses deux ou trois fronts et « Lancer l'assaut » — la fiche d'avant les
 * passait sous le bouton collé, en 360 × 640. Le reste — les règles,
 * ce qu'elle ouvre, qui le repousse — derrière le « i ». Libre,
 * qui l'a libéré et son tableau d'honneur.
 */
function FicheDuTerritoire(props: PropsDeLaFiche) {
  const x = territoire(props.cle)
  const t = props.vue.territoires.find(v => v.cle === props.cle)
  const nom = x?.nom ?? BASE.nom
  const [infos, setInfos] = useState(false)
  const enJeu = !!x && !!t && !t.libere
  // « Libre depuis », jamais « Libéré le » : le participe ne s'accorderait ni avec l'Irlande ni avec les Pays-Bas.
  const sous = !x || !t ? 'Ta base' : t.libere ? `Libre depuis le ${jourEnToutesLettres(jourDe(t.libere.le))}` : `Anneau ${x.anneau} · ${difficulteDuMelange(regleDeLAnneau(x.anneau).melange)}`
  return (
    <section className="inv-fiche" aria-labelledby="inv-fiche-nom">
      <header className="inv-fiche-tete">
        {/* Qui on y combat, petit — la carte le montre en grand au-dessus ; libre, qui l'a libéré. */}
        <span className={'inv-fiche-figure' + (!x || t?.libere ? ' libre' : '')} aria-hidden="true">
          {!x || !t ? <Icon name="star" /> : t.libere ? t.libere.dernier ? <AvatarEnLigne de={t.libere.dernier} /> : <Icon name="star" /> : <FigureDeLInvasion qui={occupantDe(props.cle)} />}
        </span>
        <div className="inv-fiche-titre">
          <h2 id="inv-fiche-nom">{nom}</h2>
          <span className="inv-fiche-sous">{sous}</span>
        </div>
        {enJeu && (
          <button type="button" className={'inv-hud-rond inv-fiche-i' + (infos ? ' actif' : '')} aria-pressed={infos} aria-label="Les détails du territoire" onClick={() => setInfos(i => !i)}>
            <Icon name="info" />
          </button>
        )}
        <button type="button" className="inv-hud-rond inv-fiche-fermer" aria-label="Fermer la fiche" onClick={props.onFermer}>
          <Icon name="x" />
        </button>
      </header>
      <div className="inv-fiche-corps">
        {!x || !t ? (
          <p className="small muted">La base des résistants : d’ici partent tous les assauts. Les Amnésiens ne l’ont jamais prise.</p>
        ) : t.libere ? (
          <TerritoireLibre vue={props.vue} t={t} busy={props.busy} erreur={props.erreur} onLancer={props.onLancer} />
        ) : (
          <CorpsDuTerritoire {...props} infos={infos} onInfos={setInfos} />
        )}
      </div>
    </section>
  )
}

/**
 * Un territoire libre : le dernier coup, et qui l'a repris. Le lieu de la bataille libéré dans la journée (le 15 décembre
 * 2026) offre encore la charge, tant qu'elle reste à mener ou à reprendre : la bataille continue jusqu'à minuit, et son
 * coup tombera sur l'ennemi le plus fort du front — une ligne et le bouton, rien d'autre de neuf.
 */
function TerritoireLibre({ vue, t, busy, erreur, onLancer }: { vue: VueDeLInvasion; t: TerritoireVu; busy: boolean; erreur: string; onLancer: PropsDeLaFiche['onLancer'] }) {
  const bataille = batailleSur(vue, t.cle)
  const enRoute = vue.enCours?.question && vue.enCours.charge && vue.enCours.territoire === t.cle
  const charge = bataille && (enRoute || vue.charge?.etat === 'a-mener') ? bataille : null
  return (
    <section className="inv-libere">
      {charge && (
        <>
          <p className="small">La bataille continue jusqu’à minuit : son coup tombera sur le front le plus tenu.</p>
          {erreur && (
            <p className="error" role="alert">
              {erreur}
            </p>
          )}
          <SousLePouce>
            <button type="button" className="btn btn-primary btn-big btn-block" aria-disabled={busy || undefined} onClick={() => !busy && onLancer(t.cle, charge.sujet)}>
              <Icon name={enRoute ? 'play' : 'swords'} />
              {enRoute ? 'Reprendre la charge' : 'Mener la charge'}
            </button>
          </SousLePouce>
        </>
      )}
      <p className="small">
        {'Le dernier coup est venu de '}
        {t.libere?.dernier ? (
          <>
            <AvatarEnLigne de={t.libere.dernier} /> <b>{t.libere.dernier.prenom}</b>
          </>
        ) : (
          'un résistant'
        )}
        .
      </p>
      <TableauDHonneur t={t} moi={vue.moi} titre="Son tableau d’honneur" dansUneCarte />
    </section>
  )
}

function CorpsDuTerritoire({ vue, cle, busy, erreur, onLancer, infos, onInfos }: PropsDeLaFiche & { infos: boolean; onInfos: (infos: boolean) => void }) {
  const x = territoire(cle)!
  const t = vue.territoires.find(v => v.cle === cle)!
  const enCours = vue.enCours?.question ? vue.enCours : null
  const ici = enCours?.territoire === cle ? enCours : null
  const ailleurs = enCours && !ici ? enCours : null
  // La bataille du jour, si elle se livre ici : sa charge se pose en premier, choisie d'office tant qu'elle reste à mener
  // (le 14 décembre 2026) ; les fronts d'assaut se serrent dessous.
  const bataille = batailleSur(vue, cle)
  const charge = bataille ? vue.charge : null
  const menee = charge?.etat === 'menee'
  // Un assaut laissé sur un front parti se pose en grand lui aussi (`frontsDeLaFiche`).
  const { tete, autres } = frontsDeLaFiche(x.fronts, bataille?.sujet ?? null, ici?.front ?? null, t.surprise)
  // L'assaut laissé ici reprend son front ; sinon la charge qui reste à mener, ou le front d'une brèche ouverte, qui double
  // tout ; sa charge menée, un front d'assaut. Il survit aux détails.
  // Jamais un front que la fiche n'offre pas : la vue ne dit que les brèches des fronts du jour, et la fiche ne choisit
  // de brèche que parmi ceux qu'elle montre — l'une ou l'autre seule laisserait « Lancer l'assaut » sur un refus.
  const [front, setFront] = useState(
    () => ici?.front ?? (bataille && !menee ? bataille.sujet : null) ?? t.breches.find(b => b.front !== bataille?.sujet && (b.front === tete || autres.includes(b.front)))?.front ?? autres[0] ?? x.fronts[0],
  )
  // La charge choisie : elle a son geste — « Mener la charge », gratuite —, jamais l'achat à sa place. Un assaut ordinaire
  // laissé hier sur ce thème, lui, se reprend en assaut.
  const chargeChoisie = !!bataille && front === bataille.sujet && !(ici && !ici.charge)
  const { faits, parJour, prix, solde } = vue.assautsDuJour
  const reste = Math.max(0, parJour - faits)
  const empeche = !vue.ouverte
    ? 'La saison est finie : rendez-vous à la prochaine'
    : !t.auFront && !ici
      ? x.cle === VAISSEAU
        ? `Le vaisseau-mère s’ouvre à ${VAISSEAU_A} territoires libres`
        : 'Pas encore au front : libère d’abord un de ses voisins'
      : null
  // Ses assauts du jour faits, renfort compris (le choix du propriétaire du 12 décembre 2026) : le geste devient l'achat,
  // son prix écrit dessus, puis sa confirmation — deux touchers, comme à la boutique : rien ne se dépense au premier.
  // Sans le solde, il dit ce qui manque plutôt qu'un geste éteint sans un mot.
  const aAcheter = !empeche && !ici && !ailleurs && reste === 0 && !chargeChoisie
  const manque = aAcheter && solde !== undefined ? Math.max(0, prix - solde) : 0
  const [confirmer, setConfirmerBrut] = useState(false)
  // « Confirmer » paraît sous le doigt qui vient de toucher « Un assaut de plus » (le 17 décembre 2026) : un double
  // toucher achetait sans confirmation — 200 confettis. Ses deux gestes ignorent la demi-seconde qui suit leur
  // apparition (`gesteAccepte`, la garde de la console, du quiz du jour et du Cabinet) : un toucher qui y tombe visait
  // le bouton d'avant.
  const confirmerDepuis = useRef<number | null>(null)
  const setConfirmer = (oui: boolean) => {
    if (oui) confirmerDepuis.current = performance.now()
    setConfirmerBrut(oui)
  }
  const confirmationTouchee = () => gesteAccepte(confirmerDepuis.current, performance.now())
  // L'achat n'a pas de ligne à lui : son prix sur le bouton dit déjà pourquoi, et une ligne de plus rallongeait la fiche
  // de 26 px (380 en 360 × 640) ; le renfort à gagner, le tableau de bord le dit.
  const raison = empeche ?? (ailleurs ? (ailleurs.charge ? 'Ta charge t’attend : finis-la d’abord' : `Ton assaut sur ${dansUnePhrase(nomDe(ailleurs.territoire))} t’attend : finis-le d’abord`) : null)
  if (infos) return <InfosDuTerritoire vue={vue} t={t} onRetour={() => onInfos(false)} />
  return (
    <>
      <div className="inv-fiche-etat">
        <span className="inv-fiche-etat-nom" aria-hidden="true">
          Emprise
        </span>
        <span className="inv-jauge inv-jauge-grande" aria-hidden="true">
          <i style={{ width: `${pourcent(t)}%` }} />
          {/* Ce que l'escouade garde, au bout de l'emprise : ce qui tombera quand elle sera complète. */}
          {!!t.escouade && t.escouade.enAttente > 0 && <i className="inv-jauge-escouade" style={{ left: `${pourcent({ emprise: Math.max(0, t.emprise - t.escouade.enAttente), max: t.max })}%`, width: `${pourcent({ emprise: Math.min(t.emprise, t.escouade.enAttente), max: t.max })}%` }} />}
          {/* La jauge de la bataille, d'or, sur la barre d'emprise : ce qui tombera à minuit si elle se remplit. Jamais
              par-dessus celle de l'escouade : deux ors ne se liraient plus, et sa pastille dit déjà le compte. */}
          {bataille && !t.escouade?.enAttente && <i className="inv-jauge-bataille" style={{ width: `${Math.min(100, Math.round((100 * bataille.justes) / Math.max(1, bataille.objectif)))}%` }} />}
        </span>
        <b className="inv-fiche-pct">
          {`${pourcent(t)} %`}
          <span className="sr-only"> d’emprise des Amnésiens</span>
        </b>
      </div>
      <PastillesDuTerritoire vue={vue} t={t} onInfos={() => onInfos(true)} />
      {x.bastion && <LigneDeLEscouade t={t} moi={vue.moi} maintenant={vue.maintenant} onInfos={() => onInfos(true)} />}
      <fieldset className={'inv-choix' + (bataille ? ' inv-choix-bataille' : '')}>
        <legend className="label">Choisis ton front</legend>
        {(() => {
          const unFront = (f: string, serre: boolean) => {
            const b = t.breches.find(y => y.front === f)
            const deBataille = bataille?.sujet === f
            // Sa charge menée, son front le dit et ne se choisit plus : un front d'assaut l'est d'office.
            const verrouille = (!!ici && ici.front !== f) || (deBataille && menee && !ici)
            // La surprise du jour, sous son vrai nom, sa pastille « Surprise » : le dé dit qu'elle est tirée au sort.
            const deSurprise = t.surprise === f && !deBataille
            return (
              <label key={f} className={'inv-choix-front' + (front === f ? ' choisi' : '') + (verrouille ? ' verrouille' : '') + (serre ? ' serre' : '') + (deBataille ? ' de-bataille' : '')}>
                <input className="inv-choix-radio" type="radio" name="front" value={f} checked={front === f} disabled={verrouille} onChange={() => setFront(f)} />
                <span className="inv-choix-icone" aria-hidden="true">
                  {/* Serrée, la surprise prend le dé pour icône : une pastille de plus ne lui laissait qu'une lettre. */}
                  <Icon name={deSurprise && serre ? 'dice' : iconeDuFront(f)} />
                </span>
                {/* Serré, le front d'un pays se dit court (« Chine »), un thème sans son article (`nomSerre`). */}
                <b className="inv-choix-nom">
                  {serre ? (f === x.cle ? x.court : nomSerre(f)) : nomDuFront(f)}
                  {/* La charge se dit sur son front même, en bref : gratuite, une fois — puis ce qu'elle a fait. */}
                  {deBataille && !serre && charge && (
                    <small className="inv-choix-charge">
                      {menee
                        ? `Ta charge : ${charge.justes} bonne${charge.justes > 1 ? 's' : ''} réponse${charge.justes > 1 ? 's' : ''}`
                        : charge.etat === 'en-cours'
                          ? 'Ta charge t’attend jusqu’à minuit'
                          : 'Ta charge · une fois, gratuite'}
                    </small>
                  )}
                </b>
                {deBataille && bataille && (
                  <span className="inv-pastille or">
                    <Icon name="swords" />
                    {bonusDit(bataille.bonus)}
                    <span className="sr-only">, la charge de la bataille du jour : sa difficulté monte, trois vies</span>
                  </span>
                )}
                {deSurprise &&
                  (serre ? (
                    <span className="sr-only">, surprise : un thème tiré au sort, qui change à minuit</span>
                  ) : (
                    <span className="inv-pastille">
                      <Icon name="dice" />
                      Surprise
                      <span className="sr-only">, un thème tiré au sort, qui change à minuit</span>
                    </span>
                  ))}
                {ici?.front === f && !deBataille && (
                  <span className="inv-pastille or">
                    <Icon name="play" />
                    {serre ? <span className="sr-only">En cours</span> : 'En cours'}
                  </span>
                )}
                {b && (
                  <span className="inv-pastille or">
                    {b.par && !serre && <AvatarEnLigne de={b.par} />}
                    {'×2'}
                    <span className="sr-only">{`, brèche${b.par ? ` de ${b.par.prenom}` : ''} ${jusquaLHeure(b.jusqua, vue.maintenant)}`}</span>
                  </span>
                )}
              </label>
            )
          }
          // Le jour de la bataille, son front en grand, les autres serrés sur une rangée : la fiche tient sans défiler.
          return tete ? (
            <>
              {unFront(tete, false)}
              <div className="inv-choix-serres">{autres.map(f => unFront(f, true))}</div>
            </>
          ) : (
            autres.map(f => unFront(f, false))
          )
        })()}
      </fieldset>
      {erreur && (
        <p className="error" role="alert">
          {erreur}
        </p>
      )}
      {aAcheter && confirmer ? (
        // La confirmation, un choix d'un instant comme un dialogue : deux gestes côte à côte, hors du cadre collé — un
        // seul geste par cadre (`sous-le-pouce.test.ts`) —, à la place exacte du bouton qu'elle remplace ; la fiche ne
        // défile pas en 360 × 640 (`rendu-invasion.ts`).
        <div className="inv-achat">
          <button
            type="button"
            className="btn btn-big"
            onClick={() => {
              if (confirmationTouchee()) setConfirmer(false)
            }}
          >
            Annuler
          </button>
          <button
            type="button"
            className="btn btn-primary btn-big"
            aria-disabled={busy || undefined}
            onClick={() => {
              if (busy || !confirmationTouchee()) return
              setConfirmer(false)
              onLancer(cle, front, true)
            }}
          >
            {`Confirmer · ${enConfettis(prix)}`}
          </button>
        </div>
      ) : (
        <SousLePouce>
          <button
            type="button"
            className={'btn btn-big btn-block' + (aAcheter && manque > 0 ? '' : ' btn-primary')}
            aria-disabled={busy || !!empeche || (aAcheter && manque > 0) || undefined}
            onClick={() => {
              if (busy || empeche) return
              if (aAcheter) {
                if (manque === 0) setConfirmer(true)
              } else if (ailleurs) onLancer(ailleurs.territoire, ailleurs.front)
              else onLancer(cle, ici?.front ?? front)
            }}
          >
            <Icon name={ici || ailleurs ? 'play' : 'swords'} />
            {aAcheter
              ? manque > 0
                ? `Il te manque ${manque > 1 ? `${formatNumber(manque)} confettis` : 'un confetti'}`
                : `Un assaut de plus · ${enConfettis(prix)}`
              : ici?.charge || ailleurs?.charge
                ? 'Reprendre la charge'
                : ici || ailleurs
                  ? 'Reprendre l’assaut'
                  : chargeChoisie
                    ? 'Mener la charge'
                    : 'Lancer l’assaut'}
          </button>
        </SousLePouce>
      )}
      {/* Une ligne, seulement quand le geste ne part pas d'ici, ou qu'il se paie : ce qui va de soi se lit derrière le « i ». */}
      {raison && <p className="small muted centre inv-fiche-raison">{raison}</p>}
    </>
  )
}

/** « 🎊 200 », le prix tel que la boutique l'écrit (`enConfettis`, `shared/rayons.ts`, que la carte n'importe pas : ses catalogues). */
const enConfettis = (n: number) => `🎊 ${formatNumber(n)}`

/**
 * Ce qui porte un front, en pastilles qu'on lit d'un coup d'œil : le tir groupé du jour (combien y sont passés, sur trois,
 * puis +25 %), la bataille du jour. Chacune se dit en entier à l'oreille,
 * et se touche : elle ouvre les détails.
 */
function PastillesDuTerritoire({ vue, t, onInfos }: { vue: VueDeLInvasion; t: TerritoireVu; onInfos: () => void }) {
  const groupe = t.resistantsDuJour >= RESISTANTS_DU_TIR_GROUPE
  const bataille = batailleSur(vue, t.cle)
  return (
    <ul className="inv-pastilles">
      {bataille && (
        <li>
          <button type="button" className="inv-pastille or" onClick={onInfos}>
            <Icon name="swords" />
            {`Bataille ${bonusDit(bataille.bonus)} · ${bataille.justes}/${bataille.objectif}`}
            <span className="sr-only">{`, ${bataille.justes} bonnes réponses sur ${bataille.objectif} : seules les charges la font, et ce qu'elles reprennent attend minuit`}</span>
          </button>
        </li>
      )}
      <li>
        <button type="button" className={'inv-pastille' + (groupe ? ' or' : '')} onClick={onInfos}>
          <Icon name="users" />
          {/* Le mot reste : « 2/3 » seul ne disait rien à qui n'a pas lu les règles. */}
          {`Tir groupé ${groupe ? '+25 %' : `${t.resistantsDuJour}/${RESISTANTS_DU_TIR_GROUPE}`}`}
          <span className="sr-only">{`, ${phraseDuTirGroupe(t.resistantsDuJour)}`}</span>
        </button>
      </li>
    </ul>
  )
}

/**
 * L'escouade d'un bastion, sous ses pastilles : ce qui lui manque et ce qu'elle garde (le 22 décembre 2026). En pastille
 * — deux avatars, « 2/3 · 12 h » —, le propriétaire lui-même ne savait pas comment y entrer.
 */
function LigneDeLEscouade({ t, moi, maintenant, onInfos }: { t: TerritoireVu; moi: string; maintenant: number; onInfos: () => void }) {
  const e = t.escouade
  const heures = e ? Math.max(1, Math.ceil((e.echeance - maintenant) / 3_600_000)) : 0
  return (
    <button type="button" className="inv-ligne-escouade" onClick={onInfos}>
      <Icon name="shield" />
      <span>
        <b>{`Escouade : ${manqueALEscouade(t)}`}</b>
        <small>
          {e
            ? `${e.reussis.some(r => r.id === moi) ? 'Tu y es · ' : ''}${emprise(e.enAttente)} prêts à tomber · encore ${heures} h`
            : `À ${ESCOUADE.resistants}, tout tombe d’un coup, ${bonusDit(ESCOUADE_COMPLETE)}`}
        </small>
      </span>
      {e && e.reussis.length > 0 && (
        <span className="inv-ligne-escouade-avatars">
          {e.reussis.map(r => (
            <AvatarEnLigne key={r.id} de={r} />
          ))}
        </span>
      )}
    </button>
  )
}

/** L'escouade d'un bastion en une phrase : comment y entrer, et ce qu'elle fait — à qui y est déjà, ce qu'elle attend. */
function phraseDeLEscouade(t: TerritoireVu, moi: string, maintenant: number): string {
  const e = t.escouade
  const but = `tout tombe d’un coup, ${bonusDit(ESCOUADE_COMPLETE)}`
  const sinon = e ? ` Sinon, sans bonus, dans ${Math.max(1, Math.ceil((e.echeance - maintenant) / 3_600_000))} h.` : ''
  const la = e?.reussis ?? []
  const manque = Math.max(1, ESCOUADE.resistants - la.length)
  if (la.some(r => r.id === moi)) return `Tu es dans l’escouade. Encore ${manque} joueur${manque > 1 ? 's' : ''} à ${SEUIL_D_UN_ASSAUT}/${QUESTIONS_PAR_ASSAUT}, et ${but}.${sinon}`
  const geste = `Réussis un assaut ici (${SEUIL_D_UN_ASSAUT}/${QUESTIONS_PAR_ASSAUT}) pour `
  if (la.length === 0) return `${geste}lancer l’escouade : à ${ESCOUADE.resistants} joueurs, ${but}.${sinon}`
  const noms = enUneListe(la.map(r => r.prenom))
  return manque === 1 ? `${geste}compléter l’escouade de ${noms} : ${but}.${sinon}` : `${geste}rejoindre ${noms} dans l’escouade : à ${ESCOUADE.resistants}, ${but}.${sinon}`
}

/** Le plus de lignes que dit le « i » : ce qui compte ici, maintenant. */
const LIGNES_DU_I = 3

/**
 * Le « i » d'un territoire : trois lignes au plus, ce qui compte ici et maintenant, la plus pressante d'abord, puis qui
 * le repousse (le propriétaire, le 22 décembre 2026 : « il y a vraiment beaucoup trop de textes. Je ne suis même pas sûr
 * que ça m'aide à comprendre »). Il disait toutes les règles d'un coup — deux cent trente-cinq mots aux États-Unis,
 * l'escouade tout en bas. Une ligne de plus en pousse une autre dehors.
 */
function InfosDuTerritoire({ vue, t, onRetour }: { vue: VueDeLInvasion; t: TerritoireVu; onRetour: () => void }) {
  const x = territoire(t.cle)!
  const bataille = batailleSur(vue, t.cle)
  const ouvre = voisinsDe(t.cle).filter(v => {
    const w = vue.territoires.find(y => y.cle === v)
    return !!w && !w.libere && !w.auFront
  })
  const breche = t.breches[0]
  const lignes: { icone: IconName; or?: boolean; texte: string }[] = []
  if (x.bastion) {
    lignes.push({ icone: 'shield', or: true, texte: phraseDeLEscouade(t, vue.moi, vue.maintenant) })
  }
  if (bataille) {
    const manque = ceQuiManqueALaBataille(bataille)
    lignes.push({ icone: 'swords', or: true, texte: `Bataille : ${manque ? `${manque} avant minuit, et les charges tombent ${tombeAuBonus(bataille.bonus)}.` : `gagnée ! Les charges tombent ${tombeAuBonus(bataille.bonus)} à minuit.`}` })
  }
  if (breche) lignes.push({ icone: 'zap', or: true, texte: `Brèche${breche.par ? ` de ${breche.par.prenom}` : ''} : ×2 sur ${dansUnePhrase(nomDuFront(breche.front))}, ${jusquaLHeure(breche.jusqua, vue.maintenant)}.` })
  const manqueAuTir = RESISTANTS_DU_TIR_GROUPE - t.resistantsDuJour
  lignes.push({ icone: 'users', or: manqueAuTir <= 0, texte: manqueAuTir <= 0 ? 'Tir groupé : +25 % ici, pour tous, jusqu’à minuit.' : `Tir groupé : encore ${manqueAuTir} joueur${manqueAuTir > 1 ? 's' : ''} ici aujourd’hui, et c’est +25 % pour tous.` })
  if (ouvre.length > 0) lignes.push({ icone: 'flag', texte: `Une fois libre, ${enUneListe(ouvre.map(v => dansUnePhrase(nomDe(v))))} ${ouvre.length > 1 ? 'passent' : 'passe'} au front.` })
  lignes.push({ icone: 'target', texte: 'Plus la question est dure, plus elle frappe fort, même dans un assaut raté.' })
  return (
    <>
      <JaugeDEmprise t={t} titre="Emprise" />
      <ul className="inv-infos">
        {lignes.slice(0, LIGNES_DU_I).map(l => (
          <li key={l.icone} className={l.or ? 'or' : undefined}>
            <Icon name={l.icone} />
            <span>{l.texte}</span>
          </li>
        ))}
      </ul>
      <TableauDHonneur t={t} moi={vue.moi} titre="Ils le repoussent" />
      <button type="button" className="btn btn-block" onClick={onRetour}>
        <Icon name="swords" />
        Revenir aux fronts
      </button>
    </>
  )
}

// ── L'assaut ──────────────────────────────────────────────────────────────

/**
 * Un assaut : l'emprise qui fond, la barre de ses dix questions, la question, sa révélation — sans vies. Une charge (le
 * 14 décembre 2026) : ses trois vies à la place de la barre, comme une série de la campagne, « Question 7 » sans « sur
 * 24 » — elle va aussi loin qu'elle peut —, la marche de la question, et ce qu'elle reprend attend minuit.
 */
function EcranDeLAssaut({
  ecran,
  vue,
  busy,
  erreur,
  onRepondre,
  onSuivante,
  onPartir,
  onSignaler,
}: {
  ecran: Extract<Ecran, { e: 'assaut' }>
  vue: VueDeLInvasion | null
  busy: boolean
  erreur: string
  onRepondre: (i: number) => void
  onSuivante: () => void
  onPartir: () => void
  onSignaler: () => void
}) {
  const { assaut: a, question: q, reponse: r, territoire: t } = ecran
  const x = territoire(a.territoire)
  const charge = a.charge
  const reste = Math.max(0, a.seuil - a.justes)
  const restantes = a.total - a.justes - a.fausses
  const gain = r?.juste ? ecran.gain : null
  return (
    <div className="player-shell campagne sentiers inv-page">
      <div className="quiz-player epreuve">
        {/* Rien ne se perd : l'assaut attend sur la carte, et chaque bonne réponse a déjà compté. */}
        {!r?.assaut.finie && <Sortie vers="Partir" href={PAGE_DE_L_INVASION} onClick={onPartir} />}
        <div className="quiz-topbar">
          {charge ? (
            <>
              {/* « Question 7 », d'un bloc : coupé, le numéro restait seul sur sa ligne à côté des cœurs. */}
              <span className="label">{`${x?.court ?? 'Charge'}\u00a0· Charge\u00a0· question\u00a0${q.index + 1}`}</span>
              <Vies restantes={charge.vies} />
            </>
          ) : (
            <>
              <span className="label">{`${x?.court ?? 'Assaut'} · question ${q.index + 1}/${a.total}`}</span>
              {vue && <span className="label">{`assaut ${Math.min(vue.assautsDuJour.faits, vue.assautsDuJour.parJour)} sur ${vue.assautsDuJour.parJour}`}</span>}
            </>
          )}
        </div>
        {t && (
          <div className="inv-emprise-assaut">
            {/* L'ennemi d'en face, petit, qui recule sous chaque bonne réponse : rejouée à chaque révélation (`key`). */}
            <FigureDeLInvasion key={`${q.index}-${r ? (r.juste ? 'touche' : 'rate') : 'attend'}`} qui={occupantDe(a.territoire)} className={'inv-adversaire' + (r?.juste ? ' inv-frappe' : '')} />
            <JaugeDEmprise t={t} titre={`Emprise sur ${dansUnePhrase(x?.nom ?? '')}`} />
            {ecran.repris > 0 && <span className="small muted">{`Tu en as déjà repris ${emprise(ecran.repris)} pendant cet assaut`}</span>}
          </div>
        )}
        {charge ? (
          // Une charge n'a pas de seuil : ce qui compte, ses bonnes réponses, et la difficulté qui monte.
          <p className="epreuve-legende inv-charge-legende">
            <b>{a.justes}</b>
            {` bonne${a.justes > 1 ? 's' : ''} réponse${a.justes > 1 ? 's' : ''} · la difficulté monte`}
          </p>
        ) : (
        <div className="epreuve-barre">
          <BarreDEpreuve justes={a.justes} fausses={a.fausses} seuil={a.seuil} total={a.total} neuve={r ? (r.juste ? 'ok' : 'ko') : null} />
          <div className="epreuve-legende">
            {a.reussi ? (
              <span>
                <b>Assaut réussi !</b>
                {t?.libere ? ' Le territoire est libre' : restantes > 0 ? ' Chaque bonne réponse compte encore' : ''}
              </span>
            ) : a.fausses > a.total - a.seuil ? (
              <span>Il ne se réussira plus, mais chaque bonne réponse compte</span>
            ) : (
              <span>
                <b>{a.justes}</b>
                {` bonne${a.justes > 1 ? 's' : ''} · encore `}
                <b>{reste}</b>
                {' pour réussir l’assaut'}
              </span>
            )}
          </div>
        </div>
        )}
        <span className="label quiz-categorie">{[NOM_NIVEAU[q.niveau], nomDuFront(a.front)].join(' · ')}</span>
        <h2 className={'quiz-question' + questionSizeClass(q.texte)}>{espacesFines(q.texte)}</h2>
        {!r ? (
          <div className={'ans-grid' + answersSizeClass(q.reponses)}>
            {q.reponses.map((rep, i) => (
              <button key={i} className="ans-btn" aria-disabled={busy || undefined} {...toucher(() => onRepondre(i))}>
                <Shape index={i} />
                <span className="ans-text">{espacesFines(rep)}</span>
              </button>
            ))}
          </div>
        ) : (
          <>
            <div className={'card result-banner ' + (r.juste ? 'result-ok' : 'result-ko')} role="status">
              <NicheALaRevelation cle={`invasion:${a.id}:${q.index}`} reaction={reactionDuSolo(r.juste, rareEnCampagne(q.niveau))} />
              {r.juste && gain ? (
                <>
                  <span className="big">{gain.escouade ? '🎊' : gain.enAttente ? `🎊 ${emprise(gain.valeur)}` : `🎊 −${emprise(gain.valeur)}`}</span>
                  <p>
                    {gain.escouade === 'complete'
                      ? 'L’escouade est complète : tout tombe d’un coup !'
                      : gain.escouade === 'deja-libre'
                        ? 'Juste ! Le territoire est déjà libre'
                      : gain.enAttente
                      ? `Juste ! ${emprise(gain.valeur)} d’emprise attendent ${gain.minuit ? 'minuit et la bataille' : 'l’escouade'} (${gain.texte})`
                      : `Juste ! −${emprise(gain.valeur)} d’emprise (${gain.texte})`}
                    {r.xp > 0 ? ` · +${r.xp} XP` : ''}
                  </p>
                  <GerbeDeJuste />
                </>
              ) : (
                <>
                  <span className="result-icon">
                    <Icon name="x-circle" />
                  </span>
                  <p>Raté… les Amnésiens tiennent bon</p>
                </>
              )}
              <p className="muted">
                La bonne réponse : <Shape index={r.bonne} inline />
                <strong>{espacesFines(q.reponses[r.bonne])}</strong>
              </p>
            </div>
            {r.anecdote && (
              <p className="card anecdote">
                <Icon name="message" />
                <span>
                  <b>Le saviez-vous ?</b> {espacesFines(r.anecdote)}
                </span>
              </p>
            )}
            {/* Sous le pouce, comme après chaque réponse de la campagne (`SousLePouce`). */}
            <SousLePouce>
              <button type="button" className="btn btn-primary btn-big btn-block" onClick={onSuivante}>
                {r.assaut.finie ? (charge ? 'Voir ce qu’elle a fait' : 'Voir ce qu’il a repris') : 'Question suivante'}
              </button>
            </SousLePouce>
            <button type="button" className="lien-signaler link-inline small" onClick={onSignaler}>
              Signaler une erreur dans cette question
            </button>
          </>
        )}
        {erreur && (
          <p className="error" role="alert">
            {erreur}
          </p>
        )}
      </div>
    </div>
  )
}

// ── La fin d'un assaut ────────────────────────────────────────────────────

/** Ce qu'un assaut a repris, poste par poste ; le territoire libéré s'il l'a été ; ce qu'il rapporte ; la suite. */
function FinDeLAssaut({
  fin,
  vue,
  busy,
  erreur,
  onCorrection,
  onRelancer,
  onCarte,
  onVoter,
}: {
  fin: Extract<Ecran, { e: 'fin' }>
  vue: VueDeLInvasion | null
  busy: boolean
  erreur: string
  onCorrection: () => void
  onRelancer: () => void
  onCarte: () => void
  /** Le vote de demain qui reste à poser (`voteASignaler`) : mène à sa feuille ; null, rien à signaler. */
  onVoter: (() => void) | null
}) {
  const r = fin.reponse
  const a = r.assaut
  const x = territoire(a.territoire)
  const d = r.detail
  const apres = r.territoire ?? fin.territoire
  const niveau = useNiveauRelu(fin.xp > 0)
  const libereIci = !!apres?.libere && !fin.avant?.libere
  // Ce que la libération ouvre : les voisins au front sur la carte relue, qui ne l'étaient pas au départ.
  const ouverts = libereIci && vue ? voisinsDe(a.territoire).filter(v => !fin.frontsAvant.includes(v) && vue.territoires.some(w => w.cle === v && w.auFront)) : []
  // Une charge ne se relance pas (le 14 décembre 2026) : une par jour, le bouton du pouce dit « Retour à la carte ».
  const charge = !!a.charge
  const reste = vue ? Math.max(0, vue.assautsDuJour.parJour - vue.assautsDuJour.faits) : 0
  const peutRelancer = !charge && !!vue?.ouverte && reste > 0 && !!apres && !apres.libere && !vue.enCours?.question
  // L'écran de fin prend la place de la dernière question, son bouton du pouce celle de « Voir la fin » : un double
  // toucher y tombait sur « Relancer l'assaut », qui prend un assaut du jour (le 17 décembre 2026). Relancer ignore la
  // demi-seconde qui suit son apparition (`gesteAccepte`) ; « Retour à la carte », qui ne coûte rien, passe tout de suite.
  const relancerDepuis = useRef<number | null>(null)
  useLayoutEffect(() => {
    relancerDepuis.current = peutRelancer ? performance.now() : null
  }, [peutRelancer])
  const auPouce = () => {
    if (!peutRelancer) return onCarte()
    if (gesteAccepte(relancerDepuis.current, performance.now())) onRelancer()
  }
  const s = a.justes > 1 ? 's' : ''
  const perdu = d ? Math.round(d.base + d.bonus + d.reussi + d.tirGroupe - d.enAttente - d.tombe) : 0
  // Le plus fort bonus du front, nommé : ils ne s'additionnent pas. Seule une charge prend celui de la bataille — de son
  // départ, même dénouée depuis : c'est elle qui l'a fait tomber ; un assaut, une brèche ou son escouade.
  // La brèche qu'il ouvre porte sa dernière réponse : hors d'un bastion, ce n'est jamais une escouade.
  const nomDuBonus = charge
    ? `La bataille gagnée ${bonusDit(fin.bataille?.bonus ?? BATAILLE)}`
    : fin.avant?.breches.some(b => b.front === a.front) || !x?.bastion || (a.breche && apres?.escouade)
      ? `La brèche ${bonusDit(BRECHE)}`
      : `L’escouade complète ${bonusDit(ESCOUADE_COMPLETE)}`
  // Une charge : tout ce qu'elle a repris tombera à minuit, au bonus si la bataille est gagnée — et la page dit ce qui
  // lui manque encore, jamais « si la jauge est pleine » quand il manque un résistant. Un assaut ordinaire sur le lieu
  // de la bataille tombe tout de suite, ou attend l'escouade de son bastion : la bataille ne le regarde pas.
  const bataille = charge ? batailleSur(vue, a.territoire) : null
  const manque = bataille && ceQuiManqueALaBataille(bataille)
  const aMinuit = bataille && `${tombeAuBonus(bataille.bonus)}${manque ? ' si la bataille est gagnée' : ''}`
  const posteDeMinuit = bataille && `Tombera à minuit · ${bonusDit(bataille.bonus)}${manque ? ' si gagnée' : ''}`
  // Jusqu'où elle est allée : la marche de sa dernière question.
  const jusquA = charge ? marcheAtteinte(a.justes + a.fausses) : null
  return (
    <div className="player-shell campagne inv-page">
      <header className="fin-tete inv-fin-tete">
        {/* Le front d'un pays est le pays : « L'Italie · L'Italie » ne dirait rien de plus. */}
        <span className="label">{nomDuFront(a.front) === x?.nom ? x.nom : `${x?.nom ?? 'Assaut'} · ${nomDuFront(a.front)}`}</span>
        {charge ? (
          <>
            <h1>Charge menée</h1>
            <p className="muted small">{`${a.justes} bonne${s} réponse${s} en ${a.justes + a.fausses} question${a.justes + a.fausses > 1 ? 's' : ''}${jusquA ? `, jusqu’aux ${jusquA}` : ''}.`}</p>
          </>
        ) : (
          <>
            <h1>{a.reussi ? 'Assaut réussi' : 'Les Amnésiens ont tenu'}</h1>
            <p className="muted small">{`${a.justes} bonne${s} réponse${s} sur ${a.total}${a.reussi ? '' : ` : il en fallait ${a.seuil} pour le réussir`}.`}</p>
            {/* Tirée au sort à la fin d'un assaut réussi (le 22 décembre 2026) : personne ne la devine, elle se dit ici, en
                une ligne — une carte de plus passait le vote de demain sous le pouce. Le territoire tombé avec lui, elle ne
                sert plus à personne. */}
            {a.breche && !apres?.libere && (
              <p className="inv-fin-breche">
                <Icon name="zap" />
                {`Brèche ouverte : ${bonusDit(BRECHE)} pour tous, 24\u00a0h`}
              </p>
            )}
          </>
        )}
      </header>
      {d && (
        <section className="card inv-detail" aria-label="Ce que l’assaut a repris">
          {/* Tout ce qu'il a repris attend — minuit, ou l'escouade — : « −0 » ne dirait rien de ce qu'il a fait. */}
          {d.tombe < 0.5 && d.enAttente > 0 ? (
            <div className="inv-detail-total">
              <b>{emprise(Math.round(d.enAttente))}</b>
              <span>{bataille ? `d’emprise tombera à minuit, ${aMinuit}` : charge ? 'd’emprise tombera à minuit' : `d’emprise attend l’escouade${apres ? ` : ${manqueALEscouade(apres)}` : ''}`}</span>
            </div>
          ) : (
            <div className="inv-detail-total">
              <b>{`−${emprise(Math.round(d.tombe))}`}</b>
              <span>d’emprise reprise aux Amnésiens</span>
            </div>
          )}
          {apres && <JaugeDEmprise t={apres} avant={fin.avant} titre="Emprise" />}
          <dl className="inv-postes">
            <dt>{`${a.justes} bonne${s} réponse${s}`}</dt>
            <dd>{`+${emprise(Math.round(d.base))}`}</dd>
            {d.bonus > 0 && (
              <>
                <dt>{nomDuBonus}</dt>
                <dd>{`+${emprise(Math.round(d.bonus))}`}</dd>
              </>
            )}
            {d.reussi > 0 && (
              <>
                <dt>Assaut réussi</dt>
                <dd>{`+${emprise(d.reussi)}`}</dd>
              </>
            )}
            {d.tirGroupe > 0 && (
              <>
                <dt>Tir groupé +25 %</dt>
                <dd>{`+${emprise(Math.round(d.tirGroupe))}`}</dd>
              </>
            )}
            {d.enAttente > 0 && (
              <>
                <dt>{posteDeMinuit || (charge ? 'Tombera à minuit' : 'En attente de l’escouade')}</dt>
                <dd>{emprise(Math.round(d.enAttente))}</dd>
              </>
            )}
            {/* Ce qui tombe sur un territoire déjà libre se perd : sans cette ligne, les postes ne faisaient pas le total. */}
            {perdu >= 1 && (
              <>
                <dt>En trop : il est déjà libre</dt>
                <dd>{`−${emprise(perdu)}`}</dd>
              </>
            )}
          </dl>
          {bataille && d.enAttente > 0 && (
            <p className="small inv-detail-bataille">
              <Icon name="swords" />
              {` ${laBatailleDe(a.territoire)} · ${bataille.justes} bonnes réponses sur ${bataille.objectif} · ${manque ?? 'gagnée !'}`}
            </p>
          )}
          {apres && !libereIci && <p className="small muted">{phraseDuTirGroupe(apres.resistantsDuJour)}</p>}
        </section>
      )}
      {libereIci && apres?.libere && (
        <section className="card inv-libere inv-libere-neuf">
          <span className="label">Territoire libéré</span>
          <h2>{x?.nom}</h2>
          <p>
            {'Le dernier coup est venu de '}
            {apres.libere.dernier ? (
              <>
                <AvatarEnLigne de={apres.libere.dernier} /> {apres.libere.dernier.prenom}
              </>
            ) : (
              'un résistant'
            )}
            {`. ${apres.libere.par} résistant${apres.libere.par > 1 ? 's y ont' : ' y a'} porté leurs coups : leurs noms restent à son tableau d’honneur jusqu’à la fin de la saison.`}
          </p>
          {ouverts.length > 0 && <p>{`${ouverts.length > 1 ? 'De nouveaux fronts s’ouvrent' : 'Un nouveau front s’ouvre'} : ${enUneListe(ouverts.map(v => dansUnePhrase(nomDe(v))))}.`}</p>}
          {vue && <TableauDHonneur t={apres} moi={vue.moi} titre="Son tableau d’honneur" dansUneCarte />}
        </section>
      )}
      {/* Le bon moment pour le vote de demain : il vient de jouer, et c'est son premier assaut — ou sa charge — qui lui
          donne sa voix.
          Sous le résultat, avant les gains — plus bas, personne ne le verrait sans défiler. Un geste de plus, jamais
          une étape : le bouton sous le pouce reste la suite. */}
      {onVoter && (
        <button type="button" className="inv-fin-vote" onClick={onVoter}>
          <Icon name="swords" />
          <span>
            <b>Choisir le thème de demain</b>
            <small>Le plus rallié fait la bataille, et son Général</small>
          </span>
          <Icon name="chevron-right" />
        </button>
      )}
      {/* L'écran de gains de tous les modes : une bonne réponse paie comme en série, rien de plus. */}
      <CeQueTuGagnes parts={partsDeLXp([{ nom: 'tes bonnes réponses', xp: fin.xp }])} confettis={fin.justesIci} niveau={niveau} />
      <MissionsAccomplies key={a.id} profil />
      {erreur && <p className="error">{erreur}</p>}
      <SousLePouce>
        <button type="button" className="btn btn-primary btn-big btn-block" aria-disabled={busy || undefined} onClick={auPouce}>
          <Icon name={peutRelancer ? 'swords' : 'arrow-left'} />
          {peutRelancer ? 'Relancer l’assaut' : 'Retour à la carte'}
        </button>
      </SousLePouce>
      {peutRelancer && (
        <button type="button" className="btn btn-block" onClick={onCarte}>
          Retour à la carte
        </button>
      )}
      {fin.correction ? (
        <SerieCorrigee correction={fin.correction} />
      ) : (
        <button type="button" className="btn btn-ghost btn-block" onClick={onCorrection}>
          Mes réponses
        </button>
      )}
    </div>
  )
}
