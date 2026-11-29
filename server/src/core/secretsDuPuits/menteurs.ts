// Les menteurs : quelqu'un a fait quelque chose, chacun parle, et une loi dit
// comment ils mentent — « chacun dit une vérité et un mensonge », « un seul dit
// vrai », « un seul ment ». Dudeney en sème dans ses recueils, Smullyan en fait
// des livres entiers (Quel est le titre de ce livre ?, 1978). On ne les résout
// pas en écoutant : on suppose chacun coupable, tour à tour, et on regarde la
// loi craquer.
//
// Le coupable est le secret : il vit ici, au serveur. Le téléphone ne reçoit que
// les suspects et ce qu'ils disent (`vue`), et l'accusation qu'il a portée (`voir`).
// On accuse d'un toucher, et `essais` vaut 1 : à trois ou quatre suspects, un
// second essai serait déjà la réponse.
import { alea, melanger, parmi, type MouleASecret, type Niveau, type Verdict } from '../../../../shared/puits/socle'
import {
  LOIS_DES_MENTEURS, type CoupDeMenteurs, type LoiDesMenteurs, type MenteursVu, type MenteursVue, type ParoleDeMenteur,
} from '../../../../shared/puits/secrets/menteurs'

export interface FicheDeMenteurs extends MenteursVue {
  /** Le secret : l'index du coupable. */
  coupable: number
  explication: readonly string[]
}
export interface EtatDeMenteurs { accuse: number | null }

const liste = (noms: string[]) => (noms.length > 1 ? `${noms.slice(0, -1).join(', ')} et ${noms[noms.length - 1]}` : (noms[0] ?? ''))
// Ce que vaut une phrase qui parle du coupable ; « X ment » se juge à part, sur ce que vaut X.
const vraie = (d: ParoleDeMenteur, c: number): boolean => (d.nie !== undefined ? c !== d.nie : c === d.accuse)

type Donnee = Pick<FicheDeMenteurs, 'gens' | 'loi' | 'paroles'>

/* Tous les mondes sans contradiction, sous la loi : un coupable et, quand chacun n'a qu'une
   phrase, qui dit vrai. On essaie chaque partage des vérités plutôt que de suivre les « X ment »
   de proche en proche : deux qui s'accusent l'un l'autre de mentir font une boucle, et une
   fiche écrite à la main pourrait en porter une. */
function mondes(f: Donnee): { c: number }[] {
  const n = f.gens.length
  const r: { c: number }[] = []
  for (let c = 0; c < n; c++) {
    if (f.loi === 'mixte') {
      if (f.paroles.every(p => p.length === 2 && p.every(d => d.ment === undefined) && vraie(p[0]!, c) !== vraie(p[1]!, c))) r.push({ c })
      continue
    }
    for (let m = 0; m < 1 << n; m++) {
      const vrai = (i: number) => !!((m >> i) & 1)
      const vrais = f.gens.filter((_, i) => vrai(i)).length
      if (vrais !== (f.loi === 'un-vrai' ? 1 : n - 1)) continue
      if (f.paroles.every((p, i) => vrai(i) === (p[0]!.ment !== undefined ? !vrai(p[0]!.ment) : vraie(p[0]!, c)))) r.push({ c })
    }
  }
  return r
}
// Qui dirait vrai si `c` était coupable — hors de toute loi : c'est ce qu'on raconte pour l'écarter.
// Ne vaut que sans boucle : au tirage, « X ment » remonte toujours vers quelqu'un qui finit par parler du coupable.
function verites(f: Donnee, c: number): boolean[] {
  const v: (boolean | undefined)[] = []
  const de = (i: number): boolean => {
    const cache = v[i]
    if (cache !== undefined) return cache
    const d = f.paroles[i]![0]!
    return (v[i] = d.ment !== undefined ? !de(d.ment) : vraie(d, c))
  }
  return f.gens.map((_, i) => de(i))
}

/* Une seule déclaration suffit-elle à conclure ? Alors il n'y a pas d'énigme, juste une lecture.
   Sous « une vérité et un mensonge », c'est quelqu'un dont les deux phrases ne laissent qu'un
   coupable (« pas moi », « c'est Ouni » : à trois, c'est forcément le troisième). Sous les deux
   autres lois, c'est une phrase dite deux fois : deux qui disent la même chose disent vrai si un
   seul ment, et faux si un seul dit vrai — on écarte donc toute redite. */
function tropSimple(f: Donnee): boolean {
  const n = f.gens.length
  if (f.loi === 'mixte') return f.paroles.some(p => f.gens.filter((_, c) => vraie(p[0]!, c) !== vraie(p[1]!, c)).length === 1)
  return new Set(f.paroles.map(p => JSON.stringify(p[0]))).size < n
}

function expliquer(f: Donnee & { coupable: number }): string[] {
  const n = f.gens.length
  const lignes: string[] = []
  for (let c = 0; c < n; c++) {
    if (c === f.coupable) continue
    let suite: string
    if (f.loi === 'mixte') {
      const i = f.paroles.findIndex(p => vraie(p[0]!, c) === vraie(p[1]!, c))
      suite = vraie(f.paroles[i]![0]!, c) ? `${f.gens[i]} dirait deux vérités.` : `${f.gens[i]} mentirait deux fois.`
    } else {
      const v = verites(f, c)
      const eux = f.gens.filter((_, i) => v[i] === (f.loi === 'un-vrai'))
      const verbe = f.loi === 'un-vrai' ? ['dirait vrai', 'diraient vrai'] : ['mentirait', 'mentiraient']
      suite = eux.length ? `${liste(eux)} ${verbe[1]} ensemble.` : `plus personne ne ${verbe[0]}.`
    }
    lignes.push(`Suppose ${f.gens[c]} coupable : ${suite} Impossible.`)
  }
  const v = f.loi === 'mixte' ? null : verites(f, f.coupable)
  const seul = v && f.gens[v.findIndex(x => x === (f.loi === 'un-vrai'))]
  lignes.push(`Reste ${f.gens[f.coupable]} : ${f.loi === 'mixte' ? 'chacun dit alors une vérité et un mensonge.' : `${seul} ${f.loi === 'un-vrai' ? 'dit vrai' : 'ment'}, et personne d’autre.`}`)
  return lignes
}

// Des prénoms de l'Égypte ancienne, jamais un nom de dieu : on n'accuse pas Thot d'avoir bu la bière.
const NOMS = ['Khéti', 'Ouni', 'Néferet', 'Iry', 'Méryt', 'Hori']
const MEFAITS = [
  { titre: 'Les figues du temple', fait: 'a mangé les figues du temple', question: 'Qui a mangé les figues ?' },
  { titre: 'La jarre brisée', fait: 'a brisé la jarre d’huile', question: 'Qui a brisé la jarre ?' },
  { titre: 'L’âne du meunier', fait: 'a détaché l’âne du meunier', question: 'Qui a détaché l’âne ?' },
  { titre: 'La bière du scribe', fait: 'a bu la bière du scribe', question: 'Qui a bu la bière ?' },
  { titre: 'La lampe du sanctuaire', fait: 'a soufflé la lampe du sanctuaire', question: 'Qui a soufflé la lampe ?' },
  { titre: 'Le miel de la reine', fait: 'a goûté au miel de la reine', question: 'Qui a goûté au miel ?' },
]
// Ce que chaque profondeur ose : la loi, et combien de suspects disent « X ment » plutôt que de parler du coupable.
const NIVEAUX: readonly (readonly (readonly [LoiDesMenteurs, number])[])[] = [
  [['un-ment', 0]],
  [['un-vrai', 0]],
  [['mixte', 0], ['un-vrai', 1], ['un-ment', 1]],
  [['mixte', 0], ['un-vrai', 0], ['un-ment', 0]],
  [['mixte', 0], ['un-vrai', 2], ['un-ment', 2]],
]

export const menteurs: MouleASecret<FicheDeMenteurs, EtatDeMenteurs, CoupDeMenteurs, MenteursVue, MenteursVu> = {
  cle: 'menteurs',
  nom: 'Les menteurs',
  socle: 'preuve',
  unite: ['accusation', 'accusations'],
  secrets: ['coupable'],
  depart: () => ({ accuse: null }),
  coups: f => f.gens.map((_, i) => ({ accuse: i })),
  jouer(f, e, coup) {
    // Le coup vient d'un téléphone : rien ne dit qu'il a la forme d'un coup.
    const i = typeof coup === 'object' && coup !== null ? (coup as Partial<CoupDeMenteurs>).accuse : undefined
    if (typeof i !== 'number' || !Number.isInteger(i) || i < 0 || i >= f.gens.length) return { refus: 'Touche l’un des suspects.' }
    if (e.accuse !== null) return { refus: 'Tu as déjà accusé.' }
    return { etat: { accuse: i } }
  },
  fini: (f, e) => (e.accuse === null ? null : e.accuse === f.coupable ? { gagne: true } : { perdu: `Ce n’était pas ${f.gens[e.accuse]}.` }),
  // La preuve : on suppose chacun coupable, et un seul tient debout sous la loi.
  verifier(f): Verdict<CoupDeMenteurs> {
    if (!(f.loi in LOIS_DES_MENTEURS)) return { ok: false, note: 'loi inconnue' }
    const coupables = [...new Set(mondes(f).map(m => m.c))]
    if (coupables.length !== 1) return { ok: false, note: coupables.length ? `${coupables.length} coupables possibles` : 'aucun coupable possible' }
    if (coupables[0] !== f.coupable) return { ok: false, note: 'le seul coupable possible n’est pas celui de la fiche' }
    if (tropSimple(f)) return { ok: false, note: 'une seule déclaration suffit à conclure' }
    return { ok: true, coups: 1, solution: [{ accuse: f.coupable }], note: 'une seule réponse' }
  },
  // Champ par champ : un champ ajouté un jour à la fiche ne partira pas au téléphone sans qu'on l'y mette.
  vue: f => ({
    id: f.id, moule: 'menteurs', niveau: f.niveau, titre: f.titre, source: f.source, recit: f.recit, regle: f.regle,
    essais: f.essais, coupsMax: f.coupsMax,
    gens: [...f.gens], loi: f.loi, paroles: f.paroles, question: f.question,
  }),
  voir: (_f, e) => ({ accuse: e.accuse }),
  reveler: f => [`Le coupable était ${f.gens[f.coupable]}.`, ...f.explication],
  // On tire des déclarations jusqu'à ce qu'un seul coupable tienne debout — et qu'aucune ne le livre à elle seule.
  tirer(graine, niveau) {
    const hasard = alea(graine)
    const rang = Math.min(5, Math.max(1, niveau)) as Niveau
    const n = rang <= 3 ? 3 : 4
    const [loi, ments] = parmi(hasard, NIVEAUX[rang - 1]!)
    const gens = melanger(hasard, NOMS).slice(0, n)
    const mefait = parmi(hasard, MEFAITS)
    const indices = gens.map((_, i) => i)
    const autre = (...sauf: number[]) => parmi(hasard, indices.filter(i => !sauf.includes(i)))
    const parole = (i: number, sauf: number[] = []): ParoleDeMenteur => {
      const j = parmi(hasard, indices.filter(k => !sauf.includes(k)))
      return j === i || hasard() < 0.5 ? { nie: j } : { accuse: j }
    }
    for (let essai = 0; essai < 5000; essai++) {
      let paroles: ParoleDeMenteur[][]
      if (loi === 'mixte') {
        // Deux phrases sur deux personnes : sur la même, elles ne diraient qu'une chose, ou se contrediraient.
        paroles = gens.map((_, i) => { const a = parole(i); return [a, parole(i, [(a.nie ?? a.accuse)!])] })
      } else {
        paroles = gens.map((_, i) => [parole(i)])
        // « X ment » ne vise jamais quelqu'un qui l'a dit avant lui : pas de boucle, donc une seule lecture.
        // (Deux « X ment » sur deux suspects qui parlent du coupable ne tiennent sous aucune loi : il faut la chaîne.)
        const quiLeDit = melanger(hasard, indices).slice(0, ments)
        quiLeDit.forEach((i, k) => { paroles[i] = [{ ment: autre(...quiLeDit.slice(0, k + 1)) }] })
      }
      const donnee: Donnee = { gens, loi, paroles }
      const m = mondes(donnee)
      if (m.length !== 1 || tropSimple(donnee)) continue
      const coupable = m[0]!.c
      return {
        id: `menteurs-${rang}-${graine}`, moule: 'menteurs', niveau: rang, tiree: true, essais: 1,
        titre: mefait.titre,
        source: 'Tirée par le programme, sur le modèle des énigmes de menteurs (Henry Dudeney ; Raymond Smullyan)',
        recit: [
          `Quelqu’un ${mefait.fait}.`,
          `Ils sont ${n === 3 ? 'trois' : 'quatre'} à s’en défendre, et je les ai tous entendus.`,
          loi === 'mixte' ? 'Mais chacun d’eux dit une vérité et un mensonge.' : loi === 'un-vrai' ? `Mais un seul des ${n === 3 ? 'trois' : 'quatre'} dit vrai.` : `Mais un seul des ${n === 3 ? 'trois' : 'quatre'} ment.`,
        ],
        regle: `${LOIS_DES_MENTEURS[loi]} Touche le coupable.`,
        question: mefait.question,
        gens, loi, paroles, coupable,
        explication: expliquer({ ...donnee, coupable }),
      }
    }
    throw new Error('aucun tirage ne donne un seul coupable')
  },
}

/* ------------------------------------------------------------------ */

// Deux tirages gardés tels quels pour l'atelier : une loi par fiche, pour qu'on voie deux façons de mentir.
const garder = (id: string, graine: number, niveau: Niveau): FicheDeMenteurs => {
  const { tiree: _tiree, ...f } = menteurs.tirer!(graine, niveau)
  return { ...f, id }
}
export const MENTEURS: readonly FicheDeMenteurs[] = [garder('menteurs-a', 7, 2), garder('menteurs-b', 19, 4)]
