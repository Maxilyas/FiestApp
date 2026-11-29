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
//
// Le moule en tire aussi sans fin, sur les deux modèles. La règle ne connaît
// qu'une pierre libre — une grenouille touchée n'a qu'une destination —, alors
// le tirage varie ce qu'elle permet : des camps inégaux, la pierre libre au
// départ et à l'arrivée, la portée du saut.
import { alea, melanger, pluriel, plusCourt, type Fiche, type Moule, type Niveau, type Verdict } from '../socle'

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
  tirer(graine, niveau) {
    const hasard = alea(graine)
    for (const modele of melanger(hasard, MODELES.filter(m => SAUTS_DU_NIVEAU[m][niveau]))) {
      const [min, max] = SAUTS_DU_NIVEAU[modele][niveau]!
      for (const camps of melanger(hasard, CAMPS[modele])) {
        const sauts = sautsDe(modele === 'lucas' ? deLucas(camps, niveau) : deDudeney(camps, niveau))
        if (sauts === null || sauts < min || sauts > max) continue
        const f = modele === 'lucas' ? deLucas(camps, niveau) : deDudeney(camps, niveau, sauts)
        if (chanceAuHasard(f) <= 1 / 2) return f
      }
    }
    // Chaque niveau du barème a des dizaines d'énigmes (`puits-enigmes.test.ts` les tire) : ce repli ne sert qu'à ne jamais lever.
    return deLucas({ b: 1, n: 2, k: 1 }, niveau)
  },
}

/* ------------------------------------------------------------------ */
/* Le tirage                                                           */
/* ------------------------------------------------------------------ */

type Modele = 'lucas' | 'dudeney'
const MODELES: readonly Modele[] = ['lucas', 'dudeney']

/**
 * Combien de sauts demande une énigme tirée, niveau par niveau et modèle par modèle : un choix de produit, mesuré par le
 * parcours. Un saut ne pèse pas autant chez l'un et chez l'autre, et les fiches écrites le disent : Lucas à quatre contre
 * quatre n'est qu'un niveau 3 — l'idée trouvée, le reste suit —, Dudeney à trois contre trois déjà un niveau 4, où chaque
 * saut compte. Lucas ne tient donc que le haut du puits, ses longues rangées comprises ; plus bas, Dudeney seul, et ses
 * sauts y montent d'un niveau à l'autre. Il s'arrête à seize : son plateau aligne un point par saut permis, et seize
 * tiennent sur la ligne d'un téléphone de 360 pixels, à côté de leur compte — le texte agrandi à 130 %, le compte passe
 * sur deux lignes, et rien ne sort de l'écran (mesuré dans Chromium le 29 novembre 2026).
 */
export const SAUTS_DU_NIVEAU: Record<Modele, Partial<Record<Niveau, readonly [number, number]>>> = {
  lucas: { 1: [4, 8], 2: [9, 20] },
  dudeney: { 1: [3, 4], 2: [5, 6], 3: [7, 9], 4: [10, 12], 5: [13, 16] },
}

// Neuf pierres au plus : sur un téléphone de 360 pixels, une de plus descendrait sous les 36 pixels d'une case.
const GRENOUILLES_MAX = 8
/** Ce que le tirage fait varier : les blanches, les noires, où finit la pierre libre (son rang dans le but) ; chez Dudeney, la portée du saut et où est la pierre libre au départ. */
interface Camps { b: number; n: number; k: number; bond?: number; depart?: number }
const rangs = (grenouilles: number) => Array.from({ length: grenouilles + 1 }, (_, k) => k)
function camps(max: number): { b: number; n: number }[] {
  const r: { b: number; n: number }[] = []
  for (let b = 1; b <= max; b++) for (let n = 1; n <= max && b + n <= GRENOUILLES_MAX; n++) r.push({ b, n })
  return r
}
const CAMPS: Record<Modele, readonly Camps[]> = {
  // Lucas à camps égaux est aux fiches écrites : le tirage ne fait que des camps inégaux.
  lucas: camps(7).filter(c => c.b !== c.n).flatMap(c => rangs(c.b + c.n).map(k => ({ ...c, k }))),
  // Dudeney à trois contre trois, au saut de deux, est la fiche écrite : ses voisines tirées montreraient presque sa
  // solution. Et deux grenouilles sur trois verres ne font pas une énigme.
  dudeney: camps(4)
    .filter(c => c.b + c.n >= 3)
    .flatMap(c => [1, 2].filter(bond => !(c.b === 3 && c.n === 3 && bond === 2)).flatMap(bond => [0, c.b, c.b + c.n].flatMap(depart => rangs(c.b + c.n).map(k => ({ ...c, k, bond, depart }))))),
}

// Le plus court se garde par fiche : un même tirage se refait au téléphone puis au serveur, et un niveau en essaie plusieurs.
const SAUTS = new Map<string, number | null>()
function sautsDe(f: FicheDeGrenouilles): number | null {
  if (!SAUTS.has(f.id)) SAUTS.set(f.id, plusCourt(grenouilles, f)?.coups ?? null)
  return SAUTS.get(f.id)!
}

/**
 * L'énigme est fade quand presque tous les coups mènent au but : la chance qu'a de gagner un joueur qui touche au
 * hasard une grenouille permise, jusqu'au but ou au blocage, ne doit pas passer une sur deux. Chez Lucas nulle ne
 * recule, chez Dudeney les sauts sont comptés : le parcours n'a jamais de boucle, et la chance se calcule exactement.
 */
function chanceAuHasard(f: FicheDeGrenouilles): number {
  const vues = new Map<string, number>()
  const chance = (e: EtatDeGrenouilles): number => {
    const k = `${e.p}|${e.n}`
    let c = vues.get(k)
    if (c === undefined) {
      const fin = grenouilles.fini(f, e)
      const permis = fin ? [] : grenouilles.coups!(f, e)
      c = fin ? ('gagne' in fin ? 1 : 0) : permis.reduce((s, coup) => s + chance(grenouilles.jouer(f, e, coup).etat!), 0) / permis.length
      vues.set(k, c)
    }
    return c
  }
  return chance(grenouilles.depart(f, 0))
}

const MOTS = ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize']
const ORDINAUX = ['premier', 'deuxième', 'troisième', 'quatrième', 'cinquième', 'sixième', 'septième', 'huitième', 'neuvième']
const feminin = (n: number) => (n === 1 ? 'une' : MOTS[n]!)
const blanches = (n: number) => (n === 1 ? 'une grenouille blanche' : `${MOTS[n]} grenouilles blanches`)
const noires = (n: number) => (n === 1 ? 'une noire' : `${MOTS[n]} noires`)
const lesBlanches = (n: number) => (n === 1 ? 'la blanche' : 'les blanches')
const lesNoires = (n: number) => (n === 1 ? 'la noire' : 'les noires')
/** Les noires à gauche, les blanches à droite, et la pierre libre au rang `k`. */
function butDes({ b, n, k }: Camps): string {
  const fin = '<'.repeat(n) + '>'.repeat(b)
  return fin.slice(0, k) + '_' + fin.slice(k)
}

function deLucas(c: Camps, niveau: Niveau): FicheDeGrenouilles {
  const { b, n, k } = c
  return {
    id: `grenouilles-lucas-${b}-${n}-${k}`, moule: 'grenouilles', niveau, tiree: true,
    titre: `${majuscule(feminin(b))} ${b > 1 ? 'blanches' : 'blanche'}, ${feminin(n)} ${n > 1 ? 'noires' : 'noire'}`,
    source: 'Tirée par le programme, sur le modèle d’Édouard Lucas, Récréations mathématiques, 1883',
    recit: [
      `${majuscule(feminin(b + n + 1))} pierres en travers de la mare. ${majuscule(blanches(b))} à gauche, ${noires(n)} à droite, une pierre libre entre elles.`,
      'Chacune n’avance que vers l’autre bord : d’un pas sur la pierre libre, ou d’un saut par-dessus une seule grenouille de l’autre couleur.',
      `Fais passer ${lesBlanches(b)} à droite et ${lesNoires(n)} à gauche${k === n ? '' : `, en laissant libre la ${k === 0 ? 'première' : k === b + n ? 'dernière' : ORDINAUX[k]} pierre`}. Prends garde : aucune ne recule.`,
    ],
    regle: 'Touche une grenouille : elle avance d’un pas, ou saute une grenouille de l’autre couleur.',
    rang: '>'.repeat(b) + '_' + '<'.repeat(n), but: butDes(c),
  }
}

/**
 * Une fiche de Dudeney compte ses sauts, et sa limite est le plus court chemin, pas un saut de plus (`verifier` le veut) :
 * le tirage la fait d'abord sans limite pour le parcours, puis avec, le titre, la règle et le récit la disant.
 */
function deDudeney(c: Camps, niveau: Niveau, sauts?: number): FicheDeGrenouilles {
  const { b, n, k } = c
  const bond = c.bond ?? 1
  const depart = c.depart ?? 0
  const verres = majuscule(MOTS[b + n + 1]!)
  const ou = k === 0 ? 'et le premier verre libre' : k === b + n ? 'et le dernier verre libre' : k === n ? 'un verre libre entre elles' : `et le ${ORDINAUX[k]} verre libre`
  const debut = '>'.repeat(b) + '<'.repeat(n)
  const compte = sauts ? `${MOTS[sauts]} sauts` : ''
  return {
    id: `grenouilles-dudeney-${b}-${n}-${bond}-${depart}-${k}`, moule: 'grenouilles', niveau, tiree: true,
    titre: `${verres} verres${compte && `, ${compte}`}`,
    source: 'Tirée par le programme, sur le modèle de H. E. Dudeney, Amusements in Mathematics, 1917',
    recit: [
      depart === 0
        ? `${verres} verres retournés, en rang. Le premier est libre ; puis ${blanches(b)}, puis ${noires(n)}.`
        : depart === b
          ? `${verres} verres retournés, en rang : ${blanches(b)} à gauche, ${noires(n)} à droite, un verre libre entre elles.`
          : `${verres} verres retournés, en rang : ${blanches(b)}, puis ${noires(n)}, et le dernier verre libre.`,
      `Une grenouille passe sur le verre voisin, ou saute par-dessus ${bond === 1 ? 'une autre' : 'une ou deux autres'}, de n’importe quelle couleur, dans un sens comme dans l’autre.`,
      `Fais-les changer de côté : ${lesNoires(n)} à gauche, ${lesBlanches(b)} à droite, ${ou}.${compte && ` Tu as ${compte}.`}`,
    ],
    regle: `Touche une grenouille : elle va au verre libre, s’il est à ${MOTS[bond + 1]} verres au plus.${compte && ` ${majuscule(compte)}.`}`,
    rang: debut.slice(0, depart) + '_' + debut.slice(depart), but: butDes(c), libre: true, bond, verres: true,
    ...(sauts ? { limite: sauts, tropTard: `${majuscule(compte)}, et elles n’y sont pas. Elles retournent à leur verre.` } : {}),
  }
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
