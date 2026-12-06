import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { api, motifDe } from '../api'
import { Icon } from '../components/Icon'
import { Shape } from '../components/Shape'
import { Feuille, GesteDuBas, Sortie, SousLePouce } from '../components/Pieces'
import { LegendaireOuvert } from '../components/Ouverts'
import { DivinDescendu } from '../components/DivinDescendu'
import { SerieCorrigee } from '../components/SerieCorrigee'
import { APorter, CeQueTuGagnes, MissionsAccomplies, NouveauxTrophees, emojisAPorter, useNiveauRelu } from '../components/Gains'
import { Etoiles } from '../components/Etoiles'
import { GerbeDeJuste } from '../components/Gerbe'
import { NicheALaRevelation } from '../components/NicheReagit'
import { nicheRetientSonSouffle } from '../niche'
import { rareEnCampagne, reactionDuSolo } from '../../../shared/niche'
import { Dessin } from '../components/Avatar'
import { Balise } from '../components/Balise'
import { LUEUR, lueur } from '../components/Atlas'
import { confirmDialog, type DialogOptions } from '../components/Dialog'
import { SignalerLaQuestion } from '../components/SignalerLaQuestion'
import type { QuestionSignalee } from '../../../shared/signalement'
import { espacesFines } from '../format'
import { showToast } from '../state'
import { answersSizeClass, questionSizeClass } from '../games/quiz/questionSize'
import { toucher } from '../toucher'
import { BRANCHES, branche as brancheDe, deLaBranche, nomDansLaPhrase, ouvertsDansLaBranche, prochainDansLaBranche, type Branche, type CleDeBranche } from '../../../shared/branches'
import { SOUS_THEMES } from '../../../shared/sousThemes'
import { chapitreDuPalier, chapitresDe } from '../../../shared/chapitres'
import { NOM_NIVEAU, QUESTION_A_LA_MARCHE, type CorrectionDeCampagne, type QuestionDeCampagne } from '../../../shared/campagne'
import { MAITRES_DU_CABINET } from '../../../shared/fonds'
import { THEMES } from '../../../shared/themes'
import { aPorterDesTrophees, objetsAPorter, partsDeLXp, tropheesTombes, xpDesTrophees } from '../../../shared/gains'
import { etapesDeLaPiste } from '../../../shared/pistes'
import {
  CONFETTIS_DES_ETOILES,
  JOURS_DE_SA_PROGRESSION,
  PALIERS,
  PALIER_DU_MAITRE,
  PALIERS_DU_SENTIER,
  QUESTIONS_PAR_EPREUVE,
  SEUIL_DES_PALIERS,
  VIES_PAR_ACHAT_MAX,
  cleDeMaitre,
  couleurDePiste,
  difficulteDuMelange,
  etoilesDe,
  etoilesDuSentier,
  pourcentDeChance,
  regleDuPalier,
  sentierQuOnAvance,
  texteDuMelange,
  titreDeMaitre,
  type ChanceDuSentier,
  type EpreuveDeSentier,
  type EtatDesSentiers,
  type FinDEpreuve,
  type RegleDuPalier,
  type ReponseDEpreuve,
  type SentierDuJoueur,
  type VieDesSentiers,
} from '../../../shared/sentiers'

// Les sentiers du savoir (`shared/sentiers.ts`), le second onglet de la
// campagne : douze sentiers, un par branche, de douze paliers chacun, où se
// gagnent les avatars du savoir. Le serveur compte tout — paliers, vies,
// étoiles — et ne donne la bonne réponse qu'après la sienne : la page montre.
//
// Les écrans suivent la maquette validée le 5 octobre 2026 : les sentiers en
// tuiles, un sentier en chemin qui monte (une case par palier, l'avatar à
// gagner sur le sien), l'épreuve et sa barre de seize cases — les bonnes
// réponses depuis la gauche, les fautes depuis la droite, la ligne d'or au
// seuil —, la révélation d'un portrait, et le rachat des vies.

/** L'adresse d'un sentier : `#sentier-foret`. Celle des sentiers : `#sentiers`. */
export const ADRESSE_DES_SENTIERS = '#sentiers'
const PREFIXE = '#sentier-'

/** Le sentier que désigne l'adresse, s'il en est un. */
export function sentierDeLAdresse(hash: string): CleDeBranche | null {
  return hash.startsWith(PREFIXE) ? (brancheDe(hash.slice(PREFIXE.length))?.key ?? null) : null
}

/** L'entrée d'historique d'un sentier ouvert d'ici : « ← Les sentiers » y recule. */
const OUVERT_ICI = 'fiestappSentierOuvert'

type Ecran =
  | { e: 'chargement' }
  | { e: 'erreur'; motif: string }
  | { e: 'carte' }
  | {
      e: 'epreuve'
      epreuve: EpreuveDeSentier
      question: QuestionDeCampagne
      reponse: ReponseDEpreuve | null
      choix: number | null
      /** Ce que l'épreuve a rapporté depuis qu'on l'a ouverte sur cette page — le palier validé compris (`xpPalier`). */
      xp: number
      xpPalier: number
      justesIci: number
    }
  /** Sa fin : la dernière réponse, ou — arrêtée là une fois validée — la fin que le serveur rend (`FinDEpreuve`). */
  | { e: 'fin'; reponse: FinDEpreuve; xp: number; xpPalier: number; justesIci: number; correction: CorrectionDeCampagne[] | null; porte: boolean }
  | { e: 'vies'; branche: CleDeBranche | null }

/** « dans 3 h 12 », « dans 8 min » : jusqu'au retour des vies. */
export function dansCombien(ms: number): string {
  const minutes = Math.max(1, Math.ceil(ms / 60_000))
  if (minutes < 60) return `dans ${minutes} min`
  return `dans ${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, '0')}`
}

/** Le palier à jouer d'un sentier : celui qui suit le dernier validé, le maître après le sommet ; null quand tout est fait. */
const paliersAJouer = (s: SentierDuJoueur): number | null => (s.paliers >= PALIER_DU_MAITRE ? null : s.paliers + 1)

const libelleVies = (v: VieDesSentiers) => `${v.jour} vie${v.jour > 1 ? 's' : ''}${v.reserve > 0 ? ` et ${v.reserve} en réserve` : ''}`

/**
 * « La septième faute » : celle qui franchit la ligne dépend du seuil de
 * l'épreuve — la cinquième à 12 sur 16, la septième à 10, la huitième au
 * maître. Écrite en dur, la cinquième seule avait des lettres.
 */
const ORDINAUX = ['', 'première', 'deuxième', 'troisième', 'quatrième', 'cinquième', 'sixième', 'septième', 'huitième', 'neuvième', 'dixième']
const ordinal = (n: number) => ORDINAUX[n] ?? `${n}ᵉ`

/**
 * Les sentiers demandés d'avance, avec l'état de la campagne (`CampagneApp`) :
 * la page ouverte sur eux (`#sentiers`, où mène le bouton de l'accueil) ne
 * les demandait qu'une fois cet état arrivé, au montage de `Sentiers` — un
 * aller-retour de plus, à chaque visite. Le premier `relire` les prend.
 *
 * Les parcours de thème partaient avec eux, quand ils vivaient sous les
 * douze sentiers : ils sont dans l'onglet « Apprendre » (`Parcours.tsx`).
 */
let sentiersDAvance: Promise<EtatDesSentiers> | null = null

export function demanderLesSentiers() {
  sentiersDAvance ??= api.campagne.sentiers.etat()
  // Un refus se dira au montage, quand `relire` le reprendra.
  sentiersDAvance.catch(() => {})
}

/** Les sentiers demandés d'avance s'il y en a — une fois —, sinon demandés tout de suite. */
export function lesSentiers(): Promise<EtatDesSentiers> {
  const dAvance = sentiersDAvance
  sentiersDAvance = null
  return dAvance ?? api.campagne.sentiers.etat()
}

/**
 * Les sentiers, dans la page de la campagne : la carte des douze sentiers,
 * un sentier, une épreuve, sa fin, le rachat des vies. `onglets`, la rangée
 * « La série · Les sentiers » de la campagne, ne paraît que sur la carte :
 * on ne change pas de mode au milieu d'un chemin.
 */
export function Sentiers({
  onglets,
  onSerie,
  onLu,
}: {
  onglets: ReactNode
  onSerie: () => void
  /** Chaque état lu : la page des sentiers en tire le point d'or du volet de l'Invasion (`EtatDesSentiers.invasion`). */
  onLu?: (etat: EtatDesSentiers) => void
}) {
  const [etat, setEtat] = useState<EtatDesSentiers | null>(null)
  const [ecran, setEcranBrut] = useState<Ecran>({ e: 'chargement' })
  const [ouvert, setOuvert] = useState<CleDeBranche | null>(() => sentierDeLAdresse(window.location.hash))
  // Le sentier qu'une tuile a fait monter dans le bloc du haut — et celui d'où
  // l'on revient : la carte le montre encore au retour.
  const [choisi, setChoisi] = useState<CleDeBranche | null>(() => sentierDeLAdresse(window.location.hash))
  const [busy, setBusy] = useState(false)
  const [erreur, setErreur] = useState('')
  const setEcran = (e: Ecran) => {
    setEcranBrut(e)
    window.scrollTo(0, 0)
  }

  const relire = async () => {
    const lu = await lesSentiers()
    setEtat(lu)
    onLu?.(lu)
    return lu
  }

  useEffect(() => {
    let vivant = true
    relire()
      .then(() => vivant && setEcranBrut({ e: 'carte' }))
      .catch(e => vivant && setEcranBrut({ e: 'erreur', motif: motifDe(e) }))
    // Le retour du navigateur, ou un lien vers un sentier : on quitte la fin
    // d'une épreuve ou le rachat des vies pour le chemin qu'il désigne. Une
    // épreuve en cours, elle, reste à l'écran : on la quitte par son bouton,
    // qui dit ce qu'il en coûte.
    const suivre = () => {
      setOuvert(sentierDeLAdresse(window.location.hash))
      setEcranBrut(e => (e.e === 'fin' || e.e === 'vies' ? { e: 'carte' } : e))
    }
    window.addEventListener('hashchange', suivre)
    window.addEventListener('popstate', suivre)
    return () => {
      vivant = false
      window.removeEventListener('hashchange', suivre)
      window.removeEventListener('popstate', suivre)
    }
  }, [])

  /** Un sentier, avec son entrée d'historique : le retour du téléphone ramène aux sentiers. */
  const ouvrirSentier = (b: CleDeBranche) => {
    history.pushState({ ...(history.state ?? {}), [OUVERT_ICI]: true }, '', `${PREFIXE}${b}`)
    setOuvert(b)
    setChoisi(b)
    setEcran({ e: 'carte' })
  }
  /** Une tuile touchée : son sentier monte dans le bloc, qu'on voit — on n'y entre pas encore. */
  const montrerSentier = (b: CleDeBranche) => {
    setChoisi(b)
    versLeHaut()
  }
  /** « ← Les sentiers » : d'un cran si c'est d'ici qu'on l'a ouvert, sans entrée en double sinon. */
  const revenirAuxSentiers = () => {
    if ((history.state as Record<string, unknown> | null)?.[OUVERT_ICI] === true) history.back()
    else history.replaceState(history.state, '', ADRESSE_DES_SENTIERS)
    setOuvert(null)
    setEcran({ e: 'carte' })
  }
  /** Retour au sentier d'une épreuve : il est peut-être déjà ouvert sous elle. */
  const retourAuSentier = (b: CleDeBranche) => {
    if (ouvert !== b) {
      history.replaceState(history.state, '', `${PREFIXE}${b}`)
      setOuvert(b)
    }
    setEcran({ e: 'carte' })
    void relire().catch(() => {})
  }

  const jouer = async (b: CleDeBranche, palier: number) => {
    if (busy || !etat) return
    // Une autre épreuve ouverte : on ne la quitte pas sans le dire. Le serveur
    // refermait en silence un rejeu ou une épreuve validée, et refusait un
    // palier en jeu sans offrir de le laisser pour celui qu'on visait.
    const quitter = quitterPourCePalier(etat.epreuve, b, palier, etat.vies)
    if (quitter && !(await confirmDialog(quitter.dialogue))) return
    setBusy(true)
    setErreur('')
    let vies = etat.vies
    try {
      if (quitter) {
        // Sa fin éventuelle (validée) est rangée par le serveur : ses trophées tombent quand même.
        const lu = await api.campagne.sentiers.abandonner(quitter.epreuve.id)
        setEtat(lu)
        vies = lu.vies
      }
      const epreuve = await api.campagne.sentiers.commencer(b, palier)
      if (epreuve.question) setEcran({ e: 'epreuve', epreuve, question: epreuve.question, reponse: null, choix: null, xp: 0, xpPalier: 0, justesIci: 0 })
    } catch (e) {
      // Sans vie, l'écran du rachat plutôt qu'un refus sec.
      if (vies && vies.jour + vies.reserve <= 0 && palier > (etat?.sentiers.find(s => s.branche === b)?.paliers ?? 0)) setEcran({ e: 'vies', branche: b })
      else setErreur(motifDe(e))
    } finally {
      setBusy(false)
    }
  }

  const reprendre = (epreuve: EpreuveDeSentier) => {
    if (epreuve.question) setEcran({ e: 'epreuve', epreuve, question: epreuve.question, reponse: null, choix: null, xp: 0, xpPalier: 0, justesIci: 0 })
  }

  const repondre = async (choix: number) => {
    if (ecran.e !== 'epreuve' || ecran.reponse || busy) return
    // Sa niche retient son souffle jusqu'au verdict du serveur.
    nicheRetientSonSouffle()
    setBusy(true)
    setErreur('')
    try {
      const reponse = await api.campagne.sentiers.repondre(ecran.epreuve.id, ecran.question.index, choix)
      setEcranBrut({
        ...ecran,
        reponse,
        choix,
        epreuve: reponse.epreuve,
        xp: ecran.xp + reponse.xp + (reponse.xpPalier ?? 0),
        xpPalier: ecran.xpPalier + (reponse.xpPalier ?? 0),
        justesIci: ecran.justesIci + (reponse.juste ? 1 : 0),
      })
      if (reponse.vies) setEtat(avant => avant && { ...avant, vies: reponse.vies! })
    } catch (e) {
      setErreur(motifDe(e))
    } finally {
      setBusy(false)
    }
  }

  const suivante = () => {
    if (ecran.e !== 'epreuve' || !ecran.reponse) return
    const r = ecran.reponse
    if (r.epreuve.finie || !r.epreuve.question) {
      setEcran({ e: 'fin', reponse: r, xp: ecran.xp, xpPalier: ecran.xpPalier, justesIci: ecran.justesIci, correction: null, porte: false })
      void relire().catch(() => {})
      return
    }
    setEcran({ ...ecran, question: r.epreuve.question, reponse: null, choix: null })
  }

  /**
   * Abandonner l'épreuve — ou, validée, s'arrêter là : rien à confirmer, rien
   * à perdre, et sa fin comme à la seizième question — les étoiles, le
   * portrait révélé, « Le porter ». Abandonnée une fois validée, elle sautait
   * cet écran : la récompense même des sentiers ne se montrait pas.
   */
  const abandonner = async () => {
    if (ecran.e !== 'epreuve' || busy) return
    const validee = ecran.epreuve.issue === 'validee'
    if (!validee) {
      const enJeu = !ecran.epreuve.rejeu
      const ok = await confirmDialog({
        title: 'Abandonner l’épreuve ?',
        message: enJeu
          ? 'Un palier abandonné compte comme raté : une vie de moins. « Partir », en haut, la garde sans rien coûter.'
          : 'Tu ne perds rien : ce rejeu ne coûte aucune vie.',
        confirmLabel: 'Abandonner',
        cancelLabel: 'Continuer',
        danger: enJeu,
      })
      if (!ok) return
    }
    setBusy(true)
    try {
      const lu = await api.campagne.sentiers.abandonner(ecran.epreuve.id)
      setEtat(lu)
      if (lu.fin) {
        setEcran({ e: 'fin', reponse: lu.fin, xp: ecran.xp, xpPalier: ecran.xpPalier, justesIci: ecran.justesIci, correction: null, porte: false })
      } else retourAuSentier(ecran.epreuve.branche)
    } catch (e) {
      setErreur(motifDe(e))
    } finally {
      setBusy(false)
    }
  }

  // « Signaler une erreur » : la même feuille que la série et le quiz du jour, en plusieurs points d'un coup.
  const [aSignaler, setASignaler] = useState<{ epreuve: string; index: number; question: QuestionSignalee } | null>(null)
  const signaler = async (epreuve: string, index: number, texte: string) => {
    try {
      await api.campagne.signaler(epreuve, index, texte)
    } catch (e) {
      // Le motif se dit dans la feuille, qui reste ouverte avec ce qu'il a corrigé.
      throw new Error(motifDe(e))
    }
    setASignaler(null)
    showToast({ kind: 'info', message: 'Merci : c’est envoyé' })
  }

  if (ecran.e === 'chargement') return <SentiersEnChemin onglets={onglets} />
  if (ecran.e === 'erreur' || !etat) {
    return (
      <div className="player-shell campagne sentiers">
        <Sortie />
        {onglets}
        <p className="error">{ecran.e === 'erreur' ? ecran.motif : 'Les sentiers ne répondent pas : réessaie dans un instant.'}</p>
      </div>
    )
  }

  if (ecran.e === 'epreuve') {
    const { question: q, reponse: r } = ecran
    return (
      <>
      <EcranDEpreuve
        ecran={ecran}
        vies={etat.vies}
        busy={busy}
        erreur={erreur}
        onRepondre={i => void repondre(i)}
        onSuivante={suivante}
        onPartir={() => {
          retourAuSentier(ecran.epreuve.branche)
          showToast({ kind: 'info', message: 'L’épreuve t’attend : son palier la reprend' })
        }}
        onQuitter={() => void abandonner()}
        onSignaler={() => {
          if (!r) return
          setASignaler({
            epreuve: ecran.epreuve.id,
            index: q.index,
            // Telle qu'il l'a lue : ses réponses dans l'ordre de l'épreuve, la bonne que sa réponse a dite.
            question: { texte: q.texte, reponses: q.reponses, bonne: r.bonne, anecdote: r.anecdote, categorie: q.categorie, marche: QUESTION_A_LA_MARCHE[q.niveau] },
          })
        }}
      />
      {aSignaler && (
        <SignalerLaQuestion question={aSignaler.question} onEnvoyer={texte => signaler(aSignaler.epreuve, aSignaler.index, texte)} onFermer={() => setASignaler(null)} />
      )}
      </>
    )
  }

  if (ecran.e === 'fin') {
    const voirCorrection = async () => {
      try {
        const correction = await api.campagne.correction(ecran.reponse.epreuve.id)
        setEcranBrut({ ...ecran, correction })
      } catch (e) {
        setErreur(motifDe(e))
      }
    }
    const b = ecran.reponse.epreuve.branche
    return (
      <FinDEpreuve
        fin={ecran}
        etat={etat}
        busy={busy}
        erreur={erreur}
        onCorrection={() => void voirCorrection()}
        onPorte={() => setEcranBrut({ ...ecran, porte: true })}
        onRejouer={() => void jouer(b, ecran.reponse.epreuve.palier)}
        onSuivant={() => void jouer(b, ecran.reponse.epreuve.palier + 1)}
        onSentier={() => retourAuSentier(b)}
        onVies={() => setEcran({ e: 'vies', branche: b })}
      />
    )
  }

  if (ecran.e === 'vies') {
    return (
      <PlusDeVies
        etat={etat}
        onAchat={lu => {
          setEtat(lu)
          showToast({ kind: 'info', message: `Ta réserve : ${lu.vies.reserve} vie${lu.vies.reserve > 1 ? 's' : ''}` })
        }}
        onSentier={() => (ecran.branche ? retourAuSentier(ecran.branche) : revenirAuxSentiers())}
        onSerie={onSerie}
      />
    )
  }

  if (ouvert) {
    const s = etat.sentiers.find(x => x.branche === ouvert)!
    return (
      <SentierVu
        sentier={s}
        etat={etat}
        busy={busy}
        erreur={erreur}
        onRetour={revenirAuxSentiers}
        onJouer={n => void jouer(ouvert, n)}
        onReprendre={reprendre}
        onVies={() => setEcran({ e: 'vies', branche: ouvert })}
      />
    )
  }

  return (
    <CarteDesSentiers
      etat={etat}
      onglets={onglets}
      erreur={erreur}
      choisi={choisi}
      onChoisir={montrerSentier}
      onOuvrir={ouvrirSentier}
      onReprendre={reprendre}
      onVies={() => setEcran({ e: 'vies', branche: null })}
    />
  )
}

/** La page qui s'ouvre tout de suite : les onglets, puis la place des sentiers, sans rien décaler. */
export function SentiersEnChemin({ onglets }: { onglets: ReactNode }) {
  return (
    <div className="player-shell campagne sentiers" aria-busy="true">
      <Sortie />
      {onglets}
      <div className="sentiers-haut sentiers-haut-vide" aria-hidden="true" />
      <div className="sentiers-grille">
        {BRANCHES.map(b => (
          <span key={b.key} className="sentiers-tuile sentiers-tuile-vide" style={lueur(LUEUR[b.key])}>
            <b>{b.nom}</b>
          </span>
        ))}
      </div>
    </div>
  )
}

// ── Les pièces ──────────────────────────────────────────────────────────────

/** Un cœur, plein ou vide : les vies des sentiers, comme celles de la série. */
function Coeur({ plein = true }: { plein?: boolean }) {
  return (
    <svg className="icon coeur" viewBox="0 0 24 24" fill={plein ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={1.8} strokeLinejoin="round" aria-hidden="true">
      <path d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2Z" />
    </svg>
  )
}

/** Les vies du jour en un cœur et un nombre (les trois cœurs restent à la série), la réserve à côté. */
function ViesDuJour({ vies }: { vies: VieDesSentiers }) {
  return (
    <span className={'vies-jour' + (vies.jour + vies.reserve === 0 ? ' vies-vides' : '')} role="img" aria-label={`${libelleVies(vies)} aujourd’hui`}>
      <Coeur plein={vies.jour + vies.reserve > 0} />
      {vies.jour}
      {vies.reserve > 0 && <small>+{vies.reserve}</small>}
    </span>
  )
}

/**
 * Un portrait, dessiné ou en silhouette dorée, à sa taille. Petit, il tient
 * dans son disque, comme dans une liste ; en grand — sa révélation —, ce qui
 * en sort, son aura et ses étoiles.
 */
function Portrait({ cle, verrouille, taille, grand }: { cle: string; verrouille?: boolean; taille: number; grand?: boolean }) {
  return (
    <span className={'sentier-portrait' + (grand ? ' sentier-portrait-grand' : '')} style={{ width: taille, height: taille }}>
      <Dessin cle={cle} verrouille={verrouille} grand={grand} />
    </span>
  )
}

/**
 * La barre d'une épreuve : seize cases, les bonnes réponses montent de la
 * gauche, les fautes de la droite, et la ligne d'or au seuil — celle que les
 * fautes ne doivent pas franchir.
 */
export function BarreDEpreuve({
  justes,
  fausses,
  seuil,
  neuve,
  total = QUESTIONS_PAR_EPREUVE,
}: {
  justes: number
  fausses: number
  seuil: number
  neuve?: 'ok' | 'ko' | null
  /** Ses cases : seize aux sentiers, dix aux parcours de thème. */
  total?: number
}) {
  return (
    <div
      className="epreuve-cases"
      style={{ '--cases': total } as CSSProperties}
      role="img"
      aria-label={`${justes} bonne${justes > 1 ? 's' : ''} réponse${justes > 1 ? 's' : ''}, ${fausses} faute${fausses > 1 ? 's' : ''}, ${seuil} pour valider`}
    >
      {Array.from({ length: total }, (_, i) => {
        const ok = i < justes
        const ko = i >= total - fausses
        const neuf = (neuve === 'ok' && i === justes - 1) || (neuve === 'ko' && i === total - fausses)
        return <i key={i} className={(ok ? 'case-ok' : ko ? 'case-ko' : '') + (neuf ? ' case-neuve' : '')} />
      })}
      <span className="epreuve-seuil" style={{ '--seuil': seuil } as CSSProperties} />
    </div>
  )
}

// ── Sa chance, en piste ─────────────────────────────────────────────────────
// La couleur d'un palier pour lui, comme une piste de ski : `Balise`
// (`components/Balise.tsx`), que l'expédition pose aussi sur ses escales.

/** Sa chance sur le palier qui l'attend dans ce sentier, si le serveur l'a dite (`EtatDesSentiers.pourToi`). */
const saChance = (etat: EtatDesSentiers, b: CleDeBranche, palier: number | null): ChanceDuSentier | undefined =>
  palier === null ? undefined : etat.pourToi?.find(c => c.branche === b && c.palier === palier)

/** « 35 % » : une chance telle que la page l'écrit, le signe collé par une espace fine insécable. */
const pourcents = (chance: number) => `${pourcentDeChance(chance)}\u202f%`

/**
 * « 28 % il y a une semaine » : ce que sa chance valait, quand ses réponses
 * depuis l'ont changée d'un point au moins — à la baisse aussi : elle dit ce
 * qui est.
 */
function saChanceAvant(c: ChanceDuSentier): string | null {
  if (c.avant === undefined || pourcentDeChance(c.avant) === pourcentDeChance(c.chance)) return null
  return `${pourcents(c.avant)} il y a ${JOURS_DE_SA_PROGRESSION === 7 ? 'une semaine' : `${JOURS_DE_SA_PROGRESSION} jours`}`
}

// ── La carte des sentiers ───────────────────────────────────────────────────

/** Ce qu'on voit d'une branche sur sa tuile : son dernier portrait gagné, sinon le premier, en silhouette. */
function vitrineDe(b: Branche, s: SentierDuJoueur): { cle: string; verrouille: boolean } {
  const n = ouvertsDansLaBranche(b, { [b.key]: s.paliers })
  return n > 0 ? { cle: b.portraits[n - 1].key, verrouille: false } : { cle: b.portraits[0].key, verrouille: true }
}

/**
 * La carte des sentiers : le bloc du haut, puis les douze tuiles. Une tuile
 * touchée montre son sentier dans le bloc — on le voit avant d'y entrer (la
 * demande du propriétaire du 5 octobre 2026) ; touchée quand le bloc la
 * montre déjà, elle y entre, comme le bouton du bloc.
 */
export function CarteDesSentiers({
  etat,
  onglets,
  erreur,
  choisi,
  onChoisir,
  onOuvrir,
  onReprendre,
  onVies,
}: {
  etat: EtatDesSentiers
  onglets: ReactNode
  erreur: string
  /** Le sentier qu'une tuile a fait monter dans le bloc ; sinon, celui qu'on avance. */
  choisi: CleDeBranche | null
  onChoisir: (b: CleDeBranche) => void
  onOuvrir: (b: CleDeBranche) => void
  onReprendre: (e: EpreuveDeSentier) => void
  onVies: () => void
}) {
  const avatars = etat.sentiers.reduce((n, s) => n + ouvertsDansLaBranche(brancheDe(s.branche)!, { [s.branche]: s.paliers }), 0)
  const maitres = etat.sentiers.filter(s => s.paliers >= PALIER_DU_MAITRE).length
  const etoiles = etat.sentiers.reduce((n, s) => n + etoilesDuSentier(s), 0)
  const montre = sentierMontre(etat, choisi)
  return (
    <div className="player-shell campagne sentiers">
      <Sortie />
      {onglets}
      {erreur && (
        <p className="error" role="alert">
          {erreur}
        </p>
      )}
      <HautDesSentiers etat={etat} montre={montre} onOuvrir={onOuvrir} onReprendre={onReprendre} onVies={onVies} />
      <div className="sentiers-compte">
        <span className="label">Tes douze sentiers</span>
        <span className="muted small">{`${avatars} avatar${avatars > 1 ? 's' : ''} sur ${BRANCHES.length * 6} · ${maitres} maître${maitres > 1 ? 's' : ''}${etoiles > 0 ? ` · ★ ${etoiles}` : ''}`}</span>
      </div>
      <div className="sentiers-grille">
        {BRANCHES.map(b => {
          const s = etat.sentiers.find(x => x.branche === b.key)!
          const n = ouvertsDansLaBranche(b, { [b.key]: s.paliers })
          const v = vitrineDe(b, s)
          const etatDuSentier = s.paliers >= PALIER_DU_MAITRE ? 'Maître' : s.paliers >= PALIERS_DU_SENTIER ? 'Maître à tenter' : s.paliers === 0 ? 'À commencer' : `Palier ${s.paliers + 1}`
          // La difficulté du palier à jouer, d'un mot — lue sur le mélange réglé au QG s'il en a un : on sait contre quoi on joue avant d'entrer.
          const difficulte = s.paliers >= PALIER_DU_MAITRE ? null : difficulteDuMelange(regleDuPalier(s.paliers + 1, etat.melanges)!.melange)
          const etoilesIci = etoilesDuSentier(s)
          // Ce que le palier à jouer est pour lui, d'un coup d'œil : la tuile où il a ses chances.
          const sienne = saChance(etat, b.key, s.paliers >= PALIER_DU_MAITRE ? null : s.paliers + 1)
          return (
            <button
              key={b.key}
              type="button"
              className={'sentiers-tuile' + (s.paliers >= PALIERS_DU_SENTIER ? ' sentiers-tuile-complete' : '')}
              style={lueur(LUEUR[b.key])}
              aria-label={`${b.nom}, ${b.categorie} : ${n} avatar${n > 1 ? 's' : ''} sur 6, ${etatDuSentier.toLowerCase()}${difficulte ? `, ${difficulte}` : ''}${sienne ? `, pour toi piste ${couleurDePiste(sienne.chance)}, ${pourcents(sienne.chance)} de chances` : ''}${etoilesIci > 0 ? `, ${etoilesIci} étoile${etoilesIci > 1 ? 's' : ''}` : ''}`}
              aria-pressed={montre?.branche === b.key}
              onClick={() => (montre?.branche === b.key ? onOuvrir(b.key) : onChoisir(b.key))}
            >
              {sienne && (
                <span className="sentiers-balise" aria-hidden="true">
                  <Balise couleur={couleurDePiste(sienne.chance)} />
                </span>
              )}
              <Portrait cle={v.cle} verrouille={v.verrouille} taille={46} />
              <b>{b.nom}</b>
              {/* Le nom est une image : « Le tour du monde » pose de la culture
                  générale, pas de la géographie (un retour de joueur du
                  10 octobre 2026). La catégorie se dit sous lui. */}
              <span className="sentiers-categorie" aria-hidden="true">
                {b.categorie}
              </span>
              <span className="sentiers-mini" aria-hidden="true">
                {b.portraits.map((p, i) => (
                  <i key={p.key} className={i < n ? 'mini-ok' : undefined} />
                ))}
              </span>
              <span className="sentiers-etat" aria-hidden="true">
                {s.paliers >= PALIER_DU_MAITRE && <Icon name="crown" />}
                {etatDuSentier}
                {etoilesIci > 0 && <span className="sentiers-etoiles">{` · ★ ${etoilesIci}`}</span>}
              </span>
              {difficulte && (
                <span className="sentiers-difficulte" aria-hidden="true">
                  {difficulte}
                </span>
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}

// ── Le haut des sentiers ────────────────────────────────────────────────────

/**
 * Les paliers à gagner en jouant avant de connaître les règles : en deçà, elles
 * restent dépliées. Les paliers repris des portraits d'avant n'y comptent pas
 * — validés sans épreuve, donc sans étoiles : ceux-là n'ont encore rien joué
 * ici, et ce sont eux qui découvrent les sentiers.
 */
const PALIERS_DU_DEBUTANT = 3

/** Le sentier que montre le bloc du haut : son palier à jouer (null quand tout est fait), et l'épreuve qu'on y a laissée. */
interface SentierMontre {
  branche: CleDeBranche
  palier: number | null
  laissee: boolean
}

/**
 * Celui qu'une tuile a choisi, sinon celui qu'on avance (`sentierQuOnAvance`,
 * comme l'accueil : l'épreuve laissée d'abord, sinon le plus haut qui n'est
 * pas au sommet) ; null quand il n'y a rien à montrer.
 */
function sentierMontre(etat: EtatDesSentiers, choisi: CleDeBranche | null): SentierMontre | null {
  const laissee = etat.epreuve
  if (choisi) {
    const s = etat.sentiers.find(x => x.branche === choisi)
    if (s) {
      const ici = laissee?.branche === choisi
      return { branche: choisi, palier: ici ? laissee.palier : s.paliers >= PALIER_DU_MAITRE ? null : s.paliers + 1, laissee: ici }
    }
  }
  return sentierQuOnAvance(etat.sentiers, laissee && { branche: laissee.branche, palier: laissee.palier })
}

/** Vers le bloc du haut, qu'une tuile vient de changer : il remonte en vue, sans bouger s'il y est déjà. */
function versLeHaut() {
  let calme = false
  try {
    calme = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  } catch {
    calme = true
  }
  document.querySelector<HTMLElement>('.sentiers-haut')?.scrollIntoView({ behavior: calme ? 'auto' : 'smooth', block: 'nearest' })
}

/**
 * Le haut des sentiers, en un seul bloc (le choix du 5 octobre 2026 : la piste
 * A de la maquette, avec les règles de la piste D) — il remplace une bulle
 * pour les vies et une carte pour continuer. Le sentier montré en panorama
 * (`sentierMontre` : celui d'une tuile touchée, sinon celui qu'on avance),
 * les vies en cœurs, et les règles : en entier tant qu'on débute, repliées
 * sous « Comment ça marche ? » ensuite. Sans sentier à montrer, les règles,
 * et le geste qui mène aux tuiles.
 */
function HautDesSentiers({
  etat,
  montre,
  onOuvrir,
  onReprendre,
  onVies,
}: {
  etat: EtatDesSentiers
  montre: SentierMontre | null
  onOuvrir: (b: CleDeBranche) => void
  onReprendre: (e: EpreuveDeSentier) => void
  onVies: () => void
}) {
  const laissee = etat.epreuve
  const cible = montre
  const joues = etat.sentiers.reduce((n, s) => n + s.etoiles.filter(e => e > 0).length, 0)
  const regles = joues < PALIERS_DU_DEBUTANT ? (
    <div className="pano-regles">
      <ReglesDesSentiers />
    </div>
  ) : (
    <details className="pano-regles">
      <summary>{espacesFines('Comment ça marche ?')}</summary>
      <ReglesDesSentiers />
    </details>
  )
  if (!cible) {
    const rien = etat.sentiers.every(s => s.paliers === 0)
    return (
      <section className="sentiers-haut sentiers-haut-sans">
        <div className="pano-tete">
          <h2>Les sentiers du savoir</h2>
          <p className="muted small">
            {rien ? 'Douze sentiers, un par branche du savoir. Chacun monte en douze paliers.' : 'Tes sentiers commencés sont au sommet : tente leur maître, ou ouvre un autre sentier.'}
          </p>
        </div>
        {regles}
        <CoeursDuJour vies={etat.vies} onVies={onVies} />
        <button type="button" className="btn btn-primary btn-block" onClick={versLesTuiles}>
          {rien ? 'Choisir mon premier sentier' : 'Choisir un sentier'}
        </button>
      </section>
    )
  }
  const b = brancheDe(cible.branche)!
  const s = etat.sentiers.find(x => x.branche === b.key)!
  const c = cible.palier
  const sienne = saChance(etat, b.key, c)
  const prochain = c === null ? null : prochainDansLaBranche(b, { [b.key]: c - 1 })
  const ici = prochain?.portrait.palier === c ? prochain.portrait : null
  const reponses = laissee ? laissee.justes + laissee.fausses : 0
  const nomDuPalier = c === PALIER_DU_MAITRE ? 'Le palier de maître' : `Palier ${c}`
  const [titre, detail] =
    cible.laissee && laissee
      ? ['Ton épreuve t’attend', reponses > 0 ? `${nomDuPalier} · ${laissee.justes} bonne${laissee.justes > 1 ? 's' : ''} sur ${reponses}` : nomDuPalier]
      : c === null
        ? [titreDeMaitre(b), 'Tous ses paliers sont validés : rejoue-les pour leurs étoiles']
        : ici
          ? [`${ici.nom} t’attend`, `Valide le palier ${c} pour l’ouvrir`]
          : prochain
            ? [`Vers ${nomDansLaPhrase(prochain.portrait.nom)}`, `Palier ${c}, puis ${nomDansLaPhrase(prochain.portrait.nom)} au palier ${prochain.portrait.palier}`]
            : ['Le maître t’attend', `Seize expertes, et le titre « ${titreDeMaitre(b)} »`]
  // Une épreuve laissée sur un autre sentier que celui montré : elle bloque
  // toutes les autres, le bloc la rappelle — sinon on n'en savait rien qu'au
  // refus, sur le chemin.
  const ailleurs = cible.laissee ? null : epreuveQuiBloque(laissee, b.key, c)
  const geste = cible.laissee
    ? 'Reprendre l’épreuve'
    : c === null
      ? 'Voir le sentier'
      : c === PALIER_DU_MAITRE
        ? 'Tenter le maître'
        : s.paliers === 0
          ? 'Commencer le sentier'
          : `Continuer · palier ${c}`
  return (
    <section className="sentiers-haut" style={lueur(LUEUR[b.key])}>
      {/* Une tuile touchée change ce qu'il montre : le lecteur d'écran l'entend. */}
      <div className="pano-tete" aria-live="polite">
        <span className="label">{`${b.nom} · ${c === null ? 'sentier achevé' : c === PALIER_DU_MAITRE ? 'le palier de maître' : `palier ${c} sur ${PALIERS_DU_SENTIER}`}`}</span>
        <h2>{titre}</h2>
        <p className="muted small">{detail}</p>
        <p className="pano-categorie small">
          {`Ses questions : ${b.categorie}`}
          {/* Le thème du chapitre que le palier à jouer ouvre, s'il en a un, et sa difficulté en un mot. */}
          {c !== null && chapitreDuPalier(b.key, c) && ` · ${chapitreDuPalier(b.key, c)!.nom}`}
          {c !== null && regleDuPalier(c) && ` · ${difficulteDuMelange(regleDuPalier(c, etat.melanges)!.melange)}`}
          {etoilesDuSentier(s) > 0 && ` · ★ ${etoilesDuSentier(s)} sur ${PALIERS.length * 3}`}
        </p>
        {/* Sa chance d'y passer du premier coup — pas sur une épreuve déjà entamée, qui a ses bonnes réponses. */}
        {sienne && !cible.laissee && (
          <p className="pano-pour-toi small">
            <Balise couleur={couleurDePiste(sienne.chance)} />
            <span>{espacesFines(`Pour toi : piste ${couleurDePiste(sienne.chance)}, ${pourcents(sienne.chance)} de chances du premier coup${saChanceAvant(sienne) ? ` (${saChanceAvant(sienne)})` : ''}`)}</span>
          </p>
        )}
      </div>
      <PanoramaDuSentier branche={b} sentier={s} courant={c} />
      {regles}
      <CoeursDuJour vies={etat.vies} onVies={onVies} />
      <button type="button" className="btn btn-primary btn-block" onClick={() => (cible.laissee && laissee ? onReprendre(laissee) : onOuvrir(b.key))}>
        {geste}
      </button>
      {ailleurs && (
        <p className="pano-ailleurs small">
          <span>{`${phraseDeLEpreuveQuiAttend(ailleurs, b.key)} : une seule à la fois.`}</span>
          <button type="button" className="link-inline" onClick={() => onReprendre(ailleurs)}>
            La reprendre
          </button>
        </p>
      )}
    </section>
  )
}

/** Vers les tuiles des sentiers, la première prête au doigt comme au clavier. */
function versLesTuiles() {
  const grille = document.querySelector<HTMLElement>('.sentiers-grille')
  let calme = false
  try {
    calme = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  } catch {
    // Sans matchMedia, on va droit au but.
    calme = true
  }
  grille?.scrollIntoView({ behavior: calme ? 'auto' : 'smooth', block: 'start' })
  grille?.querySelector<HTMLElement>('button')?.focus({ preventScroll: true })
}

/** Les règles en quatre lignes, les mêmes pour qui débute et sous « Comment ça marche ? ». */
function ReglesDesSentiers() {
  return (
    <ul className="pano-regles-liste">
      <li>
        <Icon name="check" />
        <span>{`${SEUIL_DES_PALIERS} bonnes sur ${QUESTIONS_PAR_EPREUVE} valident un palier`}</span>
      </li>
      <li>
        <Icon name="award" />
        <span>Un avatar tous les deux paliers</span>
      </li>
      <li>
        <CoeurBrise />
        <span>Un palier raté coûte une vie</span>
      </li>
      <li>
        <Icon name="crown" />
        <span>Au sommet, le maître et son titre</span>
      </li>
    </ul>
  )
}

/** Un cœur fendu : une vie perdue. Pas un cœur des vies — il ne se compte pas avec eux. */
function CoeurBrise() {
  return (
    <svg className="icon coeur-brise" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
      <path d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2Z" />
      <path d="m12.6 8.6-2 3.6 2.6 1.4-1.6 3.4" />
    </svg>
  )
}

/** Les vies du jour en cœurs — un par vie, pleins ou vides —, la réserve à côté, et de quoi en racheter. */
function CoeursDuJour({ vies, onVies }: { vies: VieDesSentiers; onVies: () => void }) {
  const ligne =
    vies.jour > 0
      ? vies.jour >= vies.parJour
        ? `${vies.parJour} vies sur ${vies.parJour} aujourd’hui`
        : `${vies.jour} vie${vies.jour > 1 ? 's' : ''} sur ${vies.parJour} · elles reviennent à minuit`
      : vies.reserve > 0
        ? 'Plus de vie du jour : ta réserve prend le relais'
        : 'Plus de vies : elles reviennent à minuit'
  return (
    <div className="pano-vies">
      <div className="pano-vies-ligne">
        <span className="pano-coeurs" role="img" aria-label={`${libelleVies(vies)} aujourd’hui`}>
          {Array.from({ length: vies.parJour }, (_, i) => (
            <Coeur key={i} plein={i < vies.jour} />
          ))}
        </span>
        {vies.reserve > 0 && (
          <span className="pano-reserve" aria-hidden="true">
            +{vies.reserve}
          </span>
        )}
        {/* « Racheter » laissait croire qu'on rachetait une vie perdue : on en prend en plus, pour la réserve. */}
        <button type="button" className="link-inline small pano-racheter" onClick={onVies}>
          Plus de vies
        </button>
      </div>
      <span className="muted small">{ligne}</span>
    </div>
  )
}

/** Où se pose une étape du panorama : sa colonne sur sept, et sa rangée — l'aller, le virage, le retour. */
function placeAuPanorama(n: number): { col: number; rang: 'aller' | 'virage' | 'retour' } {
  if (n <= 6) return { col: n, rang: 'aller' }
  if (n === 7) return { col: 6, rang: 'virage' }
  return { col: 14 - n, rang: 'retour' }
}

/** Une part de la largeur du panorama, comptée en colonnes. */
const colonnes = (k: number) => `${(k * 100) / 7}%`

/**
 * Le panorama d'un sentier : ses douze paliers en lacet — six à l'aller, six
 * au retour, le septième dans le virage —, un portrait tous les deux, la
 * couronne du maître au bout. Le tracé est doré jusqu'au palier à jouer — une
 * épreuve rejouée plus bas n'y change rien —, en pointillés au-delà. Tout se
 * place en pourcentages de sa largeur : il tient sur tous les téléphones sans
 * rien mesurer.
 */
function PanoramaDuSentier({ branche: b, sentier: s, courant }: { branche: Branche; sentier: SentierDuJoueur; courant: number | null }) {
  const n = ouvertsDansLaBranche(b, { [b.key]: s.paliers })
  const valides = Math.min(s.paliers, PALIERS_DU_SENTIER)
  const jusqua = Math.min(s.paliers + 1, PALIER_DU_MAITRE)
  return (
    <div
      className="pano"
      role="img"
      aria-label={`${b.nom} : ${valides} palier${valides > 1 ? 's' : ''} validé${valides > 1 ? 's' : ''} sur ${PALIERS_DU_SENTIER}, ${n} avatar${n > 1 ? 's' : ''} sur 6`}
    >
      <span className="pano-trait pano-aller" />
      {jusqua > 1 && <span className="pano-trait pano-aller pano-parcouru" style={{ width: colonnes(Math.min(jusqua, 6) - 1) }} />}
      <span className={'pano-virage pano-virage-haut' + (jusqua >= 7 ? ' pano-parcouru' : '')} />
      <span className={'pano-virage pano-virage-bas' + (jusqua >= 8 ? ' pano-parcouru' : '')} />
      <span className="pano-trait pano-retour" />
      {jusqua > 8 && <span className="pano-trait pano-retour pano-parcouru" style={{ left: colonnes(14 - jusqua - 0.5), width: colonnes(jusqua - 8) }} />}
      {PALIERS.map(r => {
        const place = placeAuPanorama(r.n)
        const p = r.avatar !== null ? b.portraits[r.avatar] : null
        const vise = r.n === courant
        const etatDuPalier = vise ? 'pano-courant' : s.paliers >= r.n ? 'pano-fait' : 'pano-avenir'
        const sorte = p ? 'pano-portrait' : r.maitre ? 'pano-maitre' : 'pano-point'
        return (
          <span key={r.n} className={`pano-etape rang-${place.rang} ${sorte} ${etatDuPalier}`} style={{ '--col': place.col } as CSSProperties}>
            {p ? <Portrait cle={p.key} verrouille={s.paliers < r.n} taille={vise ? 36 : 28} /> : r.maitre && <Icon name="crown" />}
            {r.maitre ? <span className="pano-num">Maître</span> : (p || vise) && <span className="pano-num">{r.n}</span>}
          </span>
        )
      })}
    </div>
  )
}

// ── Un sentier ──────────────────────────────────────────────────────────────

/** L'onde du chemin : de gauche à droite, palier après palier, comme un sentier de montagne. */
const ONDE = [0, 0.62, 0.62, 0, -0.62, -0.62]

/** Où se pose chaque palier : sa place sur la largeur (en %) et sa hauteur depuis le départ (en px). */
function placesDuChemin(): { x: number; y: number }[] {
  const places: { x: number; y: number }[] = []
  let y = 70
  PALIERS.forEach((r, i) => {
    const avant = PALIERS[i - 1]
    if (i > 0) y += 70 + (r.avatar !== null || r.maitre ? 30 : 0) + (avant.avatar !== null ? 48 : 20)
    places.push({ x: r.maitre ? 50 : 50 + ONDE[i % ONDE.length] * 30, y })
  })
  return places
}
const PLACES = placesDuChemin()
/** Au-dessus du maître, la place de sa couronne : la page commence au sentier, pas à un vide. */
const HAUTEUR_DU_CHEMIN = PLACES[PLACES.length - 1].y + 48

/** La courbe qui relie des places, en coordonnées du dessin (y vers le bas). */
function courbe(points: { x: number; y: number }[]): string {
  return points.map((p, i) => (i === 0 ? `M ${p.x} ${p.y}` : `C ${points[i - 1].x} ${(points[i - 1].y + p.y) / 2}, ${p.x} ${(points[i - 1].y + p.y) / 2}, ${p.x} ${p.y}`)).join(' ')
}

export function SentierVu({
  sentier: s,
  etat,
  busy,
  erreur,
  onRetour,
  onJouer,
  onReprendre,
  onVies,
}: {
  sentier: SentierDuJoueur
  etat: EtatDesSentiers
  busy: boolean
  erreur: string
  onRetour: () => void
  onJouer: (palier: number) => void
  onReprendre: (e: EpreuveDeSentier) => void
  onVies: () => void
}) {
  const b = brancheDe(s.branche)!
  const [fiche, setFiche] = useState<number | null>(null)
  const courant = paliersAJouer(s)
  const n = ouvertsDansLaBranche(b, { [b.key]: s.paliers })
  const prochain = prochainDansLaBranche(b, { [b.key]: s.paliers })
  const chemin = useRef<HTMLDivElement>(null)
  const laissee = etat.epreuve?.branche === b.key ? etat.epreuve : null
  // Le palier à jouer en vue, sans animation : on arrive où l'on en est —
  // avant la première peinture. Après elle (`useEffect`), le haut du chemin,
  // « Palier de maître · Expert », paraissait puis sautait au palier 3
  // (l'experte du jeu solo, le 11 octobre 2026).
  useLayoutEffect(() => {
    const vise = chemin.current?.querySelector<HTMLElement>('.palier-courant') ?? chemin.current?.querySelector<HTMLElement>('.palier-maitre')
    vise?.scrollIntoView({ block: 'center' })
  }, [b.key])
  const points = PLACES.map(p => ({ x: p.x, y: HAUTEUR_DU_CHEMIN - p.y }))
  const iCourant = Math.min(s.paliers, PALIERS.length - 1)
  // La fiche dit le mélange que le palier tirera : réglé au QG, ou celui du code.
  const regle = fiche ? regleDuPalier(fiche, etat.melanges) : null
  const sansVie = etat.vies.jour + etat.vies.reserve === 0
  return (
    <div className="player-shell campagne sentiers sentier" style={lueur(LUEUR[b.key])}>
      <div className="sentier-tete">
        <div className="sentier-ligne">
          <Sortie vers="Les sentiers" href={ADRESSE_DES_SENTIERS} onClick={onRetour} />
          <ViesDuJour vies={etat.vies} />
        </div>
        <h1>{b.nom}</h1>
        <span className="muted small">
          {`${b.categorie} · ${n} avatar${n > 1 ? 's' : ''} sur 6 · `}
          {s.paliers >= PALIER_DU_MAITRE ? 'maître' : s.paliers >= PALIERS_DU_SENTIER ? 'sommet atteint' : `palier ${s.paliers + 1} sur ${PALIERS_DU_SENTIER}`}
        </span>
        {/* Ce que le palier à jouer ouvre ne se dit plus ici, en bulle : collée
            en haut, elle se posait sur le chemin — son tracé, la jauge et
            l'accolade passaient dessous (la remarque du propriétaire du
            5 octobre 2026). Le palier le dit lui-même, sous lui. */}
        {/* Un refus, lui, s'écrit ici, dans l'en-tête collé : sous lui, il
            restait en haut de la page pendant que le chemin montrait le
            palier, et « Jouer » semblait ne rien faire. */}
        {erreur && (
          <p className="error" role="alert">
            {erreur}
          </p>
        )}
      </div>
      {laissee && (
        <button type="button" className="btn btn-primary btn-block" onClick={() => onReprendre(laissee)}>
          {`Reprendre le palier ${laissee.palier}${laissee.justes + laissee.fausses > 0 ? ` · ${laissee.justes} sur ${laissee.justes + laissee.fausses}` : ''}`}
        </button>
      )}
      <div className="sentier-chemin" ref={chemin} style={{ height: HAUTEUR_DU_CHEMIN }}>
        <svg className="sentier-trace" viewBox={`0 0 100 ${HAUTEUR_DU_CHEMIN}`} preserveAspectRatio="none" aria-hidden="true">
          <path d={courbe(points)} className="trace-a-venir" />
          {s.paliers > 0 && <path d={courbe(points.slice(0, iCourant + 1))} className="trace-faite" />}
        </svg>
        {/* La jauge : les questions durcissent, des faciles en bas aux expertes du maître. */}
        <span
          className="sentier-jauge"
          aria-hidden="true"
          style={{ bottom: PLACES[0].y - 20, height: PLACES[12].y - PLACES[0].y + 40 }}
        />
        {(
          [
            ['Facile', 1, 'jauge-facile'],
            ['Moyen', 6, 'jauge-moyen'],
            ['Difficile', 10, 'jauge-difficile'],
            ['Expert', 12, 'jauge-expert'],
          ] as const
        ).map(([nom, i, classe]) => (
          <span key={nom} className={`sentier-jauge-nom ${classe}`} aria-hidden="true" style={{ bottom: PLACES[i].y }}>
            {nom}
          </span>
        ))}
        {/* L'accolade : du neuvième au maître, chaque sous-thème a sa question. */}
        <span className="sentier-accolade" aria-hidden="true" style={{ bottom: PLACES[8].y - 30, height: PLACES[12].y - PLACES[8].y + 60 }} />
        <span className="sentier-accolade-nom" aria-hidden="true" style={{ bottom: (PLACES[8].y + PLACES[12].y) / 2 }}>
          Toute la catégorie
        </span>
        {/* Avant, les chapitres : deux paliers, un thème (`shared/chapitres.ts`) —
            écrit entre ses deux paliers, du côté que le chemin laisse libre. */}
        {chapitresDe(b.key).map(c => {
          const [bas, haut] = [PLACES[c.paliers[0] - 1], PLACES[c.paliers[1] - 1]]
          const aGauche = (bas.x + haut.x) / 2 >= 50
          const enCours = courant !== null && courant >= c.paliers[0] && courant <= c.paliers[1]
          return (
            <span
              key={c.numero}
              className={'sentier-chapitre' + (aGauche ? ' a-gauche' : ' a-droite') + (enCours ? ' chapitre-en-cours' : s.paliers >= c.paliers[1] ? ' chapitre-fait' : '')}
              aria-hidden="true"
              style={{ bottom: (bas.y + haut.y) / 2 }}
            >
              <span>{`Chapitre ${c.numero}`}</span>
              <b>{c.nom}</b>
            </span>
          )
        })}
        <span className="sentier-depart" aria-hidden="true">
          Départ
        </span>
        <ol className="sentier-paliers" aria-label="Les paliers du sentier">
          {PALIERS.map((r, i) => {
            const { x, y } = PLACES[i]
            const fait = s.paliers >= r.n
            const vise = courant === r.n
            const etoiles = s.etoiles[i] ?? 0
            const p = r.avatar !== null ? b.portraits[r.avatar] : null
            const taille = r.maitre ? 64 : p ? 72 : 48
            const classes = ['sentier-palier', fait ? 'palier-fait' : vise ? 'palier-courant' : 'palier-avenir', p ? 'palier-portrait' : '', r.n === PALIERS_DU_SENTIER ? 'palier-sommet' : '', r.maitre ? 'palier-maitre' : '']
            const chapitre = chapitreDuPalier(b.key, r.n)
            const libelle =
              (r.maitre ? 'Palier de maître, seize expertes' : `Palier ${r.n}`) +
              (chapitre ? `, ${chapitre.nom}` : '') +
              (p ? `, ouvre ${nomDansLaPhrase(p.nom)}` : '') +
              (fait ? `, validé${etoiles > 0 ? `, ${etoiles} étoile${etoiles > 1 ? 's' : ''}` : ''}` : vise ? ', à jouer' : '')
            return (
              <li key={r.n} style={{ left: `${x}%`, bottom: y }}>
                <button type="button" className={classes.filter(Boolean).join(' ')} style={{ width: taille, height: taille }} aria-label={libelle} onClick={() => setFiche(r.n)}>
                  {r.maitre ? <Icon name="crown" /> : p ? <Portrait cle={p.key} verrouille={!fait} taille={taille - 12} /> : fait ? <Icon name="check" /> : <span>{r.n}</span>}
                </button>
                {p || r.maitre ? (
                  <span className={'sentier-nom' + (vise ? ' sentier-nom-vise' : '') + (r.maitre ? ' sentier-nom-maitre' : '')} aria-hidden="true" style={{ top: taille / 2 + 4 }}>
                    <b>{r.maitre ? 'Palier de maître' : p!.nom}</b>
                    {fait && etoiles > 0 ? <Etoiles n={etoiles} /> : <span>{r.maitre ? '16 expertes · un titre' : vise ? `palier ${r.n} · à jouer` : r.n === PALIERS_DU_SENTIER ? 'le sommet' : `palier ${r.n}`}</span>}
                  </span>
                ) : vise ? (
                  <span className="sentier-nom sentier-nom-vise" aria-hidden="true" style={{ top: taille / 2 + 4 }}>
                    <b>{`Palier ${r.n}`}</b>
                    <span>{prochain ? `puis ${nomDansLaPhrase(prochain.portrait.nom)} au palier ${prochain.portrait.palier}` : 'puis le sommet'}</span>
                  </span>
                ) : (
                  fait &&
                  etoiles > 0 && (
                    <span className="sentier-nom" aria-hidden="true" style={{ top: taille / 2 + 2 }}>
                      <Etoiles n={etoiles} />
                    </span>
                  )
                )}
                {vise && (
                  <span className={'sentier-jouer' + (x > 50 ? ' a-gauche' : '')} aria-hidden="true" style={{ [x > 50 ? 'right' : 'left']: taille / 2 + 10 }}>
                    {/* Laissée d'un « ← Partir », son épreuve l'attend : la pastille le dit. */}
                    {laissee?.palier === r.n ? 'Reprendre' : 'Jouer'}
                  </span>
                )}
              </li>
            )
          })}
        </ol>
      </div>
      {regle && fiche !== null && (
        <Feuille titre={regle.maitre ? 'Le palier de maître' : `Palier ${regle.n} sur ${PALIERS_DU_SENTIER}`} onFermer={() => setFiche(null)}>
          <FicheDuPalier
            regle={regle}
            branche={b}
            sentier={s}
            chance={saChance(etat, b.key, regle.n)}
            maitres={etat.sentiers.filter(x => x.paliers >= PALIER_DU_MAITRE).length}
            epreuve={etat.epreuve}
            sansVie={sansVie}
            busy={busy}
            onJouer={() => {
              setFiche(null)
              onJouer(regle.n)
            }}
            onVies={() => {
              setFiche(null)
              onVies()
            }}
            onReprendre={e => {
              setFiche(null)
              onReprendre(e)
            }}
          />
        </Feuille>
      )}
    </div>
  )
}

/**
 * L'épreuve laissée en jeu qui en bloque une autre — rejeu compris : le
 * serveur n'en tient qu'une à la fois. Un rejeu laissé, ou une épreuve déjà
 * validée qui continuait pour ses étoiles, ne bloque rien : il les referme
 * de lui-même. Null quand rien n'attend, ou que c'est ce palier-là.
 */
function epreuveQuiBloque(epreuve: EpreuveDeSentier | null, branche: CleDeBranche, palier: number | null): EpreuveDeSentier | null {
  if (!epreuve || epreuve.rejeu || epreuve.issue === 'validee') return null
  return epreuve.branche === branche && epreuve.palier === palier ? null : epreuve
}

/**
 * Jouer un palier quand une autre épreuve est ouverte : ce qu'il faut
 * demander avant de la quitter pour lui (« Sentier : […] ne pas switch et
 * demander si on veut abandonner le palier en cours », le propriétaire, le
 * 4 novembre 2026). Un palier en jeu laissé compte raté — une vie ; un rejeu
 * ne coûte rien mais perd ses étoiles en route ; une épreuve validée le
 * reste. Null quand rien n'est ouvert, ou que c'est ce palier-là, que le
 * serveur reprend tel quel.
 */
export function quitterPourCePalier(
  epreuve: EpreuveDeSentier | null,
  branche: CleDeBranche,
  palier: number,
  vies: VieDesSentiers,
): { epreuve: EpreuveDeSentier; dialogue: DialogOptions } | null {
  if (!epreuve || epreuve.finie || (epreuve.branche === branche && epreuve.palier === palier)) return null
  const autre = epreuve.branche === branche ? null : brancheDe(epreuve.branche)
  const nom = (n: number) => (n === PALIER_DU_MAITRE ? 'le palier de maître' : `le palier ${n}`)
  const laissee = `${nom(epreuve.palier)}${autre ? ` ${deLaBranche(autre)}` : ''}`
  const vise = nom(palier)
  const enJeu = !epreuve.rejeu && epreuve.issue !== 'validee'
  const reponses = epreuve.justes + epreuve.fausses
  const ouEnEst = reponses > 0 ? ` (${epreuve.justes} bonne${epreuve.justes > 1 ? 's' : ''} sur ${reponses})` : ''
  const message = enJeu
    ? `Ton épreuve ${laissee}${ouEnEst} t’attend. L’abandonner compte comme raté : une vie de moins.${vies.jour + vies.reserve <= 1 ? ' C’était ta dernière vie du jour.' : ''}`
    : epreuve.issue === 'validee'
      ? `Ton épreuve ${laissee} est validée : elle le reste, avec les étoiles de ses ${epreuve.justes} bonnes réponses.`
      : `Ton rejeu ${laissee}${ouEnEst} s’arrête là : il ne coûte aucune vie, mais ses étoiles en route sont perdues.`
  return {
    epreuve,
    dialogue: {
      title: `Laisser ${laissee} pour ${vise} ?`,
      message,
      confirmLabel: enJeu ? 'Abandonner et jouer' : 'Laisser et jouer',
      cancelLabel: 'Garder mon épreuve',
      danger: enJeu,
    },
  }
}

/** « Ton épreuve du palier 10 de la forêt t'attend » — sans le sentier quand on y est. */
function phraseDeLEpreuveQuiAttend(e: EpreuveDeSentier, ici: CleDeBranche): string {
  const autre = e.branche === ici ? null : brancheDe(e.branche)
  return `Ton épreuve ${e.palier === PALIER_DU_MAITRE ? 'du palier de maître' : `du palier ${e.palier}`}${autre ? ` ${deLaBranche(autre)}` : ''} t’attend`
}

/** La fiche d'un palier, qu'on ouvre en le touchant : ses questions, sa règle, ce qu'il ouvre, et le geste. */
export function FicheDuPalier({
  regle: r,
  branche: b,
  sentier: s,
  chance,
  maitres,
  epreuve,
  sansVie,
  busy,
  onJouer,
  onVies,
  onReprendre,
}: {
  regle: RegleDuPalier
  branche: Branche
  sentier: SentierDuJoueur
  /** Sa chance de le valider du premier coup, quand c'est le palier qui l'attend. */
  chance?: ChanceDuSentier
  /** Les sentiers dont il est déjà maître. */
  maitres: number
  /** L'épreuve qu'il a laissée en cours, où qu'elle soit. */
  epreuve: EpreuveDeSentier | null
  sansVie: boolean
  busy: boolean
  onJouer: () => void
  onVies: () => void
  onReprendre: (e: EpreuveDeSentier) => void
}) {
  const fait = s.paliers >= r.n
  const vise = paliersAJouer(s) === r.n
  // Une autre épreuve laissée en jeu : le serveur refuserait celle-ci — la
  // fiche offrait « Jouer » quand même, et rien ne semblait se passer.
  const bloquante = fait || vise ? epreuveQuiBloque(epreuve, b.key, r.n) : null
  // Celle de ce palier, laissée en route : « Jouer le palier » faisait craindre de tout recommencer —
  // et de perdre ses bonnes réponses —, quand le serveur la reprend telle quelle (l'experte du jeu solo, le 11 octobre 2026).
  const laissee = epreuve && !epreuve.finie && epreuve.branche === b.key && epreuve.palier === r.n ? epreuve : null
  const etoiles = s.etoiles[r.n - 1] ?? 0
  const p = r.avatar !== null ? b.portraits[r.avatar] : null
  const sousThemes = SOUS_THEMES[b.categorie as keyof typeof SOUS_THEMES]?.length ?? 0
  const regles = [r.touteLaCategorie ? 'chaque sous-thème a sa question' : null, r.sansVraiFaux ? 'pas de vrai ou faux' : null].filter(Boolean)
  const chapitre = chapitreDuPalier(b.key, r.n)
  return (
    <div className="sentier-fiche">
      {r.maitre && <p className="muted small">{`Après le sommet, facultatif : des questions que moins d’un joueur sur cinq trouve. En réussir plus de la moitié fait de toi le maître ${deLaBranche(b)}.`}</p>}
      <dl className="sentier-regle">
        {/* Les huit premiers paliers ont leur thème (`shared/chapitres.ts`) : on sait ce qui attend. */}
        {chapitre && (
          <>
            <dt>Thème</dt>
            <dd>{`${chapitre.nom} · chapitre ${chapitre.numero} sur ${chapitresDe(b.key).length}`}</dd>
          </>
        )}
        <dt>Difficulté</dt>
        <dd>{difficulteDuMelange(r.melange)}</dd>
        {/* Ce que ce mélange est pour lui ; pas sur une épreuve déjà entamée, qui a ses bonnes réponses. */}
        {chance && !laissee && (
          <>
            <dt>Pour toi</dt>
            <dd className="sentier-pour-toi">
              <Balise couleur={couleurDePiste(chance.chance)} />
              {espacesFines(`piste ${couleurDePiste(chance.chance)} : ${pourcents(chance.chance)} de chances de le valider du premier coup${saChanceAvant(chance) ? `, ${saChanceAvant(chance)}` : ''}`)}
            </dd>
          </>
        )}
        <dt>Questions</dt>
        <dd>{`${texteDuMelange(r.melange)}${r.touteLaCategorie && sousThemes > 0 ? ', de toute la catégorie' : ''}`}</dd>
        <dt>Pour valider</dt>
        <dd>{`${r.seuil} bonnes réponses sur ${QUESTIONS_PAR_EPREUVE}`}</dd>
        <dt>Étoiles</dt>
        <dd>{`★★ à ${r.seuil + Math.ceil((QUESTIONS_PAR_EPREUVE - r.seuil) / 2)} : ${CONFETTIS_DES_ETOILES[2]} confettis · ★★★ sans faute : ${CONFETTIS_DES_ETOILES[3]}`}</dd>
        {regles.length > 0 && (
          <>
            <dt>Règles</dt>
            <dd>{regles.join(' · ')}</dd>
          </>
        )}
        {r.maitre && (
          <>
            <dt>Récompense</dt>
            <dd>{`le titre « ${titreDeMaitre(b)} »`}</dd>
          </>
        )}
      </dl>
      {r.maitre && <CeQueRapportentLesMaitres maitres={maitres} />}
      {p && (
        <div className="sentier-fiche-avatar">
          <Portrait cle={p.key} verrouille={!fait} taille={56} />
          <p>{fait ? <>Tu as gagné <b>{nomDansLaPhrase(p.nom)}</b>.</> : <>Ce palier ouvre <b>{nomDansLaPhrase(p.nom)}</b>.</>}</p>
        </div>
      )}
      {laissee ? (
        <>
          <button type="button" className="btn btn-primary btn-big btn-block" aria-disabled={busy || undefined} onClick={() => onReprendre(laissee)}>
            <Icon name="play" />
            {r.maitre ? 'Reprendre le maître' : `Reprendre le palier ${r.n}`}
          </button>
          <p className="muted small centre">
            {espacesFines(
              `${laissee.justes} bonne${laissee.justes > 1 ? 's' : ''} · ${laissee.fausses} faute${laissee.fausses > 1 ? 's' : ''} : rien n’est perdu, tu reprends où tu en étais.`,
            )}
          </p>
        </>
      ) : bloquante ? (
        <div className="sentier-fiche-attente">
          <b>{phraseDeLEpreuveQuiAttend(bloquante, b.key)}</b>
          <p className="muted small">Une seule épreuve à la fois : reprends-la, ou laisse-la pour celui-ci — un palier quitté compte comme raté.</p>
          <button type="button" className="btn btn-primary btn-block" onClick={() => onReprendre(bloquante)}>
            Reprendre l’épreuve
          </button>
          {/* Laisser l'autre pour celui-ci : `jouer` demande d'abord, et dit ce qu'il en coûte. Sans vie, un palier neuf ne se jouerait pas. */}
          {(fait || !sansVie) && (
            <button type="button" className="btn btn-block" aria-disabled={busy || undefined} onClick={onJouer}>
              {r.maitre ? 'La laisser pour le maître' : `La laisser pour ce palier`}
            </button>
          )}
        </div>
      ) : fait ? (
        <>
          <p className="muted small">
            {etoiles > 0 ? (
              <>
                Validé · <Etoiles n={etoiles} />
              </>
            ) : (
              'Validé avec tes portraits d’avant les sentiers : rejoue-le pour ses étoiles.'
            )}
          </p>
          <button type="button" className="btn btn-block" aria-disabled={busy || undefined} onClick={onJouer}>
            <Icon name="rotate" />
            Rejouer · sans risquer de vie
          </button>
        </>
      ) : vise ? (
        sansVie ? (
          <button type="button" className="btn btn-primary btn-block" onClick={onVies}>
            Plus de vies : racheter
          </button>
        ) : (
          <>
            <button type="button" className="btn btn-primary btn-big btn-block" aria-disabled={busy || undefined} onClick={onJouer}>
              <Icon name="play" />
              {r.maitre ? 'Tenter le maître' : `Jouer le palier ${r.n}`}
            </button>
            <p className="muted small centre">Une vie en jeu : un palier raté en coûte une.</p>
          </>
        )
      ) : (
        <p className="muted">{`Valide d’abord le palier ${(paliersAJouer(s) ?? r.n)}.`}</p>
      )}
    </div>
  )
}

/** Le thème que les maîtres gagnent, et combien il en faut (`shared/themes.ts`, `gagne`). */
const THEME_DES_MAITRES = THEMES.find(t => t.gagne && 'maitres' in t.gagne.par)
const MAITRES_DU_THEME = THEME_DES_MAITRES?.gagne && 'maitres' in THEME_DES_MAITRES.gagne.par ? THEME_DES_MAITRES.gagne.par.maitres : null

/**
 * Ce que rapportent les maîtres : chacun son titre, le Cabinet de curiosités
 * au troisième, et le thème qu'aucune boutique ne vend au douzième — ce
 * qu'on a déjà en clair, ce qui vient en pointillé.
 */
function CeQueRapportentLesMaitres({ maitres }: { maitres: number }) {
  const lignes: { n: number; titre: string; detail: string }[] = [
    { n: 1, titre: 'Un titre', detail: 'Le nom de son sentier, sous ton prénom : « Maître de la forêt ».' },
    { n: MAITRES_DU_CABINET, titre: 'Le Cabinet de curiosités', detail: 'Un fond pour ta carte de joueur.' },
    ...(THEME_DES_MAITRES && MAITRES_DU_THEME ? [{ n: MAITRES_DU_THEME, titre: `Le thème ${THEME_DES_MAITRES.nom}`, detail: 'Aucune boutique ne le vend.' }] : []),
  ]
  return (
    <section className="maitres-recompenses" aria-labelledby="maitres-titre">
      <span className="label" id="maitres-titre">{`Ce que rapportent les maîtres · ${maitres} sur ${BRANCHES.length}`}</span>
      <ol>
        {lignes.map(l => (
          <li key={l.n} className={maitres >= l.n ? 'maitres-acquis' : undefined}>
            <span className="maitres-pastille" aria-hidden="true">
              {l.n}
            </span>
            <span>
              <b>{l.titre}</b>
              <span className="muted small">{maitres >= l.n ? 'À toi.' : l.detail}</span>
            </span>
          </li>
        ))}
      </ol>
    </section>
  )
}

// ── L'épreuve ───────────────────────────────────────────────────────────────

function EcranDEpreuve({
  ecran,
  vies,
  busy,
  erreur,
  onRepondre,
  onSuivante,
  onPartir,
  onQuitter,
  onSignaler,
}: {
  ecran: Extract<Ecran, { e: 'epreuve' }>
  vies: VieDesSentiers
  busy: boolean
  erreur: string
  onRepondre: (i: number) => void
  onSuivante: () => void
  /** Partir sans rien perdre : l'épreuve attend sur son sentier. */
  onPartir: () => void
  /** L'abandonner : un palier quitté en jeu compte comme raté. */
  onQuitter: () => void
  onSignaler: () => void
}) {
  const { epreuve: e, question: q, reponse: r } = ecran
  const b = brancheDe(e.branche)!
  const regle = regleDuPalier(e.palier)!
  const p = regle.avatar !== null ? b.portraits[regle.avatar] : null
  const valide = e.issue === 'validee'
  const reste = Math.max(0, e.seuil - e.justes)
  const permises = QUESTIONS_PAR_EPREUVE - e.seuil - e.fausses
  const sousTheme = q.sousTheme ? SOUS_THEMES[b.categorie as keyof typeof SOUS_THEMES]?.find(x => x.cle === q.sousTheme)?.nom : null
  const pourQuoi = regle.maitre ? `le titre « ${titreDeMaitre(b)} »` : p ? nomDansLaPhrase(p.nom) : `valider le palier ${e.palier}`
  return (
    <div className="player-shell campagne sentiers" style={lueur(LUEUR[b.key])}>
      <div className="quiz-player epreuve">
        {/* Partir ne coûte rien : l'épreuve reste en jeu, son palier la reprend. Abandonner, en bas, si. */}
        {!r?.epreuve.finie && <Sortie vers="Partir" href={`/campagne${PREFIXE}${b.key}`} onClick={onPartir} />}
        <div className="quiz-topbar">
          <span className="label">{`${regle.maitre ? 'Maître' : `Palier ${e.palier}`} · question ${q.index + 1}/${e.total}`}</span>
          {e.rejeu ? <span className="label epreuve-rejeu">Rejeu</span> : <ViesDuJour vies={vies} />}
        </div>
        <div className="epreuve-enjeu">
          {p ? <Portrait cle={p.key} verrouille={!e.rejeu} taille={42} /> : regle.maitre ? <span className="sentiers-couronne petite"><Icon name="crown" /></span> : null}
          <p>
            {e.rejeu ? (
              <>Rejeu : aucune vie en jeu, pour les étoiles et les confettis.</>
            ) : valide ? (
              // Validée, plus rien ne se perd : « Une vie en jeu » restait au-dessus de « Validé ! ».
              <>
                <b>Palier validé.</b>
                {' Plus rien en jeu : les questions qui restent comptent pour les étoiles.'}
              </>
            ) : (
              <>
                <b>{`${e.seuil} bonnes réponses sur ${QUESTIONS_PAR_EPREUVE}`}</b>
                {` pour ${pourQuoi}. Une vie en jeu.`}
              </>
            )}
          </p>
        </div>
        <div className="epreuve-barre">
          <BarreDEpreuve justes={e.justes} fausses={e.fausses} seuil={e.seuil} neuve={r ? (r.juste ? 'ok' : 'ko') : null} />
          <div className="epreuve-legende">
            {valide ? (
              <span>
                <b>Validé !</b>
                {` Encore ${QUESTIONS_PAR_EPREUVE - e.justes - e.fausses} question${QUESTIONS_PAR_EPREUVE - e.justes - e.fausses > 1 ? 's' : ''} pour les étoiles`}
              </span>
            ) : (
              <>
                <span>
                  <b>{e.justes}</b>
                  {` bonne${e.justes > 1 ? 's' : ''} · encore `}
                  <b>{reste}</b>
                  {' pour valider'}
                </span>
                <span>
                  <b>{e.fausses}</b>
                  {` faute${e.fausses > 1 ? 's' : ''} · `}
                  {permises > 1 ? `${permises} permises` : permises === 1 ? 'plus qu’une permise' : 'plus aucune permise'}
                </span>
              </>
            )}
          </div>
        </div>
        <span className="label quiz-categorie">{[NOM_NIVEAU[q.niveau], b.categorie, sousTheme].filter(Boolean).join(' · ')}</span>
        <h2 className={'quiz-question' + questionSizeClass(q.texte)}>{espacesFines(q.texte)}</h2>
        {!r ? (
          <div className={'ans-grid' + answersSizeClass(q.reponses)}>
            {q.reponses.map((a, i) => (
              <button key={i} className="ans-btn" aria-disabled={busy || undefined} {...toucher(() => onRepondre(i))}>
                <Shape index={i} />
                <span className="ans-text">{espacesFines(a)}</span>
              </button>
            ))}
          </div>
        ) : (
          <>
            <div className={'card result-banner ' + (r.juste ? 'result-ok' : 'result-ko')} role="status">
              <NicheALaRevelation cle={`sentier:${e.id}:${q.index}`} reaction={reactionDuSolo(r.juste, rareEnCampagne(q.niveau))} />
              {r.juste ? (
                <>
                  <span className="big">🎊 +1</span>
                  <p>
                    Bien joué !{r.xp > 0 ? ` +${r.xp} XP` : ''}
                    {/* Le palier vient d'être validé pour la première fois : il paie, tout de suite. */}
                    {!!r.xpPalier && <b>{` · palier validé, +${r.xpPalier} XP`}</b>}
                  </p>
                  <GerbeDeJuste />
                </>
              ) : (
                <>
                  <span className="result-icon">
                    <Icon name="x-circle" />
                  </span>
                  <p>{r.epreuve.issue === 'ratee' && !valide ? 'Raté… la ligne d’or est franchie' : 'Raté…'}</p>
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
            {/* Sous le pouce : la question, le verdict et l'anecdote le poussaient sous le pli d'un petit téléphone (139 px de
                page en trop en 360 × 640). */}
            <SousLePouce>
              <button type="button" className="btn btn-primary btn-big btn-block" onClick={onSuivante}>
                {r.epreuve.finie ? 'Voir le résultat' : 'Question suivante'}
              </button>
            </SousLePouce>
            {!r.epreuve.finie && !valide && reste > 0 && reste <= 2 && (
              <p className="epreuve-encore">{`Plus qu’${reste === 1 ? 'une bonne réponse' : 'deux bonnes réponses'} pour ${pourQuoi}`}</p>
            )}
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
        {/* Validée, on s'arrête là quand on veut : sa fin, et ce qu'elle ouvre. */}
        {!r?.epreuve.finie && (
          <GesteDuBas icone={valide ? 'check' : 'flag'} busy={busy} danger={!e.rejeu && !valide} onClick={onQuitter}>
            {valide ? 'Arrêter là · voir mon palier' : 'Abandonner l’épreuve'}
          </GesteDuBas>
        )}
      </div>
    </div>
  )
}

// ── La fin d'une épreuve ────────────────────────────────────────────────────

/** Le rang d'un portrait, en toutes lettres : « Quatrième avatar de la forêt ». */
const RANGS = ['Premier', 'Deuxième', 'Troisième', 'Quatrième', 'Cinquième', 'Sixième']

function FinDEpreuve({
  fin,
  etat,
  busy,
  erreur,
  onCorrection,
  onPorte,
  onRejouer,
  onSuivant,
  onSentier,
  onVies,
}: {
  fin: Extract<Ecran, { e: 'fin' }>
  etat: EtatDesSentiers
  busy: boolean
  erreur: string
  onCorrection: () => void
  onPorte: () => void
  onRejouer: () => void
  onSuivant: () => void
  onSentier: () => void
  onVies: () => void
}) {
  const r = fin.reponse
  const e = r.epreuve
  const b = brancheDe(e.branche)!
  const regle = regleDuPalier(e.palier)!
  const validee = e.issue === 'validee'
  const etoiles = r.etoiles ?? etoilesDe(e.justes, e.seuil)
  const vies = r.vies ?? etat.vies
  const sansVie = vies.jour + vies.reserve === 0
  // Ses maîtres, celui-ci compris : l'état relu après l'épreuve peut ne pas l'avoir encore.
  const maitres = etat.sentiers.filter(s => s.paliers >= PALIER_DU_MAITRE || (r.maitre && s.branche === e.branche)).length
  // Une meilleure note qui paie : ses étoiles s'ajoutent aux bonnes réponses (`CONFETTIS_DES_ETOILES`).
  const pourLesEtoiles = r.confettisDesEtoiles ?? 0
  const confettis = fin.justesIci + pourLesEtoiles
  // Les paliers de la campagne qu'elle a fait tomber — Le Marathonien,
  // L'Érudit —, validée ou non : ils comptent toutes les bonnes réponses.
  const recompenses = r.recompenses ?? []
  const cles = recompenses.map(x => x.key)
  // Où il en est : le niveau, relu après l'épreuve, et la montée qu'elle a faite.
  const niveau = useNiveauRelu(fin.xp > 0 || cles.length > 0)
  // Ce que ses maîtres ouvrent à porter — le Cabinet au troisième, Babel au douzième —, à la fin de celui qui les y fait arriver.
  const desMaitres = r.maitre ? (etapesDeLaPiste('maitres').find(x => x.seuil === maitres)?.recompenses ?? []).map(recompense => ({ recompense, par: `${maitres} maîtres des sentiers` })) : []
  // L'écran de gains de tous les modes (l'écran A) : l'expérience en un total, ce qui la fait, les confettis, le niveau.
  const gains = (
    <CeQueTuGagnes
      parts={partsDeLXp([
        { nom: 'tes bonnes réponses', xp: fin.xp - fin.xpPalier },
        { nom: 'le palier', xp: fin.xpPalier },
        { nom: 'tes trophées', xp: xpDesTrophees(cles) },
      ])}
      confettis={confettis}
      niveau={niveau}
    >
      {pourLesEtoiles > 0 && <p className="muted small">{`Dont ${pourLesEtoiles} confettis pour tes étoiles.`}</p>}
    </CeQueTuGagnes>
  )
  // Puis les légendaires, en grand ; les trophées, les plus rares d'abord ; ce qu'ils ouvrent à porter.
  const tombees = (
    <>
      {/* Un Divin descendu sur son épreuve : avant tout le reste, comme au quiz du jour. */}
      {(r.divins ?? []).map(d => (
        <DivinDescendu key={d.key} cle={d.key} legende={d.legende} ton={d.ton} dejaPorte={false} />
      ))}
      {(r.legendaires ?? []).map(cle => (
        <LegendaireOuvert key={cle} cle={cle} dejaPorte={false} />
      ))}
      <NouveauxTrophees trophees={tropheesTombes(recompenses)} lien />
      <APorter objets={[...aPorterDesTrophees(cles), ...objetsAPorter(desMaitres), ...emojisAPorter(niveau)]} />
      {/* Ses missions du jour, si l'épreuve en a fait — relues à chaque épreuve finie. */}
      <MissionsAccomplies key={e.id} profil />
    </>
  )
  const correction = fin.correction ? (
    <SerieCorrigee correction={fin.correction} />
  ) : (
    <button type="button" className="btn btn-ghost btn-block" onClick={onCorrection}>
      Mes réponses
    </button>
  )

  const porter = async (patch: { legendaire: string } | { titre: string }, dit: string) => {
    try {
      await api.joueur.enregistrer(patch)
      onPorte()
      showToast({ kind: 'info', message: dit })
    } catch (err) {
      showToast({ kind: 'error', message: motifDe(err) })
    }
  }

  if (!validee) {
    const deux = e.justes >= e.seuil - 2
    return (
      <div className="player-shell campagne sentiers" style={lueur(LUEUR[b.key])}>
        <header className="fin-tete epreuve-fin-tete">
          <span className="label">{`${b.nom} · ${regle.maitre ? 'palier de maître' : `palier ${e.palier}`}`}</span>
          <h1>{deux ? 'Raté de peu' : 'Pas cette fois'}</h1>
          <p className="muted small">{`${e.justes} bonne${e.justes > 1 ? 's' : ''} réponse${e.justes > 1 ? 's' : ''} : il en fallait ${e.seuil}.${e.fausses > QUESTIONS_PAR_EPREUVE - e.seuil ? ` La ${ordinal(e.fausses)} faute a franchi la ligne.` : ''}`}</p>
        </header>
        <BarreDEpreuve justes={e.justes} fausses={e.fausses} seuil={e.seuil} />
        {!e.rejeu ? (
          <div className="epreuve-perte">
            <span className="epreuve-moins">
              −1 <Coeur />
            </span>
            <p>{`Il te reste ${libelleVies(vies)} aujourd’hui.`}</p>
          </div>
        ) : (
          <p className="muted small">Un rejeu ne coûte rien : le palier reste validé.</p>
        )}
        {gains}
        {tombees}
        {erreur && <p className="error">{erreur}</p>}
        {sansVie && !e.rejeu ? (
          <button type="button" className="btn btn-primary btn-big btn-block" onClick={onVies}>
            Racheter des vies
          </button>
        ) : (
          <>
            <button type="button" className="btn btn-primary btn-big btn-block" aria-disabled={busy || undefined} onClick={onRejouer}>
              <Icon name="rotate" />
              Réessayer
            </button>
            <p className="muted small centre">{e.rejeu ? 'D’autres questions, sans rien risquer.' : 'D’autres questions, et une vie en jeu.'}</p>
          </>
        )}
        {correction}
        <button type="button" className="btn btn-block" onClick={onSentier}>
          Retour au sentier
        </button>
      </div>
    )
  }

  // Validée : un portrait, un titre de maître, ou le palier d'avant le suivant.
  const portrait = r.avatar ? b.portraits.find(p => p.key === r.avatar) : undefined
  const suivant = e.palier < PALIER_DU_MAITRE ? e.palier + 1 : null
  const prochain = prochainDansLaBranche(b, { [b.key]: e.palier })
  const tete = (
    <>
      <span className="label epreuve-validee">{`${regle.maitre ? 'Palier de maître' : `Palier ${e.palier}`} validé · ${e.justes} sur ${QUESTIONS_PAR_EPREUVE}`}</span>
      <Etoiles n={etoiles} grandes />
      {r.record && <p className="campagne-record-battu">Ta meilleure note sur ce palier</p>}
    </>
  )
  if (portrait) {
    const rang = b.portraits.indexOf(portrait)
    // Un portrait clôt son chapitre : ce qui vient ensuite, un autre thème ou toute la catégorie.
    const chapitreSuivant = chapitreDuPalier(b.key, e.palier + 1)
    const suite = chapitreSuivant
      ? `Place au chapitre ${chapitreSuivant.numero} : ${chapitreSuivant.nom}.`
      : chapitreDuPalier(b.key, e.palier)
        ? `Du palier ${e.palier + 1} au maître : toute la catégorie.`
        : null
    return (
      <div className="player-shell campagne sentiers" style={lueur(LUEUR[b.key])}>
        <section className="epreuve-revelation">
          {tete}
          <div className="epreuve-medaillon">
            <span className="epreuve-eclats" aria-hidden="true">
              {[0, 1, 2, 3, 4, 5, 6].map(i => (
                <i key={i} />
              ))}
            </span>
            <Portrait cle={portrait.key} taille={188} grand />
          </div>
          <h1>{`${portrait.nom} est à toi`}</h1>
          <p className="muted">{`${RANGS[rang]} avatar ${deLaBranche(b)}.`}</p>
          {suite && <p className="muted small">{suite}</p>}
        </section>
        {gains}
        {tombees}
        {fin.porte ? (
          <p className="muted small centre">C’est lui que la salle verra.</p>
        ) : (
          // Sous le pouce : son portrait gagné, ce qu'il rapporte et ce qu'il ouvre le poussaient à 527 px sous l'écran.
          <SousLePouce>
            <button type="button" className="btn btn-primary btn-big btn-block" onClick={() => void porter({ legendaire: portrait.key }, `Tu portes ${nomDansLaPhrase(portrait.nom)}`)}>
              Le porter
            </button>
          </SousLePouce>
        )}
        <button type="button" className="btn btn-block" onClick={onSentier}>
          Continuer le sentier
        </button>
        {prochain && (
          <p className="sentier-prochain">
            <Portrait cle={prochain.portrait.key} verrouille taille={36} />
            <span>
              <span className="label">Prochain</span>
              <br />
              {`${prochain.portrait.nom}, au palier ${prochain.portrait.palier} · encore ${prochain.encore} palier${prochain.encore > 1 ? 's' : ''}`}
            </span>
          </p>
        )}
        {correction}
      </div>
    )
  }

  if (r.maitre) {
    return (
      <div className="player-shell campagne sentiers" style={lueur(LUEUR[b.key])}>
        <section className="epreuve-revelation epreuve-maitre">
          {tete}
          <span className="sentiers-couronne grande">
            <Icon name="crown" />
          </span>
          <h1>{r.maitre}</h1>
          <p className="muted">Le titre se porte sous ton prénom : la salle le lit en touchant ton nom.</p>
          {maitres === MAITRES_DU_CABINET && <p className="campagne-record-battu">Et le Cabinet de curiosités, pour ta carte : il est à toi.</p>}
          {THEME_DES_MAITRES && maitres === MAITRES_DU_THEME && (
            <p className="campagne-record-battu">{`Et le thème ${THEME_DES_MAITRES.nom}, qu’aucune boutique ne vend : il est à toi.`}</p>
          )}
        </section>
        <CeQueRapportentLesMaitres maitres={maitres} />
        {gains}
        {tombees}
        {fin.porte ? (
          <p className="muted small centre">Il est sous ton prénom.</p>
        ) : (
          <button type="button" className="btn btn-primary btn-big btn-block" onClick={() => void porter({ titre: cleDeMaitre(b.key) }, `Tu portes le titre « ${r.maitre} »`)}>
            Le porter
          </button>
        )}
        <button type="button" className="btn btn-block" onClick={onSentier}>
          Retour au sentier
        </button>
        {correction}
      </div>
    )
  }

  return (
    <div className="player-shell campagne sentiers" style={lueur(LUEUR[b.key])}>
      <header className="fin-tete epreuve-fin-tete">
        {tete}
        <h1>{e.rejeu ? 'Rejoué' : 'Palier validé'}</h1>
        {prochain && <p className="muted small">{`${prochain.portrait.nom} t’attend au palier ${prochain.portrait.palier}.`}</p>}
      </header>
      <BarreDEpreuve justes={e.justes} fausses={e.fausses} seuil={e.seuil} />
      {gains}
      {tombees}
      {erreur && <p className="error">{erreur}</p>}
      {suivant && !e.rejeu && suivant <= PALIER_DU_MAITRE && (
        sansVie ? (
          <button type="button" className="btn btn-primary btn-big btn-block" onClick={onVies}>
            Racheter des vies
          </button>
        ) : (
          // Sous le pouce : un niveau gagné, un avatar à essayer, et il passait sous l'écran (196 px de page en trop).
          <SousLePouce>
            <button type="button" className="btn btn-primary btn-big btn-block" aria-disabled={busy || undefined} onClick={onSuivant}>
              <Icon name="play" />
              {suivant === PALIER_DU_MAITRE ? 'Tenter le maître' : `Jouer le palier ${suivant}`}
            </button>
          </SousLePouce>
        )
      )}
      {/* Les étoiles qui manquent paient : le rejeu, gratuit, se propose ici. */}
      {etoiles < 3 && (
        <button type="button" className="btn btn-block" aria-disabled={busy || undefined} onClick={onRejouer}>
          <Icon name="rotate" />
          {`Rejouer pour ${'★'.repeat(etoiles + 1)} · sans risquer de vie`}
        </button>
      )}
      <button type="button" className="btn btn-block" onClick={onSentier}>
        Retour au sentier
      </button>
      {correction}
    </div>
  )
}

// ── Plus de vies ────────────────────────────────────────────────────────────

/**
 * Racheter des vies : elles vont dans la réserve, servent après celles du
 * jour et ne périment pas. Le prix est celui du serveur (`PRIX_D_UNE_VIE`) ;
 * sans assez de confettis, la page dit combien il en manque — et ce qu'on
 * peut faire en attendant.
 */
export function PlusDeVies({
  etat,
  onAchat,
  onSentier,
  onSerie,
}: {
  etat: EtatDesSentiers
  onAchat: (lu: EtatDesSentiers) => void
  onSentier: () => void
  onSerie: () => void
}) {
  const { vies } = etat
  const [nombre, setNombre] = useState(1)
  const [busy, setBusy] = useState(false)
  const [erreur, setErreur] = useState('')
  const prix = nombre * vies.prix
  const solde = etat.confettis
  const manque = solde === undefined ? 0 : Math.max(0, prix - solde)
  const vide = vies.jour + vies.reserve === 0
  const acheter = async () => {
    if (busy || manque > 0) return
    setBusy(true)
    setErreur('')
    try {
      onAchat(await api.campagne.sentiers.acheterVies(nombre))
      setNombre(1)
    } catch (e) {
      setErreur(motifDe(e))
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="player-shell campagne sentiers">
      <Sortie vers="Retour" href={ADRESSE_DES_SENTIERS} onClick={onSentier} />
      <header className="vies-tete">
        <span className="sentiers-gros-coeur grand">
          <Coeur plein={!vide} />
        </span>
        <h1>{vide ? 'Plus de vies pour aujourd’hui' : 'Des vies en réserve'}</h1>
        <p className="muted">
          {vide
            ? `Tes ${vies.parJour} vies reviennent à minuit, ${dansCombien(vies.renouveleesLe - Date.now())}.`
            : `Il te reste ${libelleVies(vies)}. Celles du jour reviennent à minuit ; la réserve sert après elles, et ne périme pas.`}
        </p>
      </header>
      <section className="vies-achat">
        <div className="vies-ligne">
          <b>Racheter des vies</b>
          {solde !== undefined && <span className="muted small">{`Tu as 🎊 ${solde}`}</span>}
        </div>
        <div className="vies-ligne">
          <span className="vies-pas" role="group" aria-label="Combien de vies">
            <button type="button" className="vies-pas-btn" aria-label="Une vie de moins" onClick={() => setNombre(n => Math.max(1, n - 1))}>
              −
            </button>
            <output aria-live="polite">{nombre}</output>
            <button type="button" className="vies-pas-btn" aria-label="Une vie de plus" onClick={() => setNombre(n => Math.min(VIES_PAR_ACHAT_MAX, n + 1))}>
              +
            </button>
          </span>
          <span className="muted small">{`${nombre} vie${nombre > 1 ? 's' : ''} · ${prix} confettis`}</span>
        </div>
        {erreur && (
          <p className="error" role="alert">
            {erreur}
          </p>
        )}
        <button type="button" className="btn btn-primary btn-block" aria-disabled={busy || manque > 0 || undefined} onClick={() => void acheter()}>
          {manque > 0 ? `Il te manque ${manque} confetti${manque > 1 ? 's' : ''}` : 'Acheter'}
        </button>
        <span className="muted small">Une bonne réponse vaut un confetti, partout : en soirée, au quiz du jour, dans la campagne.</span>
      </section>
      <span className="label">En attendant</span>
      <div className="vies-autres">
        <button type="button" className="choix-ligne" onClick={onSentier}>
          <span className="gros-icone">
            <Icon name="rotate" />
          </span>
          <span className="gros-texte">
            <b>Rejouer un palier validé</b>
            <span className="gros-detail">Sans risquer de vie, pour les étoiles et les confettis.</span>
          </span>
        </button>
        <button type="button" className="choix-ligne" onClick={onSerie}>
          <span className="gros-icone">
            <Icon name="list" />
          </span>
          <span className="gros-texte">
            <b>Une série</b>
            <span className="gros-detail">Trois vies à elle, un confetti par bonne réponse.</span>
          </span>
        </button>
      </div>
    </div>
  )
}
