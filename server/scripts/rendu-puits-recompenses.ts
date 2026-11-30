// Ce que le puits du Sphinx fait gagner d'avatars, photographié au téléphone (360 × 640) : la fin de la partie qui
// ouvre Dédale et Le Minotaure (le palier 500, où tombent aussi le Spéléologue, Une strate de plus et la gerbe du
// Sable, depuis le 30 novembre 2026), dans la scène du Sphinx, puis la page « Légendaire » de l'album avec les trois,
// leurs fiches, la page « Puits » des trophées — ses exploits et ses coups du sort —, et la même page pour un joueur à
// qui le puits reste scellé — où rien du puits ne paraît, ni ses légendaires, ni sa gerbe. Le client
// construit d'abord (`npm run build -w client`).
//
//   npx tsx scripts/rendu-puits-recompenses.ts [dossier]
//
// Il sort en erreur si la fin élargit la page, ou si un joueur pour qui le puits est scellé lit « puits », « Dédale »,
// « Œdipe », « Minotaure » dans son album, ou « Le sable » parmi ses gerbes. La seule énigme jouée est « Le loup, la chèvre et le chou », que tout le monde connaît
// — la photo n'en montre que la fin (le secret du Sphinx, règle `puits.md`).
import { createRequire } from 'node:module'
import { spawnSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import Database from 'better-sqlite3'
import { connexionAnimateur, demarrer, ecrire, inscrireProfil } from '../test/banc'
import { ProfileStore } from '../src/auth/profiles'
import { MOULES_OUVERTS, FICHES_OUVERTES } from '../../shared/puits/catalogue'
import { PALIER_DU_MINOTAURE } from '../../shared/puits/gains'
import { verifier } from '../../shared/puits/socle'

ProfileStore.tirageEclat = () => false

const ici = path.dirname(fileURLToPath(import.meta.url))
const sortie = path.resolve(process.argv[2] ?? path.join(ici, '../../export/puits-recompenses'))
mkdirSync(sortie, { recursive: true })
const { chromium } = createRequire(path.join(spawnSync('npm', ['root', '-g'], { encoding: 'utf8' }).stdout.trim(), 'rendu.js'))('playwright')

const banc = await demarrer()
const navigateur = await chromium.launch({ headless: true })
const soucis: string[] = []
type Page = Awaited<ReturnType<Awaited<ReturnType<typeof navigateur.newContext>>['newPage']>>

async function telephone(cookie: string) {
  const ctx = await navigateur.newContext({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
  const [cle, valeur] = cookie.split('=')
  await ctx.addCookies([{ name: cle!, value: valeur!, url: banc.url }])
  const page = await ctx.newPage()
  page.on('pageerror', (e: Error) => soucis.push(`erreur de page : ${e.message}`))
  return { ctx, page }
}
async function photo(page: Page, nom: string, entiere = false) {
  await page.waitForTimeout(900)
  await page.screenshot({ path: path.join(sortie, `${nom}.png`), fullPage: entiere })
  // En texte : le serveur se type sans le DOM.
  const large = (await page.evaluate('document.documentElement.scrollWidth - innerWidth')) as number
  console.log(`${nom}${large > 0 ? ` — LA PAGE DÉBORDE DE ${large} px` : ''}`)
  if (large > 0) soucis.push(`${nom} : la page déborde de ${large} px`)
}
async function passer(page: Page, attendu: string) {
  for (let i = 0; i < 300; i++) {
    if (await page.locator(attendu).count()) return
    await page.locator('.sx-boite').tap({ position: { x: 60, y: 30 } })
    await page.waitForTimeout(200)
  }
  throw new Error(`« ${attendu} » n’est jamais paru`)
}

try {
  const lea = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')
  const tom = await inscrireProfil(banc.url, 'tom', 'Tom', '🐼')

  // ── Scellé, rien fait : l'album de Tom ne nomme rien du puits ─────────────
  {
    const { ctx, page } = await telephone(tom)
    await page.goto(`${banc.url}/profil#collection-avatars-legendaire`)
    await page.waitForSelector('.album-avatars')
    await photo(page, '00-album-scelle', true)
    const texte = (await page.evaluate(`document.body.innerText + [...document.querySelectorAll('[aria-label]')].map(e => e.getAttribute('aria-label')).join(' ')`)) as string
    for (const mot of ['puits', 'Dédale', 'Œdipe', 'Minotaure']) if (new RegExp(mot, 'i').test(texte)) soucis.push(`00-album-scelle : « ${mot} » se lit dans l’album d’un joueur à qui le puits est scellé`)
    await page.goto(`${banc.url}/profil#collection-gerbes`)
    await page.waitForSelector('#collection-gerbes')
    await page.waitForTimeout(600)
    const gerbes = (await page.evaluate(`document.body.innerText + [...document.querySelectorAll('[aria-label]')].map(e => e.getAttribute('aria-label')).join(' ')`)) as string
    if (/Le sable|puits/i.test(gerbes)) soucis.push('00-gerbes-scelle : la gerbe du puits se lit parmi les gerbes d’un joueur à qui il est scellé')
    await ctx.close()
  }

  const admin = await connexionAnimateur(banc.url)
  const ouverte = await ecrire(banc.url, '/api/admin/maintenance/pages/puits', { etat: 'ouverte' }, admin, 'PUT')
  if (!ouverte.ok) throw new Error(`le QG n’a pas ouvert le puits (${ouverte.status})`)

  // Léa, posée au palier du Minotaure derrière le dos du serveur : sa prochaine énigme résolue fait juger ses trophées —
  // tout ce que la profondeur ouvre d'un coup, Dédale compris, la fin la plus chargée du puits.
  const db = new Database(banc.quizDbUrl.replace(/^file:/, ''))
  const id = (db.prepare('SELECT id FROM profiles WHERE login = ?').get('lea') as { id: string }).id
  db.prepare(`INSERT INTO puits_profils (profile_id, profondeur, tirages, faites) VALUES (?, ?, 0, '{}')`).run(id, PALIER_DU_MINOTAURE)
  db.prepare(`INSERT INTO puits_comptes (profile_id, profondeur, comptes) VALUES (?, ?, '{}')`).run(id, PALIER_DU_MINOTAURE)
  db.close()

  // ── La fin qui ouvre Dédale, dans la scène ───────────────────────────────
  {
    const { ctx, page } = await telephone(lea)
    await page.goto(`${banc.url}/puits`)
    await page.waitForSelector('.pz-scene')
    await passer(page, '.pz-margelle')
    await page.getByRole('button', { name: /L’atelier/ }).tap()
    await page.waitForSelector('.pz-atelier')
    // L'atelier range ses catégories repliées : la sienne d'abord, ou la traversée ne s'y voit pas.
    const traversees = page.locator('.pz-categorie', { has: page.locator('.pz-nom', { hasText: /^Les traversées$/ }) }).first()
    if ((await traversees.getAttribute('aria-expanded')) !== 'true') await traversees.tap()
    await page.getByRole('button', { name: /Le loup, la chèvre et le chou/ }).tap()
    await page.waitForSelector('.pz-recit')
    await passer(page, '.pz-salle')
    const loup = FICHES_OUVERTES.find(f => f.id === 'loup-chevre-chou')!
    const noms: Record<string, string> = { homme: 'L’homme', loup: 'Le loup', chevre: 'La chèvre', chou: 'Le chou' }
    for (const coup of verifier(MOULES_OUVERTS.traversee!, loup).solution as { traverse: string[] }[]) {
      for (const c of coup.traverse) await page.getByRole('button', { name: noms[c]!, exact: true }).tap()
      await page.getByRole('button', { name: /Traverser/ }).tap()
      await page.waitForTimeout(150)
    }
    await page.waitForSelector('.pz-gain')
    await page.waitForTimeout(1500)
    await photo(page, '01-fin-dedale')
    await page.evaluate(`document.querySelector('.pz-haut')?.scrollTo(0, 1e6)`)
    await photo(page, '02-fin-dedale-bas')

    // ── L'album : Dédale gagné, Œdipe à gagner, « au puits » ───────────────
    await page.goto(`${banc.url}/profil#collection-avatars-legendaire`)
    await page.waitForSelector('.album-avatars')
    await photo(page, '03-album', true)
    await page.getByRole('button', { name: /^Dédale/ }).tap()
    await page.waitForTimeout(600)
    await page.getByRole('button', { name: /^Dédale/ }).scrollIntoViewIfNeeded()
    await photo(page, '04-fiche-dedale')
    await page.getByRole('button', { name: /^Œdipe/ }).tap()
    await page.waitForTimeout(600)
    await page.getByRole('button', { name: /^Œdipe/ }).scrollIntoViewIfNeeded()
    await photo(page, '05-fiche-oedipe')
    await page.getByRole('button', { name: /^Le Minotaure/ }).tap()
    await page.waitForTimeout(600)
    await page.getByRole('button', { name: /^Le Minotaure/ }).scrollIntoViewIfNeeded()
    await photo(page, '06-fiche-minotaure')

    // ── La page « Puits » des trophées : ses pistes, ses exploits, ses coups du sort ─
    await page.goto(`${banc.url}/profil#collection-trophees-puits`)
    await page.waitForSelector('.album-trophees, #collection-trophees')
    await page.waitForTimeout(900)
    await photo(page, '07-trophees-puits', true)
    await ctx.close()
  }
} finally {
  await navigateur.close()
  await banc.close()
}
if (soucis.length) {
  console.error(`\n${soucis.length} souci(s) :\n- ${soucis.join('\n- ')}`)
  process.exitCode = 1
}
