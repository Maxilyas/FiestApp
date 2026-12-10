// La carte plein écran de l'Invasion (le 10 décembre 2026 ; le propriétaire : « lorsque l'on clique sur l'invasion on
// soit vraiment dans la carte, et que l'on bouge pour voir les pays ») : le monde aux vrais contours, que
// `scripts/anime/monde-de-l-invasion.ts` écrit, le regard qu'on y pose au doigt, et le brouillard. Tout ici est pur :
// le navigateur n'en applique que le résultat.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { ANCRES_DU_MONDE, FORMES_DU_MONDE, MONDE, TERRES_SANS_NOM } from '../../client/src/components/monde-de-l-invasion'
import { ECHELLE_MAX, borner, cadrer, echelleMin, elan, entre, glisser, versLEcran, versLeMonde, zoomerAutour, type Cadre } from '../../client/src/regardSurLeMonde'
import { avanceeDeLaLumiere, composerLeBrouillard, flouter, leveeDuBrouillard } from '../../client/src/brumeDuMonde'
import { BASE, TERRITOIRES, VAISSEAU } from '../../shared/invasion'

/** Les anneaux d'un chemin compact du monde : `M x y l dx dy … z`. */
function anneaux(d: string): [number, number][][] {
  return [...d.matchAll(/M(-?\d+) (-?\d+)l([^z]*)z/g)].map(m => {
    let x = Number(m[1])
    let y = Number(m[2])
    const pts: [number, number][] = [[x, y]]
    const pas = [...m[3].matchAll(/-?\d+/g)].map(n => Number(n[0]))
    for (let i = 0; i + 1 < pas.length; i += 2) {
      x += pas[i]
      y += pas[i + 1]
      pts.push([x, y])
    }
    return pts
  })
}
const dedans = ([x, y]: readonly [number, number], r: readonly [number, number][]) => {
  let oui = false
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [xi, yi] = r[i]
    const [xj, yj] = r[j]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) oui = !oui
  }
  return oui
}

test('le monde : chaque territoire a sa forme et son ancre, dans sa forme et dans le monde', () => {
  for (const cle of [BASE.cle, ...TERRITOIRES.map(t => t.cle)]) {
    const a = ANCRES_DU_MONDE[cle]
    assert.ok(a, `${cle} a son ancre`)
    assert.ok(a[0] > 0 && a[0] < MONDE.largeur && a[1] > 0 && a[1] < MONDE.hauteur, `${cle} est dans le monde`)
    // Le vaisseau-mère n'a pas de terre : il attend dans le ciel.
    if (cle === VAISSEAU) {
      assert.equal(FORMES_DU_MONDE[cle], undefined)
      continue
    }
    const formes = anneaux(FORMES_DU_MONDE[cle] ?? '')
    assert.ok(formes.length > 0, `${cle} a sa forme`)
    assert.ok(formes.some(r => dedans(a, r)), `l’ancre de ${cle} tombe sur sa terre`)
  }
  // La France au milieu de l'Europe, l'Amérique à sa gauche, l'Asie à sa droite : le nord en haut, l'est à droite.
  const [fx] = ANCRES_DU_MONDE[BASE.cle]
  assert.ok(ANCRES_DU_MONDE['etats-unis'][0] < fx && ANCRES_DU_MONDE.japon[0] > fx)
  assert.ok(ANCRES_DU_MONDE.chine[0] < ANCRES_DU_MONDE.japon[0], 'le Japon à droite de la Chine, pas au-dessus')
  assert.ok(ANCRES_DU_MONDE['pays-nordiques'][1] < ANCRES_DU_MONDE.afrique[1])
  assert.ok(anneaux(TERRES_SANS_NOM).length > 50, 'les terres sans nom — la Belgique, l’Ukraine… — se dessinent aussi')
})

test('le monde pèse ce qu’une page peut emporter, et ne se retouche qu’en relançant son script', () => {
  const texte = readFileSync(new URL('../../client/src/components/monde-de-l-invasion.ts', import.meta.url), 'utf8')
  assert.ok(texte.length < 110 * 1024, `${Math.round(texte.length / 1024)} Ko`)
  assert.match(texte, /Écrit par\n\/\/ `server\/scripts\/anime\/monde-de-l-invasion\.ts`/)
})

const cadre: Cadre = { largeur: 360, hauteur: 640, monde: MONDE }

test('le regard : borné au monde, le zoom garde le point sous les doigts, le cadrage montre ce qu’on lui donne', () => {
  // Au plus loin, le monde entier tient l'écran ; plus loin ne va pas.
  const loin = borner({ x: 0, y: 0, echelle: 0.0001 }, cadre)
  assert.equal(loin.echelle, echelleMin(cadre))
  assert.deepEqual([loin.x, loin.y], [MONDE.largeur / 2, MONDE.hauteur / 2], 'un monde plus étroit que l’écran se centre')
  // Au plus près, ECHELLE_MAX ; et le bord du monde ne passe jamais au-delà du bord de l'écran.
  const pres = borner({ x: -500, y: 99999, echelle: 9 }, cadre)
  assert.equal(pres.echelle, ECHELLE_MAX)
  const [gauche] = versLEcran(pres, cadre, 0, 0)
  const [, bas] = versLEcran(pres, cadre, 0, MONDE.hauteur)
  assert.ok(gauche <= 0.001 && bas >= cadre.hauteur - 0.001)
  // Le point du monde sous les doigts y reste quand on pince.
  const r = { x: 1600, y: 900, echelle: 0.6 }
  const sous = versLeMonde(r, cadre, 120, 300)
  const apres = zoomerAutour(r, cadre, 1.7, 120, 300)
  const toujours = versLeMonde(apres, cadre, 120, 300)
  assert.ok(Math.hypot(toujours[0] - sous[0], toujours[1] - sous[1]) < 1e-6)
  // Le monde suit le doigt : glisser de 50 pixels à droite déplace le regard de 50 pixels vers l'ouest.
  assert.ok(Math.abs(glisser(r, cadre, 50, 0).x - (r.x - 50 / r.echelle)) < 1e-9)
  // Cadrer deux ancres : toutes deux à l'écran, hors de ce que la tête et le bas couvrent.
  const ici = cadrer([ANCRES_DU_MONDE.irlande, ANCRES_DU_MONDE.italie], cadre, { marge: 40, haut: 80, bas: 200 })
  for (const cle of ['irlande', 'italie']) {
    const [px, py] = versLEcran(ici, cadre, ...ANCRES_DU_MONDE[cle])
    assert.ok(px >= 40 - 0.5 && px <= cadre.largeur - 40 + 0.5, `${cle} dans la largeur`)
    assert.ok(py >= 80 && py <= cadre.hauteur - 200, `${cle} entre la tête et le bas`)
  }
})

test('l’envol va de l’un à l’autre, et l’élan s’arrête', () => {
  const a = { x: 100, y: 100, echelle: 0.3 }
  const b = { x: 2000, y: 900, echelle: 1.2 }
  assert.deepEqual(entre(a, b, 0), a)
  const fin = entre(a, b, 1)
  assert.ok(Math.abs(fin.x - b.x) < 1e-9 && Math.abs(fin.echelle - b.echelle) < 1e-9)
  // À mi-chemin, l'échelle est la moyenne géométrique : un zoom qui quadruple paraît régulier.
  assert.ok(Math.abs(entre(a, b, 0.5).echelle - Math.sqrt(a.echelle * b.echelle)) < 1e-9)
  let v = { vx: 2, vy: -1, fini: false }
  let images = 0
  while (!v.fini && images < 1000) {
    v = elan(v.vx, v.vy, 16)
    images++
  }
  assert.ok(v.fini && images < 120, `${images} images`)
})

test('le brouillard : flouté sans rien perdre, épais où l’on ne voit rien, absent sur ce qui est libre', () => {
  const w = 40
  const h = 30
  const masque = new Float32Array(w * h)
  for (let y = 10; y < 20; y++) for (let x = 10; x < 20; x++) masque[y * w + x] = 1
  const flou = flouter(masque, w, h, 3)
  const somme = (a: Float32Array) => a.reduce((s, v) => s + v, 0)
  assert.ok(Math.abs(somme(flou) - somme(masque)) < 1, 'la boîte garde ce qu’elle étale')
  // Trois boîtes de sept pixels s'étalent sur neuf de chaque côté : le cœur d'un carré de dix reste le plus dense, le
  // bord passe à la moitié, deux pixels dehors en garde un peu, sept pixels dehors presque rien.
  assert.ok(flou[15 * w + 15] > 0.6, 'le cœur reste dense')
  assert.ok(flou[15 * w + 8] > 0.15 && flou[15 * w + 8] < flou[15 * w + 10], 'le bord s’adoucit')
  assert.ok(flou[15 * w + 3] < 0.05, 'loin, presque rien')
  const zero = new Float32Array(w * h)
  const sortie = new Uint8ClampedArray(w * h * 4)
  // Vu et libre au milieu, inconnu au coin.
  composerLeBrouillard({ largeur: w, hauteur: h, vu: masque, libre: masque, emprise: zero }, new Float32Array(w * h).fill(0.5), sortie)
  assert.equal(sortie[(15 * w + 15) * 4 + 3], 0, 'rien sur ce qui est libre')
  assert.ok(sortie[3] > 200, 'épais sur l’inconnu')
  // L'avancée : la lumière d'abord, puis le brouillard se lève.
  assert.deepEqual([avanceeDeLaLumiere(0), avanceeDeLaLumiere(1)], [0, 1])
  assert.equal(leveeDuBrouillard(0.3), 0)
  assert.ok(avanceeDeLaLumiere(0.5) > leveeDuBrouillard(0.5))
})
