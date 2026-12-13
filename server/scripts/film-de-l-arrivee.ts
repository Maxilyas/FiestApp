// L'arrivée des Amnésiens en vidéo à partager (le propriétaire, le 12 décembre 2026 : « Les deux » — une animation
// dans l'application, et la même en vidéo). Pas un montage à part : la vraie animation de l'accueil, filmée image par
// image. Elle est une fonction pure du temps (`poser`, `client/src/components/arrivee-des-amnesiens.ts`), que le
// composant laisse piloter sous un navigateur piloté (`window.__arrivee`) : chaque image est posée à son instant
// exact, puis photographiée — un enregistrement d'écran aurait sauté des images sur une machine chargée. Trente
// images par seconde, en 1080 × 1920 (le téléphone de référence, 360 × 640, à trois points par pixel), puis ffmpeg
// en fait un MP4 (H.264, que WhatsApp et un iPhone lisent). Sans son : il est coupé par défaut dans l'application,
// et aucune voix n'est encore écrite. « Passer » n'est pas filmé : on ne passe pas une vidéo.
// Une figurante, Léa : jamais un vrai joueur. Le client construit d'abord (`npm run build -w client`).
//
//   npx tsx scripts/film-de-l-arrivee.ts [dossier]      → [dossier]/l-arrivee-des-amnesiens.mp4
import { createRequire } from 'node:module'
import { spawnSync } from 'node:child_process'
import { mkdirSync, rmSync } from 'node:fs'
import path from 'node:path'
import { connexionAnimateur, demarrer, ecrire, inscrireProfil } from '../test/banc'
import { BaseDeLaCampagne, lireQuestionDeLaBase } from '../src/core/baseCampagne'
import { SOUS_THEMES } from '../../shared/etiquettes'
import { DUREE } from '../../client/src/components/arrivee-des-amnesiens'

const sortie = path.resolve(process.argv[2] ?? '../export/invasion')
const images = path.join(sortie, 'images-du-film')
const IMAGES_PAR_SECONDE = 30
/** La dernière image tenue : le temps de lire « Défendre la Terre » avant que la vidéo ne boucle. */
const TENUE_DE_LA_FIN_S = 2.5
rmSync(images, { recursive: true, force: true })
mkdirSync(images, { recursive: true })

function chargerPlaywright(): any {
  const globale = spawnSync('npm', ['root', '-g'], { encoding: 'utf8' }).stdout.trim()
  return createRequire(path.join(globale, 'rendu.js'))('playwright')
}
const { chromium } = chargerPlaywright()

/** De quoi ouvrir la campagne : sans elle, pas d'épingle sur l'accueil, et l'arrivée n'a rien à aspirer. */
function petiteBase(): BaseDeLaCampagne {
  const questions = Array.from({ length: 60 }, (_, n) => {
    const autres = ['A', 'B', 'C', 'D', 'E', 'F'].map(l => `Autre réponse ${l}${n}`)
    const lu = lireQuestionDeLaBase({
      id: `film${String(n).padStart(4, '0')}`,
      texte: `Question d’essai ${n} sur ce pays : quelle est la bonne réponse parmi les quatre ?`,
      reponses: [`Bonne réponse ${n}`, ...autres.slice(0, 3)],
      bonne: 0,
      anecdote: null,
      categorie: 'Géographie',
      sousTheme: SOUS_THEMES['Géographie'][0].cle,
      etiquettes: ['irlande'],
      difficulte: [1, 2, 3][n % 3],
      ageMin: 10,
      date: null,
      entites: [],
      portee: 'monde',
      valeur: null,
      leurres: autres,
      dureeDeVie: 'stable',
      explication: '',
      source: null,
      confiance: 3,
      aRelire: [],
    })
    if ('refus' in lu) throw new Error(`petiteBase : ${lu.refus}`)
    return lu.question
  })
  return new BaseDeLaCampagne(questions)
}

// La veille de la saison de Noël, puis son premier matin : l'arrivée se joue au premier accueil d'une saison ouverte.
const horloge = { t: Date.UTC(2026, 11, 18, 11, 0) }
const banc = await demarrer({ baseDeLaCampagne: petiteBase(), horlogeDuJour: () => ++horloge.t })
const navigateur = await chromium.launch({ headless: true })
try {
  const admin = await connexionAnimateur(banc.url)
  const lea = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')
  const r = await ecrire(banc.url, '/api/admin/invasion', { jour: '2026-12-19', jours: 16 }, admin)
  if (r.status !== 200) throw new Error(`la saison ne se programme pas : ${await r.text()}`)
  horloge.t = Date.UTC(2026, 11, 19, 9, 0)

  const ctx = await navigateur.newContext({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 3 })
  const [nom, valeur] = lea.split('=')
  await ctx.addCookies([{ name: nom, value: valeur, url: banc.url }])
  const page = await ctx.newPage()
  page.on('pageerror', (e: Error) => console.error('[page]', e.message))
  await page.goto(`${banc.url}/`)
  await page.waitForSelector('.arr-voile', { timeout: 20_000 })
  await page.waitForFunction(() => !!(globalThis as any).__arrivee)
  await page.addStyleTag({ content: '.arr-passer { visibility: hidden !important; }' })
  // Ses poses et le monde peint sont décodés avant la première image ; les polices aussi, pour les bulles.
  await page.evaluate(() => (globalThis as any).document.fonts.ready)

  const combien = Math.ceil(DUREE * IMAGES_PAR_SECONDE)
  for (let i = 0; i <= combien; i++) {
    const t = Math.min(DUREE, i / IMAGES_PAR_SECONDE)
    await page.evaluate((x: number) => (globalThis as any).__arrivee.aller(x), t)
    // Une image du navigateur passe entre la pose et la photo : le style posé est bien celui qu'on photographie.
    await page.evaluate(() => new Promise(fini => (globalThis as any).requestAnimationFrame(() => (globalThis as any).requestAnimationFrame(fini))))
    await page.screenshot({ path: path.join(images, `${String(i).padStart(5, '0')}.jpg`), type: 'jpeg', quality: 95 })
    if (i % 150 === 0) console.log(`  ${t.toFixed(1)} s sur ${DUREE.toFixed(1)}`)
  }
  await ctx.close()

  const film = path.join(sortie, 'l-arrivee-des-amnesiens.mp4')
  const montage = spawnSync(
    'ffmpeg',
    ['-y', '-loglevel', 'error', '-framerate', String(IMAGES_PAR_SECONDE), '-i', path.join(images, '%05d.jpg'),
      '-vf', `tpad=stop_mode=clone:stop_duration=${TENUE_DE_LA_FIN_S},format=yuv420p`,
      '-c:v', 'libx264', '-preset', 'slow', '-crf', '20', '-movflags', '+faststart', film],
    { encoding: 'utf8' },
  )
  if (montage.status !== 0) throw new Error(`ffmpeg : ${montage.stderr || montage.error?.message || 'introuvable'}`)
  rmSync(images, { recursive: true, force: true })
  console.log(`${combien + 1} images, ${(DUREE + TENUE_DE_LA_FIN_S).toFixed(1)} s → ${film}`)
} finally {
  await navigateur.close()
  await banc.close()
}
