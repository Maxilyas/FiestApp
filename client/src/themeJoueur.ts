// Le thème d'un profil habille toutes ses pages, sur l'appareil où il est
// connecté — l'accueil, sa page, la boutique, ses quiz, son compte, son
// salon, la soirée, le quiz du jour, la campagne, le souvenir et le bilan —,
// jamais l'écran commun, que la salle regarde : là, l'animateur qui en a
// acheté un anime en Velours ou en Ivoire (`theme.ts`). Le thème suit la
// personne, plus la page (le choix du 4 octobre 2026 : les pièces du menu
// changeaient d'habit d'un toucher à l'autre). L'invité sans profil reste en
// Velours.
//
// Chaque thème a sa feuille (`themes/<clé>.css`), chargée à la demande : un
// invité anonyme n'en télécharge aucune. Ce module ne tire ni le catalogue
// (`shared/themes.ts`) ni le client d'API : il part avec toutes les pages,
// et la liste des feuilles suffit à dire ce qui existe.

import { DEPART } from '../../shared/depart'
import { pageDeLAlmanach } from '../../shared/almanach'

/**
 * Les feuilles des thèmes : Vite en fait autant de morceaux, qui ne partent
 * qu'à la demande. Hors de Vite — les tests chargent les pages dans Node, où
 * `import.meta.glob` n'existe pas —, aucune : la page reste en Velours.
 */
const FEUILLES: Record<string, () => Promise<unknown>> = import.meta.env ? import.meta.glob('./themes/*.css') : {}

/** Le dernier thème porté sur ce téléphone : posé dès le démarrage, sans attendre le serveur. */
const CLE = 'quizz.theme-joueur'
/** Son camp, sous un thème qui en a deux (les Deux Bannières) : retenu de même. */
const CLE_DU_CAMP = 'quizz.theme-camp'

/** La couleur de la barre du navigateur que pose la page, celle de Velours (`index.html`). */
let barreDeVelours: string | null = null
/** La dernière demande : un thème arrivé en retard ne remplace pas celui qu'on vient de choisir. */
let demande = 0
/** Les thèmes que la page a lus du profil (`porterTheme`) : une confirmation partie avant eux n'a plus rien à dire. */
let lus = 0
/** Le thème du profil, posé sur la page — null : Velours. */
let porte: string | null = null
/**
 * Son camp (`Theme.camps`) — null : le premier, d'office. Posé sur la page
 * avec le thème (`data-camp`), quel qu'il soit : seule la feuille d'un thème
 * à deux camps le lit, et ce module ne connaît pas le catalogue.
 */
let campPorte: string | null = null
/** L'habit de l'écran commun, le temps d'un aperçu (`commeLEcranCommun`) : il passe devant le thème du profil. */
let apercu: 'velours' | 'ivoire' | null = null
/**
 * Le thème qu'on essaie dans la loge (`essayerTheme`) — null : Velours —,
 * devant le thème porté ; `undefined` : aucun essai.
 */
let essai: string | null | undefined
/** Le camp de l'essai : celui qu'on essaie, sinon le sien. */
let campEssaye: string | null = null
/** Le dernier essai demandé : une feuille arrivée en retard ne remplace pas celui qu'on vient de toucher. */
let essaiDemande = 0

/**
 * Au-delà, la confirmation s'abandonne et le thème retenu reste. Rien
 * n'attend après elle : elle ne fait que l'habillage, mais une requête qui ne
 * revient jamais ne doit rien laisser en vol.
 */
const DELAI_CONFIRMATION_MS = 20_000

/** Un thème que ce téléphone sait porter : Ivoire (dans `styles.css`), ou l'un de ceux qui ont leur feuille. */
function connu(cle: unknown): cle is string {
  return typeof cle === 'string' && (cle === 'ivoire' || `./themes/${cle}.css` in FEUILLES)
}

/**
 * Teinte la barre du navigateur au fond du thème : un bandeau sombre
 * au-dessus d'un cahier d'écolier se voyait comme un défaut.
 */
function teinterLaBarre(cle: string | null) {
  const meta = document.querySelector('meta[name="theme-color"]')
  if (!meta) return
  barreDeVelours ??= meta.getAttribute('content')
  const fond = cle ? getComputedStyle(document.documentElement).getPropertyValue('--bg').trim() : ''
  const teinte = fond || barreDeVelours
  if (teinte) meta.setAttribute('content', teinte)
}

/** Un camp tel qu'il se pose : une clé de lettres, ou rien. */
const campValide = (camp: unknown): string | null => (typeof camp === 'string' && /^[a-z]+$/.test(camp) ? camp : null)

/** Les attributs que lisent les feuilles des thèmes — le thème, son camp —, et la barre du navigateur qui suit. */
function habiller(cible: string | null, camp: string | null = null) {
  const racine = document.documentElement
  if (cible) racine.dataset.theme = cible
  else delete racine.dataset.theme
  if (cible && camp) racine.dataset.camp = camp
  else delete racine.dataset.camp
  // L'heure d'abord : l'Almanach pose son habit (`data-clair`), et la barre prend le fond de cet habit-là.
  suivreLHeure(cible)
  teinterLaBarre(cible)
}

// ── L'heure de Paris ──────────────────────────────────────────────────────
// Quatre thèmes peints suivent le temps qu'il fait à Paris : l'Horloge
// astronomique en marque l'heure, le Ciel du jour en prend la lumière, les
// Très Riches Heures et l'Almanach en montrent la page du mois
// (`themes/horloge.css`, `ciel.css`, `heures.css`, `almanach.css`). Une
// feuille ne sait pas l'heure qu'il est : cette horloge la lui pose sur
// <html> — `data-mois`, `data-ciel`, les angles des aiguilles, et sous
// l'Almanach sa page et son habit (`data-almanach`, `data-clair`) —, une fois
// par minute, et seulement tant qu'un de ces thèmes est porté. Ce module part
// avec toutes les pages : pour les autres thèmes, une comparaison et rien
// d'autre, ni minuteur ni calcul de date.

/** Les thèmes dont le décor lit l'heure de Paris. */
const SUIVENT_L_HEURE = new Set(['horloge', 'ciel', 'heures', 'almanach'])
/** Le thème que l'horloge suit : seul l'Almanach reçoit sa page. */
let suivi: string | null = null

/**
 * Les moments du ciel, à l'heure de Paris : l'aube à 5 h, le jour à 9 h, le
 * crépuscule à 18 h, la nuit à 21 h. D'un moment à l'autre, le décor passe
 * en fondu pendant une heure, à cheval sur la bascule : à 5 h pile, la nuit
 * et l'aube se partagent l'écran.
 */
const MOMENTS: readonly [number, string][] = [
  [5 * 60, 'aube'],
  [9 * 60, 'jour'],
  [18 * 60, 'crepuscule'],
  [21 * 60, 'nuit'],
]
const FONDU_MIN = 60

/** Le moment d'une minute de la journée, et celui vers lequel il fond s'il est près d'une bascule. */
export function momentDuCiel(minutes: number): { ciel: string; vers?: string; fondu?: number } {
  for (let i = 0; i < MOMENTS.length; i++) {
    const [bascule, vers] = MOMENTS[i]
    const ecart = minutes - bascule
    if (Math.abs(ecart) < FONDU_MIN / 2) {
      return { ciel: MOMENTS[(i + MOMENTS.length - 1) % MOMENTS.length][1], vers, fondu: (ecart + FONDU_MIN / 2) / FONDU_MIN }
    }
  }
  // Avant 5 h, c'est encore la nuit de la veille.
  return { ciel: [...MOMENTS].reverse().find(([b]) => minutes >= b)?.[1] ?? 'nuit' }
}

/** La lecture de l'heure de Paris, faite une fois : sa création coûte plus que chaque lecture. */
let paris: Intl.DateTimeFormat | null = null
let minuteur: ReturnType<typeof setTimeout> | undefined
/** Les propriétés posées sur <html>, que l'arrêt retire. */
const PROPRIETES = ['--horloge-heures', '--horloge-minutes', '--ciel-fondu']

/** L'année, le mois et la minute de la journée à Paris, quelle que soit l'heure du téléphone — heure d'été comprise. */
function aParis(quand: Date): { annee: number; mois: string; minutes: number } {
  paris ??= new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
  const parts = paris.formatToParts(quand)
  const lire = (type: string) => parts.find(p => p.type === type)?.value ?? '0'
  return { annee: Number(lire('year')), mois: lire('month'), minutes: Number(lire('hour')) * 60 + Number(lire('minute')) }
}

/** Le mois (« 10 ») et la minute de la journée à Paris, quelle que soit l'heure du téléphone — heure d'été comprise. */
export function heureDeParis(quand: Date): { mois: string; minutes: number } {
  const { mois, minutes } = aParis(quand)
  return { mois, minutes }
}

/** La page de l'Almanach à Paris : le mois de Paris — le 31 décembre à 23 h 30 à Londres, c'est déjà le Nouvel An. */
export function pageDeParis(quand: Date) {
  const { annee, mois } = aParis(quand)
  return pageDeLAlmanach(annee, Number(mois))
}

/**
 * Pose l'heure de Paris sur <html>. Les aiguilles tournent d'un angle compté
 * depuis minuit (six degrés la minute, un demi pour les heures), qui ne
 * revient en arrière qu'à minuit : compté sur le cadran seul, le passage de
 * 59 à 0 faisait faire à l'aiguille un tour à l'envers. `data-heure-suivie`
 * dit que l'heure suit depuis plus d'une minute : seulement alors les
 * feuilles animent ce qui change — posée d'emblée, une transition faisait
 * tourner les aiguilles depuis midi à l'ouverture de la page — et pas à
 * minuit, où l'angle revient à zéro.
 */
function poserLHeure(premiere: boolean) {
  const maintenant = new Date()
  const { mois, minutes } = heureDeParis(maintenant)
  const racine = document.documentElement
  racine.dataset.mois = mois
  if (suivi === 'almanach') {
    const page = pageDeParis(maintenant)
    const habitChange = page.clair !== ('clair' in racine.dataset)
    racine.dataset.almanach = page.cle
    if (page.clair) racine.dataset.clair = ''
    else delete racine.dataset.clair
    // Le premier mars à minuit, l'habit passe au clair : la barre du navigateur le suit.
    if (habitChange) teinterLaBarre(suivi)
  } else {
    delete racine.dataset.almanach
    delete racine.dataset.clair
  }
  racine.style.setProperty('--horloge-minutes', `${minutes * 6}deg`)
  racine.style.setProperty('--horloge-heures', `${minutes / 2}deg`)
  const { ciel, vers, fondu } = momentDuCiel(minutes)
  racine.dataset.ciel = ciel
  if (vers) {
    racine.dataset.cielVers = vers
    racine.style.setProperty('--ciel-fondu', fondu!.toFixed(3))
  } else {
    delete racine.dataset.cielVers
    racine.style.removeProperty('--ciel-fondu')
  }
  if (premiere || minutes === 0) delete racine.dataset.heureSuivie
  else racine.dataset.heureSuivie = ''
}

/** Une page qui revient au premier plan : ses minuteurs ont pu dormir, l'heure se relit tout de suite. */
function auRetour() {
  if (document.visibilityState === 'visible' && minuteur !== undefined) poserLHeure(false)
}

/** Lance l'horloge si ce thème en a besoin, l'arrête sinon. */
function suivreLHeure(cible: string | null) {
  const voulue = cible !== null && SUIVENT_L_HEURE.has(cible)
  const avant = suivi
  suivi = voulue ? cible : null
  // D'un thème qui suit l'heure à un autre, l'horloge tourne déjà : seule la page de l'Almanach se pose ou se retire.
  if (voulue && minuteur !== undefined && avant !== cible) poserLHeure(true)
  if (voulue === (minuteur !== undefined)) return
  const racine = document.documentElement
  if (!voulue) {
    clearTimeout(minuteur)
    minuteur = undefined
    document.removeEventListener('visibilitychange', auRetour)
    for (const cle of ['mois', 'ciel', 'cielVers', 'heureSuivie', 'almanach', 'clair']) delete racine.dataset[cle]
    for (const p of PROPRIETES) racine.style.removeProperty(p)
    return
  }
  const prochaine = () => {
    // À la minute pile (et un souffle) : Paris change de minute en même temps que l'horloge du téléphone.
    minuteur = setTimeout(
      () => {
        poserLHeure(false)
        prochaine()
      },
      60_000 - (Date.now() % 60_000) + 50,
    )
  }
  poserLHeure(true)
  prochaine()
  document.addEventListener('visibilitychange', auRetour)
}

/**
 * Pose un thème sur la page : sa feuille d'abord, l'attribut ensuite — posé
 * avant, il laissait un instant les couleurs du thème sur les polices et le
 * décor de Velours. Velours, ou un thème inconnu de cette version de la page,
 * retire l'attribut. Une feuille qui ne vient pas (un déploiement l'a
 * remplacée) laisse la page comme elle était.
 */
async function poser(cle: string | null, camp: string | null = null): Promise<void> {
  const numero = ++demande
  const cible = cle && cle !== 'velours' && connu(cle) ? cle : null
  if (cible && cible !== 'ivoire') {
    try {
      await FEUILLES[`./themes/${cible}.css`]()
    } catch {
      return
    }
  }
  if (numero !== demande) return
  porte = cible
  campPorte = campValide(camp)
  // Un aperçu de l'écran commun ouvert garde son habit, un essai le sien : le thème attend leur fin.
  if (apercu === null && essai === undefined) habiller(cible, campPorte)
}

/**
 * Essayer un thème, dans la loge ou à la boutique : la page entière le porte
 * — rien n'est enregistré ni retenu pour le prochain démarrage, et la carte,
 * à fond, garde ses couleurs (`fonds.ts`). `finirLEssai` rend le thème porté.
 */
export async function essayerTheme(cle: string | null, camp: string | null = null): Promise<void> {
  const numero = ++essaiDemande
  const cible = cle && cle !== 'velours' && connu(cle) ? cle : null
  if (cible && cible !== 'ivoire') {
    try {
      await FEUILLES[`./themes/${cible}.css`]()
    } catch {
      return
    }
  }
  if (numero !== essaiDemande) return
  essai = cible
  campEssaye = campValide(camp)
  if (apercu === null) habiller(cible, campEssaye)
}

/**
 * La fin d'un essai : la page reprend le thème porté. `adopte` — on vient de
 * porter le thème essayé — : il devient le thème porté, sans repasser par
 * l'ancien le temps que le profil enregistré le redise (`porterTheme`).
 */
export function finirLEssai(adopte = false): void {
  essaiDemande++
  if (essai === undefined) return
  if (adopte) {
    porte = essai
    campPorte = campEssaye
    retenir(porte, campPorte)
  }
  essai = undefined
  if (apercu === null) habiller(porte, campPorte)
}

/**
 * Le temps d'un aperçu de l'écran commun (« Mes quiz »), la page prend son
 * habit — Velours, ou Ivoire si l'animateur projette en Ivoire (`theme.ts`) :
 * sous le thème du profil, l'aperçu montrait une question que la salle ne
 * verra jamais ainsi. Rend de quoi remettre le thème du profil.
 */
export function commeLEcranCommun(habit: 'velours' | 'ivoire'): () => void {
  apercu = habit
  habiller(habit === 'ivoire' ? 'ivoire' : null)
  return () => {
    apercu = null
    habiller(essai !== undefined ? essai : porte, essai !== undefined ? campEssaye : campPorte)
  }
}

/** Retient ici le thème et son camp, pour le prochain démarrage. */
function retenir(cle: string | null | undefined, camp: string | null | undefined) {
  try {
    if (cle && cle !== 'velours') localStorage.setItem(CLE, cle)
    else localStorage.removeItem(CLE)
    if (cle && cle !== 'velours' && campValide(camp)) localStorage.setItem(CLE_DU_CAMP, camp!)
    else localStorage.removeItem(CLE_DU_CAMP)
  } catch {
    // Stockage indisponible : le thème vaut pour cette page, et le prochain
    // démarrage attendra le serveur.
  }
}

/**
 * Le thème que le serveur dit porté par le profil connecté ici — null :
 * Velours, et un invité sans profil —, et son camp (`PublicProfile.camp`).
 * Retenu ici pour le prochain démarrage.
 */
export function porterTheme(cle: string | null | undefined, camp?: string | null): Promise<void> {
  lus++
  retenir(cle, camp)
  return poser(cle ?? null, camp ?? null)
}

/**
 * Au démarrage d'une page, le dernier thème porté ici, sans attendre le
 * serveur : sinon chaque ouverture passait par Velours avant de se rhabiller.
 * Le profil lu ensuite a le dernier mot (`porterTheme`, `confirmerTheme`).
 */
export function poserThemeRetenu(): void {
  let cle: string | null = null
  let camp: string | null = null
  try {
    cle = localStorage.getItem(CLE)
    camp = localStorage.getItem(CLE_DU_CAMP)
  } catch {
    return
  }
  if (cle) void poser(cle, camp)
}

/**
 * Le thème du profil connecté ici, demandé au serveur, pour les pages qui ne
 * lisent pas le profil — ses quiz, son compte, le souvenir et le bilan d'une
 * soirée… : celui retenu au démarrage peut dater d'un thème changé sur un
 * autre téléphone, ou d'une session close depuis — et un profil connecté par
 * `/connexion`, qui n'a vu aucune de ses pages ici, n'en a pas encore retenu.
 * Le profil que la page a lu entre-temps a le dernier mot ; sans réponse —
 * hors ligne, un serveur d'avant —, le thème retenu reste.
 */
export async function confirmerTheme(): Promise<void> {
  const avant = lus
  const abandon = new AbortController()
  const minuteur = setTimeout(() => abandon.abort(), DELAI_CONFIRMATION_MS)
  try {
    const res = await fetch(DEPART.theme, { credentials: 'same-origin', signal: abandon.signal })
    if (!res.ok) return
    const { theme, camp } = (await res.json()) as { theme?: unknown; camp?: unknown }
    if (lus !== avant) return
    await porterTheme(typeof theme === 'string' ? theme : null, campValide(camp))
  } catch {
    // Réseau coupé, réponse illisible : l'habillage reste celui du démarrage.
  } finally {
    clearTimeout(minuteur)
  }
}
