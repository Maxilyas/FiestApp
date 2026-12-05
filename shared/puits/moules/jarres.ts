// Les jarres de sable : des jarres où des sables de couleur se sont mêlés par
// couches, et quelques jarres vides. On verse d'une jarre dans l'autre la couche
// du dessus — tout ce qui tient, d'un coup —, mais seulement dans une jarre vide
// ou sur un sable de la même couleur. Il faut que chaque jarre n'ait plus qu'une
// couleur. C'est le « tri des liquides » des téléphones, le sous-genre de jeu de
// réflexion qui a le plus grandi en 2025 ; ses niveaux sont à eux, les nôtres
// sont tirés.
//
// Une fiche donne `jarres` (chacune, du fond vers le haut, une lettre par
// couche) et `capacite`. Le plus court se cherche par un parcours à lui
// (`resoudreLesJarres`), qui tient pour un seul état deux états aux mêmes jarres
// dans un autre ordre : un téléphone le fait en ouvrant l'énigme.
import { alea, melanger, parmi, type Fiche, type Moule, type Niveau, type Verdict } from '../socle'

export interface FicheDeJarres extends Fiche {
  moule: 'jarres'
  /** Les jarres, chacune du fond vers le haut : une lettre par couche de sable (« a » l'ocre, « b » la turquoise…). */
  jarres: readonly string[]
  capacite: number
}
export interface EtatDeJarres { jarres: string[] }
export interface CoupDeJarres { de: number; vers: number }

/** La couche du dessus : sa couleur, et combien de couches d'affilée. */
function dessus(j: string): { c: string; n: number } | null {
  if (!j) return null
  const c = j[j.length - 1]!
  let n = 0
  while (n < j.length && j[j.length - 1 - n] === c) n++
  return { c, n }
}

const lireUnRang = (x: unknown, n: number): number => (typeof x === 'number' && Number.isInteger(x) && x >= 0 && x < n ? x : -1)

/** Verse sans rien vérifier : le coup vient du parcours, qui ne propose que des coups permis. */
function verser(capacite: number, js: readonly string[], c: CoupDeJarres): string[] {
  const d = dessus(js[c.de]!)!
  const n = Math.min(d.n, capacite - js[c.vers]!.length)
  const apres = [...js]
  apres[c.de] = js[c.de]!.slice(0, -n)
  apres[c.vers] = js[c.vers]! + d.c.repeat(n)
  return apres
}
const rangees = (js: readonly string[], capacite: number) => js.every(j => !j || (j.length === capacite && [...j].every(c => c === j[0])))

/**
 * Les coups qui comptent : jamais dans une jarre vide quand une autre vide la précède — elles se valent —, jamais une
 * jarre d'une seule couleur vidée dans une vide.
 */
function coupsUtiles(capacite: number, js: readonly string[]): CoupDeJarres[] {
  const premiereVide = js.indexOf('')
  const permis: CoupDeJarres[] = []
  js.forEach((j, de) => {
    const d = dessus(j)
    if (!d) return
    js.forEach((k, vers) => {
      if (vers === de || k.length >= capacite) return
      if (k ? k[k.length - 1] !== d.c : vers !== premiereVide || d.n === j.length) return
      permis.push({ de, vers })
    })
  })
  return permis
}

/**
 * Le plus court chemin d'un état jusqu'au but, en versements, ou null au-delà de `max` états. Deux états qui ne
 * diffèrent que par l'ordre des jarres se valent : le parcours les range sous la même clé (leurs jarres triées), mais
 * garde l'état qu'il a vraiment atteint, d'où son coup se rejoue — sans quoi le parcours du socle voyait, au niveau 5,
 * des centaines de milliers d'états pour une demi-seconde, deux secondes sur un téléphone.
 */
export function resoudreLesJarres(capacite: number, depart: readonly string[], max = 300_000): CoupDeJarres[] | null {
  interface Noeud { js: string[]; avant: Noeud | null; coup: CoupDeJarres | null }
  const cle = (js: readonly string[]) => [...js].sort().join(',')
  const vus = new Set([cle(depart)])
  let front: Noeud[] = [{ js: [...depart], avant: null, coup: null }]
  while (front.length && vus.size <= max) {
    const suivant: Noeud[] = []
    for (const n of front) {
      if (rangees(n.js, capacite)) {
        const chemin: CoupDeJarres[] = []
        for (let x: Noeud | null = n; x?.coup; x = x.avant) chemin.unshift(x.coup)
        return chemin
      }
      for (const c of coupsUtiles(capacite, n.js)) {
        const js = verser(capacite, n.js, c)
        const k = cle(js)
        if (vus.has(k)) continue
        vus.add(k)
        suivant.push({ js, avant: n, coup: c })
      }
    }
    front = suivant
  }
  return null
}

export const jarres: Moule<FicheDeJarres, EtatDeJarres, CoupDeJarres> = {
  cle: 'jarres',
  nom: 'Les jarres de sable',
  socle: 'chemin',
  unite: ['versement', 'versements'],
  depart: f => ({ jarres: [...f.jarres] }),
  signature: e => e.jarres.join(','),
  coups(f, e) {
    const permis: CoupDeJarres[] = []
    e.jarres.forEach((j, de) => {
      const d = dessus(j)
      if (!d) return
      e.jarres.forEach((k, vers) => {
        if (vers === de || k.length >= f.capacite) return
        if (k && k[k.length - 1] !== d.c) return
        // Vider une jarre d'une seule couleur dans une vide ne change rien qu'une étiquette : le parcours ne l'essaie pas.
        if (!k && d.n === j.length) return
        permis.push({ de, vers })
      })
    })
    return permis
  },
  jouer(f, e, coup) {
    // Le coup vient d'un téléphone : rien ne dit qu'il a la forme d'un coup.
    if (typeof coup !== 'object' || coup === null) return { refus: 'Touche une jarre, puis celle où verser.' }
    const c = coup as Partial<Record<keyof CoupDeJarres, unknown>>
    const de = lireUnRang(c.de, e.jarres.length)
    const vers = lireUnRang(c.vers, e.jarres.length)
    if (de < 0 || vers < 0) return { refus: 'Touche une jarre, puis celle où verser.' }
    if (de === vers) return { refus: 'Choisis une autre jarre où verser.' }
    const d = dessus(e.jarres[de]!)
    if (!d) return { refus: 'Cette jarre est vide.' }
    const cible = e.jarres[vers]!
    if (cible.length >= f.capacite) return { refus: 'Cette jarre est pleine.' }
    if (cible && cible[cible.length - 1] !== d.c) return { refus: 'Les sables ne se mêlent pas : verse sur la même couleur, ou dans une jarre vide.' }
    const n = Math.min(d.n, f.capacite - cible.length)
    const apres = [...e.jarres]
    apres[de] = e.jarres[de]!.slice(0, -n)
    apres[vers] = cible + d.c.repeat(n)
    return { etat: { jarres: apres } }
  },
  fini: (f, e) => (rangees(e.jarres, f.capacite) ? { gagne: true } : null),
  verifier(f): Verdict<CoupDeJarres> {
    const chemin = resoudreLesJarres(f.capacite, f.jarres)
    return chemin ? { ok: true, coups: chemin.length, solution: chemin } : { ok: false, note: 'aucune solution' }
  },
  // Le pas suivant du plus court chemin d'ici, par le même parcours.
  indice(f, e) {
    if (rangees(e.jarres, f.capacite)) return null
    return resoudreLesJarres(f.capacite, e.jarres)?.[0] ?? null
  },
  tirer: (graine, niveau) => tirerDesJarres(graine, niveau),
}

/* ------------------------------------------------------------------ */
/* Les jarres tirées                                                   */
/* ------------------------------------------------------------------ */

/**
 * Ce que demandent des jarres tirées, niveau par niveau — un choix de produit, mesuré par le tirage : les sables, leur
 * hauteur (la capacité), les jarres vides, et la fourchette du plus court chemin en versements. Deux jarres vides
 * partout : avec une seule, la plupart des mélanges ne se défont pas.
 */
export const JARRES_DU_NIVEAU: Readonly<Record<Niveau, { couleurs: number; capacite: number; vides: number; versements: readonly [number, number] }>> = {
  1: { couleurs: 3, capacite: 3, vides: 2, versements: [4, 8] },
  2: { couleurs: 3, capacite: 4, vides: 2, versements: [6, 11] },
  3: { couleurs: 4, capacite: 4, vides: 2, versements: [9, 14] },
  4: { couleurs: 5, capacite: 4, vides: 2, versements: [12, 18] },
  5: { couleurs: 6, capacite: 4, vides: 2, versements: [15, 24] },
}
/** Ce que le parcours visite au plus pour juger un tirage : au-delà, il en tire un autre. */
const ETATS_DU_JUGE = 60_000
const JARRES_ESSAYEES = 30

const TITRES = ['Les sables du désert', 'Les pigments du peintre', 'Les jarres du potier', 'Les sables de Nubie', 'Les couleurs du tombeau', 'Le marché aux pigments', 'Les jarres renversées', 'Les sables mêlés'] as const

function tirerDesJarres(graine: number, niveau: Niveau): FicheDeJarres {
  const hasard = alea(graine)
  const b = JARRES_DU_NIVEAU[niveau] ?? JARRES_DU_NIVEAU[3]
  const couleurs = 'abcdef'.slice(0, b.couleurs)
  let garde: string[] | null = null
  let repli: { jarres: string[]; ecart: number } | null = null
  for (let essai = 0; essai < JARRES_ESSAYEES && !garde; essai++) {
    const couches = melanger(hasard, [...couleurs].flatMap(c => Array.from({ length: b.capacite }, () => c)))
    const pleines = Array.from({ length: b.couleurs }, (_, i) => couches.slice(i * b.capacite, (i + 1) * b.capacite).join(''))
    // Une jarre déjà d'une seule couleur est un cadeau : on remêle.
    if (pleines.some(j => [...j].every(c => c === j[0]))) continue
    const ordre = melanger(hasard, [...pleines, ...Array.from({ length: b.vides }, () => '')])
    const chemin = resoudreLesJarres(b.capacite, ordre, ETATS_DU_JUGE)
    if (!chemin) continue
    const r = chemin.length
    const ecart = Math.max(0, b.versements[0] - r) + Math.max(0, r - b.versements[1])
    if (!ecart) garde = ordre
    else if (!repli || ecart < repli.ecart) repli = { jarres: ordre, ecart }
  }
  // Le tirage n'en est jamais là, mais une énigme doit toujours sortir : deux jarres mêlées et deux vides.
  const sures = garde ?? repli?.jarres
  return {
    id: `jarres-${graine}-${niveau}`, moule: 'jarres', niveau, tiree: true,
    titre: parmi(hasard, TITRES),
    source: 'Inventée par le programme, sur le modèle du « tri des liquides » des téléphones',
    recit: [
      'Des sables de couleur se sont mêlés dans mes jarres, couche sur couche.',
      'Verse d’une jarre dans l’autre la couche du dessus : tout ce qui tient d’un coup, et seulement dans une jarre vide ou sur la même couleur.',
      'Que chaque jarre n’ait plus qu’une couleur.',
    ],
    regle: 'Touche une jarre, puis celle où verser : sur la même couleur, ou dans une vide.',
    jarres: sures ?? ['aab', 'bba', '', ''],
    capacite: sures ? b.capacite : 3,
  }
}

/**
 * Les trois rangées de jarres du Livre (le 5 décembre 2026 — le propriétaire : « que d'abord les gens finissent toutes les énigmes
 * dans l'original avant de pouvoir inventer » ; chaque genre a donc ses énigmes écrites). Choisies parmi ce que le
 * tirage invente — de soixante, celle dont le plus court est la médiane, aux niveaux 1, 2 et 3 —, puis **écrites en
 * dur** : une énigme écrite ne se refait jamais de `tirer`, qui changerait sous elle. Le serveur ne tend jamais une
 * graine qui les referait (`graineHorsDuLivre`, `core/puits.ts`).
 */
export const JARRES: readonly FicheDeJarres[] = [
  {
    id: 'jarres-aube', moule: 'jarres', niveau: 1,
    titre: 'Les sables de l’aube',
    source: 'Gardée au Livre, sur le modèle du « tri des liquides » des téléphones',
    recit: [
      'Des sables de couleur se sont mêlés dans mes jarres, couche sur couche.',
      'Verse d’une jarre dans l’autre la couche du dessus : tout ce qui tient d’un coup, et seulement dans une jarre vide ou sur la même couleur.',
      'Que chaque jarre n’ait plus qu’une couleur.',
    ],
    regle: 'Touche une jarre, puis celle où verser : sur la même couleur, ou dans une vide.',
    jarres: ['', '', 'abc', 'bbc', 'aca'], capacite: 3,
  },
  {
    id: 'jarres-midi', moule: 'jarres', niveau: 2,
    titre: 'Les sables de midi',
    source: 'Gardée au Livre, sur le modèle du « tri des liquides » des téléphones',
    recit: [
      'Des sables de couleur se sont mêlés dans mes jarres, couche sur couche.',
      'Verse d’une jarre dans l’autre la couche du dessus : tout ce qui tient d’un coup, et seulement dans une jarre vide ou sur la même couleur.',
      'Que chaque jarre n’ait plus qu’une couleur.',
    ],
    regle: 'Touche une jarre, puis celle où verser : sur la même couleur, ou dans une vide.',
    jarres: ['', 'ccba', 'cbab', 'baac', ''], capacite: 4,
  },
  {
    id: 'jarres-soir', moule: 'jarres', niveau: 3,
    titre: 'Les sables du soir',
    source: 'Gardée au Livre, sur le modèle du « tri des liquides » des téléphones',
    recit: [
      'Des sables de couleur se sont mêlés dans mes jarres, couche sur couche.',
      'Verse d’une jarre dans l’autre la couche du dessus : tout ce qui tient d’un coup, et seulement dans une jarre vide ou sur la même couleur.',
      'Que chaque jarre n’ait plus qu’une couleur.',
    ],
    regle: 'Touche une jarre, puis celle où verser : sur la même couleur, ou dans une vide.',
    jarres: ['bcbb', 'adac', 'ddac', 'bcda', '', ''], capacite: 4,
  },
]
