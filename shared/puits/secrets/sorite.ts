// Les sorites, côté téléphone : des prémisses, et les jetons parmi lesquels on
// compose la conclusion. Des types, et de quoi mettre un jeton en mots — rien de
// la conclusion : elle vit au serveur (`server/src/core/secretsDuPuits/sorite.ts`).
import type { Fiche } from '../socle'

/** Un terme : de qui on parle (`sujet`, quand on peut parler de lui), ce qu'on en affirme (`oui`) ou nie (`non`). */
export interface TermeDeSorite {
  cle: string
  sujet: string
  oui: string
  non: string
}

/** La fiche telle que le téléphone la voit : les prémisses en mots, et les jetons offerts dans l'ordre où on les montre. */
export interface SoriteVue extends Fiche {
  moule: 'sorite'
  termes: TermeDeSorite[]
  premisses: { texte: string }[]
  /** Les clés des termes dont on peut parler. */
  sujets: string[]
  /** Ce qu'on peut en dire : une clé de terme, précédée de `!` pour sa négation. */
  dits: string[]
}
/** La conclusion qu'il a proposée, une fois qu'il l'a fait. */
export interface SoriteVu { propose: { sujet: string; dit: string } | null }
export interface CoupDeSorite { sujet: string; dit: string }

export const termeDeSorite = (f: Pick<SoriteVue, 'termes'>, cle: string): TermeDeSorite | undefined => f.termes.find(t => t.cle === cle)

/** Ce qu'un jeton « dit » affirme : « sont bavards », « ne sont pas bavards ». */
export function ditDeSorite(f: Pick<SoriteVue, 'termes'>, l: string): string {
  return l[0] === '!' ? (termeDeSorite(f, l.slice(1))?.non ?? '') : (termeDeSorite(f, l)?.oui ?? '')
}

/** La phrase composée : « Les canards ne valsent pas. » */
export const phraseDeSorite = (f: Pick<SoriteVue, 'termes'>, sujet: string, dit: string): string => `${termeDeSorite(f, sujet)?.sujet ?? ''} ${ditDeSorite(f, dit)}.`
