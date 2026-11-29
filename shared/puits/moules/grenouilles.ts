// Les grenouilles : deux camps sur une rangée de pierres, une seule pierre
// libre, et il faut que les camps échangent leurs places. Lucas le raconte en
// 1883 : chacune n'avance que vers l'autre bord, d'un pas ou d'un saut
// par-dessus une adversaire — et l'on se bloque au premier coup de travers.
// Dudeney, en 1917, lâche la bride (on recule, on saute deux grenouilles, de
// n'importe quelle couleur) mais compte les sauts : dix, pas un de plus.
//
// Une fiche donne : `rang`, le départ — « > » une blanche, qui part de la
// gauche, « < » une noire, « _ » la pierre libre —, `but`, le rang à
// atteindre, et la règle : celle de Lucas, sinon `libre` (dans les deux sens,
// par-dessus n'importe qui) et `bond` (combien de grenouilles un saut enjambe
// au plus). `limite` compte les sauts permis, `tropTard` dit ce qui arrive
// au-delà ; `verres` pose les grenouilles sur des verres retournés.
import { pluriel, plusCourt, type Fiche, type Moule, type Niveau, type Verdict } from '../socle'

export interface FicheDeGrenouilles extends Fiche {
  moule: 'grenouilles'
  /** Le départ : « > » une blanche, « < » une noire, « _ » la pierre libre. */
  rang: string
  /** Le rang à atteindre. */
  but: string
  /** Le saut de Dudeney : dans les deux sens, par-dessus n'importe qui. */
  libre?: boolean
  /** Combien de grenouilles un saut enjambe au plus (avec `libre`). */
  bond?: number
  /** Des verres retournés à la place des pierres. */
  verres?: boolean
  /** Les sauts permis. */
  limite?: number
  /** Ce que le Sphinx dit quand la limite est passée. */
  tropTard?: string
}
/** Le rang seul fait l'état ; `n` compte les sauts, pour la limite. */
export interface EtatDeGrenouilles { p: string; n: number }
export interface CoupDeGrenouilles { saute: number }

const sens = (c: string | undefined) => (c === '>' ? 1 : -1)

// Ce qui retient la grenouille de la pierre i d'aller à la pierre libre : rien, si elle le peut.
// Une seule pierre libre : la grenouille touchée n'a jamais qu'une destination, on ne la lui demande pas.
function retient(f: FicheDeGrenouilles, p: string, i: number): string | null {
  const c = p[i]
  const d = p.indexOf('_') - i
  const libre = f.verres ? 'Le verre libre' : 'La pierre libre'
  if (f.libre) return Math.abs(d) <= (f.bond || 1) + 1 ? null : `${libre} est trop loin : elle saute par-dessus ${pluriel(f.bond || 1, 'grenouille')} au plus.`
  if (d * sens(c) < 0) return 'Elle ne recule jamais : elle va vers l’autre bord.'
  if (Math.abs(d) > 2) return `${libre} est trop loin : un pas, ou un saut par-dessus une seule grenouille.`
  return Math.abs(d) === 2 && p[i + sens(c)] === c ? 'Elle ne saute pas par-dessus une des siennes.' : null
}

const permis = (f: FicheDeGrenouilles, e: EtatDeGrenouilles): CoupDeGrenouilles[] =>
  [...e.p].flatMap((c, i) => (c !== '_' && !retient(f, e.p, i) ? [{ saute: i }] : []))

export const grenouilles: Moule<FicheDeGrenouilles, EtatDeGrenouilles, CoupDeGrenouilles> = {
  cle: 'grenouilles',
  nom: 'Les grenouilles',
  socle: 'chemin',
  unite: ['saut', 'sauts'],
  depart: f => ({ p: f.rang, n: 0 }),
  signature: e => e.p,
  coups: permis,
  jouer(f, e, coup) {
    // Le coup vient d'un téléphone : rien ne dit qu'il a la forme d'un coup.
    const i = typeof coup === 'object' && coup !== null ? (coup as unknown as Record<string, unknown>).saute : undefined
    if (typeof i !== 'number' || !Number.isInteger(i) || i < 0 || i >= e.p.length) return { refus: 'Touche une grenouille.' }
    if (e.p[i] !== '>' && e.p[i] !== '<') return { refus: 'Il n’y a pas de grenouille là.' }
    const non = retient(f, e.p, i)
    if (non) return { refus: non }
    const v = e.p.indexOf('_')
    const p = [...e.p]
    p[v] = p[i]!
    p[i] = '_'
    return { etat: { p: p.join(''), n: e.n + 1 } }
  },
  fini(f, e) {
    if (e.p === f.but) return { gagne: true }
    if (f.limite && e.n >= f.limite) return { perdu: f.tropTard || 'Plus un saut. Elles retournent à leur place.' }
    // Chez Lucas, nulle ne recule : un coup de travers et plus rien ne bouge.
    return permis(f, e).length ? null : { perdu: 'Plus une grenouille ne peut bouger. Elles retournent à leur place.' }
  },
  // Une limite doit être le plus petit nombre de sauts : sinon la fiche promet un exploit qui n'en est pas un.
  verifier(f): Verdict<CoupDeGrenouilles> {
    const r = plusCourt(grenouilles, f)
    if (!r) return { ok: false, note: 'aucune solution' }
    if (f.limite && r.coups < f.limite) return { ok: false, note: `on fait mieux que ${f.limite} sauts` }
    return { ok: true, coups: r.coups, solution: r.solution, note: f.limite ? `${f.limite} sauts, pas un de moins` : undefined }
  },
}

/* ------------------------------------------------------------------ */

const NOMBRES = ['zéro', 'une', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf']
const majuscule = (s: string) => s[0]!.toUpperCase() + s.slice(1)
const lucas = (n: number, niveau: Niveau): FicheDeGrenouilles => ({
  id: `grenouilles-${n}`, moule: 'grenouilles', niveau,
  titre: `Les ${NOMBRES[2 * n]} grenouilles`,
  source: 'Édouard Lucas, Récréations mathématiques, tome II, 1883 : « le jeu des grenouilles »',
  recit: [
    `${majuscule(NOMBRES[2 * n + 1]!)} pierres en travers de la mare. ${majuscule(NOMBRES[n]!)} grenouilles blanches à gauche, ${NOMBRES[n]} noires à droite, une pierre libre entre elles.`,
    'Chacune n’avance que vers l’autre bord : d’un pas sur la pierre libre, ou d’un saut par-dessus une seule grenouille de l’autre couleur.',
    'Fais passer les blanches à droite et les noires à gauche. Prends garde : aucune ne recule.',
  ],
  regle: 'Touche une grenouille : elle avance d’un pas, ou saute une grenouille de l’autre couleur.',
  rang: '>'.repeat(n) + '_' + '<'.repeat(n), but: '<'.repeat(n) + '_' + '>'.repeat(n),
})

export const GRENOUILLES: readonly FicheDeGrenouilles[] = [
  lucas(2, 1),
  lucas(3, 2),
  lucas(4, 3),
  {
    id: 'grenouilles-savantes', moule: 'grenouilles', niveau: 4,
    titre: 'Les grenouilles savantes',
    source: 'H. E. Dudeney, Amusements in Mathematics, n° 216, 1917',
    recit: [
      'Sept verres retournés, en rang. Le premier est libre ; puis trois grenouilles blanches, puis trois noires.',
      'Une grenouille passe sur le verre voisin, ou saute par-dessus une ou deux autres, de n’importe quelle couleur, dans un sens comme dans l’autre.',
      'Fais-les changer de côté : les noires à gauche, les blanches à droite, le dernier verre libre. Tu as dix sauts.',
    ],
    regle: 'Touche une grenouille : elle va au verre libre, s’il est à trois verres au plus. Dix sauts.',
    rang: '_>>><<<', but: '<<<>>>_', libre: true, bond: 2, verres: true,
    limite: 10, tropTard: 'Dix sauts, et elles n’y sont pas. Elles retournent à leur verre.',
  },
]
