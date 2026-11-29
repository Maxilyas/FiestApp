// Qui fait quoi : trois ou quatre personnages, deux séries d'attributs (un métier
// et un instrument, une bête et une couleur…), quelques indices, et une seule
// répartition possible. C'est la forme des problèmes à grille — Lewis Carroll en
// posait déjà dans ses jeux de logique, et la devinette dite d'Einstein en a fait
// la réputation. Pas de grille de croix ici : elle ne tient pas dans 328 pixels.
// Chacun reçoit une puce par série, et chaque valeur n'est qu'à un seul.
//
// La répartition est le secret : elle vit ici. Le téléphone reçoit les
// personnages, les puces et les indices (`vue`), et la répartition qu'il a
// proposée (`voir`). On la rend d'un coup, entière : `essais` vaut 3, et un indice
// trahi est nommé.
import { alea, entier, melanger, parmi, type MouleASecret, type Niveau, type Verdict } from '../../../../shared/puits/socle'
import {
  phraseDePuce, texteDIndice, type CoupDeGrille, type GrilleVu, type GrilleVue, type IndiceDeGrille, type SerieDeGrille, type ValeurDeGrille,
} from '../../../../shared/puits/secrets/grille'

export interface FicheDeGrille extends GrilleVue {
  /** Le secret : `repartition[s][p]` est la valeur de la série s qu'a le personnage p. */
  repartition: number[][]
  explication: readonly string[]
}
export interface EtatDeGrille { propose: number[][] | null }

type Donnee = Pick<FicheDeGrille, 'gens' | 'indices'>

const liste = (noms: (string | number)[]) => (noms.length > 1 ? `${noms.slice(0, -1).join(', ')} et ${noms[noms.length - 1]}` : String(noms[0] ?? ''))

// Un indice est-il vrai de cette répartition ?
function tient(i: IndiceDeGrille, rep: number[][]): boolean {
  if (i.t === 'non') return rep[i.s]![i.p] !== i.v
  if (i.t === 'ou') return i.v.includes(rep[i.s]![i.p]!)
  return rep[i.a[0]]!.indexOf(i.a[1]) === rep[i.b[0]]!.indexOf(i.b[1])
}
const permutations = (n: number): number[][] => (n <= 1 ? [[0]] : permutations(n - 1).flatMap(q => Array.from({ length: n }, (_, k) => [...q.slice(0, k), n - 1, ...q.slice(k)])))
const solutions = (f: Donnee): number[][][] => {
  const ps = permutations(f.gens.length)
  return ps.flatMap(a => ps.map(b => [a, b])).filter(rep => f.indices.every(i => tient(i, rep)))
}

/* Ce qu'un joueur fait avec un crayon : écarter, relier, et se dire « il ne reste que celui-là ».
   On range pour chaque personnage les valeurs encore permises, et on note, à chaque case qu'une
   déduction ferme, quels indices l'ont fermée. Quand tout est déterminé, la grille se lit sans
   jamais supposer : c'est la condition pour qu'une énigme tirée soit juste, et c'est de là que
   vient l'explication. */
type Raison = number | 'pris'
interface Etape { s: number; p: number; v: number; r: Raison[] }
function deduire(f: Donnee): { fait: boolean; etapes: Etape[] } {
  const n = f.gens.length
  const cand = Array.from({ length: 2 }, () => Array.from({ length: n }, () => new Set(Array.from({ length: n }, (_, v) => v))))
  const raisons = new Map<string, Set<Raison>>()
  const annonce = new Set<string>()
  const etapes: Etape[] = []
  const retire = (s: number, p: number, v: number, r: Raison) => {
    if (!cand[s]![p]!.delete(v)) return
    const k = `${s}:${p}:${v}`
    raisons.set(k, (raisons.get(k) ?? new Set<Raison>()).add(r))
  }
  const refs = (cles: string[]): Raison[] => {
    const tout = new Set<Raison>()
    cles.forEach(k => (raisons.get(k) ?? []).forEach(r => tout.add(r)))
    return [...tout]
  }
  const places = (s: number, v: number) => [...Array(n).keys()].filter(p => cand[s]![p]!.has(v))
  // Chaque case qui n'a plus qu'une valeur — ou chaque valeur qui n'a plus qu'une place — est une étape.
  const balayer = () => {
    for (let s = 0; s < 2; s++) {
      for (let p = 0; p < n; p++) {
        if (cand[s]![p]!.size !== 1 || annonce.has(`p${s}:${p}`)) continue
        const [v] = [...cand[s]![p]!] as [number]
        annonce.add(`p${s}:${p}`)
        annonce.add(`v${s}:${v}`)
        etapes.push({ s, p, v, r: refs(Array.from({ length: n }, (_, w) => `${s}:${p}:${w}`).filter(k => raisons.has(k))) })
      }
      for (let v = 0; v < n; v++) {
        const ou = places(s, v)
        if (ou.length !== 1 || annonce.has(`v${s}:${v}`)) continue
        annonce.add(`v${s}:${v}`)
        annonce.add(`p${s}:${ou[0]}`)
        etapes.push({ s, p: ou[0]!, v, r: refs(Array.from({ length: n }, (_, p) => `${s}:${p}:${v}`).filter(k => raisons.has(k))) })
      }
    }
  }
  const tailles = () => cand.map(l => l.map(c => c.size).join()).join('|')
  for (let tour = 0; tour < 40; tour++) {
    const avant = tailles()
    f.indices.forEach((i, k) => {
      const r = k + 1
      if (i.t === 'non') retire(i.s, i.p, i.v, r)
      else if (i.t === 'ou') {
        for (const v of [...cand[i.s]![i.p]!]) if (!i.v.includes(v)) retire(i.s, i.p, v, r)
      } else {
        const [[s0, v0], [s1, v1]] = [i.a, i.b]
        for (let p = 0; p < n; p++) {
          if (!cand[s0]![p]!.has(v0)) retire(s1, p, v1, r)
          if (!cand[s1]![p]!.has(v1)) retire(s0, p, v0, r)
        }
      }
      balayer()
    })
    // Une valeur prise par l'un ne revient pas à un autre ; une place qui n'a plus qu'un candidat est à lui.
    for (let s = 0; s < 2; s++) {
      for (let p = 0; p < n; p++) if (cand[s]![p]!.size === 1) for (let q = 0; q < n; q++) if (q !== p) retire(s, q, [...cand[s]![p]!][0]!, 'pris')
      for (let v = 0; v < n; v++) {
        const ou = places(s, v)
        if (ou.length === 1) for (const w of [...cand[s]![ou[0]!]!]) if (w !== v) retire(s, ou[0]!, w, 'pris')
      }
    }
    balayer()
    if (tailles() === avant) break
  }
  return { fait: cand.every(l => l.every(c => c.size === 1)), etapes }
}

// « indice 2 », « indices 1 et 3, places déjà prises » : d'où vient une case fermée.
function dEou(r: Raison[]): string {
  const nums = r.filter((x): x is number => x !== 'pris').sort((a, b) => a - b)
  const morceaux: string[] = []
  if (nums.length) morceaux.push(`${nums.length > 1 ? 'indices' : 'indice'} ${liste(nums)}`)
  if (r.includes('pris')) morceaux.push('places déjà prises')
  return morceaux.join(', ') || 'par élimination'
}
function expliquer(f: Pick<FicheDeGrille, 'gens' | 'series' | 'indices' | 'repartition'>): string[] {
  const { etapes } = deduire(f)
  const phrases = etapes.slice(0, 3).map(e => `${phraseDePuce(f, e.p, e.s, e.v)} : tout le reste est écarté (${dEou(e.r)}).`)
  if (phrases.length < 3) phrases.unshift('Commence par les indices qui écartent le plus de cases.')
  const bilan = f.gens.map((_, p) => `${phraseDePuce(f, p, 0, f.repartition[0]![p]!)}, ${f.series[1]!.verbe} ${f.series[1]!.valeurs[f.repartition[1]![p]!]!.obj}`)
  phrases.push(`${etapes.length > 3 ? 'Le reste en découle' : 'Au total'} : ${bilan.join(' ; ')}.`)
  return phrases
}

const NOMS = ['Khéti', 'Ouni', 'Néferet', 'Iry', 'Méryt', 'Hori']
const v = (court: string, obj: string, le: string, nobj?: string): ValeurDeGrille => ({ court, obj, le, nobj: nobj ?? obj })
/* Trois thèmes : chaque série a son verbe, ses objets, et la façon de désigner « celui qui » —
   « le potier », « le joueur de harpe » — pour les indices qui relient les deux séries. */
const THEMES: { titre: string; recit: (N: string) => string[]; series: SerieDeGrille[] }[] = [
  {
    titre: 'Les artisans du village',
    recit: N => [`${N} amis ont chacun un métier et un instrument.`, 'Aucun métier ne se répète, aucun instrument non plus.', 'Voici mes indices : à toi de les ranger.'],
    series: [
      { nom: 'métier', verbe: 'est', nverbe: 'n’est pas', valeurs: [v('scribe', 'le scribe', 'le scribe'), v('potier', 'le potier', 'le potier'), v('pêcheur', 'le pêcheur', 'le pêcheur'), v('maçon', 'le maçon', 'le maçon')] },
      { nom: 'instrument', verbe: 'a', nverbe: 'n’a pas', valeurs: [v('harpe', 'la harpe', 'le joueur de harpe'), v('flûte', 'la flûte', 'le joueur de flûte'), v('luth', 'le luth', 'le joueur de luth'), v('tambour', 'le tambour', 'le joueur de tambour')] },
    ],
  },
  {
    titre: 'Les bêtes du marché',
    recit: N => [`${N} voisins gardent chacun une bête et portent chacun une couleur.`, 'Aucune bête ni aucune couleur ne se répète.', 'Mes indices suffisent : trouve qui garde quoi.'],
    series: [
      { nom: 'bête', verbe: 'garde', nverbe: 'ne garde pas', valeurs: [v('chat', 'le chat', 'le gardien du chat'), v('chien', 'le chien', 'le gardien du chien'), v('âne', 'l’âne', 'le gardien de l’âne'), v('faucon', 'le faucon', 'le gardien du faucon')] },
      { nom: 'couleur', verbe: 'porte', nverbe: 'ne porte pas', valeurs: [v('rouge', 'le rouge', 'celui qui porte le rouge'), v('bleu', 'le bleu', 'celui qui porte le bleu'), v('vert', 'le vert', 'celui qui porte le vert'), v('jaune', 'le jaune', 'celui qui porte le jaune')] },
    ],
  },
  {
    titre: 'Le banquet des voyageurs',
    recit: N => [`${N} voyageurs ont chacun leur mets préféré et leur ville.`, 'Chacun a un mets différent, et une ville différente.', 'Je n’en dis pas plus que mes indices.'],
    series: [
      { nom: 'mets', verbe: 'mange', nverbe: 'ne mange pas', valeurs: [v('figues', 'des figues', 'le mangeur de figues', 'de figues'), v('miel', 'du miel', 'le mangeur de miel', 'de miel'), v('dattes', 'des dattes', 'le mangeur de dattes', 'de dattes'), v('pain', 'du pain', 'le mangeur de pain', 'de pain')] },
      { nom: 'ville', verbe: 'habite', nverbe: 'n’habite pas', valeurs: [v('Thèbes', 'à Thèbes', 'l’habitant de Thèbes'), v('Memphis', 'à Memphis', 'l’habitant de Memphis'), v('Assouan', 'à Assouan', 'l’habitant d’Assouan'), v('Edfou', 'à Edfou', 'l’habitant d’Edfou')] },
    ],
  },
]

/** Une charge de téléphone est-elle une répartition : deux rangées de n entiers, une valeur par personnage, aucune deux fois ? */
function repartitionLue(choix: unknown, n: number): number[][] | null {
  if (!Array.isArray(choix) || choix.length !== 2) return null
  for (const rang of choix) {
    if (!Array.isArray(rang) || rang.length !== n) return null
    if (rang.some(x => typeof x !== 'number' || !Number.isInteger(x) || x < 0 || x >= n)) return null
  }
  return (choix as number[][]).map(r => [...r])
}

// La preuve : on énumère toutes les répartitions, et une seule satisfait tous les indices.
function verifierGrille(f: FicheDeGrille): Verdict<CoupDeGrille> {
  const n = f.gens.length
  if (f.series.length !== 2 || f.series.some(s => s.valeurs.length !== n)) return { ok: false, note: 'deux séries, autant de valeurs que de personnages' }
  const vraies = solutions(f)
  if (vraies.length !== 1) return { ok: false, note: vraies.length ? `${vraies.length} répartitions possibles` : 'aucune répartition possible' }
  if (JSON.stringify(vraies[0]) !== JSON.stringify(f.repartition)) return { ok: false, note: 'la seule répartition possible n’est pas celle de la fiche' }
  return { ok: true, coups: 1, solution: [{ choix: f.repartition.map(r => [...r]) }], note: 'une seule réponse' }
}

export const grille: MouleASecret<FicheDeGrille, EtatDeGrille, CoupDeGrille, GrilleVue, GrilleVu> = {
  cle: 'grille',
  nom: 'Qui fait quoi',
  socle: 'preuve',
  unite: ['vérification', 'vérifications'],
  secrets: ['repartition'],
  depart: () => ({ propose: null }),
  // Une énigme à secret ne se parcourt pas : ses coups seraient toutes les répartitions.
  jouer(f, e, coup) {
    // Le coup vient d'un téléphone : rien ne dit qu'il a la forme d'un coup.
    if (typeof coup !== 'object' || coup === null || Array.isArray(coup)) return { refus: 'Pose une puce pour chacun, dans chaque rangée.' }
    const propose = repartitionLue((coup as Partial<CoupDeGrille>).choix, f.gens.length)
    if (!propose) return { refus: 'Pose une puce pour chacun, dans chaque rangée.' }
    if (propose.some(r => new Set(r).size !== r.length)) return { refus: 'Une même puce ne va pas à deux personnes.' }
    if (e.propose !== null) return { refus: 'C’est vérifié.' }
    return { etat: { propose } }
  },
  fini(f, e) {
    if (!e.propose) return null
    if (e.propose.every((l, s) => l.every((x, p) => x === f.repartition[s]![p]))) return { gagne: true }
    const faux = f.indices.find(i => !tient(i, e.propose!))
    return { perdu: faux ? `Cela contredit : « ${texteDIndice(f, faux)} »` : 'Cela ne tient pas.' }
  },
  verifier: verifierGrille,
  // Champ par champ : un champ ajouté un jour à la fiche ne partira pas au téléphone sans qu'on l'y mette.
  vue: f => ({
    id: f.id, moule: 'grille', niveau: f.niveau, titre: f.titre, source: f.source, recit: f.recit, regle: f.regle,
    essais: f.essais, coupsMax: f.coupsMax,
    gens: [...f.gens],
    series: f.series.map(s => ({ nom: s.nom, verbe: s.verbe, nverbe: s.nverbe, valeurs: s.valeurs.map(x => ({ court: x.court, obj: x.obj, le: x.le, nobj: x.nobj })) })),
    indices: f.indices,
  }),
  voir: (_f, e) => ({ propose: e.propose && e.propose.map(r => [...r]) }),
  reveler: f => f.explication,

  /* On tire une répartition, puis des indices de trois formes jusqu'à ce qu'une seule la satisfasse
     — et qu'on puisse la lire au crayon, sans supposer —, puis on retire ceux qui ne servent plus. */
  tirer(graine, niveau) {
    const hasard = alea(graine)
    const rang = Math.min(5, Math.max(1, niveau)) as Niveau
    const n = rang <= 3 ? 3 : 4
    const theme = parmi(hasard, THEMES)
    const gens = melanger(hasard, NOMS).slice(0, n)
    const series = theme.series.map(s => ({ ...s, valeurs: melanger(hasard, s.valeurs).slice(0, n) }))
    const rep = [[...Array(n).keys()], melanger(hasard, [...Array(n).keys()])]
    // Les formes en jeu : les premiers niveaux relient et écartent, les suivants proposent des « ou ».
    const formes = [['non', 'lie', 'lie', 'non'], ['non', 'lie', 'ou'], ['non', 'lie', 'ou', 'ou'], ['non', 'lie', 'ou'], ['non', 'lie', 'ou', 'ou']][rang - 1]!
    const un = (): IndiceDeGrille => {
      const s = entier(hasard, 0, 1)
      const p = entier(hasard, 0, n - 1)
      const forme = parmi(hasard, formes)
      const autre = parmi(hasard, [...Array(n).keys()].filter(w => w !== rep[s]![p]))
      if (forme === 'non') return { t: 'non', p, s, v: autre }
      if (forme === 'ou') return { t: 'ou', p, s, v: melanger(hasard, [rep[s]![p]!, autre]) as [number, number] }
      return { t: 'lie', a: [s, rep[s]![p]!], b: [1 - s, rep[1 - s]![p]!] }
    }
    const base = { gens, series, repartition: rep }
    for (let essai = 0; essai < 80; essai++) {
      const indices: IndiceDeGrille[] = []
      const vus = new Set<string>()
      while (!deduire({ gens, indices }).fait && indices.length < 3 * n) {
        const i = un()
        const cle = JSON.stringify(i)
        if (!vus.has(cle)) { vus.add(cle); indices.push(i) }
      }
      // On retire, au hasard, ce qui ne sert plus : l'énigme reste lisible au crayon.
      for (const i of melanger(hasard, indices)) {
        const sans = indices.filter(x => x !== i)
        if (deduire({ gens, indices: sans }).fait) indices.splice(0, indices.length, ...sans)
      }
      if (indices.length < n || indices.length > 2 * n) continue
      const melanges = melanger(hasard, indices)
      const f = { ...base, indices: melanges }
      const pour: FicheDeGrille = { id: '', moule: 'grille', niveau: rang, titre: '', source: '', recit: [], regle: '', explication: [], ...f }
      if (!verifierGrille(pour).ok || !deduire(f).fait) continue
      return {
        id: `grille-${rang}-${graine}`, moule: 'grille', niveau: rang, tiree: true, essais: 3,
        titre: theme.titre,
        source: 'Tirée par le programme, sur le modèle des problèmes de logique à grille (Lewis Carroll ; la devinette dite d’Einstein)',
        recit: theme.recit(n === 3 ? 'Trois' : 'Quatre'),
        regle: 'Pour chacun, touche une puce par rangée : rien ne se répète. Puis « Vérifier ».',
        ...f,
        explication: expliquer(f),
      }
    }
    throw new Error('aucun tirage ne donne une seule répartition')
  },
}

/* ------------------------------------------------------------------ */

// Deux tirages gardés tels quels pour l'atelier : trois personnages, puis quatre.
const garder = (id: string, graine: number, niveau: Niveau): FicheDeGrille => {
  const { tiree: _tiree, ...f } = grille.tirer!(graine, niveau)
  return { ...f, id }
}
export const GRILLES: readonly FicheDeGrille[] = [garder('grille-a', 11, 2), garder('grille-b', 23, 4)]
