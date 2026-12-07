import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as PointerDeReact, type ReactNode } from 'react'
import { ApiError, UnauthorizedError, api, motifDe } from '../api'
import { useALaDemande } from '../aLaDemande'
import { lesFeuillesDeLAnnee } from '../annee'
import { Icon } from '../components/Icon'
import { PieceTete, Sortie } from '../components/Pieces'
import { espacesFines } from '../format'
import type { AnneeDUnJoueur } from '../../../shared/annee'
import { MaintenanceApp } from './MaintenanceApp'
import { donneesDeLAffiche, dessinerLAffiche, enFichier, texteDeLAffiche } from './annee/affiche'
import { Calme, EcranAcolyte, EcranCalendrier, EcranCategories, EcranCollection, EcranGenie, EcranOuverture, EcranRival, EcranReflexe, EcranSoirees, EcranTotal, SonAvatar } from './annee/Ecrans'
import { EcranKaamelott } from './annee/Kaamelott'
import { EcranPersonnalite } from './annee/Personnalite'
import { EcranRecords } from './annee/Records'
import { EcranBase, EcranJumeau, EcranNiches } from './annee/Savoir'
import { NOMS_DES_ECRANS, dureeDeLEcran, ecransDe, type CleDEcran } from './annee/recit'

// « Ton année » (`/annee`) : la rétrospective d'un joueur à profil, en
// histoires plein écran au téléphone (le souhait du propriétaire du
// 7 décembre 2026, « un peu comme ce qu'on voit sur Spotify […] très visuel et
// avec pleins de métriques fun » ; la maquette validée et le plan,
// `retours/2026-12-07/retrospective/`). Le serveur rend l'année toute faite
// (`GET /api/joueur/annee`, `shared/annee.ts`) : la page ne compte rien, elle
// raconte. Aucune récompense ; rien pour un anonyme (invariant 8).
//
// Le lecteur d'histoires suit le tutoriel de l'Invasion
// (`TutorielDeLInvasion.tsx`) : le doigt qui glisse, les flèches du clavier,
// toucher à droite pour avancer et à gauche pour revenir — et ce que la
// maquette ajoutait : les barres de progression en tête, l'écran qui avance
// seul, la pause tant que le doigt appuie. Sous « moins de mouvement », rien
// n'avance seul ni ne bouge : chaque écran est d'emblée sa dernière image, et
// le doigt ou le clavier le tournent.
//
// L'annonce de l'accueil s'éteint quand le serveur apprend qu'il l'a vue
// (`POST /api/joueur/annee/vue`), dès que le premier écran s'est montré —
// jamais sur ce téléphone seul : elle revient sur ses autres appareils tant
// qu'il ne l'a pas ouverte (`AnnoncesDeLAdministrateur`).

type Etat =
  | { e: 'chargement' }
  | { e: 'anonyme' | 'erreur'; motif: string }
  | { e: 'fermee'; pourquoi: 'bientot' | 'maintenance' }
  | { e: 'pret'; annee: AnneeDUnJoueur }

const estFermee = (lu: AnneeDUnJoueur | { fermee: 'bientot' | 'maintenance' }): lu is { fermee: 'bientot' | 'maintenance' } => 'fermee' in lu

/** Ce qui se lit sans année : sans profil, une panne — la phrase, et comment entrer ou réessayer. */
function SansAnnee({ sorte, motif }: { sorte: 'anonyme' | 'erreur'; motif: string }) {
  const retour = encodeURIComponent('/annee')
  return (
    <div className="player-shell">
      <Sortie />
      <PieceTete piece="Profil" titre="Ton année" />
      <p className={sorte === 'erreur' ? 'error' : 'muted'}>{espacesFines(motif)}</p>
      {/* Le chemin anonyme reste la valeur de l'application : se connecter ouvre son année, sans rien fermer ailleurs. */}
      {sorte === 'anonyme' && (
        <>
          <p className="muted">{espacesFines('Ton année vit avec ton profil : tes soirées, tes quiz du jour, tes duels, et ta personnalité de l’année.')}</p>
          <a className="btn btn-primary btn-big btn-block" href={`/?next=${retour}`}>
            Me connecter
          </a>
        </>
      )}
      {sorte === 'erreur' && (
        <button type="button" className="btn btn-block" onClick={() => window.location.reload()}>
          Réessayer
        </button>
      )}
    </div>
  )
}

export function AnneeApp() {
  const feuilles = useALaDemande(lesFeuillesDeLAnnee)
  const [etat, setEtat] = useState<Etat>({ e: 'chargement' })

  useEffect(() => {
    let vivant = true
    api.joueur.annee().then(
      lu => vivant && setEtat(estFermee(lu) ? { e: 'fermee', pourquoi: lu.fermee } : { e: 'pret', annee: lu }),
      (e: unknown) => {
        if (!vivant) return
        if (e instanceof UnauthorizedError) setEtat({ e: 'anonyme', motif: 'Ton année se lit avec ton profil.' })
        else setEtat({ e: 'erreur', motif: e instanceof ApiError && e.statut === 404 ? 'Ton année n’est pas encore là. Reviens un peu plus tard.' : motifDe(e) })
      },
    )
    return () => {
      vivant = false
    }
  }, [])

  if (etat.e === 'anonyme' || etat.e === 'erreur') return <SansAnnee sorte={etat.e} motif={etat.motif} />
  // Fermée depuis que la page a été servie : l'écran de toute page fermée.
  if (etat.e === 'fermee') return <MaintenanceApp page="annee" pourquoi={etat.pourquoi} />
  if (feuilles === 'perdu') return <SansAnnee sorte="erreur" motif="Ton année n’a pas fini d’arriver. Vérifie ta connexion, puis réessaie." />
  if (etat.e !== 'pret' || !feuilles) {
    return (
      <div className="player-shell" aria-busy="true">
        <Sortie />
        <PieceTete piece="Profil" titre="Ton année" />
        <p className="muted">Chargement…</p>
      </div>
    )
  }
  return <Histoires annee={etat.annee} />
}

/**
 * « Moins de mouvement », lu une fois : la page ne bouge pas sous les yeux si le réglage change en route. Une
 * copie de celle du Sphinx (`components/Sphinx.tsx`) : l'importer ferait venir toute sa scène avec la page.
 */
export function moinsDeMouvement(): boolean {
  try {
    return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
  } catch {
    return false
  }
}

/** Le temps d'un écran qui avance seul : de quoi lire ses deux phrases, et voir ses chiffres arriver. */
export const DUREE_D_UN_ECRAN_MS = 8000
/** Le doigt qui glisse de côté passe d'un écran à l'autre ; au-delà de ce seuil, en pixels. */
const GLISSE = 40
/** Appuyé plus longtemps, le doigt mettait en pause : le relâcher ne tourne pas l'écran. */
const APPUI_MS = 220

export function Histoires({ annee: a }: { annee: AnneeDUnJoueur }) {
  const calme = useMemo(moinsDeMouvement, [])
  const ecrans = useMemo(() => ecransDe(a), [a])
  const [i, setI] = useState(0)
  // Une visite de plus remonte l'écran : ses entrées et ses compteurs repartent, même revenu au même.
  const [visite, setVisite] = useState(0)
  const [pause, setPause] = useState(false)
  const [tenu, setTenu] = useState(false)
  const [revele, setRevele] = useState(false)
  const barre = useRef<HTMLElement | null>(null)
  const ecoule = useRef(0)
  const retenue = useRef<(() => boolean) | null>(null)
  const cle = ecrans[i]
  const dernier = i === ecrans.length - 1

  const aller = useCallback(
    (k: number) => {
      if (k < 0 || k >= ecrans.length) return
      ecoule.current = 0
      setRevele(false)
      setI(k)
      setVisite(v => v + 1)
    },
    [ecrans.length],
  )
  const suivant = useCallback(() => {
    // La révélation en cours retient le toucher : elle file à son verdict plutôt que de laisser l'écran.
    if (retenue.current?.()) return
    aller(i + 1)
  }, [aller, i])
  const precedent = useCallback(() => aller(i - 1), [aller, i])

  // Le premier écran montré : le serveur retient qu'il a vu son année, l'annonce de l'accueil s'éteint partout.
  useEffect(() => {
    api.joueur.anneeVue().catch(() => {})
    try {
      document.title = `Ton année ${a.annee} · FiestApp`
    } catch {
      // Hors d'une vraie page.
    }
  }, [a.annee])

  // L'écran qui avance seul, image par image : sa barre se remplit, puis le suivant. Jamais sous « moins de
  // mouvement », jamais au dernier, ni pendant une pause, ni avant la fin de la révélation de la personnalité.
  const bloque = cle === 'personnalite' && !revele
  const duree = dureeDeLEcran(cle, a, DUREE_D_UN_ECRAN_MS)
  useEffect(() => {
    if (calme || dernier || bloque || pause || tenu) return
    let raf = 0
    let avant = 0
    const pas = (t: number) => {
      if (avant) ecoule.current += t - avant
      avant = t
      const part = Math.min(1, ecoule.current / duree)
      if (barre.current) barre.current.style.width = `${(part * 100).toFixed(2)}%`
      if (part >= 1) aller(i + 1)
      else raf = requestAnimationFrame(pas)
    }
    raf = requestAnimationFrame(pas)
    return () => cancelAnimationFrame(raf)
  }, [calme, dernier, bloque, pause, tenu, aller, i, visite, duree])

  // Les flèches du clavier tournent les écrans, l'espace met en pause — hors d'un bouton, qu'elle presse.
  useEffect(() => {
    const touche = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') suivant()
      else if (e.key === 'ArrowLeft') precedent()
      else if (e.key === ' ' && !(e.target instanceof HTMLButtonElement)) {
        e.preventDefault()
        setPause(p => !p)
      }
    }
    document.addEventListener('keydown', touche)
    return () => document.removeEventListener('keydown', touche)
  }, [suivant, precedent])

  // Le doigt : toucher à droite avance, à gauche revient, glisser de côté aussi ; appuyer met en pause le temps de
  // l'appui. Un bouton se touche pour lui-même, et un doigt qui monte fait défiler l'écran (texte agrandi).
  const doigt = useRef<{ x: number; y: number; t: number; minuterie: number } | null>(null)
  const relacher = () => {
    if (doigt.current) window.clearTimeout(doigt.current.minuterie)
    doigt.current = null
    setTenu(false)
  }
  const auDoigt = (e: PointerDeReact<HTMLDivElement>) => {
    if (e.button !== 0 || (e.target as Element).closest('button, a')) return
    const minuterie = window.setTimeout(() => setTenu(true), APPUI_MS)
    doigt.current = { x: e.clientX, y: e.clientY, t: performance.now(), minuterie }
  }
  const auLever = (e: PointerDeReact<HTMLDivElement>) => {
    const parti = doigt.current
    if (!parti) return
    const dx = e.clientX - parti.x
    const dy = e.clientY - parti.y
    const appuye = performance.now() - parti.t >= APPUI_MS
    relacher()
    if (Math.abs(dx) >= GLISSE && Math.abs(dx) > Math.abs(dy)) return dx < 0 ? suivant() : precedent()
    if (appuye || Math.abs(dy) > 12) return
    const cadre = e.currentTarget.getBoundingClientRect()
    if (e.clientX - cadre.left < cadre.width * 0.3) precedent()
    else suivant()
  }

  const poserLaRetenue = useCallback((r: (() => boolean) | null) => {
    retenue.current = r
  }, [])
  const auReveal = useCallback(() => setRevele(true), [])

  let ecran: ReactNode
  switch (cle) {
    case 'ouverture':
      ecran = <EcranOuverture a={a} />
      break
    case 'total':
      ecran = <EcranTotal a={a} />
      break
    case 'soirees':
      ecran = <EcranSoirees a={a} />
      break
    case 'reflexe':
      ecran = <EcranReflexe a={a} />
      break
    case 'categories':
      ecran = <EcranCategories a={a} />
      break
    case 'genie':
      ecran = <EcranGenie a={a} />
      break
    case 'calendrier':
      ecran = <EcranCalendrier a={a} />
      break
    case 'rival':
      ecran = <EcranRival a={a} />
      break
    case 'acolyte':
      ecran = <EcranAcolyte a={a} />
      break
    case 'collection':
      ecran = <EcranCollection a={a} />
      break
    case 'base':
      ecran = <EcranBase a={a} />
      break
    case 'niches':
      ecran = <EcranNiches a={a} />
      break
    case 'kaamelott':
      ecran = <EcranKaamelott a={a} />
      break
    case 'jumeau':
      ecran = <EcranJumeau a={a} />
      break
    case 'records':
      ecran = <EcranRecords a={a} />
      break
    case 'personnalite':
      ecran = <EcranPersonnalite a={a} onFini={auReveal} poserLaRetenue={poserLaRetenue} />
      break
    case 'recap':
      ecran = <Recap a={a} onRevoir={() => aller(0)} />
      break
  }

  return (
    <Calme.Provider value={calme}>
      <div className={`an-page${calme ? ' an-calme' : ''}`}>
        <div
          className={`an-tel${pause || tenu ? ' an-en-pause' : ''}`}
          onPointerDown={auDoigt}
          onPointerUp={auLever}
          onPointerCancel={relacher}
          onPointerLeave={() => doigt.current && relacher()}
          onContextMenu={e => e.preventDefault()}
        >
          <h1 className="sr-only">{`Ton année ${a.annee}`}</h1>
          <div className="an-barres" aria-hidden="true">
            {ecrans.map((_, k) => (
              <i key={k}>
                <b
                  ref={k === i ? el => void (barre.current = el) : undefined}
                  style={k < i || (k === i && (calme || dernier)) ? { width: '100%' } : k > i ? { width: 0 } : undefined}
                />
              </i>
            ))}
          </div>
          <div className="an-entete">
            <span className="an-entete-avatar" aria-hidden="true">
              <SonAvatar j={a.joueur} />
            </span>
            <span className="an-entete-titre">{`Ton année ${a.annee}`}</span>
            {!calme && !dernier && (
              <button type="button" className="an-geste an-geste-pause" aria-pressed={pause} aria-label="Pause" onClick={() => setPause(p => !p)}>
                <Icon name={pause ? 'play' : 'pause'} />
              </button>
            )}
            <a className="an-geste" href="/" aria-label="Fermer, retour à l’accueil">
              <Icon name="x" />
            </a>
          </div>
          {/* L'écran qui paraît, dit au lecteur d'écran par une région qui reste : remontée avec lui, elle se tairait. */}
          <p className="sr-only" aria-live="polite">{`${NOMS_DES_ECRANS[cle]}, ${i + 1} sur ${ecrans.length}`}</p>
          <section key={`${cle}-${visite}`} className={`an-ecran an-e-${cle}`} aria-label={NOMS_DES_ECRANS[cle]}>
            {ecran}
          </section>
          {/* Au clavier et au lecteur d'écran : les deux zones du doigt, en vrais boutons, visibles sous le focus. */}
          <div className="an-pas">
            <button type="button" onClick={precedent} disabled={i === 0}>
              <Icon name="arrow-left" />
              Écran précédent
            </button>
            <button type="button" onClick={suivant} disabled={dernier}>
              Écran suivant
              <Icon name="arrow-right" />
            </button>
          </div>
        </div>
      </div>
    </Calme.Provider>
  )
}

/** 12 · Le récap : l'affiche dessinée par la page, à partager — ou à enregistrer là où le partage de fichier n'existe pas. */
function Recap({ a, onRevoir }: { a: AnneeDUnJoueur; onRevoir: () => void }) {
  const donnees = useMemo(() => donneesDeLAffiche(a), [a])
  const [image, setImage] = useState<{ fichier: File; url: string } | null>(null)
  const [dit, setDit] = useState('')
  const [rate, setRate] = useState(false)

  // Dessinée d'avance, à l'arrivée sur l'écran : le partage doit partir dans le toucher même, que Safari ne laisse
  // pas attendre un dessin.
  useEffect(() => {
    let vivant = true
    let url = ''
    const canvas = document.createElement('canvas')
    dessinerLAffiche(canvas, donnees)
      .then(() => enFichier(canvas, a.annee))
      .then(fichier => {
        url = URL.createObjectURL(fichier)
        if (vivant) setImage({ fichier, url })
        else URL.revokeObjectURL(url)
      })
      .catch(() => vivant && setRate(true))
    return () => {
      vivant = false
      if (url) URL.revokeObjectURL(url)
    }
  }, [donnees, a.annee])

  const peutPartager = useMemo(() => {
    if (!image) return false
    try {
      return typeof navigator.share === 'function' && !!navigator.canShare?.({ files: [image.fichier] })
    } catch {
      return false
    }
  }, [image])

  const enregistrer = () => {
    if (!image) return
    const lien = document.createElement('a')
    lien.href = image.url
    lien.download = image.fichier.name
    document.body.append(lien)
    lien.click()
    lien.remove()
    setDit('Ton affiche est enregistrée dans tes téléchargements.')
  }
  const partager = () => {
    if (!image) return
    if (!peutPartager) return enregistrer()
    navigator.share({ files: [image.fichier], title: `Mon année ${a.annee}` }).then(
      () => setDit(''),
      (e: unknown) => {
        // Renoncer au partage n'est pas une panne : on ne dit rien. Refusé, on l'enregistre à la place.
        if (e instanceof DOMException && e.name === 'AbortError') return
        enregistrer()
      },
    )
  }

  return (
    <>
      <h2 className="sr-only">Ton récap à partager</h2>
      <div className="an-affiche an-v">
        {image ? (
          <img src={image.url} alt={texteDeLAffiche(donnees)} />
        ) : (
          <p className="an-affiche-attente" role="status">
            {rate ? 'L’affiche ne s’est pas dessinée. Réessaie depuis un autre navigateur.' : 'Ton affiche se dessine…'}
          </p>
        )}
      </div>
      <div className="an-boutons">
        <button type="button" className="an-revoir" onClick={onRevoir}>
          <Icon name="rotate" />
          Revoir
        </button>
        <button type="button" className="an-partager" onClick={partager} disabled={!image}>
          <Icon name={peutPartager || !image ? 'share' : 'download'} />
          {peutPartager || !image ? 'Partager mon année' : 'Enregistrer l’image'}
        </button>
      </div>
      <p className="an-dit" role="status">
        {dit}
      </p>
    </>
  )
}
