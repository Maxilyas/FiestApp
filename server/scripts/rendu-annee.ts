// « Ton année » (`/annee`, `client/src/views/AnneeApp.tsx`), photographiée au
// téléphone sur un serveur jetable : l'année de Léa — les chiffres de la
// maquette (`retours/2026-12-07/retrospective/maquette.html`), posés à la
// main dans la réponse de `GET /api/joueur/annee` (`page.route`) : le relevé
// de l'année est au serveur, et une photo de la page n'a pas à attendre qu'une
// base en ait de quoi le remplir. Puis :
//
//   - chaque écran à son état final (« moins de mouvement » : rien n'avance seul,
//     chaque écran est sa dernière image), et l'affiche à partager ;
//   - la révélation de la personnalité à chaque rareté — commune, peu commune,
//     rare, épique, légendaire, unique — une fois la barre arrêtée, ses effets
//     en mouvement ; la descente en cours et l'impact, pour la légendaire et
//     l'unique ; puis sans part à comparer ;
//   - l'année de Tom, qui n'a joué qu'au quiz du jour : cinq écrans, pas douze ;
//   - le lien « Revoir ton année » sous « Ma carrière ».
//
// À chaque photo, ce que l'écran fait : s'il défile, s'il déborde de côté, un
// texte sous 11 px. Le script sort en erreur si un écran défile en 360 × 640,
// déborde, ou écrit sous 11 px.
//
//   npm run build -w client
//   cd server && npx tsx scripts/rendu-annee.ts ../retours/2026-12-07/retrospective/rendu
//
// `ECRAN=390x844` pour une autre taille (360 × 640 d'office).
import { createRequire } from 'node:module'
import { spawnSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { connexionAnimateur, demarrer, ecrire, inscrireProfil } from '../test/banc'
import type { AnneeDUnJoueur, RareteDeLAnnee } from '../../shared/annee'
import { planDeLaDescente, verdictDe } from '../../client/src/views/annee/recit'

const sortie = path.resolve(process.argv[2] ?? '../retours/2026-12-07/retrospective/rendu')
mkdirSync(sortie, { recursive: true })
const { chromium } = createRequire(path.join(spawnSync('npm', ['root', '-g'], { encoding: 'utf8' }).stdout.trim(), 'rendu.js'))('playwright')
const [largeur, hauteur] = (process.env.ECRAN ?? '360x640').split('x').map(Number)

/** Les jours où Léa a joué le quiz du jour : arrivée le 24 septembre, sa série de 41 jours du 25 octobre au 4 décembre. */
function joursDeLea(): string[] {
  const jours: string[] = []
  const jour = (t: number) => new Date(t).toISOString().slice(0, 10)
  const debut = Date.UTC(2026, 8, 24)
  // Avant sa série, vingt-trois jours sur trente, toujours les mêmes.
  let s = 5
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647
  for (let t = debut; t < Date.UTC(2026, 9, 24); t += 86_400_000) if (r() < 0.78 && jours.length < 23) jours.push(jour(t))
  for (let t = Date.UTC(2026, 9, 25); t <= Date.UTC(2026, 11, 4); t += 86_400_000) jours.push(jour(t))
  return jours
}

/** Une cloche penchée vers la gauche : beaucoup de réponses vives, une longue traîne (la maquette). */
const histogramme = Array.from({ length: 20 }, (_, k) => Math.round(Math.exp(-Math.pow(Math.log((k + 0.5) / 2.6), 2) / 0.55) * 120))

/** L'année de Léa, telle que le serveur la rendrait : les chiffres de la maquette. */
const LEA: AnneeDUnJoueur = {
  annee: 2026,
  joueur: { nom: 'Léa', avatar: '🦄', legendaire: 'lg:phenix', finition: 'or' },
  ouverture: { depuis: '2026-09-24', joursActifs: 87 },
  total: {
    questions: 2392,
    parMode: [
      { mode: 'soirees', questions: 412 },
      { mode: 'jour', questions: 640 },
      { mode: 'campagne', questions: 980 },
      { mode: 'duels', questions: 210 },
      { mode: 'cabinet', questions: 150 },
    ],
    plusQue: 0.91,
    jalon: { justes: 1000, le: '2026-11-03' },
  },
  soirees: {
    nombre: 14,
    quizGagnes: 3,
    podiums: 6,
    parMois: [0, 0, 0, 0, 0, 0, 0, 0, 3, 4, 5, 2],
    hotes: 4,
    qg: { nom: 'Hugo', soirees: 7 },
    plusGrande: { le: '2026-10-31', invites: 18, chez: 'Inès' },
  },
  reflexe: {
    record: { ms: 740, question: { texte: 'Quelle est la capitale de l’Australie ?', reponse: 'Canberra', le: '2026-11-08', chez: 'Hugo' } },
    moyenMs: 3100,
    plusVifQue: 0.84,
    histogramme,
  },
  categories: {
    reine: { categorie: 'Cinéma & séries', qcm: 196, justes: 159 },
    beteNoire: { categorie: 'Sciences', qcm: 124, justes: 47, progres: 0.12 },
  },
  genie: {
    coup: { texte: 'En quelle année est sorti le premier épisode des Simpson ?', reponse: '1989', le: '2026-11-22', chez: 'Inès', salle: 24, justes: 2 },
    piege: { texte: 'Combien de pattes a une araignée ?', reponse: 'Huit', le: '2026-10-12', chez: null, part: 0.96 },
  },
  calendrier: { jours: joursDeLea(), serie: 41, heure: 23 * 60 + 12, jourFetiche: { jour: 6, fois: 14, sur: 15 }, champion: 2 },
  rival: { adversaire: { nom: 'Hugo', avatar: '🦊' }, duels: 12, victoires: 7, defaites: 5 },
  duels: { nombre: 31, victoires: 18, coteMax: { cote: 1142, le: '2026-11-28' } },
  acolyte: { ami: { nom: 'Camille', avatar: '🦉', legendaire: 'lg:chouette' }, soirees: 11, podiumsEnsemble: 2, devant: 9 },
  collection: {
    avatars: 23,
    legendaires: ['lg:phenix', 'lg:kraken', 'lg:chouette', 'lg:dragon'],
    compagnon: { nom: 'Nox', espece: 'loup', depuis: '2026-11-19' },
    depenses: 3800,
    plusBelAchat: { nom: 'Aurore', prix: 1500 },
  },
  personnalite: {
    cle: 'chouette',
    emoji: '🦉',
    nom: 'La Chouette foudroyante',
    phrase: 'Le quiz, c’est quand la maison dort.',
    traits: [
      { emoji: '🦉', label: 'Nuit' },
      { emoji: '⚡', label: 'Vitesse' },
      { emoji: '🎬', label: 'Cinéma' },
      { emoji: '⏱️', label: 'Régularité' },
    ],
    ont: 7,
    sur: 100,
    rarete: 'rare',
  },
}

/** Tom, qui n'a joué qu'au quiz du jour : ni soirée, ni duel, ni acolyte — et trop peu de joueurs pour une part. */
const TOM: AnneeDUnJoueur = {
  annee: 2026,
  joueur: { nom: 'Tom', avatar: '🐻' },
  ouverture: { depuis: '2026-11-02', joursActifs: 19 },
  total: { questions: 190, parMode: [{ mode: 'jour', questions: 190 }], plusQue: null, jalon: { justes: 100, le: '2026-11-25' } },
  soirees: null,
  reflexe: null,
  categories: null,
  genie: null,
  calendrier: { jours: joursDeLea().filter(j => j >= '2026-11-02' && j <= '2026-11-20'), serie: 19, heure: 12 * 60 + 41, jourFetiche: null, champion: 0 },
  rival: null,
  duels: null,
  acolyte: null,
  collection: null,
  personnalite: { cle: 'pousse', emoji: '🌱', nom: 'La Jeune Pousse', phrase: 'Ton année ne fait que commencer. La prochaine sera la tienne.', traits: [{ emoji: '🌱', label: 'Découverte' }], ont: 3, sur: 6, rarete: null },
}

/** La personnalité de Léa à chaque rareté : la même carte, ses semblables plus ou moins nombreux. */
const RARETES: [RareteDeLAnnee, Partial<AnneeDUnJoueur['personnalite']>][] = [
  ['commune', { ont: 31, sur: 100, nom: 'Le Cotillon festif', emoji: '🎉', cle: 'cotillon', phrase: 'Ta place, c’est au milieu de la salle, le téléphone à la main.' }],
  ['peucommune', { ont: 14, sur: 100, nom: 'La Tasse de café du midi', emoji: '☕', cle: 'tasse', phrase: 'La pause de midi, c’est sacré : c’est l’heure du quiz.' }],
  ['rare', { ont: 7, sur: 100 }],
  ['epique', { ont: 9, sur: 300, nom: 'La Boule de cristal visionnaire', emoji: '🔮', cle: 'cristal', phrase: 'Les chiffres, tu les sens venir avant tout le monde.' }],
  ['legendaire', { ont: 3, sur: 342, nom: 'La Licorne imprévisible', emoji: '🦄', cle: 'licorne', phrase: 'Quand toute la salle se trompe, toi, tu sais.' }],
  ['unique', { ont: 1, sur: 342, nom: 'La Comète', emoji: '☄️', cle: 'comete', phrase: 'Rapide, juste, fidèle… tout à la fois. Une comète, ça ne passe pas souvent.' }],
]

/** Ce que l'écran fait : s'il défile, s'il déborde de côté, un texte visible sous 11 px. */
const MESURE = `(() => {
  const ecran = document.querySelector('.an-ecran')
  const defile = ecran ? Math.max(0, ecran.scrollHeight - ecran.clientHeight) : 0
  const large = document.documentElement.scrollWidth > window.innerWidth || (ecran ? ecran.scrollWidth > ecran.clientWidth + 1 : false)
  const petits = [...document.querySelectorAll('.an-tel *')].filter(e => {
    if (![...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) return false
    const s = getComputedStyle(e)
    const r = e.getBoundingClientRect()
    if (s.display === 'none' || s.visibility === 'hidden' || r.width < 2 || r.height < 2) return false
    return parseFloat(s.fontSize) < 10.99
  }).map(e => (e.className || e.tagName) + ' ' + getComputedStyle(e).fontSize + ' « ' + e.textContent.trim().slice(0, 24) + ' »')
  const bas = ecran ? [...ecran.querySelectorAll('*')].reduce((m, e) => Math.max(m, e.getBoundingClientRect().bottom), 0) : 0
  return { defile, large, petits, libre: Math.round(window.innerHeight - bas) }
})()`

type Mesure = { defile: number; large: boolean; petits: string[]; libre: number }
const rapport: Record<string, Mesure> = {}
let rate = 0

const banc = await demarrer()
const navigateur = await chromium.launch({ headless: true })
try {
  const admin = await connexionAnimateur(banc.url)
  const lea = await inscrireProfil(banc.url, 'lea', 'Léa', '🦄')
  // La page naît « bientôt » : l'administrateur l'ouvre à tous, comme au QG.
  const ouverte = await ecrire(banc.url, '/api/admin/maintenance/pages/annee', { etat: 'ouverte' }, admin, 'PUT')
  if (!ouverte.ok) console.log(`(la page ne s'ouvre pas au QG : ${ouverte.status} — la page sert peut-être déjà tout le monde)`)

  const contexte = async (annee: AnneeDUnJoueur, calme: boolean) => {
    const ctx = await navigateur.newContext({ viewport: { width: largeur, height: hauteur }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, reducedMotion: calme ? 'reduce' : 'no-preference' })
    const [nom, valeur] = lea.split('=')
    await ctx.addCookies([{ name: nom, value: valeur, url: banc.url }])
    const page = await ctx.newPage()
    page.on('pageerror', (e: Error) => console.error('[page]', e.message))
    // L'année, posée à la main ; « vue », accusée sans rien écrire.
    await page.route(/\/api\/joueur\/annee$/, (route: any) => route.fulfill({ json: annee }))
    await page.route(/\/api\/joueur\/annee\/vue$/, (route: any) => route.fulfill({ json: { accuse: true } }))
    return { ctx, page }
  }

  const photo = async (page: any, nom: string, doitTenir = true) => {
    // En JPEG : trente photos en PNG à la densité 2 pesaient vingt mégaoctets dans `retours/`.
    await page.screenshot({ path: path.join(sortie, `${nom}.jpg`), type: 'jpeg', quality: 82 })
    const m = (await page.evaluate(MESURE)) as Mesure
    rapport[nom] = m
    const fautes = [m.large && 'DÉBORDE DE CÔTÉ', doitTenir && m.defile > 0 && `DÉFILE DE ${m.defile} PX`, m.petits.length > 0 && `TEXTE SOUS 11 PX : ${m.petits.join(' ; ')}`].filter(Boolean)
    if (fautes.length) rate++
    console.log(`${nom}.jpg — ${m.defile > 0 ? `défile de ${m.defile} px` : `tient (${m.libre} px de libre)`}${fautes.length ? ` — ${fautes.join(' — ')}` : ''}`)
  }

  /** Chaque écran à son état final, l'un après l'autre, aux flèches du clavier. */
  const tousLesEcrans = async (annee: AnneeDUnJoueur, prefixe: string) => {
    const { ctx, page } = await contexte(annee, true)
    await page.goto(`${banc.url}/annee`)
    await page.waitForSelector('.an-ecran')
    await page.waitForTimeout(700)
    const n = await page.locator('.an-barres i').count()
    for (let k = 0; k < n; k++) {
      const cle = ((await page.locator('.an-ecran').getAttribute('class')) as string).match(/an-e-([a-z]+)/)?.[1] ?? String(k)
      if (cle === 'recap') await page.waitForSelector('.an-affiche img', { timeout: 8000 }).catch(() => console.log('   (l’affiche ne s’est pas dessinée)'))
      await page.waitForTimeout(cle === 'recap' ? 600 : 350)
      await photo(page, `${prefixe}-${String(k + 1).padStart(2, '0')}-${cle}`)
      await page.keyboard.press('ArrowRight')
      await page.waitForTimeout(150)
    }
    // L'affiche elle-même, à sa taille de story.
    if (prefixe === 'lea') {
      // Redessinée de l'image montrée : la politique de la page refuse un `fetch` vers son adresse `blob:`.
      const jpeg = await page.evaluate(`(() => { const img = document.querySelector('.an-affiche img'); if (!img) return null; const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight; c.getContext('2d').drawImage(img, 0, 0); return c.toDataURL('image/jpeg', 0.88) })()`)
      if (typeof jpeg === 'string') writeFileSync(path.join(sortie, 'lea-affiche-1080x1920.jpg'), Buffer.from(jpeg.split(',')[1], 'base64'))
    }
    await ctx.close()
  }

  await tousLesEcrans(LEA, 'lea')
  await tousLesEcrans(TOM, 'tom')

  // La révélation, à chaque rareté, en mouvement : la page mise en pause (elle n'avance pas d'elle-même), on file à la
  // personnalité aux flèches, puis on la regarde se jouer.
  for (const [rarete, p] of RARETES) {
    const annee: AnneeDUnJoueur = { ...LEA, personnalite: { ...LEA.personnalite, ...p, rarete } }
    const { ctx, page } = await contexte(annee, false)
    await page.goto(`${banc.url}/annee`)
    await page.waitForSelector('.an-ecran')
    await page.locator('.an-geste-pause').click()
    for (let k = 0; k < 10; k++) await page.keyboard.press('ArrowRight')
    await page.waitForSelector('.an-e-personnalite')
    // Le temps de la carte (1,3 s), de la question (0,9 s), puis celui de la descente, cran par cran.
    const descente = planDeLaDescente(verdictDe(annee.personnalite)!.position).dureeMs
    if (rarete === 'legendaire' || rarete === 'unique') {
      await page.waitForTimeout(1300 + 900 + descente * 0.6)
      await photo(page, `perso-${rarete}-descente`)
      await page.waitForTimeout(descente * 0.4 + 260)
      await photo(page, `perso-${rarete}-impact`)
      await page.waitForTimeout(2600)
    } else await page.waitForTimeout(1300 + 900 + descente + 2400)
    await photo(page, `perso-${rarete}`)
    await ctx.close()
  }
  // Sous « moins de mouvement » : l'état final d'emblée, effets compris, immobiles.
  {
    const annee: AnneeDUnJoueur = { ...LEA, personnalite: { ...LEA.personnalite, ...RARETES[4][1], rarete: 'legendaire' } }
    const { ctx, page } = await contexte(annee, true)
    await page.goto(`${banc.url}/annee`)
    await page.waitForSelector('.an-ecran')
    for (let k = 0; k < 10; k++) await page.keyboard.press('ArrowRight')
    await page.waitForSelector('.an-e-personnalite .an-badge')
    await page.waitForTimeout(300)
    await photo(page, 'perso-legendaire-calme')
    await ctx.close()
  }
  // Sans part : trop peu de joueurs pour comparer.
  {
    const annee: AnneeDUnJoueur = { ...LEA, personnalite: { ...LEA.personnalite, ont: 2, sur: 6, rarete: null } }
    const { ctx, page } = await contexte(annee, false)
    await page.goto(`${banc.url}/annee`)
    await page.waitForSelector('.an-ecran')
    await page.locator('.an-geste-pause').click()
    for (let k = 0; k < 10; k++) await page.keyboard.press('ArrowRight')
    await page.waitForTimeout(2400)
    await photo(page, 'perso-sans-part')
    await ctx.close()
  }
  // Le lien discret, sous « Ma carrière ».
  {
    const { ctx, page } = await contexte(LEA, true)
    await page.goto(`${banc.url}/profil#carriere`)
    await page.waitForSelector('.atlas')
    await page.waitForTimeout(600)
    await page.screenshot({ path: path.join(sortie, 'carriere-lien.jpg'), type: 'jpeg', quality: 82 })
    const lien = await page.locator('.carriere-annee').count()
    console.log(`carriere-lien.jpg — ${lien ? '« Revoir ton année » est là' : 'PAS DE LIEN'}`)
    if (!lien) rate++
    await ctx.close()
  }

  writeFileSync(path.join(sortie, 'mesures.json'), JSON.stringify(rapport, null, 2))
  console.log(`Photos et mesures dans ${sortie}`)
  // Par le code de sortie de Node, pas `process.exit()` : ce qui vient de s'écrire part d'abord (règle `tests.md`).
  if (rate > 0) process.exitCode = 1
} finally {
  await navigateur.close()
  await banc.close()
}
