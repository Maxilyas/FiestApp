import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type MouseEvent } from 'react'
import { ApiError, UnauthorizedError, api, motifDe } from '../api'
import { useALaDemande } from '../aLaDemande'
import { Carotte, dansLaPhrase } from '../components/Carotte'
import { LegendaireOuvert } from '../components/Ouverts'
import { PieceTete, Sortie } from '../components/Pieces'
import { BoiteDuSphinx, SphinxCouche, fabriquerLesSons, moinsDeMouvement } from '../components/Sphinx'
import { espacesFines } from '../format'
import { lesFeuillesDuPuits } from '../puits'
import { retenirLeSon, sonVoulu } from '../sphinx'
import { divin } from '../../../shared/divins'
import { MOULES_OUVERTS, REGLES_DU_PUITS, ficheOuverte } from '../../../shared/puits/catalogue'
import { strateFranchie } from '../../../shared/puits/strates'
import { SOCLES, compteDe, depuisLeRang, indiceDe, jusquAuRang, peutAnnuler, peutSouffler, pluriel, rejouer, verifier, type Fiche, type Geste, type MouleQuelconque, type Socle, type Verdict } from '../../../shared/puits/socle'
import { phrasesDuProchain, type ClassementDuPuits, type FinDUnePartie, type IssueDesGestes, type PageDuPuits, type PartieDuPuits, type Pouce, type PuitsFerme, type VueDuSecret } from '../../../shared/puits/vues'
import { MaintenanceApp } from './MaintenanceApp'
import { MaReponseEtaitJuste, PoucesDeLaFin } from './puits/Avis'
import { Atelier, Margelle, cleDesInventions } from './puits/Margelle'
import { Profonds } from './puits/Profonds'
import { EtoilesDuPuits, GesteColle, Glyphe, Points } from './puits/Pieces'
import { Salle } from './puits/Salle'
import { UNE_ETOILE_DE_MOINS, apresUnCoup, apresUneAnnulation, bilanDe, compteurDe, ditLeGenreFerme, ditLeGenreFini, resteDit } from './puits/partie'
import { exempleDe, type Exemple } from './puits/exemples'
import { MONTRES_A_LA_FIN, PLATEAUX } from './puits/plateaux'

// La page du puits du Sphinx (`/puits`, la maquette validée le 28 novembre
// 2026, `retours/2026-11-28/le-puits/`) : un puits sans fond, trois cordes par
// palier, une énigme au bout de chacune — et un atelier où les rejouer.
//
// Une scène, comme la visite du Sphinx : sa nuit, son or, sa boîte de dialogue
// en bas, qu'aucun thème ne repeint. Le Sphinx y parle par un scénario qui
// attend chaque toucher (`jouer`, `dire`, `demander`) ; un scénario neuf coupe
// le précédent.
//
// Une énigme se joue ici, sur le téléphone, sans attendre le serveur : sa règle
// est dans `shared/puits/`. Ses gestes partent par paquets — à la fin, en
// quittant, après un silence — et c'est le serveur, en les rejouant, qui dit la
// partie finie, ses étoiles et sa chute (invariant 1). L'écran n'affiche une fin
// que le serveur a rendue.
//
// Une énigme à secret — un code caché, le nom du menteur — ne se joue pas ici :
// le téléphone n'en a ni la règle ni la réponse, seulement la vue que le serveur
// lui en donne (`VueDuSecret`). Chaque coup y part au serveur, qui le juge et
// rend la vue d'après.

type Etat =
  | { e: 'chargement' }
  | { e: 'anonyme' | 'absent' | 'erreur'; motif: string }
  | { e: 'fermee'; pourquoi: 'bientot' | 'maintenance' }
  | { e: 'pret'; page: PageDuPuits }

type Vue =
  | { v: 'seuil' }
  | { v: 'margelle' }
  | { v: 'atelier' }
  | { v: 'profonds' }
  | { v: 'recit' }
  /** « Montre-moi » : l'exemple joué du genre, à son pas — sa scène est celle que `exempleDe` a choisie pour cette énigme. */
  | { v: 'exemple'; pas: number; Scene: Exemple['Scene'] }
  | { v: 'salle' }
  | { v: 'fin'; fin: FinDUnePartie; bilan: string | null }
  | { v: 'etapes'; etapes: readonly string[]; vues: number }

/** L'énigme sur la table : sa partie, sa règle, ses gestes — ceux que le serveur tient déjà, et ce que l'écran montre par-dessus. */
interface Jeu {
  partie: PartieDuPuits
  fiche: Fiche
  /** Son moule tel que l'écran le nomme. */
  info: { cle: string; nom: string; socle: Socle }
  /** Sa règle et ce que le programme en sait — rien pour une énigme à secret, que le serveur juge. */
  moule: MouleQuelconque | null
  verdict: Verdict | null
  /** Une énigme à secret : ce que le serveur en montre, refait à chaque coup. */
  secret: VueDuSecret | null
  gestes: Geste[]
  /**
   * Combien de ses gestes le serveur tient, comptés depuis le départ de la partie (`compteDe`) — jamais à la longueur de
   * la liste : rouverte, une partie que le serveur a tassée arrive sous un report, et sa liste est plus courte que son compte.
   */
  envoyes: number
  /** Le plateau d'un malheur, le temps de le constater. */
  montre: { etat: unknown } | null
  fige: boolean
  /** La solution qu'on regarde : ses coups ne partent nulle part. */
  solution: boolean
  /** Les réponses refusées qu'il a contestées ici (« Ma réponse était juste ? ») : le lien devient un merci. */
  contestees: readonly string[]
  /** Ce que le serveur a dit de sa fin, une fois rendue : la solution pas à pas d'une devinette ensablée offre encore de contester. */
  finie: FinDUnePartie['issue'] | null
}

/** La catégorie où l'on tape un mot, la seule dont une réponse refusée se conteste. */
const SE_CONTESTE = 'devinette'

/**
 * Les réponses qu'il a tapées dans cette partie, dans l'ordre : dans une devinette pas encore gagnée, chacune a été
 * refusée — une juste l'aurait finie, une qui brûle ne s'écrit pas. Le serveur, lui, les relit dans ses gestes.
 */
function refuseesDe(j: Jeu): string[] {
  if (j.info.cle !== SE_CONTESTE || j.finie === 'gagnee') return []
  return j.gestes.flatMap(g => {
    const coup = 'coup' in g && typeof g.coup === 'object' && g.coup !== null ? (g.coup as { repond?: unknown }) : null
    return typeof coup?.repond === 'string' && coup.repond.trim() ? [coup.repond.trim()] : []
  })
}

/**
 * Ce que le Sphinx dit en soufflant une énigme à secret, genre par genre — sa question la première fois, puis ce qu'il
 * fait à chaque souffle : une devinette livre la forme de son mot, les pièges une dalle sûre (le 30 novembre 2026 ; la
 * question parlait du mot à tous les genres).
 */
const SOUFFLES_DITS: Readonly<Record<string, { question: string; dits: readonly string[] }>> = {
  devinette: { question: 'Je te souffle la forme du mot ? Ta troisième étoile s’envolera.', dits: ['Voici sa forme : une case par lettre.', 'Sa première lettre.', 'Et sa dernière.'] },
  pieges: { question: 'Je t’ouvre une dalle sûre ? Ta troisième étoile s’envolera.', dits: ['Celle-ci ne cachait rien.', 'Celle-ci non plus.', 'Et celle-là. La suite est à toi.'] },
}

/** Un scénario coupé par le suivant : il s'arrête là, sans rien dire. */
class Coupe extends Error {}

/** Après ce silence, les gestes joués partent au serveur : une énigme laissée ouverte ne se perd pas. */
const SILENCE_AVANT_L_ENVOI_MS = 20_000

/** La marque de l'entrée d'historique posée sous un écran du puits : le retour du téléphone la consomme. */
const ENTREE_DU_PUITS = 'fiestappPuits'

/**
 * Cette partie ferait-elle descendre, trouvée dans ses essais ? Le serveur le dit (`PartieDuPuits.chute`) : une corde
 * de son palier, ou une énigme écrite jamais faite, d'où qu'on la prenne — l'en-tête compte alors « les essais pour
 * descendre », et une défaite dit ce qu'il en reste. Un serveur d'avant le 5 décembre 2026 ne le dit pas : seule une
 * corde y faisait descendre.
 */
const feraitDescendre = (partie: Pick<PartieDuPuits, 'chute' | 'origine'>): boolean => (partie.chute != null ? partie.chute > 0 : partie.origine === 'puits')

/**
 * Ce que le Sphinx dit des paliers que ses énigmes écrites déjà trouvées viennent de lui rendre (`PageDuPuits.rattrape`,
 * le rattrapage de l'atelier du 5 décembre 2026) : sans un mot, sa profondeur aurait changé derrière son dos. Deux
 * lignes de sa boîte.
 */
const ditLeRattrapage = (paliers: number): string => `Mon atelier compte, désormais : *${pluriel(paliers, 'palier')}* de plus pour toi.`

/**
 * La présentation du puits, dite une fois sur ce téléphone : `1` une fois finie, `0` commencée seulement. Commencée et
 * quittée en route, elle revient — et se passe alors d'un toucher (« Passer la présentation », la tablée du
 * 30 novembre 2026 : ses quatre touchers revenaient en entier à qui les avait déjà lus).
 */
const CLE_DU_SEUIL = 'quizz.puits.seuil'
function lireLeSeuil(): string | null {
  try {
    return localStorage.getItem(CLE_DU_SEUIL)
  } catch {
    return null
  }
}
const seuilPasse = () => lireLeSeuil() === '1'
function retenirLeSeuil(etape: '0' | '1'): void {
  try {
    // Finie, elle ne redevient jamais « commencée ».
    if (etape === '1' || lireLeSeuil() !== '1') localStorage.setItem(CLE_DU_SEUIL, etape)
  } catch {
    // Refusé : le Sphinx se présentera encore à la prochaine visite, rien d'autre ne se perd.
  }
}

/**
 * Les genres dont l'exemple a déjà été proposé sur ce téléphone (« Montre-moi », `EXEMPLES`) : le Sphinx l'offre à la
 * première énigme d'un genre, puis seulement à qui relit le récit — reposée à chaque énigme, sa question lassait.
 */
const CLE_DES_EXEMPLES = 'quizz.puits.exemples'
function exemplesOfferts(): string[] {
  try {
    const lus: unknown = JSON.parse(localStorage.getItem(CLE_DES_EXEMPLES) ?? '[]')
    return Array.isArray(lus) ? lus.filter((x): x is string => typeof x === 'string') : []
  } catch {
    return []
  }
}
function retenirLExemple(cle: string): void {
  try {
    const offerts = exemplesOfferts()
    if (!offerts.includes(cle)) localStorage.setItem(CLE_DES_EXEMPLES, JSON.stringify([...offerts, cle]))
  } catch {
    // Refusé : le Sphinx le proposera encore à la prochaine énigme du genre, rien d'autre ne se perd.
  }
}

/** Ce qui se lit de la page sans profil, ou là où le puits n'existe pas : la phrase du serveur, et comment entrer. */
export function EcranSansPuits({ sorte, motif }: { sorte: 'anonyme' | 'absent' | 'erreur'; motif: string }) {
  const retour = encodeURIComponent('/puits')
  return (
    <div className="player-shell">
      <Sortie />
      <PieceTete piece="Seul" titre="Le puits du Sphinx" />
      <p className={sorte === 'erreur' ? 'error' : 'muted'}>{espacesFines(motif)}</p>
      {/* Le chemin anonyme reste la valeur de l'application : se connecter ouvre le puits, sans rien fermer ailleurs. */}
      {sorte === 'anonyme' && (
        <>
          <p className="muted">{espacesFines('Ta descente vit avec ton profil : chaque énigme résolue t’y attend.')}</p>
          <a className="btn btn-primary btn-big btn-block" href={`/?next=${retour}`}>
            Me connecter
          </a>
          <a className="btn btn-block" href={`/?creer=1&next=${retour}`}>
            Créer mon profil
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

const estFermee = <T extends object>(lu: T | PuitsFerme): lu is PuitsFerme => 'fermee' in lu

export function PuitsApp() {
  const feuilles = useALaDemande(lesFeuillesDuPuits)
  const [etat, setEtat] = useState<Etat>({ e: 'chargement' })

  useEffect(() => {
    let vivant = true
    api.puits.page().then(
      lu => vivant && setEtat(estFermee(lu) ? { e: 'fermee', pourquoi: lu.fermee } : { e: 'pret', page: lu }),
      (e: unknown) => {
        if (!vivant) return
        if (e instanceof UnauthorizedError) setEtat({ e: 'anonyme', motif: e.message })
        else if (e instanceof ApiError && e.statut === 404) setEtat({ e: 'absent', motif: e.message })
        else setEtat({ e: 'erreur', motif: motifDe(e) })
      },
    )
    return () => {
      vivant = false
    }
  }, [])

  if (etat.e === 'anonyme' || etat.e === 'absent' || etat.e === 'erreur') return <EcranSansPuits sorte={etat.e} motif={etat.motif} />
  // Scellé ou en réparation depuis que la page a été servie : l'écran de toute page fermée.
  if (etat.e === 'fermee') return <MaintenanceApp page="puits" pourquoi={etat.pourquoi} />
  if (etat.e !== 'pret' || !feuilles) {
    return (
      <div className="player-shell" aria-busy="true">
        <Sortie />
        <PieceTete piece="Seul" titre="Le puits du Sphinx" />
        <p className="muted">Chargement…</p>
      </div>
    )
  }
  // Ses feuilles perdues en route : la scène serait nue. On le dit, et on propose de recharger.
  if (feuilles === 'perdu') return <EcranSansPuits sorte="erreur" motif="Le puits n’a pas fini d’arriver. Vérifie ta connexion, puis réessaie." />
  return <SceneDuPuits depart={etat.page} />
}

/** La scène : le Sphinx, sa boîte, et au-dessus l'écran du moment. */
export function SceneDuPuits({ depart }: { depart: PageDuPuits }) {
  const [page, setPage] = useState(depart)
  // Les plus profonds, lus à l'ouverture de leur écran.
  const [classement, setClassement] = useState<ClassementDuPuits | null>(null)
  // Les moules tels que le serveur les nomme : une énigme à secret n'a ici que ce nom-là.
  const moulesVus = useRef(depart.moules)
  moulesVus.current = page.moules
  const [vue, setVue] = useState<Vue>({ v: seuilPasse() || depart.profondeur > 0 || depart.enRoute.length > 0 ? 'margelle' : 'seuil' })
  const [jeu, setJeuVu] = useState<Jeu | null>(null)
  const [occupe, setOccupe] = useState(false)
  const [replique, setReplique] = useState<{ n: number; texte: string; erreur?: boolean } | null>(null)
  const [attend, setAttend] = useState(false)
  // « Passer » la solution qui se rejoue coup par coup (`montrerLaSolution`) : là seulement le temps qu'elle défile.
  const [passerLaSolution, setPasserLaSolution] = useState<(() => void) | null>(null)
  const [choix, setChoix] = useState<readonly (readonly [string, string])[] | null>(null)
  const [son, setSon] = useState(sonVoulu)
  const [refuse, setRefuse] = useState(0)
  // La catégorie que l'atelier déplie à son retour : celle de la dernière énigme jouée.
  const [deplier, setDeplier] = useState<readonly string[]>([])
  // Le pouce de la fin, le temps qu'il parte ; et ce qui l'a empêché, dit sous lui — jamais par la boîte du Sphinx, qui
  // couperait le scénario de la fin.
  const [pouceEnRoute, setPouceEnRoute] = useState(false)
  const [pouceDit, setPouceDit] = useState('')
  const calme = useMemo(moinsDeMouvement, [])

  const scene = useRef<HTMLDivElement>(null)
  const haut = useRef<HTMLDivElement>(null)
  const boite = useRef<HTMLDivElement>(null)
  const fin = useRef<{ finir: () => void } | null>(null)
  const sonRef = useRef(son)
  sonRef.current = son
  const sons = useMemo(() => fabriquerLesSons(() => sonRef.current), [])

  // ── L'énigme sur la table ────────────────────────────────────────────────
  // Lue par des minuteries et des réponses du réseau : sa dernière valeur vit dans une référence, l'état n'en est que le reflet.
  const jeuRef = useRef<Jeu | null>(null)
  const poserLeJeu = useCallback((suivant: Jeu | null | ((avant: Jeu | null) => Jeu | null)) => {
    jeuRef.current = typeof suivant === 'function' ? suivant(jeuRef.current) : suivant
    setJeuVu(jeuRef.current)
  }, [])

  // ── Le Sphinx parle ──────────────────────────────────────────────────────
  const jeton = useRef(0)
  const numero = useRef(0)
  const frappe = useRef<{ finie: () => void; coupee: () => void } | null>(null)
  const toucher = useRef<(() => void) | null>(null)
  const choisir = useRef<((valeur: string) => void) | null>(null)

  /** Écrit une réplique lettre par lettre ; tenue quand elle est écrite. Une réplique neuve coupe celle qui s'écrivait. */
  const ecrire = useCallback(
    (j: number, texte: string, erreur = false) =>
      new Promise<void>((ok, non) => {
        if (j !== jeton.current) return non(new Coupe())
        frappe.current?.coupee()
        frappe.current = {
          finie: () => {
            frappe.current = null
            if (j === jeton.current) ok()
            else non(new Coupe())
          },
          coupee: () => non(new Coupe()),
        }
        setAttend(false)
        setReplique({ n: ++numero.current, texte, erreur })
      }),
    [],
  )
  /** Une réplique, puis un toucher : le ▼ l'attend. */
  const dire = useCallback(
    async (j: number, texte: string, erreur = false) => {
      await ecrire(j, texte, erreur)
      await new Promise<void>((ok, non) => {
        toucher.current = () => {
          toucher.current = null
          setAttend(false)
          sons.menu()
          if (j === jeton.current) ok()
          else non(new Coupe())
        }
        setAttend(true)
      })
    },
    [ecrire, sons],
  )
  /** Une question, et son petit menu au-dessus de la boîte. */
  const demander = useCallback(
    async (j: number, texte: string, options: readonly (readonly [string, string])[]) => {
      await ecrire(j, texte)
      return new Promise<string>((ok, non) => {
        choisir.current = valeur => {
          choisir.current = null
          setChoix(null)
          sons.menu()
          if (j === jeton.current) ok(valeur)
          else non(new Coupe())
        }
        setChoix(options)
      })
    },
    [ecrire, sons],
  )
  const patienter = useCallback((j: number, ms: number) => new Promise<void>((ok, non) => window.setTimeout(() => (j === jeton.current ? ok() : non(new Coupe())), ms)), [])
  /** Une réaction du Sphinx, sans rien attendre : l'énigme reste jouable pendant qu'il parle. */
  const parler = useCallback((texte: string, erreur = false) => void ecrire(jeton.current, texte, erreur).catch(() => {}), [ecrire])
  /** Lance un scénario : il coupe celui d'avant, et une panne s'y dit dans la boîte, en rouge. */
  const jouer = useCallback(
    (scenario: (j: number) => Promise<void>) => {
      const j = ++jeton.current
      toucher.current = null
      choisir.current = null
      setChoix(null)
      setAttend(false)
      scenario(j).catch((e: unknown) => {
        if (e instanceof Coupe || j !== jeton.current) return
        setOccupe(false)
        parler(motifDe(e), true)
      })
    },
    [parler],
  )
  // La page démontée coupe tout : plus rien ne s'écrit ni ne part.
  useEffect(
    () => () => {
      jeton.current = -1
    },
    [],
  )

  // ── Les gestes partent au serveur ────────────────────────────────────────
  const enVol = useRef<Promise<unknown>>(Promise.resolve())
  const silence = useRef(0)
  /**
   * Envoie ce que le serveur ne tient pas encore, un envoi à la fois. Il répond
   * combien il en garde : moins que prévu sans refus, il lui en manquait — on
   * renvoie depuis là, le réseau a pu en perdre.
   */
  const envoyer = useCallback(
    (enPartant = false): Promise<IssueDesGestes | null> => {
      const tour = enVol.current.then(async () => {
        const j = jeuRef.current
        // Une énigme à secret n'a rien en attente : chacun de ses coups est déjà parti.
        if (!j || j.solution || j.secret) return null
        if (j.envoyes >= compteDe(j.gestes) && !enPartant) return { gestes: j.envoyes }
        let depuis = j.envoyes
        let issue: IssueDesGestes = { gestes: depuis }
        for (let essai = 0; essai < 3; essai++) {
          issue = await api.puits.jouer(j.partie.id, depuis, depuisLeRang(j.gestes, depuis), enPartant)
          if (issue.fin || issue.refus || issue.gestes >= compteDe(j.gestes)) break
          depuis = issue.gestes
        }
        const tenus = issue.gestes
        poserLeJeu(avant => (avant && avant.partie.id === j.partie.id && !avant.solution ? { ...avant, envoyes: Math.min(tenus, compteDe(avant.gestes)) } : avant))
        return issue
      })
      enVol.current = tour.catch(() => {})
      return tour
    },
    [poserLeJeu],
  )
  const envoyerApresUnSilence = useCallback(() => {
    window.clearTimeout(silence.current)
    silence.current = window.setTimeout(() => void envoyer().catch(() => {}), SILENCE_AVANT_L_ENVOI_MS)
  }, [envoyer])
  // L'onglet qui passe derrière ou se ferme : ce qui est joué part tout de suite, la requête survivant à la page.
  useEffect(() => {
    const partir = () => {
      const j = jeuRef.current
      if (document.visibilityState === 'hidden' && j && !j.solution && j.envoyes < compteDe(j.gestes)) void envoyer(true).catch(() => {})
    }
    document.addEventListener('visibilitychange', partir)
    window.addEventListener('pagehide', partir)
    return () => {
      document.removeEventListener('visibilitychange', partir)
      window.removeEventListener('pagehide', partir)
      window.clearTimeout(silence.current)
    }
  }, [envoyer])

  // ── Les scénarios ────────────────────────────────────────────────────────

  /** Le puits relu, puis la margelle ou l'atelier — d'où venait l'énigme. */
  const revenir = useCallback(
    async (j: number, vers: 'margelle' | 'atelier', phrase?: string, genreFini = false) => {
      setOccupe(true)
      let lu: PageDuPuits | PuitsFerme
      try {
        lu = await api.puits.page()
      } finally {
        // Rendus avant que le Sphinx parle : ses boutons ne restent pas éteints le temps d'une réplique.
        setOccupe(false)
      }
      if (j !== jeton.current) throw new Coupe()
      // Fermé entre-temps : la page rechargée dira pourquoi.
      if (estFermee(lu)) return window.location.reload()
      setPage(lu)
      // L'atelier rouvre la catégorie de l'énigme qu'on quitte : on y voit ses étoiles, ou son sable — parmi les
      // inventions pour une énigme inventée, de quoi en demander une autre ; et les deux quand elle vient de finir le
      // Livre de son genre : ses inventions s'y ouvrent.
      const quittee = jeuRef.current
      if (vers === 'atelier' && quittee) setDeplier(quittee.fiche.tiree ? [cleDesInventions(quittee.info.cle)] : genreFini ? [quittee.info.cle, cleDesInventions(quittee.info.cle)] : [quittee.info.cle])
      poserLeJeu(null)
      setVue({ v: vers })
      // Le rattrapage de l'atelier, s'il tombe à cette lecture : dit d'abord, la margelle ensuite.
      if (lu.rattrape) await dire(j, ditLeRattrapage(lu.rattrape))
      // Son Livre fini dans ce genre (`FinDUnePartie.genreFini`) : le Sphinx y invente désormais à l'atelier, et le dit —
      // sans quoi le verrou s'ouvrait en silence.
      if (genreFini && quittee) await dire(j, ditLeGenreFini(quittee.info.nom))
      await ecrire(
        j,
        phrase ??
          (vers === 'atelier'
            ? 'Mon atelier : chaque énigme, à jouer dans l’ordre que tu veux.'
            : lu.profondeur
              ? `Palier *${lu.profondeur}*. Trois cordes : laquelle ?`
              : 'Trois cordes. Plus l’énigme est dure, plus tu descends.'),
      )
    },
    [dire, ecrire, poserLeJeu],
  )

  /** Le récit de l'énigme, phrase par phrase, puis son plateau. */
  /**
   * Le récit, puis le plateau. Entre les deux, « Montre-moi » : un genre qui a son exemple (`EXEMPLES`) le propose à sa
   * première énigme sur ce téléphone — même le récit passé —, puis à qui le relit (`relu`). Les premiers retours de la
   * production, le 5 décembre 2026 : « J'ai pas compris comment fonctionnaient les gemmes, un exemple concret pourrait aider. »
   */
  const raconterPuisJouer = useCallback(
    async (j: number, raconter: boolean, relu = false) => {
      const sur = jeuRef.current
      if (!sur) return
      if (raconter) {
        setVue({ v: 'recit' })
        for (const phrase of sur.fiche.recit) await dire(j, phrase)
      }
      // Ce qu'il y a à montrer pour cette énigme-ci : l'exemple de son genre, une fois par téléphone — ou, aux gardiens
      // du noir, ceux de ses gardiens que ce téléphone n'a pas encore vus (`exempleDe`).
      const choix = exempleDe(sur.info.cle, sur.fiche, exemplesOfferts(), relu)
      let montre = false
      if (choix) {
        const { exemple } = choix
        // Proposé, il ne se repropose plus de lui-même : sa réponse est donnée, « Relire » le ramène.
        for (const cle of choix.cles) retenirLExemple(cle)
        // Sous la carte de l'énigme, même le récit passé ou la partie reprise : la question ne se pose pas sur l'atelier.
        setVue({ v: 'recit' })
        const veut = await demander(j, exemple.question ?? 'Je te montre sur un exemple ?', [
          ['oui', 'Oui, montre-moi'],
          ['non', 'Non, je joue'],
        ])
        if (veut === 'oui') {
          montre = true
          for (const [pas, phrase] of exemple.pas.entries()) {
            setVue({ v: 'exemple', pas, Scene: exemple.Scene })
            await dire(j, phrase)
          }
        }
      }
      setVue({ v: 'salle' })
      // La règle est écrite au-dessus du plateau : le Sphinx ne la redit pas.
      await ecrire(j, montre && choix ? choix.exemple.aToi : sur.info.socle === 'duel' ? 'À toi. Tu commences.' : 'À toi.')
    },
    [demander, dire, ecrire],
  )

  /** Une partie posée sur la table : neuve, elle se raconte d'abord ; reprise, elle se rouvre où elle en était. */
  const ouvrir = useCallback(
    async (j: number, partie: PartieDuPuits) => {
      const commun = { partie, gestes: partie.gestes.slice(), envoyes: compteDe(partie.gestes), montre: null, fige: false, solution: false, contestees: [], finie: null }
      // Une énigme que cette page ne sait pas jouer : le serveur a été mis à jour depuis qu'elle est ouverte.
      const inconnue = () => ecrire(j, 'Cette énigme vient d’arriver au puits : recharge la page pour la jouer.', true)
      if (partie.secret) {
        // À secret : sa fiche est celle que le serveur montre, et son moule n'a ici que son nom.
        const fiche = partie.secret.fiche
        const vu = moulesVus.current.find(m => m.cle === fiche.moule)
        if (!vu || !PLATEAUX[vu.cle]) return inconnue()
        poserLeJeu({ ...commun, fiche, info: { cle: vu.cle, nom: vu.nom, socle: vu.socle }, moule: null, verdict: null, secret: partie.secret })
      } else {
        const fiche = ficheOuverte(partie.corde)
        const moule = fiche ? MOULES_OUVERTS[fiche.moule] : undefined
        if (!fiche || !moule || !PLATEAUX[moule.cle]) return inconnue()
        poserLeJeu({ ...commun, fiche, info: { cle: moule.cle, nom: moule.nom, socle: moule.socle }, moule, verdict: verifier(moule, fiche), secret: null })
      }
      await raconterPuisJouer(j, partie.gestes.length === 0)
    },
    [ecrire, poserLeJeu, raconterPuisJouer],
  )

  const commencer = (demande: Parameters<typeof api.puits.commencer>[0]) =>
    jouer(async j => {
      setOccupe(true)
      let partie: PartieDuPuits
      try {
        // Les règles que cette page sait jouer : le serveur les écrit dans la corde d'une partie neuve, et la rejoue sous
        // elles — une page d'avant, qui ne les dit pas, garde les siennes (`REGLES_DU_PUITS`).
        partie = await api.puits.commencer({ ...demande, regles: REGLES_DU_PUITS })
      } finally {
        setOccupe(false)
      }
      if (j !== jeton.current) return
      await ouvrir(j, partie)
    })

  /**
   * La solution : rejouée coup par coup sur le plateau quand le programme en tient une, dite en mots sinon — et pour une
   * énigme à secret, ce que le serveur en révèle une fois la partie finie (`revele`).
   */
  const montrerLaSolution = useCallback(
    async (j: number, revele?: readonly string[]) => {
      const sur = jeuRef.current
      if (!sur) return
      const { verdict, fiche, moule } = sur
      if (moule && verdict?.solution && !fiche.explication) {
        const solution = verdict.solution
        poserLeJeu({ ...sur, gestes: [], envoyes: 0, montre: null, fige: true, solution: true })
        setVue({ v: 'salle' })
        // « Passer » (`Salle`) : l'attente d'un coup s'interrompt, et l'état final se pose d'un coup. Le même scénario
        // continue — un `jouer` neuf l'aurait coupé, et le retour au puits avec.
        const passe = { fait: false, couper: () => {} }
        const attendre = (ms: number) =>
          new Promise<void>((ok, non) => {
            const t = window.setTimeout(() => (j === jeton.current ? ok() : non(new Coupe())), ms)
            passe.couper = () => {
              window.clearTimeout(t)
              ok()
            }
          })
        setPasserLaSolution(() => () => {
          passe.fait = true
          passe.couper()
        })
        try {
          await ecrire(j, 'Regarde.')
          for (const coup of solution) {
            if (!passe.fait) await attendre(calme ? 350 : 800)
            if (passe.fait) break
            poserLeJeu(avant => (avant ? { ...avant, gestes: [...avant.gestes, { coup }] } : avant))
            sons.lettre()
          }
        } finally {
          setPasserLaSolution(null)
        }
        if (passe.fait) poserLeJeu(avant => (avant ? { ...avant, gestes: solution.map(coup => ({ coup })) } : avant))
        await patienter(j, 500)
        await dire(j, verdict.coups != null ? `Voilà : ${pluriel(verdict.coups, moule.unite[0], moule.unite[1])}.` : 'Voilà.')
        return
      }
      const dites = revele?.length ? revele : fiche.explication
      const etapes = dites?.length ? dites : ['Celle-là, je garde son secret.']
      for (let i = 0; i < etapes.length; i++) {
        setVue({ v: 'etapes', etapes, vues: i + 1 })
        await dire(j, etapes[i]!)
      }
    },
    [calme, dire, ecrire, patienter, poserLeJeu, sons],
  )

  /** La fin que le serveur a rendue : l'or ou le sable, la solution si on la veut, puis le puits. */
  const montrerLaFin = useCallback(
    async (j: number, issue: FinDUnePartie, malheur?: string) => {
      const sur = jeuRef.current
      if (!sur) return
      const origine = sur.partie.origine
      const gagnee = issue.issue === 'gagnee'
      // Son bilan : compté ici pour une énigme rejouée ici, dit par le serveur pour une énigme à secret.
      const bilan = !gagnee ? null : sur.moule && sur.verdict ? bilanDe(sur.moule, sur.fiche, sur.verdict, rejouer(sur.moule, sur.fiche, sur.partie.graine, sur.gestes)) : (issue.bilan ?? null)
      poserLeJeu({ ...sur, fige: true, finie: issue.issue })
      setPouceDit('')
      if (gagnee) {
        sons.juste()
        await patienter(j, calme ? 0 : 500)
      }
      setVue({ v: 'fin', fin: issue, bilan })
      if (gagnee) {
        await dire(j, issue.etoiles === 3 ? '*Résolue*, et de la plus belle façon.' : '*Résolue*.')
        if ((issue.etoiles ?? 3) < 3 && sur.verdict?.solution && sur.info.socle === 'chemin') {
          // Une énigme écrite paie son progrès : la solution vue, ses gains s'arrêtent à sa note — il le sait avant de choisir.
          const ecrite = !sur.fiche.tiree
          const veut = await demander(j, ecrite ? 'Tu veux voir la plus courte ? Tes gains s’arrêteront à cette note.' : 'Tu veux voir la plus courte ?', [
            ['oui', 'Montre-moi'],
            ['non', ecrite ? 'Non, je la retenterai' : 'Pas la peine'],
          ])
          if (veut === 'oui') {
            // Dit au serveur avant de montrer : un envoi perdu ne lui montre rien qu'il pourrait encore se faire payer.
            if (ecrite) await api.puits.solutionVue(sur.fiche.id)
            if (j !== jeton.current) return
            await montrerLaSolution(j)
          }
        }
        // Un duel gagné par un coup soufflé : le coup est joué, pas compris — « l'indice m'a fait gagner, je n'ai rien
        // appris » (la tablée du 5 décembre 2026, quatre retours ; le choix du propriétaire du même soir). Sa stratégie
        // se dit à qui la veut, en mots, comme après la langue au chat ; une énigme écrite y fige sa note, et il le sait
        // avant de choisir. Gagné sans indice, on ne propose rien : il a trouvé seul.
        if (sur.info.socle === 'duel' && sur.moule && sur.fiche.explication?.length && rejouer(sur.moule, sur.fiche, sur.partie.graine, sur.gestes).indices > 0) {
          const ecrite = !sur.fiche.tiree
          const veut = await demander(j, ecrite ? 'Tu veux savoir pourquoi ? Tes gains s’arrêteront à cette note.' : 'Tu veux savoir pourquoi ?', [
            ['oui', 'Dis-moi'],
            ['non', ecrite ? 'Non, je la retenterai' : 'Pas la peine'],
          ])
          if (veut === 'oui') {
            // Dit au serveur avant de montrer, comme pour la plus courte : un envoi perdu ne lui montre rien qu'il pourrait encore se faire payer.
            if (ecrite) await api.puits.solutionVue(sur.fiche.id)
            if (j !== jeton.current) return
            await montrerLaSolution(j)
          }
        }
        // Une énigme à secret résolue : son pourquoi, que le serveur vient seulement de rendre, se dit à qui le veut.
        if (sur.secret && issue.revele?.length) {
          const veut = await demander(j, 'Tu veux savoir pourquoi ?', [
            ['oui', 'Dis-moi'],
            ['non', 'Pas la peine'],
          ])
          if (veut === 'oui') await montrerLaSolution(j, issue.revele)
        }
      } else {
        await dire(j, `${malheur ?? 'Soit.'} Regarde comment on la résout.`)
        await montrerLaSolution(j, issue.revele)
      }
      // Une strate franchie : le Sphinx l'annonce en revenant au puits, à la place de « Palier N » (les strates, le
      // 29 novembre 2026 au soir). Lue de la profondeur que le serveur a dite, jamais devinée ici (invariant 1).
      const franchie = gagnee && issue.chute > 0 ? strateFranchie(issue.profondeur - issue.chute, issue.profondeur) : null
      await revenir(j, origine === 'atelier' ? 'atelier' : 'margelle', franchie?.dit, issue.genreFini)
    },
    [calme, demander, dire, montrerLaSolution, patienter, poserLeJeu, revenir, sons],
  )

  /** La partie est finie d'après la règle : au serveur de le dire, en rejouant les mêmes gestes. */
  const conclure = (malheur?: string) =>
    jouer(async j => {
      for (;;) {
        let issue: IssueDesGestes | null
        try {
          issue = await envoyer()
        } catch (e) {
          // Le réseau a lâché au pire moment : rien n'est perdu, les gestes sont ici. Un toucher les renvoie.
          if (e instanceof ApiError && e.statut && e.statut < 500) throw e
          await dire(j, `${motifDe(e)} Touche pour réessayer.`, true)
          continue
        }
        if (j !== jeton.current) return
        if (issue?.fin) return montrerLaFin(j, issue.fin, malheur)
        // Le serveur ne conclut pas comme l'écran : on reprend d'où il en est, lui seul fait foi.
        const tenus = issue?.gestes ?? 0
        poserLeJeu(avant => (avant ? { ...avant, gestes: jusquAuRang(avant.gestes, tenus), envoyes: tenus, montre: null, fige: false } : avant))
        return ecrire(j, issue?.refus ?? 'Le puits ne compte pas comme toi : reprends d’ici.', true)
      }
    })

  /**
   * Un geste d'une énigme à secret : il part au serveur, qui le juge et rend la vue d'après — le téléphone n'a pas la
   * règle. Le plateau attend, figé ; la vue rendue s'applique même si le Sphinx a changé de sujet entre-temps.
   */
  const auServeur = (geste: Geste, dit?: string) =>
    jouer(async j => {
      const sur = jeuRef.current
      if (!sur?.secret || sur.fige) return
      const partie = sur.partie.id
      poserLeJeu({ ...sur, fige: true })
      let issue: IssueDesGestes
      try {
        issue = await api.puits.jouer(partie, sur.envoyes, [geste])
      } catch (e) {
        poserLeJeu(avant => (avant && avant.partie.id === partie ? { ...avant, fige: false } : avant))
        throw e
      }
      // Accepté, le geste compte : le plateau se remonte, ce qu'on tenait en main repart de rien.
      const gestes = issue.gestes > compteDe(sur.gestes) ? [...sur.gestes, geste] : sur.gestes
      poserLeJeu(avant => (avant && avant.partie.id === partie ? { ...avant, secret: issue.secret ?? avant.secret, gestes, envoyes: issue.gestes, fige: !!issue.fin } : avant))
      if (j !== jeton.current) return
      if (issue.fin) return montrerLaFin(j, issue.fin, issue.perdu)
      if (issue.refus || issue.perdu) {
        sons.faux()
        setRefuse(n => n + 1)
        return ecrire(j, issue.refus ?? issue.perdu!)
      }
      sons.lettre()
      if (dit) await ecrire(j, dit)
    })

  /**
   * Un coup du plateau — ou soufflé par le Sphinx (`indice`) : refusé, le Sphinx dit pourquoi ; joué, il s'ajoute — et la
   * règle dit si l'énigme vient de finir.
   */
  const agir = (coup: unknown, indice = false) => {
    const sur = jeuRef.current
    if (!sur || sur.fige || sur.solution) return
    if (!sur.moule) return auServeur({ coup })
    const r = apresUnCoup(sur.moule, sur.fiche, sur.partie.graine, sur.gestes, coup, indice)
    if ('refus' in r) {
      sons.faux()
      setRefuse(n => n + 1)
      return parler(r.refus)
    }
    sons.lettre()
    const partie = sur.partie.id
    const rang = r.gestes.length
    /** Toujours cette partie, au même geste : une minuterie qui sonne après un « Plus tard » ne touche à rien. */
    const encoreLa = (j: Jeu | null): j is Jeu => !!j && j.partie.id === partie && j.gestes.length === rang && !j.solution
    const suite = () => {
      // Des essais épuisés n'ensablent plus (le 30 novembre 2026) : seule la victoire conclut ici.
      if (r.gagnee) {
        poserLeJeu(avant => (encoreLa(avant) ? { ...avant, montre: r.perdue ? { etat: r.perdue.etat } : null, fige: true } : avant))
        return conclure(r.perdue?.phrase)
      }
      if (!r.perdue) {
        poserLeJeu(avant => (encoreLa(avant) ? { ...avant, montre: null, fige: false } : avant))
        // L'essai approche de sa borne : le Sphinx le dit tant qu'il reste de quoi finir, pas au coup refusé.
        if (r.bientotPlein) parler(r.bientotPlein)
        return envoyerApresUnSilence()
      }
      // Un malheur : on le voit, le Sphinx le dit, puis l'énigme repart du début — elle est déjà repartie dans la liste.
      sons.faux()
      setRefuse(n => n + 1)
      const malheur = r.perdue
      poserLeJeu(avant => (encoreLa(avant) ? { ...avant, montre: { etat: malheur.etat }, fige: true } : avant))
      // Là où elle ferait descendre, ce qu'il reste d'essais pour descendre, puis, une fois, qu'on peut chercher encore — jamais le sable.
      const reste = sur.fiche.essais != null && feraitDescendre(sur.partie) && r.rejeu.defaites <= sur.fiche.essais ? resteDit(sur.fiche.essais - r.rejeu.defaites) : ''
      // Une énigme à réussir d'une traite : sa première prise coûte la troisième étoile, et c'est le moment de le dire.
      const etoile = sur.fiche.dUneTraite && r.rejeu.defaites === 1 ? UNE_ETOILE_DE_MOINS : ''
      parler([malheur.phrase, reste, etoile].filter(Boolean).join(' '))
      window.setTimeout(() => poserLeJeu(avant => (encoreLa(avant) && avant.montre ? { ...avant, montre: null, fige: false } : avant)), calme ? 600 : 1700)
      // Un duel perdu : le plateau reparti, le Sphinx dit à quel coup la partie a tourné — sa défaite a eu le temps de se
      // lire. Seulement s'il n'a ni rejoué ni rien demandé depuis : une réplique neuve couperait sa question.
      const tournant = malheur.tournant
      const scenario = jeton.current
      if (tournant) window.setTimeout(() => scenario === jeton.current && encoreLa(jeuRef.current) && parler(tournant), calme ? 1400 : 3000)
      envoyerApresUnSilence()
    }
    // Un duel : son coup se voit d'abord, le plateau figé le temps que le Sphinx pose le sien — sa riposte est déjà dans la liste.
    if (r.avantLaRiposte) {
      poserLeJeu({ ...sur, gestes: r.gestes, montre: r.avantLaRiposte, fige: true })
      window.setTimeout(() => encoreLa(jeuRef.current) && (sons.lettre(), suite()), calme ? 150 : 650)
      return
    }
    poserLeJeu({ ...sur, gestes: r.gestes })
    suite()
  }

  const recommencer = () => {
    const sur = jeuRef.current
    if (!sur || sur.fige || sur.solution) return
    if (!sur.moule) return auServeur({ recommence: true }, 'On reprend du début.')
    const faire = () => {
      const la = jeuRef.current
      if (!la || la.fige || la.solution) return
      poserLeJeu({ ...la, gestes: [...la.gestes, { recommence: true }] })
      envoyerApresUnSilence()
      parler('On reprend du début.')
    }
    // Ce que « Recommencer » coûte se dit avant (la revue du 29 novembre 2026) : dans une pose, la troisième étoile ; dans
    // un duel commencé, la partie en cours, laissée au Sphinx. Ailleurs, rien : un chemin repart gratuitement.
    const r = rejouer(sur.moule, sur.fiche, sur.partie.graine, sur.gestes)
    const cout = r.coups === 0 ? null : sur.moule.riposte ? 'Recommencer, c’est me laisser cette partie.' : sur.moule.socle === 'pose' && r.tours === 0 ? 'Recommencer te coûtera la troisième étoile.' : null
    if (!cout) return faire()
    jouer(async j => {
      const veut = await demander(j, `${cout} Tu recommences ?`, [
        ['non', 'Non, je continue'],
        ['oui', 'Oui, du début'],
      ])
      if (veut !== 'oui') return ecrire(j, 'À toi.')
      faire()
    })
  }

  /** « Annuler » : le dernier coup d'un chemin ou d'une pose repris — un geste de plus dans la liste, que le serveur rejoue aussi. */
  const annuler = () => {
    const sur = jeuRef.current
    if (!sur?.moule || sur.fige || sur.solution) return
    const r = apresUneAnnulation(sur.moule, sur.fiche, sur.partie.graine, sur.gestes)
    if ('refus' in r) return parler(r.refus)
    sons.menu()
    poserLeJeu({ ...sur, gestes: r.gestes, montre: null })
    envoyerApresUnSilence()
  }

  /**
   * « Un indice » : le Sphinx joue le pas suivant à sa place. La première fois de la partie, il dit ce qu'il coûte — la
   * troisième étoile — et attend qu'on le veuille. Entre la langue au chat, qui montre tout et ensable l'énigme, et rien,
   * il n'y avait pas de milieu (la revue du 29 novembre 2026).
   */
  const souffler = () =>
    jouer(async j => {
      const sur = jeuRef.current
      if (!sur || sur.fige || sur.solution) return
      // Une énigme à secret : le téléphone n'a pas sa règle — le pas part au serveur, qui rend la vue de ce qu'il révèle.
      const s = sur.secret?.souffle
      if (sur.secret && s) {
        if (s.deja >= s.max) return ecrire(j, 'Je t’ai soufflé tout ce que je pouvais. La suite est à toi.')
        const mots = SOUFFLES_DITS[sur.info.cle] ?? SOUFFLES_DITS.devinette!
        if (!s.deja) {
          const veut = await demander(j, mots.question, [
            ['non', 'Non, je cherche'],
            ['oui', 'Oui, souffle-moi'],
          ])
          if (veut !== 'oui') return ecrire(j, 'À toi.')
        }
        return auServeur({ coup: { souffle: true }, indice: true }, mots.dits[Math.min(s.deja, mots.dits.length - 1)]!)
      }
      if (!sur.moule) return
      // Dans un duel, c'est un coup qu'il souffle, pas un pas — et d'une position perdue, il n'a rien à souffler.
      const duel = !!sur.moule.riposte
      if (!rejouer(sur.moule, sur.fiche, sur.partie.graine, sur.gestes).indices) {
        const veut = await demander(j, duel ? 'Je te souffle ton coup ? Ta troisième étoile s’envolera.' : 'Je te souffle le pas suivant ? Ta troisième étoile s’envolera.', [
          ['non', 'Non, je cherche'],
          ['oui', 'Oui, souffle-moi'],
        ])
        if (veut !== 'oui') return ecrire(j, 'À toi.')
      }
      // Relu après la question : on a pu jouer pendant qu'il la posait.
      const la = jeuRef.current
      if (!la?.moule || !la.verdict || la.fige || la.solution) return
      const coup = indiceDe(la.moule, la.fiche, la.verdict, rejouer(la.moule, la.fiche, la.partie.graine, la.gestes).etat)
      if (coup == null) return ecrire(j, duel ? 'D’ici, plus aucun coup ne me bat. Reprends du début.' : 'D’ici, je ne vois pas plus loin que toi. Annule quelques pas, ou recommence.')
      agir(coup, true)
      if (j === jeton.current) await ecrire(j, duel ? 'Ce coup-là. La suite est à toi.' : 'Ce pas-là. La suite est à toi.')
    })

  /** Quitter l'énigme : ce qui est joué part d'abord, puis on revient d'où l'on venait — elle attend, rien n'est perdu. */
  const quitter = () =>
    jouer(async j => {
      const origine = jeuRef.current?.partie.origine
      // Ce qui est joué part d'abord : l'énigme se reprendra où on la laisse. Un envoi perdu n'empêche pas de sortir.
      await envoyer().catch(() => {})
      if (j !== jeton.current) return
      await revenir(j, origine === 'atelier' ? 'atelier' : 'margelle', 'Prends ton temps. Mon énigme t’attendra.')
    })

  const langueAuChat = () =>
    jouer(async j => {
      const sur = jeuRef.current
      if (!sur) return
      const veut = await demander(j, 'Tu donnes ta langue au chat ?', [
        ['non', 'Je cherche encore'],
        ['oui', 'Oui, montre-moi'],
      ])
      if (veut !== 'oui') return ecrire(j, 'À toi.')
      poserLeJeu(avant => (avant ? { ...avant, fige: true } : avant))
      let issue: FinDUnePartie
      try {
        issue = await api.puits.abandonner(sur.partie.id)
      } catch (e) {
        poserLeJeu(avant => (avant ? { ...avant, fige: false } : avant))
        throw e
      }
      if (j !== jeton.current) return
      await montrerLaFin(j, issue)
    })

  /**
   * « Ma réponse était juste ? » : le serveur retrouve la réponse dans les gestes de la partie et la garde pour le QG.
   * Hors du scénario : la fin qui attend un toucher n'est pas coupée. Un refus remonte au lien, qui le dit.
   */
  const contester = async (reponse: string) => {
    const sur = jeuRef.current
    if (!sur) return
    await api.puits.contester(sur.partie.id, reponse)
    poserLeJeu(avant => (avant && avant.partie.id === sur.partie.id ? { ...avant, contestees: [...avant.contestees, reponse] } : avant))
  }

  /** Le pouce de la fin : levé, baissé, ou retiré d'un second toucher. Montré tout de suite, rendu s'il n'a pas pu partir. */
  const donnerSonPouce = async (voulu: Pouce) => {
    const sur = jeuRef.current
    if (!sur || vue.v !== 'fin' || pouceEnRoute) return
    const avant = vue.fin.pouce
    const suivant = avant === voulu ? undefined : voulu
    const poser = (pouce: Pouce | undefined) => setVue(v => (v.v === 'fin' ? { ...v, fin: { ...v.fin, pouce } } : v))
    poser(suivant)
    setPouceEnRoute(true)
    setPouceDit('')
    try {
      await api.puits.pouce(sur.partie.id, suivant ?? null)
    } catch (e) {
      poser(avant)
      setPouceDit(motifDe(e))
    } finally {
      setPouceEnRoute(false)
    }
  }

  const autresCordes = () =>
    jouer(async j => {
      setOccupe(true)
      try {
        const { cordes, inventee } = await api.puits.autresCordes()
        if (j !== jeton.current) return
        setPage(avant => ({ ...avant, cordes, inventee }))
      } finally {
        setOccupe(false)
      }
      await ecrire(j, 'D’autres cordes, alors.')
    })

  /** Les plus profonds : le Sphinx parle pendant que le classement arrive ; une panne se dit par lui, en rouge. */
  const ouvrirLesProfonds = () =>
    jouer(async j => {
      setOccupe(true)
      parler('Voyons qui est descendu le plus bas…')
      let lu: ClassementDuPuits | PuitsFerme
      try {
        lu = await api.puits.classement()
      } finally {
        setOccupe(false)
      }
      if (j !== jeton.current) return
      // Fermé entre-temps : la page rechargée dira pourquoi.
      if (estFermee(lu)) return window.location.reload()
      setClassement(lu)
      setVue({ v: 'profonds' })
      await ecrire(j, lu.lignes.length ? 'Voilà ceux qui sont descendus le plus bas.' : 'Personne n’est encore descendu. À toi d’ouvrir la voie.')
    })

  // Le retour du téléphone remonte d'un écran, comme partout dans l'application : d'une énigme à là d'où l'on venait, de
  // l'atelier au puits — et seulement du puits, il quitte la page. Sans cela, le geste du pouce en pleine énigme ramenait
  // à l'accueil. Une entrée d'historique marquée tient lieu d'écran ; le retour la consomme, et la page fait le reste.
  // Les plus profonds se remontent comme l'atelier : un écran au-dessus du puits.
  const profondeur = vue.v === 'margelle' || vue.v === 'seuil' ? 'puits' : vue.v === 'atelier' || vue.v === 'profonds' ? 'atelier' : 'enigme'
  const ouEnEstOn = useRef(profondeur)
  ouEnEstOn.current = profondeur
  const quitterAuRetour = useRef(quitter)
  quitterAuRetour.current = quitter
  useEffect(() => {
    try {
      const marquee = !!window.history.state?.[ENTREE_DU_PUITS]
      if (profondeur !== 'puits' && !marquee) window.history.pushState({ [ENTREE_DU_PUITS]: true }, '')
      // Revenu au puits par un bouton — ou rechargé sur une entrée marquée : l'entrée de trop s'en va.
      else if (profondeur === 'puits' && marquee) window.history.back()
    } catch {
      // Un historique refusé (une page enchâssée) : le retour quittera la page, comme avant.
    }
  }, [profondeur])
  useEffect(() => {
    const auRetour = () => {
      let marquee = false
      try {
        marquee = !!window.history.state?.[ENTREE_DU_PUITS]
      } catch {
        // Illisible : on fait comme si l'entrée était partie.
      }
      // Encore sur une entrée marquée, ou déjà au puits (le recul que la page vient de faire elle-même) : rien à remonter.
      if (marquee || ouEnEstOn.current === 'puits') return
      if (ouEnEstOn.current === 'atelier') jouer(j => revenir(j, 'margelle'))
      else quitterAuRetour.current()
    }
    window.addEventListener('popstate', auRetour)
    return () => window.removeEventListener('popstate', auRetour)
  }, [jouer, revenir])

  // La margelle, au bout de la présentation ou à sa place.
  const direLaMargelle = (j: number) =>
    ecrire(
      j,
      depart.enRoute.length > 1
        ? 'Te revoilà. Tes énigmes t’ont attendu.'
        : depart.enRoute.length
          ? 'Te revoilà. Ton énigme t’a attendu.'
          : depart.profondeur
            ? `Palier *${depart.profondeur}*. Trois cordes : laquelle ?`
            : 'Trois cordes. Plus l’énigme est dure, plus tu descends.',
    )
  // Commencée à une visite d'avant, la présentation se passe : lu une fois, à l'arrivée, avant qu'elle ne se retienne.
  const [seuilDejaVu] = useState(() => lireLeSeuil() === '0')
  const passerLeSeuil = () =>
    jouer(async j => {
      retenirLeSeuil('1')
      setVue({ v: 'margelle' })
      await direLaMargelle(j)
    })

  // L'arrivée : le Sphinx présente son puits une fois, puis ses trois cordes.
  useEffect(() => {
    jouer(async j => {
      if (vue.v === 'seuil') {
        retenirLeSeuil('0')
        await dire(j, 'Tu aimes les énigmes ? Alors approche.')
        await dire(j, 'Voici *mon puits*. Il n’a pas de fond.')
        // Une de chaque sorte, depuis le 5 décembre 2026 (`sorteDeCorde`) : le Sphinx le dit une fois, la margelle n'a pas la place de l'écrire.
        await dire(j, 'À chaque palier, trois cordes : une à deviner, une à déduire, une à manœuvrer.')
        await dire(j, 'Ici, on ne répond pas : on *joue*. Et rien ne presse.')
        retenirLeSeuil('1')
        setVue({ v: 'margelle' })
      }
      // Ses énigmes d'avant, créditées à cette visite (`PageDuPuits.rattrape`) : le Sphinx le dit avant ses cordes.
      if (depart.rattrape) await dire(j, ditLeRattrapage(depart.rattrape))
      await direLaMargelle(j)
    })
    // Une fois, à l'arrivée : la suite se joue par les gestes.
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // ── L'écran ──────────────────────────────────────────────────────────────

  // La boîte change de hauteur avec sa réplique : l'écran du dessus s'arrête où elle commence.
  useLayoutEffect(() => {
    const b = boite.current
    const s = scene.current
    if (!b || !s || typeof ResizeObserver !== 'function') return
    const mesurer = () => s.style.setProperty('--sx-boite-h', `${Math.round(b.getBoundingClientRect().height)}px`)
    mesurer()
    const o = new ResizeObserver(mesurer)
    o.observe(b)
    return () => o.disconnect()
  }, [])

  // Chaque écran commence en haut, le focus à son titre — sans le voler à qui joue : la salle garde le sien entre deux coups.
  useEffect(() => {
    if (haut.current) haut.current.scrollTop = 0
    haut.current?.querySelector<HTMLElement>('h1[tabindex], h2[tabindex]')?.focus({ preventScroll: true })
  }, [vue.v])

  // Un toucher hors de tout ce qui se joue : finir la réplique qui s'écrit, ou passer à la suivante.
  const avancer = () => {
    if (frappe.current) fin.current?.finir()
    else toucher.current?.()
  }
  const auToucher = (ev: MouseEvent) => {
    if ((ev.target as HTMLElement).closest('button, a, input, [role="group"], .pz-plateau')) return
    avancer()
  }
  useEffect(() => {
    const auClavier = (ev: KeyboardEvent) => {
      if (ev.key !== 'Enter' && ev.key !== ' ') return
      if ((ev.target as HTMLElement | null)?.closest?.('button, a, input, [role="group"]')) return
      if (!frappe.current && !toucher.current) return
      ev.preventDefault()
      avancer()
    }
    document.addEventListener('keydown', auClavier)
    return () => document.removeEventListener('keydown', auClavier)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const basculerLeSon = () => {
    const allume = !son
    setSon(allume)
    sonRef.current = allume
    retenirLeSon(allume)
    if (allume) {
      sons.ouvrir()
      sons.menu()
    }
  }

  // Trois allures, comme dans la maquette : le Sphinx raconte (grand), on se promène (moyen), on joue (petit, la boîte basse).
  // L'exemple d'un genre prend la place de son plateau : la même allure, la boîte basse.
  const allure = vue.v === 'seuil' || vue.v === 'recit' ? 'raconte' : vue.v === 'salle' || vue.v === 'exemple' ? 'joue' : 'promene'
  const rejeu = useMemo(() => (jeu?.moule ? rejouer(jeu.moule, jeu.fiche, jeu.partie.graine, jeu.gestes) : null), [jeu])
  // Ce que la salle montre : l'état rejoué ici — ou celui d'un malheur, le temps de le voir —, ou la vue d'un secret.
  const montre = !jeu ? null : jeu.secret ? { etat: jeu.secret.etat, compteur: jeu.secret.compteur } : jeu.moule && jeu.verdict && rejeu ? (() => {
    const etat = jeu.montre ? jeu.montre.etat : rejeu.etat
    return { etat, compteur: compteurDe(jeu.moule, jeu.fiche, jeu.verdict, { ...rejeu, etat }, feraitDescendre(jeu.partie)) }
  })() : null

  return (
    <div ref={scene} className={`sx-scene pz-scene pz-${allure}`} onClick={auToucher}>
      <div ref={haut} className={vue.v === 'seuil' || vue.v === 'recit' || vue.v === 'fin' ? 'pz-haut pz-centre' : 'pz-haut'}>
        {vue.v === 'seuil' && (
          <div className="pz-recit pz-vue">
            <p className="pz-sourcil">Seul</p>
            <h1 className="pz-titre" tabIndex={-1}>
              Le puits du Sphinx
            </h1>
            {seuilDejaVu && (
              <button type="button" className="pz-lien" onClick={passerLeSeuil}>
                Passer la présentation
              </button>
            )}
          </div>
        )}
        {vue.v === 'margelle' && (
          <Margelle
            page={page}
            occupe={occupe}
            onCorde={rang => commencer({ corde: rang })}
            onInventee={() => commencer({ invente: true })}
            onReprendre={partie => commencer({ partie })}
            onEnRoute={() =>
              jouer(async j => {
                setVue({ v: 'atelier' })
                await ecrire(j, 'Elles t’attendent en tête de mon atelier, chacune avec tes coups.')
              })
            }
            onAtelier={() =>
              jouer(async j => {
                setVue({ v: 'atelier' })
                // Dit en entrant : l'atelier fait descendre depuis le 5 décembre 2026, et rien d'autre ne l'annonce avant d'y être.
                await ecrire(j, 'Mon atelier. Chaque énigme du *Livre* trouvée vaut un palier.')
              })
            }
            onAutresCordes={autresCordes}
            onClassement={ouvrirLesProfonds}
            // Ce que le prochain palier ouvre, dit par le Sphinx, un cadeau par réplique : la margelle n'a la place que d'une ligne.
            onProchain={() =>
              jouer(async j => {
                const phrases = page.prochain ? phrasesDuProchain(page.prochain) : []
                for (const [i, phrase] of phrases.entries()) {
                  if (i < phrases.length - 1) await dire(j, phrase)
                  else await ecrire(j, phrase)
                }
              })
            }
          />
        )}
        {vue.v === 'profonds' && classement && <Profonds classement={classement} occupe={occupe} onRetour={() => jouer(j => revenir(j, 'margelle'))} />}
        {vue.v === 'atelier' && (
          <Atelier
            page={page}
            occupe={occupe}
            onEnigme={enigme => commencer({ enigme })}
            onReprendre={partie => commencer({ partie })}
            ouvrir={deplier}
            // Le niveau d'une énigme inventée est celui qu'on choisit : il tournait au gré des répliques du Sphinx.
            onTirer={(moule, niveau) => commencer({ moule, niveau })}
            // Un genre fermé touché : l'atelier mène à ses énigmes du Livre, et le Sphinx dit pourquoi — sans un mot, on
            // ne savait pas si c'était verrouillé ou cassé (la tablée du 5 décembre 2026).
            onFerme={nom => parler(ditLeGenreFerme(nom))}
            onRetour={() => jouer(j => revenir(j, 'margelle'))}
          />
        )}
        {vue.v === 'recit' && jeu && (
          <div className="pz-recit pz-vue">
            <Glyphe moule={jeu.info.cle} taille={54} />
            <p className="pz-sourcil">
              {jeu.info.nom} · {SOCLES[jeu.info.socle].nom}
            </p>
            <h2 className="pz-titre" tabIndex={-1}>
              {espacesFines(jeu.fiche.titre)}
            </h2>
            <p className="pz-source">{espacesFines(jeu.fiche.source)}</p>
            <Points niveau={jeu.fiche.niveau} />
            <button type="button" className="pz-lien" onClick={() => jouer(j => raconterPuisJouer(j, false))}>
              Passer le récit
            </button>
          </div>
        )}
        {vue.v === 'exemple' && jeu && (
          <section className="pz-exemple pz-vue">
            <p className="pz-sourcil">Un exemple</p>
            <h2 className="pz-titre" tabIndex={-1}>
              {espacesFines(jeu.info.nom)}
            </h2>
            {(() => {
              const Scene = vue.Scene
              // Une scène par pas, remontée à chacun : ce qui s'y trace repart de rien.
              return <Scene key={vue.pas} pas={vue.pas} />
            })()}
            <button type="button" className="pz-lien" onClick={() => jouer(j => raconterPuisJouer(j, false))}>
              Passer l’exemple
            </button>
          </section>
        )}
        {vue.v === 'salle' && jeu && montre && (
          <Salle
            fiche={jeu.fiche}
            cle={jeu.info.cle}
            nom={jeu.info.nom}
            etat={montre.etat}
            compteur={montre.compteur}
            fige={jeu.fige}
            solution={jeu.solution}
            rang={jeu.gestes.length}
            onAgir={agir}
            onDire={parler}
            onQuitter={quitter}
            onRecommencer={recommencer}
            onAnnuler={jeu.moule && peutAnnuler(jeu.moule) ? annuler : undefined}
            peutAnnuler={!!rejeu && rejeu.coups > 0}
            onIndice={jeu.secret?.souffle || (jeu.moule && jeu.verdict?.ok && peutSouffler(jeu.moule)) ? souffler : undefined}
            onRelire={() => jouer(j => raconterPuisJouer(j, true, true))}
            onLangueAuChat={langueAuChat}
            onPasser={passerLaSolution ?? undefined}
            // Juste après une réponse refusée : la dernière, celle que le Sphinx vient de dire fausse.
            sous={(() => {
              const derniere = refuseesDe(jeu).at(-1)
              return derniere ? <MaReponseEtaitJuste key={`${jeu.partie.id}:${derniere}`} refusees={[derniere]} contestees={jeu.contestees} onContester={contester} /> : undefined
            })()}
          />
        )}
        {vue.v === 'fin' && jeu && (
          <div className={vue.fin.issue === 'gagnee' ? 'pz-gain pz-vue' : 'pz-gain pz-de-sable pz-vue'}>
            {/* Une énigme dont la récompense est ce qu'elle cache (le dessin d'une grille) le garde à l'écran de fin. */}
            {vue.fin.issue === 'gagnee' && montre && MONTRES_A_LA_FIN.has(jeu.info.cle) && PLATEAUX[jeu.info.cle] ? (
              <div className="pz-fin-plateau" aria-hidden="true">
                {(() => {
                  const Fige = PLATEAUX[jeu.info.cle]!
                  return <Fige f={jeu.fiche} e={montre.etat} agir={() => {}} dire={() => {}} fige />
                })()}
              </div>
            ) : (
              <Glyphe moule={jeu.info.cle} taille={54} />
            )}
            {vue.fin.etoiles && <EtoilesDuPuits n={vue.fin.etoiles} grandes />}
            <h2 tabIndex={-1}>{espacesFines(jeu.fiche.titre)}</h2>
            {vue.bilan && (
              <p>
                <b>{espacesFines(vue.bilan)}</b>
              </p>
            )}
            {/* La source, deux lignes au plus (`.pz-source`) : le récit l'a montrée entière avant qu'on joue. */}
            {vue.fin.issue === 'gagnee' ? <p className="pz-source">{espacesFines(jeu.fiche.source)}</p> : <p>Elle s’ensable. Tu peux toujours la rejouer à l’atelier.</p>}
            {/* Une devinette ensablée sur une réponse qu'il croit juste : il le dit, le QG la relira. */}
            {vue.fin.issue === 'ensablee' && <MaReponseEtaitJuste key={jeu.partie.id} refusees={refuseesDe(jeu)} contestees={jeu.contestees} onContester={contester} />}
            {vue.fin.chute > 0 && (
              <p>
                <b>Tu descends de {pluriel(vue.fin.chute, 'palier')}.</b>
              </p>
            )}
            {/* Trouvée après ses essais : résolue, mais une corde ne fait descendre que dans ses essais (`peutDescendre`). */}
            {vue.fin.horsDesEssais && <p>Trouvée après tes essais : tu restes à ce palier.</p>}
            {(() => {
              // Une strate franchie se fête ici, sa carotte avec elle — un moment de la descente, pas un gain.
              const franchie = vue.fin.chute > 0 ? strateFranchie(vue.fin.profondeur - vue.fin.chute, vue.fin.profondeur) : null
              return (
                franchie && (
                  <p className="pz-strate-franchie">
                    <Carotte profondeur={vue.fin.profondeur} decorative />
                    Tu entres dans <b>{dansLaPhrase(franchie.nom)}</b>.
                  </p>
                )
              )
            })()}
            {/* Ce que le serveur dit qu'elle rapporte — rien ne s'en devine ici (invariant 1). */}
            {vue.fin.gains && (
              <ul className="pz-gains" aria-label="Ce que tu gagnes">
                {vue.fin.gains.xp > 0 && (
                  <li>
                    <b>+{vue.fin.gains.xp}</b> XP
                  </li>
                )}
                {vue.fin.gains.confettis > 0 && (
                  <li>
                    <b>+{vue.fin.gains.confettis}</b> {vue.fin.gains.confettis > 1 ? 'confettis' : 'confetti'}
                  </li>
                )}
                {vue.fin.gains.recompenses?.map(r => (
                  <li key={r.key}>
                    {r.emoji} <b>{r.title}</b>
                  </li>
                ))}
                {vue.fin.gains.eclat && (
                  <li>
                    ✨ <b>Un Éclat</b> pour ton avatar
                  </li>
                )}
              </ul>
            )}
            {/* Dédale, Œdipe : un légendaire que la descente vient d'ouvrir, fêté comme à la fin de chaque autre mode (`Ouverts.tsx`), et qu'on porte d'un toucher. */}
            {vue.fin.gains?.legendaires?.map(cle => (
              <LegendaireOuvert key={cle} cle={cle} dejaPorte={false} />
            ))}
            {/* Un Divin descendu : son nom et le récit que le serveur envoie à son seul porteur — rien ici ne sait ce qui l'a fait descendre (invariant 21). Dans la scène du Sphinx, qui garde sa nuit sous tous les thèmes : ses mots à elle, pas la carte des autres modes. */}
            {vue.fin.divins?.map(d => (
              <p key={d.key} className="pz-divin">
                <b>Un Divin est descendu sur toi : {divin(d.key)?.nom}.</b> {espacesFines(d.legende)} <a href="/profil#avatar">Le porter</a>
              </p>
            ))}
            {/* Un toucher n'importe où fait avancer le Sphinx ; le dire d'un bouton, pour qui n'a pas vu le ▼ de sa boîte (la
                revue du 29 novembre 2026). Caché le temps d'une question : ses réponses sont au-dessus de la boîte. Collé au bas
                du cadre quand la fin le dépasse (`GesteColle`) — un Divin descendu, un légendaire ouvert : il passait sous le Sphinx. */}
            {/* Le pouce, discret, à côté de « Continuer » (le souhait du propriétaire du 29 novembre 2026) : sur la même ligne,
                la fin ne grandit pas d'un pixel. */}
            {!choix && (
              <GesteColle>
                <button type="button" className="pz-bouton pz-continuer" onClick={avancer}>
                  Continuer
                </button>
                <PoucesDeLaFin pouce={vue.fin.pouce} occupe={pouceEnRoute} onPouce={voulu => void donnerSonPouce(voulu)} />
                {pouceDit && (
                  <p className="pz-avis-erreur" role="alert">
                    {espacesFines(pouceDit)}
                  </p>
                )}
              </GesteColle>
            )}
          </div>
        )}
        {vue.v === 'etapes' && jeu && (
          <section className="pz-salle pz-vue">
            <p className="pz-sourcil">La solution, pas à pas</p>
            <h2 className="pz-titre" tabIndex={-1}>
              {espacesFines(jeu.fiche.titre)}
            </h2>
            <ol className="pz-etapes">
              {vue.etapes.slice(0, vue.vues).map((etape, i) => (
                <li key={i}>{espacesFines(etape)}</li>
              ))}
            </ol>
            {/* La réponse dite, il sait si la sienne valait autant : c'est ici qu'il le voit. */}
            {jeu.finie === 'ensablee' && <MaReponseEtaitJuste key={jeu.partie.id} refusees={refuseesDe(jeu)} contestees={jeu.contestees} onContester={contester} />}
          </section>
        )}
      </div>
      {/* À chaque refus il secoue la tête : deux classes jumelles, l'une après l'autre, font repartir l'animation sans le repeindre. */}
      <div className={refuse === 0 ? 'pz-perche' : refuse % 2 ? 'pz-perche pz-non-a' : 'pz-perche pz-non-b'}>
        <SphinxCouche />
      </div>
      {choix && (
        <div className="sx-choix" role="group" aria-label="Ta réponse">
          {choix.map(([valeur, libelle]) => (
            <button key={valeur} type="button" onClick={() => choisir.current?.(valeur)}>
              {libelle}
            </button>
          ))}
        </div>
      )}
      <BoiteDuSphinx
        replique={replique}
        calme={calme}
        attend={attend}
        son={son}
        onSon={basculerLeSon}
        onFini={() => frappe.current?.finie()}
        fin={fin}
        bip={sons.bip}
        refBoite={boite}
        // Un vrai bouton à l'attente : le ▼ seul ne disait pas qu'il fallait toucher la boîte, et le lecteur d'écran n'avait
        // rien à toucher. Le clic sur la scène ignore les boutons (`auToucher`) : il avance lui-même.
        onSuite={avancer}
      />
    </div>
  )
}
