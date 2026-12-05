// Les cadenas : une preuve. Un coffre fermé d'un cadenas à trois ou quatre
// molettes, et sur un papyrus les combinaisons qu'un voleur a essayées, avec ce
// que le cadenas en a dit — « 6 8 2 : un chiffre juste et bien placé », « 7 3 8 :
// rien de juste ». Une seule combinaison les respecte toutes. C'est l'énigme du
// cadenas qui a fait le tour des réseaux en 2023 (« 682 »), cousine du code
// (`code.ts`) à l'envers : ici, les réponses sont données, et l'on déduit.
//
// La combinaison est le secret : elle vit ici. Le téléphone reçoit les indices
// (`vue`) et la combinaison qu'il a essayée (`voir`). Trois essais pour descendre ;
// une combinaison fausse ne dit rien de la bonne — seulement un indice qu'elle
// contredit.
import { texteDIndice, type CadenasVu, type CadenasVue, type CoupDeCadenas, type IndiceDeCadenas } from '../../../../shared/puits/secrets/cadenas'
import { alea, melanger, parmi, type MouleASecret, type Niveau, type Verdict } from '../../../../shared/puits/socle'

export interface FicheDeCadenas extends CadenasVue {
  /** Le secret : la combinaison, des chiffres tous différents. */
  combinaison: number[]
}
export interface EtatDeCadenas { propose: number[] | null }

/** Ce que le cadenas répond d'une combinaison essayée : ses chiffres justes à leur place, et ailleurs. */
export function reponseDuCadenas(secret: readonly number[], tente: readonly number[]): { places: number; ailleurs: number } {
  let places = 0
  let ailleurs = 0
  tente.forEach((c, i) => {
    if (secret[i] === c) places++
    else if (secret.includes(c)) ailleurs++
  })
  return { places, ailleurs }
}

// Toutes les combinaisons à chiffres différents, par nombre de molettes : 720 à trois, 5 040 à quatre.
const TOUTES = new Map<number, number[][]>()
function toutes(n: number): number[][] {
  let l = TOUTES.get(n)
  if (!l) {
    l = []
    const pousse = (c: number[]) => {
      if (c.length === n) return void l!.push(c)
      for (let d = 0; d <= 9; d++) if (!c.includes(d)) pousse([...c, d])
    }
    pousse([])
    TOUTES.set(n, l)
  }
  return l
}
const tient = (c: readonly number[], i: IndiceDeCadenas) => {
  const r = reponseDuCadenas(c, i.tente)
  return r.places === i.places && r.ailleurs === i.ailleurs
}
/** Les combinaisons que tous ces indices laissent possibles. */
const possibles = (n: number, indices: readonly IndiceDeCadenas[]) => toutes(n).filter(c => indices.every(i => tient(c, i)))

/**
 * Les cadenas, niveau par niveau — un choix de produit : trois molettes puis quatre, des indices d'une seule sorte
 * (« bien placé », ou « mal placé ») puis des deux à la fois, et un « rien de juste » d'office aux niveaux 1 et 4 — c'est
 * par lui qu'on commence. Le tirage garde le moins d'indices qui suffisent : chacun sert.
 */
export const CADENAS_DU_NIVEAU: Readonly<Record<Niveau, { chiffres: 3 | 4; meles: boolean; rien: boolean; indices: readonly [number, number] }>> = {
  1: { chiffres: 3, meles: false, rien: true, indices: [3, 5] },
  2: { chiffres: 3, meles: false, rien: false, indices: [4, 6] },
  3: { chiffres: 3, meles: true, rien: false, indices: [4, 6] },
  4: { chiffres: 4, meles: false, rien: true, indices: [5, 7] },
  5: { chiffres: 4, meles: true, rien: false, indices: [5, 7] },
}
/** Combien de combinaisons le tirage essaie au plus, et combien de combinaisons essayées il passe en revue pour chacune. */
const CADENAS_ESSAYES = 30
const CANDIDATS = 400

const TITRES = ['Le coffre du pharaon', 'Le coffre du vizir', 'Le coffre de la reine', 'Le coffre des offrandes', 'Le coffre du scribe', 'Le coffre de l’embaumeur', 'Le coffret d’ébène', 'Le coffre sous le sable'] as const
const MOLETTES = ['', '', '', 'trois', 'quatre']

const enChiffres = (c: readonly number[]) => c.join(' ')
const liste = (mots: string[]) => (mots.length > 1 ? `${mots.slice(0, -1).join(', ')} et ${mots[mots.length - 1]}` : (mots[0] ?? ''))

export const cadenas: MouleASecret<FicheDeCadenas, EtatDeCadenas, CoupDeCadenas, CadenasVue, CadenasVu> = {
  cle: 'cadenas',
  nom: 'Les cadenas',
  socle: 'preuve',
  unite: ['essai', 'essais'],
  secrets: ['combinaison'],
  depart: () => ({ propose: null }),
  jouer(f, e, coup) {
    // Le coup vient d'un téléphone : rien ne dit qu'il a la forme d'un coup.
    const tente = typeof coup === 'object' && coup !== null ? (coup as Partial<CoupDeCadenas>).ouvre : undefined
    if (!Array.isArray(tente) || tente.length !== f.chiffres || !tente.every(d => typeof d === 'number' && Number.isInteger(d) && d >= 0 && d <= 9)) {
      return { refus: `Tourne les ${MOLETTES[f.chiffres] ?? f.chiffres} molettes, puis ouvre.` }
    }
    if (e.propose !== null) return { refus: 'Le coffre a déjà répondu.' }
    return { etat: { propose: [...tente] } }
  },
  fini(f, e) {
    if (!e.propose) return null
    if (e.propose.every((d, i) => d === f.combinaison[i])) return { gagne: true }
    // Ce qui ne tient pas, sans rien dire de la bonne : le premier indice que cette combinaison contredit.
    const faux = f.indices.find(i => !tient(e.propose!, i))
    return { perdu: faux ? `Le coffre reste fermé : avec ${enChiffres(e.propose)}, « ${enChiffres(faux.tente)} — ${texteDIndice(faux)} » ne tiendrait pas.` : 'Le coffre reste fermé.' }
  },
  verifier(f): Verdict<CoupDeCadenas> {
    const restent = possibles(f.chiffres, f.indices)
    if (restent.length !== 1) return { ok: false, note: `${restent.length} combinaisons respectent les indices` }
    if (restent[0]!.join() !== f.combinaison.join()) return { ok: false, note: 'la combinaison ne respecte pas les indices' }
    return { ok: true, coups: 1, solution: [{ ouvre: [...f.combinaison] }] }
  },
  // Champ par champ : un champ ajouté un jour à la fiche ne partira pas au téléphone sans qu'on l'y mette.
  vue: f => ({
    id: f.id, moule: 'cadenas', niveau: f.niveau, titre: f.titre, source: f.source, recit: f.recit, regle: f.regle,
    ...(f.tiree != null && { tiree: f.tiree }),
    essais: f.essais, chiffres: f.chiffres,
    indices: f.indices.map(i => ({ tente: [...i.tente], places: i.places, ailleurs: i.ailleurs })),
  }),
  voir: (_f, e) => ({ propose: e.propose && [...e.propose] }),
  // La combinaison, puis ce que chaque indice en voyait : ses chiffres justes, à leur place ou non.
  reveler(f) {
    const lignes = [`La combinaison était ${enChiffres(f.combinaison)}.`]
    for (const i of f.indices) {
      const bien = i.tente.filter((d, k) => f.combinaison[k] === d).map(String)
      const mal = i.tente.filter((d, k) => f.combinaison[k] !== d && f.combinaison.includes(d)).map(String)
      const dit = [bien.length ? `${liste(bien)} à ${bien.length > 1 ? 'leur' : 'sa'} place` : '', mal.length ? `${liste(mal)} ailleurs` : ''].filter(Boolean).join(', ')
      lignes.push(`${enChiffres(i.tente)} : ${dit || 'aucun de ses chiffres'}.`)
    }
    return lignes
  },
  /**
   * On tire la combinaison, puis des indices **faibles**, comme sur le papyrus d'origine — un chiffre bien placé au
   * plus, deux justes au plus —, pris au hasard tant qu'ils écartent quelque chose, jusqu'à ce qu'il n'en reste qu'une ;
   * enfin on retire, au hasard, ceux qui ne servent plus. Il en reste une seule, et chaque indice compte. Les plus
   * parlants (« deux chiffres bien placés ») faisaient des cadenas de deux lignes, ouverts d'un regard.
   */
  tirer(graine: number, niveau: Niveau): FicheDeCadenas {
    const hasard = alea(graine)
    const b = CADENAS_DU_NIVEAU[niveau] ?? CADENAS_DU_NIVEAU[3]
    const n = b.chiffres
    let repli: { combinaison: number[]; indices: IndiceDeCadenas[]; ecart: number } | null = null
    for (let essai = 0; essai < CADENAS_ESSAYES; essai++) {
      const combinaison = parmi(hasard, toutes(n))
      const indiceDe = (tente: number[]): IndiceDeCadenas => ({ tente, ...reponseDuCadenas(combinaison, tente) })
      const permis = (i: IndiceDeCadenas) => i.places <= 1 && i.places + i.ailleurs <= 2 && (b.meles || !i.places || !i.ailleurs)
      const candidats = melanger(hasard, toutes(n)).slice(0, CANDIDATS).map(indiceDe).filter(permis)
      const indices: IndiceDeCadenas[] = []
      if (b.rien) {
        const rien = candidats.find(i => !i.places && !i.ailleurs)
        if (rien) indices.push(rien)
      }
      let restent = possibles(n, indices)
      for (const i of candidats) {
        if (restent.length === 1) break
        if (indices.includes(i)) continue
        const reste = restent.filter(c => tient(c, i))
        if (reste.length < restent.length) { indices.push(i); restent = reste }
      }
      if (restent.length !== 1) continue
      // Le « rien de juste » d'office reste ; les autres s'en vont s'ils ne servent plus.
      for (const i of melanger(hasard, indices.slice(b.rien ? 1 : 0))) {
        const sans = indices.filter(x => x !== i)
        if (possibles(n, sans).length === 1) indices.splice(0, indices.length, ...sans)
      }
      const ecart = Math.max(0, b.indices[0] - indices.length) + Math.max(0, indices.length - b.indices[1])
      if (!repli || ecart < repli.ecart) repli = { combinaison, indices: melanger(hasard, indices), ecart }
      if (!ecart) break
    }
    const r = repli!
    return {
      id: `cadenas-${n}-${graine}-${niveau}`, moule: 'cadenas', niveau, tiree: true, essais: 3,
      titre: parmi(hasard, TITRES),
      source: 'Tirée par le programme, sur le modèle de l’énigme du cadenas (« 682 ») qui a fait le tour des réseaux en 2023',
      recit: [
        `Ce coffre ferme d’un cadenas à ${MOLETTES[n]} molettes, et ses chiffres sont tous différents.`,
        'Un voleur a essayé quelques combinaisons avant toi ; le cadenas lui a dit, chaque fois, combien de chiffres étaient justes, et s’ils étaient à leur place.',
        'Une seule combinaison respecte tout ce qu’il a dit. Ouvre le coffre.',
      ],
      regle: 'Chaque ligne dit ses chiffres justes, à leur place ou non. Tourne les molettes, puis ouvre.',
      chiffres: n,
      indices: r.indices,
      combinaison: r.combinaison,
    }
  },
}

/**
 * Les trois cadenas du Livre (le 5 décembre 2026 — le propriétaire : « que d'abord les gens finissent toutes les énigmes
 * dans l'original avant de pouvoir inventer » ; chaque genre a donc ses énigmes écrites). Choisies parmi ce que le
 * tirage invente — de soixante, celle dont le plus court est la médiane, aux niveaux 1, 2 et 3 —, puis **écrites en
 * dur** : une énigme écrite ne se refait jamais de `tirer`, qui changerait sous elle. Le serveur ne tend jamais une
 * graine qui les referait (`graineHorsDuLivre`, `core/puits.ts`). **Leur titre tient sur une ligne de l'en-tête**, à
 * côté de « 3 essais pour descendre » : sur deux, cinq indices faisaient défiler la salle de 10 px en 360 × 640, et les
 * outils passaient sous le Sphinx (« Le coffre du marchand », au rendu).
 */
export const CADENAS: readonly FicheDeCadenas[] = [
  {
    id: 'cadenas-batelier', moule: 'cadenas', niveau: 1,
    titre: 'Le coffre du batelier',
    source: 'Gardée au Livre, sur le modèle de l’énigme du cadenas (« 682 ») qui a fait le tour des réseaux en 2023',
    recit: [
      'Ce coffre ferme d’un cadenas à trois molettes, et ses chiffres sont tous différents.',
      'Un voleur a essayé quelques combinaisons avant toi ; le cadenas lui a dit, chaque fois, combien de chiffres étaient justes, et s’ils étaient à leur place.',
      'Une seule combinaison respecte tout ce qu’il a dit. Ouvre le coffre.',
    ],
    regle: 'Chaque ligne dit ses chiffres justes, à leur place ou non. Tourne les molettes, puis ouvre.',
    essais: 3,
    chiffres: 3,
    indices: [{ tente: [7, 8, 9], places: 0, ailleurs: 0 }, { tente: [4, 2, 8], places: 0, ailleurs: 0 }, { tente: [9, 6, 5], places: 0, ailleurs: 0 }, { tente: [1, 6, 5], places: 1, ailleurs: 0 }, { tente: [8, 6, 0], places: 0, ailleurs: 1 }],
    combinaison: [1, 0, 3],
  },
  {
    id: 'cadenas-scribe', moule: 'cadenas', niveau: 2,
    titre: 'Le coffre du scribe',
    source: 'Gardée au Livre, sur le modèle de l’énigme du cadenas (« 682 ») qui a fait le tour des réseaux en 2023',
    recit: [
      'Ce coffre ferme d’un cadenas à trois molettes, et ses chiffres sont tous différents.',
      'Un voleur a essayé quelques combinaisons avant toi ; le cadenas lui a dit, chaque fois, combien de chiffres étaient justes, et s’ils étaient à leur place.',
      'Une seule combinaison respecte tout ce qu’il a dit. Ouvre le coffre.',
    ],
    regle: 'Chaque ligne dit ses chiffres justes, à leur place ou non. Tourne les molettes, puis ouvre.',
    essais: 3,
    chiffres: 3,
    indices: [{ tente: [8, 5, 7], places: 0, ailleurs: 0 }, { tente: [2, 3, 1], places: 0, ailleurs: 1 }, { tente: [4, 9, 5], places: 0, ailleurs: 0 }, { tente: [3, 2, 9], places: 1, ailleurs: 0 }, { tente: [2, 8, 6], places: 0, ailleurs: 2 }],
    combinaison: [6, 2, 0],
  },
  {
    id: 'cadenas-vizir', moule: 'cadenas', niveau: 3,
    titre: 'Le coffre du vizir',
    source: 'Gardée au Livre, sur le modèle de l’énigme du cadenas (« 682 ») qui a fait le tour des réseaux en 2023',
    recit: [
      'Ce coffre ferme d’un cadenas à trois molettes, et ses chiffres sont tous différents.',
      'Un voleur a essayé quelques combinaisons avant toi ; le cadenas lui a dit, chaque fois, combien de chiffres étaient justes, et s’ils étaient à leur place.',
      'Une seule combinaison respecte tout ce qu’il a dit. Ouvre le coffre.',
    ],
    regle: 'Chaque ligne dit ses chiffres justes, à leur place ou non. Tourne les molettes, puis ouvre.',
    essais: 3,
    chiffres: 3,
    indices: [{ tente: [7, 6, 0], places: 0, ailleurs: 1 }, { tente: [4, 5, 7], places: 0, ailleurs: 0 }, { tente: [3, 8, 7], places: 1, ailleurs: 0 }, { tente: [9, 0, 5], places: 0, ailleurs: 1 }, { tente: [0, 7, 9], places: 0, ailleurs: 1 }],
    combinaison: [3, 9, 6],
  },
]
