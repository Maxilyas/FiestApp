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

/** Les strates que montre le fond « Les Profondeurs » (`shared/fonds.ts`) : les dernières traversées, la sienne au pied. */
export const STRATES_DES_PROFONDEURS = 9

/** La nuit où les strates du fond se fondent : celle des cartes. */
const NUIT_DES_PROFONDEURS: readonly [number, number, number] = [10, 8, 14]

/** Une teinte de strate en rouge, vert, bleu : `#rrggbb` pour les nommées, `hsl(…)` pour celles qui n'ont que leur rang. */
function rgbDe(teinte: string): [number, number, number] {
  const hex = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(teinte)
  if (hex) return [parseInt(hex[1]!, 16), parseInt(hex[2]!, 16), parseInt(hex[3]!, 16)]
  const hsl = /^hsl\(\s*([\d.]+),\s*([\d.]+)%,\s*([\d.]+)%\s*\)$/.exec(teinte)
  if (!hsl) return [128, 128, 128]
  const h = Number(hsl[1]) / 360
  const s = Number(hsl[2]) / 100
  const l = Number(hsl[3]) / 100
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s
  const p = 2 * l - q
  const canal = (t: number) => {
    const u = t < 0 ? t + 1 : t > 1 ? t - 1 : t
    const v = u < 1 / 6 ? p + (q - p) * 6 * u : u < 1 / 2 ? q : u < 2 / 3 ? p + (q - p) * (2 / 3 - u) * 6 : p
    return Math.round(v * 255)
  }
  return [canal(h + 1 / 3), canal(h), canal(h - 1 / 3)]
}

/** Une teinte fondue dans la nuit des cartes : `part` de la teinte, le reste de nuit. */
function dansLaNuit(teinte: string, part: number): string {
  const c = rgbDe(teinte)
  return `rgb(${c.map((x, i) => Math.round(x * part + NUIT_DES_PROFONDEURS[i]! * (1 - part))).join(', ')})`
}

/**
 * Le fond « Les Profondeurs », dessiné de la profondeur même (le 30 novembre 2026) : le seul fond qui change encore
 * quand on descend — passé Sans fond, plus aucun ne se peint, et chaque strate sans nom en ajoute un anneau. Le puits
 * vu d'en haut : ses dernières strates traversées en anneaux égaux autour du fond, la sienne au pied de la carte, la
 * plus ancienne sous sa tête, chacune sa teinte fondue dans la nuit des cartes — plus sombre en haut, où l'encre
 * claire se lit —, un filet d'or entre deux, et la lueur de sa strate qui monte du fond. En bandes plates, essayé
 * d'abord, chaque strate passait derrière une ligne de la carte comme un fond de rangée. Pur : la carte le pose en
 * style (`--profondeurs`), la feuille en garde celui du palier qui l'ouvre pour les vignettes, qui ne savent pas la
 * profondeur (`puits-fonds.test.ts` les compare).
 */
export function fondDesProfondeurs(profondeur: number): string {
  // Du fond vers le bord : la sienne au centre, les plus anciennes autour.
  const anneaux = carotteDe(profondeur, STRATES_DES_PROFONDEURS).reverse()
  const n = anneaux.length
  const pct = (x: number) => `${(Math.round(x * 100) / 100).toString()}%`
  const arrets: string[] = []
  anneaux.forEach(({ strate }, i) => {
    const couleur = dansLaNuit(strate.teinte, 0.3 - (n > 1 ? (0.16 * i) / (n - 1) : 0))
    const debut = (100 * i) / n
    const fin = (100 * (i + 1)) / n
    // Un filet d'or entre deux anneaux, fondu sur un quart de point de chaque côté — l'or du décor des fonds
    // (`--fond-or-rgb`, posé sur `.carte-fond`, que la carte porte avec ce style).
    if (i > 0) arrets.push(`rgba(var(--fond-or-rgb), 0.32) ${pct(debut)}`)
    arrets.push(`${couleur} ${pct(debut + (i > 0 ? 0.25 : 0))}`, `${couleur} ${pct(fin - (i < n - 1 ? 0.25 : 0))}`)
  })
  const ici = rgbDe(anneaux[0]!.strate.teinte).join(', ')
  return `radial-gradient(70% 30% at 50% 104%, rgba(${ici}, 0.5), transparent 75%), radial-gradient(150% 115% at 50% 106%, ${arrets.join(', ')})`
}
