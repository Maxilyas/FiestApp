// L'Invasion, le second volet des sentiers (le 6 décembre 2026 : « Je
// mettrais le jeu dans l'onglet sentier ») : tout le serveur contre les
// Amnésiens, sur une carte du monde. Les règles vivent dans
// `shared/invasion.ts`, la carte se refait au serveur des réponses de la
// saison (`core/invasion.ts`) : la page ne fait que montrer, et la bonne
// réponse d'une question n'arrive qu'avec la sienne (invariant 1).
//
// La maquette et les décisions : `retours/2026-12-06/l-invasion/`.

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { api, motifDe } from '../api'
import { Icon } from '../components/Icon'
import { Shape } from '../components/Shape'
import { Sortie, SousLePouce } from '../components/Pieces'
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
import { ADRESSE_DES_SENTIERS, BarreDEpreuve, Sentiers, SentiersEnChemin } from './Sentiers'
import { ADRESSE_DE_L_INVASION } from '../../../shared/depart'
import { rareEnCampagne, reactionDuSolo } from '../../../shared/niche'
import { partsDeLXp } from '../../../shared/gains'
import { difficulteDuMelange } from '../../../shared/sentiers'
import { sujetParCle } from '../../../shared/sujets'
import { jourDe, jourEnToutesLettres, minutesDeParis } from '../../../shared/jour'
import { NOM_NIVEAU, QUESTION_A_LA_MARCHE, type CorrectionDeCampagne, type Niveau, type QuestionDeCampagne } from '../../../shared/campagne'
import type { QuestionSignalee } from '../../../shared/signalement'
import {
  APPEL,
  APPELS_PAR_JOUR,
  ASSAUTS_POUR_AVOIR_AIDE,
  BASE,
  BRECHE,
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
  type ObjetDuButin,
  type PlaqueDeLaSaison,
  type ReponseDAssautALaCarte,
  type TerritoireVu,
  type VueDeLInvasion,
} from '../../../shared/invasion'

// ── Le volet ──────────────────────────────────────────────────────────────

type Volet = 'sentiers' | 'invasion'

/** Le volet de l'adresse : l'Invasion à la sienne, les sentiers partout ailleurs (`#sentiers`, `#sentier-foret`). */
const voletDe = (hash: string): Volet => (hash === ADRESSE_DE_L_INVASION ? 'invasion' : 'sentiers')

/** La barre fine des deux volets, celle d'« Apprendre » (`.onglets-fins`) : les pilules restent aux trois modes. */
function VoletsDesSentiers({ actif, point, onChoisir }: { actif: Volet; point: boolean; onChoisir: (v: Volet) => void }) {
  return (
    <Onglets
      onglets={[
        { id: 'sentiers', nom: 'Les sentiers' },
        { id: 'invasion', nom: 'L’Invasion', ...(point && { point: 'un assaut t’attend' }) },
      ]}
      actif={actif}
      onChoisir={onChoisir}
      label="Les sentiers"
      idOnglet={v => `volet-${v}`}
      idPanneau={v => `volet-${v}-panneau`}
      className="onglets-fins volets-sentiers"
    />
  )
}

/**
 * L'onglet des sentiers, en deux volets : les douze sentiers (`Sentiers.tsx`),
 * d'office, et l'Invasion, à son adresse (`#invasion`, `versLesSentiers`,
 * `donneesDuFragment`). Changer de volet n'empile rien, comme changer
 * d'onglet (`replaceState`). Un point d'or sur l'Invasion quand la saison
 * tourne et qu'un assaut l'attend : les sentiers le disent avec leur état
 * (`EtatDesSentiers.invasion`), la carte avec la sienne.
 */
export function PageDesSentiers({ onglets, onSerie }: { onglets: ReactNode; onSerie: () => void }) {
  const [volet, setVoletBrut] = useState<Volet>(() => voletDe(window.location.hash))
  const [point, setPoint] = useState(false)
  const choisirVolet = (v: Volet) => {
    history.replaceState(history.state, '', v === 'invasion' ? ADRESSE_DE_L_INVASION : ADRESSE_DES_SENTIERS)
    setVoletBrut(v)
    window.scrollTo(0, 0)
  }
  useEffect(() => {
    // Le retour du navigateur, ou un lien vers l'autre volet ouvert sur la page même.
    const suivre = () => setVoletBrut(voletDe(window.location.hash))
    window.addEventListener('hashchange', suivre)
    window.addEventListener('popstate', suivre)
    return () => {
      window.removeEventListener('hashchange', suivre)
      window.removeEventListener('popstate', suivre)
    }
  }, [])
  const entete = (
    <>
      {onglets}
      <VoletsDesSentiers actif={volet} point={point} onChoisir={choisirVolet} />
    </>
  )
  if (volet === 'invasion') return <Invasion entete={entete} onPoint={setPoint} />
  return <Sentiers onglets={entete} onSerie={onSerie} onLu={e => setPoint(!!e.invasion)} />
}

/** La page qui s'ouvre tout de suite, sur le volet de son adresse : ses onglets, ses volets, et la place de ce qui vient. */
export function PageDesSentiersEnChemin({ onglets }: { onglets: ReactNode }) {
  const volet = voletDe(window.location.hash)
  const entete = (
    <>
      {onglets}
      <VoletsDesSentiers actif={volet} point={false} onChoisir={() => {}} />
    </>
  )
  return volet === 'invasion' ? <InvasionEnChemin entete={entete} /> : <SentiersEnChemin onglets={entete} />
}

function InvasionEnChemin({ entete }: { entete: ReactNode }) {
  return (
    <div className="player-shell campagne inv-page" aria-busy="true">
      <Sortie />
      {entete}
      <div className="inv-volet">
        <TeteDeLInvasion etiquette="L’Invasion" />
        <div className="inv-carte inv-carte-vide" aria-hidden="true" />
      </div>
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

function Invasion({ entete, onPoint }: { entete: ReactNode; onPoint: (point: boolean) => void }) {
  const [vue, setVueBrute] = useState<VueDeLInvasion | null>(null)
  const [refus, setRefus] = useState('')
  const [ecran, setEcranBrut] = useState<Ecran>({ e: 'carte' })
  const [busy, setBusy] = useState(false)
  const [erreur, setErreur] = useState('')
  const setVue = (v: VueDeLInvasion) => {
    setVueBrute(v)
    setRefus('')
    onPoint(pointDe(v))
  }
  // Chaque écran commence en haut, comme une page qu'on ouvre.
  const setEcran = (e: Ecran) => {
    setEcranBrut(e)
    window.scrollTo(0, 0)
  }
  // Préchargée à son adresse (`donneesDuFragment`) : c'est ici, à l'ouverture, qu'elle se reprend.
  const relire = () =>
    api.campagne.invasion.etat().then(setVue, e => {
      setRefus(motifDe(e))
    })
  useEffect(() => {
    void relire()
    // Le retour du téléphone, d'un territoire ou de l'appel : la carte. Un assaut, lui, reste à l'écran — « ← Partir » le laisse.
    const suivre = () => setEcranBrut(e => (e.e === 'territoire' || e.e === 'appel' || e.e === 'fin' ? { e: 'carte' } : e))
    window.addEventListener('popstate', suivre)
    return () => window.removeEventListener('popstate', suivre)
  }, [])

  const ouvrir = (e: Extract<Ecran, { e: 'territoire' | 'appel' }>) => {
    if ((history.state as Record<string, unknown> | null)?.[OUVERT_ICI] !== true) history.pushState({ ...(history.state ?? {}), [OUVERT_ICI]: true }, '', ADRESSE_DE_L_INVASION)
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

  if (!vue) {
    return (
      <div className="player-shell campagne inv-page" aria-busy={!refus || undefined}>
        <Sortie />
        {entete}
        <div className="inv-volet">
          <TeteDeLInvasion etiquette="L’Invasion" />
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
    <CarteDeLInvasion
      vue={vue}
      entete={entete}
      erreur={erreur}
      onTerritoire={cle => ouvrir({ e: 'territoire', cle })}
      onReprendre={() => vue.enCours && void lancer(vue.enCours.territoire, vue.enCours.front)}
      onAppel={() => ouvrir({ e: 'appel' })}
    />
  )
}

function TeteDeLInvasion({ etiquette, children }: { etiquette: string; children?: ReactNode }) {
  return (
    <header className="inv-tete">
      <span className="label">{etiquette}</span>
      <h1>L’Invasion</h1>
      <p className="muted">Les Amnésiens dévorent le savoir du monde : chaque bonne réponse lui en rend.</p>
      {children}
    </header>
  )
}

function etiquetteDeLaSaison(vue: VueDeLInvasion): string {
  const s = vue.saison
  if (!s) return 'Entre deux saisons'
  if (vue.ouverte) return `Saison en cours · jour ${s.jour} sur ${s.sur}`
  return `Dès le ${jourEnToutesLettres(jourDe(s.debut))}`
}

// ── La carte ──────────────────────────────────────────────────────────────

/**
 * La carte, ce que le front a repris, ce qui attend — l'appel du Général,
 * les escouades —, ses assauts du jour, puis les fronts. Le nom des
 * territoires ne tient pas sur un téléphone à onze pixels : la carte numérote
 * ceux du front, et la liste dessous les nomme — on y touche une ligne, pas
 * un point de huit pixels.
 */
function CarteDeLInvasion({
  vue,
  entete,
  erreur,
  onTerritoire,
  onReprendre,
  onAppel,
}: {
  vue: VueDeLInvasion
  entete: ReactNode
  erreur: string
  onTerritoire: (cle: string) => void
  onReprendre: () => void
  onAppel: () => void
}) {
  const liste = useRef<HTMLElement>(null)
  const fronts = frontsDe(vue)
  const enCours = vue.enCours?.question ? vue.enCours : null
  const reste = Math.max(0, vue.assautsDuJour.parJour - vue.assautsDuJour.faits)
  const appeles = vue.territoires.filter(t => t.appele && !t.libere)
  const escouades = vue.territoires.filter(t => t.escouade && !t.libere)
  const versLesFronts = () => {
    liste.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    liste.current?.querySelector<HTMLElement>('button')?.focus({ preventScroll: true })
  }
  return (
    <div className="player-shell campagne inv-page">
      <Sortie />
      {entete}
      <div className="inv-volet" id="volet-invasion-panneau" role="tabpanel" aria-labelledby="volet-invasion">
        <TeteDeLInvasion etiquette={etiquetteDeLaSaison(vue)} />
        {!vue.saison ? (
          <SansSaison plaque={vue.plaque} />
        ) : (
          <>
            {!vue.ouverte && <p className="card inv-avant">{`Les Amnésiens arrivent le ${jourEnToutesLettres(jourDe(vue.saison.debut))} : la carte s’ouvre à minuit, et chacun mène ses trois assauts par jour.`}</p>}
            <Planisphere vue={vue} fronts={fronts} />
            <Butin vue={vue} />
            {appeles.length > 0 && (
              <p className="card inv-annonce">
                <Icon name="megaphone" />
                <span>
                  <b>Appel du Général · +50 % aujourd’hui</b>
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
            <ReglesDeLInvasion />
          </>
        )}
        {vue.saison && vue.plaque && <PlaqueDeLaSaisonVue plaque={vue.plaque} />}
      </div>
    </div>
  )
}

function SansSaison({ plaque }: { plaque: PlaqueDeLaSaison | null }) {
  return (
    <>
      {plaque ? <PlaqueDeLaSaisonVue plaque={plaque} /> : null}
      <p className="muted centre">Pas d’invasion en ce moment : la prochaine s’annoncera ici.</p>
    </>
  )
}

/** Ce qui reste d'une saison close, pour tous : jusqu'où le serveur a repoussé les Amnésiens. */
function PlaqueDeLaSaisonVue({ plaque }: { plaque: PlaqueDeLaSaison }) {
  const loin = plaque.vaisseauTombe ? 'Le vaisseau-mère est tombé' : plaque.dernier ? `Repoussés ${jusqua(nomDe(plaque.dernier))}` : 'Les Amnésiens ont tenu'
  return (
    <section className="card inv-plaque">
      <span className="label">La plaque de la dernière saison</span>
      <b>{loin}</b>
      <span className="small muted">{`${plaque.liberes} territoire${plaque.liberes > 1 ? 's' : ''} libéré${plaque.liberes > 1 ? 's' : ''} sur ${TERRES}`}</span>
    </section>
  )
}

/**
 * La carte dessinée par le code, comme dans la maquette : les routes en
 * traits, la base en étoile, les territoires libres en or, ceux du front
 * numérotés dans un anneau qui dit l'emprise qui leur reste, les autres
 * éteints. Une image pour le lecteur d'écran : la liste des fronts la dit.
 */
function Planisphere({ vue, fronts }: { vue: VueDeLInvasion; fronts: TerritoireVu[] }) {
  const par = new Map(vue.territoires.map(t => [t.cle, t]))
  const numero = new Map(fronts.map((t, i) => [t.cle, i + 1]))
  const libre = (cle: string) => cle === BASE.cle || !!par.get(cle)?.libere
  const place = (cle: string) => (cle === BASE.cle ? BASE : territoire(cle)) ?? BASE
  return (
    <figure className="inv-carte" role="img" aria-label={`La carte : ${vue.liberes} territoires libérés sur ${TERRES}, ${fronts.length} au front`}>
      <svg className="inv-routes" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        {ROUTES_DE_LA_CARTE.map(([a, b]) => {
          const pa = place(a)
          const pb = place(b)
          const classe = libre(a) && libre(b) ? 'inv-route-libre' : libre(a) || libre(b) ? 'inv-route-front' : undefined
          return <line key={`${a}-${b}`} x1={pa.x} y1={pa.y} x2={pb.x} y2={pb.y} className={classe} vectorEffect="non-scaling-stroke" />
        })}
      </svg>
      <span className="inv-noeud inv-base" style={{ left: `${BASE.x}%`, top: `${BASE.y}%` }} aria-hidden="true">
        <Icon name="star" />
      </span>
      {TERRITOIRES.map(x => {
        const t = par.get(x.cle)
        if (!t) return null
        const n = numero.get(x.cle)
        const etat = t.libere ? 'inv-libre' : n ? 'inv-front' : 'inv-envahi'
        const classes = ['inv-noeud', etat]
        if (x.bastion) classes.push('inv-bastion')
        if (x.cle === VAISSEAU) classes.push('inv-vaisseau')
        if (t.appele && !t.libere) classes.push('inv-appele')
        const style = { left: `${x.x}%`, top: `${x.y}%`, ...(n && { '--prise': `${pourcent(t)}%` }) } as CSSProperties
        return (
          <span key={x.cle} className={classes.join(' ')} style={style} aria-hidden="true">
            {n ?? (x.cle === VAISSEAU && !t.libere ? <Icon name="target" /> : null)}
          </span>
        )
      })}
      <figcaption className="inv-legende" aria-hidden="true">
        <span>
          <i className="inv-pastille-libre" />
          libre
        </span>
        <span>
          <i className="inv-pastille-front" />
          au front
        </span>
        <span>
          <i className="inv-pastille-envahi" />
          envahi
        </span>
        <span>{vue.vaisseauOuvert || vue.vaisseauTombe ? 'vaisseau-mère ouvert' : `vaisseau-mère à ${VAISSEAU_A}`}</span>
      </figcaption>
    </figure>
  )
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
        {vue.aAide
          ? 'Tu as aidé : tout le butin atteint est à toi, et ce qui viendra aussi.'
          : `Encore ${manque} assaut${manque > 1 ? 's' : ''} dans la saison pour avoir ta part du butin.`}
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

function ReglesDeLInvasion() {
  return (
    <details className="inv-regles">
      <summary>Comment ça marche ?</summary>
      <ul className="small">
        <li>{`Trois assauts par jour, de ${QUESTIONS_PAR_ASSAUT} questions, sur le front de ton choix. ${SEUIL_D_UN_ASSAUT} bonnes réponses le réussissent : +5 d’emprise de plus.`}</li>
        <li>Chaque bonne réponse retire de l’emprise aux Amnésiens, même dans un assaut raté : 1 si elle est facile, 2 moyenne, 3 difficile, 5 experte.</li>
        <li>On n’attaque qu’un voisin d’un territoire libre, et plus on s’éloigne de la France, plus les questions sont dures.</li>
        <li>{`Trois résistants le même jour sur un territoire, c’est le tir groupé : +25 % pour eux. Un maître de sentier qui réussit un assaut sur un front de sa catégorie ouvre une brèche : ×2 pour tous pendant un jour. Les Généraux, qui tiennent les douze maîtres, appellent chaque soir deux territoires pour le lendemain : +50 %. Le plus fort bonus compte.`}</li>
        <li>{`Un bastion ne cède qu’à une escouade : ${ESCOUADE.resistants} résistants qui réussissent leur assaut en 48 h.`}</li>
        <li>{`Un front que personne n’attaque ni un jour ni le lendemain regagne 5 % la nuit. Un territoire libéré ne se perd jamais. À ${VAISSEAU_A} territoires libres, le vaisseau-mère s’ouvre.`}</li>
        <li>{`Le butin revient à tous ceux qui ont mené ${ASSAUTS_POUR_AVOIR_AIDE} assauts dans la saison.`}</li>
      </ul>
    </details>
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
    ? 'L’Invasion n’a pas encore commencé'
    : !t.auFront && !ici
      ? x.cle === VAISSEAU
        ? `Le vaisseau-mère s’ouvre à ${VAISSEAU_A} territoires libres`
        : 'Pas encore au front : libère d’abord un de ses voisins'
      : !ici && !ailleurs && reste === 0
        ? 'Tes assauts du jour sont faits : trois de plus à minuit'
        : null
  return (
    <div className="player-shell campagne inv-page">
      <Sortie vers="La carte" href={`/campagne${ADRESSE_DE_L_INVASION}`} onClick={onRetour} />
      <header className="inv-tete">
        <span className="label">{`Anneau ${x.anneau} · ${NOM_DE_L_ANNEAU[x.anneau]}${x.bastion ? ' · bastion' : ''}`}</span>
        <h1>{x.nom}</h1>
        {t.appele && !t.libere && <span className="inv-signe-or">Appel du Général · +50 % aujourd’hui</span>}
      </header>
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
            {`, le ${jourEnToutesLettres(jourDe(t.libere.le))}. ${t.libere.par} résistant${t.libere.par > 1 ? 's y ont' : ' y a'} porté leurs coups : leurs noms restent sur la carte jusqu’à la fin de la saison.`}
          </p>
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
          <p className="small muted">Une bonne réponse retire 1 d’emprise si elle est facile, 2 moyenne, 3 difficile, 5 experte.</p>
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
        {!r?.assaut.finie && <Sortie vers="Partir" href={`/campagne${ADRESSE_DE_L_INVASION}`} onClick={onPartir} />}
        <div className="quiz-topbar">
          <span className="label">{`${x?.court ?? 'Assaut'} · question ${q.index + 1}/${a.total}`}</span>
          {vue && <span className="label">{`assaut ${Math.min(vue.assautsDuJour.faits, vue.assautsDuJour.parJour)} sur ${vue.assautsDuJour.parJour}`}</span>}
        </div>
        {t && (
          <div className="inv-emprise-assaut">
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
            {`. ${apres.libere.par} résistant${apres.libere.par > 1 ? 's y ont' : ' y a'} porté leurs coups : leurs noms restent sur la carte jusqu’à la fin de la saison.`}
          </p>
          {ouverts.length > 0 && <p>{`${ouverts.length > 1 ? 'De nouveaux fronts s’ouvrent' : 'Un nouveau front s’ouvre'} : ${enUneListe(ouverts.map(v => dansUnePhrase(nomDe(v))))}.`}</p>}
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
      <Sortie vers="La carte" href={`/campagne${ADRESSE_DE_L_INVASION}`} onClick={onRetour} />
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
