// Le puits du Sphinx, au téléphone, au doigt, sur un serveur jetable : la page
// scellée, le seuil, la margelle et ses trois cordes, l'atelier, le récit d'une
// énigme, sa salle, un coup refusé, un malheur, la solution jouée jusqu'à la
// fin que le serveur rend, puis les cruches, les strates, et le pire cas de la
// margelle, cherché de corde en corde (`26-pire-*`) — en 360 × 640, et la
// margelle et une salle en 390 × 844.
//
//   npm run build -w client
//   cd server && npx tsx scripts/rendu-puits.ts ../export/puits
//
// À chaque photo, ce qui élargit la page, un écran qui défile alors qu'il doit
// tenir (tous, sauf l'atelier et les énigmes faites de phrases à lire : les
// preuves et les lettres), les cibles de doigt sous 44 px et le texte sous 11 px. Il sort en
// erreur si l'un d'eux casse (`SEULEMENT=margelle,salle` : ces photos seulement
// comptent ; sans dossier, `export/puits`).
import { createRequire } from 'node:module'
import { spawnSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { connexionAnimateur, demarrer, ecrire, inscrireProfil } from '../test/banc'
import { MOULES_OUVERTS, FICHES_OUVERTES } from '../../shared/puits/catalogue'
import { verifier, type SecretQuelconque } from '../../shared/puits/socle'
import { FICHES_A_SECRET, MOULES_A_SECRET } from '../src/core/secretsDuPuits'
import { DEVINETTES } from '../src/core/secretsDuPuits/devinette'
import { DRAPEAU_DE_L_OUVERTURE, nomDuJour } from '../src/core/puits'
import type { PageDuPuits } from '../../shared/puits/vues'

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

/** `seLit` : une énigme faite de phrases à lire — une preuve, une lettre — défile par nature, comme l'atelier. */
async function photo(page: Page, nom: string, seLit = false) {
  await page.waitForTimeout(450)
  await page.screenshot({ path: path.join(sortie, `${nom}.png`) })
  const lus = (await page.evaluate(MESURES)) as string[]
  const graves = lus.filter(l => !l.startsWith('(') && !(seLit && l.startsWith('le haut défile')))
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

/** Déplie une catégorie de l'atelier, si elle ne l'est pas déjà : l'atelier les range repliées, et s'en souvient. */
async function deplier(page: Page, nom: string) {
  const categorie = page.locator('.pz-categorie, .pz-famille', { has: page.locator('.pz-nom', { hasText: new RegExp(`^${nom.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+')}$`) }) }).first()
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
    await passer(page, '.pz-margelle')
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
    const loup = FICHES_OUVERTES.find(f => f.id === 'loup-chevre-chou')!
    const noms: Record<string, string> = { homme: 'L’homme', loup: 'Le loup', chevre: 'La chèvre', chou: 'Le chou' }
    for (const coup of verifier(MOULES_OUVERTS.traversee!, loup).solution as { traverse: string[] }[]) {
      for (const c of coup.traverse) await page.getByRole('button', { name: noms[c]!, exact: true }).tap()
      await page.getByRole('button', { name: /Traverser/ }).tap()
      await page.waitForTimeout(150)
    }
    await page.waitForSelector('.pz-gain')
    await photo(page, '09-resolue')
    await passer(page, '.pz-atelier')
    await photo(page, '10-atelier-apres')
    // Une catégorie qui invente : ses cinq niveaux, au bout de ses énigmes.
    await deplier(page, 'Les cruches')
    await page.locator('.pz-niveaux').first().scrollIntoViewIfNeeded()
    await photo(page, '10-atelier-inventer')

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
    await page.waitForTimeout(2500)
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
    // Au palier 24, une devinette parmi les cordes — on en redemande jusqu'à en avoir une —, résolue du premier coup.
    descendre('zoe', 24)
    const lire = async () => (await (await fetch(`${banc.url}/api/puits`, { headers: { Cookie: zoe } })).json()) as PageDuPuits
    let corde = (await lire()).cordes.find(c => c.moule === 'devinette')
    for (let i = 0; !corde && i < 60; i++) {
      await ecrire(banc.url, '/api/puits/cordes', {}, zoe)
      corde = (await lire()).cordes.find(c => c.moule === 'devinette')
    }
    if (!corde) throw new Error('aucune devinette parmi les cordes en soixante tirages')
    // La page ne connaît qu'une clé à une énigme à secret : son nom se relit au serveur (`nomDuJour`).
    const reponse = DEVINETTES.find(d => d.id === nomDuJour(corde!.enigme))!.acceptees[0]!
    await page.goto(`${banc.url}/puits`)
    await page.waitForSelector('.pz-margelle')
    await page.locator('.pz-corde', { hasText: 'Les devinettes' }).first().tap()
    await page.waitForSelector('.pz-recit')
    await page.getByRole('button', { name: 'Passer le récit' }).tap()
    await page.waitForSelector('.pz-dv-champ')
    await page.locator('.pz-dv-champ').fill(reponse)
    await page.getByRole('button', { name: 'Répondre' }).tap()
    await page.waitForSelector('.pz-strate-franchie')
    await photo(page, '25-strate-franchie')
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
      // Une catégorie sans énigme écrite — le Sphinx les invente toutes — se photographie d'une énigme inventée, au niveau 3.
      if (![...FICHES_OUVERTES, ...FICHES_A_SECRET].some(x => x.moule === m.cle)) {
        await deplier(page, m.nom)
        await page.locator(`.pz-niveaux[aria-label="M’en inventer une : ${m.nom}"] .pz-niveau`).nth(2).tap()
        await page.waitForSelector('.pz-recit')
        await page.getByRole('button', { name: 'Passer le récit' }).tap()
        await page.waitForSelector('.pz-salle')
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
        await page.getByRole('button', { name: 'Passer le récit' }).tap()
        await page.waitForSelector('.pz-salle')
        const seLit = m.socle === 'preuve' || m.socle === 'lettre'
        await photo(page, `30-${m.cle}-${f.id}-depart`, seLit)
        // Un moule à secret qui souffle : la forme du mot, puis sa première lettre — ce que le serveur révèle.
        if ((m as SecretQuelconque).souffle) {
          await page.getByRole('button', { name: 'Un indice' }).tap()
          await page.getByRole('button', { name: 'Oui, souffle-moi' }).tap()
          await page.waitForSelector('.pz-dv-forme')
          await page.getByRole('button', { name: 'Un indice' }).tap()
          await page.waitForTimeout(600)
          await photo(page, `30-${m.cle}-${f.id}-souffle`, seLit)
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
