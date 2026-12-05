// Le puits du Sphinx au QG (`/admin#puits`), photographié sur un serveur
// jetable : trente jours de parties jouées par les vraies routes — douze
// joueurs, des énigmes écrites résolues ou données au chat, des devinettes
// ensablées, des énigmes tirées, des cordes du puits qui font descendre, des
// énigmes laissées en route —, la profondeur de tous écrite à côté (inventée,
// de quoi remplir ses tranches), et le puits descellé par Léa, ses douze
// maîtres en main ; des pouces levés ou baissés à la fin des parties, et des
// réponses refusées contestées (« Ma réponse était juste ? ») ; puis la page en
// 1366 × 768 et en 360 × 640 : en tête, le gabarit des modes, puis son état, les réponses contestées — une devinette
// ouverte, le geste confirmé, ses réponses proposées, l'une refusée, l'autre
// acceptée —, ses parties, jour par jour, la profondeur, genre par genre,
// énigme écrite par énigme écrite, filtrée sur les devinettes, les moins
// aimées, la page entière ; le puits parmi les modes — le poste de commande,
// côte à côte, le direct — ; et au téléphone, celle d'un serveur où le puits
// n'existe pas.
//
//   npm run build -w client
//   cd server && npx tsx scripts/rendu-puits-qg.ts ../export/puits-qg
//
// Ce que le propriétaire ne doit pas voir — il joue aussi : la page ne reçoit
// aucune solution ; le script en joue, celles que le programme connaît, sans en
// écrire une nulle part — ni au journal, ni à l'écran —, et ne lit rien de
// `server/content/sphinx/`. Ce que « Voir les réponses proposées » rendrait —
// des vers, une réponse — est inventé à la photo : la route est interceptée,
// et la réponse d'une vraie devinette ne s'y montre jamais. Il sort en erreur si
// une page déborde de côté, si une table défile de côté au téléphone, ou si la
// page lève une erreur.
import { createRequire } from 'node:module'
import { spawnSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { connexionAnimateur, demarrer, ecrire, inscrireProfil } from '../test/banc'
import { tenirLeLivrePourFini } from '../test/puits-banc'
import { ProfileStore } from '../src/auth/profiles'
import { DEVINETTES } from '../src/core/secretsDuPuits/devinette'
import { BRANCHES } from '../../shared/branches'
import { FICHES_OUVERTES, MOULES_OUVERTS, ficheOuverte, type Corde } from '../../shared/puits/catalogue'
import { verifier, type Geste } from '../../shared/puits/socle'
import type { EnigmeProposee, PageDuPuits, PartieDuPuits } from '../../shared/puits/vues'

const Database = createRequire(import.meta.url)('better-sqlite3')
const ici = path.dirname(fileURLToPath(import.meta.url))
const sortie = path.resolve(process.argv[2] ?? path.join(ici, '../../export/puits-qg'))
mkdirSync(sortie, { recursive: true })
ProfileStore.tirageEclat = () => false
const { chromium } = createRequire(path.join(spawnSync('npm', ['root', '-g'], { encoding: 'utf8' }).stdout.trim(), 'rendu.js'))('playwright')

const JOUR_MS = 24 * 3_600_000
/** Aujourd'hui, 11 h à Paris. */
const AUJOURDHUI = Date.UTC(2026, 10, 29, 10, 0)
const horloge = { t: AUJOURDHUI }

const banc = await demarrer({ horlogeDuJour: () => horloge.t })
const db = () => new Database(banc.quizDbUrl.replace(/^file:/, ''))
const idDe = (login: string): string => {
  const d = db()
  try {
    return (d.prepare('SELECT id FROM profiles WHERE login = ?').get(login) as { id: string }).id
  } finally {
    d.close()
  }
}

const JOUEURS = ['lea', 'tom', 'sofia', 'hugo', 'nina', 'marc', 'ines', 'paul', 'zoe', 'yanis', 'camille', 'remi']
const NOMS: Record<string, string> = { lea: 'Léa', ines: 'Inès', zoe: 'Zoé', remi: 'Rémi' }
const cookies = new Map<string, string>()
for (const login of JOUEURS) cookies.set(login, await inscrireProfil(banc.url, login, NOMS[login] ?? login[0].toUpperCase() + login.slice(1), '🦊'))

// ── Le descellement : Léa tient ses douze maîtres, il y a vingt-neuf jours ─

horloge.t = AUJOURDHUI - 29 * JOUR_MS
{
  const d = db()
  try {
    const ligne = d.prepare('INSERT OR REPLACE INTO sentier_acquis (profile_id, branche, paliers, retenu_le) VALUES (?, ?, 13, 1)')
    for (const b of BRANCHES.slice(0, 12)) ligne.run(idDe('lea'), b.key)
  } finally {
    d.close()
  }
}
await fetch(`${banc.url}/api/joueur/moi?accueil`, { headers: { Cookie: cookies.get('lea')! } })

// ── Trente jours de parties, par les vraies routes ────────────────────────

const poster = (cookie: string, chemin: string, corps: unknown = {}) => ecrire(banc.url, chemin, corps, cookie).then(r => r.json() as Promise<any>)
const commencer = (cookie: string, corps: unknown) => poster(cookie, '/api/puits/parties', corps) as Promise<PartieDuPuits>
/** Des gestes, puis le pouce de la fin une fois sur deux — levé le plus souvent : de quoi remplir la colonne des pouces. */
const jouer = async (cookie: string, partie: PartieDuPuits, gestes: Geste[]) => {
  const issue = await poster(cookie, `/api/puits/parties/${partie.id}/gestes`, { depuis: 0, gestes })
  if (issue?.fin && hasard() < 0.5) await poster(cookie, `/api/puits/parties/${partie.id}/pouce`, { pouce: hasard() < 0.7 ? 'haut' : 'bas' })
  return issue
}
/** Les coups que le programme sait jouer pour la résoudre : ce qu'il vérifie avant qu'elle entre au catalogue. */
const solutionDe = (corde: Corde): Geste[] | null => {
  const f = ficheOuverte(corde)
  const s = f && verifier(MOULES_OUVERTS[f.moule]!, f).solution
  return s ? s.map(coup => ({ coup })) : null
}
// Les énigmes écrites à livre ouvert que le programme sait résoudre : les duels se gagnent contre le Sphinx, pas d'ici.
const ECRITES = FICHES_OUVERTES.filter(f => solutionDe({ id: f.id }))
const TIREES = ['cruches', 'lampes', 'traversee', 'sabliers', 'glisser', 'carre'].filter(m => MOULES_OUVERTS[m]?.tirer)
// Le Sphinx n'invente à l'atelier que dans un genre au Livre fini (le verrou du 5 décembre 2026) : ces joueurs les
// tiennent pour finis, de quoi peupler la page de parties inventées.
for (const login of JOUEURS) tenirLeLivrePourFini(banc, login, ...TIREES)

/** Un hasard qui se refait : le même script rend les mêmes photos. */
let graine = 42
const hasard = () => ((graine = (graine * 1_103_515_245 + 12_345) % 2 ** 31) / 2 ** 31)
const parmi = <T>(xs: readonly T[]): T => xs[Math.floor(hasard() * xs.length)]!

async function unePartie(cookie: string, k: number) {
  const tirage = hasard()
  if (tirage < 0.3) {
    // Une énigme écrite à l'atelier : résolue le plus souvent — un pas soufflé parfois —, donnée au chat sinon.
    const f = parmi(ECRITES)
    const partie = await commencer(cookie, { enigme: f.id })
    const solution = solutionDe(partie.corde)!
    const issue = hasard()
    if (issue < 0.6) await jouer(cookie, partie, solution)
    else if (issue < 0.8) await jouer(cookie, partie, solution.map((g, i) => (i === 0 ? { ...g, indice: true } : g)))
    else await poster(cookie, `/api/puits/parties/${partie.id}/abandon`)
  } else if (tirage < 0.5) {
    // Une devinette : trouvée, laissée en route ses trois essais passés — elle ne s'ensable plus (le 30 novembre 2026) —,
    // ou laissée au chat.
    const d = DEVINETTES[(k * 37 + Math.floor(hasard() * DEVINETTES.length)) % DEVINETTES.length]!
    const partie = await commencer(cookie, { enigme: d.id })
    const issue = hasard()
    if (issue < 0.45) await jouer(cookie, partie, [{ coup: { repond: d.acceptees[0]! } }])
    else if (issue < 0.8) {
      await jouer(cookie, partie, ['zzz un', 'zzz deux', 'zzz trois'].map(repond => ({ coup: { repond } })))
      // Refusée sur une réponse qu'il croit juste, parfois : il la conteste — et une autre avec, de temps en temps.
      if (hasard() < 0.35) {
        await poster(cookie, `/api/puits/parties/${partie.id}/contestation`, { reponse: 'zzz deux' })
        if (hasard() < 0.5) await poster(cookie, `/api/puits/parties/${partie.id}/contestation`, { reponse: 'zzz trois' })
      }
    } else await poster(cookie, `/api/puits/parties/${partie.id}/abandon`)
  } else if (tirage < 0.7) {
    // Une énigme tirée de l'atelier, à son niveau.
    const partie = await commencer(cookie, { moule: parmi(TIREES), niveau: 1 + Math.floor(hasard() * 4) })
    const solution = solutionDe(partie.corde)
    if (solution && hasard() < 0.8) await jouer(cookie, partie, solution)
    else await poster(cookie, `/api/puits/parties/${partie.id}/abandon`)
  } else if (tirage < 0.92) {
    // Une corde du puits : d'autres cordes jusqu'à en avoir une à rejouer d'ici, puis elle fait descendre.
    const seRejoue = (c: EnigmeProposee) => !!MOULES_OUVERTS[c.moule] && !!solutionDe(c.corde)
    let margelle = (await (await fetch(`${banc.url}/api/puits`, { headers: { Cookie: cookie } })).json()) as PageDuPuits
    for (let essais = 0; !margelle.cordes.some(seRejoue) && essais < 8; essais++) {
      await poster(cookie, '/api/puits/cordes')
      margelle = (await (await fetch(`${banc.url}/api/puits`, { headers: { Cookie: cookie } })).json()) as PageDuPuits
    }
    const rang = margelle.cordes.findIndex(seRejoue)
    if (rang < 0) return
    const partie = await commencer(cookie, { corde: rang })
    await jouer(cookie, partie, solutionDe(partie.corde)!)
  } else {
    // Une énigme laissée en route, un coup gardé.
    const f = parmi(ECRITES)
    const partie = await commencer(cookie, { enigme: f.id })
    await jouer(cookie, partie, solutionDe(partie.corde)!.slice(0, 1))
  }
}

for (let jour = 28; jour >= 0; jour--) {
  horloge.t = AUJOURDHUI - jour * JOUR_MS
  for (const [k, login] of JOUEURS.entries()) {
    // Chacun ses jours : les habitués presque chaque soir, les autres de temps en temps, et la fin du mois plus chargée.
    if (hasard() > 0.85 - k * 0.05 + (jour < 7 ? 0.2 : 0)) continue
    const parties = 1 + Math.floor(hasard() * 3)
    for (let i = 0; i < parties; i++) await unePartie(cookies.get(login)!, k)
  }
}
horloge.t = AUJOURDHUI

// La profondeur de tous, écrite à côté : de quoi remplir chaque tranche, jusqu'aux plus profonds — une vraie descente de
// cent cinquante paliers prendrait des milliers de parties. Relue au réveil, comme en ligne.
{
  const PROFONDEURS = [158, 133, 104, 75, 62, 44, 31, 26, 17, 12, 8, 3]
  const d = db()
  try {
    const ligne = d.prepare(
      `INSERT INTO puits_comptes (profile_id, profondeur, comptes) VALUES (?, ?, '{}') ON CONFLICT(profile_id) DO UPDATE SET profondeur = excluded.profondeur`,
    )
    for (const [k, login] of JOUEURS.entries()) ligne.run(idDe(login), PROFONDEURS[k])
  } finally {
    d.close()
  }
}
await banc.redemarrer()
const admin = await connexionAnimateur(banc.url)
// Le compte d'administration tient un profil, Sam, qui n'a rien joué : c'est sur lui que « Voir les réponses proposées »
// compte une devinette pour vue.
await inscrireProfil(banc.url, 'sam', 'Sam', '🦉')
await ecrire(banc.url, '/api/space/profil', { login: 'sam', password: 'motdepasse1' }, admin)
/** Ce que la photo montre d'une devinette ouverte : ses vers et sa réponse inventés — les réponses proposées, les vraies. */
const INVENTEE = {
  vers: ['Une devinette inventée pour le banc tient ici la place de ses vers,', 'que la page ne montre qu’au geste.'],
  solution: 'Une réponse inventée',
  acceptees: ['réponse inventée', 'une invention'],
  presque: ['presque inventée'],
}

// ── Les photos ─────────────────────────────────────────────────────────────

const navigateur = await chromium.launch({ headless: true })
let n = 0
const ratees: string[] = []

type Ecran = { nom: string; w: number; h: number; telephone: boolean }
const ECRANS: Ecran[] = [
  { nom: 'ordinateur', w: 1366, h: 768, telephone: false },
  { nom: 'telephone', w: 360, h: 640, telephone: true },
]

/**
 * Ce qui déborde : la page de côté, et au téléphone une table du puits qui défile de côté — ses colonnes cachées doivent
 * tenir. Celles des autres pages (la table des routes du direct) défilent dans leur cadre, par construction.
 */
const DEBORDE = `(() => {
  const soucis = []
  const large = document.documentElement.scrollWidth - window.innerWidth
  if (large > 0) soucis.push('la page déborde en largeur de ' + large + ' px')
  const duPuits = location.hash === '#puits'
  if (window.innerWidth < 700 && duPuits) for (const t of document.querySelectorAll('.qg-table-cadre')) {
    if (t.scrollWidth - t.clientWidth <= 1) continue
    // Ce qui la pousse : la cellule qui dépasse le plus le bord du cadre.
    const bord = t.getBoundingClientRect().right
    let pire = null
    for (const c of t.querySelectorAll('th, td')) {
      const r = c.getBoundingClientRect()
      if (r.width > 0 && r.right > bord + 1 && (!pire || r.right > pire.r)) pire = { r: r.right, quoi: c.tagName + '.' + c.className + ' « ' + c.textContent.trim().slice(0, 24) + ' » ' + Math.round(r.width) + ' px' }
    }
    soucis.push('une table défile de côté de ' + (t.scrollWidth - t.clientWidth) + ' px' + (pire ? ', poussée par ' + pire.quoi : ''))
  }
  for (const el of document.querySelectorAll('.qg-tuile-valeur, .qg-tuile-nom, .qg-puits-profonds b, .qg-piste-nom, .qg-tri')) {
    if (el.scrollWidth - el.clientWidth > 1) soucis.push('« ' + el.textContent.trim().slice(0, 40) + ' » est coupé')
  }
  return soucis
})()`

async function photo(page: any, ecran: Ecran, quoi: string, toute = false) {
  await page.waitForTimeout(250)
  const nom = `${String(++n).padStart(2, '0')}-${quoi}-${ecran.w}x${ecran.h}`
  await page.screenshot({ path: path.join(sortie, `${nom}.png`), fullPage: toute })
  const soucis = (await page.evaluate(DEBORDE)) as string[]
  for (const s of soucis) ratees.push(`${nom} : ${s}`)
  console.log(`${nom}${soucis.length ? ` — ${soucis.join(' ; ')}` : ''}`)
}

async function contexte(ecran: Ecran, cookie: string) {
  const ctx = await navigateur.newContext({
    viewport: { width: ecran.w, height: ecran.h },
    deviceScaleFactor: ecran.telephone ? 2 : 1,
    isMobile: ecran.telephone,
    hasTouch: ecran.telephone,
  })
  const [cle, valeur] = cookie.split('=')
  await ctx.addCookies([{ name: cle, value: valeur, url: banc.url }])
  const page = await ctx.newPage()
  page.on('pageerror', (e: Error) => ratees.push(`erreur dans la page : ${e.message}`))
  return { ctx, page }
}

for (const ecran of ECRANS) {
  const { ctx, page } = await contexte(ecran, admin)
  await page.goto(`${banc.url}/admin#puits`)
  await page.waitForSelector('#puits-etat', { timeout: 30000 })
  await page.waitForTimeout(600)
  await photo(page, ecran, 'la-page')
  // Les réponses contestées : la section, une devinette ouverte, le geste confirmé, ses réponses proposées — la vraie
  // réponse et les vrais vers remplacés à la volée —, puis l'une refusée et l'autre acceptée.
  await page.route('**/api/admin/puits/contestations/*/reponses', async (route: any) => {
    const rendue = await route.fetch()
    await route.fulfill({ response: rendue, json: { ...(await rendue.json()), ...INVENTEE } })
  })
  await page.evaluate(`document.querySelector('#puits-contestees').scrollIntoView({ block: 'start' })`)
  await photo(page, ecran, 'reponses-contestees')
  await page.locator('section[aria-labelledby="puits-contestees"] .qg-ligne').first().click()
  await page.getByRole('button', { name: 'Voir les réponses proposées' }).waitFor()
  await photo(page, ecran, 'une-devinette-contestee')
  await page.getByRole('button', { name: 'Voir les réponses proposées' }).click()
  await page.locator('.dialog').waitFor()
  await photo(page, ecran, 'voir-les-reponses-confirme')
  await page.locator('.dialog button', { hasText: 'Voir les réponses' }).click()
  await page.locator('.qg-puits-proposees, .qg-sphinx-reponse').first().waitFor()
  await page.waitForTimeout(300)
  await photo(page, ecran, 'reponses-proposees')
  // À l'ordinateur, la première acceptée — confirmé — ; au téléphone, la dernière refusée.
  const proposees = page.locator('.qg-puits-proposees > li')
  if (ecran.telephone && (await proposees.count()) > 0) {
    await proposees.last().getByRole('button', { name: 'La refuser' }).click()
    await page.waitForTimeout(400)
    await photo(page, ecran, 'une-refusee')
  } else if ((await proposees.count()) > 0) {
    await proposees.first().getByRole('button', { name: 'L’accepter' }).click()
    await page.locator('.dialog').waitFor()
    await photo(page, ecran, 'l-accepter-confirme')
    await page.locator('.dialog button', { hasText: 'L’accepter' }).click()
    await page.waitForTimeout(400)
    await photo(page, ecran, 'une-acceptee')
  }
  await page.keyboard.press('Escape')
  await page.waitForTimeout(300)
  for (const [ancre, quoi] of [
    ['#puits-par-jour', 'jour-par-jour'],
    ['#puits-tranches', 'la-profondeur'],
    ['#puits-genres', 'genre-par-genre'],
    ['#puits-ecrites', 'enigme-par-enigme'],
  ] as const) {
    await page.locator(ancre).scrollIntoViewIfNeeded()
    await page.evaluate(`document.querySelector('${ancre}').scrollIntoView({ block: 'start' })`)
    await photo(page, ecran, quoi)
  }
  // Les devinettes seules, triées sur la réussite la plus basse : là où une énigme trop dure se repère.
  await page.locator('.qg-puits-genre select').selectOption('devinette')
  const trier = page.locator('.qg-jouees-trier select')
  if (await trier.isVisible()) await trier.selectOption('reussite:monte')
  else await page.locator('#puits-ecrites ~ * .qg-tri, .qg-puits-table .qg-tri', { hasText: 'Réussite' }).last().click()
  await page.evaluate(`document.querySelector('#puits-ecrites').scrollIntoView({ block: 'start' })`)
  await photo(page, ecran, 'les-devinettes')
  // Toutes les énigmes écrites, les moins aimées d'abord : là où une énigme qui déplaît se repère.
  await page.locator('.qg-puits-genre select').selectOption('')
  if (await trier.isVisible()) await trier.selectOption('pouces:monte')
  else await page.locator('.qg-puits-table .qg-tri', { hasText: 'Pouces' }).last().click()
  await page.evaluate(`document.querySelector('#puits-ecrites').scrollIntoView({ block: 'start' })`)
  await photo(page, ecran, 'les-moins-aimees')
  await page.evaluate('window.scrollTo(0, 0)')
  await photo(page, ecran, 'toute-la-page', true)
  await ctx.close()
}

// Le puits parmi les modes (le 1er décembre 2026, le sixième mode du QG) : sa tuile au poste de commande, sa ligne aux
// modes côte à côte, qui y joue au direct et son fil — sur trente jours, ou sur la journée de la barre. Le direct repart
// de rien à chaque démarrage, et le serveur vient de redémarrer : quatre joueurs y descendent d'abord — leurs énigmes
// ouvertes, résolues, une langue au chat —, de quoi peupler « Qui joue » et le fil.
for (const login of JOUEURS.slice(0, 4)) {
  const cookie = cookies.get(login)!
  const partie = await commencer(cookie, { enigme: parmi(ECRITES).id })
  if (login === JOUEURS[3]) await poster(cookie, `/api/puits/parties/${partie.id}/abandon`)
  else await jouer(cookie, partie, solutionDe(partie.corde)!)
}
for (const ecran of ECRANS) {
  const { ctx, page } = await contexte(ecran, admin)
  for (const [adresse, attendu, quoi] of [
    ['/admin', '.qg-modes', 'le-poste-de-commande'],
    ['/admin#activite', '#modes-cote', 'cote-a-cote'],
    ['/admin#direct', '#direct-modes', 'le-direct'],
  ] as const) {
    await page.goto(`${banc.url}${adresse}`)
    await page.waitForSelector(attendu, { timeout: 30000 })
    await page.waitForTimeout(1500)
    await page.evaluate(`document.querySelector('${attendu}').scrollIntoView({ block: 'start' })`)
    await photo(page, ecran, quoi)
  }
  await ctx.close()
}

// Un serveur où le puits n'existe pas — la production, tant que son drapeau du code le tient fermé.
await banc.close()
const sansPuits = await demarrer({ puits: false })
{
  const adminSans = await connexionAnimateur(sansPuits.url)
  const ecran = ECRANS[1]!
  const ctx = await navigateur.newContext({ viewport: { width: ecran.w, height: ecran.h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
  const [cle, valeur] = adminSans.split('=')
  await ctx.addCookies([{ name: cle, value: valeur, url: sansPuits.url }])
  const page = await ctx.newPage()
  page.on('pageerror', (e: Error) => ratees.push(`erreur dans la page : ${e.message}`))
  await page.goto(`${sansPuits.url}/admin#puits`)
  await page.waitForSelector('#puits-absent', { timeout: 30000 })
  await photo(page, ecran, 'sans-puits')
  await ctx.close()
}
await sansPuits.close()
await navigateur.close()
if (ratees.length > 0) {
  console.error(ratees.join('\n'))
  process.exitCode = 1
}
console.log(`${n} photos dans ${sortie}`)
