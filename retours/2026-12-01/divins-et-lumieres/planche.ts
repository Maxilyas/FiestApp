// Maquette : un Divin sous la lumière d'une finition, le 1er décembre 2026
// (`README.md`). Le cas de Ben — l'Arbre-Monde, Orage épinglé, la bordure
// des maîtres sertie de ses douze crans, motif des feuilles de la Platine,
// sur le fond du dragon —, puis l'Arbre-Monde sous les huit lumières.
//
// « Aujourd'hui » et « Auto » sont rendus par le vrai `Avatar`. Les trois
// autres pistes recomposent son JSX à la main, avec les vrais composants
// (`Divin`, `Gloire`, `Lumiere`, `Bordure`) et la vraie feuille de style,
// plus quelques règles à elles (préfixe `mq-`) : ce que la mise en œuvre
// aurait à écrire.
//
//   cd server && npx tsx ../retours/2026-12-01/divins-et-lumieres/planche.ts <dossier de sortie>
//   (`DENSITE=1` pour une photo plus légère ; `ANIME=1` pour photographier en mouvement)
import { createRequire } from 'node:module'
import { spawnSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const DEPOT = fileURLToPath(new URL('../../../', import.meta.url))
const duDepot = createRequire(DEPOT + 'client/src/components/maquette.js')
const React = duDepot('react')
Object.assign(globalThis, { React })
const { renderToStaticMarkup } = duDepot('react-dom/server')

const { NOM_FINITION, FINITIONS, NIVEAU_FINITION } = await import(DEPOT + 'shared/profil.ts')
const duClient = (fichier: string) => import(DEPOT + 'client/src/' + fichier)
await duClient('components/Legendaire.tsx')
const { Divin, Gloire } = await duClient('components/Divin.tsx')
const { Lumiere } = await duClient('components/Lumiere.tsx')
const { Bordure } = await duClient('components/Bordure.tsx')
const { Avatar } = await duClient('components/Avatar.tsx')

const sortie = path.resolve(process.argv[2] ?? 'maquette')
mkdirSync(sortie, { recursive: true })
const { chromium } = createRequire(path.join(spawnSync('npm', ['root', '-g'], { encoding: 'utf8' }).stdout.trim(), 'x.js'))('playwright')

const PUBLIC = 'file://' + DEPOT + 'client/public/'
const localiser = (html: string) =>
  html
    .replaceAll('/medaillons/', `${PUBLIC}medaillons/`)
    .replaceAll('/portraits/', `${PUBLIC}portraits/`)
    .replaceAll('url(/decors/', `url(${PUBLIC}decors/`)
    .replaceAll("url('/fonts/", `url('${PUBLIC}fonts/`)
const FEUILLE = localiser(readFileSync(DEPOT + 'client/src/styles.css', 'utf8'))

const h = React.createElement
const CLE = 'dv:arbre'
/** La bordure de Ben, relue de son journal des duels en production : les maîtres, sertie, son motif choisi. */
const BORDURE_DE_BEN = { ligue: 'maitre', crans: 12, motif: 'feuilles-platine' }
const LUMIERES: string[] = FINITIONS.filter((f: string) => NIVEAU_FINITION[f] >= 15)

type Piste = 'auto' | 'aujourdhui' | 'ensemble' | 'a-sa-taille' | 'teinte'

/**
 * La lumière de chaque finition, en couleur de rayons (`--dv-rvb`) pour la
 * piste « teintée » ; les arcs-en-ciel prennent le Holo (`holo`), l'aurore le
 * sien (`mq-teinte-aurore`, dans la feuille de la maquette).
 */
const TEINTE: Record<string, { rvb?: string; holo?: true }> = {
  prisme: { holo: true },
  aurore: { holo: true },
  constellation: { rvb: '255, 226, 160' },
  abysses: { rvb: '79, 227, 224' },
  orage: { rvb: '138, 184, 255' },
  envol: { rvb: '255, 243, 207' },
  disco: { holo: true },
  singularite: { rvb: '255, 154, 61' },
}

/** L'Arbre-Monde habillé selon une piste — `Avatar` lui-même pour « Auto » et « Aujourd'hui ». */
function arbre(piste: Piste, lumiere: string | null, bordure: typeof BORDURE_DE_BEN | null, classe: string): string {
  if (piste === 'auto' || piste === 'aujourdhui') {
    const finition = piste === 'auto' ? 'mat' : lumiere
    return renderToStaticMarkup(h(Avatar, { avatar: '🐳', legendaire: CLE, finition, bordure, className: `${classe} av-sujet` }))
  }
  const teinte = piste === 'teinte' && lumiere ? TEINTE[lumiere] : undefined
  // Ce que reçoivent le bijou et sa gloire : la lumière elle-même (sans effet sur leurs rayons), ou le Holo qui les irise.
  const finition = teinte?.holo ? 'holo' : lumiere
  const classes = ['av', 'av-divin', classe, 'av-sujet', `mq-${piste}`]
  if (lumiere && piste !== 'teinte') classes.push('av-lumiere')
  if (bordure) classes.push('av-bordure')
  if (piste === 'teinte' && lumiere) classes.push(`mq-teinte-${lumiere}`)
  const gloire = bordure ? h(Gloire, { key: 'gloire', cle: CLE, finition }) : null
  const coeur = [
    gloire,
    bordure ? h(Bordure, { key: 'bordure', ...bordure }) : null,
    h('span', { key: 'emoji', className: 'av-emoji' }, h(Divin, { cle: CLE, finition })),
  ]
  const dedans = lumiere ? h(Lumiere, { finition: lumiere, medaillon: true, bordure: !!bordure }, coeur) : coeur
  return renderToStaticMarkup(h('span', { className: classes.join(' ') }, dedans))
}

const STYLE = `
  body { margin: 0; padding: 28px 32px 36px; background: #15110f; color: #f3ead8; font: 14px system-ui, sans-serif; min-height: 0; }
  h1 { font-family: var(--serif); font-weight: 500; font-size: 30px; margin: 0 0 4px; }
  h2 { font-size: 17px; margin: 34px 0 2px; }
  p.sous { margin: 0 0 6px; color: #b9ad97; max-width: 1180px; line-height: 1.45; }
  .rangee { display: flex; gap: 16px; align-items: flex-start; padding: 16px 0 8px; border-top: 1px solid rgba(255, 220, 160, 0.14); }
  .nom { width: 170px; flex: none; font-weight: 600; padding-top: 10px; }
  .nom small { display: block; margin-top: 3px; font-weight: 400; color: #b9ad97; line-height: 1.35; }
  figure { margin: 0; display: flex; flex-direction: column; align-items: center; gap: 8px; }
  figcaption { font-size: 12px; color: #cfc3ad; text-align: center; line-height: 1.3; max-width: 210px; }
  figcaption b { display: block; color: #f3ead8; font-size: 13px; }

  /* L'illustration de la carte de Ben : son fond, le cadre de sa ligue, à la taille d'un téléphone. */
  .mq-carte { width: 286px; padding: 12px; border-radius: 16px; box-sizing: border-box; --lueur: #e8c98a; }
  .mq-carte .carte-illustration-cadre { height: 158px; }
  /* Une case de la grille : l'illustration sans fond, à la même taille. */
  .mq-case { width: 182px; height: 140px; border-radius: 10px; --lueur: #e8c98a; background: radial-gradient(52% 70% at 50% 56%, rgba(232, 201, 138, 0.14), transparent 72%), radial-gradient(130% 100% at 50% 0%, #241c18, #120e0c); }

  /* Les pistes. « Ensemble » et « à sa taille » : ses rayons et ses étincelles reviennent sous la lumière. */
  :is(.mq-ensemble, .mq-a-sa-taille).av-divin.av-lumiere:not(.av-bordure) .dv-peint > .dv-rayons { display: block; }
  :is(.mq-ensemble, .mq-a-sa-taille).av-divin.av-lumiere .dv-etincelles { display: block; }
  /* « À sa taille » : sur la carte, la lumière ne le fait plus rapetisser (.carte-avatar.av-lumiere, 27 cqh) — il garde ses 40 cqh, et ce qui déborde se perd au bord de l'illustration. */
  .carte-illustration .carte-avatar.av-lumiere.mq-a-sa-taille { font-size: clamp(58px, 40cqh, 86px); }
  /* « Teintée » : rien de la lumière derrière lui — sa gloire en prend la couleur, ses petites figures volent devant. */
  .mq-teinte .lu-arriere { display: none; }
  ${Object.entries(TEINTE)
    .filter(([, t]) => t.rvb)
    .map(([l, t]) => `.mq-teinte-${l} :is(.dv-peint, .dv-gloire) { --dv-rvb: ${t.rvb} !important; }`)
    .join('\n  ')}
  .mq-teinte-aurore .dv-holo > .dv-rayons:not(.dv-rayons-2) { background: conic-gradient(from 0deg, #5dffb0, #4fd6ff, #9a7bff, #ff7ad9, #7dffc8, #5dffb0); }
  .mq-teinte-aurore .dv-holo > .dv-lueur { background: radial-gradient(circle, rgba(93, 255, 176, 0.5), rgba(154, 123, 255, 0.2) 45%, transparent 70%); }
`

const PISTES: { piste: Piste; nom: string; dit: string }[] = [
  { piste: 'aujourdhui', nom: 'A · Aujourd’hui', dit: 'la lumière prend la place de ses rayons et de sa gloire' },
  { piste: 'ensemble', nom: 'B · Les deux', dit: 'sa gloire, puis la lumière entière par-dessus' },
  { piste: 'a-sa-taille', nom: 'C · Les deux, à sa taille', dit: 'comme B, sans que la lumière le fasse rapetisser sur la carte' },
  { piste: 'teinte', nom: 'D · La gloire teintée', dit: 'pas de lumière derrière lui : sa gloire en prend la couleur, ses petites figures volent devant' },
]

/** Une carte de Ben : son fond, son cadre, l'Arbre-Monde selon la piste. */
const carteDeBen = (piste: Piste, legende: string, dit: string) =>
  `<figure><div class="mq-carte carte-dedans carte-fond fond-dragon cadre-maitre"><div class="carte-illustration-cadre"><div class="carte-illustration">${arbre(
    piste,
    piste === 'auto' ? null : 'orage',
    BORDURE_DE_BEN,
    'carte-avatar',
  )}</div></div></div><figcaption><b>${legende}</b>${dit}</figcaption></figure>`

const caseDeLaGrille = (piste: Piste, lumiere: string | null, bordure: typeof BORDURE_DE_BEN | null, legende: string) =>
  `<figure><div class="carte-illustration mq-case">${arbre(piste, lumiere, bordure, 'carte-avatar')}</div><figcaption>${legende}</figcaption></figure>`

const ben = `<h2>Le cas de Ben</h2>
  <p class="sous">L’Arbre-Monde, descendu ce matin ; Orage épinglé (niveau 38) ; la bordure des maîtres sertie de ses douze crans, motif des feuilles de la Platine ; le fond du dragon. À la taille de sa carte au téléphone.</p>
  <div class="rangee" style="flex-wrap:wrap;gap:22px">
    ${carteDeBen('auto', 'En « Auto »', 'sa propre lumière, en gloire derrière sa bordure — ce qu’il aurait sans Orage')}
    ${PISTES.map(p => carteDeBen(p.piste, p.nom, p.dit)).join('')}
  </div>`

const grille = `<h2>L’Arbre-Monde sous les huit lumières</h2>
  <p class="sous">La même bordure que Ben. Une rangée par piste ; la photo fige chaque lumière dans sa pose de repos (« réduire les animations »).</p>
  ${PISTES.map(
    p => `<div class="rangee"><div class="nom">${p.nom}<small>${p.dit}</small></div>
      ${LUMIERES.map(l => caseDeLaGrille(p.piste, l, BORDURE_DE_BEN, NOM_FINITION[l])).join('')}</div>`,
  ).join('')}`

const sansBordure = `<h2>Sans bordure</h2>
  <p class="sous">Ses rayons sont ceux du bijou, plus courts que sa gloire.</p>
  <div class="rangee"><div class="nom">Orage<small>pas de duel classé</small></div>
    ${caseDeLaGrille('auto', null, null, 'En « Auto »')}
    ${PISTES.map(p => caseDeLaGrille(p.piste, 'orage', null, p.nom)).join('')}
  </div>
  <div class="rangee"><div class="nom">Singularité<small>la plus grande</small></div>
    ${caseDeLaGrille('auto', null, null, 'En « Auto »')}
    ${PISTES.map(p => caseDeLaGrille(p.piste, 'singularite', null, p.nom)).join('')}
  </div>`

const html = `<!doctype html><html><meta charset="utf-8"><style>${FEUILLE}${STYLE}</style>
  <body><h1>Un Divin sous la lumière d’une finition</h1>
  <p class="sous">Maquette du 1er décembre 2026, rendue avec les vrais composants et la vraie feuille de style. Depuis le 22 novembre, une lumière épinglée (du niveau 15 au 50) remplace les rayons d’un Divin et sa gloire.</p>
  ${localiser(ben + grille + sansBordure)}</body></html>`

const densite = Number(process.env.DENSITE ?? 2)
const fichier = path.join(sortie, 'planche.html')
writeFileSync(fichier, html)
const navigateur = await chromium.launch({ headless: true, args: ['--allow-file-access-from-files'] })
try {
  const contexte = await navigateur.newContext({
    viewport: { width: 1780, height: 900 },
    deviceScaleFactor: densite,
    reducedMotion: process.env.ANIME ? 'no-preference' : 'reduce',
  })
  const onglet = await contexte.newPage()
  const erreurs: string[] = []
  onglet.on('pageerror', (e: Error) => erreurs.push(e.message))
  onglet.on('requestfailed', (r: any) => erreurs.push(`${r.url()} : ${r.failure()?.errorText}`))
  await onglet.goto('file://' + fichier)
  await onglet.waitForLoadState('networkidle')
  await onglet.evaluate('Promise.all([...document.images].map(i => i.decode().catch(() => {})))')
  await onglet.setViewportSize({ width: 1780, height: await onglet.evaluate('document.body.scrollHeight') })
  await onglet.waitForTimeout(process.env.ANIME ? 1800 : 500)
  await onglet.screenshot({ path: path.join(sortie, 'planche.png'), fullPage: true })
  // Le cas de Ben seul, plus près : ce qu'on regarde d'abord.
  const rangee = onglet.locator('.rangee').first()
  await rangee.screenshot({ path: path.join(sortie, 'planche-ben.png') })
  if (erreurs.length) console.error(erreurs)
  console.log(path.join(sortie, 'planche.png'))
} finally {
  await navigateur.close()
}
