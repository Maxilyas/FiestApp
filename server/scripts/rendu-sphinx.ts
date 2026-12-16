// Le Sphinx de l'accueil, au téléphone (l'étape 2 du plan du 24 novembre 2026,
// `retours/2026-11-24/le-sphinx/plan.md` ; la maquette validée, `sphinx.html`
// du même dossier) : la visite pas à pas, au doigt, sur un serveur jetable —
// l'accueil, l'arrivée, chaque réplique, la vitrine des Divins, le Divin du
// moment et sa phrase, le menu, l'énigme, une réponse qui brûle, une fausse, la
// bonne, le mot qui vole, la fin et l'album —, en 360 × 640 et en 390 × 844 ;
// la présentation passée d'un toucher, à qui le Sphinx est déjà apparu (`passer`) ;
// puis « Plus tard » et l'épingle sur l'accueil, la visite rouverte de
// l'épingle, « Plus tard » l'énigme ouverte et sa reprise, ses essais gardés,
// puis la langue au chat, trois essais perdus, l'épingle seule quand
// une soirée attend, l'album d'un non-habitué — et les mots des autres
// qu'il y inscrit, un faux puis un juste —, une phrase reconstituée par
// tous — son dernier mot et ses trois choix, puis Lise, qui la finit avec le
// Sphinx, mot à mot —, moins de mouvement, l'Ivoire et le texte agrandi à
// 130 %.
//
//   npm run build -w client
//   cd server && npx tsx scripts/rendu-sphinx.ts ../export/sphinx
//
// Ce que le propriétaire ne doit pas voir — il joue aussi : les photos ne
// posent que les trois énigmes de la maquette, qu'il a déjà vues (n° 32, 211
// et 146, par `enigmesDuSphinx`), et jamais la vraie phrase d'un Divin : le
// banc lit une phrase inventée à la place de chaque légende
// (`phraseInventeeDuSphinx`, celle de la maquette). Rien de ce qui suit ne
// s'écrit au journal : ni une solution, ni une réponse acceptée.
//
// À chaque photo, ce qui déborde de l'écran ou de son cadre, les cibles de
// doigt sous 44 px, le texte sous 11 px (à 100 %), ce qui passe sous la niche ;
// sur l'accueil, si l'épingle passe sur un bouton. Il sort en erreur si l'un
// d'eux casse (`SEULEMENT=lea,tom` : ces cas seulement ; `LONGUE=1` : une
// phrase inventée de vingt et un mots, la longueur de la plus longue légende ;
// sans dossier, `export/sphinx`).
import { createRequire } from 'node:module'
import { spawnSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { baseDEssai, connexionAnimateur, demarrer, ecrire, inscrireProfil } from '../test/banc'
import { ProfileStore } from '../src/auth/profiles'
import { enigmesDuSphinx, motsDeLaLegende, ORDRE_DU_SPHINX, type Enigme } from '../src/core/sphinx'
import { PASSEUR, PASSEUR_A_CHOISIR } from '../test/passeur'
import { CATEGORIES } from '../../shared/categories'
import { SOUS_LA_NICHE } from './a-l-ecran'

const Database = createRequire(import.meta.url)('better-sqlite3')
const ici = path.dirname(fileURLToPath(import.meta.url))
const sortie = path.resolve(process.argv[2] ?? path.join(ici, '../../export/sphinx'))
mkdirSync(sortie, { recursive: true })
ProfileStore.tirageEclat = () => false
const { chromium } = createRequire(path.join(spawnSync('npm', ['root', '-g'], { encoding: 'utf8' }).stdout.trim(), 'rendu.js'))('playwright')

/**
 * La phrase inventée de la maquette : elle ne dit la règle d'aucun Divin. `LONGUE=1` en pose une de vingt et un mots,
 * inventée elle aussi : les vraies légendes en comptent de dix à vingt et un, et la plus longue doit tenir au-dessus du
 * Sphinx sans qu'aucune ne soit jamais photographiée.
 */
const INVENTEE = process.env.LONGUE
  ? 'Il descend sur qui défie le temps sans jamais perdre l’heure de son rendez-vous ni le fil des jours qui passent'
  : 'Il descend sur qui défie le temps sans jamais perdre l’heure de son rendez-vous'
/** Les trois énigmes de la maquette, que le propriétaire a déjà vues : les seules que les photos montrent. */
const DE_LA_MAQUETTE = ['32', '211', '146'] as const
const enigme = (numero: (typeof DE_LA_MAQUETTE)[number]): Enigme => {
  const e = enigmesDuSphinx().find(x => x.numero === numero)
  if (!e) throw new Error(`l’énigme n° ${numero} n’est plus dans la réserve`)
  return e
}
/** Une réponse qui brûle (elle ne coûte pas d'essai), une fausse, la juste : lues dans la réserve, jamais écrites au journal. */
const reponses = (e: Enigme) => ({ brule: e.presque[0], fausse: 'la pluie', juste: e.acceptees[0] ?? e.solution })

type Ecran = [number, number]
const PETIT: Ecran = [360, 640]
const MOYEN: Ecran = [390, 844]

// Mardi 24 novembre 2026, 10 h à Paris.
const horloge = { t: Date.UTC(2026, 10, 24, 9, 0) }
const jourDe = (t: number) => new Date(t).toISOString().slice(0, 10)
const banc = await demarrer({
  horlogeDuJour: () => horloge.t,
  baseDeLaCampagne: baseDEssai(12 * CATEGORIES.length, { categories: [...CATEGORIES] }),
  // Le Sphinx passe chez chaque habitué, chaque jour : la chance d'une visite se vérifie ailleurs (`sphinx-pur.test.ts`).
  tirageDuSphinx: () => 0,
  enigmesDuSphinx: [enigme('32')],
  phraseInventeeDuSphinx: INVENTEE,
})
const navigateur = await chromium.launch({ headless: true })
const db = () => new Database(banc.quizDbUrl.replace(/^file:/, ''))
const idDe = (login: string) => {
  const d = db()
  try {
    return (d.prepare('SELECT id FROM profiles WHERE login = ?').get(login) as { id: string }).id
  } finally {
    d.close()
  }
}

/** Un habitué : cinq des sept derniers jours joués au quiz du jour, écrits en base (comme `sphinx-accueil.test.ts`). */
function habitue(login: string) {
  const id = idDe(login)
  const d = db()
  try {
    const questions = JSON.stringify(Array.from({ length: 10 }, () => ({ reponses: ['a', 'b'], bonne: 0 })))
    for (let i = 1; i <= 5; i++) {
      const jour = jourDe(horloge.t - i * 24 * 3_600_000)
      d.prepare(`INSERT OR IGNORE INTO jour_tirages (jour, questions, annulees, tire_le) VALUES (?, ?, '[]', 1)`).run(jour, questions)
      d.prepare(`INSERT OR IGNORE INTO jour_parties (profile_id, jour, commencee_le, question, servie_le, points, justes, finie_le, xp) VALUES (?, ?, 1, 10, NULL, 900, 6, 2, 0)`).run(id, jour)
    }
  } finally {
    d.close()
  }
}

/**
 * Les mots qu'un autre habitué a déjà trouvés : des visites résolues les jours d'avant, une par mot, écrites en base —
 * les énigmes y sont des numéros sans réserve, que personne ne voit.
 */
function motsDeTous(login: string, places: readonly number[]) {
  const id = idDe(login)
  const d = db()
  try {
    places.forEach((mot, k) => {
      d.prepare(
        `INSERT OR IGNORE INTO profile_sphinx (profile_id, jour, enigme, divin, etat, essais, reponses, mot, proposee_le, close_le) VALUES (?, ?, ?, ?, 'resolue', 1, '[]', ?, 1, 2)`,
      ).run(id, jourDe(horloge.t - (k + 30) * 24 * 3_600_000), `figurant-${k}`, ORDRE_DU_SPHINX[0], mot)
    })
  } finally {
    d.close()
  }
}

/** Son loup dans sa niche : le coin haut droit de l'accueil est à lui (l'épingle n'y va pas). */
function sonLoup(login: string) {
  const id = idDe(login)
  const d = db()
  try {
    d.prepare('UPDATE profiles SET niche = ? WHERE id = ?').run('loup', id)
    d.prepare('INSERT OR IGNORE INTO profile_compagnons (profile_id, compagnon, prix, rang, created_at) VALUES (?, ?, 0, 1, 1)').run(id, 'loup')
  } finally {
    d.close()
  }
}

/** La réserve que lira la prochaine visite tirée : le serveur la relit à son redémarrage. */
const reserve = async (numero: (typeof DE_LA_MAQUETTE)[number]) => banc.redemarrer({ reglages: { enigmesDuSphinx: [enigme(numero)] } })

/**
 * Ce que la page mesure, à chaque photo : ce qui sort de l'écran, ce qui déborde du cadre du haut (`.sx-haut`) sans y
 * défiler, ce que le haut montre et qui passe sous la boîte ou le menu, les cibles de doigt sous 44 px, le texte sous
 * 11 px (à 100 % : 0,6875 rem), et, l'épingle à l'écran, si elle passe sur un bouton. En texte : `tsx` glisserait des
 * `__name` dans une fonction.
 */
const MESURES = `(() => {
  const W = innerWidth, H = innerHeight
  const nom = el => el.tagName.toLowerCase() + '.' + String(el.className.baseVal ?? el.className).split(' ').filter(Boolean).slice(0, 2).join('.')
  const visible = el => {
    for (let e = el; e && e !== document.documentElement; e = e.parentElement) {
      const s = getComputedStyle(e)
      if (s.visibility === 'hidden' || s.display === 'none' || Number(s.opacity) < 0.05) return false
    }
    const r = el.getBoundingClientRect()
    return r.width > 1 && r.height > 1
  }
  const scene = document.querySelector('.sx-scene')
  const racine = parseFloat(getComputedStyle(document.documentElement).fontSize)
  const dehors = []
  const zone = scene || document.querySelector('.accueil') || document.body
  for (const el of zone.querySelectorAll('.sx-boite, .sx-choix, .sx-parchemin, .sx-focus, .sx-vitrine, .sx-mot-vole, .sx-epingle, .sx-sphinx canvas')) {
    if (!visible(el)) continue
    // Dans le cadre du haut, qui défile, seule sa part visible compte : un problème, plus long qu'une énigme, y défile
    // sur un petit téléphone, et son haut passé sous le bord du cadre n'est pas hors de l'écran (le 25 novembre 2026).
    const b = el.getBoundingClientRect()
    const cadre = el.closest('.sx-haut')?.getBoundingClientRect()
    const r = cadre ? { left: b.left, right: b.right, top: Math.max(b.top, cadre.top), bottom: Math.min(b.bottom, cadre.bottom) } : b
    if (r.left < -1 || r.right > W + 1 || r.top < -1 || r.bottom > H + 1) dehors.push(nom(el) + ' ' + [r.left, r.top, r.right, r.bottom].map(Math.round).join(','))
  }
  // Ce que montre le haut, contre ce qui le borne : la boîte, ou le menu quand il est ouvert.
  const haut = document.querySelector('.sx-haut')
  const montre = haut ? [...haut.children].filter(el => visible(el) && !el.matches('.sx-mot-vole')) : []
  const boite = document.querySelector('.sx-boite')
  const menu = document.querySelector('.sx-choix')
  const sous = []
  // Ce qui dépasse du cadre du haut y défile, coupé par lui : seul compte ce qui s'en voit.
  const cadre = haut ? haut.getBoundingClientRect() : null
  const coupe = r => (cadre ? { left: r.left, right: r.right, top: Math.max(r.top, cadre.top), bottom: Math.min(r.bottom, cadre.bottom) } : r)
  for (const el of montre) {
    const r = coupe(el.getBoundingClientRect())
    for (const b of [boite, menu].filter(x => x && visible(x))) {
      const rb = b.getBoundingClientRect()
      const chevauche = Math.min(r.bottom, rb.bottom) - Math.max(r.top, rb.top)
      const large = Math.min(r.right, rb.right) - Math.max(r.left, rb.left)
      // Le contenu réel du haut : son dernier enfant visible, pas sa boîte entière (une grille centrée).
      if (chevauche > 2 && large > 2) {
        const derniers = [...el.querySelectorAll('*')].filter(visible).map(x => coupe(x.getBoundingClientRect())).filter(x => Math.min(x.bottom, rb.bottom) - Math.max(x.top, rb.top) > 2 && Math.min(x.right, rb.right) - Math.max(x.left, rb.left) > 2)
        if (derniers.length) sous.push(nom(el) + ' sous ' + nom(b) + ' (' + Math.round(chevauche) + ' px)')
      }
    }
  }
  // La solution d'un problème : l'étape que le Sphinx dit — à la dernière, la réponse sous elle — dans la part visible du
  // cadre. La boîte qui grandissait après coup relevait son bas, et la réponse finissait dessous (le 26 novembre 2026).
  const dite = document.querySelector('.sx-solution.sx-montre .sx-solution-fin') || document.querySelector('.sx-solution.sx-montre .sx-courante')
  const etapeCachee = dite && cadre ? (r => Math.max(0, Math.round(Math.max(cadre.top - r.top, r.bottom - cadre.bottom))))(dite.getBoundingClientRect()) : 0
  const coupeDansLeHaut = haut && getComputedStyle(haut).overflowY !== 'auto' && haut.scrollHeight > haut.clientHeight + 1 ? 'le haut déborde de ' + (haut.scrollHeight - haut.clientHeight) + ' px' : null
  const defileLeHaut = haut && getComputedStyle(haut).overflowY === 'auto' && haut.scrollHeight > haut.clientHeight + 1 ? haut.scrollHeight - haut.clientHeight : 0
  // Ce qui le fait défiler : ce qui dépasse le bas de son cadre, nommé.
  const quiDepasse = defileLeHaut && cadre
    ? [...haut.querySelectorAll('*')].filter(visible).filter(el => el.getBoundingClientRect().bottom > cadre.bottom + 1).slice(-3).map(el => nom(el) + ' ' + Math.round(el.getBoundingClientRect().bottom - cadre.bottom) + ' px')
        .concat(['cadre ' + haut.clientHeight + ', voile ' + (getComputedStyle(scene).getPropertyValue('--sx-divin') || 'naturel') + ', montré ' + [...haut.children].filter(visible).map(el => nom(el) + ' ' + el.getBoundingClientRect().height.toFixed(1) + ' (marges ' + getComputedStyle(el).marginTop + ')').join(' + ')])
    : []
  // Les cibles de doigt : ce qu'on touche dans la scène et l'épingle — un lien dans une phrase en est dispensé.
  const cibles = []
  for (const el of [...(scene ? scene.querySelectorAll('button, input, a') : []), ...document.querySelectorAll('.sx-epingle')]) {
    if (!visible(el) || (el.tagName === 'A' && el.closest('p'))) continue
    const r = el.getBoundingClientRect()
    if (r.height < 43.5 || r.width < 43.5) cibles.push(nom(el) + ' ' + Math.round(r.width) + '×' + Math.round(r.height))
  }
  // Le texte : rien sous l'étiquette (11 px à 100 %), hors de ce qui n'est dit qu'à l'oreille.
  const petits = []
  const marcheur = document.createTreeWalker(scene || document.querySelector('.album') || document.body, NodeFilter.SHOW_TEXT)
  for (let t = marcheur.nextNode(); t; t = marcheur.nextNode()) {
    const el = t.parentElement
    if (!el || !t.textContent.trim() || el.closest('.sr-only, .menu-barre, .niche') || !visible(el)) continue
    const taille = parseFloat(getComputedStyle(el).fontSize)
    if (taille < racine * 0.6875 - 0.01) petits.push('« ' + [...t.textContent.trim()].slice(0, 24).join('') + ' » ' + taille + ' px')
  }
  // L'épingle sur l'accueil : rien de ce qu'on touche sous elle.
  const epingle = document.querySelector('.sx-epingle')
  const surUnBouton = []
  if (epingle && visible(epingle)) {
    const e = epingle.getBoundingClientRect()
    for (const el of document.querySelectorAll('a, button, input, [role=button]')) {
      if (el === epingle || epingle.contains(el) || !visible(el)) continue
      const r = el.getBoundingClientRect()
      const x = Math.min(r.right, e.right) - Math.max(r.left, e.left), y = Math.min(r.bottom, e.bottom) - Math.max(r.top, e.top)
      if (x > 0.5 && y > 0.5) surUnBouton.push(nom(el) + ' (' + x.toFixed(1) + ' × ' + y.toFixed(1) + ' px)')
    }
  }
  return {
    large: document.documentElement.scrollWidth > W + 1 ? document.documentElement.scrollWidth : 0,
    // L'accueil tient sur un écran (règle profil.md) : l'épingle y prend sa place sans le faire défiler.
    defilePage: Math.max(0, document.documentElement.scrollHeight - H),
    dehors,
    sous: [...new Set(sous)],
    coupeDansLeHaut,
    etapeCachee,
    defileLeHaut,
    quiDepasse,
    enEnigme: !!document.querySelector('.sx-en-enigme'),
    cibles: [...new Set(cibles)],
    petits: [...new Set(petits)],
    epingle: epingle && visible(epingle) ? (() => { const r = epingle.getBoundingClientRect(); return Math.round(r.left) + ',' + Math.round(r.top) + ' ' + Math.round(r.width) + '×' + Math.round(r.height) })() : null,
    surUnBouton,
  }
})()`

const rapport: Record<string, any> = {}
let n = 0
const ratees: string[] = []

interface Cas {
  cookie: string
  ecran: Ecran
  calme?: boolean
  texte?: number
  /** Une soirée en cours : la réponse de l'accueil réécrite en route, « Revenir chez Hugo » en tête. */
  soiree?: boolean
}

/** Un téléphone, au doigt, sur l'accueil d'un profil. */
async function telephone(cas: Cas) {
  const [w, h] = cas.ecran
  const ctx = await navigateur.newContext({
    viewport: { width: w, height: h },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    ...(cas.calme && { reducedMotion: 'reduce' }),
  })
  const [cle, valeur] = cas.cookie.split('=')
  await ctx.addCookies([{ name: cle, value: valeur, url: banc.url }])
  // Le texte agrandi, posé avant la page : c'est elle qui doit tenir, pas le script qui la ferait sauter.
  if (cas.texte) {
    await ctx.addInitScript({
      content: `document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = 'html { font-size: ${cas.texte}% !important; }'; document.head.append(s) })`,
    })
  }
  const page = await ctx.newPage()
  page.on('pageerror', (e: Error) => {
    console.error('[page]', e.message)
    ratees.push(`erreur dans la page : ${e.message}`)
  })
  if (cas.soiree) {
    await page.route(/\/api\/joueur\/moi\?accueil/, async (route: any) => {
      const reponse = await route.fetch()
      const j = await reponse.json()
      j.enCours = [{ nom: 'Hugo', slug: 'chez-hugo' }]
      await route.fulfill({ response: reponse, json: j })
    })
  }
  return { ctx, page, w, h }
}

/**
 * Une photo, ses mesures, et ce qui casse. Ce que le Sphinx montre au-dessus de lui — la vitrine, le Divin du moment —
 * doit tenir sans défiler, sauf au texte agrandi (`agrandi`) : son voile rétrécit d'abord, puis le cadre défile.
 * L'énigme peut défiler dans son cadre — huit vers —, et le rapport le dit.
 */
async function photo(page: any, cas: string, quoi: string, [w, h]: Ecran, { surAccueil = false, agrandi = cas === 'agrandi' } = {}) {
  await page.waitForTimeout(120)
  const nom = `${String(++n).padStart(2, '0')}-${cas}-${quoi}-${w}x${h}`
  await page.screenshot({ path: path.join(sortie, `${nom}.png`) })
  const m = (await page.evaluate(MESURES)) as any
  const niche = (await page.evaluate(SOUS_LA_NICHE)) as string[]
  m.niche = niche.filter(x => x !== '(pas de niche)')
  rapport[nom] = m
  const casse = [
    m.large && `la page déborde en largeur (${m.large} px)`,
    m.dehors.length && `hors de l’écran : ${m.dehors.join(' ; ')}`,
    m.sous.length && `sous la boîte : ${m.sous.join(' ; ')}`,
    m.coupeDansLeHaut,
    m.etapeCachee > 1 && `l’étape dite passe de ${m.etapeCachee} px hors de son cadre`,
    m.defileLeHaut > 0 && !m.enEnigme && !agrandi && `ce qu’il montre défile de ${m.defileLeHaut} px (${m.quiDepasse.join(', ')})`,
    m.cibles.length && `cibles sous 44 px : ${m.cibles.join(' ; ')}`,
    m.petits.length && `texte sous 11 px : ${m.petits.join(' ; ')}`,
    surAccueil && m.niche.length && `sous la niche : ${m.niche.join(' ; ')}`,
    surAccueil && m.defilePage > 0 && `l’accueil défile de ${m.defilePage} px`,
    m.surUnBouton.length && `l’épingle passe sur ${m.surUnBouton.join(' ; ')}`,
  ].filter(Boolean) as string[]
  const dit = [m.defileLeHaut ? `${m.enEnigme ? 'l’énigme' : 'ce qu’il montre'} défile de ${m.defileLeHaut} px dans son cadre` : null, m.epingle ? `épingle ${m.epingle}` : null].filter(Boolean)
  console.log(`${nom} — ${casse.length ? 'CASSE : ' + casse.join(' · ') : 'tient'}${dit.length ? ' · ' + dit.join(' · ') : ''}`)
  for (const c of casse) ratees.push(`${nom} : ${c}`)
}

// Le doigt sur la boîte, jamais sur un bouton : là où le texte s'écrit, en bas à gauche.
const toucherLaBoite = async (page: any) => {
  const b = await page.locator('.sx-boite').boundingBox()
  await page.touchscreen.tap(b.x + 30, b.y + b.height - 24)
  await page.waitForTimeout(140)
}
/** Le Sphinx a dit ce morceau (sa région lue à l'oreille), et sa réplique est écrite jusqu'à sa dernière lettre. */
async function quandIlADit(page: any, morceau: string) {
  await page.waitForFunction((m: string) => ((globalThis as any).document.querySelector('.sx-boite [aria-live]')?.textContent ?? '').includes(m), morceau, { timeout: 30000 })
  await page.waitForFunction(() => (globalThis as any).document.querySelectorAll('.sx-texte .sx-l:not(.sx-v)').length === 0, null, { timeout: 30000 })
  await page.waitForTimeout(250)
}
/** La boîte attend un toucher (le ▼). */
const enAttente = (page: any) => page.waitForSelector('.sx-boite.sx-attend', { timeout: 30000 })
/** Une réplique : attendue, photographiée si elle a un nom, puis touchée. */
async function replique(page: any, cas: string, quoi: string | null, ecran: Ecran) {
  await enAttente(page)
  await page.waitForTimeout(200)
  if (quoi) await photo(page, cas, quoi, ecran)
  await toucherLaBoite(page)
}
/** Le menu ouvert, puis le choix touché : « J'écoute ! » (0) ou « Plus tard » (1). */
async function choisir(page: any, cas: string, quoi: string | null, ecran: Ecran, rang: 0 | 1) {
  await page.waitForSelector('.sx-choix button', { timeout: 30000 })
  await page.waitForTimeout(250)
  if (quoi) await photo(page, cas, quoi, ecran)
  await page.locator('.sx-choix button').nth(rang).tap()
}
/** L'énigme, tous ses vers à l'écran, la réplique écrite. */
async function lEnigme(page: any) {
  await page.waitForSelector('.sx-parchemin.sx-montre', { timeout: 30000 })
  await page.waitForFunction(() => (globalThis as any).document.querySelectorAll('.sx-vers span:not(.sx-la)').length === 0, null, { timeout: 30000 })
  await page.waitForTimeout(2600)
}
/** Un problème : son récit entier à l'écran, la page descendue jusqu'à sa question, la consigne écrite. */
async function leProbleme(page: any) {
  await page.waitForSelector('.sx-probleme.sx-montre', { timeout: 30000 })
  await page.waitForFunction(() => (globalThis as any).document.querySelectorAll('.sx-recit p:not(.sx-la)').length === 0, null, { timeout: 30000 })
  await page.waitForTimeout(2600)
}
/** Une réponse tapée au doigt, puis « Répondre ». */
async function repondre(page: any, texte: string) {
  await page.locator('#sx-reponse').tap()
  await page.locator('#sx-reponse').fill(texte)
  await page.locator('.sx-reponse button').tap()
  await page.waitForTimeout(250)
}

/** L'accueil d'un profil, ouvert : il attend ses gros boutons. */
async function accueil(page: any) {
  await page.goto(`${banc.url}/`)
  await page.waitForSelector('.accueil-gestes', { timeout: 30000 })
}

/** La visite entière, de l'arrivée à l'album : la maquette, pas à pas. */
async function laVisite(cas: string, cookie: string, ecran: Ecran, e: Enigme) {
  const { ctx, page } = await telephone({ cookie, ecran })
  await accueil(page)
  await page.waitForTimeout(300)
  await photo(page, cas, 'accueil', ecran, { surAccueil: true })
  await page.waitForSelector('.sx-boite.sx-boite-la', { timeout: 30000 })
  await page.waitForTimeout(1500)
  await photo(page, cas, 'arrivee', ecran)
  await enAttente(page)
  // Sa toute première visite : la présentation ne se passe pas.
  if (await page.locator('.sx-passer').count()) ratees.push(`${cas} : « Passer la présentation » à sa toute première visite`)
  await replique(page, cas, 'psst', ecran)
  await replique(page, cas, 'je-suis', ecran)
  await page.waitForTimeout(900)
  await replique(page, cas, 'vitrine', ecran)
  await replique(page, cas, 'les-plus-rares', ecran)
  await replique(page, cas, 'personne-ne-sait', ecran)
  await replique(page, cas, 'le-divin-du-moment', ecran)
  await choisir(page, cas, 'le-menu', ecran, 0)
  await lEnigme(page)
  await photo(page, cas, 'l-enigme', ecran)
  const r = reponses(e)
  if (r.brule) {
    await repondre(page, r.brule)
    await quandIlADit(page, 'Tu brûles')
    await photo(page, cas, 'ca-brule', ecran)
  }
  await repondre(page, r.fausse)
  await quandIlADit(page, 'Le sable a bougé')
  await photo(page, cas, 'une-fausse', ecran)
  await repondre(page, r.juste)
  await quandIlADit(page, 'Exact')
  await photo(page, cas, 'exact', ecran)
  // Le mot né là où était l'énigme, puis la phrase paraît sous lui : il part se ranger un demi-instant après.
  await page.waitForSelector('.sx-mot-vole.sx-montre', { timeout: 15000 })
  await page.waitForTimeout(500)
  await photo(page, cas, 'le-mot', ecran)
  await page.waitForSelector('.sx-focus.sx-montre', { timeout: 15000 })
  await page.waitForTimeout(150)
  await photo(page, cas, 'le-mot-et-sa-place', ecran)
  await page.waitForFunction(() => !!(globalThis as any).document.querySelector('.sx-focus .phrase-sien'), null, { timeout: 15000 })
  await replique(page, cas, 'le-mot-range', ecran)
  await replique(page, cas, 'les-autres', ecran)
  await replique(page, cas, 'la-fin', ecran)
  // Puis l'album, où sa phrase l'attend : la fiche du Divin ouverte, son mot qui s'y retourne.
  await page.waitForURL(/\/profil#collection-avatars-divin/, { timeout: 20000 })
  await page.waitForSelector('.album-phrase', { timeout: 20000 })
  await page.locator('.album-phrase').scrollIntoViewIfNeeded()
  await page.waitForTimeout(1600)
  await photo(page, cas, 'l-album', ecran)
  await ctx.close()
}

const seulement = (process.env.SEULEMENT ?? '').split(',').filter(Boolean)
const veut = (cas: string) => !seulement.length || seulement.includes(cas)

try {
  const admin = await connexionAnimateur(banc.url)
  // Sa page démarre « bientôt » sur une base neuve : ouverte à tous, pour les photos.
  const ouverte = await ecrire(banc.url, '/api/admin/maintenance/pages/sphinx', { etat: 'ouverte' }, admin, 'PUT')
  if (!ouverte.ok) throw new Error(`la page du Sphinx ne s’ouvre pas (${ouverte.status})`)

  const profils: Record<string, string> = {}
  const nouveaux: [string, string, string][] = [
    ['lea', 'Léa', '🦊'],
    ['leaa', 'Léa', '🦊'],
    ['tom', 'Tom', '🐻'],
    ['zoe', 'Zoé', '🐸'],
    ['hugo', 'Hugo', '🦁'],
    ['ines', 'Inès', '🐼'],
    ['marc', 'Marc', '🐶'],
    ['sofia', 'Sofia', '🐙'],
    ['nina', 'Nina', '🦉'],
    ['paul', 'Paul', '🐯'],
    ['ana', 'Ana', '🐨'],
    ['remi', 'Rémi', '🐺'],
    ['rose', 'Rose', '🦄'],
  ]
  for (const [login, nom, avatar] of nouveaux) profils[login] = await inscrireProfil(banc.url, login, nom, avatar)
  for (const k of [1, 2]) await inscrireProfil(banc.url, `figurant${k}`, `Figurant ${k}`, '🐱')
  for (const login of ['lea', 'leaa', 'tom', 'zoe', 'hugo', 'ines', 'marc', 'sofia', 'paul', 'ana', 'remi', 'rose']) habitue(login)
  sonLoup('lea')
  sonLoup('tom')
  // Les autres habitués en ont déjà trouvé quatre : la jauge en dit autant, jamais lesquels.
  const caches = motsDeLaLegende(INVENTEE).flatMap((m, i) => (m.cache ? [i] : []))
  motsDeTous('figurant1', caches.filter((_, k) => k % 2 === 1))
  // Ce qui s'est écrit derrière le dos du serveur ne se lit qu'après son redémarrage : les mots de tous, en mémoire.
  await banc.redemarrer()

  // ── Léa : la visite entière, puis l'album, au petit téléphone puis au grand ──
  if (veut('lea')) {
    await reserve('32')
    await laVisite('lea', profils.lea, PETIT, enigme('32'))
    await laVisite('lea', profils.leaa, MOYEN, enigme('32'))
  }

  // ── Tom : « Plus tard », l'épingle sur l'accueil, rouverte, « Plus tard » dans l'énigme, reprise, et la langue au chat ──
  if (veut('tom')) {
    await reserve('211')
    const { ctx, page } = await telephone({ cookie: profils.tom, ecran: PETIT })
    await accueil(page)
    for (let i = 0; i < 6; i++) await replique(page, 'tom', null, PETIT)
    await choisir(page, 'tom', null, PETIT, 1)
    await replique(page, 'tom', 'plus-tard', PETIT)
    await page.waitForSelector('.sx-epingle', { timeout: 20000 })
    await page.waitForTimeout(800)
    await photo(page, 'tom', 'l-epingle', PETIT, { surAccueil: true })
    await ctx.close()
    // L'épingle reste jusqu'à la fin de son énigme : rouverte sur un autre téléphone, au grand écran, puis touchée.
    const autre = await telephone({ cookie: profils.tom, ecran: MOYEN })
    await accueil(autre.page)
    await autre.page.waitForSelector('.sx-epingle', { timeout: 20000 })
    await autre.page.waitForTimeout(800)
    await photo(autre.page, 'tom', 'l-epingle', MOYEN, { surAccueil: true })
    await autre.page.locator('.sx-epingle').tap()
    await choisir(autre.page, 'tom', 'rouverte', MOYEN, 0)
    await lEnigme(autre.page)
    await photo(autre.page, 'tom', 'l-enigme', MOYEN)
    // Une fausse, puis « Plus tard », l'énigme ouverte (le retour du propriétaire du 24 novembre 2026) : le Sphinx
    // s'épingle, et l'épingle rouvre la même énigme, son essai perdu compté. Une réponse qu'aucune énigme n'attend.
    await repondre(autre.page, 'xylophone')
    await quandIlADit(autre.page, 'Encore deux essais')
    await autre.page.locator('.sx-plus-tard').tap()
    await quandIlADit(autre.page, 'Prends ton temps')
    await replique(autre.page, 'tom', 'plus-tard-dans-l-enigme', MOYEN)
    await autre.page.waitForSelector('.sx-epingle', { timeout: 20000 })
    await autre.page.waitForTimeout(800)
    await photo(autre.page, 'tom', 'l-epingle-apres-l-enigme', MOYEN, { surAccueil: true })
    await autre.page.locator('.sx-epingle').tap()
    await choisir(autre.page, 'tom', 'te-revoila', MOYEN, 0)
    await lEnigme(autre.page)
    const essais = await autre.page.locator('.sx-essais').getAttribute('aria-label')
    if (essais !== '2 essais restants') ratees.push(`tom : l’énigme reprise dit « ${essais} », pas « 2 essais restants »`)
    await photo(autre.page, 'tom', 'l-enigme-reprise', MOYEN)
    await autre.page.locator('.sx-chat').tap()
    await enAttente(autre.page)
    await autre.page.waitForTimeout(300)
    await photo(autre.page, 'tom', 'langue-au-chat', MOYEN)
    await toucherLaBoite(autre.page)
    await replique(autre.page, 'tom', 'un-autre-jour', MOYEN)
    await autre.page.waitForTimeout(1500)
    await photo(autre.page, 'tom', 'parti', MOYEN, { surAccueil: true })
    await autre.ctx.close()
  }

  // ── Rémi et Rose : le Sphinx leur est déjà apparu — la présentation se passe d'un toucher (le souhait du propriétaire
  // du 1er décembre 2026 : « à partir de la seconde visite, passer rapidement le texte ») : Rémi dès « Psst » au petit
  // téléphone, Rose devant la vitrine des Divins au grand ; puis le menu, d'une réplique, et l'énigme ──
  if (veut('passer')) {
    for (const login of ['remi', 'rose']) {
      // Une visite d'avant, écoutée et jouée, close depuis longtemps : la suivante surgit (il en a joué une).
      const d = db()
      try {
        d.prepare(
          `INSERT OR IGNORE INTO profile_sphinx (profile_id, jour, enigme, divin, etat, essais, reponses, proposee_le, ecoutee_le, close_le) VALUES (?, ?, 'figurant-passe', ?, 'perdue', 3, '[]', 1, 1, 2)`,
        ).run(idDe(login), jourDe(horloge.t - 40 * 24 * 3_600_000), ORDRE_DU_SPHINX[0])
      } finally {
        d.close()
      }
    }
    await reserve('211')
    for (const [login, ecran, devant] of [
      ['remi', PETIT, 'psst'],
      ['rose', MOYEN, 'vitrine'],
    ] as const) {
      const cas = `passer-${login}`
      const { ctx, page } = await telephone({ cookie: profils[login], ecran })
      await accueil(page)
      await enAttente(page)
      if (devant === 'vitrine') {
        await toucherLaBoite(page)
        await replique(page, cas, null, ecran)
        await page.waitForTimeout(900)
        await enAttente(page)
      }
      await page.waitForSelector('.sx-passer', { timeout: 10000 })
      await page.waitForTimeout(200)
      await photo(page, cas, `${devant}-et-passer`, ecran)
      await page.locator('.sx-passer').tap()
      await quandIlADit(page, 'Résous mon')
      await choisir(page, cas, 'droit-au-menu', ecran, 0)
      if (await page.locator('.sx-passer').count()) ratees.push(`${cas} : « Passer la présentation » reste au menu`)
      await lEnigme(page)
      await photo(page, cas, 'l-enigme', ecran)
      await ctx.close()
    }
  }

  // ── Zoé : trois essais perdus ──
  if (veut('zoe')) {
    await reserve('146')
    const { ctx, page } = await telephone({ cookie: profils.zoe, ecran: PETIT })
    await accueil(page)
    for (let i = 0; i < 6; i++) await replique(page, 'zoe', null, PETIT)
    await choisir(page, 'zoe', null, PETIT, 0)
    await lEnigme(page)
    for (const [k, mot] of ['la pluie', 'le vent', 'la mer'].entries()) {
      await repondre(page, mot)
      await quandIlADit(page, k === 0 ? 'Encore deux essais' : k === 1 ? 'Plus qu’un essai' : 'Le sable se referme')
    }
    await enAttente(page)
    await page.waitForTimeout(300)
    await photo(page, 'zoe', 'trois-essais-perdus', PETIT)
    await ctx.close()
  }

  // ── Sofia : une soirée l'attend — le Sphinx ne surgit pas, il s'épingle ──
  if (veut('sofia')) {
    await reserve('146')
    const { ctx, page } = await telephone({ cookie: profils.sofia, ecran: PETIT, soiree: true })
    await accueil(page)
    await page.waitForSelector('.sx-epingle', { timeout: 20000 })
    await page.waitForTimeout(2400)
    const surgi = await page.locator('.sx-scene').count()
    if (surgi) ratees.push('sofia : le Sphinx a surgi par-dessus « Revenir chez Hugo »')
    await photo(page, 'sofia', 'soiree-en-cours', PETIT, { surAccueil: true })
    await ctx.close()
  }

  // ── Hugo : moins de mouvement — le texte d'un coup, ni mosaïque, ni sable, ni secousse ──
  if (veut('calme')) {
    await reserve('32')
    const { ctx, page } = await telephone({ cookie: profils.hugo, ecran: PETIT, calme: true })
    await accueil(page)
    await page.waitForSelector('.sx-boite.sx-boite-la', { timeout: 30000 })
    await page.waitForTimeout(400)
    await photo(page, 'calme', 'arrivee', PETIT)
    await replique(page, 'calme', null, PETIT)
    await replique(page, 'calme', 'je-suis', PETIT)
    for (let i = 0; i < 4; i++) await replique(page, 'calme', null, PETIT)
    await choisir(page, 'calme', 'le-menu', PETIT, 0)
    await lEnigme(page)
    await photo(page, 'calme', 'l-enigme', PETIT)
    await ctx.close()
  }

  // ── Inès, sous l'Ivoire : la boîte garde sa nuit et son or ; puis son épingle sur l'accueil clair ──
  if (veut('ivoire')) {
    await reserve('211')
    const r = await ecrire(banc.url, '/api/joueur/moi', { theme: 'ivoire' }, profils.ines, 'PUT')
    if (!r.ok) throw new Error(`l’Ivoire ne se porte pas (${r.status})`)
    const { ctx, page } = await telephone({ cookie: profils.ines, ecran: MOYEN })
    await accueil(page)
    await replique(page, 'ivoire', 'psst', MOYEN)
    await replique(page, 'ivoire', null, MOYEN)
    await page.waitForTimeout(900)
    await replique(page, 'ivoire', 'vitrine', MOYEN)
    for (let i = 0; i < 3; i++) await replique(page, 'ivoire', null, MOYEN)
    await choisir(page, 'ivoire', 'le-menu', MOYEN, 0)
    await lEnigme(page)
    await photo(page, 'ivoire', 'l-enigme', MOYEN)
    await page.keyboard.press('Escape')
    await page.waitForSelector('.sx-epingle', { timeout: 20000 })
    await page.waitForTimeout(800)
    await photo(page, 'ivoire', 'l-epingle', MOYEN, { surAccueil: true })
    await ctx.close()
  }

  // ── Marc : le texte agrandi à 130 % ──
  if (veut('agrandi')) {
    await reserve('146')
    const { ctx, page } = await telephone({ cookie: profils.marc, ecran: PETIT, texte: 130 })
    await accueil(page)
    await replique(page, 'agrandi', 'psst', PETIT)
    await replique(page, 'agrandi', 'je-suis', PETIT)
    await page.waitForTimeout(900)
    await replique(page, 'agrandi', 'vitrine', PETIT)
    for (let i = 0; i < 2; i++) await replique(page, 'agrandi', null, PETIT)
    await replique(page, 'agrandi', 'le-divin-du-moment', PETIT)
    await choisir(page, 'agrandi', 'le-menu', PETIT, 0)
    await lEnigme(page)
    await photo(page, 'agrandi', 'l-enigme', PETIT)
    await repondre(page, 'la pluie')
    await quandIlADit(page, 'Le sable a bougé')
    await photo(page, 'agrandi', 'une-fausse', PETIT)
    await page.locator('.sx-chat').tap()
    await enAttente(page)
    await page.waitForTimeout(300)
    await photo(page, 'agrandi', 'langue-au-chat', PETIT)
    await ctx.close()
  }

  // ── Nina, qui n'est pas une habituée : l'album lui montre la phrase, et comment le devenir ──
  const lAlbum = async (cas: string, cookie: string, ecran: Ecran, divin: string) => {
    const { ctx, page } = await telephone({ cookie, ecran })
    await page.goto(`${banc.url}/profil#collection-avatars-divin`)
    await page.waitForSelector('.album-divins', { timeout: 30000 })
    await page.waitForTimeout(800)
    await page.locator(`.album-case[aria-label^="${divin}"]`).first().tap()
    await page.waitForSelector('.album-phrase', { timeout: 20000 })
    await page.locator('.album-phrase').scrollIntoViewIfNeeded()
    await page.waitForTimeout(800)
    await photo(page, cas, 'l-album', ecran)
    await ctx.close()
  }
  if (veut('nina')) await lAlbum('nina', profils.nina, PETIT, 'Osiris')

  // ── Nina inscrit les mots des autres (le premier retour de la production, le 24 novembre 2026 : « Je vois nulle part
  // où rentrer le mot des autres ») : qui en a, un trait touché, un faux, puis celui que Figurant 1 lui a dit ──
  if (veut('inscrire')) {
    // Une copie : la phrase reconstituée, plus bas, relit `caches` entier.
    const aDire = [...caches]
    for (const ecran of [PETIT, MOYEN]) {
      const { ctx, page } = await telephone({ cookie: profils.nina, ecran })
      await page.goto(`${banc.url}/profil#collection-avatars-divin`)
      await page.waitForSelector('.album-divins', { timeout: 30000 })
      await page.waitForTimeout(800)
      await page.locator('.album-case[aria-label^="Osiris"]').first().tap()
      await page.waitForSelector('.qui-ligne', { timeout: 20000 })
      await page.locator('.phrase-divin').scrollIntoViewIfNeeded()
      await page.waitForTimeout(600)
      await photo(page, 'inscrire', 'qui-a-des-mots', ecran)
      // La ligne garde sa hauteur, quel que soit le nombre de ceux qui ont des mots (la maquette du 6 décembre 2026).
      const hauteur = await page.locator('.qui-ligne').evaluate((b: any) => b.getBoundingClientRect().height)
      if (hauteur > 64) ratees.push(`inscrire ${ecran.join('×')} : la ligne « À qui demander » fait ${Math.round(hauteur)} px`)
      // La fenêtre « À qui demander » : « Pour toi » d'office, puis « Tous », puis on la referme.
      await page.locator('.qui-ligne').tap()
      await page.waitForSelector('.feuille-qui .joueurs-trouves, .feuille-qui .qui-vide', { timeout: 10000 })
      await page.waitForTimeout(400)
      await photo(page, 'inscrire', 'a-qui-demander', ecran)
      await page.locator('.feuille-qui [role="tab"]', { hasText: 'Tous' }).tap()
      await page.waitForTimeout(300)
      await photo(page, 'inscrire', 'a-qui-demander-tous', ecran)
      await page.locator('.feuille-qui .carte-fermer').tap()
      await page.waitForSelector('.feuille-qui', { state: 'detached', timeout: 5000 })
      // La phrase au milieu de l'écran : refermée, la feuille rend le focus à la ligne, et la page la ramène en vue — la
      // phrase collée au haut de l'écran, la cible de son premier trait en sortait.
      await page.locator('.phrase-divin').evaluate((e: any) => e.scrollIntoView({ block: 'center' }))
      // Chaque trait se touche sur 44 px de haut, sans grandir, et sa cible ne déborde pas sur une autre.
      const mal = (await page.evaluate(() => {
        const d = (globalThis as any).document
        return [...d.querySelectorAll('.phrase-a-inscrire')].flatMap((b: any) => {
          const r = b.getBoundingClientRect()
          const x = r.left + r.width / 2
          return [r.top + r.height / 2 - 21, r.top + r.height / 2 + 21].flatMap(y => (d.elementFromPoint(x, y)?.closest('.phrase-a-inscrire') === b ? [] : [`trait ${b.dataset.i} à ${Math.round(y - r.top)} px`]))
        })
      })) as string[]
      for (const m of mal) ratees.push(`inscrire ${ecran.join('×')} : cible courte, ${m}`)
      // Le second mot caché, que Figurant 1 a trouvé : faux d'abord, puis juste.
      const place = aDire[1]
      await page.locator(`.phrase-a-inscrire[data-i="${place}"]`).tap()
      await page.waitForSelector('#phrase-inscrire-mot', { timeout: 10000 })
      await page.locator('.phrase-inscrire').scrollIntoViewIfNeeded()
      await page.waitForTimeout(300)
      await photo(page, 'inscrire', 'le-champ', ecran)
      await page.locator('#phrase-inscrire-mot').fill('tempête')
      await page.locator('.phrase-inscrire button[type="submit"]').tap()
      await page.waitForFunction(() => ((globalThis as any).document.querySelector('.phrase-inscrire-dit')?.textContent ?? '').includes('pas ce mot'), null, { timeout: 10000 })
      await photo(page, 'inscrire', 'un-faux', ecran)
      await page.locator('#phrase-inscrire-mot').fill(motsDeLaLegende(INVENTEE)[place].texte.toUpperCase())
      await page.locator('.phrase-inscrire button[type="submit"]').tap()
      await page.waitForSelector(`.phrase-appris[data-i="${place}"]`, { timeout: 10000 })
      await page.waitForTimeout(1500)
      await photo(page, 'inscrire', 'appris', ecran)
      await ctx.close()
      // Le même mot ne s'inscrit qu'une fois : au second téléphone, il est déjà là ; on recommence sur le suivant.
      aDire.splice(1, 2)
    }
  }

  // ── À qui demander, quand ils sont nombreux (le souhait du propriétaire du 6 décembre 2026 : « quand y'en a trop
  // c'est pas du tout pratique ») : vingt habitués de plus ont des mots — des mots déjà trouvés seulement, pour que la
  // phrase et les cas qui suivent restent ce qu'ils sont —, deux d'entre eux amis de Nina. Sa fiche n'en montre qu'une
  // ligne, de la même hauteur ; la fenêtre les montre tous, cherche un prénom, et ouvre la carte d'un nom touché ──
  if (veut('nombreux')) {
    const trouvesDeTous = caches.filter((_, k) => k % 2 === 1)
    const prenoms = ['Camille', 'Malik', 'Chloé', 'Yanis', 'Lina', 'Théo', 'Ambre', 'Rayan', 'Manon', 'Lucas', 'Emma', 'Gabin', 'Jade', 'Noah', 'Louise', 'Adam', 'Alice', 'Sacha', 'Mila', 'Arthur']
    // Ceux de l'inscription : un emoji de collection, au-dessus de son niveau, se montrerait en 🎉 (`avatarPorte`).
    const visages = ['🐼', '🦁', '🐶', '🐺', '🦄', '🐨', '🐙', '🐸', '🦉', '🐯', '🦊', '🐻']
    for (const [k, nom] of prenoms.entries()) {
      await inscrireProfil(banc.url, `nombreux${k}`, nom, visages[k % visages.length])
      motsDeTous(`nombreux${k}`, trouvesDeTous.filter((_, j) => (j + k) % 3 !== 0).slice(0, 1 + (k % 3)))
    }
    for (const k of [0, 4]) await ecrire(banc.url, `/api/campagne/amis/${idDe(`nombreux${k}`)}/ajout`, {}, profils.nina)
    await banc.redemarrer()
    for (const ecran of [PETIT, MOYEN]) {
      const { ctx, page } = await telephone({ cookie: profils.nina, ecran })
      await page.goto(`${banc.url}/profil#collection-avatars-divin`)
      await page.waitForSelector('.album-divins', { timeout: 30000 })
      await page.waitForTimeout(800)
      await page.locator('.album-case[aria-label^="Osiris"]').first().tap()
      await page.waitForSelector('.qui-ligne', { timeout: 20000 })
      await page.locator('.qui-ligne').evaluate((e: any) => e.scrollIntoView({ block: 'center' }))
      await page.waitForTimeout(600)
      await photo(page, 'nombreux', 'la-ligne', ecran)
      const hauteur = await page.locator('.qui-ligne').evaluate((b: any) => b.getBoundingClientRect().height)
      if (hauteur > 64) ratees.push(`nombreux ${ecran.join('×')} : la ligne « À qui demander » fait ${Math.round(hauteur)} px`)
      await page.locator('.qui-ligne').tap()
      await page.waitForSelector('.feuille-qui .joueurs-trouves', { timeout: 10000 })
      await page.waitForTimeout(400)
      await photo(page, 'nombreux', 'pour-toi', ecran)
      await page.locator('.feuille-qui [role="tab"]', { hasText: 'Tous' }).tap()
      await page.waitForTimeout(300)
      await photo(page, 'nombreux', 'tous', ecran)
      await page.locator('.feuille-qui input[type="search"]').fill('li')
      await page.waitForTimeout(300)
      await photo(page, 'nombreux', 'un-prenom', ecran)
      await page.locator('.feuille-qui .ligne-joueur').first().tap()
      await page.waitForSelector('.carte-joueur', { timeout: 15000 })
      await page.waitForTimeout(800)
      await photo(page, 'nombreux', 'sa-carte', ecran)
      // Rien n'élargit la page, et chaque nom se touche sur 44 px au moins.
      const large = await page.evaluate(() => (globalThis as any).document.documentElement.scrollWidth)
      if (large > ecran[0]) ratees.push(`nombreux ${ecran.join('×')} : la page fait ${large} px de large`)
      await ctx.close()
    }
  }

  // ── Paul : un problème, une visite sur cinq (le 25 novembre 2026) — le passeur de la maquette, que tout le monde
  // connaît : son récit, un nombre faux, le juste, son mot, puis la solution pas à pas ──
  if (veut('probleme')) {
    await banc.redemarrer({ reglages: { enigmesDuSphinx: [PASSEUR] } })
    const cas = 'probleme'
    const { ctx, page } = await telephone({ cookie: profils.paul, ecran: PETIT })
    await accueil(page)
    for (let i = 0; i < 6; i++) await replique(page, cas, null, PETIT)
    await choisir(page, cas, null, PETIT, 0)
    await leProbleme(page)
    await photo(page, cas, 'le-probleme', PETIT)
    await repondre(page, '5')
    await quandIlADit(page, 'Le sable a bougé')
    await photo(page, cas, 'un-nombre-faux', PETIT)
    await repondre(page, '7')
    await quandIlADit(page, 'Exact')
    await page.waitForFunction(() => !!(globalThis as any).document.querySelector('.sx-focus .phrase-sien'), null, { timeout: 20000 })
    await replique(page, cas, 'son-mot', PETIT)
    await choisir(page, cas, 'voir-la-solution', PETIT, 0)
    const etapes = PASSEUR.probleme!.explication.length
    for (let i = 1; i <= etapes; i++) await replique(page, cas, i === 1 || i === 4 || i === etapes ? `la-solution-${i}` : null, PETIT)
    await replique(page, cas, 'apres-la-solution', PETIT)
    await ctx.close()
  }

  // ── Ana : le même, à choisir — une mauvaise carte, d'un seul toucher, puis la solution, toujours ──
  if (veut('probleme-choix')) {
    await banc.redemarrer({ reglages: { enigmesDuSphinx: [PASSEUR_A_CHOISIR] } })
    const cas = 'probleme-choix'
    const { ctx, page } = await telephone({ cookie: profils.ana, ecran: MOYEN })
    await accueil(page)
    for (let i = 0; i < 6; i++) await replique(page, cas, null, MOYEN)
    await choisir(page, cas, null, MOYEN, 0)
    await leProbleme(page)
    await photo(page, cas, 'le-probleme', MOYEN)
    await page.locator('.sx-propositions button').nth(0).tap()
    await quandIlADit(page, 'Le sable se referme')
    await photo(page, cas, 'une-mauvaise-carte', MOYEN)
    await replique(page, cas, null, MOYEN)
    await replique(page, cas, 'regarde', MOYEN)
    for (let i = 1; i <= PASSEUR.probleme!.explication.length; i++) await replique(page, cas, i === 2 ? 'la-solution-2' : null, MOYEN)
    await replique(page, cas, 'un-autre-jour', MOYEN)
    await ctx.close()
  }

  // ── Une phrase reconstituée par tous : entière sous son voile, et le Sphinx passe au Divin suivant ──
  // Elle ne s'impose plus (la décision du 24 novembre 2026) : Marc trouve le dernier mot, et le Sphinx lui propose de la
  // lire ; Nina la voit annoncée sur son accueil, puis sa fiche, « La phrase est retrouvée : la lire », et ses mots qui se
  // retournent ; Inès, l'annonce en 390 × 844.
  if (veut('reconstituee')) {
    // Tous les mots qui manquent encore, sauf un, que Marc trouvera. Lus en base : les cas d'avant ont gagné des mots
    // tirés de la graine de leur profil, neuve à chaque lancement — en laisser un d'office (le premier), c'était, une
    // fois sur quelques-unes, laisser un mot déjà trouvé : la phrase était entière avant lui, et son menu ne venait pas.
    const trouves = new Set(
      (() => {
        const d = db()
        try {
          return (d.prepare('SELECT mot FROM profile_sphinx WHERE divin = ? AND mot IS NOT NULL').all(ORDRE_DU_SPHINX[0]) as { mot: number }[]).map(r => r.mot)
        } finally {
          d.close()
        }
      })(),
    )
    const manquent = caches.filter(i => !trouves.has(i))
    if (manquent.length < 2) throw new Error(`la phrase inventée n’a plus que ${manquent.length} mot(s) à trouver : Marc ne peut pas trouver le dernier`)
    motsDeTous('figurant2', manquent.slice(1))
    // Huit jours plus tard : les énigmes résolues aujourd'hui hors du rythme que suit la chance du mot neuf
    // (`chanceDuMotNeuf`, `JOURS_DU_RYTHME`), elle est entière — sans quoi Marc aurait pu ne recevoir qu'un mot déjà
    // trouvé, et la phrase ne se serait pas reconstituée sous ses yeux.
    horloge.t += 8 * 24 * 3_600_000
    // Marc, venu pour l'occasion : sa première visite, quoi que les autres cas aient joué aujourd'hui.
    const marc = await inscrireProfil(banc.url, 'marc2', 'Marc', '🐶')
    habitue('marc2')
    await reserve('32')
    {
      const cas = 'reconstituee'
      const { ctx, page } = await telephone({ cookie: marc, ecran: PETIT })
      await accueil(page)
      await page.waitForSelector('.sx-boite.sx-boite-la', { timeout: 30000 })
      for (let i = 0; i < 6; i++) await replique(page, cas, null, PETIT)
      await choisir(page, cas, null, PETIT, 0)
      await lEnigme(page)
      await repondre(page, reponses(enigme('32')).juste)
      await quandIlADit(page, 'Exact')
      await page.waitForFunction(() => !!(globalThis as any).document.querySelector('.sx-focus .phrase-sien'), null, { timeout: 15000 })
      await replique(page, cas, 'le-dernier-mot', PETIT)
      await choisir(page, cas, 'la-lire-ou-pas', PETIT, 0)
      await quandIlADit(page, 'La voici')
      await page.waitForTimeout(800)
      await photo(page, cas, 'la-voici', PETIT)
      await ctx.close()
    }
    for (const [qui, ecran] of [
      ['nina', PETIT],
      ['ines', MOYEN],
    ] as const) {
      const cas = `annonce-${qui}`
      const { ctx, page } = await telephone({ cookie: profils[qui], ecran })
      await accueil(page)
      await page.waitForSelector('.annonce-phrase', { timeout: 20000 })
      await page.waitForTimeout(600)
      await photo(page, cas, 'l-accueil', ecran, { surAccueil: true })
      if (qui === 'nina') {
        // « La voir » : la fiche du Divin s'ouvre dans l'album, le choix l'y attend.
        await page.locator('.annonce-phrase-ligne').tap()
        await page.waitForURL(/\/profil#collection-avatars-divin/, { timeout: 20000 })
        await page.waitForSelector('.album-phrase-lire', { timeout: 20000 })
        await page.locator('.album-phrase').scrollIntoViewIfNeeded()
        await page.waitForTimeout(800)
        await photo(page, cas, 'la-fiche', ecran)
        await page.locator('.album-phrase-lire').tap()
        await page.waitForSelector('.dialog', { timeout: 20000 })
        await photo(page, cas, 'la-lire', ecran)
        await page.locator('.dialog button[type="submit"]').tap()
        await page.waitForSelector('.album-phrase .phrase-neuf', { timeout: 20000 })
        await page.waitForTimeout(1600)
        await photo(page, cas, 'lue', ecran)
      }
      await ctx.close()
    }

    // ── Lise la finit avec le Sphinx (le choix du propriétaire du 26 novembre 2026) : choisie depuis l'album, sa visite
    // parle de la suite plutôt que du Divin du moment, lui en souffle un mot, puis l'album dit la phrase qu'elle finit ──
    const lise = await inscrireProfil(banc.url, 'lise', 'Lise', '🦋')
    habitue('lise')
    await reserve('32')
    const choisie = await ecrire(banc.url, '/api/joueur/sphinx/finir', { divin: ORDRE_DU_SPHINX[0] }, lise)
    if (!choisie.ok) throw new Error(`Lise ne peut pas finir la phrase retrouvée (${choisie.status})`)
    {
      const cas = 'finir'
      const { ctx, page } = await telephone({ cookie: lise, ecran: PETIT })
      await accueil(page)
      await page.waitForSelector('.sx-boite.sx-boite-la', { timeout: 30000 })
      for (let i = 0; i < 5; i++) await replique(page, cas, null, PETIT)
      await replique(page, cas, 'la-suite', PETIT)
      await choisir(page, cas, null, PETIT, 0)
      await lEnigme(page)
      await repondre(page, reponses(enigme('32')).juste)
      await quandIlADit(page, 'Exact')
      await page.waitForFunction(() => !!(globalThis as any).document.querySelector('.sx-focus .phrase-sien'), null, { timeout: 15000 })
      await quandIlADit(page, 'tu l’auras finie toi-même')
      await replique(page, cas, 'encore-des-mots', PETIT)
      await page.waitForURL(/\/profil#collection-avatars-divin/, { timeout: 20000 })
      await page.waitForSelector('.album-phrase-suite', { timeout: 20000 })
      await page.locator('.album-phrase').scrollIntoViewIfNeeded()
      await page.waitForTimeout(1600)
      await photo(page, cas, 'l-album', PETIT)
      await ctx.close()
    }
  }

  // ── Les trois énigmes (le plan du 13 décembre 2026) : la règle en colère à qui connaît déjà le Sphinx, sans qu'on puisse
  // la passer ; la présentation à qui ne l'a jamais vu ; le tableau, son énigme, une fausse, « Plus tard » et l'épingle ;
  // le binôme qui la trouve, ce qu'il lit des autres ; la nouvelle dite à l'autre ; et le mot de tous. Les trois énigmes
  // de la maquette seules, qu'il connaît : rien d'autre ne s'y pose. ──
  if (veut('manche')) {
    const cas = 'manche'
    // Le tirage du soir (le choix du propriétaire du 13 décembre 2026) : tous quatre sont passés hier, et la nuit les tire
    // dans cet ordre — Manon, Julie, Théo, puis Lucas avec Manon.
    const ordre: string[] = []
    const reglages = { troisEnigmes: true, enigmesDuSphinx: DE_LA_MAQUETTE.map(enigme), ordreDuTirageDuSphinx: (p: string) => ordre.indexOf(p) }
    await banc.redemarrer({ reglages })
    const j: Record<string, string> = {}
    for (const [login, nom, avatar] of [
      ['manon', 'Manon', '🦊'],
      ['julie', 'Julie', '🐰'],
      ['theo', 'Théo', '🐻'],
      ['lucas', 'Lucas', '🐸'],
    ] as const) {
      j[login] = await inscrireProfil(banc.url, login, nom, avatar)
      habitue(login)
    }
    // Manon connaît le Sphinx : une visite d'avant, perdue — à elle, il dira la règle en colère.
    const d = db()
    try {
      // Un Sphinx neuf : les visites des cas d'avant ont posé les trois énigmes de la maquette — une pièce déjà posée à
      // quelqu'un ne se repose jamais dans une manche, qui ne s'ouvrait donc pas après eux —, et leurs mots auraient
      // avancé le Divin du moment.
      d.prepare('DELETE FROM profile_sphinx').run()
      d.prepare(
        `INSERT INTO profile_sphinx (profile_id, jour, enigme, divin, etat, essais, reponses, proposee_le, ecoutee_le, close_le) VALUES (?, ?, 'figurant-v', ?, 'perdue', 3, '[]', 1, 1, 2)`,
      ).run(idDe('manon'), jourDe(horloge.t - 20 * 24 * 3_600_000), ORDRE_DU_SPHINX[0])
      for (const login of ['manon', 'julie', 'theo', 'lucas']) {
        ordre.push(idDe(login))
        d.prepare(`INSERT INTO profile_sphinx (profile_id, jour, enigme, divin, etat, proposee_le) VALUES (?, ?, '', '', 'candidat', 1)`).run(
          idDe(login),
          `candidat:${jourDe(horloge.t - 24 * 3_600_000)}`,
        )
      }
    } finally {
      d.close()
    }
    await banc.redemarrer({ reglages })
    const laManche = (page: any) => page.waitForSelector('.sx-manche.sx-montre', { timeout: 30000 })
    const sonEnigme = async (page: any) => {
      await page.waitForSelector('.sx-de-la-manche.sx-montre #sx-reponse-manche', { timeout: 30000 })
      await page.waitForFunction(() => (globalThis as any).document.querySelectorAll('.sx-de-la-manche.sx-montre .sx-vers span:not(.sx-la)').length === 0, null, { timeout: 30000 })
      await page.waitForTimeout(1800)
    }
    const repondreManche = async (page: any, texte: string) => {
      await page.locator('#sx-reponse-manche').tap()
      await page.locator('#sx-reponse-manche').fill(texte)
      await page.locator('.sx-de-la-manche .sx-reponse button').tap()
      await page.waitForTimeout(250)
    }
    /** Le toucher sur la boîte jusqu'à son énigme, sans photo : ce que l'on a déjà regardé chez une autre. */
    const jusquASonEnigme = async (page: any) => {
      // Une dizaine de répliques, écrites lettre à lettre : une minute et demie au plus.
      const fin = Date.now() + 90_000
      while (Date.now() < fin && !(await page.locator('.sx-de-la-manche.sx-montre #sx-reponse-manche').count())) {
        if (await page.locator('.sx-boite.sx-attend').count()) await toucherLaBoite(page)
        await page.waitForTimeout(300)
      }
      await sonEnigme(page)
    }
    /** La pièce d'une énigme de la manche, retrouvée par ses vers : la page ne reçoit sa réponse qu'une fois close. */
    const sienneDe = async (cookie: string) => {
      const r = await fetch(`${banc.url}/api/joueur/sphinx`, { headers: { Cookie: cookie } }).then(x => x.json() as Promise<any>)
      const e = r.manche.enigmes.find((x: any) => x.sienne)
      return { id: e.id as number, piece: DE_LA_MAQUETTE.map(enigme).find(p => p.vers.join('\n') === e.vers.join('\n'))! }
    }
    const pasPassable = (page: any, ou: string) =>
      page.locator('.sx-passer').count().then((c: number) => c && ratees.push(`${cas} : « Passer la présentation » ${ou}`))

    // Manon, la première tirée : la manche s'est ouverte à la nuit, le Sphinx en colère dit la règle — rien ne se passe.
    {
      const { ctx, page } = await telephone({ cookie: j.manon, ecran: PETIT })
      await accueil(page)
      await page.waitForSelector('.sx-scene.sx-colere .sx-boite.sx-boite-la', { timeout: 30000 })
      await page.waitForTimeout(1600)
      await photo(page, cas, 'colere-arrivee', PETIT)
      await pasPassable(page, 'pendant la colère')
      await replique(page, cas, 'colere-nom', PETIT)
      await replique(page, cas, 'colere-je-sais-tout', PETIT)
      await replique(page, cas, 'colere-parlez-vous', PETIT)
      await laManche(page)
      await replique(page, cas, 'regle-trois-enigmes', PETIT)
      await replique(page, cas, 'regle-la-tienne', PETIT)
      await replique(page, cas, 'regle-trois-jours', PETIT)
      if (await page.locator('.sx-scene.sx-colere').count()) ratees.push(`${cas} : le Sphinx est encore en colère au bout de la règle`)
      await replique(page, cas, 'regle-a-vous-tous', PETIT)
      await sonEnigme(page)
      await photo(page, cas, 'son-enigme', PETIT)
      await repondreManche(page, 'la pluie')
      await quandIlADit(page, 'Encore deux essais')
      await photo(page, cas, 'une-fausse', PETIT)
      await page.locator('.sx-de-la-manche .sx-plus-tard').tap()
      await replique(page, cas, 'plus-tard', PETIT)
      await page.waitForSelector('.sx-epingle', { timeout: 20000 })
      await page.waitForTimeout(800)
      await photo(page, cas, 'l-epingle', PETIT, { surAccueil: true })
      await ctx.close()
    }

    // Julie ne l'a jamais vu : la présentation des Divins d'abord, sans reproche, puis la règle — au grand téléphone.
    horloge.t += 60_000
    {
      const { ctx, page } = await telephone({ cookie: j.julie, ecran: MOYEN })
      await accueil(page)
      await page.waitForSelector('.sx-boite.sx-boite-la', { timeout: 30000 })
      if (await page.locator('.sx-scene.sx-colere').count()) ratees.push(`${cas} : en colère contre qui ne l’a jamais vu`)
      await replique(page, cas, 'julie-psst', MOYEN)
      for (let i = 0; i < 5; i++) await replique(page, cas, null, MOYEN)
      await pasPassable(page, 'à sa première manche')
      await laManche(page)
      await replique(page, cas, 'julie-le-tableau', MOYEN)
      await jusquASonEnigme(page)
      await photo(page, cas, 'julie-son-enigme', MOYEN)
      await ctx.close()
    }
    // Théo, le troisième tiré : la dernière énigme ; puis Lucas, qui rejoint Manon.
    horloge.t += 60_000
    {
      const { ctx, page } = await telephone({ cookie: j.theo, ecran: PETIT })
      await accueil(page)
      await jusquASonEnigme(page)
      await ctx.close()
    }
    horloge.t += 60_000
    {
      const { ctx, page } = await telephone({ cookie: j.lucas, ecran: PETIT })
      await accueil(page)
      await jusquASonEnigme(page)
      await photo(page, cas, 'lucas-avec-manon', PETIT)
      const { piece } = await sienneDe(j.lucas)
      await repondreManche(page, reponses(piece).juste)
      await quandIlADit(page, 'Exact')
      await photo(page, cas, 'lucas-exact', PETIT)
      await quandIlADit(page, 'sur trois')
      await replique(page, cas, 'lucas-une-sur-trois', PETIT)
      // Le tableau : une autre énigme se lit d'un toucher, sans champ — seuls ses membres y répondent.
      await enAttente(page)
      await page.locator('.sx-carte').nth(1).tap()
      await page.waitForSelector('.sx-de-la-manche.sx-montre .sx-retour', { timeout: 15000 })
      await page.waitForTimeout(500)
      await photo(page, cas, 'lucas-lit-une-autre', PETIT)
      if (await page.locator('.sx-de-la-manche.sx-montre #sx-reponse-manche').count()) ratees.push(`${cas} : un champ sur l’énigme d’un autre`)
      await page.locator('.sx-retour').tap()
      await laManche(page)
      await toucherLaBoite(page)
      await ctx.close()
    }

    // Manon revient : son binôme a trouvé — la nouvelle, une fois, sans dire qui.
    horloge.t += 60_000
    {
      const { ctx, page } = await telephone({ cookie: j.manon, ecran: PETIT })
      await accueil(page)
      await page.waitForSelector('.sx-boite.sx-boite-la', { timeout: 30000 })
      await replique(page, cas, 'manon-trouvee', PETIT)
      // Sa réponse ne lui est plus dite d'office (le choix du propriétaire du 16 décembre 2026) : la chercher elle-même,
      // ou la voir. Elle la cherche — après le compte.
      await choisir(page, cas, 'manon-le-choix', PETIT, 0)
      await replique(page, cas, 'manon-le-compte', PETIT)
      await page.waitForSelector('.sx-de-la-manche.sx-montre #sx-reponse-manche', { timeout: 30000 })
      await page.waitForTimeout(1800)
      await photo(page, cas, 'manon-la-cherche', PETIT)
      if (!(await page.locator('.sx-de-la-manche.sx-montre .sx-voir').count())) ratees.push(`${cas} : pas de « Voir la réponse » sur l’énigme qu’elle cherche`)
      if (await page.locator('.sx-de-la-manche.sx-montre .sx-solution-manche').count()) ratees.push(`${cas} : sa réponse se dit avant qu’elle la demande`)
      // Plus tard : elle y reviendra — l'album la gardera, la manche close.
      await page.locator('.sx-de-la-manche.sx-montre .sx-plus-tard').tap()
      await page.waitForTimeout(800)
      await ctx.close()
    }
    // Julie et Théo trouvent les leurs — la troisième clôt la manche, et souffle le même mot à tous.
    for (const qui of ['julie', 'theo']) {
      horloge.t += 60_000
      const { id, piece } = await sienneDe(j[qui])
      const r = await ecrire(banc.url, '/api/joueur/sphinx', { geste: 'repondre', enigme: id, reponse: reponses(piece).juste }, j[qui])
      if (!r.ok) ratees.push(`${cas} : ${qui} ne répond pas (${r.status})`)
    }
    horloge.t += 60_000
    {
      const { ctx, page } = await telephone({ cookie: j.manon, ecran: PETIT })
      await accueil(page)
      await page.waitForSelector('.sx-boite.sx-boite-la', { timeout: 30000 })
      await replique(page, cas, 'manon-les-trois', PETIT)
      await page.waitForSelector('.sx-mot-vole.sx-montre', { timeout: 15000 })
      await page.waitForTimeout(500)
      await photo(page, cas, 'manon-le-mot', PETIT)
      await page.waitForFunction(() => !!(globalThis as any).document.querySelector('.sx-focus .phrase-sien'), null, { timeout: 15000 })
      // Le mot rangé, il dit combien vous étiez : chacun le reçoit.
      await replique(page, cas, 'manon-vous-etiez', PETIT)
      await page.waitForURL(/\/profil#collection-avatars-divin/, { timeout: 20000 })
      await page.waitForSelector('.album-phrase', { timeout: 20000 })
      await page.locator('.album-phrase').scrollIntoViewIfNeeded()
      await page.waitForTimeout(1600)
      await photo(page, cas, 'manon-l-album', PETIT)
      // Son énigme, qu'elle n'a pas fini de chercher, l'attend sous la phrase : touchée, sa feuille.
      if (!(await page.locator('.a-chercher-ligne').count())) ratees.push(`${cas} : l’album ne garde pas l’énigme que Manon cherche`)
      else {
        await page.locator('.a-chercher-ligne').tap()
        await page.waitForSelector('.feuille-rattrapage .rattrapage-enigme', { timeout: 15000 })
        await page.waitForTimeout(700)
        await photo(page, cas, 'manon-a-chercher-dans-l-album', PETIT)
        if (await page.locator('.feuille-rattrapage .rattrapage-reponse').count()) ratees.push(`${cas} : l’album dit sa réponse avant qu’elle la demande`)
      }
      await ctx.close()
    }

    // Nina n'en était pas : sous la phrase, une ligne discrète lui dit qu'un mot a été trouvé ; touchée, elle le rattrape —
    // ses trois énigmes, seule, ou le mot tout de suite (le choix du propriétaire du 13 décembre 2026).
    horloge.t += 60_000
    {
      const nina = await inscrireProfil(banc.url, 'nina-m', 'Nina', '🐼')
      const lu = await fetch(`${banc.url}/api/joueur/sphinx`, { headers: { Cookie: nina } }).then(x => x.json() as Promise<any>)
      const r = lu.rattrapages?.[0]
      if (!r) ratees.push(`${cas} : rien à rattraper pour qui n’en était pas`)
      else {
        const { ctx, page } = await telephone({ cookie: nina, ecran: PETIT })
        await page.goto(`${banc.url}/profil#collection-avatars-divin`)
        await page.waitForSelector('.album-divins', { timeout: 30000 })
        await page.waitForTimeout(800)
        await page.locator(`.album-case[aria-label^="${r.divin.nom}"]`).first().tap()
        await page.waitForSelector('.album-phrase .rattrapage-ligne', { timeout: 20000 })
        await page.locator('.rattrapage-ligne').scrollIntoViewIfNeeded()
        await page.waitForTimeout(800)
        await photo(page, cas, 'nina-la-ligne', PETIT)
        await page.locator('.rattrapage-ligne').tap()
        await page.waitForSelector('.rattrapage-choix', { timeout: 20000 })
        await page.waitForTimeout(600)
        await photo(page, cas, 'nina-le-choix', PETIT)
        await page.getByRole('button', { name: 'Résoudre ses trois énigmes' }).tap()
        await page.waitForSelector('.rattrapage-enigme', { timeout: 20000 })
        await page.waitForTimeout(400)
        await photo(page, cas, 'nina-les-enigmes', PETIT)
        // Ses énigmes, retrouvées par leurs vers : la page ne reçoit leur réponse qu'une fois closes.
        const ouvertes = await ecrire(banc.url, '/api/joueur/sphinx/rattrapage', { manche: r.manche, geste: 'ouvrir' }, nina).then(x => x.json() as Promise<any>)
        const pieceDe = (place: number) => {
          const e = ouvertes.rattrapage.enigmes.find((x: any) => x.place === place)
          return DE_LA_MAQUETTE.map(enigme).find(p => p.vers.join('\n') === e.vers.join('\n'))!
        }
        const repondre = async (place: number, texte: string, attendu: string) => {
          const champ = page.locator(`#rattrapage-enigme-${place}`).locator('xpath=..').locator('input')
          await champ.tap()
          await champ.fill(texte)
          await page.locator(`#rattrapage-enigme-${place}`).locator('xpath=..').getByRole('button', { name: 'Répondre' }).tap()
          await page.waitForFunction(
            ([p, a]: readonly [number, string]) => !!(globalThis as any).document.querySelector(`#rattrapage-enigme-${p}-essais`)?.textContent?.includes(a),
            [place, attendu] as const,
            { timeout: 15000 },
          )
          await page.waitForTimeout(300)
        }
        await repondre(1, reponses(pieceDe(1)).fausse, 'Ce n’est pas ça')
        await photo(page, cas, 'nina-une-fausse', PETIT)
        await repondre(1, reponses(pieceDe(1)).juste, 'Juste')
        await repondre(2, reponses(pieceDe(2)).juste, 'Juste')
        await page.locator('#rattrapage-enigme-3').scrollIntoViewIfNeeded()
        const champ = page.locator('#rattrapage-enigme-3').locator('xpath=..').locator('input')
        await champ.tap()
        await champ.fill(reponses(pieceDe(3)).juste)
        await page.locator('#rattrapage-enigme-3').locator('xpath=..').getByRole('button', { name: 'Répondre' }).tap()
        await page.waitForSelector('.rattrapage-mot', { timeout: 15000 })
        await page.waitForTimeout(500)
        await photo(page, cas, 'nina-le-mot', PETIT)
        await page.getByRole('button', { name: 'Le voir dans sa phrase' }).tap()
        await page.waitForSelector('.album-phrase .phrase-appris', { timeout: 15000 })
        if (await page.locator('.rattrapage-ligne').count()) ratees.push(`${cas} : la ligne reste, le mot rattrapé`)
        await page.waitForTimeout(1600)
        await photo(page, cas, 'nina-dans-sa-phrase', PETIT)
        await ctx.close()
      }
    }
  }

  // ── Une énigme plus longue que son cadre (le retour du 13 décembre 2026, la capture d'un iPhone : une charade de
  // treize vers coupée au bord du cadre, ni champ ni « Plus tard » — son cadre ne défilait pas au doigt sous Safari).
  // Trois pièces inventées de quatorze vers ; aux tailles d'un petit téléphone et d'un iPhone dans Safari, sa barre
  // dépliée : le vers qui paraît reste sous les yeux, le champ et « Plus tard » arrivent dans le cadre, et le doigt le
  // fait défiler jusqu'à son premier vers. Chromium seulement : ce que Safari fait d'un cadre qui refuse les gestes ne
  // se rejoue pas ici, `sphinx-ecran.test.ts` garde la règle. ──
  if (veut('longue')) {
    const cas = 'longue'
    const longue = (numero: string, difficulte: Enigme['difficulte'], solution: string, fin: string[]): Enigme => ({
      numero,
      sorte: 'enigme',
      difficulte,
      vers: [
        'Je te suis pas à pas sans jamais te toucher,',
        'Du matin jusqu’au soir attachée à tes pieds ;',
        'Plus grande à ton réveil que tu ne l’es toi-même,',
        'Je rapetisse à midi, quand le soleil est roi,',
        'Puis je m’allonge encore à mesure qu’il baisse,',
        'Et je m’étire au mur comme un géant qui dort.',
        'Je n’ai ni voix ni poids, ni chaleur ni visage,',
        'Je passe sur les eaux sans jamais me mouiller,',
        'Je traverse le feu sans jamais me brûler,',
        'Et l’on me marche dessus sans me faire aucun mal.',
        ...fin,
      ],
      solution,
      acceptees: [solution.toLowerCase()],
      presque: [],
      page: '1',
      facSimile: 'https://fr.wikisource.org/',
    })
    const LONGUES = [
      longue('9101', 'facile', 'ombre', ['Les enfants, quelquefois, s’amusent à me fuir ;', 'Les peureux, dans la nuit, me prennent pour un autre.', 'Éteins donc ta lumière, et je m’en vais sans bruit :', 'Qui suis-je, moi qui meurs dès que le jour s’en va ?']),
      longue('9102', 'moyenne', 'reflet', ['Je double ton sourire au fond d’une fontaine,', 'Et je tremble avec l’eau quand le vent la caresse.', 'Penche-toi sur le puits, je monte à ta rencontre :', 'Qui suis-je, moi qui fuis dès que l’onde se ride ?']),
      longue('9103', 'difficile', 'silhouette', ['Un peintre, d’un seul trait, me découpe au ciseau,', 'Et je tiens tout entière au bord d’un papier noir.', 'On me devine au loin avant de te connaître :', 'Qui suis-je, moi qu’on voit sans voir un seul visage ?']),
    ]
    // Le lendemain de tout ce qui précède : une manche neuve peut s'ouvrir, et Ada, passée la veille, y est tirée la première.
    horloge.t += 24 * 3_600_000
    const ada = await inscrireProfil(banc.url, 'ada', 'Ada', '🦉')
    habitue('ada')
    const d = db()
    try {
      // Elle connaît le Sphinx, et la règle des trois énigmes : droit à son énigme.
      d.prepare(
        `INSERT INTO profile_sphinx (profile_id, jour, enigme, divin, etat, essais, reponses, proposee_le, ecoutee_le, close_le) VALUES (?, ?, 'figurant-a', ?, 'perdue', 3, '[]', 1, 1, 2)`,
      ).run(idDe('ada'), jourDe(horloge.t - 20 * 24 * 3_600_000), ORDRE_DU_SPHINX[0])
      d.prepare(`INSERT INTO profile_sphinx (profile_id, jour, enigme, divin, etat, proposee_le) VALUES (?, ?, '', '', 'candidat', 1)`).run(idDe('ada'), `candidat:${jourDe(horloge.t - 24 * 3_600_000)}`)
    } finally {
      d.close()
    }
    const idAda = idDe('ada')
    await banc.redemarrer({ reglages: { troisEnigmes: true, enigmesDuSphinx: LONGUES, ordreDuTirageDuSphinx: (p: string) => (p === idAda ? 0 : 1) } })
    /** Où en est le cadre du haut : ce qu'il a à faire défiler, où il en est, et ce qui n'y est pas en entier. */
    const leCadre = (page: any) =>
      page.evaluate(`(() => {
        const haut = document.querySelector('.sx-haut')
        const c = haut.getBoundingClientRect()
        const dans = s => {
          const tous = haut.querySelectorAll('.sx-de-la-manche.sx-montre ' + s)
          const el = tous[tous.length - 1]
          if (!el) return s + ' absent'
          const r = el.getBoundingClientRect()
          return r.top >= c.top - 1 && r.bottom <= c.bottom + 1 ? null : s + ' hors du cadre (haut ' + Math.round(r.top - c.top) + ', bas ' + Math.round(r.bottom - c.bottom) + ')'
        }
        return {
          aDefiler: haut.scrollHeight - haut.clientHeight,
          ou: Math.round(haut.scrollTop),
          champ: dans('#sx-reponse-manche'),
          plusTard: dans('.sx-plus-tard'),
          premier: dans('.sx-vers span:first-child'),
          dernierDit: dans('.sx-vers span.sx-la'),
        }
      })()`) as Promise<{ aDefiler: number; ou: number; champ: string | null; plusTard: string | null; premier: string | null; dernierDit: string | null }>
    /**
     * Un doigt qui glisse sur ses vers, en vrais événements tactiles, d'un bord du cadre à l'autre, plusieurs fois : le
     * navigateur décide comme au téléphone s'il défile. `versLeBas` : le doigt descend, ses premiers vers reviennent.
     */
    const glisser = async (ctx: any, page: any, versLeBas: boolean, fois = 3) => {
      const c = await page.locator('.sx-haut').boundingBox()
      const cdp = await ctx.newCDPSession(page)
      const x = c.x + c.width / 2
      const [de, a] = versLeBas ? [c.y + 30, c.y + c.height - 30] : [c.y + c.height - 30, c.y + 30]
      for (let f = 0; f < fois; f++) {
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y: de }] })
        for (let k = 1; k <= 10; k++) {
          await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: de + ((a - de) * k) / 10 }] })
          await page.waitForTimeout(16)
        }
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
        await page.waitForTimeout(500)
      }
      await cdp.detach()
      await page.waitForTimeout(600)
    }
    // Un iPhone dans Safari, sa barre dépliée (390 × 664), puis le petit téléphone : son énigme se rouvre par l'épingle.
    for (const [tour, ecran] of ([[0, [390, 664]], [1, PETIT]] as [number, Ecran][])) {
      const { ctx, page } = await telephone({ cookie: ada, ecran })
      await accueil(page)
      if (tour > 0) {
        await page.waitForSelector('.sx-epingle', { timeout: 30000 })
        await page.locator('.sx-epingle').tap()
      }
      // Au fil des répliques : dès que ses vers passent le bord du cadre, le dernier dit doit y rester.
      const fin = Date.now() + 120_000
      let suivis = 0
      // Sa troisième pièce, difficile, se dit redoutable (le choix du propriétaire du 14 décembre 2026, « Il l'annonce ») :
      // le Sphinx la nomme en donnant les énigmes, sa carte marquée sur le tableau.
      let annoncee = false
      while (Date.now() < fin && !(await page.locator('.sx-de-la-manche.sx-montre #sx-reponse-manche').count())) {
        const dit = (await page.locator('.sx-boite.sx-attend').count()) ? await page.locator('.sx-boite [aria-live]').textContent() : ''
        if (tour === 0 && !annoncee && /redoutable/.test(dit ?? '')) {
          annoncee = true
          await photo(page, cas, 'la-redoutable-annoncee', ecran)
          const marquees = await page.locator('.sx-manche.sx-montre .sx-carte.sx-redoutable .sx-carte-redoutable').count()
          if (marquees !== 1) ratees.push(`${cas} : ${marquees} carte(s) marquée(s) redoutable sur le tableau, une attendue`)
        }
        if (await page.locator('.sx-boite.sx-attend').count()) await toucherLaBoite(page)
        // Revenue par l'épingle : « Mon énigme », le premier choix.
        else if (await page.locator('.sx-choix button').count()) await page.locator('.sx-choix button').first().tap()
        if (await page.locator('.sx-de-la-manche.sx-montre .sx-vers span.sx-la').count()) {
          const e = await leCadre(page)
          if (e.aDefiler > 0 && e.dernierDit) suivis++
        }
        await page.waitForTimeout(300)
      }
      if (tour === 0 && !annoncee) ratees.push(`${cas} : le Sphinx ne nomme pas la redoutable en donnant les énigmes`)
      // Le suivi glisse en douceur : un vers pris en route n'est pas une faute, trois de suite si.
      if (suivis > 3) ratees.push(`${cas} ${ecran.join('×')} : le vers qui paraît sort du cadre (${suivis} relevés)`)
      await page.waitForSelector('.sx-de-la-manche.sx-montre #sx-reponse-manche', { timeout: 30000 })
      await page.waitForTimeout(1800)
      const arrive = await leCadre(page)
      if (arrive.aDefiler <= 0) ratees.push(`${cas} ${ecran.join('×')} : l’énigme tient dans son cadre — le cas ne prouve plus rien, allonge-la`)
      for (const manque of [arrive.champ, arrive.plusTard]) if (manque) ratees.push(`${cas} ${ecran.join('×')} : ${manque} quand le Sphinx demande la réponse`)
      await photo(page, cas, 'le-champ-arrive', ecran)
      // Le doigt descend : ses premiers vers reviennent ; il remonte : le champ aussi.
      await glisser(ctx, page, true)
      const remonte = await leCadre(page)
      if (remonte.ou >= arrive.ou || remonte.premier) ratees.push(`${cas} ${ecran.join('×')} : le doigt ne fait pas défiler le cadre jusqu’à son premier vers (de ${arrive.ou} à ${remonte.ou} px)`)
      await photo(page, cas, 'au-doigt-le-debut', ecran)
      await glisser(ctx, page, false)
      const redescendu = await leCadre(page)
      if (redescendu.ou <= remonte.ou) ratees.push(`${cas} ${ecran.join('×')} : le doigt ne redescend pas le cadre (de ${remonte.ou} à ${redescendu.ou} px)`)
      console.log(`${cas} ${ecran.join('×')} — ${arrive.aDefiler} px à faire défiler ; arrivée à ${arrive.ou}, au doigt ${remonte.ou} puis ${redescendu.ou}`)
      // « Plus tard » : il s'épingle, et le téléphone suivant la rouvre.
      await page.locator('.sx-de-la-manche.sx-montre .sx-plus-tard').scrollIntoViewIfNeeded()
      await page.locator('.sx-de-la-manche.sx-montre .sx-plus-tard').tap()
      await page.waitForTimeout(600)
      await ctx.close()
    }
  }

  writeFileSync(path.join(sortie, 'mesures.json'), JSON.stringify(rapport, null, 2))
  console.log(`\n${n} photos et leurs mesures dans ${sortie}`)
  if (ratees.length) {
    console.log(`\n${ratees.length} chose(s) qui cassent :\n${ratees.map(r => '  - ' + r).join('\n')}`)
    // Par le code de sortie de Node, pas `process.exit()` : ce qui vient de s'écrire part d'abord (règle `tests.md`).
    process.exitCode = 1
  }
} finally {
  await navigateur.close()
  await banc.close()
}
