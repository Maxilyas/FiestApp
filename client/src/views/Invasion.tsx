// L'Invasion, sa page (`/invasion`) : tout le serveur contre les Amnésiens,
// sur une carte du monde. Le second volet des sentiers du 6 au 7 décembre
// 2026 (« Je mettrais le jeu dans l'onglet sentier »), puis sa page, son
// épingle sur l'accueil et trois onglets — les fronts, la chronique, les
// héros (le 7 décembre 2026 : « mettre en valeur les actions des gens qui
// aident à l'effort de guerre […] que l'interface soit ergonomique et
// pratique à utiliser pour chercher les infos »). Les règles vivent dans
// `shared/invasion.ts`, la carte se refait au serveur des réponses de la
// saison (`core/invasion.ts`) : la page ne fait que montrer, et la bonne
// réponse d'une question n'arrive qu'avec la sienne (invariant 1).
//
// La maquette et les décisions : `retours/2026-12-06/l-invasion/`.

import { useEffect, useRef, useState, type CSSProperties, type MouseEvent as ReactMouseEvent, type ReactNode } from 'react'
import { api, motifDe } from '../api'
import { Icon, type IconName } from '../components/Icon'
import { Shape } from '../components/Shape'
import { Feuille, Sortie, SousLePouce } from '../components/Pieces'
import { Onglets } from '../components/Onglets'
import { AvatarEnLigne } from '../components/Avatar'
import { CeQueTuGagnes, MissionsAccomplies, useNiveauRelu } from '../components/Gains'
import { GerbeDeJuste } from '../components/Gerbe'
import { NicheALaRevelation } from '../components/NicheReagit'
import { SignalerLaQuestion } from '../components/SignalerLaQuestion'
import { SerieCorrigee } from '../components/SerieCorrigee'
import { nicheRetientSonSouffle } from '../niche'
import { espacesFines } from '../format'
import { showToast } from '../state'
import { answersSizeClass, questionSizeClass } from '../games/quiz/questionSize'
import { toucher } from '../toucher'
import { BarreDEpreuve } from './Sentiers'
import { FigureDeLInvasion, type Occupant } from '../components/FigureDeLInvasion'
import { INVASION_PEINTE } from '../components/invasion-peinte'
import { TutorielDeLInvasion } from './TutorielDeLInvasion'
import { PAGE_DE_L_INVASION } from '../../../shared/depart'
import { rareEnCampagne, reactionDuSolo } from '../../../shared/niche'
import { partsDeLXp } from '../../../shared/gains'
import { difficulteDuMelange } from '../../../shared/sentiers'
import { sujetParCle } from '../../../shared/sujets'
import { jourAvant, jourDe, jourEnToutesLettres, minutesDeParis } from '../../../shared/jour'
import { NOM_NIVEAU, QUESTION_A_LA_MARCHE, type CorrectionDeCampagne, type Niveau, type QuestionDeCampagne } from '../../../shared/campagne'
import type { QuestionSignalee } from '../../../shared/signalement'
import {
  APPEL,
  APPELS_PAR_JOUR,
  ASSAUTS_POUR_AVOIR_AIDE,
  BASE,
  BRECHE,
  CATEGORIES_DE_HEROS,
  DEGATS,
  ESCOUADE,
  NOM_DE_L_ANNEAU,
  PALIERS_DU_BUTIN,
  QUESTIONS_PAR_ASSAUT,
  RESISTANTS_DU_TIR_GROUPE,
  ROUTES_DE_LA_CARTE,
  SEUIL_D_UN_ASSAUT,
  TERRITOIRES,
  VAISSEAU,
  VAISSEAU_A,
  regleDeLAnneau,
  territoire,
  voisinsDe,
  type AssautVu,
  type CategorieDeHeros,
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

/** Ses trois onglets : la carte et ses fronts, d'office ; la chronique de la saison ; ses héros. */
type OngletDeLInvasion = 'fronts' | 'chronique' | 'heros'

const ADRESSES_DES_ONGLETS: Record<OngletDeLInvasion, string> = { fronts: '', chronique: '#chronique', heros: '#heros' }

/** L'onglet de l'adresse : la chronique et les héros à la leur, les fronts partout ailleurs. */
const ongletDe = (hash: string): OngletDeLInvasion => (hash === '#chronique' ? 'chronique' : hash === '#heros' ? 'heros' : 'fronts')

/** Les onglets de la page, ceux des modes de la campagne (`.onglets-campagne`) : un point d'or sur les fronts quand un assaut l'attend. */
function OngletsDeLInvasion({ actif, point, onChoisir }: { actif: OngletDeLInvasion; point: boolean; onChoisir: (o: OngletDeLInvasion) => void }) {
  return (
    <Onglets
      onglets={[
        { id: 'fronts', nom: 'Les fronts', court: 'Fronts', icone: 'swords', ...(point && { point: 'un assaut t’attend' }) },
        { id: 'chronique', nom: 'La chronique', court: 'Chronique', icone: 'book' },
        { id: 'heros', nom: 'Les héros', court: 'Héros', icone: 'medal' },
      ]}
      actif={actif}
      onChoisir={onChoisir}
      label="L’Invasion"
      idOnglet={o => `onglet-${o}`}
      idPanneau={o => `onglet-${o}-panneau`}
      className="onglets-campagne"
    />
  )
}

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
  return `${Math.floor(m / 60)} h${minutes > 0 ? ` ${String(minutes).padStart(2, '0')}` : ''}`
}

/** « jusqu'à 21 h », « jusqu'à demain 9 h » : lu à l'heure du serveur que la vue porte (invariant 6). */
function jusquaLHeure(instant: number, maintenant: number): string {
  return jourDe(instant) === jourDe(maintenant) ? `jusqu’à ${heureDe(instant)}` : `jusqu’à demain ${heureDe(instant)}`
}

const pourcent = (t: Pick<TerritoireVu, 'emprise' | 'max'>) => Math.round((100 * t.emprise) / Math.max(1, t.max))

/** Les territoires au front, dans l'ordre de la carte : leurs numéros sont ceux des marques de la carte. */
const frontsDe = (vue: VueDeLInvasion) => vue.territoires.filter(t => t.auFront && !t.libere)

/** Un assaut l'attend : la saison tourne, et il lui en reste un du jour, ou un laissé en route. */
const pointDe = (vue: VueDeLInvasion) => vue.ouverte && (!!vue.enCours?.question || vue.assautsDuJour.faits < vue.assautsDuJour.parJour)

/**
 * Ce que vaut une bonne réponse sur ce front, telle que la page la dit
 * (« −4 d'emprise · moyenne : 2, brèche ×2 ») : sa marche, et le plus fort
 * bonus du front — ils ne s'additionnent pas. Le tir groupé et la réussite
 * de l'assaut se disent à sa fin, où le serveur les a comptés
 * (`DetailDUnAssaut`). Sur un bastion, elle attend son escouade.
 */
function valeurDUneJuste(niveau: Niveau, t: TerritoireVu | null, front: string): { valeur: number; texte: string; enAttente: boolean } {
  const base = DEGATS[niveau]
  const breche = !!t?.breches.some(b => b.front === front)
  const bonus = breche ? BRECHE : t?.appele ? APPEL : 1
  const pourquoi = breche ? 'brèche ×2' : t?.appele ? 'appel du Général +50 %' : null
  const marche = `${NOM_NIVEAU[niveau].toLowerCase()} : ${base}`
  return {
    valeur: base * bonus,
    texte: pourquoi ? `${marche}, ${pourquoi}` : marche,
    enAttente: !!t && !!territoire(t.cle)?.bastion,
  }
}

/** Un nombre d'emprise, tel qu'on le lit : entier, la virgule s'il le faut (« 1,5 »). */
const emprise = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1).replace('.', ','))

function phraseDuTirGroupe(n: number): string {
  if (n >= RESISTANTS_DU_TIR_GROUPE) return `Tir groupé : ${n} résistants y sont passés aujourd’hui, +25 % pour tous leurs assauts du jour ici.`
  const manque = RESISTANTS_DU_TIR_GROUPE - n
  const qui = n === 0 ? 'Personne n’y est passé aujourd’hui.' : `${n === 1 ? 'Un résistant y est passé' : `${n} résistants y sont passés`} aujourd’hui.`
  return `${qui} Encore ${manque === 1 ? 'un' : manque}, et c’est le tir groupé : +25 % pour tous les assauts du jour ici.`
}

// ── La page de l'Invasion ─────────────────────────────────────────────────

/** Une entrée d'historique posée par un territoire ou l'appel : le retour du téléphone ramène à la carte. */
const OUVERT_ICI = 'fiestappInvasionOuverte'

type Ecran =
  | { e: 'carte' }
  | { e: 'territoire'; cle: string }
  | { e: 'appel' }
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
      /** Ce que vaut sa dernière bonne réponse, lu sur le territoire d'avant elle. */
      gain: ReturnType<typeof valeurDUneJuste> | null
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
      xp: number
      justesIci: number
      correction: CorrectionDeCampagne[] | null
    }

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
  // L'onglet de l'adresse (`#chronique`, `#heros`) ; en changer n'empile rien, comme les modes de la campagne.
  const [onglet, setOngletBrut] = useState<OngletDeLInvasion>(() => ongletDe(window.location.hash))
  const choisirOnglet = (o: OngletDeLInvasion) => {
    history.replaceState(history.state, '', `${PAGE_DE_L_INVASION}${ADRESSES_DES_ONGLETS[o]}`)
    setOngletBrut(o)
    window.scrollTo(0, 0)
  }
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
  // Préchargée avec la page (`donneesDeDepart`) : c'est ici, à l'ouverture, qu'elle se reprend.
  const relire = () =>
    api.campagne.invasion.etat().then(setVue, e => {
      setRefus(motifDe(e))
    })
  useEffect(() => {
    void relire()
    // Le retour du téléphone, d'un territoire ou de l'appel : la carte. Un assaut, lui, reste à l'écran — « ← Partir » le laisse.
    const suivre = () => {
      setEcranBrut(e => (e.e === 'territoire' || e.e === 'appel' || e.e === 'fin' ? { e: 'carte' } : e))
      setOngletBrut(ongletDe(window.location.hash))
    }
    window.addEventListener('popstate', suivre)
    return () => window.removeEventListener('popstate', suivre)
  }, [])

  const ouvrir = (e: Extract<Ecran, { e: 'territoire' | 'appel' }>) => {
    // Une entrée de plus, à la même adresse : le retour du téléphone ramène à la carte, pas à l'accueil.
    if ((history.state as Record<string, unknown> | null)?.[OUVERT_ICI] !== true) history.pushState({ ...(history.state ?? {}), [OUVERT_ICI]: true }, '')
    setErreur('')
    setEcran(e)
  }
  /** « ← La carte » : d'un cran si c'est d'ici qu'on l'a quittée, sans entrée en double sinon. */
  const versLaCarte = () => {
    if ((history.state as Record<string, unknown> | null)?.[OUVERT_ICI] === true) history.back()
    setErreur('')
    setEcran({ e: 'carte' })
  }

  const lancer = async (cle: string, front: string) => {
    if (busy || !vue) return
    setBusy(true)
    setErreur('')
    try {
      const assaut = await api.campagne.invasion.commencer(cle, front)
      const t = vue.territoires.find(x => x.cle === cle) ?? null
      // Un assaut neuf compte parmi ceux du jour ; repris, non.
      const neuf = vue.enCours?.id !== assaut.id
      setVue({ ...vue, enCours: assaut, assautsDuJour: { ...vue.assautsDuJour, faits: vue.assautsDuJour.faits + (neuf ? 1 : 0) } })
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
      const gain = r.juste ? valeurDUneJuste(ecran.question.niveau, ecran.territoire, ecran.assaut.front) : null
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
      setErreur(motifDe(e))
    } finally {
      setBusy(false)
    }
  }

  const suivante = () => {
    if (ecran.e !== 'assaut' || !ecran.reponse) return
    const r = ecran.reponse
    if (r.assaut.finie || !r.assaut.question) {
      setEcran({ e: 'fin', reponse: r, territoire: ecran.territoire, avant: ecran.avant, frontsAvant: ecran.frontsAvant, xp: ecran.xp, justesIci: ecran.justesIci, correction: null })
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
            setEcran({ e: 'carte' })
            void relire()
            showToast({ kind: 'info', message: 'Ton assaut t’attend : reprends-le depuis la carte' })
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
      />
    )
  }

  if (absente) return <HorsDeSesJours />

  // En l'attendant, la page a déjà sa forme : sa tête, ses onglets, la place de la carte.
  if (!vue) {
    return (
      <div className="player-shell campagne inv-page" aria-busy={!refus || undefined}>
        <Sortie />
        <TeteDeLInvasion etiquette="L’Invasion" />
        <OngletsDeLInvasion actif={onglet} point={false} onChoisir={choisirOnglet} />
        <div className="inv-volet">
          {refus ? (
            <p className="error" role="alert">
              {refus}
            </p>
          ) : (
            <div className="inv-carte inv-carte-vide" aria-hidden="true" />
          )}
        </div>
      </div>
    )
  }

  if (ecran.e === 'territoire') {
    return <EcranDuTerritoire key={ecran.cle} vue={vue} cle={ecran.cle} busy={busy} erreur={erreur} onRetour={versLaCarte} onLancer={(cle, front) => void lancer(cle, front)} />
  }

  if (ecran.e === 'appel') {
    const appeler = async (territoires: string[]) => {
      if (busy) return
      setBusy(true)
      setErreur('')
      try {
        setVue(await api.campagne.invasion.appeler(territoires))
        versLaCarte()
        showToast({ kind: 'info', message: `Ton appel est posé : demain, +50 % sur ${enUneListe(territoires.map(c => dansUnePhrase(nomDe(c))))}` })
      } catch (e) {
        setErreur(motifDe(e))
      } finally {
        setBusy(false)
      }
    }
    return <EcranDeLAppel vue={vue} busy={busy} erreur={erreur} onRetour={versLaCarte} onAppeler={t => void appeler(t)} />
  }

  return (
    <>
      <div className="player-shell campagne inv-page">
        <Sortie />
        <TeteDeLInvasion etiquette={etiquetteDeLaSaison(vue)} onTuto={() => setTuto(true)} />
        <OngletsDeLInvasion actif={onglet} point={pointDe(vue)} onChoisir={choisirOnglet} />
        <div className="inv-volet" id={`onglet-${onglet}-panneau`} role="tabpanel" aria-labelledby={`onglet-${onglet}`}>
          {/* Close, sa plaque d'abord, sur les fronts : jusqu'où le serveur les a repoussés, et qui. La chronique et les héros en ont le détail. */}
          {onglet === 'fronts' && !vue.ouverte && vue.plaque && <PlaqueDeLaSaisonVue plaque={vue.plaque} moi={vue.moi} />}
          {onglet === 'chronique' ? (
            <ChroniqueDeLInvasion />
          ) : onglet === 'heros' ? (
            <HerosDeLInvasion />
          ) : (
            <CarteDeLInvasion
              vue={vue}
              erreur={erreur}
              onTerritoire={cle => ouvrir({ e: 'territoire', cle })}
              onReprendre={() => vue.enCours && void lancer(vue.enCours.territoire, vue.enCours.front)}
              onAppel={() => ouvrir({ e: 'appel' })}
            />
          )}
        </div>
      </div>
      {tuto && <TutorielDeLInvasion onFini={finirLeTuto} />}
    </>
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

// ── La carte ──────────────────────────────────────────────────────────────

/**
 * La carte, ce qui a bougé depuis sa visite, qui a repoussé les Amnésiens, ce
 * que le front a repris, ce qui attend — l'appel du Général, les escouades —,
 * ses assauts du jour, puis les fronts. Le nom des territoires ne tient pas
 * sur un téléphone à onze pixels : la carte numérote ceux du front, et la
 * liste dessous les nomme. « Comment ça marche ? », replié sous les fronts,
 * est parti le 6 décembre 2026 (« n'est jamais utilisé ») : le tutoriel en
 * images, rejouable de la tête, le remplace.
 */
function CarteDeLInvasion({
  vue,
  erreur,
  onTerritoire,
  onReprendre,
  onAppel,
}: {
  vue: VueDeLInvasion
  erreur: string
  onTerritoire: (cle: string) => void
  onReprendre: () => void
  onAppel: () => void
}) {
  const liste = useRef<HTMLElement>(null)
  const fronts = frontsDe(vue)
  const liberes = vue.territoires.filter(t => t.libere).map(t => t.cle)
  // Ce qui a été repris depuis sa dernière visite sur ce téléphone : lu une fois, à l'ouverture de la carte — la première
  // visite d'une saison n'a rien de neuf, le tutoriel la raconte.
  const [neufs] = useState<ReadonlySet<string>>(() => {
    const vus = vue.saison ? liberesVus(vue.saison.id) : null
    return new Set(vus ? liberes.filter(c => !vus.has(c)) : [])
  })
  const saisonVue = vue.saison?.id
  const lesLiberes = liberes.join(',')
  useEffect(() => {
    if (saisonVue) retenirLesLiberes(saisonVue, lesLiberes ? lesLiberes.split(',') : [])
  }, [saisonVue, lesLiberes])
  const enCours = vue.enCours?.question ? vue.enCours : null
  const reste = Math.max(0, vue.assautsDuJour.parJour - vue.assautsDuJour.faits)
  const appeles = vue.territoires.filter(t => t.appele && !t.libere)
  const escouades = vue.territoires.filter(t => t.escouade && !t.libere)
  const versLesFronts = () => {
    liste.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    liste.current?.querySelector<HTMLElement>('button')?.focus({ preventScroll: true })
  }
  return (
    <>
      {neufs.size > 0 && (
        <p className="inv-depuis" role="status">
          <Icon name="sparkles" />
          {/* « Repris : » devant, jamais un participe accordé derrière : « l'Italie et le Japon reprises » ne se dit pas. */}
          {`Repris depuis ta visite : ${enUneListe([...neufs].map(c => dansUnePhrase(nomDe(c))))}`}
        </p>
      )}
      <Planisphere vue={vue} fronts={fronts} neufs={neufs} onTerritoire={onTerritoire} />
      <DerniersExploits vue={vue} />
      <Butin vue={vue} />
      {appeles.length > 0 && (
        <p className="card inv-annonce">
          <Icon name="megaphone" />
          <span>
            <b>
              {generauxDe(appeles).map(g => (
                <AvatarEnLigne key={g.id} de={g} />
              ))}
              {` ${appelDuGeneral(generauxDe(appeles))} · +50 % aujourd’hui`}
            </b>
            <span className="small muted">{enCapitale(enUneListe(appeles.map(t => dansUnePhrase(nomDe(t.cle)))))}</span>
          </span>
        </p>
      )}
      {escouades.map(t => (
        <button key={t.cle} type="button" className="card inv-annonce inv-annonce-escouade" onClick={() => onTerritoire(t.cle)}>
          <Icon name="users" />
          <span>
            <b>{`L’escouade · ${territoire(t.cle)?.court ?? ''}`}</b>
            <span className="small muted">{`${t.escouade!.reussis.length} sur ${ESCOUADE.resistants} · encore ${Math.max(1, Math.ceil((t.escouade!.echeance - vue.maintenant) / 3_600_000))} h pour la compléter`}</span>
          </span>
          <span className="inv-rejoindre">Rejoindre</span>
        </button>
      ))}
      {vue.ouverte && <SesAssauts vue={vue} />}
      {erreur && (
        <p className="error" role="alert">
          {erreur}
        </p>
      )}
      {vue.ouverte && enCours ? (
        <SousLePouce>
          <button type="button" className="btn btn-primary btn-big btn-block" onClick={onReprendre}>
            <Icon name="play" />
            Reprendre l’assaut
          </button>
        </SousLePouce>
      ) : vue.ouverte && reste > 0 && fronts.length > 0 ? (
        <SousLePouce>
          <button type="button" className="btn btn-primary btn-big btn-block" onClick={versLesFronts}>
            <Icon name="swords" />
            Choisir un territoire
          </button>
        </SousLePouce>
      ) : null}
      <section ref={liste} className="inv-fronts" aria-labelledby="inv-fronts-titre">
        <h2 id="inv-fronts-titre" className="label">
          {`Les fronts · ${fronts.length}`}
        </h2>
        {fronts.map((t, i) => (
          <LigneDeFront key={t.cle} t={t} numero={i + 1} onOuvrir={() => onTerritoire(t.cle)} />
        ))}
      </section>
      {vue.general && vue.ouverte && (
        <button type="button" className="btn btn-block" onClick={onAppel}>
          <Icon name="megaphone" />
          {vue.appelsDeDemain.length >= APPELS_PAR_JOUR ? 'L’appel de demain est posé' : 'Lancer l’appel de demain'}
        </button>
      )}
    </>
  )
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

/** Qui tient un territoire : le vaisseau-mère au bout, un Colosse sur un bastion, des Amnésiens ailleurs. */
const occupantDe = (cle: string): Occupant => (cle === VAISSEAU ? 'vaisseau' : territoire(cle)?.bastion ? 'colosse' : 'amnesien')

/** Le doigt prend le territoire le plus proche, à cette distance au plus, en points : un peu moins que l'écart de deux voisins d'Europe. */
const PORTEE_DU_DOIGT = 26

/** « à l'instant », « il y a 2 h », « hier », « le 21 décembre » : lu à l'heure du serveur que la vue porte (invariant 6). */
function ilYA(instant: number, maintenant: number): string {
  const minutes = Math.max(0, Math.round((maintenant - instant) / 60_000))
  if (minutes < 2) return 'à l’instant'
  if (minutes < 60) return `il y a ${minutes} min`
  if (jourDe(instant) === jourDe(maintenant)) return `il y a ${Math.round(minutes / 60)} h`
  if (jourDe(instant) === jourAvant(jourDe(maintenant), 1)) return 'hier'
  return `le ${jourEnToutesLettres(jourDe(instant))}`
}

/**
 * La carte habitée (le 6 décembre 2026 ; le propriétaire : « la carte, on ne
 * sait pas trop ce que l'on fait et ce n'est pas assez "habité" […]
 * j'aimerais pouvoir me projeter sur qui je combats ! et surtout qui a
 * repoussé et à quel endroit, un peu graphiquement le faire voir ») : la
 * carte peinte de nuit (`invasion-peinte.ts` ; sans elle, sa nuit dessinée),
 * la brume de l'oubli sur ce que les Amnésiens tiennent encore — plus dense où
 * leur emprise est forte —, leurs figures sur chaque territoire — un
 * Amnésien, un Colosse sur un bastion, le vaisseau-mère dans son coin du
 * ciel, debout et numérotés au front, en retrait ailleurs —, et sur chaque
 * territoire repris, son or et l'avatar de qui y a porté le dernier coup.
 * Ce qui vient d'être repris depuis sa dernière visite éclate une fois
 * (`neufs`). Toucher la carte prend le territoire le plus proche du doigt
 * (`PORTEE_DU_DOIGT`) : au front, il s'ouvre ; ailleurs, une bulle dit ce
 * qu'il en est — qui l'a libéré, ou ce qu'il attend. La liste des fronts,
 * dessous, reste le chemin du clavier et du lecteur d'écran : la carte ne
 * se lit qu'en une phrase.
 */
function Planisphere({ vue, fronts, neufs, onTerritoire }: { vue: VueDeLInvasion; fronts: TerritoireVu[]; neufs: ReadonlySet<string>; onTerritoire: (cle: string) => void }) {
  const [bulle, setBulle] = useState<string | null>(null)
  const par = new Map(vue.territoires.map(t => [t.cle, t]))
  const numero = new Map(fronts.map((t, i) => [t.cle, i + 1]))
  const libre = (cle: string) => cle === BASE.cle || !!par.get(cle)?.libere
  const place = (cle: string) => (cle === BASE.cle ? BASE : territoire(cle)) ?? BASE
  const peinte = INVASION_PEINTE
  const toucherLaCarte = (e: ReactMouseEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    let mieux: string | null = null
    let loin = Infinity
    for (const x of [BASE, ...TERRITOIRES]) {
      const d = Math.hypot(r.left + (x.x / 100) * r.width - e.clientX, r.top + (x.y / 100) * r.height - e.clientY)
      if (d < loin) {
        loin = d
        mieux = x.cle
      }
    }
    if (!mieux || loin > PORTEE_DU_DOIGT) return setBulle(null)
    if (vue.ouverte && numero.has(mieux)) return onTerritoire(mieux)
    setBulle(b => (b === mieux ? null : mieux))
  }
  const resume = `La carte : ${vue.liberes} territoire${vue.liberes > 1 ? 's' : ''} libéré${vue.liberes > 1 ? 's' : ''} sur ${TERRES}, ${fronts.length} au front.`
  return (
    <section className="inv-carte-bloc" aria-label="La carte">
      <p className="sr-only">{resume}</p>
      <div
        className={'inv-carte' + (peinte ? ' inv-carte-peinte' : '')}
        style={peinte ? ({ '--inv-carte': `url(${peinte.carte})` } as CSSProperties) : undefined}
        onClick={toucherLaCarte}
        aria-hidden="true"
      >
        {/* La brume de l'oubli : sur chaque territoire qu'ils tiennent, plus dense où leur emprise est forte. */}
        {TERRITOIRES.map(x => {
          const t = par.get(x.cle)
          if (!t || t.libere || x.cle === VAISSEAU) return null
          return <i key={`brume-${x.cle}`} className="inv-brume" style={{ left: `${x.x}%`, top: `${x.y}%`, '--force': (t.emprise / Math.max(1, t.max)).toFixed(2) } as CSSProperties} />
        })}
        <svg className="inv-routes" viewBox="0 0 100 100" preserveAspectRatio="none">
          {ROUTES_DE_LA_CARTE.map(([a, b]) => {
            const pa = place(a)
            const pb = place(b)
            const classe = libre(a) && libre(b) ? 'inv-route-libre' : libre(a) || libre(b) ? 'inv-route-front' : undefined
            return <line key={`${a}-${b}`} x1={pa.x} y1={pa.y} x2={pb.x} y2={pb.y} className={classe} vectorEffect="non-scaling-stroke" />
          })}
        </svg>
        <span className="inv-noeud inv-base" style={{ left: `${BASE.x}%`, top: `${BASE.y}%` }}>
          <Icon name="star" />
        </span>
        {TERRITOIRES.map(x => {
          const t = par.get(x.cle)
          if (!t) return null
          const ici = { left: `${x.x}%`, top: `${x.y}%` }
          if (t.libere) {
            return (
              <span key={x.cle} className={'inv-noeud inv-libre' + (neufs.has(x.cle) ? ' inv-vient-de-tomber' : '') + (bulle === x.cle ? ' inv-touche' : '')} style={ici}>
                {t.libere.dernier ? <AvatarEnLigne de={t.libere.dernier} /> : <Icon name="star" />}
              </span>
            )
          }
          const n = numero.get(x.cle)
          const qui = occupantDe(x.cle)
          const classes = ['inv-occupe', `inv-occupe-${qui}`, n ? 'inv-au-front' : 'inv-en-retrait']
          if (t.appele) classes.push('inv-appele')
          if (bulle === x.cle) classes.push('inv-touche')
          return (
            <span key={x.cle} className={classes.join(' ')} style={{ ...ici, ...(n && { '--prise': `${pourcent(t)}%` }) } as CSSProperties}>
              <FigureDeLInvasion qui={qui} />
              {n && <b className="inv-marque">{n}</b>}
            </span>
          )
        })}
        {bulle && <BulleDeLaCarte vue={vue} cle={bulle} />}
      </div>
      <div className="inv-legende" aria-hidden="true">
        <span>
          <FigureDeLInvasion qui="amnesien" />
          Amnésiens
        </span>
        <span>
          <FigureDeLInvasion qui="colosse" />
          Colosse · bastion
        </span>
        <span>
          <i className="inv-pastille-libre" />
          repris
        </span>
        <span>{vue.vaisseauOuvert || vue.vaisseauTombe ? 'vaisseau-mère ouvert' : `vaisseau-mère à ${VAISSEAU_A}`}</span>
      </div>
    </section>
  )
}

/** Ce qu'un territoire touché raconte, posé près de lui : qui l'a repris, ou ce qu'il attend. */
function BulleDeLaCarte({ vue, cle }: { vue: VueDeLInvasion; cle: string }) {
  const x = cle === BASE.cle ? BASE : territoire(cle)
  if (!x) return null
  const t = vue.territoires.find(v => v.cle === cle)
  // Accrochée à sa place à la part de sa largeur où il est sur la carte : à gauche, la bulle part vers la droite, à droite
  // vers la gauche — centrée, celle de l'Irlande sortait de la carte.
  const style = { left: `${x.x}%`, top: `${x.y}%`, '--x': x.x } as CSSProperties
  const dessous = x.y < 34
  let corps: ReactNode
  if (cle === BASE.cle) corps = <span>La base des résistants : d’ici partent tous les assauts.</span>
  else if (t?.libere) {
    corps = (
      <span>
        {t.libere.dernier ? (
          <>
            <AvatarEnLigne de={t.libere.dernier} /> <b>{t.libere.dernier.prenom}</b>
            {' a porté le dernier coup'}
          </>
        ) : (
          'Repris'
        )}
        <span className="inv-bulle-detail">{`${t.libere.par} résistant${t.libere.par > 1 ? 's' : ''} · ${ilYA(t.libere.le, vue.maintenant)}`}</span>
      </span>
    )
  } else if (cle === VAISSEAU) {
    corps = <span>{vue.vaisseauOuvert ? 'Il s’est ouvert : à l’assaut !' : `Il s’ouvre quand ${VAISSEAU_A} territoires sont libres.`}</span>
  } else if (t?.auFront) {
    corps = <span>{`Au front · ${pourcent(t)} % d’emprise`}</span>
  } else {
    corps = <span>Envahi : libère d’abord un de ses voisins.</span>
  }
  // Ses trois premiers au tableau d'honneur : ceux qui ont porté l'effort, pas seulement le dernier coup.
  const tete = t?.honneurs.slice(0, HONNEURS_DE_LA_BULLE) ?? []
  return (
    <span className={'inv-bulle' + (dessous ? ' dessous' : '')} style={style} role="status">
      <b className="inv-bulle-nom">{x.nom}</b>
      {corps}
      {tete.length > 0 && (
        <span className="inv-bulle-honneurs">
          {tete.map(h => (
            <AvatarEnLigne key={h.resistant.id} de={h.resistant} />
          ))}
          <span>{`${enUneListe(tete.map(h => h.resistant.prenom))} en tête`}</span>
        </span>
      )}
    </span>
  )
}

/** La bulle d'un territoire nomme ses trois premiers : au-delà, elle couvrirait ses voisins sur la carte. */
const HONNEURS_DE_LA_BULLE = 3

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

/** Ce que dit un appel du Général : son nom, ou ceux des Généraux s'ils sont deux (« Appel du Général Ben »). */
function appelDuGeneral(generaux: readonly ResistantVu[]): string {
  if (generaux.length === 0) return 'Appel du Général'
  return `${generaux.length > 1 ? 'Appel des Généraux' : 'Appel du Général'} ${enUneListe(generaux.map(g => g.prenom))}`
}

/** Les Généraux d'appels, une fois chacun. */
const generauxDe = (appeles: readonly TerritoireVu[]): ResistantVu[] => [...new Map(appeles.flatMap(t => (t.appelePar ? [[t.appelePar.id, t.appelePar] as const] : []))).values()]

// ── La chronique ──────────────────────────────────────────────────────────

/** Les faits d'armes sous les yeux : cinq, les plus récents ; toute la chronique dans sa feuille, jour par jour. */
const CHRONIQUE_MONTREE = 5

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
 * d'armes — qui a libéré quoi, les brèches, les escouades, les appels du
 * Général, le coup du jour, le vaisseau-mère, le butin —, sa propre ligne
 * sur l'or pâle ; puis toute la saison dans une feuille, jour par jour.
 */
function ChroniqueDeLInvasion() {
  const { lu: chronique, refus } = useLecture(() => api.campagne.invasion.chronique())
  const [toute, setToute] = useState(false)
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
  return (
    <section className="inv-chronique" aria-labelledby="inv-chronique-titre">
      <h2 id="inv-chronique-titre" className="label">
        Les derniers faits d’armes
      </h2>
      <ol className="card inv-faits">
        {evenements.slice(0, CHRONIQUE_MONTREE).map((e, i) => (
          <FaitDArmes key={i} e={e} moi={moi} maintenant={maintenant} />
        ))}
      </ol>
      {evenements.length > CHRONIQUE_MONTREE && (
        <button type="button" className="btn btn-block" onClick={() => setToute(true)}>
          <Icon name="book" />
          {`Toute la chronique · ${evenements.length} faits d’armes`}
        </button>
      )}
      {toute && (
        <Feuille titre="La chronique de la saison" onFermer={() => setToute(false)}>
          {parJour(evenements).map(([jour, faits]) => (
            <section key={jour} className="inv-chronique-jour" aria-labelledby={`inv-jour-${jour}`}>
              <h3 id={`inv-jour-${jour}`} className="label">
                {enCapitale(jourEnToutesLettres(jour))}
              </h3>
              <ol className="inv-faits">
                {faits.map((e, i) => (
                  <FaitDArmes key={i} e={e} moi={moi} maintenant={maintenant} sansQuand />
                ))}
              </ol>
            </section>
          ))}
        </Feuille>
      )}
    </section>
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
  const quis: ResistantVu[] = e.sorte === 'escouade' ? e.quis : 'qui' in e ? [e.qui] : []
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
    case 'appel':
      icone = 'megaphone'
      texte = (
        <>
          {'Le Général '}
          <b>{e.qui.prenom}</b>
          {` appelle sur ${dansUnePhrase(nomDe(e.territoire))} pour le ${jourEnToutesLettres(e.jour)}`}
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

/**
 * Les héros de la saison (`HerosDeLaSaison`) : sa part de l'effort de
 * guerre d'abord — ce qu'il a fait, chiffre par chiffre, et où il se classe
 * —, puis, catégorie par catégorie, les dix premiers parmi tous ou parmi
 * ses amis, à leur rang partagé, et sa ligne s'il n'y est pas. Rien n'y
 * rapporte rien : c'est un merci, pas un trophée.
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
  const lignes = cercle === 'amis' ? c.amis : c.tous
  const rangDuMoi = cercle === 'amis' ? c.moi?.rangParmiSesAmis : c.moi?.rang
  const dedans = lignes.some(l => l.resistant.id === heros.moi)
  return (
    <>
      <TaPart heros={heros} />
      <section className="card inv-heros" aria-labelledby="inv-heros-titre">
        <h2 id="inv-heros-titre" className="label">
          Les héros de la saison
        </h2>
        <Onglets
          onglets={CATEGORIES_DE_HEROS.map(x => ({ id: x.cle, nom: x.nom }))}
          actif={categorie}
          onChoisir={setCategorie}
          label="Les catégories de héros"
          idOnglet={x => `heros-${x}`}
          idPanneau={() => 'heros-panneau'}
          className="onglets-puces inv-puces"
        />
        <div className="inv-heros-tete">
          <span className="small muted">{CATEGORIES_DE_HEROS.find(x => x.cle === categorie)!.ce}</span>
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
        <div id="heros-panneau" role="tabpanel" aria-labelledby={`heros-${categorie}`}>
          {lignes.length === 0 ? (
            <p className="small muted">Personne encore : la place est à prendre.</p>
          ) : (
            <ol className="inv-honneurs-liste">
              {lignes.map(l => (
                <li key={l.resistant.id} className={l.resistant.id === heros.moi ? 'inv-moi' : undefined}>
                  <span className="inv-honneur-rang">{l.rang}</span>
                  <AvatarEnLigne de={l.resistant} />
                  <b className="inv-honneur-nom">
                    {l.resistant.prenom}
                    {l.resistant.id === heros.moi && <span className="inv-toi"> · toi</span>}
                  </b>
                  <span className="inv-honneur-repris">{valeurDite(categorie, l.valeur)}</span>
                </li>
              ))}
              {!dedans && c.moi && rangDuMoi !== undefined && (
                <li className="inv-moi inv-honneur-sienne">
                  <span className="inv-honneur-rang">{rangDuMoi}</span>
                  <b className="inv-honneur-nom">Toi</b>
                  <span className="inv-honneur-repris">{valeurDite(categorie, c.moi.valeur)}</span>
                </li>
              )}
            </ol>
          )}
        </div>
        {heros.resistants > 0 && <p className="small muted">{merciAuxResistants(heros.resistants)}</p>}
      </section>
    </>
  )
}

/** Sa part de l'effort de guerre : ce qu'il a repris et où, puis chaque façon d'aider, et sa place quand il en a une. */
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
  return (
    <section className="card inv-part" aria-labelledby="inv-part-titre">
      <h2 id="inv-part-titre" className="label">
        Ta part de l’effort de guerre
      </h2>
      <p className="inv-part-repris">
        <b>{`−${p.repris}`}</b>
        <span>
          {` d’emprise reprise${p.territoires.length > 0 ? ` sur ${p.territoires.length} territoire${s}` : ''}`}
          {rang('belier') !== undefined && <span className="muted">{` · ${rangEnLettres(rang('belier')!)} Bélier`}</span>}
        </span>
      </p>
      <ul className="inv-part-chiffres">
        {chiffres.map(x => (
          <li key={x.cle}>
            <b>{x.n}</b>
            <span>{x.nom}</span>
            {x.n > 0 && rang(x.cle) !== undefined && <span className="muted small">{rangEnLettres(rang(x.cle)!)}</span>}
          </li>
        ))}
      </ul>
      <p className="small muted">{`${p.assauts} assaut${p.assauts > 1 ? 's' : ''} mené${p.assauts > 1 ? 's' : ''} cette saison.`}</p>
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

function SesAssauts({ vue }: { vue: VueDeLInvasion }) {
  const { faits, parJour } = vue.assautsDuJour
  const reste = Math.max(0, parJour - faits)
  return (
    <div className="inv-assauts">
      <span className="label">Tes assauts</span>
      <span className="inv-pions" aria-hidden="true">
        {Array.from({ length: parJour }, (_, i) => (
          <i key={i} className={i < reste ? 'reste' : undefined} />
        ))}
      </span>
      <span className="small muted">{reste > 0 ? `Encore ${reste} aujourd’hui · ${parJour} de nouveau à minuit` : `Faits pour aujourd’hui · ${parJour} de nouveau à minuit`}</span>
      {vue.enCours?.question && (
        <span className="small inv-en-route">{`Ton assaut sur ${dansUnePhrase(nomDe(vue.enCours.territoire))} t’attend · question ${vue.enCours.question.index + 1} sur ${vue.enCours.total}`}</span>
      )}
    </div>
  )
}

function LigneDeFront({ t, numero, onOuvrir }: { t: TerritoireVu; numero: number; onOuvrir: () => void }) {
  const x = territoire(t.cle)!
  const signes = [`Anneau ${x.anneau}`, difficulteDuMelange(regleDeLAnneau(x.anneau).melange)]
  if (x.bastion) signes.push(t.escouade ? `escouade ${t.escouade.reussis.length} sur ${ESCOUADE.resistants}` : 'bastion')
  if (t.appele) signes.push('appel +50 %')
  if (t.breches.length > 0) signes.push('brèche ×2')
  if (t.resistantsDuJour > 0) signes.push(`${t.resistantsDuJour} aujourd’hui`)
  return (
    <button type="button" className="inv-ligne" onClick={onOuvrir}>
      <span className={'inv-numero' + (x.bastion ? ' inv-bastion' : '')} aria-hidden="true">
        {numero}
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

function EcranDuTerritoire({
  vue,
  cle,
  busy,
  erreur,
  onRetour,
  onLancer,
}: {
  vue: VueDeLInvasion
  cle: string
  busy: boolean
  erreur: string
  onRetour: () => void
  onLancer: (cle: string, front: string) => void
}) {
  const x = territoire(cle)!
  const t = vue.territoires.find(v => v.cle === cle)!
  const enCours = vue.enCours?.question ? vue.enCours : null
  const ici = enCours?.territoire === cle ? enCours : null
  const ailleurs = enCours && !ici ? enCours : null
  // L'assaut laissé ici reprend son front ; sinon celui d'une brèche ouverte, qui double tout.
  const [front, setFront] = useState(() => ici?.front ?? t.breches[0]?.front ?? x.fronts[0])
  const reste = Math.max(0, vue.assautsDuJour.parJour - vue.assautsDuJour.faits)
  const difficulte = difficulteDuMelange(regleDeLAnneau(x.anneau).melange)
  const ouvre = voisinsDe(cle).filter(v => {
    const w = vue.territoires.find(y => y.cle === v)
    return !!w && !w.libere && !w.auFront
  })
  const empeche = !vue.ouverte
    ? 'La saison est finie : rendez-vous à la prochaine'
    : !t.auFront && !ici
      ? x.cle === VAISSEAU
        ? `Le vaisseau-mère s’ouvre à ${VAISSEAU_A} territoires libres`
        : 'Pas encore au front : libère d’abord un de ses voisins'
      : !ici && !ailleurs && reste === 0
        ? 'Tes assauts du jour sont faits : trois de plus à minuit'
        : null
  return (
    <div className="player-shell campagne inv-page">
      <Sortie vers="La carte" href={PAGE_DE_L_INVASION} onClick={onRetour} />
      <header className="inv-tete">
        <span className="label">{`Anneau ${x.anneau} · ${NOM_DE_L_ANNEAU[x.anneau]}${x.bastion ? ' · bastion' : ''}`}</span>
        <h1>{x.nom}</h1>
        {t.appele && !t.libere && (
          <span className="inv-signe-or">
            {t.appelePar && <AvatarEnLigne de={t.appelePar} />}
            {` ${appelDuGeneral(t.appelePar ? [t.appelePar] : [])} · +50 % aujourd’hui`}
          </span>
        )}
      </header>
      {/* Qui on y combat, en grand : la figure qui tient le territoire, sur sa brume — repris, l'or de qui l'a libéré. */}
      <div className={'inv-occupant' + (t.libere ? ' inv-occupant-libere' : '')} aria-hidden="true">
        {t.libere ? (
          <span className="inv-occupant-or">{t.libere.dernier ? <AvatarEnLigne de={t.libere.dernier} /> : <Icon name="star" />}</span>
        ) : (
          <FigureDeLInvasion qui={occupantDe(cle)} />
        )}
        <span className="inv-occupant-nom">{t.libere ? 'Libre' : x.cle === VAISSEAU ? 'Le vaisseau-mère' : x.bastion ? 'Un Colosse le tient' : 'Les Amnésiens le tiennent'}</span>
      </div>
      <JaugeDEmprise t={t} titre="Emprise des Amnésiens" />
      {t.libere ? (
        <section className="card inv-libere">
          <span className="label">Territoire libéré</span>
          <p>
            {'Le dernier coup est venu de '}
            {t.libere.dernier ? (
              <>
                <AvatarEnLigne de={t.libere.dernier} /> {t.libere.dernier.prenom}
              </>
            ) : (
              'un résistant'
            )}
            {`, le ${jourEnToutesLettres(jourDe(t.libere.le))}.`}
          </p>
          <TableauDHonneur t={t} moi={vue.moi} titre="Son tableau d’honneur" dansUneCarte />
        </section>
      ) : (
        <>
          <p className="small inv-tir-groupe">{phraseDuTirGroupe(t.resistantsDuJour)}</p>
          {x.bastion && <EscouadeVue t={t} maintenant={vue.maintenant} />}
          <fieldset className="inv-choix">
            <legend className="label">Choisis ton front</legend>
            {x.fronts.map(f => {
              const b = t.breches.find(y => y.front === f)
              const verrouille = !!ici && ici.front !== f
              return (
                <label key={f} className={'inv-choix-front' + (front === f ? ' choisi' : '') + (verrouille ? ' verrouille' : '')}>
                  <input className="inv-choix-radio" type="radio" name="front" value={f} checked={front === f} disabled={verrouille} onChange={() => setFront(f)} />
                  <span className="inv-choix-corps">
                    <b>{nomDuFront(f)}</b>
                    <span className="small muted">{ici?.front === f ? 'ton assaut t’y attend' : difficulte}</span>
                    {b && (
                      <span className="inv-signe-or">
                        {b.par && <AvatarEnLigne de={b.par} />}
                        {` Brèche${b.par ? ` de ${b.par.prenom}` : ''} · ×2 ${jusquaLHeure(b.jusqua, vue.maintenant)}`}
                      </span>
                    )}
                  </span>
                </label>
              )
            })}
          </fieldset>
          {/* La riposte se dit ici depuis que « Comment ça marche ? » est parti : nulle part ailleurs elle ne se lisait. */}
          <p className="small muted">Une bonne réponse retire 1 d’emprise si elle est facile, 2 moyenne, 3 difficile, 5 experte. Laissé deux jours, un front en regagne 5 % la nuit.</p>
          {ouvre.length > 0 && (
            <p className="small">{`Une fois libre, ${enUneListe(ouvre.map(v => dansUnePhrase(nomDe(v))))} ${ouvre.length > 1 ? 'passent' : 'passe'} au front.`}</p>
          )}
          {erreur && (
            <p className="error" role="alert">
              {erreur}
            </p>
          )}
          <SousLePouce>
            <button
              type="button"
              className="btn btn-primary btn-big btn-block"
              aria-disabled={busy || !!empeche || undefined}
              onClick={() => {
                if (busy || empeche) return
                if (ailleurs) onLancer(ailleurs.territoire, ailleurs.front)
                else onLancer(cle, ici?.front ?? front)
              }}
            >
              <Icon name={ici || ailleurs ? 'play' : 'swords'} />
              {/* Le front se dit dessous : « Les grands rendez-vous du sport » ne tient pas dans un gros bouton. */}
              {ici || ailleurs ? 'Reprendre l’assaut' : 'Lancer l’assaut'}
            </button>
          </SousLePouce>
          <p className="small muted centre">
            {empeche ??
              (ailleurs
                ? `Ton assaut sur ${dansUnePhrase(nomDe(ailleurs.territoire))} t’attend : finis-le d’abord`
                : `${nomDuFront(ici?.front ?? front)} · ${QUESTIONS_PAR_ASSAUT} questions, ${SEUIL_D_UN_ASSAUT} bonnes pour le réussir`)}
          </p>
          {/* Sous le geste : qui le repousse déjà se lit en descendant, sans pousser « Lancer l'assaut » sous le pouce. */}
          <TableauDHonneur t={t} moi={vue.moi} titre="Ils le repoussent" />
        </>
      )}
    </div>
  )
}

/** L'escouade d'un bastion : ses trois places, son délai, ce qui attend de tomber. */
function EscouadeVue({ t, maintenant }: { t: TerritoireVu; maintenant: number }) {
  const e = t.escouade
  if (!e) {
    return (
      <p className="card small inv-escouade">
        {`Un bastion ne cède qu’à une escouade : ${ESCOUADE.resistants} résistants qui réussissent leur assaut en 48 h. La première bonne réponse la lance.`}
      </p>
    )
  }
  const heures = Math.max(1, Math.ceil((e.echeance - maintenant) / 3_600_000))
  return (
    <section className="card inv-escouade" aria-label="L’escouade">
      <div className="inv-escouade-tete">
        <b>L’escouade</b>
        <span>{`${e.reussis.length} sur ${ESCOUADE.resistants}`}</span>
      </div>
      <ul className="inv-places">
        {Array.from({ length: ESCOUADE.resistants }, (_, i) => {
          const r = e.reussis[i]
          return r ? (
            <li key={i}>
              <AvatarEnLigne de={r} /> {r.prenom}
            </li>
          ) : (
            <li key={i} className="libre">
              Une place
            </li>
          )
        })}
      </ul>
      <p className="small muted">
        {`Encore ${heures} h pour la compléter · ${e.enAttente} d’emprise attendent déjà. Complète, elle fait tout tomber d’un coup, ×1,5 ; pas à temps, ses dégâts tombent quand même, sans le bonus.`}
      </p>
    </section>
  )
}

// ── L'assaut ──────────────────────────────────────────────────────────────

/** Un assaut : l'emprise qui fond, la barre de ses dix questions, la question, sa révélation — sans vies. */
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
  const reste = Math.max(0, a.seuil - a.justes)
  const restantes = a.total - a.justes - a.fausses
  const gain = r?.juste ? ecran.gain : null
  return (
    <div className="player-shell campagne sentiers inv-page">
      <div className="quiz-player epreuve">
        {/* Rien ne se perd : l'assaut attend sur la carte, et chaque bonne réponse a déjà compté. */}
        {!r?.assaut.finie && <Sortie vers="Partir" href={PAGE_DE_L_INVASION} onClick={onPartir} />}
        <div className="quiz-topbar">
          <span className="label">{`${x?.court ?? 'Assaut'} · question ${q.index + 1}/${a.total}`}</span>
          {vue && <span className="label">{`assaut ${Math.min(vue.assautsDuJour.faits, vue.assautsDuJour.parJour)} sur ${vue.assautsDuJour.parJour}`}</span>}
        </div>
        {t && (
          <div className="inv-emprise-assaut">
            {/* L'ennemi d'en face, petit, qui recule sous chaque bonne réponse : rejouée à chaque révélation (`key`). */}
            <FigureDeLInvasion key={`${q.index}-${r ? (r.juste ? 'touche' : 'rate') : 'attend'}`} qui={occupantDe(a.territoire)} className={'inv-adversaire' + (r?.juste ? ' inv-frappe' : '')} />
            <JaugeDEmprise t={t} titre={`Emprise sur ${dansUnePhrase(x?.nom ?? '')}`} />
            {ecran.repris > 0 && <span className="small muted">{`Tu en as déjà repris ${emprise(ecran.repris)} pendant cet assaut`}</span>}
          </div>
        )}
        <div className="epreuve-barre">
          <BarreDEpreuve justes={a.justes} fausses={a.fausses} seuil={a.seuil} total={a.total} neuve={r ? (r.juste ? 'ok' : 'ko') : null} />
          <div className="epreuve-legende">
            {a.reussi ? (
              <span>
                <b>Assaut réussi !</b>
                {restantes > 0 ? ` Chaque bonne réponse compte encore` : ''}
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
                  <span className="big">{gain.enAttente ? `🎊 ${emprise(gain.valeur)}` : `🎊 −${emprise(gain.valeur)}`}</span>
                  <p>
                    {gain.enAttente ? `Juste ! ${emprise(gain.valeur)} d’emprise attendent l’escouade (${gain.texte})` : `Juste ! −${emprise(gain.valeur)} d’emprise (${gain.texte})`}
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
                {r.assaut.finie ? 'Voir ce qu’il a repris' : 'Question suivante'}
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
}: {
  fin: Extract<Ecran, { e: 'fin' }>
  vue: VueDeLInvasion | null
  busy: boolean
  erreur: string
  onCorrection: () => void
  onRelancer: () => void
  onCarte: () => void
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
  const reste = vue ? Math.max(0, vue.assautsDuJour.parJour - vue.assautsDuJour.faits) : 0
  const peutRelancer = !!vue?.ouverte && reste > 0 && !!apres && !apres.libere && !vue.enCours?.question
  const s = a.justes > 1 ? 's' : ''
  const perdu = d ? Math.round(d.base + d.bonus + d.reussi + d.tirGroupe - d.enAttente - d.tombe) : 0
  // Le plus fort bonus du front, nommé : ils ne s'additionnent pas.
  const nomDuBonus = fin.avant?.breches.some(b => b.front === a.front) ? 'La brèche ×2' : fin.avant?.appele ? 'L’appel du Général +50 %' : 'L’escouade complète ×1,5'
  return (
    <div className="player-shell campagne inv-page">
      <header className="fin-tete inv-fin-tete">
        {/* Le front d'un pays est le pays : « L'Italie · L'Italie » ne dirait rien de plus. */}
        <span className="label">{nomDuFront(a.front) === x?.nom ? x.nom : `${x?.nom ?? 'Assaut'} · ${nomDuFront(a.front)}`}</span>
        <h1>{a.reussi ? 'Assaut réussi' : 'Les Amnésiens ont tenu'}</h1>
        <p className="muted small">{`${a.justes} bonne${s} réponse${s} sur ${a.total}${a.reussi ? '' : ` : il en fallait ${a.seuil} pour le réussir`}.`}</p>
      </header>
      {d && (
        <section className="card inv-detail" aria-label="Ce que l’assaut a repris">
          <div className="inv-detail-total">
            <b>{`−${emprise(Math.round(d.tombe))}`}</b>
            <span>d’emprise reprise aux Amnésiens</span>
          </div>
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
                <dt>En attente de l’escouade</dt>
                <dd>{emprise(Math.round(d.enAttente))}</dd>
              </>
            )}
            {/* Ce qui tombe sur un territoire déjà libre se perd : sans cette ligne, les postes ne faisaient pas le total. */}
            {perdu >= 1 && (
              <>
                <dt>Tombé après sa libération</dt>
                <dd>{`−${emprise(perdu)}`}</dd>
              </>
            )}
          </dl>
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
      {/* L'écran de gains de tous les modes : une bonne réponse paie comme en série, rien de plus. */}
      <CeQueTuGagnes parts={partsDeLXp([{ nom: 'tes bonnes réponses', xp: fin.xp }])} confettis={fin.justesIci} niveau={niveau} />
      <MissionsAccomplies key={a.id} profil />
      {erreur && <p className="error">{erreur}</p>}
      <SousLePouce>
        <button type="button" className="btn btn-primary btn-big btn-block" aria-disabled={busy || undefined} onClick={peutRelancer ? onRelancer : onCarte}>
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

// ── L'appel du Général ────────────────────────────────────────────────────

/**
 * Le Général — il tient les douze maîtres — appelle deux territoires pour le
 * lendemain : tout le monde y fera +50 %. Un front que personne ne touche se
 * signale avant sa riposte.
 */
function EcranDeLAppel({
  vue,
  busy,
  erreur,
  onRetour,
  onAppeler,
}: {
  vue: VueDeLInvasion
  busy: boolean
  erreur: string
  onRetour: () => void
  onAppeler: (territoires: string[]) => void
}) {
  const deja = vue.appelsDeDemain
  const restants = Math.max(0, APPELS_PAR_JOUR - deja.length)
  const [choisis, setChoisis] = useState<string[]>([])
  const candidats = frontsDe(vue).filter(t => !deja.includes(t.cle))
  const basculer = (cle: string) =>
    setChoisis(c => (c.includes(cle) ? c.filter(y => y !== cle) : c.length < restants ? [...c, cle] : [...c.slice(1), cle]))
  const signe = (t: TerritoireVu): string => {
    if (t.escouade) return `escouade ${t.escouade.reussis.length} sur ${ESCOUADE.resistants}`
    if (t.resistantsDuJour > 0) return `${t.resistantsDuJour} résistant${t.resistantsDuJour > 1 ? 's' : ''} aujourd’hui`
    if (t.toucheLe === null) return 'personne encore'
    const heures = Math.floor((vue.maintenant - t.toucheLe) / 3_600_000)
    return heures >= 24 ? `personne depuis ${heures} h` : 'touché hier'
  }
  return (
    <div className="player-shell campagne inv-page">
      <Sortie vers="La carte" href={PAGE_DE_L_INVASION} onClick={onRetour} />
      <header className="inv-tete">
        <span className="label">Le Général · les douze maîtres</span>
        <h1>L’appel de demain</h1>
        <p className="muted">
          {restants > 0
            ? `Choisis ${restants > 1 ? 'deux territoires' : 'un territoire'} : demain, tout le monde y fera +50 % de dégâts.`
            : 'Les deux appels de demain sont posés : demain, tout le monde y fera +50 % de dégâts.'}
        </p>
      </header>
      {deja.length > 0 && <p className="card small">{`Déjà appelés pour demain : ${enUneListe(deja.map(c => dansUnePhrase(nomDe(c))))}.`}</p>}
      {restants > 0 && (
        <div className="inv-fronts" role="group" aria-label="Les territoires au front">
          {candidats.map(t => (
            <button key={t.cle} type="button" className="inv-ligne" aria-pressed={choisis.includes(t.cle)} onClick={() => basculer(t.cle)}>
              <span className="inv-coche" aria-hidden="true">
                {choisis.includes(t.cle) && <Icon name="check" />}
              </span>
              <span className="inv-ligne-corps">
                <b>{nomDe(t.cle)}</b>
                <span className="inv-ligne-signes">{signe(t)}</span>
              </span>
              <span className="inv-ligne-pct">{`${pourcent(t)} %`}</span>
            </button>
          ))}
        </div>
      )}
      <p className="small muted">Un front que personne n’attaque ni aujourd’hui ni demain regagne 5 % d’emprise la nuit d’après. Un territoire libéré ne se perd jamais.</p>
      {erreur && (
        <p className="error" role="alert">
          {erreur}
        </p>
      )}
      {restants > 0 && (
        <SousLePouce>
          <button
            type="button"
            className="btn btn-primary btn-big btn-block"
            aria-disabled={busy || choisis.length === 0 || undefined}
            onClick={() => choisis.length > 0 && !busy && onAppeler(choisis)}
          >
            <Icon name="megaphone" />
            {/* Ses territoires se lisent cochés au-dessus : « l'Amérique du Sud et la Russie » ne tiendrait pas dans un gros bouton. */}
            {choisis.length === 0 ? 'Choisis où appeler' : 'Lancer l’appel'}
          </button>
        </SousLePouce>
      )}
    </div>
  )
}
