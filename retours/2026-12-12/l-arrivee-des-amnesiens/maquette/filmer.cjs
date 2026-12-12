// Filme la maquette : `node filmer.cjs images 3.5 6 9.5` (des images fixes) ou `node filmer.cjs video sortie.mp4`.
const { chromium } = require('playwright')
const { spawn } = require('node:child_process')
const path = require('node:path')

;(async () => {
  const [mode, ...reste] = process.argv.slice(2)
  const nav = await chromium.launch()
  const page = await nav.newPage({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 2 })
  page.on('pageerror', e => console.log('erreur de page :', e.message))
  await page.goto('file://' + path.join(__dirname, 'index.html'))
  await page.evaluate(() => document.fonts.ready)
  // Toutes les images décodées avant la première photo : une pose qui se décode en route laisserait un trou.
  await page.evaluate(() => Promise.all([...document.images].map(i => i.decode().catch(() => {}))))
  if (mode === 'images') {
    for (const t of reste.map(Number)) {
      await page.evaluate(x => window.poser(x), t)
      await page.screenshot({ path: path.join(__dirname, `image-${String(t).replace('.', '_')}.png`) })
    }
  } else {
    const sortie = reste[0] || path.join(__dirname, 'arrivee.mp4')
    const ips = 30
    const duree = await page.evaluate(() => window.DUREE)
    const ffmpeg = spawn('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(ips), '-i', '-', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', '-movflags', '+faststart', sortie], { stdio: ['pipe', 'inherit', 'inherit'] })
    const fini = new Promise(ok => ffmpeg.on('close', ok))
    const images = Math.round(duree * ips)
    for (let i = 0; i < images; i++) {
      await page.evaluate(x => window.poser(x), i / ips)
      const img = await page.screenshot({ type: 'jpeg', quality: 92 })
      if (!ffmpeg.stdin.write(img)) await new Promise(ok => ffmpeg.stdin.once('drain', ok))
    }
    ffmpeg.stdin.end()
    await fini
    console.log(`${images} images → ${sortie}`)
  }
  await nav.close()
})()
