// Les rayons : une sonde. Dans une chambre obscure dorment quelques joyaux ; par
// chaque ouverture du mur, on fait passer un rayon de soleil, et l'on regarde ce
// qu'il devient. Un joyau qu'il frappe de face le boit ; un joyau qu'il frôle en
// biais le détourne d'un quart de tour ; deux qui l'encadrent le renvoient d'où il
// vient — et un joyau tapi contre le mur, de biais, le renvoie avant même qu'il
// entre. C'est Black Box, le jeu de déduction qu'Eric Solomon publie en 1976,
// inspiré, dit-on, du scanner médical : on devine l'intérieur d'une boîte à ce
// qui en ressort.
//
// Les joyaux se tirent au départ d'une graine faite de la fiche et du tour, et ne
// vivent que dans l'état du serveur : le téléphone ne reçoit que les rayons lancés
// et ce qu'ils ont fait (`voir`). Une chambre où deux cachettes répondent pareil
// à tous les rayons ne se résoudrait qu'au hasard : le Sphinx ne tire que parmi
// celles qu'un jeu complet de rayons distingue de toutes les autres.
//
// Ce que vaut une partie : le Sphinx connaît une façon de lancer ses rayons — à
// chaque fois, celui qui laisse au pire le moins de cachettes possibles, comme
// Knuth au code — et compte en combien de rayons elle trouve à coup sûr. Trois
// étoiles en faisant aussi bien.
import { caseEnMots, entreesDe, type CoupDeRayons, type IssueDUnRayon, type RayonLance, type RayonsVu, type RayonsVue } from '../../../../shared/puits/secrets/rayons'
import { alea, graineDe, parmi, pluriel, type MouleASecret, type Niveau, type Verdict } from '../../../../shared/puits/socle'

export interface FicheDeRayons extends RayonsVue {}
export interface EtatDeRayons {
  /** Les cases des joyaux, en ordre croissant : elles ne quittent jamais le serveur. */
  cachette: number[]
  rayons: RayonLance[]
  tour: number
  /** La dernière conclusion, s'il y en a eu une. */
  conclu: 'juste' | 'faux' | null
}

/* ------------------------------------------------------------------ */
/* Le trajet d'un rayon                                                */
/* ------------------------------------------------------------------ */

/**
 * Ce que fait un rayon entré par `entree` dans une chambre de `n` cases de côté, où `joyaux` marque d'un 1 chaque case
 * qui en porte un. À chaque pas, ce qu'il a devant lui d'abord — un joyau de face le boit —, puis ce qu'il a en biais
 * devant lui : il se détourne, ou rebrousse chemin entre deux ; tant qu'il n'est pas entré, tout détour le renvoie.
 */
export function suivre(n: number, joyaux: Uint8Array, entree: number): IssueDUnRayon {
  const r = sortieDe(n, joyaux, entree)
  return r === ABSORBE ? 'absorbe' : r === REVENU ? 'revenu' : r
}
const ABSORBE = -1
const REVENU = -2
/**
 * Le trajet même, en nombres — la sortie, `ABSORBE` ou `REVENU` : la table d'une chambre le refait des centaines de
 * milliers de fois, sans une fonction de plus par pas.
 */
function sortieDe(n: number, joyaux: Uint8Array, entree: number): number {
  const rang = entree % n
  const bord = (entree - rang) / n
  let x = bord === 0 || bord === 2 ? rang : bord === 1 ? n : -1
  let y = bord === 1 || bord === 3 ? rang : bord === 0 ? -1 : n
  let dx = bord === 1 ? -1 : bord === 3 ? 1 : 0
  let dy = bord === 0 ? 1 : bord === 2 ? -1 : 0
  // Un rayon ne tourne jamais en rond (chaque détour le rapproche d'un bord) ; la borne n'est qu'un garde-fou.
  for (let k = 0; k < 8 * n * n; k++) {
    const ax = x + dx
    const ay = y + dy
    if (ax >= 0 && ax < n && ay >= 0 && ay < n && joyaux[ay * n + ax] === 1) return ABSORBE
    const px = -dy
    const py = dx
    const bx = ax + px
    const by = ay + py
    const cx = ax - px
    const cy = ay - py
    const a = bx >= 0 && bx < n && by >= 0 && by < n && joyaux[by * n + bx] === 1
    const b = cx >= 0 && cx < n && cy >= 0 && cy < n && joyaux[cy * n + cx] === 1
    const dedans = x >= 0 && x < n && y >= 0 && y < n
    if (a || b) {
      if (!dedans) return REVENU
      if (a && b) { dx = -dx; dy = -dy }
      else if (a) { dx = -px; dy = -py }
      else { dx = px; dy = py }
      continue
    }
    x = ax
    y = ay
    if (x < 0 || x >= n || y < 0 || y >= n) {
      const sortie = y < 0 ? x : x >= n ? n + y : y >= n ? 2 * n + x : 3 * n + y
      return sortie === entree ? REVENU : sortie
    }
  }
  return ABSORBE
}

/**
 * Les dalles qu'un rayon traverse, dans l'ordre — celle où il rebrousse chemin y revient une seconde fois. Le même
 * trajet que `sortieDe`, pas à pas, pour qui doit le **montrer** : l'exemple du téléphone (« Montre-moi »,
 * `client/src/views/puits/exemples/rayons.ts`) écrit les siens à la main, dans une chambre aux joyaux visibles qui n'est
 * celle d'aucune partie, et `puits-ecran.test.ts` les compare à ceux-ci — la règle ne quitte pas le serveur pour autant.
 * À part de `sortieDe`, que la table d'une chambre appelle des centaines de milliers de fois sans rien retenir.
 */
export function trajetDe(n: number, joyaux: Uint8Array, entree: number): number[] {
  const rang = entree % n
  const bord = (entree - rang) / n
  let x = bord === 0 || bord === 2 ? rang : bord === 1 ? n : -1
  let y = bord === 1 || bord === 3 ? rang : bord === 0 ? -1 : n
  let dx = bord === 1 ? -1 : bord === 3 ? 1 : 0
  let dy = bord === 0 ? 1 : bord === 2 ? -1 : 0
  const dedans = (cx: number, cy: number) => cx >= 0 && cx < n && cy >= 0 && cy < n
  const trajet: number[] = []
  for (let k = 0; k < 8 * n * n; k++) {
    const ax = x + dx
    const ay = y + dy
    if (dedans(ax, ay) && joyaux[ay * n + ax] === 1) return trajet
    const px = -dy
    const py = dx
    const a = dedans(ax + px, ay + py) && joyaux[(ay + py) * n + ax + px] === 1
    const b = dedans(ax - px, ay - py) && joyaux[(ay - py) * n + ax - px] === 1
    if (a || b) {
      if (!dedans(x, y)) return trajet
      if (a && b) { dx = -dx; dy = -dy }
      else if (a) { dx = -px; dy = -py }
      else { dx = px; dy = py }
      continue
    }
    x = ax
    y = ay
    if (!dedans(x, y)) return trajet
    trajet.push(y * n + x)
  }
  return trajet
}

/* ------------------------------------------------------------------ */
/* Toutes les cachettes d'une chambre                                  */
/* ------------------------------------------------------------------ */

/**
 * Toutes les cachettes de `k` joyaux dans une chambre de `n` de côté, et ce que chaque rayon y fait — une fois par
 * chambre et par processus. `codes[c * E + e]` : la sortie du rayon `e` dans la cachette `c` (de 0 à E - 1), E s'il est
 * absorbé, E + 1 s'il revient. `distinctes` : les cachettes que l'ensemble des rayons distingue de toutes les autres —
 * les seules où le Sphinx cache ses joyaux.
 */
interface Chambre {
  n: number
  k: number
  cachettes: Int8Array
  codes: Uint8Array
  distinctes: Int32Array
  /** En combien de rayons sa façon de faire trouve à coup sûr : calculé à la première demande. */
  garanti: number
}
const CHAMBRES = new Map<string, Chambre>()

function chambreDe(n: number, k: number): Chambre {
  const cle = `${n}x${k}`
  const deja = CHAMBRES.get(cle)
  if (deja) return deja
  const E = entreesDe(n)
  const cases = n * n
  let total = 1
  for (let i = 0; i < k; i++) total = (total * (cases - i)) / (i + 1)
  const cachettes = new Int8Array(total * k)
  const codes = new Uint8Array(total * E)
  const joyaux = new Uint8Array(cases)
  const choisies = new Int8Array(k)
  let rang = 0
  const poser = (depuis: number, j: number) => {
    if (j === k) {
      cachettes.set(choisies, rang * k)
      for (let e = 0; e < E; e++) {
        const r = sortieDe(n, joyaux, e)
        codes[rang * E + e] = r === ABSORBE ? E : r === REVENU ? E + 1 : r
      }
      rang++
      return
    }
    for (let c = depuis; c <= cases - (k - j); c++) {
      joyaux[c] = 1
      choisies[j] = c
      poser(c + 1, j + 1)
      joyaux[c] = 0
    }
  }
  poser(0, 0)
  // Les réponses de tous les rayons, en un texte : deux cachettes au même texte ne se distinguent pas.
  const vues = new Map<string, number>()
  const signature = (c: number) => String.fromCharCode(...codes.subarray(c * E, c * E + E))
  for (let c = 0; c < total; c++) { const s = signature(c); vues.set(s, (vues.get(s) ?? 0) + 1) }
  const distinctes: number[] = []
  for (let c = 0; c < total; c++) if (vues.get(signature(c)) === 1) distinctes.push(c)
  const chambre: Chambre = { n, k, cachettes, codes, distinctes: Int32Array.from(distinctes), garanti: 0 }
  CHAMBRES.set(cle, chambre)
  return chambre
}

/**
 * La façon de faire du Sphinx, déroulée contre toutes les cachettes à la fois : à chaque nœud, le rayon qui laisse au
 * pire le moins de cachettes (à égalité, celui qui en sépare le plus), puis de même dans chaque réponse. La profondeur
 * de l'arbre est le nombre de rayons qui suffit toujours — une borne qu'elle atteint, pas forcément la meilleure.
 */
function garanti(ch: Chambre): number {
  if (ch.garanti) return ch.garanti
  const E = entreesDe(ch.n)
  const compte = new Int32Array(E + 2)
  const lances = new Uint8Array(E)
  const profondeur = (ids: Int32Array): number => {
    if (ids.length <= 1) return 0
    let choisi = -1
    let pire = Infinity
    let parts = 0
    for (let e = 0; e < E; e++) {
      if (lances[e]) continue
      compte.fill(0)
      let grosse = 0
      let p = 0
      for (let i = 0; i < ids.length; i++) {
        const v = ++compte[ch.codes[ids[i]! * E + e]!]!
        if (v === 1) p++
        if (v > grosse) grosse = v
      }
      if (grosse < pire || (grosse === pire && p > parts)) { pire = grosse; choisi = e; parts = p }
    }
    // Des cachettes distinctes se séparent toujours par un rayon pas encore lancé : sans lui, elles en seraient restées au même texte.
    if (choisi < 0 || pire === ids.length) return Infinity
    const suites = new Map<number, number[]>()
    for (let i = 0; i < ids.length; i++) {
      const r = ch.codes[ids[i]! * E + choisi]!
      const s = suites.get(r)
      if (s) s.push(ids[i]!)
      else suites.set(r, [ids[i]!])
    }
    lances[choisi] = 1
    let p = 0
    for (const s of suites.values()) p = Math.max(p, profondeur(Int32Array.from(s)))
    lances[choisi] = 0
    return 1 + p
  }
  ch.garanti = profondeur(ch.distinctes)
  return ch.garanti
}

/* ------------------------------------------------------------------ */
/* Le moule                                                            */
/* ------------------------------------------------------------------ */

/**
 * Les chambres, niveau par niveau — un choix de produit : le côté, les joyaux, et les rayons permis au-delà de ce que
 * la façon de faire du Sphinx demande (sa garantie est calculée, `garanti` : 5, 5, 9, 8 et 12 rayons). Les deux
 * premiers niveaux en laissent trois de plus : on y apprend où vont les rayons avant d'y chercher la trouvaille. Le
 * dernier serre quatre joyaux dans vingt-cinq dalles plutôt que trente-six : à six de côté, la table de la chambre
 * coûtait au serveur une demi-seconde de calcul à sa première partie (le 30 novembre 2026), contre 70 ms ici, pour
 * douze rayons garantis dans les deux cas.
 */
export const CHAMBRES_DU_NIVEAU: Readonly<Record<Niveau, { cote: number; joyaux: number; marge: number }>> = {
  1: { cote: 4, joyaux: 2, marge: 3 },
  2: { cote: 5, joyaux: 2, marge: 3 },
  3: { cote: 5, joyaux: 3, marge: 2 },
  4: { cote: 6, joyaux: 3, marge: 2 },
  5: { cote: 5, joyaux: 4, marge: 2 },
}

const NOMBRES = ['', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six']
const TITRES = ['La chambre aux joyaux', 'Les rayons de Rê', 'La salle obscure', 'Le trésor dans le noir', 'Les gemmes cachées', 'La chambre du soleil', 'Le caveau des lueurs', 'Les joyaux de la reine'] as const

const liste = (cases: readonly number[], n: number): string => {
  const dits = cases.map(c => caseEnMots(n, c))
  return dits.length > 1 ? `${dits.slice(0, -1).join(', ')} et ${dits[dits.length - 1]}` : (dits[0] ?? '')
}

export const rayons: MouleASecret<FicheDeRayons, EtatDeRayons, CoupDeRayons, RayonsVue, RayonsVu> = {
  cle: 'rayons',
  nom: 'Les rayons',
  socle: 'sonde',
  unite: ['rayon', 'rayons'],
  secrets: ['cachette'],
  depart(f, tour) {
    const ch = chambreDe(f.cote, f.joyaux)
    const hasard = alea(graineDe(`${f.id}|${tour}`))
    const c = ch.distinctes[Math.floor(hasard() * ch.distinctes.length)]!
    return { cachette: Array.from(ch.cachettes.subarray(c * f.joyaux, c * f.joyaux + f.joyaux)), rayons: [], tour, conclu: null }
  },
  jauge: (f, e) => `${e.rayons.length} ${e.rayons.length > 1 ? 'rayons' : 'rayon'} sur ${f.coupsMax}`,
  // Les rayons qu'on peut encore lancer : ni déjà lancés, ni déjà sortis par là.
  coups(f, e) {
    const connues = new Set(e.rayons.flatMap(r => (typeof r.issue === 'number' ? [r.entree, r.issue] : [r.entree])))
    return Array.from({ length: entreesDe(f.cote) }, (_, i) => i).filter(i => !connues.has(i)).map(i => ({ rayon: i }))
  },
  jouer(f, e, coup) {
    // Le coup vient d'un téléphone : rien ne dit qu'il a la forme d'un coup.
    if (typeof coup !== 'object' || coup === null || Array.isArray(coup)) return { refus: 'Touche une ouverture du mur, ou conclus.' }
    const c = coup as Record<string, unknown>
    if (Object.hasOwn(c, 'rayon')) {
      const entree = c.rayon
      if (typeof entree !== 'number' || !Number.isInteger(entree) || entree < 0 || entree >= entreesDe(f.cote)) return { refus: 'Touche une ouverture du mur.' }
      if (e.rayons.some(r => r.entree === entree || r.issue === entree)) return { refus: 'Ce rayon-là, tu sais déjà ce qu’il fait.' }
      if (e.rayons.length >= f.coupsMax) return { refus: 'Plus de rayon : pose tes joyaux et conclus.' }
      const joyaux = new Uint8Array(f.cote * f.cote)
      for (const j of e.cachette) joyaux[j] = 1
      return { etat: { ...e, rayons: [...e.rayons, { entree, issue: suivre(f.cote, joyaux, entree) }], conclu: null } }
    }
    if (Object.hasOwn(c, 'conclut')) {
      const cases = c.conclut
      const pose = `Pose ${pluriel(f.joyaux, 'joyau', 'joyaux')} sur les dalles, puis conclus.`
      if (!Array.isArray(cases) || cases.length !== f.joyaux) return { refus: pose }
      if (!cases.every(x => typeof x === 'number' && Number.isInteger(x) && x >= 0 && x < f.cote * f.cote) || new Set(cases).size !== cases.length) return { refus: pose }
      const juste = cases.every(x => e.cachette.includes(x as number))
      return { etat: { ...e, conclu: juste ? 'juste' : 'faux' } }
    }
    return { refus: 'Touche une ouverture du mur, ou conclus.' }
  },
  fini(f, e) {
    if (e.conclu === 'juste') return { gagne: true }
    if (e.conclu === 'faux') return { perdu: `Non : ils dormaient en ${liste(e.cachette, f.cote)}. Je les cache ailleurs.` }
    return null
  },
  verifier(f): Verdict<CoupDeRayons> {
    const n = garanti(chambreDe(f.cote, f.joyaux))
    if (n > f.coupsMax) return { ok: false, note: `il faut ${n} rayons pour être sûr, la fiche n’en donne que ${f.coupsMax}` }
    // La conclusion est un coup aussi : trois étoiles en lançant autant de rayons que la façon de faire du Sphinx, puis en concluant juste.
    return { ok: true, coups: n + 1, note: `trouvés à coup sûr en ${n} rayons ; ${f.coupsMax} permis` }
  },
  vue(f) {
    return {
      id: f.id, moule: 'rayons', niveau: f.niveau, titre: f.titre, source: f.source, recit: f.recit, regle: f.regle,
      ...(f.tiree != null && { tiree: f.tiree }),
      cote: f.cote, joyaux: f.joyaux, coupsMax: f.coupsMax,
    }
  },
  voir(_f, e) {
    return { rayons: e.rayons.map(r => ({ entree: r.entree, issue: r.issue })), tour: e.tour }
  },
  reveler(f, e) {
    const n = garanti(chambreDe(f.cote, f.joyaux))
    return [
      `Les joyaux dormaient en ${liste(e.cachette, f.cote)}.`,
      `Lancé chaque fois là où il départage le plus, un rayon à la fois, ${pluriel(n, 'rayon')} suffisent toujours à les trouver dans cette chambre.`,
    ]
  },
  tirer(graine: number, niveau: Niveau): FicheDeRayons {
    const b = CHAMBRES_DU_NIVEAU[niveau] ?? CHAMBRES_DU_NIVEAU[3]
    const hasard = alea(graine)
    const coupsMax = garanti(chambreDe(b.cote, b.joyaux)) + b.marge
    return {
      id: `rayons-${b.cote}x${b.joyaux}-${coupsMax}-${graine}`, moule: 'rayons', niveau, tiree: true,
      titre: parmi(hasard, TITRES),
      source: 'Tirée par le programme, sur le modèle de Black Box, le jeu de déduction d’Eric Solomon (1976)',
      recit: [
        `Dans cette chambre obscure, ${b.cote} dalles sur ${b.cote}, dorment ${NOMBRES[b.joyaux]} joyaux.`,
        'Par chaque ouverture du mur, je fais passer un rayon de soleil. Un joyau qu’il frappe de face le boit ; un joyau qu’il frôle en biais le détourne d’un quart de tour ; deux qui l’encadrent le renvoient d’où il vient.',
        `Tu as ${coupsMax} rayons. Pose les joyaux là où ils dorment, et conclus.`,
      ],
      regle: 'Touche une ouverture : le rayon entre. Bu, détourné, renvoyé : déduis où dorment les joyaux.',
      cote: b.cote, joyaux: b.joyaux, coupsMax,
    }
  },
}

/**
 * Les trois chambres du Livre (le 5 décembre 2026 — le propriétaire : « que d'abord les gens finissent toutes les
 * énigmes dans l'original avant de pouvoir inventer » ; chaque genre a donc ses énigmes écrites). Une chambre écrite
 * est **son nom et ses mesures, écrits en dur** — celles des niveaux 1, 2 et 3 le jour où elles sont entrées, que le
 * barème du tirage ne déplace plus. Ses joyaux se cachent d'après son nom et le tour (`depart`) : les mêmes pour tous à
 * la première partie, ailleurs après une conclusion fausse. **Son nom ne change donc jamais** : il déplacerait ses
 * joyaux sous une partie en route.
 */
export const RAYONS: readonly FicheDeRayons[] = [
  chambre('rayons-rubis', 1, 'La chambre du rubis', 4, 2, 8),
  chambre('rayons-saphir', 2, 'La chambre du saphir', 5, 2, 8),
  chambre('rayons-emeraude', 3, 'La chambre de l’émeraude', 5, 3, 11),
]
function chambre(id: string, niveau: Niveau, titre: string, cote: number, joyaux: number, coupsMax: number): FicheDeRayons {
  return {
    id, moule: 'rayons', niveau, titre,
    source: 'Gardée au Livre, sur le modèle de Black Box, le jeu de déduction d’Eric Solomon (1976)',
    recit: [
      `Dans cette chambre obscure, ${cote} dalles sur ${cote}, dorment ${NOMBRES[joyaux]} joyaux.`,
      'Par chaque ouverture du mur, je fais passer un rayon de soleil. Un joyau qu’il frappe de face le boit ; un joyau qu’il frôle en biais le détourne d’un quart de tour ; deux qui l’encadrent le renvoient d’où il vient.',
      `Tu as ${coupsMax} rayons. Pose les joyaux là où ils dorment, et conclus.`,
    ],
    regle: 'Touche une ouverture : le rayon entre. Bu, détourné, renvoyé : déduis où dorment les joyaux.',
    cote, joyaux, coupsMax,
  }
}
