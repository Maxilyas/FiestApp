// Qui fait quoi, côté téléphone : les personnages, les deux séries de puces et
// les indices. Des types, et de quoi mettre un indice en mots — rien de la
// répartition : elle vit au serveur (`server/src/core/secretsDuPuits/grille.ts`).
import type { Fiche } from '../socle'

/** Une valeur d'une série : la puce, son objet dans la phrase, « celui qui… » pour relier deux séries, et sa forme niée. */
export interface ValeurDeGrille {
  court: string
  obj: string
  le: string
  nobj: string
}
/** Une série : un métier, un instrument… avec son verbe (« est », « a ») et sa forme niée. */
export interface SerieDeGrille {
  nom: string
  verbe: string
  nverbe: string
  valeurs: ValeurDeGrille[]
}
/**
 * Un indice : « p n'a pas la valeur v de la série s » (`non`), « p a l'une de ces deux valeurs » (`ou`), ou « celui qui
 * a a est celui qui a b » (`lie`, chaque bout une série et une valeur).
 */
export type IndiceDeGrille =
  | { t: 'non'; p: number; s: number; v: number }
  | { t: 'ou'; p: number; s: number; v: [number, number] }
  | { t: 'lie'; a: [number, number]; b: [number, number] }

export interface GrilleVue extends Fiche {
  moule: 'grille'
  gens: string[]
  series: SerieDeGrille[]
  indices: IndiceDeGrille[]
}
/** La répartition qu'il a proposée, une fois qu'il l'a fait : pour chaque série, la valeur de chaque personnage. */
export interface GrilleVu { propose: number[][] | null }
export interface CoupDeGrille { choix: number[][] }

const cap = (s: string) => (s ? s[0]!.toUpperCase() + s.slice(1) : s)

/** « Khéti est le scribe » : un personnage et une valeur, dans le verbe de la série. */
export function phraseDePuce(f: Pick<GrilleVue, 'gens' | 'series'>, p: number, s: number, v: number): string {
  return `${f.gens[p]} ${f.series[s]!.verbe} ${f.series[s]!.valeurs[v]!.obj}`
}

/** Un indice en mots, avec son point final. */
export function texteDIndice(f: Pick<GrilleVue, 'gens' | 'series'>, i: IndiceDeGrille): string {
  const val = (s: number, v: number) => f.series[s]!.valeurs[v]!
  if (i.t === 'non') return `${f.gens[i.p]} ${f.series[i.s]!.nverbe} ${val(i.s, i.v).nobj}.`
  if (i.t === 'lie') return `${cap(val(i.a[0], i.a[1]).le)} ${f.series[i.b[0]]!.verbe} ${val(i.b[0], i.b[1]).obj}.`
  return `${f.gens[i.p]} ${f.series[i.s]!.verbe} ${val(i.s, i.v[0]).obj} ou ${val(i.s, i.v[1]).obj}.`
}
