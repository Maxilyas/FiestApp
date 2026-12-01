// La balance de Maât, telle que le téléphone la voit : les pesées et la question,
// et de quoi les dire. Ce que pèse chaque objet ne vit qu'au serveur
// (`server/src/core/secretsDuPuits/balance.ts`).
import type { Fiche } from '../socle'

/** Les objets qu'on pèse : chacun son dessin (`plateaux/Balance.tsx`) et ses mots. */
export const OBJETS_DE_LA_BALANCE = ['scarabee', 'ankh', 'plume', 'oeil', 'lotus'] as const
export type ObjetDeLaBalance = (typeof OBJETS_DE_LA_BALANCE)[number]
export const NOMS_DES_OBJETS: Readonly<Record<ObjetDeLaBalance, { un: string; des: string; le: string }>> = {
  scarabee: { un: 'un scarabée', des: 'scarabées', le: 'le scarabée' },
  ankh: { un: 'une croix ansée', des: 'croix ansées', le: 'la croix ansée' },
  plume: { un: 'une plume', des: 'plumes', le: 'la plume' },
  oeil: { un: 'un œil oudjat', des: 'yeux oudjat', le: 'l’œil oudjat' },
  lotus: { un: 'un lotus', des: 'lotus', le: 'le lotus' },
}

/** Un plateau de la balance : des objets (leur rang dans `objets`, autant de fois qu'il y en a) et des poids en debens. */
export interface PlateauDeLaBalance {
  objets: number[]
  debens: number
}
/** Une pesée en équilibre : ce qui est à gauche pèse ce qui est à droite. */
export interface Pesee {
  gauche: PlateauDeLaBalance
  droite: PlateauDeLaBalance
}
export interface BalanceVue extends Fiche {
  moule: 'balance'
  objets: ObjetDeLaBalance[]
  pesees: Pesee[]
  /** Ce dont on demande le poids : des objets, autant de fois qu'il y en a. */
  question: number[]
  essais: number
}
/** Le poids qu'il a proposé, une fois qu'il l'a fait. */
export interface BalanceVu { propose: number | null }
export interface CoupDeBalance { pese: number }

const NOMBRES = ['', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six']

/** Des objets en mots : « trois scarabées et une plume ». Vide : rien. */
export function objetsEnMots(f: Pick<BalanceVue, 'objets'>, rangs: readonly number[]): string {
  const compte = new Map<number, number>()
  for (const r of rangs) compte.set(r, (compte.get(r) ?? 0) + 1)
  const mots = [...compte].sort((a, b) => a[0] - b[0]).map(([r, n]) => {
    const nom = NOMS_DES_OBJETS[f.objets[r]!]
    return n === 1 ? nom.un : `${NOMBRES[n] ?? n} ${nom.des}`
  })
  return mots.length > 1 ? `${mots.slice(0, -1).join(', ')} et ${mots[mots.length - 1]}` : (mots[0] ?? '')
}
/** Un plateau en mots : ses objets, puis ses debens. */
export function plateauEnMots(f: Pick<BalanceVue, 'objets'>, p: PlateauDeLaBalance): string {
  const debens = p.debens ? `${p.debens} deben${p.debens > 1 ? 's' : ''}` : ''
  return [objetsEnMots(f, p.objets), debens].filter(Boolean).join(' et ') || 'rien'
}
