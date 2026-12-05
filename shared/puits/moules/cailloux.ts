// Les cailloux : un duel. Un tas impair ; chacun son tour en prend un, deux ou
// trois, et quand le tas est vide c'est celui qui en tient un nombre impair qui
// gagne — pas celui qui a pris le dernier. Dudeney y joue sur une plage
// (Amusements in Mathematics, n° 392, 1917). Le Sphinx ne compte pas mieux que
// lui : il a lu toutes les fins de partie, une fois chacune — et depuis le
// 5 décembre 2026, aux petits niveaux, il lui arrive de ne pas s'en servir
// (`riposteDuSphinx`).
//
// La règle ne connaît que de vrais coups : `{ prend }` fait avancer celui à qui
// c'est le tour, que l'état dit (`aMoi`) — le joueur d'abord, puis la riposte du
// Sphinx, que `rejouer` enchaîne.
//
// Le moule en tire aussi sans fin : un tas plus ou moins gros, souvent une autre
// poignée que « un, deux ou trois » — un, trois ou quatre ; un, deux ou cinq —,
// et parfois un caillou déjà en main avant le premier coup. Chaque poignée a ses
// fins de partie, et un caillou en main change la parité qu'il faut viser : la
// recette de Dudeney n'y vaut plus, et c'est ce qui rend un tas tiré neuf, même
// à qui connaît la plage. Trois poignées seulement, comme les trois boutons du
// plateau, et toujours le 1 : sans lui, un caillou pourrait rester au tas sans
// que personne ne puisse plus le prendre.
import { alea, parmi, riposteDuSphinx, type Fiche, type Moule, type Niveau } from '../socle'

export interface FicheDeCailloux extends Fiche {
  moule: 'cailloux'
  /** Le tas du départ. Avec ce que chacun tient déjà, le compte est impair : sinon personne, ou tout le monde, gagnerait. */
  cailloux: number
  /** Ce qu'on peut prendre à chaque tour : trois nombres croissants, dont le premier est 1. Sans elles, un, deux ou trois. */
  prises?: readonly number[]
  /** Ce que chacun tient avant le premier coup, toi puis moi — le plateau le dessine dans chaque main. Sans lui, rien. */
  enMain?: readonly [number, number]
}
export interface EtatDeCailloux {
  reste: number
  /** Ce que tient le joueur, et ce que tient le Sphinx. */
  moi: number
  lui: number
  /** C'est au joueur de prendre (sinon au Sphinx). */
  aMoi: boolean
  /** Ce que le Sphinx vient de prendre, 0 si c'est le joueur qui vient de jouer. */
  dernier: number
}
export interface CoupDeCailloux { prend: number }

/** La poignée de Dudeney : celle des fiches écrites, et de toute fiche qui n'en dit pas d'autre. */
export const PRISES_DE_DUDENEY: readonly number[] = [1, 2, 3]
const prisesDe = (f: FicheDeCailloux): readonly number[] => f.prises ?? PRISES_DE_DUDENEY
/** Tous les cailloux de la partie, au tas et en main : c'est leur compte qui dit ce que l'autre tient. */
const totalDe = (f: FicheDeCailloux): number => f.cailloux + (f.enMain?.[0] ?? 0) + (f.enMain?.[1] ?? 0)

// `gagne(prises, n, r, p)` : celui qui doit jouer, qui tient un nombre de parité p devant r cailloux
// d'une partie qui en compte n, finira-t-il impair quoi que fasse l'autre ? Ce que tient l'autre se
// déduit : tout ce qui n'est ni au tas ni chez moi est chez lui. Chaque poignée a ses fins, d'où elle
// dans la clé.
const FINS = new Map<string, boolean>()
function gagne(prises: readonly number[], n: number, r: number, p: number): boolean {
  if (!r) return p === 1
  const cle = `${prises.join('-')}|${n & 1},${r},${p}`
  let v = FINS.get(cle)
  if (v === undefined) {
    const autre = (n - r - p) & 1
    v = prises.some(t => t <= r && !gagne(prises, n, r - t, autre))
    FINS.set(cle, v)
  }
  return v
}
/** Les prises après lesquelles l'adversaire, quoi qu'il fasse, finira pair. */
const prisesGagnantes = (prises: readonly number[], n: number, r: number, adversaire: number): number[] => prises.filter(t => t <= r && !gagne(prises, n, r - t, adversaire & 1))

/** Les premières prises permises, et celles qui gagnent : c'est leur part qui dit si un tas est fade ou retors. */
export function premieresPrises(f: FicheDeCailloux): { permises: number[]; gagnantes: number[] } {
  const prises = prisesDe(f)
  return { permises: prises.filter(t => t <= f.cailloux), gagnantes: prisesGagnantes(prises, totalDe(f), f.cailloux, f.enMain?.[1] ?? 0) }
}

const MOTS = ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize', 'dix-sept', 'dix-huit', 'dix-neuf', 'vingt', 'vingt et un', 'vingt-deux', 'vingt-trois', 'vingt-quatre', 'vingt-cinq', 'vingt-six', 'vingt-sept']
const enTete = (mot: string) => mot.charAt(0).toUpperCase() + mot.slice(1)
/** « un, deux ou trois » : la poignée dite comme le Sphinx la dit. */
const direLaPoignee = (prises: readonly number[]): string => `${prises.slice(0, -1).map(t => MOTS[t]).join(', ')} ou ${MOTS[prises[prises.length - 1]!]}`
/** « 4, 5, 12 ou 13 » : des nombres dits pour être comptés, en chiffres. */
const direLesNombres = (nombres: readonly number[]): string => (nombres.length > 1 ? `${nombres.slice(0, -1).join(', ')} ou ${nombres[nombres.length - 1]}` : String(nombres[0]))

export const cailloux: Moule<FicheDeCailloux, EtatDeCailloux, CoupDeCailloux> = {
  cle: 'cailloux',
  nom: 'Les cailloux',
  socle: 'duel',
  unite: ['partie', 'parties'],
  depart: f => ({ reste: f.cailloux, moi: f.enMain?.[0] ?? 0, lui: f.enMain?.[1] ?? 0, aMoi: true, dernier: 0 }),
  coups: (f, e) => prisesDe(f).filter(t => t <= e.reste).map(t => ({ prend: t })),
  jouer(f, e, coup) {
    const prises = prisesDe(f)
    const rienDAutre = `${enTete(direLaPoignee(prises))} cailloux : rien d’autre.`
    // Le coup vient d'un téléphone : n'importe quoi peut arriver à la place d'un objet.
    if (typeof coup !== 'object' || coup === null) return { refus: rienDAutre }
    const t = coup.prend
    if (!Number.isInteger(t) || !prises.includes(t)) return { refus: rienDAutre }
    if (t > e.reste) return { refus: e.reste > 1 ? `Il n’en reste que ${e.reste}.` : 'Il n’en reste qu’un.' }
    return {
      etat: {
        reste: e.reste - t,
        moi: e.moi + (e.aMoi ? t : 0),
        lui: e.lui + (e.aMoi ? 0 : t),
        aMoi: !e.aMoi,
        dernier: e.aMoi ? 0 : t,
      },
    }
  },
  // La défaite se dit d'abord d'un mot (« Perdu : », aux trois duels) : dans les seuls mots du genre — « c'est pair.
  // L'impair est dans ma patte » —, un joueur au lecteur d'écran ne savait plus s'il avait gagné (la tablée du
  // 5 décembre 2026). Deux lignes de la boîte au plus.
  fini: (_f, e) => (e.reste ? null : e.moi % 2 ? { gagne: true } : { perdu: `Perdu : tu en tiens ${e.moi}, c’est pair. L’impair est à moi.` }),
  riposte(f, e, hasard) {
    const prises = prisesDe(f)
    const bonnes = prisesGagnantes(prises, totalDe(f), e.reste, e.moi)
    return { prend: riposteDuSphinx(f, hasard, bonnes, prises.filter(t => t <= e.reste)) }
  },
  // Qui doit prendre finira-t-il impair ? Ce qu'il tient dit sa parité, le reste se déduit.
  peutGagner: (f, e) => gagne(prisesDe(f), totalDe(f), e.reste, (e.aMoi ? e.moi : e.lui) & 1),
  // Le Sphinx souffle une prise qui gagne, s'il en reste une : d'une position perdue, il n'a rien à dire.
  indice(f, e) {
    const bonne = prisesGagnantes(prisesDe(f), totalDe(f), e.reste, e.lui)[0]
    return bonne === undefined ? null : { prend: bonne }
  },
  // Un duel n'a pas de plus court chemin : ce qu'on vérifie, c'est que celui qui commence peut finir impair.
  verifier(f) {
    if (totalDe(f) % 2 === 0) return { ok: false, note: 'il faut un nombre impair de cailloux' }
    return gagne(prisesDe(f), totalDe(f), f.cailloux, f.enMain?.[0] ?? 0) ? { ok: true, note: 'qui commence peut gagner' } : { ok: false, note: 'qui commence perd toujours' }
  },
  // Tous les tas du niveau, puis un au hasard de la graine : la liste se dresse une fois par niveau, puis se garde.
  tirer: (graine, niveau) => parmi(alea(graine), tasDuNiveau(niveau)),
}

/* ------------------------------------------------------------------ */
/* Les tas tirés                                                       */
/* ------------------------------------------------------------------ */

/**
 * Ce qu'un tas tiré demande, niveau par niveau — un choix de produit, mesuré par les fins de partie : sa taille, la plus
 * grosse poignée permise, et la part des trois premières prises qui gagnent — deux sur trois au premier niveau, une
 * seule à partir du troisième, jamais les trois (un duel où tout gagne est fade). Les tailles ne se chevauchent pas :
 * un tas n'a qu'un niveau, et une partie en route se retrouve à son nom. Il s'arrête à vingt-sept cailloux, quatre
 * rangées dans un téléphone de 360 px.
 */
export const TAS_DU_NIVEAU: Record<Niveau, { cailloux: readonly [number, number]; plusGrosse: readonly [number, number]; gagnantes: readonly [number, number] }> = {
  1: { cailloux: [7, 11], plusGrosse: [3, 6], gagnantes: [2 / 3, 2 / 3] },
  2: { cailloux: [12, 15], plusGrosse: [3, 6], gagnantes: [1 / 3, 2 / 3] },
  3: { cailloux: [16, 19], plusGrosse: [3, 6], gagnantes: [1 / 3, 1 / 3] },
  4: { cailloux: [20, 23], plusGrosse: [4, 7], gagnantes: [1 / 3, 1 / 3] },
  5: { cailloux: [24, 27], plusGrosse: [5, 7], gagnantes: [1 / 3, 1 / 3] },
}
/** Ce qu'on peut tenir au départ : seule la parité compte, un caillou suffit à la changer. */
const EN_MAIN: readonly (readonly [number, number])[] = [[0, 0], [1, 0], [0, 1], [1, 1]]

const TAS = new Map<Niveau, FicheDeCailloux[]>()
function tasDuNiveau(niveau: Niveau): FicheDeCailloux[] {
  let tas = TAS.get(niveau)
  if (tas) return tas
  const { cailloux: [petit, gros], plusGrosse: [moins, plus], gagnantes: [rares, nombreuses] } = TAS_DU_NIVEAU[niveau]
  tas = []
  for (let n = petit; n <= gros; n++) {
    for (const enMain of EN_MAIN) {
      if ((n + enMain[0] + enMain[1]) % 2 === 0) continue
      for (let b = moins; b <= plus; b++) {
        for (let a = 2; a < b; a++) {
          const prises = [1, a, b]
          // Un tas écrit ne se retire pas : il a son nom, et le puits le propose déjà tel quel.
          if (prises.join() === PRISES_DE_DUDENEY.join() && !enMain[0] && !enMain[1] && CAILLOUX.some(f => f.cailloux === n)) continue
          const f = tire(n, prises, enMain, niveau)
          const { permises, gagnantes } = premieresPrises(f)
          const part = gagnantes.length / permises.length
          // À la virgule flottante près : deux tiers comptés ne valent pas toujours les `2 / 3` écrits au barème.
          if (gagnantes.length && part >= rares - 1e-9 && part <= nombreuses + 1e-9) tas.push({ ...f, explication: explicationDe(f) })
        }
      }
    }
  }
  TAS.set(niveau, tas)
  return tas
}

const tire = (n: number, prises: readonly number[], enMain: readonly [number, number], niveau: Niveau): FicheDeCailloux => {
  const dudeney = prises.join() === PRISES_DE_DUDENEY.join()
  const poignee = direLaPoignee(prises)
  const [moi, lui] = enMain
  const tas = enTete(MOTS[n]!)
  // Un titre court, sur une ligne de l'en-tête : au plus gros tas, une ligne de plus le ferait défiler. La poignée se lit
  // juste dessous, dans la règle.
  const titre = moi && lui ? `${tas}, et un chacun` : moi ? `${tas}, et un cadeau` : lui ? `${tas}, et un pour moi` : dudeney ? `Les ${MOTS[n]} cailloux` : `${tas} cailloux`
  const avant = moi && lui ? `${tas} cailloux au tas, et un dans chaque main pour commencer.`
    : moi ? `${tas} cailloux au tas, et un dans ta main : je te l’offre. Méfie-toi de mes cadeaux.`
    : lui ? `${tas} cailloux au tas, et un dans ma patte, que je garde.`
    : `${tas} cailloux entre nous deux.`
  return {
    id: ['cailloux', n, ...prises, ...(moi || lui ? enMain : [])].join('-'), moule: 'cailloux', niveau, tiree: true,
    titre,
    source: 'Tirée par le programme, sur le modèle de H. E. Dudeney, « The Pebble Game » (1917)',
    recit: [
      avant,
      dudeney ? 'Chacun son tour, on en prend un, deux ou trois.' : `Chacun son tour, on en prend ${poignee} : ni plus, ni moins, ni entre.`,
      moi || lui ? 'Quand le tas est vide, celui qui en tient un nombre impair — ceux du départ comptent — a gagné. Tu commences.' : 'Quand il n’en reste plus, celui qui en tient un nombre impair a gagné. Tu commences.',
    ],
    regle: `${enTete(poignee)} par tour. À la fin, qui en tient un nombre impair gagne.`,
    cailloux: n, prises,
    ...(moi || lui ? { enMain } : {}),
  }
}

/**
 * La recette en mots, pour la langue au chat — celle de Dudeney, refaite pour chaque tas : selon ce qu'on tient après son
 * coup, les tas qu'il faut me laisser. Le calcul la retrouve ; personne ne la devine sur une poignée neuve.
 */
function explicationDe(f: FicheDeCailloux): readonly string[] {
  const prises = prisesDe(f)
  const n = totalDe(f)
  const premiere = premieresPrises(f).gagnantes[0]!
  // Les tas à me laisser quand on tient un nombre de parité `p` : ceux où, devant moi qui tiens le reste, je ne peux plus
  // finir impair. Le tas vide n'y est pas : le laisser en tenant l'impair, c'est déjà gagné.
  const aLaisser = (p: number) => Array.from({ length: f.cailloux - 1 }, (_, k) => k + 1).filter(r => !gagne(prises, n, r, (n - r - p) & 1))
  const pair = aLaisser(0)
  const impair = aLaisser(1)
  return [
    `Commence par en prendre ${premiere === 1 ? 'un seul' : MOTS[premiere]}. Ensuite, après chacun de tes coups, compte ce que tu tiens${f.enMain?.[0] ? ', mon cadeau compris' : ''}.`,
    [pair.length ? `Un nombre pair ? Laisse-moi ${direLesNombres(pair)} cailloux.` : '', impair.length ? `Un nombre impair ? Laisse-m’en ${direLesNombres(impair)}.` : ''].filter(Boolean).join(' '),
    'Tu le peux à chaque tour — et le tas se vide en te laissant l’impair.',
  ].filter(Boolean)
}

/* ------------------------------------------------------------------ */
/* Les tas écrits                                                      */
/* ------------------------------------------------------------------ */

// La règle de Dudeney, que le calcul retrouve : huit cailloux de plus ne changent rien à la partie.
const fiche = (n: number, niveau: 2 | 3 | 4, titre: string, recit: string[]): FicheDeCailloux => ({
  id: 'cailloux-' + n, moule: 'cailloux', niveau, titre,
  source: 'H. E. Dudeney, Amusements in Mathematics, n° 392, « The Pebble Game », 1917',
  recit: [...recit, 'Chacun son tour, on en prend un, deux ou trois.', 'Quand il n’en reste plus, celui qui en tient un nombre impair a gagné. Tu commences.'],
  regle: 'Un, deux ou trois par tour. À la fin, qui en tient un nombre impair gagne.',
  cailloux: n,
  explication: [
    `Commence par en prendre ${['', 'un seul', 'deux', 'trois'][prisesGagnantes(PRISES_DE_DUDENEY, n, n, 0)[0]!]}. Ensuite, après chacun de tes coups, compte ce que tu tiens.`,
    'Un nombre pair ? Laisse-moi 4, 5, 12 ou 13 cailloux. Un nombre impair ? Laisse-m’en 1, 8 ou 9.',
    'Tu le peux à chaque tour — et le tas se vide en te laissant l’impair.',
  ],
})

export const CAILLOUX: readonly FicheDeCailloux[] = [
  fiche(7, 2, 'Les sept cailloux', ['Sept cailloux entre nous deux.']),
  fiche(11, 3, 'Les onze cailloux', ['Onze cailloux, cette fois.']),
  fiche(15, 4, 'Le jeu des cailloux', ['Quinze cailloux sur le sable, comme sur la plage où ce jeu s’est joué.']),
]
