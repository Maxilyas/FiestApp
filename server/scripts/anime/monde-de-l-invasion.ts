// Le monde de l'Invasion, aux vrais contours (le propriétaire, le 10 décembre
// 2026 : « lorsque l'on clique sur l'invasion on soit vraiment dans la carte,
// et que l'on bouge pour voir les pays », puis, parmi les propositions :
// « vrais contours, carte stylisée »). Natural Earth (domaine public, par le
// paquet `world-atlas`, ISC), projeté autour de la France : le nord en haut et
// l'est à droite, comme toute carte qu'on connaît — une projection azimutale
// centrée sur Paris aurait mis le Japon au-dessus de la Chine —, et le monde
// resserré en douceur à mesure qu'on s'éloigne (`resserrer`) : l'Europe garde
// ses formes et sa taille, les continents lointains rapetissent, on voyage
// peu. Écrit `client/src/components/monde-de-l-invasion.ts`, que la carte de
// la page dessine et que ce script seul réécrit.
//
//   npx tsx scripts/anime/monde-de-l-invasion.ts [--atlas=countries-50m.json]
//
// Sans `--atlas`, le paquet est téléchargé une fois (`npm pack`) dans un
// dossier temporaire : rien n'entre dans les dépendances.

import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { BASE, TERRITOIRES, VAISSEAU } from '../../../shared/invasion'
import { SERVEUR } from '../../src/racine'

type Point = [number, number]

interface Topologie {
  transform: { scale: [number, number]; translate: [number, number] }
  arcs: [number, number][][]
  objects: { countries: { geometries: { type: string; arcs: number[][] | number[][][]; properties: { name: string } }[] } }
}

/** La version du paquet, épinglée : une carte régénérée ne bouge que si on la change ici. */
const ATLAS = 'world-atlas@2.0.2'

/**
 * Les pays de chaque territoire, par leur nom dans Natural Earth. Un
 * territoire qui rassemble une région — les pays nordiques, l'Afrique sans
 * l'Égypte, l'Amérique du Sud, l'Asie du Sud-Est — en prend tous les pays ;
 * les autres terres (la Belgique, l'Ukraine, le Moyen-Orient…) restent sans
 * nom, sous le brouillard ou la lumière de leurs voisins. La Corée est la
 * péninsule.
 */
const PAYS: Readonly<Record<string, readonly string[]>> = {
  france: ['France'],
  irlande: ['Ireland'],
  'royaume-uni': ['United Kingdom', 'Isle of Man', 'Guernsey', 'Jersey'],
  'pays-nordiques': ['Norway', 'Sweden', 'Finland', 'Denmark', 'Iceland', 'Faeroe Is.', 'Åland'],
  'pays-bas': ['Netherlands'],
  allemagne: ['Germany'],
  pologne: ['Poland'],
  autriche: ['Austria'],
  espagne: ['Spain'],
  portugal: ['Portugal'],
  italie: ['Italy'],
  grece: ['Greece'],
  russie: ['Russia'],
  turquie: ['Turkey'],
  egypte: ['Egypt'],
  afrique: [
    'Algeria', 'Angola', 'Benin', 'Botswana', 'Burkina Faso', 'Burundi', 'Cameroon', 'Central African Rep.', 'Chad', 'Comoros', 'Congo',
    "Côte d'Ivoire", 'Dem. Rep. Congo', 'Djibouti', 'Eq. Guinea', 'Eritrea', 'Ethiopia', 'Gabon', 'Gambia', 'Ghana', 'Guinea', 'Guinea-Bissau',
    'Kenya', 'Lesotho', 'Liberia', 'Libya', 'Madagascar', 'Malawi', 'Mali', 'Mauritania', 'Morocco', 'Mozambique', 'Namibia', 'Niger',
    'Nigeria', 'Rwanda', 'S. Sudan', 'Senegal', 'Sierra Leone', 'Somalia', 'Somaliland', 'South Africa', 'Sudan', 'Tanzania', 'Togo',
    'Tunisia', 'Uganda', 'W. Sahara', 'Zambia', 'Zimbabwe', 'eSwatini',
  ],
  canada: ['Canada'],
  'etats-unis': ['United States of America'],
  mexique: ['Mexico'],
  'amerique-du-sud': ['Argentina', 'Bolivia', 'Brazil', 'Chile', 'Colombia', 'Ecuador', 'Guyana', 'Paraguay', 'Peru', 'Suriname', 'Uruguay', 'Venezuela'],
  chine: ['China'],
  coree: ['South Korea', 'North Korea'],
  japon: ['Japan'],
  inde: ['India'],
  'asie-du-sud-est': ['Myanmar', 'Thailand', 'Laos', 'Cambodia', 'Vietnam', 'Malaysia', 'Singapore', 'Indonesia', 'Philippines', 'Brunei', 'Timor-Leste'],
  australie: ['Australia'],
}

/**
 * Le pays où se pose le nom d'un territoire qui en rassemble plusieurs : le
 * plus grand de ses pays l'aurait mis au Sahara pour l'Afrique, et au bord de
 * la carte pour l'Asie du Sud-Est. Les autres le posent dans leur plus grande
 * terre.
 */
const PAYS_DE_L_ANCRE: Readonly<Record<string, string>> = {
  'pays-nordiques': 'Sweden',
  afrique: 'Central African Rep.',
  'amerique-du-sud': 'Brazil',
  'asie-du-sud-est': 'Thailand',
}

/**
 * Une ancre choisie en degrés, là où le point le plus loin des côtes trompe :
 * celui de la Russie tombait en Sibérie, et la carte d'ouverture, qui cadre
 * les fronts, ne tenait plus l'Europe et elle ensemble — son front est à
 * l'ouest, près de Moscou ; celui du Canada, sur les Rocheuses.
 */
const ANCRE_EN_DEGRES: Readonly<Record<string, Point>> = {
  russie: [44, 57],
  canada: [-100, 57],
}

/** Le centre du monde : Paris, et le parallèle du milieu de la France. */
const CENTRE = { lon: 2.35, lat: 46.6 }
/**
 * Le resserrement : jusqu'à `R0` degrés de la France, presque rien ; au-delà,
 * les distances suivent une puissance `P` (la moitié : à six fois plus loin,
 * deux fois et demie seulement). Essayé à 0,6 et à 0,7 : l'Europe y était
 * plus petite à côté de l'Afrique et des Amériques.
 */
const P = 0.5
const R0 = 14
/** La largeur du monde, sans ses marges, en unités : deux par pixel au zoom 1 de la page. */
const LARGEUR = 3200
const MARGE = 120
/**
 * Ce qu'un contour peut perdre en se simplifiant, en unités : un tiers de
 * pixel au zoom 1, un peu plus d'un pixel au plus près. Les terres sans nom,
 * sous le brouillard, deux fois plus.
 */
const TOLERANCE = 0.7
const TOLERANCE_SANS_NOM = 1.4
/** Une île plus petite que ça (en unités carrées, un carré de trois pixels de côté) ne se dessine pas. */
const AIRE_MIN = 36

const rad = Math.PI / 180
/** Miller : le nord en haut, l'est à droite, les formes à peu près gardées jusqu'aux hautes latitudes. */
const miller = (lat: number) => (1.25 * Math.log(Math.tan(Math.PI / 4 + 0.4 * lat * rad))) / rad
const Y0 = miller(CENTRE.lat)

/** La distance à la France, resserrée : douce près d'elle, puis en puissance. */
const resserrer = (r: number) => (R0 * ((1 + r / R0) ** P - 1)) / P

export function projeter([lon0, lat]: Point): Point {
  // L'Extrême-Orient russe passe le 180e méridien : il continue à droite, plutôt que de revenir à gauche des Amériques.
  const lon = lon0 < -150 ? lon0 + 360 : lon0
  const x = lon - CENTRE.lon
  const y = -(miller(Math.max(-60, Math.min(84, lat))) - Y0)
  const r = Math.hypot(x, y)
  if (r === 0) return [0, 0]
  const f = resserrer(r)
  return [(x / r) * f, (y / r) * f]
}

/** Ce qu'on ne montre pas d'un pays : ses outre-mer, l'Alaska et Hawaï, Svalbard, les Canaries, les Açores. */
function horsDuMonde(nom: string, anneau: readonly Point[]): boolean {
  // Seule la Russie continue au-delà du 180e : déroulé ailleurs, l'Alaska passait pour un pays du milieu du monde.
  const lons = anneau.map(p => (nom === 'Russia' && p[0] < -150 ? p[0] + 360 : p[0]))
  const lats = anneau.map(p => p[1])
  const lon = (Math.min(...lons) + Math.max(...lons)) / 2
  const lat = (Math.min(...lats) + Math.max(...lats)) / 2
  if (nom === 'France') return !(lat > 40 && lon > -6 && lon < 11)
  if (nom === 'Spain') return lat < 35
  if (nom === 'Portugal') return lon < -10
  if (nom === 'United States of America') return lon < -130
  if (nom === 'Norway') return lat > 72
  if (nom === 'Antarctica' || lat < -58) return true
  return lon < -135 || lon > 195
}

/** Douglas-Peucker ; un arc fermé (une île) se coupe d'abord à son point le plus loin du départ. */
function simplifier(pts: readonly Point[], tol: number): Point[] {
  if (pts.length < 3) return [...pts]
  const [x0, y0] = pts[0]
  const [xn, yn] = pts[pts.length - 1]
  if (x0 === xn && y0 === yn) {
    let loin = 0
    let ou = 1
    for (let i = 1; i < pts.length - 1; i++) {
      const d = Math.hypot(pts[i][0] - x0, pts[i][1] - y0)
      if (d > loin) {
        loin = d
        ou = i
      }
    }
    const a = simplifier(pts.slice(0, ou + 1), tol)
    const b = simplifier(pts.slice(ou), tol)
    return [...a, ...b.slice(1)]
  }
  const garde = new Uint8Array(pts.length)
  garde[0] = garde[pts.length - 1] = 1
  const pile: [number, number][] = [[0, pts.length - 1]]
  while (pile.length) {
    const [a, b] = pile.pop()!
    const [ax, ay] = pts[a]
    const [bx, by] = pts[b]
    const dx = bx - ax
    const dy = by - ay
    const l = Math.hypot(dx, dy) || 1
    let loin = -1
    let ou = -1
    for (let i = a + 1; i < b; i++) {
      const d = Math.abs(dy * pts[i][0] - dx * pts[i][1] + bx * ay - by * ax) / l
      if (d > loin) {
        loin = d
        ou = i
      }
    }
    if (loin > tol) {
      garde[ou] = 1
      pile.push([a, ou], [ou, b])
    }
  }
  return pts.filter((_, i) => garde[i])
}

const aire = (r: readonly Point[]) => Math.abs(r.reduce((s, [x, y], i) => s + x * r[(i + 1) % r.length][1] - r[(i + 1) % r.length][0] * y, 0)) / 2

/** Un anneau en chemin compact : des entiers, puis des pas relatifs (`l`), l'espace omise devant un signe moins. */
function enChemin(r: readonly Point[]): string {
  const ints = r.map(([x, y]) => [Math.round(x), Math.round(y)] as const)
  // Deux points qui tombent sur le même entier n'en font qu'un.
  const pts = ints.filter((p, i) => i === 0 || p[0] !== ints[i - 1][0] || p[1] !== ints[i - 1][1])
  if (pts.length > 1 && pts[0][0] === pts[pts.length - 1][0] && pts[0][1] === pts[pts.length - 1][1]) pts.pop()
  if (pts.length < 3) return ''
  let d = `M${pts[0][0]} ${pts[0][1]}l`
  let prec = pts[0]
  let premier = true
  for (const p of pts.slice(1)) {
    for (const v of [p[0] - prec[0], p[1] - prec[1]]) {
      d += (premier || v < 0 ? '' : ' ') + v
      premier = false
    }
    prec = p
  }
  return d + 'z'
}

/** Le point le plus loin des bords d'un polygone (par grilles de plus en plus fines) : là se posent son nom et sa figure. */
function ancreDe(anneau: readonly Point[]): Point {
  const dedans = ([x, y]: Point) => {
    let oui = false
    for (let i = 0, j = anneau.length - 1; i < anneau.length; j = i++) {
      const [xi, yi] = anneau[i]
      const [xj, yj] = anneau[j]
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) oui = !oui
    }
    return oui
  }
  const auBord = ([x, y]: Point) => {
    let d = Infinity
    for (let i = 0, j = anneau.length - 1; i < anneau.length; j = i++) {
      const [ax, ay] = anneau[j]
      const [bx, by] = anneau[i]
      const l2 = (bx - ax) ** 2 + (by - ay) ** 2 || 1
      const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / l2))
      d = Math.min(d, Math.hypot(x - (ax + t * (bx - ax)), y - (ay + t * (by - ay))))
    }
    return d
  }
  const xs = anneau.map(p => p[0])
  const ys = anneau.map(p => p[1])
  let [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  let meilleur: Point = [(x0 + x1) / 2, (y0 + y1) / 2]
  let loin = -1
  for (let tour = 0; tour < 5; tour++) {
    for (let i = 0; i <= 24; i++) {
      for (let j = 0; j <= 24; j++) {
        const p: Point = [x0 + ((x1 - x0) * i) / 24, y0 + ((y1 - y0) * j) / 24]
        if (!dedans(p)) continue
        const d = auBord(p)
        if (d > loin) {
          loin = d
          meilleur = p
        }
      }
    }
    const w = (x1 - x0) / 6
    const h = (y1 - y0) / 6
    ;[x0, x1, y0, y1] = [meilleur[0] - w, meilleur[0] + w, meilleur[1] - h, meilleur[1] + h]
  }
  return meilleur
}

function lireLAtlas(chemin?: string): Topologie {
  if (chemin) return JSON.parse(readFileSync(chemin, 'utf8')) as Topologie
  const dossier = mkdtempSync(path.join(tmpdir(), 'atlas-'))
  const archive = execFileSync('npm', ['pack', ATLAS, '--pack-destination', dossier], { encoding: 'utf8' }).trim().split('\n').pop()!
  execFileSync('tar', ['xzf', path.join(dossier, archive), '-C', dossier])
  return JSON.parse(readFileSync(path.join(dossier, 'package', 'countries-50m.json'), 'utf8')) as Topologie
}

export interface MondeConstruit {
  largeur: number
  hauteur: number
  formes: Record<string, string>
  sansNom: string
  ancres: Record<string, Point>
}

export function construireLeMonde(topo: Topologie): MondeConstruit {
  const { scale, translate } = topo.transform
  const arcs: Point[][] = topo.arcs.map(a => {
    let x = 0
    let y = 0
    return a.map(([dx, dy]) => {
      x += dx
      y += dy
      return [x * scale[0] + translate[0], y * scale[1] + translate[1]] as Point
    })
  })
  const territoireDe = new Map<string, string>()
  for (const [cle, noms] of Object.entries(PAYS)) for (const n of noms) territoireDe.set(n, cle)

  // Les polygones gardés, et les arcs qu'un territoire nommé partage : ceux-là se simplifient au plus fin.
  const gardes: { cle: string | null; nom: string; polys: number[][][] }[] = []
  const arcsNommes = new Set<number>()
  const brut = (indices: readonly number[]) => indices.flatMap(i => (i < 0 ? [...arcs[~i]].reverse() : arcs[i]))
  for (const g of topo.objects.countries.geometries) {
    const nom = g.properties.name
    const polys = (g.type === 'Polygon' ? [g.arcs] : g.type === 'MultiPolygon' ? g.arcs : []) as number[][][]
    // Les trous (un lac, l'enclave d'un voisin) ne se gardent pas : le voisin se dessine par-dessus.
    const exterieurs = polys.filter(p => !horsDuMonde(nom, brut(p[0]))).map(p => [p[0]])
    if (!exterieurs.length) continue
    const cle = territoireDe.get(nom) ?? null
    gardes.push({ cle, nom, polys: exterieurs })
    if (cle) for (const p of exterieurs) for (const i of p[0]) arcsNommes.add(i < 0 ? ~i : i)
  }

  // Projetés une fois, pour connaître le cadre, puis mis à l'échelle et simplifiés arc par arc : deux voisins
  // gardent la même frontière.
  const projetes = arcs.map(a => a.map(projeter))
  let [minX, minY, maxX, maxY] = [Infinity, Infinity, -Infinity, -Infinity]
  for (const g of gardes)
    for (const p of g.polys)
      for (const i of p[0])
        for (const [x, y] of projetes[i < 0 ? ~i : i]) {
          minX = Math.min(minX, x)
          minY = Math.min(minY, y)
          maxX = Math.max(maxX, x)
          maxY = Math.max(maxY, y)
        }
  const k = LARGEUR / (maxX - minX)
  const aLEchelle = ([x, y]: Point): Point => [(x - minX) * k + MARGE, (y - minY) * k + MARGE]
  const simplifies = new Map<number, Point[]>()
  const arcSimplifie = (i: number) => {
    const n = i < 0 ? ~i : i
    if (!simplifies.has(n)) simplifies.set(n, simplifier(projetes[n].map(aLEchelle), arcsNommes.has(n) ? TOLERANCE : TOLERANCE_SANS_NOM))
    const a = simplifies.get(n)!
    return i < 0 ? [...a].reverse() : a
  }
  const anneauDe = (indices: readonly number[]) => {
    const pts: Point[] = []
    for (const i of indices) {
      const a = arcSimplifie(i)
      pts.push(...(pts.length ? a.slice(1) : a))
    }
    return pts
  }

  const formes: Record<string, string> = {}
  const plusGrand = new Map<string, Point[]>()
  let sansNom = ''
  for (const g of gardes) {
    for (const p of g.polys) {
      const r = anneauDe(p[0])
      if (r.length < 3 || aire(r) < AIRE_MIN) continue
      const d = enChemin(r)
      if (!d) continue
      if (!g.cle) {
        sansNom += d
        continue
      }
      formes[g.cle] = (formes[g.cle] ?? '') + d
      const choisi = PAYS_DE_L_ANCRE[g.cle]
      if (choisi && choisi !== g.nom) continue
      const avant = plusGrand.get(g.cle)
      if (!avant || aire(r) > aire(avant)) plusGrand.set(g.cle, r)
    }
  }
  const largeur = Math.round(LARGEUR + 2 * MARGE)
  const hauteur = Math.round((maxY - minY) * k + 2 * MARGE)
  const ancres: Record<string, Point> = {}
  for (const [cle, r] of plusGrand) {
    const [x, y] = ANCRE_EN_DEGRES[cle] ? aLEchelle(projeter(ANCRE_EN_DEGRES[cle])) : ancreDe(r)
    ancres[cle] = [Math.round(x), Math.round(y)]
  }
  // Le vaisseau-mère n'a pas de terre : il attend dans le ciel, au-dessus de l'Extrême-Orient.
  ancres[VAISSEAU] = [Math.round(largeur - MARGE * 2.2), Math.round(MARGE * 1.4)]
  return { largeur, hauteur, formes, sansNom, ancres }
}

/**
 * Le cadre du croquis que la chaîne des décors peint (`decors.ts`, l'image `invasion-monde`) : le monde au milieu d'un
 * 3:2, le format du modèle le plus proche du sien — l'assemblage en redécoupe le monde (`MONDE_DANS_LE_CROQUIS`).
 */
export const CADRE_DU_CROQUIS = { largeur: 1536, hauteur: 1024 }
export function mondeDansLeCroquis(monde: { largeur: number; hauteur: number }): { gauche: number; haut: number; largeur: number; hauteur: number } {
  const k = Math.min(CADRE_DU_CROQUIS.largeur / monde.largeur, CADRE_DU_CROQUIS.hauteur / monde.hauteur)
  const largeur = monde.largeur * k
  const hauteur = monde.hauteur * k
  return { gauche: (CADRE_DU_CROQUIS.largeur - largeur) / 2, haut: (CADRE_DU_CROQUIS.hauteur - hauteur) / 2, largeur, hauteur }
}

/**
 * Le croquis du monde : la mer bleu nuit, toutes ses terres d'un gris pâle — celles des territoires et les autres —,
 * rien d'autre : ni frontière, ni point, ni nom, que le modèle peindrait. La carte de la page en redessine les
 * contours par-dessus la peinture : ses côtes doivent tomber où le croquis les met.
 */
export function croquisDuMonde(monde: { largeur: number; hauteur: number }, chemins: readonly string[]): string {
  const { largeur, hauteur } = CADRE_DU_CROQUIS
  const m = mondeDansLeCroquis(monde)
  const k = m.largeur / monde.largeur
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${largeur}" height="${hauteur}" viewBox="0 0 ${largeur} ${hauteur}">` +
    `<rect width="${largeur}" height="${hauteur}" fill="#0b1630"/>` +
    `<g transform="translate(${m.gauche.toFixed(2)} ${m.haut.toFixed(2)}) scale(${k.toFixed(6)})">` +
    chemins.map(d => `<path d="${d}" fill="#8b98a8" stroke="#8b98a8" stroke-width="2" stroke-linejoin="round"/>`).join('') +
    '</g></svg>'
  )
}

/** Le module que la page lit : écrit tel quel, jamais retouché à la main. */
export function moduleDuMonde(m: MondeConstruit): string {
  const cles = [BASE.cle, ...TERRITOIRES.map(t => t.cle)]
  const manque = cles.filter(c => c !== VAISSEAU && !m.formes[c])
  if (manque.length) throw new Error(`Le monde n'a pas de forme pour : ${manque.join(', ')}`)
  return [
    '// Le monde de l’Invasion, aux vrais contours : Natural Earth (domaine public, le paquet',
    `// \`${ATLAS}\`), projeté autour de la France. Écrit par`,
    '// `server/scripts/anime/monde-de-l-invasion.ts` : on ne le retouche pas à la main, on relance le script.',
    '',
    '/** Le cadre du monde, en unités : deux par pixel au zoom 1 de la carte. */',
    `export const MONDE = { largeur: ${m.largeur}, hauteur: ${m.hauteur} } as const`,
    '',
    '/** Chaque territoire, la France comprise, en chemin SVG. */',
    'export const FORMES_DU_MONDE: Readonly<Record<string, string>> = {',
    ...cles.filter(c => m.formes[c]).map(c => `  '${c}': '${m.formes[c]}',`),
    '}',
    '',
    '/** Les terres sans nom — la Belgique, l’Ukraine, le Moyen-Orient… —, qu’aucun territoire ne prend. */',
    `export const TERRES_SANS_NOM = '${m.sansNom}'`,
    '',
    '/** Où se posent le nom et la figure de chaque territoire : le point le plus loin de ses côtes. */',
    'export const ANCRES_DU_MONDE: Readonly<Record<string, readonly [number, number]>> = {',
    ...cles.filter(c => m.ancres[c]).map(c => `  '${c}': [${m.ancres[c][0]}, ${m.ancres[c][1]}],`),
    '}',
    '',
  ].join('\n')
}

if (process.argv[1] && import.meta.url.endsWith(path.basename(process.argv[1]))) {
  const atlas = process.argv.find(a => a.startsWith('--atlas='))?.slice('--atlas='.length)
  const monde = construireLeMonde(lireLAtlas(atlas))
  const sortie = path.join(SERVEUR, '..', 'client', 'src', 'components', 'monde-de-l-invasion.ts')
  const texte = moduleDuMonde(monde)
  writeFileSync(sortie, texte)
  console.log(`${path.relative(process.cwd(), sortie)} : ${monde.largeur} × ${monde.hauteur}, ${Math.round(texte.length / 1024)} Ko`)
}
