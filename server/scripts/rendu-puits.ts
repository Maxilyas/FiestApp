// Le puits du Sphinx, au téléphone, au doigt, sur un serveur jetable : la page
// scellée, le seuil, la margelle et ses trois cordes, l'atelier, le récit d'une
// énigme, sa salle, un coup refusé, un malheur, la solution jouée jusqu'à la
// fin que le serveur rend, puis les cruches, les strates, la plus haute des fins
// d'une devinette (`25-strate-franchie-*`), ce que le joueur dit d'une énigme —
// « Ma réponse était juste ? » et le pouce de la fin (`27-*`) —, et le pire cas
// de la margelle, cherché de corde en corde (`26-pire-*`) — en 360 × 640, et la
// margelle et une salle en 390 × 844.
//
//   npm run build -w client
//   cd server && npx tsx scripts/rendu-puits.ts ../export/puits
//
// À chaque photo, ce qui élargit la page, un écran qui défile alors qu'il doit
// tenir (tous, sauf l'atelier, les énigmes faites de phrases à lire — les
// preuves et les lettres — et une fin chargée d'un Divin), ce que le cadre coupe
// en haut hors d'atteinte, un geste collé qui en sort, les cibles de doigt sous
// 44 px et le texte sous 11 px. Il sort en
// erreur si l'un d'eux casse (`SEULEMENT=margelle,salle` : ces photos seulement
// comptent ; sans dossier, `export/puits`).
import { createRequire } from 'node:module'
import { spawnSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { connexionAnimateur, demarrer, ecrire, inscrireProfil } from '../test/banc'
import { tenirLeLivrePourFini } from '../test/puits-banc'
import { MOULES_OUVERTS, FICHES_OUVERTES } from '../../shared/puits/catalogue'
import { niveauxDuPalier, sortesDuPalier, verifier, type SecretQuelconque } from '../../shared/puits/socle'
import { FICHES_A_SECRET, MOULES_A_SECRET } from '../src/core/secretsDuPuits'
import { DEVINETTES } from '../src/core/secretsDuPuits/devinette'
import { DRAPEAU_DE_L_OUVERTURE, cordesDuPalier, nomDuJour } from '../src/core/puits'
import type { FinDUnePartie, IssueDesGestes, PageDuPuits } from '../../shared/puits/vues'

const ici = path.dirname(fileURLToPath(import.meta.url))
const sortie = path.resolve(process.argv[2] ?? path.join(ici, '../../export/puits'))
mkdirSync(sortie, { recursive: true })
const { chromium } = createRequire(path.join(spawnSync('npm', ['root', '-g'], { encoding: 'utf8' }).stdout.trim(), 'rendu.js'))('playwright')
const seulement = process.env.SEULEMENT?.split(',')

const banc = await demarrer()
const navigateur = await chromium.launch({ headless: true })
const soucis: string[] = []
// La base du banc, écrite à la main là où une vraie descente demanderait des centaines de cordes : une profondeur, le nom
// de celui qui a descellé le puits.
const base = new (createRequire(import.meta.url)('better-sqlite3'))(banc.quizDbUrl.replace(/^file:/, ''))
const idDe = (login: string) => (base.prepare('SELECT id FROM profiles WHERE login = ?').get(login) as { id: string }).id
const descendre = (login: string, profondeur: number) =>
  base.prepare(`INSERT INTO puits_profils (profile_id, profondeur, tirages, faites) VALUES (?, ?, 0, '{}') ON CONFLICT(profile_id) DO UPDATE SET profondeur = excluded.profondeur`).run(idDe(login), profondeur)
/** Combien de fois redemander « D'autres cordes » pour tomber sur le pire cas de la margelle. */
const CORDES_POUR_LE_PIRE = 80

/**
 * Ce qu'une photo ne dit pas : la page élargie, une cible trop petite, un texte
 * trop fin, et ce que le cadre du haut coupe sans défiler. En texte : `tsx`
 * glisserait dans une fonction des `__name` que la page ne connaît pas.
 */
const MESURES = `(() => {
  const r = []
  const large = document.documentElement.scrollWidth - innerWidth
  if (large > 0) r.push('la page est élargie de ' + large + ' px')
  const visible = el => { const b = el.getBoundingClientRect(); const s = getComputedStyle(el); return b.width > 0 && b.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' }
  const nom = el => el.tagName.toLowerCase() + '.' + (el.getAttribute('class') || '').split(/\\s+/)[0] + ' « ' + [...(el.getAttribute('aria-label') || el.textContent || '').trim()].slice(0, 28).join('') + ' »'
  for (const el of document.querySelectorAll('.pz-scene button, .pz-scene a')) {
    if (!visible(el)) continue
    const b = el.getBoundingClientRect()
    // Une case de plateau peut descendre à 36 px : neuf pierres en rang, ou huit cases d'échiquier, n'en ont pas 44 dans un téléphone de 360.
    // Une pièce fine — une allumette — se touche sur un halo qui la déborde (un pseudo-élément à marges négatives) :
    // c'est lui qu'on mesure, et il lui suffit d'un grand côté de 36 px et d'un petit de 24.
    const halo = Math.max(...['::before', '::after'].map(p => {
      const s = getComputedStyle(el, p)
      const bords = [s.top, s.right, s.bottom, s.left].map(parseFloat)
      return s.content !== 'none' && s.position === 'absolute' && bords.every(x => x < 0) ? -Math.max(...bords) : 0
    }))
    const sur = el.closest('.pz-plateau')
    const [petit, grand] = [b.width + 2 * halo, b.height + 2 * halo].sort((x, y) => x - y)
    if (sur ? grand < 35.5 || petit < 23.5 : petit < 43.5) r.push('cible de ' + Math.round(b.width) + ' × ' + Math.round(b.height) + ' : ' + nom(el))
    if (b.left < -0.5 || b.right > innerWidth + 0.5) r.push('hors de l’écran, de côté : ' + nom(el))
  }
  const marcheur = document.createTreeWalker(document.querySelector('.pz-scene') || document.body, NodeFilter.SHOW_TEXT)
  const vus = new Set()
  for (let n = marcheur.nextNode(); n; n = marcheur.nextNode()) {
    const el = n.parentElement
    if (!el || !n.textContent.trim() || vus.has(el) || !visible(el) || el.closest('.sr-only, [aria-hidden="true"]')) continue
    vus.add(el)
    const t = parseFloat(getComputedStyle(el).fontSize)
    if (t < 10.9) r.push('texte de ' + t + ' px : ' + nom(el))
  }
  // Une catégorie ou un titre coupé d'un « … » sur une corde : un nom trop long pour sa colonne.
  for (const el of document.querySelectorAll('.pz-corde .pz-cat, .pz-corde .pz-nom')) {
    if (el.scrollHeight > el.clientHeight + 1) r.push('coupé sur une corde : ' + el.textContent)
  }
  const haut = document.querySelector('.pz-haut')
  // L'atelier défile par nature — sa liste est son contenu. Le puits, un récit, une salle et une fin tiennent sur l'écran.
  if (haut) {
    const d = haut.scrollHeight - haut.clientHeight
    const tient = !haut.querySelector('.pz-atelier, .pz-etapes')
    r.push(d > 0 && tient ? 'le haut défile de ' + d + ' px' : '(le haut défile de ' + d + ' px)')
    // La margelle tient à quelques pixels : ce qu'il lui reste au-dessus du Sphinx, pour voir venir la ligne de trop.
    const puits = haut.querySelector('.pz-puits')
    if (puits && d <= 0) r.push('(il reste ' + Math.floor(haut.getBoundingClientRect().bottom - parseFloat(getComputedStyle(haut).paddingBottom) - puits.getBoundingClientRect().bottom) + ' px à la margelle)')
    const cadre = haut.getBoundingClientRect()
    // Ce qui dépasse au-dessus du cadre, défilé tout en haut, ne s'atteint plus : un écran centré qui déborde le coupait
    // en deux, et le cadre ne disait défiler que de la moitié d'en bas.
    const premier = haut.firstElementChild
    if (premier && haut.scrollTop === 0 && premier.getBoundingClientRect().top < cadre.top - 0.5) r.push('le haut coupe ' + Math.round(cadre.top - premier.getBoundingClientRect().top) + ' px qu’on ne peut plus atteindre')
    // Un geste collé (\`.pz-geste\`) reste entier dans le cadre, même quand l'écran défile sous lui.
    for (const g of haut.querySelectorAll('.pz-geste')) {
      if (!visible(g)) continue
      const b = g.getBoundingClientRect()
      const dehors = Math.max(b.bottom - cadre.bottom, cadre.top - b.top)
      if (dehors > 0.5) r.push('le geste collé sort du cadre de ' + Math.round(dehors) + ' px : ' + nom(g))
    }
  }
  return r
})()`

/**
 * Le pire cas de la margelle est-il à l'écran ? Une corde à deux lignes de catégorie et trois de titre (`line-clamp` : la
 * hauteur de leur texte entier), sous « Reprendre ». En texte, comme `MESURES`.
 */
const AU_PIRE = `(() => {
  const lignes = el => Math.round(el.scrollHeight / parseFloat(getComputedStyle(el).lineHeight))
  const corde = [...document.querySelectorAll('.pz-corde')].find(c => lignes(c.querySelector('.pz-cat')) >= 2 && lignes(c.querySelector('.pz-nom')) >= 3)
  const reprendre = document.querySelector('.pz-reprendre')
  return corde && reprendre && document.querySelector('.pz-invente') ? corde.querySelector('.pz-cat').textContent + ', sur deux lignes, et son titre sur trois ; « Reprendre » de ' + Math.round(reprendre.getBoundingClientRect().height) + ' px' : ''
})()`

type Page = Awaited<ReturnType<Awaited<ReturnType<typeof navigateur.newContext>>['newPage']>>

/**
 * `peutDefiler` : un écran qui défile par nature, comme l'atelier — une énigme faite de phrases à lire (une preuve, une
 * lettre), ou une fin chargée d'un Divin, son geste collé en bas du cadre.
 */
async function photo(page: Page, nom: string, peutDefiler = false) {
  await page.waitForTimeout(450)
  await page.screenshot({ path: path.join(sortie, `${nom}.png`) })
  const lus = (await page.evaluate(MESURES)) as string[]
  const graves = lus.filter(l => !l.startsWith('(') && !(peutDefiler && l.startsWith('le haut défile')))
  console.log(`${nom} — ${lus.join(' ; ') || 'rien à dire'}`)
  if (graves.length && (!seulement || seulement.some(s => nom.includes(s)))) soucis.push(...graves.map(g => `${nom} : ${g}`))
}

async function telephone(cookie: string, [w, h]: [number, number]) {
  const ctx = await navigateur.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
  const [cle, valeur] = cookie.split('=')
  await ctx.addCookies([{ name: cle!, value: valeur!, url: banc.url }])
  const page = await ctx.newPage()
  page.on('pageerror', (e: Error) => soucis.push(`erreur de page : ${e.message}`))
  return { ctx, page }
}

/**
 * Déplie une catégorie de l'atelier, si elle ne l'est pas déjà : l'atelier les range repliées, et s'en souvient. Une
 * catégorie qui a des énigmes écrites et en invente y est deux fois depuis le 5 décembre 2026 — dans le Livre d'abord,
 * parmi les inventions ensuite : `inventions` prend la seconde.
 */
async function deplier(page: Page, nom: string, inventions = false) {
  const lignes = page.locator('.pz-categorie, .pz-famille', { has: page.locator('.pz-nom', { hasText: new RegExp(`^${nom.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+')}$`) }) })
  const categorie = inventions ? lignes.last() : lignes.first()
  if ((await categorie.getAttribute('aria-expanded')) !== 'true') await categorie.tap()
}

/** Passe les répliques du Sphinx jusqu'à ce que `attendu` paraisse. */
async function passer(page: Page, attendu: string) {
  // Jusqu'à une minute : une solution de trente coups se rejoue sous les yeux avant que le Sphinx rende la main.
  for (let i = 0; i < 300; i++) {
    if (await page.locator(attendu).count()) return
    await page.locator('.sx-boite').tap({ position: { x: 60, y: 30 } })
    await page.waitForTimeout(200)
  }
  throw new Error(`« ${attendu} » n’est jamais paru`)
}

/**
 * Passe le récit, jusqu'à la salle. Un genre qui a son exemple (« Montre-moi », le 5 décembre 2026) le propose à sa
 * première énigme sur ce téléphone : on le regarde, sa question puis chaque scène photographiée et mesurée.
 */
async function versLaSalle(page: Page, cle: string) {
  await page.getByRole('button', { name: 'Passer le récit' }).tap()
  await page.waitForSelector('.pz-salle, .sx-choix')
  if (!(await page.locator('.sx-choix').count())) return
  await photo(page, `32-${cle}-exemple-question`)
  await page.getByRole('button', { name: 'Oui, montre-moi' }).tap()
  for (let pas = 1; pas <= 12 && !(await page.locator('.pz-salle').count()); pas++) {
    await page.waitForSelector('.pz-exemple')
    // Le trajet se trace et la réplique s'écrit : la photo attend qu'ils soient finis.
    await page.waitForTimeout(2600)
    await photo(page, `32-${cle}-exemple-${pas}`)
    await page.getByRole('button', { name: 'Suite' }).tap()
    await page.waitForTimeout(700)
  }
  await page.waitForSelector('.pz-salle')
}

/** « Le loup, la chèvre et le chou », sa salle ouverte : la solution du programme, jouée au doigt — jamais écrite ici. */
async function jouerLeLoup(page: Page) {
  const loup = FICHES_OUVERTES.find(f => f.id === 'loup-chevre-chou')!
  const noms: Record<string, string> = { homme: 'L’homme', loup: 'Le loup', chevre: 'La chèvre', chou: 'Le chou' }
  for (const coup of verifier(MOULES_OUVERTS.traversee!, loup).solution as { traverse: string[] }[]) {
    for (const c of coup.traverse) await page.getByRole('button', { name: noms[c]!, exact: true }).tap()
    await page.getByRole('button', { name: /Traverser/ }).tap()
    await page.waitForTimeout(150)
  }
}

try {
  const lea = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')

  // ── Scellé : l'écran de la page fermée, et ce qu'elle attend ──────────────
  {
    const { ctx, page } = await telephone(lea, [360, 640])
    await page.goto(`${banc.url}/puits`)
    await page.waitForSelector('.en-maintenance')
    await page.waitForTimeout(300)
    await page.screenshot({ path: path.join(sortie, '00-scelle.png') })
    console.log('00-scelle —', (await page.locator('.en-maintenance').innerText()).replace(/\s+/g, ' '))
    await ctx.close()
  }

  // Le QG l'ouvre à la main : c'est ainsi que le propriétaire l'essaie avant le premier joueur aux douze maîtres. En ligne,
  // c'est ce joueur qui le descelle, et la margelle porte son nom pour tous : il s'écrit dans la base, avant que le serveur
  // ne le lise (une fois par processus).
  base.prepare('INSERT INTO meta (key, value) VALUES (?, ?)').run(DRAPEAU_DE_L_OUVERTURE, JSON.stringify({ profil: idDe('lea'), le: Date.now() }))
  const admin = await connexionAnimateur(banc.url)
  const ouverte = await ecrire(banc.url, '/api/admin/maintenance/pages/puits', { etat: 'ouverte' }, admin, 'PUT')
  if (!ouverte.ok) throw new Error(`le QG n’a pas ouvert le puits (${ouverte.status})`)

  // ── Le seuil, la margelle, l'atelier, une traversée ───────────────────────
  {
    const { ctx, page } = await telephone(lea, [360, 640])
    await page.goto(`${banc.url}/puits`)
    await page.waitForSelector('.pz-scene')
    await page.waitForTimeout(900)
    await photo(page, '01-seuil')
    // La présentation quittée en route se passe à la visite suivante (« Passer la présentation ») — et la boîte attend
    // par son bouton « Suite », que le toucher fait avancer comme la boîte.
    await page.getByRole('button', { name: 'Suite' }).tap()
    await page.waitForTimeout(400)
    await page.reload()
    await page.waitForSelector('.pz-scene')
    await page.waitForTimeout(900)
    await photo(page, '01-seuil-reprise')
    await page.getByRole('button', { name: 'Passer la présentation' }).tap()
    await page.waitForSelector('.pz-margelle')
    await page.waitForTimeout(600)
    await photo(page, '02-margelle')

    await page.getByRole('button', { name: /L’atelier/ }).tap()
    await page.waitForSelector('.pz-atelier')
    await photo(page, '03-atelier')
    await deplier(page, 'Les traversées')
    await photo(page, '03-atelier-deplie')

    await page.getByRole('button', { name: /Le loup, la chèvre et le chou/ }).tap()
    await page.waitForSelector('.pz-recit')
    await page.waitForTimeout(700)
    await photo(page, '04-recit')
    await passer(page, '.pz-salle')
    await photo(page, '05-salle')

    // Un coup refusé : le loup seul ne mène pas la barque.
    await page.getByRole('button', { name: 'Le loup', exact: true }).tap()
    await photo(page, '06-a-bord')
    await page.getByRole('button', { name: /Traverser/ }).tap()
    await photo(page, '07-refus')
    await page.getByRole('button', { name: 'Le loup', exact: true }).tap()

    // Un malheur : l'homme emmène le chou, le loup reste avec la chèvre.
    await page.getByRole('button', { name: 'L’homme', exact: true }).tap()
    await page.getByRole('button', { name: 'Le chou', exact: true }).tap()
    await page.getByRole('button', { name: /Traverser/ }).tap()
    await photo(page, '08-malheur')
    await page.waitForTimeout(2200)

    // La solution du programme, jouée au doigt : la fin vient du serveur.
    await jouerLeLoup(page)
    await page.waitForSelector('.pz-gain')
    await photo(page, '09-resolue')
    await passer(page, '.pz-atelier')
    await photo(page, '10-atelier-apres')
    // Parmi les inventions, un genre reste fermé tant que son Livre n'est pas fini (le verrou du 5 décembre 2026) : sa
    // ligne dit ce qu'il lui reste, et son toucher mène à ses énigmes du Livre, dépliées.
    await page.locator('.pz-partie', { hasText: 'Mes inventions' }).scrollIntoViewIfNeeded()
    await photo(page, '10-atelier-verrou')
    await page.locator('.pz-ligne-fermee', { has: page.locator('.pz-nom', { hasText: /^Les cruches$/ }) }).tap()
    await page.waitForSelector('#pz-livre-cruches [aria-expanded="true"]')
    await photo(page, '10-atelier-vers-le-livre')

    // Les cruches, et la langue au chat : la solution se rejoue sur le plateau.
    await page.getByRole('button', { name: /La fontaine et les deux cruches/ }).tap()
    await page.waitForSelector('.pz-recit')
    await page.getByRole('button', { name: 'Passer le récit' }).tap()
    await page.waitForSelector('.pz-salle')
    await page.getByRole('button', { name: /La grande/ }).tap()
    await photo(page, '11-cruches')
    await page.getByRole('button', { name: 'Remplir à la fontaine' }).tap()
    await page.getByRole('button', { name: /La grande/ }).tap()
    await page.getByRole('button', { name: /La petite/ }).tap()
    await photo(page, '12-cruches-versees')
    await page.getByRole('button', { name: 'Langue au chat' }).tap()
    await page.waitForSelector('.sx-choix')
    await photo(page, '13-langue-au-chat')
    await page.getByRole('button', { name: 'Oui, montre-moi' }).tap()
    await page.waitForSelector('.pz-de-sable')
    await photo(page, '14-ensablee')
    await passer(page, '.pz-salle')
    // La solution se rejoue coup par coup ; « Passer » la pose d'un coup, et le Sphinx dit la fin comme d'habitude.
    await page.waitForTimeout(900)
    await photo(page, '15-solution-qui-defile')
    await page.getByRole('button', { name: /Passer/ }).tap()
    await page.waitForTimeout(1200)
    await photo(page, '15-solution')
    await passer(page, '.pz-atelier')

    // Quitter une énigme, d'un toucher : elle attend à l'atelier. Puis le retour du téléphone, qui remonte d'un écran —
    // de l'énigme à l'atelier, de l'atelier au puits — sans jamais quitter la page avant le puits.
    await page.getByRole('button', { name: /Les trois ogres et les trois moines/ }).tap()
    await page.waitForSelector('.pz-recit')
    await page.getByRole('button', { name: 'Passer le récit' }).tap()
    await page.waitForSelector('.pz-salle')
    // Un indice : le Sphinx dit ce qu'il coûte, puis joue le pas suivant ; « Annuler » le reprend.
    await page.getByRole('button', { name: 'Un indice' }).tap()
    await page.waitForSelector('.sx-choix')
    await photo(page, '18-indice-demande')
    await page.getByRole('button', { name: 'Oui, souffle-moi' }).tap()
    await page.waitForTimeout(400)
    await photo(page, '18-indice-joue')
    await page.getByRole('button', { name: 'Annuler' }).tap()
    await photo(page, '18-annule')
    await page.getByRole('button', { name: 'Quitter l’énigme' }).tap()
    await page.waitForSelector('.pz-atelier')
    // Elle a gardé ses gestes (le pas soufflé, puis annulé) : elle se rouvre sur son plateau, sans son récit.
    await page.getByRole('button', { name: /Les trois ogres et les trois moines/ }).first().tap()
    await page.waitForSelector('.pz-salle')
    await page.goBack()
    await page.waitForSelector('.pz-atelier')
    await page.goBack()
    await page.waitForSelector('.pz-margelle')
    if (!page.url().endsWith('/puits')) soucis.push(`le retour du téléphone a quitté le puits : ${page.url()}`)
    console.log('le retour du téléphone — de l’énigme à l’atelier, de l’atelier au puits, toujours sur', new URL(page.url()).pathname)
    await photo(page, '16-margelle-apres')

    // Les plus profonds : le classement, ouvert du haut de la margelle, puis le retour au puits.
    await page.getByRole('button', { name: 'Classement' }).tap()
    await page.waitForSelector('.pz-profonds')
    await photo(page, '17-classement')
    await page.getByRole('button', { name: 'Revenir au puits' }).tap()
    await page.waitForSelector('.pz-margelle')
    await ctx.close()
  }

  // ── Un téléphone plus grand, et la plus chargée des traversées ────────────
  {
    const { ctx, page } = await telephone(lea, [390, 844])
    await page.goto(`${banc.url}/puits`)
    await page.waitForSelector('.pz-scene')
    // Un téléphone neuf : le Sphinx s'y présente encore, tant qu'elle n'est pas descendue.
    await passer(page, '.pz-margelle')
    await photo(page, '20-margelle-390')
    await page.getByRole('button', { name: /L’atelier/ }).tap()
    await deplier(page, 'Les traversées')
    await page.getByRole('button', { name: /Les cinq maris jaloux/ }).tap()
    await page.waitForSelector('.pz-recit')
    await page.getByRole('button', { name: 'Passer le récit' }).tap()
    await page.waitForSelector('.pz-salle')
    await photo(page, '21-cinq-couples-390')
    await ctx.close()
  }
  {
    const { ctx, page } = await telephone(lea, [360, 640])
    await page.goto(`${banc.url}/puits`)
    // Un téléphone neuf, et rien en route : le Sphinx s'y présente encore.
    await passer(page, '.pz-margelle')
    // Une énigme n'est en route qu'une fois un coup joué : un malheur suffit — l'homme emmène le chou —, puis on la quitte.
    await page.getByRole('button', { name: /L’atelier/ }).tap()
    await deplier(page, 'Les traversées')
    await page.getByRole('button', { name: /Le loup, la chèvre et le chou/ }).tap()
    await passer(page, '.pz-salle')
    await page.getByRole('button', { name: 'L’homme', exact: true }).tap()
    await page.getByRole('button', { name: 'Le chou', exact: true }).tap()
    await page.getByRole('button', { name: /Traverser/ }).tap()
    await page.waitForTimeout(2200)
    await page.getByRole('button', { name: 'Quitter l’énigme' }).tap()
    await page.waitForSelector('.pz-atelier')
    await photo(page, '22-atelier-en-route')
    await page.getByRole('button', { name: 'Revenir au puits' }).tap()
    await page.waitForSelector('.pz-margelle')
    await photo(page, '22-reprendre')
    await page.getByRole('button', { name: /Reprendre/ }).tap()
    // Plusieurs en route (celle du pas soufflé aussi) : l'atelier les range en tête, et la traversée s'y rouvre.
    await page.waitForSelector('.pz-salle, .pz-atelier')
    if (await page.locator('.pz-atelier').count()) await page.locator('.pz-ligne.pz-en-route', { hasText: 'Le loup' }).first().tap()
    // Reprise où elle en était : ses coups gardés, sans son récit.
    await page.waitForSelector('.pz-salle')
    await photo(page, '23-reprise-360')
    await ctx.close()
  }

  // ── Les strates (le 29 novembre 2026 au soir) : la margelle dans trois strates — sa profondeur écrite en base, une
  //    vraie descente à 520 paliers demanderait des centaines de cordes —, puis une corde qui fait entrer dans le
  //    Calcaire : une devinette, à secret, dont chaque réponse part au serveur, qui rend la fin et sa chute.
  {
    const zoe = await inscrireProfil(banc.url, 'zoe', 'Zoé', '🐙')
    const { ctx, page } = await telephone(zoe, [360, 640])
    for (const profondeur of [30, 120, 520]) {
      descendre('zoe', profondeur)
      await page.goto(`${banc.url}/puits`)
      await page.waitForSelector('.pz-margelle')
      await photo(page, `24-strate-${profondeur}`)
    }
    // La prochaine récompense touchée (le 30 novembre 2026) : au palier 240, trois cadeaux au palier 250 — le Sphinx dit le
    // premier, et le suivant au toucher ; la margelle ne bouge pas, la boîte grandit au plus de deux lignes.
    descendre('zoe', 240)
    await page.goto(`${banc.url}/puits`)
    await page.waitForSelector('.pz-margelle')
    await page.click('.pz-prochain')
    await page.waitForTimeout(1500)
    await photo(page, '24-prochain')
    await page.click('.sx-suite-bouton')
    await page.waitForTimeout(1500)
    await photo(page, '24-prochain-suite')

    // Au palier 24, la plus haute des fins qu'une devinette y rende : celle dont la source est la plus longue, parmi les
    // niveaux que ce palier tend. Prise au hasard parmi les cordes, la devinette changeait à chaque banc — les cordes se
    // tirent du profil, neuf à chaque fois —, et une source de six lignes faisait défiler la fin de 10 px une exécution sur
    // quelques-unes (le 29 novembre 2026). Les cordes sont celles de `cordesDuPalier` : le script cherche combien de fois
    // demander « D'autres cordes » pour voir la sienne tendue, et l'écrit en base, comme la profondeur.
    const PALIER = 24
    // Une seule corde de ce palier est une devinette, à un seul niveau (les cordes à thème, le 5 décembre 2026) : celui
    // que le palier donne à sa corde à deviner. Cherchée à un autre niveau, elle ne serait jamais tendue.
    const tendus: readonly number[] = [niveauxDuPalier(PALIER)[sortesDuPalier(PALIER).indexOf('deviner')]!]
    type Devinette = (typeof DEVINETTES)[number]
    const laPlus = (mesures: (d: Devinette) => number[]) =>
      DEVINETTES.filter(d => tendus.includes(d.niveau)).sort((a, b) => mesures(b).reduce((r, x, i) => r || x - mesures(a)[i]!, 0) || a.id.localeCompare(b.id))[0]!
    const longue = laPlus(d => [d.source.length, d.titre.length])
    // Sa source bornée à deux lignes, la plus haute est celle au plus long titre — deux lignes sur une fin.
    const haute = laPlus(d => [d.titre.length, d.source.length])
    console.log(`au palier ${PALIER}, la plus longue source : « ${longue.titre} » (${longue.source.length} signes) ; le plus long titre : « ${haute.titre} » (${haute.titre.length})`)

    /**
     * Un profil au palier 24, cette devinette tendue parmi ses cordes, et résolue du premier coup : elle fait entrer dans
     * le Calcaire. `enPlus` ajoute à la fin que le serveur rend ce qu'il pourrait y joindre et que ce banc ne provoque pas.
     */
    async function uneDevinetteResolue(cookie: string, login: string, devinette: Devinette, nom: string, enPlus?: (fin: FinDUnePartie) => FinDUnePartie) {
      const id = idDe(login)
      let tirages = 0
      while (!cordesDuPalier(id, PALIER, tirages, {}).some(c => 'id' in c && c.id === devinette.id)) {
        if (++tirages > 1_000_000) throw new Error(`aucun tirage ne tend « ${devinette.titre} » au palier ${PALIER}`)
      }
      // Écrit en base avec sa profondeur, comme si elle les avait demandées : ce que la page lit à chaque ouverture.
      base.prepare(`INSERT INTO puits_profils (profile_id, profondeur, tirages, faites) VALUES (?, ?, ?, '{}') ON CONFLICT(profile_id) DO UPDATE SET profondeur = excluded.profondeur, tirages = excluded.tirages`).run(id, PALIER, tirages)
      // La page ne connaît qu'une clé à une énigme à secret : son nom se relit au serveur (`nomDuJour`).
      const tendue = ((await (await fetch(`${banc.url}/api/puits`, { headers: { Cookie: cookie } })).json()) as PageDuPuits).cordes.find(c => c.moule === 'devinette')
      if (!tendue || nomDuJour(tendue.enigme) !== devinette.id) throw new Error(`le serveur ne tend pas « ${devinette.titre} » au palier ${PALIER}`)
      const ici = login === 'zoe' ? { ctx, page } : await telephone(cookie, [360, 640])
      if (enPlus) {
        await ici.page.route('**/api/puits/parties/*/gestes', async (route: any) => {
          const rendue = await route.fetch()
          const issue = (await rendue.json()) as IssueDesGestes
          await route.fulfill({ response: rendue, json: issue.fin ? { ...issue, fin: enPlus(issue.fin) } : issue })
        })
      }
      await ici.page.goto(`${banc.url}/puits`)
      await ici.page.waitForSelector('.pz-margelle')
      await ici.page.locator('.pz-corde', { hasText: 'Les devinettes' }).first().tap()
      await ici.page.waitForSelector('.pz-recit')
      await photo(ici.page, `${nom}-recit`)
      await ici.page.getByRole('button', { name: 'Passer le récit' }).tap()
      await ici.page.waitForSelector('.pz-dv-champ')
      await ici.page.locator('.pz-dv-champ').fill(devinette.acceptees[0]!)
      await ici.page.getByRole('button', { name: 'Répondre' }).tap()
      await ici.page.waitForSelector('.pz-strate-franchie')
      // Chargée d'un Divin, la fin peut défiler : « Continuer » reste alors collé au bas du cadre (`.pz-geste`), entier.
      await photo(ici.page, nom, !!enPlus)
      return ici
    }

    // Le pire : le plus long titre, et ce qu'une corde résolue peut encore joindre à sa fin — un Éclat, un trophée, un
    // Divin descendu (Hadès, le Divin du puits ; une légende inventée, plus longue que la plus longue des leurs, 135
    // signes : la sienne ne se lit qu'au téléphone de son porteur, invariant 21).
    const ines = await inscrireProfil(banc.url, 'ines', 'Inès', '🦉')
    const pire = await uneDevinetteResolue(ines, 'ines', haute, '25-strate-franchie-pire', fin => ({
      ...fin,
      gains: {
        xp: fin.gains?.xp ?? 0,
        confettis: fin.gains?.confettis ?? 0,
        recompenses: fin.gains?.recompenses?.length ? fin.gains.recompenses : [{ key: 'hf:speleologue:1', emoji: '🕳️', title: 'Le Spéléologue' }],
        eclat: fin.gains?.eclat ?? '🦉',
      },
      divins: [{ key: 'dv:hades', ton: 'eclat', legende: 'Une phrase inventée pour le banc tient ici la place de sa légende, aussi longue que la plus longue des leurs : la vraie reste à son porteur.' }],
    }))
    await pire.ctx.close()

    await uneDevinetteResolue(zoe, 'zoe', longue, '25-strate-franchie')
    // Le Sphinx l'annonce en revenant au puits : « Tu veux savoir pourquoi ? » d'abord, qu'on passe.
    for (let i = 0; i < 200 && !(await page.locator('.pz-margelle').count()); i++) {
      if (await page.getByRole('button', { name: 'Pas la peine' }).count()) await page.getByRole('button', { name: 'Pas la peine' }).tap()
      else await page.locator('.sx-boite').tap({ position: { x: 60, y: 30 } })
      await page.waitForTimeout(200)
    }
    await page.waitForTimeout(2500)
    await photo(page, '25-strate-annoncee')
    await ctx.close()
  }

  // ── Ce que le joueur dit d'une énigme (le 29 novembre 2026) : « Ma réponse était juste ? » sous les outils d'une
  //    devinette, juste après une réponse refusée, puis son merci ; la fin ensablée, le lien et le pouce à côté de
  //    « Continuer », pressé ; la solution pas à pas, et « Laquelle ? » — deux réponses refusées restent à contester. Les
  //    réponses tapées sont inventées (« zzz… ») : jamais justes. La solution se montre sur la dernière photo, comme
  //    toute solution jouée ici : jamais dans un compte rendu.
  {
    const max = await inscrireProfil(banc.url, 'max', 'Max', '🐺')
    const { ctx, page } = await telephone(max, [360, 640])
    await page.goto(`${banc.url}/puits`)
    await passer(page, '.pz-margelle')
    await page.getByRole('button', { name: /L’atelier/ }).tap()
    await page.waitForSelector('.pz-atelier')
    const d = DEVINETTES[0]!
    await deplier(page, MOULES_A_SECRET.devinette!.nom)
    await deplier(page, MOULES_A_SECRET.devinette!.familles![d.famille]!.nom)
    await page.locator('.pz-ligne', { has: page.locator('.pz-nom', { hasText: new RegExp(`^${d.titre.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+')}$`) }) }).first().tap()
    await page.waitForSelector('.pz-recit')
    await page.getByRole('button', { name: 'Passer le récit' }).tap()
    await page.waitForSelector('.pz-dv-champ')
    const repondre = async (reponse: string) => {
      await page.locator('.pz-dv-champ').fill(reponse)
      await page.getByRole('button', { name: 'Répondre' }).tap()
    }
    await repondre('zzz un')
    await page.waitForSelector('.pz-salle .pz-contester .pz-lien')
    await photo(page, '27-contester-salle', true)
    await page.getByRole('button', { name: /Ma réponse était juste/ }).tap()
    await page.waitForSelector('.pz-contester-merci')
    await photo(page, '27-contester-merci', true)
    await repondre('zzz deux')
    await page.waitForSelector('.pz-salle .pz-contester .pz-lien')
    await repondre('zzz trois')
    // Trois essais passés, elle attend : seule la langue au chat la fait s'ensabler (le 30 novembre 2026).
    await page.waitForSelector('.pz-salle .pz-contester .pz-lien')
    await page.getByRole('button', { name: 'Langue au chat' }).tap()
    await page.waitForSelector('.sx-choix')
    await page.getByRole('button', { name: 'Oui, montre-moi' }).tap()
    await page.waitForSelector('.pz-de-sable')
    await photo(page, '27-ensablee-avis')
    await page.getByRole('button', { name: 'Elle m’a plu' }).tap()
    await page.waitForSelector('.pz-pouce[aria-pressed="true"]')
    await photo(page, '27-pouce-leve')
    await passer(page, '.pz-etapes')
    await page.waitForTimeout(600)
    await page.getByRole('button', { name: /Ma réponse était juste/ }).tap()
    await page.waitForSelector('.pz-contester-choix')
    await photo(page, '27-laquelle', true)
    await page.locator('.pz-contester-choix .pz-lien').first().tap()
    await page.waitForSelector('.pz-contester-merci')
    await ctx.close()
  }

  // ── Le pire cas de la margelle (le 29 novembre 2026) : une corde à deux lignes de catégorie et trois de titre, sous
  //    « Reprendre » sur deux lignes et au-dessus de la quatrième corde — à un palier, avec la ligne de son fond, puis sur
  //    la margelle même, avec « Descellé par ». Les cordes se tirent sur l'identifiant du profil, neuf à chaque banc : il
  //    n'y paraissait qu'une fois sur quelques-unes. On en redemande (« D'autres cordes ») jusqu'à ce que la page en
  //    montre une au pire, mesurée dans la page.
  {
    const noe = await inscrireProfil(banc.url, 'noe', 'Noé', '🦉')
    // Une énigme en route, au long titre : son premier pas joué par la route — la margelle n'en montre que le titre.
    const ogres = FICHES_OUVERTES.find(f => f.id === 'missionnaires')!
    const partie = (await (await ecrire(banc.url, '/api/puits/parties', { enigme: ogres.id }, noe)).json()) as { id: string }
    const pas = verifier(MOULES_OUVERTS.traversee!, ogres).solution!.slice(0, 1).map(coup => ({ coup }))
    const joue = await ecrire(banc.url, `/api/puits/parties/${partie.id}/gestes`, { depuis: 0, gestes: pas }, noe)
    if (!joue.ok) throw new Error(`le premier pas des ogres est refusé (${joue.status})`)
    // Un genre fini, pour que la quatrième corde y soit : elle n'invente que dans un genre fini (le 5 décembre 2026), et
    // le pire cas de la margelle la compte.
    tenirLeLivrePourFini(banc, 'noe', 'lampes')
    const { ctx, page } = await telephone(noe, [360, 640])
    for (const [profondeur, nom] of [
      [30, '26-pire-palier'],
      [0, '26-pire-margelle'],
    ] as const) {
      descendre('noe', profondeur)
      let pire = ''
      let tirages = 0
      for (; !pire && tirages < CORDES_POUR_LE_PIRE; tirages++) {
        if (tirages) await ecrire(banc.url, '/api/puits/cordes', {}, noe)
        await page.goto(`${banc.url}/puits`)
        await passer(page, '.pz-margelle')
        pire = (await page.evaluate(AU_PIRE)) as string
      }
      if (!pire) throw new Error(`${nom} : aucune corde au pire cas en ${CORDES_POUR_LE_PIRE} tirages`)
      console.log(`${nom} — au ${tirages}ᵉ tirage : ${pire}`)
      await photo(page, nom)
    }
    await ctx.close()
  }

  // ── Le verrou des inventions s'ouvre : la dernière énigme écrite d'un genre, résolue. Le Sphinx le dit en revenant
  //    à l'atelier (deux lignes de sa boîte), sa catégorie du Livre et ses inventions dépliées — ses cinq niveaux.
  {
    const eva = await inscrireProfil(banc.url, 'eva', 'Eva', '🦊')
    // Les autres traversées déjà apprises, écrites à la main : il lui reste le loup, que le script sait jouer au doigt.
    const apprises = Object.fromEntries(FICHES_OUVERTES.filter(f => f.moule === 'traversee' && f.id !== 'loup-chevre-chou').map(f => [f.id, { e: 'or', etoiles: 1, gel: 0 }]))
    base.prepare(`INSERT INTO puits_profils (profile_id, profondeur, tirages, faites) VALUES (?, 0, 0, ?)`).run(idDe('eva'), JSON.stringify(apprises))
    const { ctx, page } = await telephone(eva, [360, 640])
    await page.goto(`${banc.url}/puits`)
    await page.waitForSelector('.pz-scene')
    await passer(page, '.pz-margelle')
    await page.getByRole('button', { name: /L’atelier/ }).tap()
    await page.waitForSelector('.pz-atelier')
    await deplier(page, 'Les traversées')
    await page.getByRole('button', { name: /Le loup, la chèvre et le chou/ }).tap()
    await page.waitForSelector('.pz-recit')
    await versLaSalle(page, 'traversee')
    await jouerLeLoup(page)
    await page.waitForSelector('.pz-gain')
    await passer(page, '.pz-atelier')
    // La réplique s'écrit lettre à lettre : la photo attend qu'elle soit finie.
    await page.waitForTimeout(2600)
    await photo(page, '10-atelier-genre-fini')
    await page.locator('.pz-niveaux').first().scrollIntoViewIfNeeded()
    await photo(page, '10-atelier-inventer')
    await ctx.close()
  }

  // ── Un duel gagné par des coups soufflés : la fin propose d'en dire la stratégie (le 5 décembre 2026, après la
  //    tablée — « l'indice m'a fait gagner, je n'ai rien appris »). On photographie la question, jamais la stratégie.
  {
    const gil = await inscrireProfil(banc.url, 'gil', 'Gil', '🦊')
    const { ctx, page } = await telephone(gil, [360, 640])
    await page.goto(`${banc.url}/puits`)
    await page.waitForSelector('.pz-scene')
    await passer(page, '.pz-margelle')
    await page.getByRole('button', { name: /L’atelier/ }).tap()
    await page.waitForSelector('.pz-atelier')
    await deplier(page, 'Les cailloux')
    await page.getByRole('button', { name: /Les sept cailloux/ }).tap()
    await page.waitForSelector('.pz-recit')
    await versLaSalle(page, 'cailloux')
    // À chaque tour, le coup que le Sphinx souffle : il gagne toujours, quoi que le Sphinx réponde.
    // Sa question (« Je te souffle ton coup ? ») s'écrit lettre à lettre avant ses réponses, la première fois
    // seulement : un pas de la boucle touche « Un indice », le suivant sa réponse si elle est là.
    for (let pas = 0; pas < 16 && !(await page.locator('.pz-gain').count()); pas++) {
      const oui = page.getByRole('button', { name: 'Oui, souffle-moi' })
      const indice = page.getByRole('button', { name: 'Un indice' })
      if (await oui.count()) await oui.tap()
      else if (await indice.isEnabled().catch(() => false)) await indice.tap()
      await page.waitForTimeout(2800)
    }
    await page.waitForSelector('.pz-gain')
    await passer(page, '.sx-choix')
    await page.waitForTimeout(1800)
    await photo(page, '12-duel-pourquoi')
    await page.getByRole('button', { name: 'Non, je la retenterai' }).tap()
    await passer(page, '.pz-atelier')
    await ctx.close()
  }

  // ── Chaque moule, sans rien savoir de lui : la première de ses énigmes, sa salle au départ, puis sa solution que
  //    le Sphinx rejoue sur le plateau après la langue au chat — un plateau de plus se photographie de lui-même.
  //    `MOULES=lampes,trait` : ceux-là seulement.
  {
    const voulus = process.env.MOULES?.split(',')
    const sam = await inscrireProfil(banc.url, 'sam', 'Sam', '🐼')
    const { ctx, page } = await telephone(sam, [360, 640])
    await page.goto(`${banc.url}/puits`)
    await page.waitForSelector('.pz-scene')
    await passer(page, '.pz-margelle')
    await page.getByRole('button', { name: /L’atelier/ }).tap()
    await page.waitForSelector('.pz-atelier')
    // Les moules à secret avec les autres : leur plateau se rend des vues du serveur, et leur solution se dit en mots.
    for (const m of [...Object.values(MOULES_OUVERTS), ...Object.values(MOULES_A_SECRET)]) {
      if (voulus ? !voulus.includes(m.cle) : m.cle === 'traversee' || m.cle === 'cruches') continue
      // Une catégorie sans énigme écrite se photographie d'une énigme inventée, au niveau 3 — plus aucune depuis le
      // 5 décembre 2026, où chaque genre a reçu les siennes : le chemin reste pour un genre qui naîtrait sans.
      if (![...FICHES_OUVERTES, ...FICHES_A_SECRET].some(x => x.moule === m.cle)) {
        await deplier(page, m.nom, true)
        await page.locator(`.pz-niveaux[aria-label="M’en inventer une : ${m.nom}"] .pz-niveau`).nth(2).tap()
        await page.waitForSelector('.pz-recit')
        await versLaSalle(page, m.cle)
        await photo(page, `30-${m.cle}-inventee-depart`)
        await page.getByRole('button', { name: 'Langue au chat' }).tap()
        await page.getByRole('button', { name: 'Oui, montre-moi' }).tap()
        await page.waitForSelector('.pz-de-sable')
        await passer(page, '.pz-salle, .pz-etapes')
        await page.waitForTimeout(6000)
        await photo(page, `31-${m.cle}-inventee-solution`)
        await passer(page, '.pz-atelier')
        continue
      }
      for (const f of [...FICHES_OUVERTES, ...FICHES_A_SECRET].filter(x => x.moule === m.cle).slice(0, voulus ? 9 : 1)) {
        await deplier(page, m.nom)
        // Une catégorie à familles (les devinettes) : sa famille se déplie à son tour.
        const famille = f.famille && m.familles?.[f.famille]
        if (famille) {
          await deplier(page, famille.nom)
          await photo(page, `29-${m.cle}-atelier`)
        }
        // Son nom exact, tel que la ligne le lit : ses espaces fines comprises, d'où le motif.
        const ligne = page.locator('.pz-ligne', { has: page.locator('.pz-nom', { hasText: new RegExp(`^${f.titre.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+')}$`) }) })
        await ligne.first().tap()
        await page.waitForSelector('.pz-recit')
        // Les gardiens du noir proposent leur exemple gardien par gardien, de salle en salle : ses photos portent le nom de la salle.
        await versLaSalle(page, m.cle === 'gardiens' ? f.id : m.cle)
        const seLit = m.socle === 'preuve' || m.socle === 'lettre'
        await photo(page, `30-${m.cle}-${f.id}-depart`, seLit)
        // Une allumette en main : le pied dit qu'elle se repose, et elle-même se touche pour la reposer (la tablée du
        // 30 novembre 2026 : rien ne le disait).
        if (m.cle === 'allumettes') {
          await page.locator('.pz-al-allu').first().tap()
          await page.waitForSelector('.pz-al-main')
          await photo(page, `30-${m.cle}-${f.id}-en-main`)
          await page.locator('.pz-al-main').tap()
          await page.waitForSelector('.pz-al-main', { state: 'detached' })
        }
        // Un moule à secret qui souffle : la forme du mot d'une devinette, puis sa première lettre ; une dalle sûre des
        // pièges, puis une autre — ce que le serveur révèle. Les pièges ont une salle écrite depuis le 5 décembre 2026 :
        // jusque-là, seule une devinette passait par ici, et le script attendait sa forme pour tous.
        if ((m as SecretQuelconque).souffle) {
          await page.getByRole('button', { name: 'Un indice' }).tap()
          await page.getByRole('button', { name: 'Oui, souffle-moi' }).tap()
          if (m.cle === 'devinette') await page.waitForSelector('.pz-dv-forme')
          else await page.waitForTimeout(900)
          await page.getByRole('button', { name: 'Un indice' }).tap()
          await page.waitForTimeout(600)
          await photo(page, `30-${m.cle}-${f.id}-souffle`, seLit)
        }
        // Les gardiens dans le noir (le 6 décembre 2026) : un gardien touché fait redire sa règle au Sphinx ; puis un
        // premier pas qui fait prendre — le plateau figé montre en rouge ce qui a vu, et le Sphinx dit l'étoile perdue.
        // Un pas raté, jamais un pas de la solution : la photo ne dit que ce qu'il ne fallait pas faire.
        if (m.cle === 'gardiens' && (f as { noir?: true }).noir) {
          await page.locator('.pz-ga-case:has(.pz-ga-pion):not(:has(circle[r="10"]))').first().tap()
          await photo(page, `30-${m.cle}-${f.id}-regle`)
          const depart = m.depart(f, 0)
          const fatal = (m.coups!(f, depart) as { va: string }[]).find(coup => { const e = m.jouer(f, depart, coup).etat; const fin = e && m.fini(f, e); return !!fin && 'perdu' in fin })
          if (fatal) {
            const fleches: Record<string, string> = { h: 'Un pas vers le haut', b: 'Un pas vers le bas', g: 'Un pas à gauche', d: 'Un pas à droite', reste: 'Attendre' }
            await page.getByRole('button', { name: fleches[fatal.va]!, exact: true }).tap()
            // Le plateau ne reste figé qu'une seconde et demie : la photo se prend dedans.
            await photo(page, `30-${m.cle}-${f.id}-pris`)
            const rouges = await page.locator('.pz-ga-vue').count()
            console.log(`   ${f.id} : pris au premier pas, ${rouges} case${rouges > 1 ? 's' : ''} en rouge ; le Sphinx : « ${(await page.locator('.sx-boite').innerText()).replace(/\s+/g, ' ').trim()} »`)
            if (!rouges) soucis.push(`${f.id} : pris, et rien ne montre ce qui a vu`)
            await page.waitForTimeout(1800)
            if (await page.locator('.pz-ga-vue').count()) soucis.push(`${f.id} : le rouge reste après la prise`)
          }
        }
        await page.getByRole('button', { name: 'Langue au chat' }).tap()
        await page.getByRole('button', { name: 'Oui, montre-moi' }).tap()
        await page.waitForSelector('.pz-de-sable')
        // La solution : rejouée sur le plateau, ou dite pas à pas quand elle ne s'y rejoue pas.
        await passer(page, '.pz-salle')
        const coups = verifier(m, f).solution?.length ?? 0
        await page.waitForTimeout(Math.min(12_000, 1200 + coups * 850))
        await photo(page, `31-${m.cle}-${f.id}-solution`, seLit)
        await passer(page, '.pz-atelier')
      }
    }
    await ctx.close()
  }
} finally {
  base.close()
  await navigateur.close()
  await banc.close()
}

if (soucis.length) {
  console.error(`\n${soucis.length} souci(s) :\n- ${soucis.join('\n- ')}`)
  process.exitCode = 1
} else console.log(`\nRien à redire. Les photos : ${sortie}`)
