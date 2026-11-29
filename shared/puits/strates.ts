// Les strates du puits (le choix du propriétaire du 29 novembre 2026 au soir) :
// la descente traverse des couches de terre, chacune son nom, ses couleurs et
// une réplique du Sphinx au passage — purement visuelles, elles ne changent ni
// le jeu ni les gains (invariant 8 : rien d'un profil ne donne d'avantage). Le
// puits n'a pas de fond, les strates non plus : passé le Magma, elles n'ont plus
// de nom, seulement leur rang, et s'assombrissent jusqu'à un plancher.
//
// De plus en plus épaisses : la première vient vite — au vingt-cinquième palier,
// le premier soir d'un joueur assidu —, les suivantes se méritent, sans fin.
// Pures et sans rien importer : la margelle, l'écran de fin et la carte d'un
// joueur les lisent de la profondeur que le serveur a dite.

/** L'épaisseur des premières strates, en paliers : le Sable, le Calcaire, l'Argile, la Nappe, le Granite, l'Obsidienne. */
export const EPAISSEURS_DES_STRATES: readonly number[] = [25, 25, 50, 50, 100, 100]
/** Celle de chacune des suivantes, à partir du Magma : sans fin. */
export const EPAISSEUR_DES_STRATES_SUIVANTES = 150

/** Une strate : son rang (1 pour le Sable), son nom, ses paliers (`debut` compris, `fin` non), sa teinte et ce que le Sphinx en dit. */
export interface Strate {
  rang: number
  nom: string
  debut: number
  fin: number
  /**
   * Sa couleur, la même sous tous les thèmes : une convention, comme les couleurs de piste des sentiers. Assez
   * claire pour se lire sur la nuit du Sphinx et sur une carte sombre — l'Obsidienne est un verre violet, pas un noir.
   */
  teinte: string
  /**
   * La réplique du Sphinx quand on y entre, ses mots en *italique* comme ailleurs dans le puits : deux lignes de sa
   * boîte au plus (`REPLIQUE_D_UNE_STRATE_MAX`) — sur trois, la margelle défilait de 11 px en 360 × 640.
   */
  dit: string
}

const NOMMEES: readonly Omit<Strate, 'rang' | 'debut' | 'fin'>[] = [
  { nom: 'Le Sable', teinte: '#d2b27a', dit: 'Le *Sable* du désert. Il glisse sous les pieds.' },
  { nom: 'Le Calcaire', teinte: '#e4dcc4', dit: 'Le *Calcaire* : mille ans d’eau, descendus en un soir.' },
  { nom: 'L’Argile', teinte: '#b8653d', dit: '*L’Argile* garde les empreintes. La tienne y restera.' },
  { nom: 'La Nappe', teinte: '#4f93b8', dit: '*La Nappe*. Écoute l’eau courir sous nos pieds.' },
  { nom: 'Le Granite', teinte: '#9a8f97', dit: 'Le *Granite*. La pierre ne cède plus. Mes énigmes non plus.' },
  { nom: 'L’Obsidienne', teinte: '#7a5fa3', dit: 'L’*Obsidienne*, verre noir né du feu. Tu t’y vois.' },
  { nom: 'Le Magma', teinte: '#e0582c', dit: 'Le *Magma*. Même moi, je ne suis jamais venu si bas.' },
]

/** Les caractères d'une réplique de strate, ses astérisques ôtés : deux lignes de la boîte du Sphinx en 360 de large. */
export const REPLIQUE_D_UNE_STRATE_MAX = 58

/** Le dernier palier de la dernière strate d'épaisseur choisie à la main : au-delà, chacune fait `EPAISSEUR_DES_STRATES_SUIVANTES`. */
const FIN_DES_PREMIERES = EPAISSEURS_DES_STRATES.reduce((a, b) => a + b, 0)

/** Ce qu'on en sait de son seul rang : son nom, sa teinte et sa réplique — passé le Magma, son rang en tient lieu. */
function habit(rang: number): Omit<Strate, 'rang' | 'debut' | 'fin'> {
  const nommee = NOMMEES[rang - 1]
  if (nommee) return nommee
  // Sans nom : une teinte qui tourne d'une strate à l'autre et s'assombrit jusqu'à un plancher, lisible sur la nuit.
  const au = rang - NOMMEES.length
  const ton = (20 + au * 47) % 360
  const clarte = Math.max(36, 52 - au * 2)
  return {
    nom: `La ${rang}ᵉ strate`,
    teinte: `hsl(${ton}, 30%, ${clarte}%)`,
    dit: `La *${rang}ᵉ strate*. Ici, plus rien n’a de nom.`,
  }
}

/** La strate de ce rang (1 et au-delà). */
export function strateDeRang(rang: number): Strate {
  const r = Math.max(1, Math.floor(rang))
  let debut = 0
  for (let i = 0; i < Math.min(r - 1, EPAISSEURS_DES_STRATES.length); i++) debut += EPAISSEURS_DES_STRATES[i]!
  if (r - 1 > EPAISSEURS_DES_STRATES.length) debut += (r - 1 - EPAISSEURS_DES_STRATES.length) * EPAISSEUR_DES_STRATES_SUIVANTES
  const epaisseur = EPAISSEURS_DES_STRATES[r - 1] ?? EPAISSEUR_DES_STRATES_SUIVANTES
  return { rang: r, debut, fin: debut + epaisseur, ...habit(r) }
}

/** La strate où il se tient, à cette profondeur (des paliers descendus ; zéro, sur la margelle, est dans le Sable). */
export function strateDe(profondeur: number): Strate {
  const p = Math.max(0, Math.floor(profondeur))
  if (p >= FIN_DES_PREMIERES) return strateDeRang(EPAISSEURS_DES_STRATES.length + 1 + Math.floor((p - FIN_DES_PREMIERES) / EPAISSEUR_DES_STRATES_SUIVANTES))
  let rang = 1
  for (let fin = EPAISSEURS_DES_STRATES[0]!; p >= fin; fin += EPAISSEURS_DES_STRATES[rang - 1]!) rang++
  return strateDeRang(rang)
}

/**
 * La strate dans laquelle une descente vient d'entrer, de `avant` à `apres` paliers ; rien si elle reste dans la
 * sienne. Une corde fait descendre de trois paliers au plus et la plus mince fait vingt-cinq : on n'en traverse jamais
 * deux d'un coup — et si un jour on le pouvait, c'est la plus profonde qui se dit.
 */
export function strateFranchie(avant: number, apres: number): Strate | null {
  const ici = strateDe(apres)
  return ici.rang > strateDe(avant).rang ? ici : null
}

/**
 * Ce que la carotte de forage montre à cette profondeur : les strates traversées, de la plus haute à la sienne, les
 * `au plus` dernières — sur une carte, une carotte de vingt couches ne se lirait plus. Sa propre strate dit jusqu'où
 * il y est descendu (`part`, de 0 à 1) : elle se remplit à mesure.
 */
export function carotteDe(profondeur: number, auPlus = 6): { strate: Strate; part: number }[] {
  const ici = strateDe(profondeur)
  const premiere = Math.max(1, ici.rang - auPlus + 1)
  const couches: { strate: Strate; part: number }[] = []
  for (let rang = premiere; rang <= ici.rang; rang++) {
    const strate = strateDeRang(rang)
    couches.push({ strate, part: rang < ici.rang ? 1 : (Math.max(0, profondeur) - strate.debut) / (strate.fin - strate.debut) })
  }
  return couches
}
