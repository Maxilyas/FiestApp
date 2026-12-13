import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type MouseEvent, type ReactNode, type SyntheticEvent } from 'react'
import { Glossaire } from '../components/Glossaire'
import { api, auReveil, currentMe, motifDe } from '../api'
import { Patience } from '../annonce'
import { Niveau } from '../components/Niveau'
import { Laurier } from '../components/Laurier'
import { Icon, type IconName } from '../components/Icon'
import { IdentiteLigne } from '../components/Identite'
import { BoutonDesAmis, lesAmis } from '../components/FeuilleDesAmisADemande'
import { LogeEnChemin } from '../components/LogeTete'
import { GrosBouton, MenuBarre, PieceTete, type Piece } from '../components/Pieces'
import { ProfilForm } from '../components/ProfilForm'
import { tronquer } from '../../../shared/avatars'
import { pageDeRetour } from '../../../shared/securite'
import { origineDeLAccueil } from '../../../shared/origines'
import type { TenueGardee } from '../../../shared/tenues'
import type { ProfilDAccueil, PublicProfileDetail } from '../../../shared/profil'
// Le type seul : les règles de la loge viennent avec ses panneaux, à la demande.
import type { PieceDeLaLoge } from '../../../shared/loge'
import { nouveautesAPorter, premierePieceNeuve, type VusDeLaLoge } from '../../../shared/piecesDeLaLoge'
import { retenirLeCompte, useNouveautesDuMenu } from '../nouveautes'
import { FormulaireSoiree } from '../components/Rejoindre'
import { annonceDuChoix, type ChoixDuProfil, type GardeDeLaLoge } from '../components/choix'
import { aLaDemande, useALaDemande } from '../aLaDemande'
import { espacesFines, formatNumber, rang } from '../format'
import { hautFait } from '../../../shared/hautsfaits'
import { route } from '../routes'
import { derniereSoireeGardee } from '../state'
import { Lendemain } from '../components/Lendemain'
import { AccueilJouer, AnnoncesDeLAdministrateur, BanniereDuResultat, JAnime, annoncesPasVues } from '../components/AccueilDesRoles'
import { arriveeAJouer, lArrivee } from '../arrivee'
import { sonAvatar } from '../../../shared/sonAvatar'
import { sceauVisible } from '../../../shared/profil'
import { Installer } from '../components/Installer'
import type { PublicSpace } from '../../../shared/space'
import { porterTheme } from '../themeJoueur'
import { porterGerbe } from '../gerbe'
import { abonnerNiche, nicheActuelle, porterNiche } from '../niche'
import { laNiche } from '../components/NicheHost'
import { relireLesMissions, useMissionsDuJour } from '../missions'
import { ceQueMontreLeSphinx, leSphinx, type SphinxIci } from '../sphinx'
import { boutonsDesPages, cabinetIci } from '../maintenance'
import { AfficheDeLaNouveaute, PastilleNouveau } from '../components/AfficheDeLaNouveaute'
import { BandeauDuGrandPrix, FeteDuGrandPrix, feteVue } from '../components/GrandPrix'
import { BandeauDeLInvasion, EpingleDeLInvasion } from '../components/BandeauDeLInvasion'
import { ceQueMontreLAccueil, type PageALAffiche } from '../../../shared/affiches'
import { estUnePageEnMaintenance } from '../../../shared/maintenance'
import { TITRE_DES_COLLECTIONNEURS } from '../titres'

const ETAPE_REJOINDRE = 'fiestappRejoindre'

/** Ce qu'est l'application, en une ligne : l'onglet de l'accueil, sa marque, et son titre sans profil. */
const MARQUE = 'FiestApp · le quiz de soirée'

/**
 * Les écrans du profil — « Mon avatar », « Ma collection »… —, à la demande :
 * ils portent les dessins de tous les médaillons, et l'accueil anonyme —
 * « Me connecter », « Rejoindre une soirée » — les téléchargeait avec lui,
 * 21 Ko et 179 ms de plus en 4G. Ils partent dès le chargement de la page du
 * profil — le compte de sa collection, ses écrans — et de la boutique (plus
 * bas).
 */
const panneaux = aLaDemande(() => import('../components/PanneauxDuProfil'))

/** Sa carte entière, comme la salle la voit, au toucher de sa ligne : rien ne la télécharge avant. */
const carteJoueur = aLaDemande(() => import('../components/CarteJoueur'))

/**
 * « Mon compagnon », chez lui — son jardin, ses envies, la cueillette, son
 * cadeau —, à la demande : ses dessins et son jeu ne servent qu'à son écran,
 * et ne partent que quand il s'ouvre — la page du profil n'en montre rien.
 */
const chezLui = aLaDemande(() => import('../components/MonCompagnon'))

/**
 * Le haut de l'accueil d'un profil — « À la une », les missions du jour —, à
 * la demande : l'accueil anonyme, qui partage la page, n'en télécharge rien.
 * Il part dès que le profil est lu (`relire`), ses missions avec la page
 * (`DEPART.missions`) : sa place est gardée en attendant, rien ne saute sous
 * le doigt.
 */
const hautDeLAccueil = aLaDemande(() => import('../components/HautDeLAccueil'))

/**
 * L'accueil (`/`), le profil (`/profil`) et la boutique (`/boutique`) : une
 * même page, qui lit son adresse (`VUE`), et la barre du menu dessous.
 *
 * Demander « quelle soirée ? » avant de savoir qui est là n'avait aucun sens
 * pour celui qui revient : il a un profil, et souvent un salon à ouvrir. On
 * se connecte donc d'abord, et c'est d'ici qu'on part — en gros boutons. Le
 * chemin anonyme n'est pas refermé pour autant : « Rejoindre une soirée » a
 * le format de « Me connecter » et se voit sans défiler, exactement comme à
 * l'entrée d'une soirée.
 *
 * Rien de ce que cette page montre ne change quoi que ce soit au déroulé
 * d'une partie.
 */
export function ProfilApp() {
  // L'accueil lit son en-tête (`ProfilDAccueil`) ; le profil et la boutique, le détail.
  const [profil, setProfil] = useState<PublicProfileDetail | ProfilDAccueil | null>(null)
  /** La soirée que ce profil anime, s'il en anime une. */
  const [espace, setEspace] = useState<PublicSpace | null>(null)
  const [chargement, setChargement] = useState(true)
  /** La première lecture attend le réveil du serveur (`lireAuDepart`) : la page le dit. */
  const [reveil, setReveil] = useState(false)
  /** Pourquoi la première lecture a renoncé : la page le dit, avec de quoi réessayer (`AvantLeProfil`). */
  const [panne, setPanne] = useState('')
  const [erreur, setErreur] = useState('')
  const [busy, setBusy] = useState(false)
  const enregistrement = useRef(false)
  /** Ce que le dernier choix a changé, dit au lecteur d'écran. */
  const [annonce, setAnnonce] = useState('')
  /** L'échappée : « quelle soirée ? », à un geste d'ici. */
  // Une étape de l'accueil, avec son entrée d'historique : le retour du
  // navigateur y ramène à l'accueil au lieu de quitter l'application.
  const [rejoindre, setRejoint] = useState(() => history.state?.[ETAPE_REJOINDRE] === true)
  const setRejoindre = (ouvrir: boolean) => {
    if (ouvrir) {
      history.pushState({ [ETAPE_REJOINDRE]: true }, '')
      setRejoint(true)
    } else if (history.state?.[ETAPE_REJOINDRE]) history.back()
    else setRejoint(false)
  }
  useEffect(() => {
    const auRetour = () => setRejoint(history.state?.[ETAPE_REJOINDRE] === true)
    window.addEventListener('popstate', auRetour)
    return () => window.removeEventListener('popstate', auRetour)
  }, [])
  /**
   * La soirée dont une session d'animateur est ouverte sur ce navigateur,
   * profil rattaché ou non. L'animateur qui n'a pas relié de profil n'avait
   * ici aucune porte, et ses identifiants de compte y étaient « incorrects ».
   */
  const [console_, setConsole] = useState<PublicSpace | null>(null)
  /** Les soirées en cours où ce profil joue déjà : on y revient d'un toucher. */
  const [enCours, setEnCours] = useState<{ nom: string; slug: string }[]>([])
  /**
   * Les affiches rangées d'ici par « Plus tard », le temps de la page : elles
   * se taisent tout de suite, sans attendre que le serveur l'ait écrit — ni
   * le relu de l'accueil.
   */
  const [affichesRangees, setAffichesRangees] = useState<ReadonlySet<string>>(() => new Set())
  // La carte de la fêtée rangée pendant la visite : le stockage la retient aussi, sous try/catch (`feteVue`).
  const [feteRangee, setFeteRangee] = useState(false)
  /** « Créer mon profil » depuis une fin de soirée : la création, préremplie. */
  const [creation] = useState(lireCreation)
  /** Où aller une fois connecté : le quiz du jour qu'un ami a envoyé (`?next=/jour`). */
  const [suite] = useState(lireSuite)
  const [gardee] = useState(derniereSoireeGardee)
  /** Sa carte entière, ouverte de sa ligne en tête de l'accueil et du profil — ou de la carte de la loge, avant ses panneaux. */
  const [carteOuverte, setCarteOuverte] = useState(false)
  const laCarte = useALaDemande(carteJoueur, carteOuverte)
  const ouvrirLaCarte = () => setCarteOuverte(true)
  /** « Tes confettis », ouverte en touchant son solde, en tête de la boutique. */
  const [confettis, setConfettis] = useState(false)
  /** L'écran ouvert depuis un bouton du profil (`/profil#collection`), ou ses boutons. */
  const [ecran, setEcranOuvert] = useState<EcranDuProfil | null>(lireEcran)
  /** L'écran montré, pour le retour du navigateur, qu'on écoute une fois pour toutes. */
  const ecranMontre = useRef(ecran)
  ecranMontre.current = ecran
  /**
   * La loge, tant qu'elle est là : de quoi lui demander avant de la quitter
   * sur un essai pas porté (`GardeDeLaLoge`) — elle s'y pose elle-même.
   */
  const gardeDeLaLoge = useRef<GardeDeLaLoge | null>(null)
  /** L'entrée de la loge dans l'historique, retenue à chaque pièce : le retour qui la quittait y revient si l'on reste. */
  const entreeDeLaLoge = useRef<{ etat: unknown; adresse: string } | null>(null)
  useEffect(() => {
    if (dansLaLoge(ecran)) entreeDeLaLoge.current = { etat: history.state, adresse: window.location.href }
  }, [ecran])
  /**
   * Partir d'un écran. De la loge, sur un essai pas porté, après sa réponse :
   * « Porter », « Partir sans » ou « Rester » — l'essai se perdait en silence.
   */
  const quitter = (partir: () => void) => {
    const garde = gardeDeLaLoge.current
    if (!dansLaLoge(ecran) || !garde?.enCours()) return partir()
    void garde.demander().then(ok => {
      if (ok) partir()
    })
  }
  /**
   * Le contenu des écrans du profil et de la boutique, dès que le profil est
   * connu — pas sur l'accueil, qui n'en montre rien : il les fait venir en
   * fond, une fois montré (`precharger`, plus bas).
   */
  const lesPanneaux = useALaDemande(panneaux, !!profil && VUE !== 'accueil')
  /**
   * Ouvrir un écran pose son adresse dans l'historique — une ligne de la
   * collection a la sienne (`#collection-themes`) —, avec l'écran d'où l'on
   * vient : le retour du navigateur y ramène, pas hors du profil. Et chaque
   * écran commence en haut, comme une page qu'on ouvre.
   */
  const ouvrir = (e: EcranDuProfil, adresse: string = e, requete: string = window.location.search) => {
    history.pushState({ ...history.state, [DEPUIS]: lireEcran() }, '', `${window.location.pathname}${requete}#${adresse}`)
    setEcranOuvert(e)
    window.scrollTo(0, 0)
  }
  /**
   * « ← » en tête d'un écran : d'un cran quand on l'a ouvert d'ici — des
   * tuiles, ou d'un autre écran (« Mon thème » mène à la collection) —,
   * comme le retour du navigateur. Ouvert d'un lien ou d'un favori, on
   * remplace l'adresse par les tuiles : jamais d'entrée en double, et le
   * retour ne sort pas du profil.
   */
  const revenir = () => {
    if (history.state?.[DEPUIS] !== undefined) return history.back()
    history.replaceState(history.state, '', `${window.location.pathname}${window.location.search}`)
    setEcranOuvert(null)
    window.scrollTo(0, 0)
  }
  /**
   * Un lien d'un écran vers un autre (`#avatar`, `#collection-themes`) passe
   * par `ouvrir` : son entrée d'historique retient d'où l'on vient. Laissé au
   * navigateur, il changeait l'adresse sans rien retenir, et « ← » ramenait
   * aux tuiles au lieu de l'écran qu'on quittait. « Essayer », dans une fiche
   * de la collection (`?essayer=or#fond`), de même : l'essai voyage dans
   * l'adresse, que la loge lit en s'ouvrant — laissé au navigateur, il
   * rechargeait toute la page.
   */
  const suivreUnLien = (e: MouseEvent<HTMLElement>) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    const lien = (e.target as Element).closest?.('a[href^="#"], a[href^="?essayer="]')?.getAttribute('href')
    const diese = lien ? lien.indexOf('#') : -1
    const adresse = lien && diese >= 0 ? lien.slice(diese + 1) : ''
    const cible = adresse ? ecranDe(adresse) : null
    if (!lien || !cible) return
    e.preventDefault()
    const aller = () => ouvrir(cible, adresse, lien.startsWith('?') ? lien.slice(0, diese) : window.location.search)
    // Vers une autre pièce, la loge reste, l'essai avec ; ailleurs — la collection —, elle demande d'abord.
    if (dansLaLoge(cible)) aller()
    else quitter(aller)
  }
  /**
   * Un lien de la loge vers une autre page — le menu, la boutique : sur un
   * essai pas porté, elle demande d'abord, puis la page part. Ceux vers un
   * écran du profil passent par `suivreUnLien`, qui demande de même.
   */
  const surLaLoge = (e: MouseEvent<HTMLElement>) => {
    suivreUnLien(e)
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    const lien = (e.target as Element).closest?.('a[href]')
    if (!(lien instanceof HTMLAnchorElement) || lien.target || /^[#?]/.test(lien.getAttribute('href') ?? '') || !gardeDeLaLoge.current?.enCours()) return
    e.preventDefault()
    quitter(() => window.location.assign(lien.href))
  }
  useEffect(() => {
    let enQuestion = false
    const auRetour = () => {
      // Déjà en train de demander : un second retour passe, la réponse dira où l'on reste.
      if (enQuestion) return
      const suivant = lireEcran()
      const garde = gardeDeLaLoge.current
      // Le retour du navigateur quitte la loge sur un essai pas porté : elle
      // reste à l'écran le temps de demander ; on reste, son entrée revient.
      if (dansLaLoge(ecranMontre.current) && !dansLaLoge(suivant) && garde?.enCours()) {
        enQuestion = true
        const entree = entreeDeLaLoge.current
        void garde.demander().then(partir => {
          enQuestion = false
          if (partir) setEcranOuvert(lireEcran())
          else if (entree) history.pushState(entree.etat, '', entree.adresse)
        })
        return
      }
      setEcranOuvert(suivant)
    }
    window.addEventListener('popstate', auRetour)
    return () => window.removeEventListener('popstate', auRetour)
  }, [])
  /**
   * Passer d'une pièce à l'autre, dans la loge : l'adresse suit (`#titre`),
   * sans entrée d'historique — le retour quitte la loge, comme on y est
   * entré, au lieu de repasser par chaque pièce touchée.
   */
  const changerDePiece = (piece: PieceDeLaLoge) => {
    history.replaceState(history.state, '', `${window.location.pathname}${window.location.search}#${piece}`)
    setEcranOuvert(piece)
  }
  // La première fois qu'un profil paraît, ce qu'il porte se retient vu : la
  // prochaine nouveauté aura sa pastille sur « Profil », « M'habiller » et sa
  // pièce de la loge — même s'il passe par la boutique d'abord.
  const profilDetaille = profil && 'hautsFaits' in profil ? profil : null
  /** Ce qu'il vient de voir dans sa loge : la page le garde, et ses pastilles se recomptent. */
  const retenirLesVusDeLaLoge = (vus: VusDeLaLoge) => setProfil(p => (p && 'hautsFaits' in p ? { ...p, vusDeLaLoge: vus } : p))
  // Ses tenues, gardées, renommées, retirées dans la loge : le serveur rend la liste entière, la page la garde.
  const retenirLesTenues = (tenues: TenueGardee[]) => setProfil(p => (p && 'hautsFaits' in p ? { ...p, tenues } : p))
  useEffect(() => {
    if (profilDetaille && lesPanneaux && lesPanneaux !== 'perdu') lesPanneaux.retenirLesPremiersVus(profilDetaille, retenirLesVusDeLaLoge)
  }, [profilDetaille?.id, lesPanneaux])
  // Ce que la loge a de neuf, recompté sur le détail dès que ses règles sont là ;
  // l'onglet le garde, et l'accueil ou le compte le montrent en attendant le serveur.
  const lesRegles = lesPanneaux && lesPanneaux !== 'perdu' ? lesPanneaux : null
  const nouveautesDuDetail = profilDetaille && lesRegles ? lesRegles.nouveautesDuProfil(profilDetaille) : null
  useEffect(() => {
    if (nouveautesDuDetail) retenirLeCompte(nouveautesDuDetail.nouveautes)
  }, [nouveautesDuDetail?.nouveautes])

  // L'accueil ne lit que son en-tête, sa série et son solde : le détail —
  // historique, hauts faits, titres des soirées — coûtait quatre ou cinq
  // allers-retours à la base, l'un après l'autre, pour une ligne.
  const relire = ({ missionsDemandees = false } = {}) =>
    (VUE === 'accueil' ? api.joueur.moiAccueil() : api.joueur.moi()).then(r => {
      if (r.profile && VUE !== 'accueil') void panneaux.charger().catch(() => {})
      // Le haut de l'accueil et ses missions, ensemble : ni l'un n'attend l'autre, ni l'un et l'autre la page.
      if (r.profile && VUE === 'accueil') {
        void hautDeLAccueil.charger().catch(() => {})
        if (!missionsDemandees) void relireLesMissions().catch(() => {})
      }
      setProfil(r.profile)
      setEspace(r.espace)
      setEnCours(r.enCours ?? [])
    })

  /**
   * La première lecture de la page, celle qui dit qui est là — en attendant le
   * réveil du serveur au besoin (`auReveil`, deux minutes au plus). Au réveil
   * du 6 novembre 2026, le profil a mis 27,8 s à revenir
   * (`retours/2026-11-06/stabilite-des-joueurs.md`), et le client renonce à
   * vingt : l'accueil prenait ce renoncement pour « pas de profil », et
   * montrait à son animateur les trois gros boutons d'un invité, « J'anime »
   * au-dessus — sa console, lue en mémoire, avait répondu à temps (le retour
   * du propriétaire du 6 novembre 2026). Rien ne relisait le profil ensuite :
   * l'accueil normal n'arrivait qu'au rechargement. Seul le serveur dit qu'il
   * n'y a pas de profil (`profile: null`) ; un échec se dit, et se réessaie.
   */
  const lireAuDepart = () => {
    setReveil(false)
    setPanne('')
    auReveil(() => relire({ missionsDemandees: VUE === 'accueil' }), { surAttente: () => setReveil(true) }).then(
      () => setChargement(false),
      (e: unknown) => setPanne(motifDe(e)),
    )
  }

  useEffect(() => {
    // L'onglet de l'accueil dit ce qu'est l'application ; celui de `/profil`,
    // ce qu'on y regarde.
    document.title = VUE === 'accueil' ? MARQUE : VUE === 'boutique' ? 'La boutique · FiestApp' : 'Mon profil · FiestApp'
    currentMe().then(m => setConsole(m?.space ?? null))
    // Ses missions sont parties avec la page (`donneesDeDepart`), comme son
    // profil : demandées ici, par tout visiteur — un invité reçoit un refus —,
    // jamais après une connexion, qui lirait le refus préchargé. Demandées une
    // fois l'accueil lu, elles arrivaient un aller-retour après lui.
    if (VUE === 'accueil') void relireLesMissions().catch(() => {})
    lireAuDepart()
  }, [])

  // Le thème de son profil habille sa page, une fois le profil lu : celui
  // retenu au démarrage attend le verdict. Sans profil, Velours.
  useEffect(() => {
    if (!chargement) void porterTheme(profil?.theme, profil?.camp)
  }, [chargement, profil?.theme, profil?.camp])
  // Sa gerbe aussi : choisie ici, elle éclate à sa prochaine bonne réponse.
  useEffect(() => {
    if (!chargement) porterGerbe(profil?.gerbe)
  }, [chargement, profil?.gerbe])
  // Et la niche de son compagnon : adopté ou installé à la boutique, il y entre tout de suite.
  const niche = profil?.niche
  const sienDeLaNiche = profil?.compagnons?.find(c => c.compagnon === niche)
  useEffect(() => {
    if (!chargement) porterNiche(niche && sienDeLaNiche ? { niche, compagnons: [sienDeLaNiche] } : null)
  }, [chargement, niche, sienDeLaNiche?.rang, sienDeLaNiche?.montree, sienDeLaNiche?.nom, sienDeLaNiche?.eclat, sienDeLaNiche?.paliers, JSON.stringify(sienDeLaNiche?.ornements)]) // eslint-disable-line react-hooks/exhaustive-deps
  // La niche telle qu'elle se montre — sa page ou sa fiche, au coin, la
  // changent sans que la page ne relise le profil —, et son code, celui de la
  // niche au coin de la page : le bouton « Mon compagnon » et son écran le
  // partagent (`laNiche`), l'accueil anonyme n'en télécharge rien.
  const nicheIci = useSyncExternalStore(abonnerNiche, nicheActuelle, () => null)
  const leCodeDeLaNiche = useALaDemande(laNiche, !!nicheIci && VUE === 'profil')
  const codeDeLaNiche = leCodeDeLaNiche && leCodeDeLaNiche !== 'perdu' ? leCodeDeLaNiche : null
  // Son écran, chez lui, seulement quand on l'ouvre : la page du profil n'en montre rien.
  const leCodeDeChezLui = useALaDemande(chezLui, VUE === 'profil' && ecran === 'compagnon')
  const codeDeChezLui = leCodeDeChezLui && leCodeDeChezLui !== 'perdu' ? leCodeDeChezLui : null

  // L'accueil affiché, le code du quiz du jour, de la campagne et des duels
  // vient en fond : toucher leur bouton ouvre la page sans le télécharger d'abord.
  // Pour un profil seulement — l'invité anonyme n'y a pas accès. Les écrans
  // du profil aussi, que « Profil », au menu, trouvera là : demandés dès le
  // profil lu, leurs douze morceaux passaient devant le premier écran de
  // l'accueil, qui n'en montre rien (mesuré le 11 octobre 2026 :
  // `PanneauxDuProfil`, 21 ko, arrivait juste avant lui). La feuille des amis
  // et sa carte de même : « Amis » ou sa ligne, touchés, les ouvrent tout de
  // suite — les écrans du profil n'apportent pas la carte : la loge aussi ne
  // la fait venir qu'au toucher.
  const aUnProfil = !!profil
  // L'accueil ne lit pas le détail : sa barre demande au serveur ce qui est neuf, une fois l'accueil montré.
  const compteDuMenu = useNouveautesDuMenu(VUE === 'accueil' && aUnProfil)
  const leHaut = useALaDemande(hautDeLAccueil, VUE === 'accueil' && aUnProfil)
  // Le Sphinx de l'accueil : ses missions disent s'il passe (`MissionsDuJour.sphinx`), sans un aller-retour de plus.
  // Il ne vient — son code, sa feuille, sa police, ses images — que s'il passe ; il surgit, sauf quand une soirée attend
  // qu'on y revienne : il s'épingle alors seulement. Ce que la visite devient ensuite se garde ici (`sphinxIci`).
  const lesMissions = useMissionsDuJour(false)
  const [sphinxIci, setSphinxIci] = useState<SphinxIci | null>(null)
  const [sphinxTouche, setSphinxTouche] = useState(false)
  const leSphinxDit = ceQueMontreLeSphinx(sphinxIci ?? (lesMissions && lesMissions !== 'perdu' ? lesMissions.sphinx : undefined), enCours.length)
  const leCodeDuSphinx = useALaDemande(leSphinx, VUE === 'accueil' && aUnProfil && (leSphinxDit.surgit || leSphinxDit.epingle))
  const codeDuSphinx = leCodeDuSphinx && leCodeDuSphinx !== 'perdu' ? leCodeDuSphinx : null
  // L'arrivée des Amnésiens : une fois par saison et par profil, sur l'accueil au repos (`arriveeAJouer`). Décidée une
  // fois par page, ses missions lues — elles disent si le Sphinx passe —, puis tenue : ce qui arrive ensuite (une annonce
  // retenue vue, le Sphinx rangé) ne la fait ni partir ni venir. Son code et ses images ne partent que si elle se joue.
  const [arrivee, setArrivee] = useState<'attend' | 'joue' | 'finie'>('attend')
  useEffect(() => {
    if (arrivee !== 'attend' || VUE !== 'accueil' || chargement || !profil || lesMissions === null) return
    const invasion = 'invasion' in profil ? profil.invasion : undefined
    const gp = 'grandPrix' in profil ? profil.grandPrix : undefined
    const joue = arriveeAJouer({
      invasion,
      epingle: !!invasion && pageOuverte('campagne', boutonsDesPages()),
      soireesEnCours: enCours.length,
      missionsLues: true,
      sphinx: leSphinxDit.surgit || sphinxTouche,
      fete: !!gp?.fete && !feteVue(gp.id) && !feteRangee,
      annonces: annoncesPasVues(profil.id, ('annonces' in profil ? profil.annonces : undefined) ?? []).length,
      fenetre: carteOuverte || rejoindre,
    })
    setArrivee(joue ? 'joue' : 'finie')
  }, [arrivee, chargement, profil, lesMissions]) // eslint-disable-line react-hooks/exhaustive-deps
  const leCodeDeLArrivee = useALaDemande(lArrivee, arrivee === 'joue')
  const codeDeLArrivee = leCodeDeLArrivee && leCodeDeLArrivee !== 'perdu' ? leCodeDeLArrivee : null
  useEffect(() => {
    if (VUE !== 'accueil' || !aUnProfil) return
    const precharger = () => {
      void import('./CampagneApp').catch(() => {})
      void import('./Duels').catch(() => {})
      void import('./JourApp').catch(() => {})
      // Le Cabinet, là où le serveur l'ouvre : son bouton ouvre la page sans la télécharger d'abord.
      if (cabinetIci()) void import('./CabinetApp').catch(() => {})
      void panneaux.charger().catch(() => {})
      void lesAmis.charger().catch(() => {})
      void carteJoueur.charger().catch(() => {})
    }
    const attente = window as Window & { requestIdleCallback?: (f: () => void) => number }
    if (attente.requestIdleCallback) attente.requestIdleCallback(precharger)
    else setTimeout(precharger, 1500)
  }, [aUnProfil])

  /** Enregistre ce que la loge porte — une pièce, ou tout un essai d'un coup — : vrai s'il a pris. */
  const enregistrer = async (patch: ChoixDuProfil): Promise<boolean> => {
    // Un second toucher pendant l'enregistrement est ignoré ici, plutôt que
    // de désactiver chaque case : désactivée, la case touchée perdait le
    // focus, qui tombait sur la page — et le lecteur d'écran n'entendait rien.
    if (enregistrement.current) return false
    enregistrement.current = true
    setBusy(true)
    setErreur('')
    setAnnonce('')
    try {
      // La route d'écriture rend le profil léger ; l'étagère et l'historique
      // n'ont pas bougé, on les garde plutôt que de tout redemander. Le fond
      // de carte n'y est pas : accepté, c'est celui qu'on vient d'envoyer.
      // Ses tenues reviennent avec : celle qu'il réglait a pu suivre ce qu'il porte.
      const { profile, tenues } = await api.joueur.enregistrer(patch)
      setProfil(p => (p ? { ...p, ...profile, ...(patch.fond !== undefined && { fond: patch.fond }), ...(tenues && { tenues }) } : p))
      setAnnonce(annonceDuChoix(patch))
      return true
    } catch (e) {
      setErreur((e as Error).message)
      return false
    } finally {
      enregistrement.current = false
      setBusy(false)
    }
  }

  /**
   * Acheter un thème : le serveur compte, achète, et le fait porter si on le
   * veut. Le solde affiché est celui qu'il rend — jamais une soustraction
   * faite ici, qu'un autre onglet aurait pu fausser. Rend le motif d'un
   * refus, que la boutique montre là où l'on a touché.
   */
  const acheter = async (cle: string, porter: boolean): Promise<string | null> => {
    if (enregistrement.current) return null
    enregistrement.current = true
    setBusy(true)
    setAnnonce('')
    try {
      const { profile, boutique } = await api.joueur.acheterTheme(cle, porter)
      setProfil(p => (p ? { ...p, ...profile, boutique } : p))
      // Gardé pour plus tard, la boutique le dit elle-même, là où l'on a touché.
      if (porter) setAnnonce(annonceDuChoix({ theme: cle }))
      return null
    } catch (e) {
      return motifDe(e)
    } finally {
      enregistrement.current = false
      setBusy(false)
    }
  }

  /** Adopter un compagnon : le serveur compte, adopte, et l'installe dans sa niche si on le veut — la boutique le dit, là où l'on a touché. */
  const acheterCompagnon = async (cle: string, installer: boolean): Promise<string | null> => {
    if (enregistrement.current) return null
    enregistrement.current = true
    setBusy(true)
    setAnnonce('')
    try {
      const { profile, boutique } = await api.joueur.acheterCompagnon(cle, installer)
      setProfil(p => (p ? { ...p, ...profile, boutique } : p))
      return null
    } catch (e) {
      return motifDe(e)
    } finally {
      enregistrement.current = false
      setBusy(false)
    }
  }

  /** Acheter un fond des savoirs : le serveur rend ses fonds relus, le nouveau compris — la loge le propose sans recharger. */
  const acheterMotif = async (cle: string, porter: boolean): Promise<string | null> => {
    if (enregistrement.current) return null
    enregistrement.current = true
    setBusy(true)
    setAnnonce('')
    try {
      const { profile, boutique, motifChoisi, motifs } = await api.joueur.acheterMotif(cle, porter)
      setProfil(p => (p ? { ...p, ...profile, boutique, motifChoisi, motifs } : p))
      return null
    } catch (e) {
      return motifDe(e)
    } finally {
      enregistrement.current = false
      setBusy(false)
    }
  }
  const acheterFond = async (cle: string, porter: boolean): Promise<string | null> => {
    if (enregistrement.current) return null
    enregistrement.current = true
    setBusy(true)
    setAnnonce('')
    try {
      const { profile, boutique, fond, fonds } = await api.joueur.acheterFond(cle, porter)
      setProfil(p => (p ? { ...p, ...profile, boutique, fond, fonds } : p))
      return null
    } catch (e) {
      return motifDe(e)
    } finally {
      enregistrement.current = false
      setBusy(false)
    }
  }

  // Le lendemain, l'accueil ne connaissait aucune soirée jouée : il fallait
  // taper `/<espace>/bilan`. La dernière gardée sur ce téléphone, tous
  // espaces confondus — rien ne quitte le téléphone —, en une ligne sous
  // « Rejoindre une soirée », qui reste visible sans défiler.
  const lendemain = gardee && <Lendemain gardee={gardee} titre />

  if (rejoindre) return <FormulaireSoiree onCancel={() => setRejoindre(false)} />

  // Avant la réponse du serveur, jamais l'accueil d'un invité : l'attente, le réveil, ou l'échec qui se réessaie.
  if (chargement) return <AvantLeProfil reveil={reveil} panne={panne} onReessayer={lireAuDepart} onRejoindre={() => setRejoindre(true)} />

  if (!profil) {
    // Le formulaire ne rend que le profil léger : on redemande le détail, qui
    // seul porte l'étagère et l'historique.
    //
    // L'échappée a le même format que « Me connecter » : personne n'est
    // obligé d'avoir un profil pour entrer dans une soirée, et cet écran-là
    // ne doit jamais le laisser croire.
    return (
      <ProfilForm
        // Le titre de la page, pour l'oreille, à chaque écran du formulaire : la marque le porte à l'œil, au choix seulement.
        titreDeLaPage={MARQUE}
        // Et l'onglet, qui suit l'écran : le formulaire est toute la page.
        ongletParEcran
        marque={
          <>
            {/* Dite par le titre caché du formulaire : elle ne se redit pas à l'oreille. Restée un paragraphe : en `h1`,
                la feuille lui aurait donné la serif et la graisse des titres, et elle aurait changé à l'écran. */}
            <p className="accueil-marque" aria-hidden="true">{MARQUE}</p>
            {/* Une console ouverte ici sans profil : c'est l'accueil d'un
                animateur, et ce qu'il y cherche vient d'abord. L'invité, lui,
                n'en a pas — rien ne bouge au-dessus de « Me connecter ». */}
            {console_ && <JAnime espace={console_} />}
          </>
        }
        aideErreur={
          // La même phrase pour tout refus : dire « c'est un identifiant
          // d'animateur » apprendrait à n'importe qui quels comptes existent.
          // Une console ouverte met « Animer « … » » en bas, pas cette porte.
          // Un compte d'animateur d'avant que la migration n'a pas pu rattacher
          // (son identifiant était pris) garde sa porte, à côté.
          !console_ && (
            <p className="muted small">
              Un ancien compte d’animateur ?{' '}
              <a className="link-inline" href="/connexion?next=/compte">
                Connecte-toi ici
              </a>
            </p>
          )
        }
        creer={!!creation}
        prefill={creation ?? undefined}
        // D'où il naît, que le QG compte : la page qui l'a envoyé ici (`?next=`), la fin d'une soirée (`?creer&prenom`), ou l'accueil.
        origine={origineDeLAccueil(suite, !!creation)}
        // L'application à installer, sous les trois boutons : ils restent visibles sans défiler.
        pied={<Installer />}
        // Connecté, le profil montre ses écrans ; l'accueil, rien d'eux.
        onEnvoi={VUE === 'accueil' ? undefined : () => void panneaux.charger().catch(() => {})}
        onDone={(_, info) => {
          // Venu d'un lien vers le quiz du jour : on y va, sans repasser par l'accueil.
          if (suite) return window.location.assign(suite)
          // Un profil qui naît arrive à l'accueil — ce qu'on vient faire —,
          // pas sur la page du profil, encore vide (la remarque du 3 octobre 2026).
          if (info?.cree && VUE !== 'accueil') return window.location.replace('/')
          // Le profil est là : un rafraîchissement ne doit pas rouvrir la création.
          if (creation) history.replaceState(null, '', window.location.pathname)
          // L'accueil commence en haut, comme chaque écran de la page (`ouvrir`,
          // `revenir`) : il gardait le défilement du formulaire — « C'est noté »
          // sous le code de secours —, et en 360 × 640 à 130 % s'ouvrait au
          // milieu, la ligne du profil au-dessus du bord (la tablée du
          // 25 octobre 2026).
          window.scrollTo(0, 0)
          void relire()
        }}
        echappee={
          <>
            {/* Le même mot qu'à l'entrée d'une soirée : « Rejoindre une
                soirée » ici, « Jouer sans compte » là-bas, pour le même
                chemin (la remarque du propriétaire du 4 octobre 2026). Le
                formulaire du code, derrière, dit qu'on rejoint une soirée. */}
            <button type="button" className="btn btn-accent btn-big btn-block" onClick={() => setRejoindre(true)}>
              Jouer sans compte
            </button>
            {lendemain}
          </>
        }
      />
    )
  }

  const part = profil.requis > 0 ? Math.min(100, (profil.acquis / profil.requis) * 100) : 100
  const pret = lesPanneaux && lesPanneaux !== 'perdu' ? lesPanneaux : null
  const enChemin = <OngletEnChemin perdu={lesPanneaux === 'perdu'} />
  const barreXp = (
    <div
      className="xp-bar"
      role="progressbar"
      aria-label={`Niveau ${profil.niveau}`}
      aria-valuemin={0}
      aria-valuemax={profil.requis || 1}
      aria-valuenow={profil.requis > 0 ? profil.acquis : 1}
    >
      <div className="xp-fill" style={{ width: `${part}%` }} />
    </div>
  )
  // Toujours là, vide d'abord : une région qui apparaît avec son texte
  // n'est pas toujours lue.
  const regionDAnnonce = (
    <p className="sr-only" role="status">
      {annonce}
    </p>
  )
  const menu = (ici: Piece) => <MenuBarre ici={ici} nouveautes={nouveautesDuDetail?.nouveautes ?? compteDuMenu} />

  // ── L'accueil : qui l'on est en une ligne, puis ce qu'on vient faire ──
  if (VUE === 'accueil') {
    const etats = boutonsDesPages()
    // Une affiche ne mène qu'à une page qui lui est ouverte : ni en maintenance, ni bientôt disponible sans qu'il l'essaie,
    // ni le Cabinet là où il ne s'ouvre pas — son gros bouton y serait éteint, ou absent.
    const { grande, nouvelles } = ceQueMontreLAccueil(
      ('affiches' in profil ? profil.affiches : undefined) ?? [],
      page => pageOuverte(page, etats),
      affichesRangees,
    )
    // Le Sphinx remis à plus tard, épinglé à côté d'« Entre amis » ; touché, il rouvre la visite.
    const epingleDuSphinx =
      codeDuSphinx && leSphinxDit.epingle && !sphinxTouche ? <codeDuSphinx.EpingleDuSphinx onOuvrir={() => setSphinxTouche(true)} /> : undefined
    // Le Grand Prix du jour, quand il y en a un : il prend la place de l'affiche (`shared/grandPrix.ts`).
    const grandPrix = 'grandPrix' in profil ? profil.grandPrix : undefined
    // L'Invasion qui commence, après lui — son jour passe, l'Invasion dure : elle s'annonce tant qu'il n'a pas vu son
    // tutoriel, à la même place (`BandeauDeLInvasion`).
    const invasion = 'invasion' in profil ? profil.invasion : undefined
    // Le tutoriel vu, le jour d'une bataille, tant qu'un assaut l'attend : la bataille s'annonce à la même place
    // (« Bataille aujourd'hui : la Grèce »), lue de mémoire avec le reste de l'accueil (`InvasionEnVue.bataille`).
    const batailleDuJour = !grandPrix && invasion?.ouverte && invasion.tutorielVu && invasion.point ? invasion.bataille : undefined
    const annonceDeLInvasion = (!grandPrix && !!invasion?.ouverte && !invasion.tutorielVu) || !!batailleDuJour
    // Son épingle, à droite de « Seul » ; la campagne fermée pour lui, l'Invasion avec : ses assauts en sont des parties
    // (`pageDeLAdresse`).
    const epingleDeLInvasion = invasion && pageOuverte('campagne', etats) ? <EpingleDeLInvasion point={invasion.point} /> : undefined
    const rangerLAffiche = (id: string) => {
      setAffichesRangees(r => new Set([...r, id]))
      // Pas écrite — le réseau, un serveur qui redort —, elle reviendra au prochain accueil : rien d'autre ne se perd.
      void api.joueur.rangerLAffiche(id).catch(() => {})
    }
    return (
      // `player-shell` : la même mise en page que le téléphone d'un invité —
      // c'est le même écran, tenu dans la même main.
      <div className="player-shell accueil">
        {/* Le titre de la page, pour l'oreille, comme « Mon profil » au profil : l'accueil connecté n'en avait aucun (Hugo, la
            tablée du 26 octobre 2026). Caché : sa ligne, en tête, dit déjà où l'on est. */}
        <h1 className="sr-only">Accueil</h1>
        {/* Un duel qu'il a lancé vient d'être joué : une bannière tombe en haut, une fois (la maquette A4) —
            en tête de la page comme à l'écran, son « Voir » le premier au clavier. */}
        <BanniereDuResultat resultats={'duels' in profil ? profil.duels?.resultats : undefined} />
        {/* Soi-même en une ligne : un toucher ouvre sa carte, comme au
            profil — il menait au profil, que le menu ouvre déjà (le souhait
            du propriétaire du 14 octobre 2026). Au bout, ses amis : leur
            feuille monte sur l'accueil (le souhait du propriétaire du
            11 octobre 2026) — un profil seulement, l'invité anonyme n'a rien
            ici. */}
        <div className="accueil-tete">
          <IdentiteLigne profil={profil} onCarte={ouvrirLaCarte} sansOeil />
          <BoutonDesAmis />
        </div>
        {carteOuverte && laCarte && laCarte !== 'perdu' && <laCarte.CarteJoueur adresse="/api/joueur/carte" onFermer={() => setCarteOuverte(false)} />}
        {/* Ce que l'administrateur a fait pour lui — des confettis offerts, son prénom changé, un merci pour ses signalements —, dit une fois. */}
        <AnnoncesDeLAdministrateur
          profileId={profil.id}
          prenom={profil.name}
          annonces={'annonces' in profil ? profil.annonces : undefined}
          onRepondu={() => void relire({ missionsDemandees: true }).catch(() => {})}
        />
        {/* L'affiche d'une nouveauté, tant qu'il n'est pas allé sur sa page ni ne l'a rangée : au-dessus de « À la une »,
            ce qui sort passe avant ce qui se vend (le souhait du propriétaire du 1er novembre 2026, le Cabinet en tête). */}
        {/* Le jour d'un Grand Prix, il prend la place de l'affiche ; la personne fêtée lit d'abord sa carte, une fois. */}
        {grandPrix?.fete && !feteVue(grandPrix.id) && !feteRangee && <FeteDuGrandPrix gp={grandPrix} onFermer={() => setFeteRangee(true)} />}
        {grandPrix ? (
          <BandeauDuGrandPrix gp={grandPrix} />
        ) : annonceDeLInvasion ? (
          <BandeauDeLInvasion bataille={batailleDuJour} />
        ) : (
          grande && <AfficheDeLaNouveaute key={grande.id} affiche={grande} onRanger={() => rangerLAffiche(grande.id)} />
        )}
        {/* « À la une » et les missions du jour, sous soi : un bandeau fin et une ligne, au-dessus des gros boutons (la maquette C). */}
        {leHaut === 'perdu' ? null : leHaut ? (
          <leHaut.HautDeLAccueil boutique={'boutique' in profil ? profil.boutique : undefined} aLaUne={!grande && !grandPrix && !annonceDeLInvasion} />
        ) : (
          <div className={'haut-en-chemin' + (grande || grandPrix || annonceDeLInvasion ? ' sans-une' : '')} aria-hidden="true" />
        )}
        <AccueilJouer
          enCours={enCours}
          onRejoindre={() => setRejoindre(true)}
          lendemain={lendemain}
          jour={profil.jour}
          aujourdhui={'aujourdhui' in profil ? profil.aujourdhui : undefined}
          campagne={'campagne' in profil ? profil.campagne : undefined}
          defi={'defi' in profil ? profil.defi : undefined}
          duels={'duels' in profil ? profil.duels : undefined}
          traversee={'cabinet' in profil ? profil.cabinet : undefined}
          puits={'puits' in profil ? profil.puits : undefined}
          fete={'fete' in profil ? profil.fete : undefined}
          etats={etats}
          cabinet={cabinetIci()}
          nouvelles={nouvelles}
          epingle={epingleDuSphinx}
          epingleSeul={epingleDeLInvasion}
        />
        {/* Sous ce qu'on vient faire : l'application à installer — et, installée, le rappel du soir. */}
        <Installer avecProfil />
        {/* Pas de carte « J'anime » ici : qui anime avec son profil a déjà
            chaque porte — « Créer un salon » au-dessus, « Mes quiz » et
            « Compte » dans le menu, l'écran commun et l'historique dans son
            Compte (`AccueilDesRoles`). */}
        {erreur && <p className="error">{erreur}</p>}
        {menu('accueil')}
        {/* Le Sphinx, par-dessus l'accueil, jamais dedans : l'accueil est réglé au pixel en 360 × 640. */}
        {codeDuSphinx && (leSphinxDit.surgit || sphinxTouche) && (
          <codeDuSphinx.VisiteDuSphinx
            prenom={profil.name}
            touchee={sphinxTouche}
            onPartir={issue => {
              setSphinxTouche(false)
              setSphinxIci(issue === 'epingle' ? 'epingle' : 'parti')
            }}
          />
        )}
        {/* L'arrivée des Amnésiens, par-dessus l'accueil comme le Sphinx : c'est lui qu'elle aspire. Marquée vue dès
            qu'elle commence — une page qui plante ne la rejoue pas en boucle. */}
        {arrivee === 'joue' && codeDeLArrivee && (
          <codeDeLArrivee.ArriveeDesAmnesiens
            avatar={{ ...sonAvatar(profil), finition: profil.finition, sceau: sceauVisible(profil) }}
            onCommence={() => void api.campagne.invasion.arrivee().catch(() => {})}
            onFini={() => setArrivee('finie')}
          />
        )}
      </div>
    )
  }

  // Hors de l'accueil, la page a lu le détail (`relire`). Un en-tête seul
  // n'arrive jamais ici ; s'il le faisait, on attendrait plutôt que de lire
  // des champs absents.
  if (!('hautsFaits' in profil)) {
    return (
      <div className="center-page">
        <p className="serif-note">Chargement…</p>
      </div>
    )
  }

  // ── La boutique : les thèmes, leurs confettis ──
  if (VUE === 'boutique') {
    return (
      <div className="player-shell">
        {/* Le titre et le solde sur une ligne : la place va aux rayons. Son solde se touche : il dit d'où viennent les confettis. */}
        <header className="boutique-tete">
          <h1>Boutique</h1>
          {profil.boutique && (
            <button type="button" className="solde-puce" aria-haspopup="dialog" title="Une bonne réponse, un confetti" onClick={() => setConfettis(true)}>
              <span aria-hidden="true">🎊</span> {formatNumber(profil.boutique.confettis.solde)}
              <span className="sr-only"> confettis</span>
            </button>
          )}
        </header>
        {regionDAnnonce}
        {pret ? (
          <pret.PanneauBoutique
            profil={profil}
            busy={busy}
            enregistrer={enregistrer}
            acheter={acheter}
            acheterCompagnon={acheterCompagnon}
            acheterFond={acheterFond}
            acheterMotif={acheterMotif}
            onSolde={solde =>
              setProfil(p =>
                p?.boutique ? { ...p, boutique: { ...p.boutique, confettis: { ...p.boutique.confettis, solde, depenses: p.boutique.confettis.gagnes - solde } } } : p,
              )
            }
            onEnvie={envie =>
              setProfil(p => {
                if (!p?.boutique) return p
                // Retirée, elle quitte la boutique : le champ s'absente, comme le serveur le rend.
                const { envie: _avant, ...sansEnvie } = p.boutique
                return { ...p, boutique: envie ? { ...sansEnvie, envie } : sansEnvie }
              })
            }
          />
        ) : (
          enChemin
        )}
        {confettis && pret && profil.boutique && <pret.FeuilleDesConfettis solde={profil.boutique.confettis.solde} onFermer={() => setConfettis(false)} />}
        {erreur && <p className="error">{erreur}</p>}
        {menu('boutique')}
      </div>
    )
  }

  // ── Le profil : un écran ouvert depuis son bouton ──
  if (ecran) {
    const e = ECRANS.find(x => x.id === ecran)!
    // « ← » dit où il ramène : l'écran d'où l'on vient — une pièce de la
    // loge, c'est « M'habiller » —, sinon le profil.
    const depuis = ECRANS.find(x => x.id === history.state?.[DEPUIS])
    const sortie = (
      <a
        className="lien-discret jour-sortie"
        href={depuis ? `#${depuis.id}` : '/profil'}
        onClick={ev => {
          if (ev.button !== 0 || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return
          ev.preventDefault()
          quitter(revenir)
        }}
      >
        <Icon name="arrow-left" />
        {depuis ? (depuis.groupe === 'M’habiller' ? 'M’habiller' : depuis.nom) : 'Mon profil'}
      </a>
    )
    // La loge : tout ce qu'on porte, sur son écran — la pièce de l'adresse
    // ouverte. Sa carte et sa rangée paraissent avec le profil
    // (`LogeEnChemin`) ; le panneau de la pièce, avec les écrans.
    if (e.groupe === 'M’habiller') {
      return (
        <div className="player-shell loge-page" onClick={surLaLoge}>
          <header className="loge-tete">
            {sortie}
            <h1>M’habiller</h1>
          </header>
          {regionDAnnonce}
          {pret ? (
            <pret.PanneauLoge profil={profil} piece={ecran as PieceDeLaLoge} onPiece={changerDePiece} busy={busy} enregistrer={enregistrer} erreur={erreur} onVus={retenirLesVusDeLaLoge} onTenues={retenirLesTenues} garde={gardeDeLaLoge} />
          ) : (
            <LogeEnChemin profil={profil} piece={ecran as PieceDeLaLoge} onPiece={changerDePiece} onOuvrir={ouvrirLaCarte} attente={enChemin} />
          )}
          {/* Sa carte, touchée avant que la loge n'ait ses panneaux : rien n'y est encore à l'essai. La loge arrivée ouvre la sienne. */}
          {carteOuverte && laCarte && laCarte !== 'perdu' && <laCarte.CarteJoueur adresse="/api/joueur/carte" onFermer={() => setCarteOuverte(false)} />}
          {erreur && <p className="error">{erreur}</p>}
          {menu('profil')}
        </div>
      )
    }
    return (
      // Chez lui, sa page a ses mesures (`.chez-page`, `styles.css`) — posées dès qu'on y est, avant même que son code
      // n'arrive, et sans compagnon aussi : sa tête, resserrée sur un téléphone, ne bouge pas quand il arrive.
      <div className={ecran === 'compagnon' ? 'player-shell chez-page' : 'player-shell'} onClick={suivreUnLien}>
        {sortie}
        {/* Chez lui, la tête est à lui : « Comment ça marche » s'y range, à côté du titre. */}
        {(ecran !== 'compagnon' || !codeDeChezLui) && <PieceTete piece={e.groupe} titre={e.nom} />}
        {regionDAnnonce}
        {/* Chez lui (la maquette validée le 20 octobre 2026) : sa niche au milieu de son jardin, ses envies, son chemin. Sans compagnon, tous ceux qu'on peut avoir. */}
        {ecran === 'compagnon' &&
          (codeDeChezLui ? (
            <codeDeChezLui.MonCompagnon niche={nicheIci} profil={profil} occupee={busy} onAdopter={acheterCompagnon} onInstaller={cle => enregistrer({ niche: cle })} />
          ) : (
            <OngletEnChemin perdu={leCodeDeChezLui === 'perdu'} />
          ))}
        {ecran === 'collection' && (pret ? <pret.PanneauCollection profil={profil} /> : enChemin)}
        {ecran === 'carriere' && (pret ? <pret.PanneauCarriere profil={profil} /> : enChemin)}
        {ecran === 'soirees' && (pret ? <pret.PanneauSoirees profil={profil} monEspace={espace?.slug} /> : enChemin)}
        {erreur && <p className="error">{erreur}</p>}
        {menu('profil')}
      </div>
    )
  }

  // ── Le profil : qui l'on est, puis ses gros boutons ──
  // Épuré (le souhait du propriétaire du 12 octobre 2026 : « un bouton pour
  // s'habiller, collection, soirée et carrière ») : la loge, posée sur la
  // page le même jour, faisait défiler toute sa grille d'avatars avant la
  // collection ; avant elle, le vestiaire y étalait sa carte, son thème et
  // sa gerbe. Elle a repris son écran, derrière « M'habiller ». Un
  // cinquième pour qui a un compagnon, « Mon compagnon » (le 19 octobre 2026).
  const precision = profil.fiche.precision !== null ? Math.round(profil.fiche.precision * 100) : null
  // Le total de sa collection et ce que la loge a de nouveau viennent avec
  // les écrans (`apercusDesTuiles`) : leurs catalogues alourdissaient
  // l'accueil, qui partage ce fichier.
  const plus = pret?.apercusDesTuiles(profil)
  const pieceNeuve = plus ? premierePieceNeuve(plus.nouveautes) : null
  // « Mon compagnon » : son nom, sa forme, la jauge de son prochain but — ses bonnes réponses, la page les tient de sa boutique.
  const sonBouton = nicheIci && codeDeLaNiche?.ceQueDitSonBouton(nicheIci, profil.boutique?.compagnons?.find(a => a.compagnon === nicheIci.compagnon)?.justes)
  // « Nouveau » sur le gros bouton d'une page à l'affiche qu'il n'a pas encore ouverte, comme à l'accueil — celui des
  // collectionneurs, le seul de sa page (le souhait du propriétaire du 9 novembre 2026). L'affiche elle-même reste à l'accueil.
  const { nouvelles } = ceQueMontreLAccueil(profil.affiches ?? [], page => pageOuverte(page, boutonsDesPages()))
  const nouvelle = (page: PageALAffiche) => (nouvelles.includes(page) ? <PastilleNouveau /> : undefined)
  // Un carrefour se lit d'un coup d'œil (la revue des écrans du 10 novembre 2026, le lendemain de l'accueil en lignes) :
  // empilés, chacun sur deux ou trois lignes de texte, ses six gros boutons faisaient 630 px en 360 × 640 et la page
  // 829, pour 575 visibles au-dessus du menu — « Mes soirées » et « Ma carrière » restaient dessous. Les mêmes boutons,
  // les mêmes noms, les mêmes gestes, dans le même ordre : en lignes dans une carte, comme à l'accueil (`.jouer-carte`),
  // une ligne de texte chacun, et la page prend l'écran au-dessus du menu (`.profil-carrefour`, en fin de feuille). Le
  // compte de ses lignes borne ce qu'elles se partagent : au-delà, elles seraient plus hautes que les gros boutons d'avant.
  const lignes = nicheIci ? 6 : 5
  return (
    <div className="player-shell profil-carrefour" style={{ '--carrefour-lignes': lignes } as CSSProperties} onClick={suivreUnLien}>
      <h1 className="sr-only">Mon profil</h1>
      {/* Soi-même en tête, comme à l'accueil : un toucher ouvre sa carte, comme la salle l'ouvre en touchant son nom. */}
      <IdentiteLigne profil={profil} onCarte={() => setCarteOuverte(true)} />
      {carteOuverte && laCarte && laCarte !== 'perdu' && <laCarte.CarteJoueur adresse="/api/joueur/carte" onFermer={() => setCarteOuverte(false)} />}
      {/* Il a gagné hier — ou le défi de la semaine passée : sa page le lui dit, comme la salle le voit. */}
      {profil.laurier && (
        <p className="carte-laurier">
          <Laurier laurier={profil.laurier} decoratif /> {profil.laurier === 'argent' ? 'Vainqueur du défi de la semaine dernière' : 'Vainqueur du quiz du jour d’hier'}
        </p>
      )}
      {regionDAnnonce}

      {/* Une carte, ses boutons en lignes, un filet entre eux (`.jouer-carte`, celle des sections de l'accueil). Chaque ligne
          se dit en deux temps (`GrosBouton` `suite`) : l'essentiel, puis ce que la phrase ajoute là où la ligne a la place —
          entière au lecteur d'écran, jamais coupée au milieu d'un mot. */}
      <div className="profil-boutons jouer-carte">
        {/* Ce qu'il a de neuf à porter, compté en rouge comme les défis reçus (le souhait du propriétaire du
            14 octobre 2026) — la pastille dorée « Nouveau » se fondait parmi les autres —, et la loge
            s'ouvre sur la première pièce qui en a. */}
        <GrosBouton
          icone={<Icon name="hanger" />}
          titre="M’habiller"
          detail="Avatar, titre, vitrine"
          suite={[', fond', ', thème', ', gerbe']}
          compteur={plus && plus.nouveautes.nouveautes > 0 ? { n: plus.nouveautes.nouveautes, label: nouveautesAPorter(plus.nouveautes.nouveautes) } : undefined}
          onClick={() => ouvrir(pieceNeuve ?? 'avatar')}
        />
        {/* Sa niche, en petit, vers sa page, où il se règle : sa gestion ne s'ouvrait qu'en la touchant au coin de la page (le 19 octobre 2026). */}
        {nicheIci && (
          <GrosBouton
            icone={codeDeLaNiche ? <codeDeLaNiche.NicheEnMiniature niche={nicheIci} taille={36} /> : <Icon name="home" />}
            titre="Mon compagnon"
            jauge={sonBouton?.jauge ?? 0}
            compte={sonBouton?.compte}
            detail={sonBouton?.detail ?? 'Sa niche, son nom, ses ornements'}
            suite={sonBouton?.suite}
            onClick={() => ouvrir('compagnon')}
          />
        )}
        <GrosBouton
          icone={<Icon name="award" />}
          titre="Ma collection"
          jauge={plus ? plus.collection.acquis / Math.max(1, plus.collection.total) : 0}
          compte={plus && `${formatNumber(plus.collection.acquis)} sur ${formatNumber(plus.collection.total)}`}
          detail="Avatars, thèmes, trophées"
          suite={[' — et où gagner le reste']}
          onClick={() => ouvrir('collection')}
        />
        {/* Les collectionneurs (la maquette du 9 novembre 2026), juste sous ce qu'ils comptent : sa place et ce que vaut
            sa collection, au dernier relevé — dits avant qu'on le touche. Une page à part : un lien. */}
        <GrosBouton icone={<Icon name="trophy" />} titre={TITRE_DES_COLLECTIONNEURS} {...ligneDesCollectionneurs(profil.collectionneur)} pastille={nouvelle('collectionneurs')} href="/collectionneurs" />
        <GrosBouton
          icone={<Icon name="book" />}
          titre="Mes soirées"
          detail={profil.soirees.length === 0 ? 'Aucune encore' : `${profil.soirees.length} soirée${profil.soirees.length > 1 ? 's' : ''}`}
          suite={profil.soirees.length === 0 ? undefined : [', jouées ou animées']}
          onClick={() => ouvrir('soirees')}
        />
        <GrosBouton
          icone={<Icon name="bar-chart" />}
          titre="Ma carrière"
          detail={precision !== null ? `Précision ${precision} %` : 'Tes chiffres'}
          suite={[precision !== null ? ' · tes courbes' : ', tes courbes']}
          onClick={() => ouvrir('carriere')}
        />
      </div>

      <Glossaire
        mots={['xp', 'niveau', 'finition', 'eclat', 'legendaire', 'divin', 'hautsFaits', 'paliers', 'ecusson', 'laurier', 'serie', 'fond', 'precision', 'coupDOeil', 'reflexe', 'flair']}
      />

      {erreur && <p className="error">{erreur}</p>}
      {/* Plus de « Me déconnecter » ici : il est dans « Compte », la pièce
          du menu où se règle ce qui n'est pas du jeu — l'identifiant, le mot
          de passe. Il était aux deux endroits (le propriétaire du dépôt, le
          4 octobre 2026). */}
      {menu('profil')}
    </div>
  )
}

/**
 * La page avant son profil, le temps de sa première lecture (`lireAuDepart`) :
 * « Chargement… », l'attente même que le serveur a écrite dans la page
 * (`ecrireAttente`) — rien ne bouge quand React la remplace ; « Réveil du
 * serveur… » dès que la lecture attend l'hébergeur ; et s'il ne répond
 * toujours pas, pourquoi, de quoi réessayer, et la soirée qu'on rejoint sans
 * profil. Jamais les trois gros boutons d'un invité : le serveur n'a rien dit
 * de qui est là.
 */
export function AvantLeProfil({
  reveil,
  panne,
  onReessayer,
  onRejoindre,
}: {
  reveil: boolean
  panne: string
  onReessayer: () => void
  onRejoindre: () => void
}) {
  if (panne) {
    return (
      <Patience
        texte={<p className="error">{espacesFines(panne)}</p>}
        suite={
          <>
            <button type="button" className="btn btn-primary" onClick={onReessayer}>
              <Icon name="rotate" />
              Réessayer
            </button>
            <button type="button" className="btn btn-ghost btn-small" onClick={onRejoindre}>
              Rejoindre une soirée
            </button>
          </>
        }
      />
    )
  }
  return (
    <Patience
      texte={<p className="muted">{reveil ? 'Réveil du serveur…' : 'Chargement…'}</p>}
      suite={reveil && <p className="muted small">{espacesFines('Ça prend parfois une minute : ta page arrive d’elle-même.')}</p>}
    />
  )
}

/**
 * Un onglet qui arrive : sa place, d'une hauteur d'écran — ce qui est
 * dessous ne saute pas quand il arrive. S'il ne viendra plus (le réseau, un
 * redéploiement), la page le dit.
 */
function OngletEnChemin({ perdu }: { perdu: boolean }) {
  if (perdu) {
    return (
      <div className="onglet-en-chemin">
        <p className="error">Cet onglet n’a pas pu se charger : vérifie ta connexion.</p>
        <button type="button" className="btn btn-small" onClick={() => window.location.reload()}>
          Recharger la page
        </button>
      </div>
    )
  }
  return (
    <div className="onglet-en-chemin" aria-busy="true">
      <p className="serif-note">Chargement…</p>
    </div>
  )
}

/**
 * Les écrans du profil, chacun derrière son bouton : la loge — « M'habiller »,
 * une adresse par pièce (`#titre`) —, « Ma collection », « Mes soirées »,
 * « Ma carrière ». Les onglets d'avant tenaient tout sur trois pages qu'on
 * faisait défiler ; puis cinq tuiles mêlaient ce qu'on porte et ce qu'on
 * collectionne ; puis « Ma carte » rangeait titre, vitrine et fond sur un
 * seul écran ; puis chaque pièce eut sa page (le 11 octobre 2026), qu'on
 * quittait et rouvrait pour changer d'avatar puis de titre ; puis la loge,
 * où les six se touchent sur une rangée et s'essaient avant de se porter (la
 * maquette validée par le propriétaire le 12 octobre 2026), ouverte d'un
 * vestiaire, puis posée sur la page du profil, puis, le même jour, rendue à
 * son écran derrière un bouton : la page du profil, épurée, n'a plus que ses
 * quatre boutons. La boutique a sa page, dans le menu. « Mon compagnon »
 * (`#compagnon`, le 19 octobre 2026 : « où est-ce que cela se fait ? Il
 * manque des fonctionnalités simples et pratiques pour accéder à cela », le
 * propriétaire) : la gestion de sa niche, qui ne s'ouvrait qu'en la touchant
 * — un cinquième bouton, pour qui a un compagnon.
 */
type EcranDuProfil = PieceDeLaLoge | 'collection' | 'carriere' | 'soirees' | 'compagnon'

const ECRANS: { id: EcranDuProfil; nom: string; groupe: 'M’habiller' | 'Mon profil' }[] = [
  { id: 'avatar', nom: 'Mon avatar', groupe: 'M’habiller' },
  { id: 'titre', nom: 'Mon titre', groupe: 'M’habiller' },
  { id: 'vitrine', nom: 'Ma vitrine', groupe: 'M’habiller' },
  { id: 'fond', nom: 'Mon fond de carte', groupe: 'M’habiller' },
  { id: 'theme', nom: 'Mon thème', groupe: 'M’habiller' },
  { id: 'gerbe', nom: 'Ma gerbe', groupe: 'M’habiller' },
  { id: 'compagnon', nom: 'Mon compagnon', groupe: 'Mon profil' },
  { id: 'collection', nom: 'Ma collection', groupe: 'Mon profil' },
  { id: 'carriere', nom: 'Ma carrière', groupe: 'Mon profil' },
  { id: 'soirees', nom: 'Mes soirées', groupe: 'Mon profil' },
]

/** Cet écran est-il une pièce de la loge (`#avatar`, `#titre`…) ? En passer de l'une à l'autre ne la quitte pas. */
function dansLaLoge(e: EcranDuProfil | null): boolean {
  return !!e && ECRANS.find(x => x.id === e)?.groupe === 'M’habiller'
}

/** La page que sert la vue : l'accueil (`/`), le profil (`/profil`), la boutique (`/boutique`). */
const VUE: 'accueil' | 'profil' | 'boutique' =
  route.kind === 'account' && route.page === 'boutique' ? 'boutique' : route.kind === 'account' && route.page === 'profil' ? 'profil' : 'accueil'

/** L'écran d'où l'on a ouvert celui-ci, gardé dans l'historique — null : les tuiles. « ← » y revient d'un cran. */
const DEPUIS = 'fiestappProfilDepuis'

/**
 * Une page à l'affiche est-elle ouverte à qui regarde : ni en maintenance, ni
 * bientôt disponible sans qu'il l'essaie, ni le Cabinet là où il ne s'ouvre
 * pas — son gros bouton y serait éteint, ou absent. Les collectionneurs, qui
 * ne se ferment pas, toujours.
 */
function pageOuverte(page: PageALAffiche, etats: ReturnType<typeof boutonsDesPages>): boolean {
  if (page === 'cabinet' && !cabinetIci()) return false
  if (!estUnePageEnMaintenance(page)) return true
  return etats[page] !== 'maintenance' && etats[page] !== 'bientot'
}

/**
 * Ce que le gros bouton des collectionneurs dit de lui, en deux temps comme
 * une ligne de l'accueil (`GrosBouton` `suite`) : sa place, puis ce que vaut
 * sa collection, au dernier relevé ; rien de chiffré tant que le serveur ne
 * l'a pas relu, ni pour qui n'a encore rien à classer. Classé, ses carats
 * seuls suivent sa place : « 4ᵉ sur 87 · ta collection vaut 579 carats »
 * passait sur deux ou trois lignes en 360 de large, et sur une seule, coupée
 * à sa jointure, un téléphone n'en aurait lu que la place — son bouton
 * s'appelle « Classement des collections », et dit déjà de quoi.
 */
export function ligneDesCollectionneurs(r: PublicProfileDetail['collectionneur']): { detail: string; suite?: string[] } {
  if (!r) return { detail: 'Ta place', suite: [', et ce que vaut ta collection'] }
  // Le nombre et son unité d'un bloc : « carats » restait seul sur sa ligne en 360 de large.
  const carats = `${formatNumber(r.carats)}\u00a0carat${r.carats >= 2 ? 's' : ''}`
  return r.rang ? { detail: `${rang(r.rang)} sur\u00a0${formatNumber(r.classes)}`, suite: [` · ${carats}`] } : { detail: `Ta collection vaut ${carats}` }
}

/**
 * Les adresses d'avant mènent à la page qui les a reprises — un onglet,
 * « Mes avatars », les réglages de « Mon style », les trophées, les parties
 * de « Ma carte ». « Mon style » (`#style`) et « Ma carte » (`#carte`)
 * eux-mêmes ouvrent le profil, d'où « M'habiller » mène à la loge.
 */
const ANCIENNES: Record<string, EcranDuProfil> = {
  apparence: 'avatar',
  avatars: 'avatar',
  'style-finition': 'avatar',
  'style-titre': 'titre',
  'style-fond': 'fond',
  'style-gerbe': 'gerbe',
  'style-theme': 'theme',
  'carte-titre': 'titre',
  'carte-vitrine': 'vitrine',
  'carte-fond': 'fond',
  trophees: 'collection',
}

/** L'écran d'une adresse (`trophees`, `collection-themes`), ou rien : les tuiles. */
function ecranDe(h: string): EcranDuProfil | null {
  // Une ligne de la collection a son adresse : c'est l'écran de la collection.
  if (h.startsWith('collection-')) return 'collection'
  return ECRANS.find(e => e.id === h)?.id ?? ANCIENNES[h] ?? null
}

/** L'écran de l'adresse (`/profil#collection`), ou les tuiles. */
function lireEcran(): EcranDuProfil | null {
  if (VUE !== 'profil') return null
  return ecranDe(window.location.hash.slice(1))
}

// Sans attendre la réponse du profil : les onglets arrivent avec elle, pas
// un aller-retour après. La boutique ne se montre pas sans eux, ni le compte
// de la collection sur le profil, ni ses écrans, qu'on y ouvre d'un toucher :
// sur un appareil neuf, ils attendaient la réponse du profil pour les
// demander, un tour de plus, 0,2 s en 4G. Posé ici, après `VUE`. Jamais sur
// l'accueil, qui n'en montre rien : ils y viennent en fond, une fois montré.
if (VUE === 'boutique' || VUE === 'profil') void panneaux.charger().catch(() => {})

// La boutique des thèmes vivait dans l'apparence (`/profil#mes-themes`) : la
// fin de soirée d'une page d'avant y mène encore, et trouve sa page.
if (VUE === 'profil' && window.location.hash === '#mes-themes') window.location.replace('/boutique')

/**
 * La création préremplie qu'ouvre « Créer mon profil » à la fin d'une
 * soirée (`/?creer=1&prenom=…&avatar=…`, l'accueil) : elle ouvrait la connexion,
 * vide, et il fallait tout retaper.
 */
function lireSuite(): string {
  const next = new URLSearchParams(window.location.search).get('next')
  // Jamais ailleurs que chez soi (`shared/securite.ts`) ; sinon, l'accueil.
  return next ? pageDeRetour(next, window.location.origin, '') : ''
}

function lireCreation(): { name: string; avatar: string } | null {
  const q = new URLSearchParams(window.location.search)
  if (!q.has('creer')) return null
  return { name: tronquer((q.get('prenom') ?? '').trim(), 24), avatar: q.get('avatar') ?? '' }
}

/** Les sections que ce téléphone avait laissées ouvertes. */
const CLE_OUVERTES = 'quizz.profil.ouvertes'

function lireOuvertes(): Set<string> {
  // Sous try/catch : des cookies bloqués donnaient une page noire.
  try {
    const liste: unknown = JSON.parse(localStorage.getItem(CLE_OUVERTES) ?? '[]')
    return new Set(Array.isArray(liste) ? liste.filter((x): x is string => typeof x === 'string') : [])
  } catch {
    return new Set()
  }
}

function retenirOuverte(id: string, ouverte: boolean) {
  try {
    const ouvertes = lireOuvertes()
    if (ouverte) ouvertes.add(id)
    else ouvertes.delete(id)
    localStorage.setItem(CLE_OUVERTES, JSON.stringify([...ouvertes]))
  } catch {
    // Stockage refusé : la page se rouvrira repliée, comme la première fois.
  }
}

/**
 * Ouverte ou non au dernier passage, et retenue à chaque toucher : la page se
 * rouvre comme on l'a laissée. Lue une fois, au premier affichage ; ensuite,
 * c'est le navigateur qui ouvre et referme.
 */
function useSouvenir(id: string) {
  const [open] = useState(() => lireOuvertes().has(id))
  return { open, onToggle: (e: SyntheticEvent<HTMLDetailsElement>) => retenirOuverte(id, e.currentTarget.open) }
}

/**
 * Une section du profil qu'on déplie d'un toucher sur son titre. Repliée
 * d'abord ; son titre dit où l'on en est — « 3 / 12 », ou l'avatar qu'on
 * porte —, de quoi donner envie d'ouvrir. Vide, elle ne montre que son titre
 * et son zéro : un chevron y promettrait quelque chose à déplier.
 */
function Repli({
  id,
  icone,
  titre,
  compte,
  apercu,
  vide,
  children,
}: {
  id: string
  icone: IconName
  titre: string
  compte?: string
  apercu?: ReactNode
  vide?: boolean
  children: ReactNode
}) {
  const souvenir = useSouvenir(id)
  const tete = (
    <>
      <h3>
        <Icon name={icone} />
        {titre}
      </h3>
      <span className="repli-compte">
        {apercu}
        {compte !== undefined && <span className="muted small">{compte}</span>}
        {/* Vide, la place du chevron reste : les comptes s'alignent. */}
        {vide ? <span className="icon" aria-hidden="true" /> : <Icon name="chevron-down" className="repli-chevron" />}
      </span>
    </>
  )
  if (vide) {
    return (
      <div className="card repli">
        <div className="card-head">{tete}</div>
      </div>
    )
  }
  return (
    <details className="card repli" {...souvenir}>
      <summary className="card-head">{tete}</summary>
      <div className="repli-corps">{children}</div>
    </details>
  )
}

