// La balance de Maât : une preuve. Des balances en équilibre, chargées de
// scarabées, de croix ansées, de plumes, d'yeux oudjat et de lotus, et de poids
// de pierre comptés en debens — l'unité de poids de l'Égypte ancienne. Chaque
// sorte d'objet pèse un nombre entier de debens, toujours le même : combien pèse
// ce qu'on demande ? Ce sont les « équations de fruits » qui courent les réseaux
// depuis 2016, posées sur la balance où l'on pesait le cœur des morts contre la
// plume de Maât.
//
// Les poids sont le secret : ils vivent ici. Le téléphone reçoit les pesées et la
// question (`vue`), et le poids qu'il a proposé (`voir`). Trois essais pour
// descendre ; une réponse fausse ne dit rien de la bonne.
import { NOMS_DES_OBJETS, OBJETS_DE_LA_BALANCE, objetsEnMots, plateauEnMots, type BalanceVu, type BalanceVue, type CoupDeBalance, type Pesee, type PlateauDeLaBalance } from '../../../../shared/puits/secrets/balance'
import { alea, entier, melanger, parmi, type MouleASecret, type Niveau, type Verdict } from '../../../../shared/puits/socle'

export interface FicheDeBalance extends BalanceVue {
  /** Le secret : le poids de chaque objet, en debens. */
  poids: number[]
}
export interface EtatDeBalance { propose: number | null }

const poidsDe = (poids: readonly number[], p: PlateauDeLaBalance) => p.objets.reduce((s, r) => s + poids[r]!, 0) + p.debens
const debens = (n: number) => `${n} deben${n > 1 ? 's' : ''}`
/** Ce qu'une pesée dit de chaque sorte d'objet : ses objets de gauche moins ceux de droite. */
const vecteur = (k: number, p: Pesee) => Array.from({ length: k }, (_, s) => p.gauche.objets.filter(r => r === s).length - p.droite.objets.filter(r => r === s).length)
/**
 * Une question qu'une seule pesée tranche — « deux scarabées pèsent 6 », et l'on demande le scarabée ; ou la question
 * posée telle quelle sur un plateau — se lit d'un regard : son lot est un multiple de ce que dit la pesée.
 */
function luDUnRegard(k: number, pesees: readonly Pesee[], question: readonly number[]): boolean {
  const q = Array.from({ length: k }, (_, s) => question.filter(r => r === s).length)
  return pesees.some(p => {
    const a = vecteur(k, p)
    const s = a.findIndex(x => x !== 0)
    if (s < 0) return false
    const lambda = q[s]! / a[s]!
    return a.every((x, i) => Math.abs(q[i]! - lambda * x) < 1e-9)
  })
}
const reponseDe = (f: Pick<FicheDeBalance, 'poids' | 'question'>) => f.question.reduce((s, r) => s + f.poids[r]!, 0)

/**
 * Le rang du système des pesées : chaque pesée est une équation (ses objets de gauche moins ceux de droite valent ses
 * debens de droite moins ceux de gauche). Au rang plein, les poids n'ont qu'une valeur — celle qu'on a tirée.
 */
function rang(k: number, pesees: readonly Pesee[]): number {
  const m = pesees.map(p => vecteur(k, p))
  let r = 0
  for (let c = 0; c < k && r < m.length; c++) {
    const pivot = m.findIndex((ligne, i) => i >= r && Math.abs(ligne[c]!) > 1e-9)
    if (pivot < 0) continue
    ;[m[r], m[pivot]] = [m[pivot]!, m[r]!]
    for (let i = 0; i < m.length; i++) {
      if (i === r) continue
      const q = m[i]![c]! / m[r]![c]!
      for (let j = 0; j < k; j++) m[i]![j]! -= q * m[r]![j]!
    }
    r++
  }
  return r
}

/**
 * La lecture de proche en proche, comme on la fait au crayon : une pesée où il ne reste qu'une sorte d'objet inconnue
 * la donne. Rend l'ordre des trouvailles — la pesée, l'objet —, et si tout s'y lit ainsi.
 */
function deProcheEnProche(k: number, pesees: readonly Pesee[]): { suite: { pesee: number; objet: number }[]; tout: boolean } {
  const connus = new Set<number>()
  const suite: { pesee: number; objet: number }[] = []
  for (let avance = true; avance && connus.size < k;) {
    avance = false
    pesees.forEach((p, i) => {
      const inconnus = new Set([...p.gauche.objets, ...p.droite.objets].filter(r => !connus.has(r)))
      // Un objet qui figure autant à gauche qu'à droite s'annule : il ne compte pas comme inconnu.
      for (const r of [...inconnus]) if (p.gauche.objets.filter(x => x === r).length === p.droite.objets.filter(x => x === r).length) inconnus.delete(r)
      if (inconnus.size !== 1) return
      const [r] = [...inconnus] as [number]
      connus.add(r)
      suite.push({ pesee: i, objet: r })
      avance = true
    })
  }
  return { suite, tout: connus.size === k }
}

/**
 * Les balances, niveau par niveau — un choix de produit : combien de sortes d'objets et de pesées, le poids le plus
 * lourd, des objets des deux côtés ou non, et si tout se lit de proche en proche — au fond, il faut retrancher une
 * pesée d'une autre. On demande le poids d'un objet, puis d'un lot.
 */
export const BALANCES_DU_NIVEAU: Readonly<Record<Niveau, { objets: number; pesees: number; poidsMax: number; deuxCotes: boolean; procheEnProche: boolean; question: number }>> = {
  1: { objets: 2, pesees: 2, poidsMax: 6, deuxCotes: false, procheEnProche: true, question: 1 },
  2: { objets: 3, pesees: 3, poidsMax: 8, deuxCotes: false, procheEnProche: true, question: 1 },
  3: { objets: 3, pesees: 3, poidsMax: 9, deuxCotes: true, procheEnProche: true, question: 2 },
  4: { objets: 4, pesees: 4, poidsMax: 12, deuxCotes: true, procheEnProche: true, question: 2 },
  5: { objets: 4, pesees: 4, poidsMax: 12, deuxCotes: true, procheEnProche: false, question: 3 },
}
/** Quatre objets au plus sur un plateau, et ses poids de pierre : un plateau tient sur la moitié d'un téléphone. */
const OBJETS_PAR_PLATEAU = 4
const BALANCES_ESSAYEES = 400

const TITRES = ['La balance de Maât', 'La pesée du cœur', 'Les poids du scribe', 'La balance du marché', 'Le juste poids', 'La balance du temple', 'Les offrandes pesées', 'La plume et le scarabée'] as const

export const balance: MouleASecret<FicheDeBalance, EtatDeBalance, CoupDeBalance, BalanceVue, BalanceVu> = {
  cle: 'balance',
  nom: 'La balance',
  socle: 'preuve',
  unite: ['pesée', 'pesées'],
  secrets: ['poids'],
  depart: () => ({ propose: null }),
  jouer(_f, e, coup) {
    // Le coup vient d'un téléphone : rien ne dit qu'il a la forme d'un coup.
    const n = typeof coup === 'object' && coup !== null ? (coup as Partial<CoupDeBalance>).pese : undefined
    if (typeof n !== 'number' || !Number.isInteger(n) || n < 0 || n > 999) return { refus: 'Écris un poids en debens : un nombre entier.' }
    if (e.propose !== null) return { refus: 'La balance a déjà répondu.' }
    return { etat: { propose: n } }
  },
  fini(f, e) {
    if (e.propose === null) return null
    return e.propose === reponseDe(f) ? { gagne: true } : { perdu: `La balance penche : ce n’est pas ${debens(e.propose)}.` }
  },
  verifier(f): Verdict<CoupDeBalance> {
    if (rang(f.objets.length, f.pesees) !== f.objets.length) return { ok: false, note: 'les pesées ne disent pas tous les poids' }
    if (!f.pesees.every(p => poidsDe(f.poids, p.gauche) === poidsDe(f.poids, p.droite))) return { ok: false, note: 'une pesée penche' }
    return { ok: true, coups: 1, solution: [{ pese: reponseDe(f) }] }
  },
  // Champ par champ : un champ ajouté un jour à la fiche ne partira pas au téléphone sans qu'on l'y mette.
  vue: f => ({
    id: f.id, moule: 'balance', niveau: f.niveau, titre: f.titre, source: f.source, recit: f.recit, regle: f.regle,
    ...(f.tiree != null && { tiree: f.tiree }),
    essais: f.essais,
    objets: [...f.objets],
    pesees: f.pesees.map(p => ({ gauche: { objets: [...p.gauche.objets], debens: p.gauche.debens }, droite: { objets: [...p.droite.objets], debens: p.droite.debens } })),
    question: [...f.question],
  }),
  voir: (_f, e) => ({ propose: e.propose }),
  // Les trouvailles de proche en proche, puis le compte de la question.
  reveler(f) {
    const k = f.objets.length
    const lignes: string[] = []
    const { suite, tout } = deProcheEnProche(k, f.pesees)
    if (tout) {
      for (const { pesee, objet } of suite.slice(0, 4)) {
        const p = f.pesees[pesee]!
        lignes.push(`Balance ${pesee + 1} : à gauche ${plateauEnMots(f, p.gauche)}, à droite ${plateauEnMots(f, p.droite)} ; ${NOMS_DES_OBJETS[f.objets[objet]!].le} pèse donc ${debens(f.poids[objet]!)}.`)
      }
    } else {
      lignes.push('Aucune balance ne se lit seule : en retranchant l’une d’une autre, une sorte d’objet disparaît, et l’on avance de proche en proche.')
      lignes.push(`${f.objets.map((o, r) => `${NOMS_DES_OBJETS[o].le} pèse ${f.poids[r]}`).join(', ')}.`.replace(/^./, c => c.toUpperCase()))
    }
    const calcul = f.question.map(r => f.poids[r]).join(' + ')
    lignes.push(`${objetsEnMots(f, f.question).replace(/^./, c => c.toUpperCase())} : ${f.question.length > 1 ? `${calcul} = ` : ''}${debens(reponseDe(f))}.`)
    return lignes
  },
  /**
   * On tire les poids, puis des pesées en équilibre — les objets d'un côté, parfois des deux, et les debens qui
   * manquent du côté léger —, jusqu'à ce qu'elles disent tous les poids (le rang plein), et qu'elles se lisent de proche
   * en proche, ou non, comme le niveau le veut. Une pesée qui donne un objet d'un coup (« un scarabée pèse 4 ») ne
   * sert qu'au premier niveau.
   */
  tirer(graine: number, niveau: Niveau): FicheDeBalance {
    const hasard = alea(graine)
    const b = BALANCES_DU_NIVEAU[niveau] ?? BALANCES_DU_NIVEAU[3]
    const k = b.objets
    const objets = melanger(hasard, OBJETS_DE_LA_BALANCE).slice(0, k)
    let garde: { poids: number[]; pesees: Pesee[]; question: number[] } | null = null
    for (let essai = 0; essai < BALANCES_ESSAYEES && !garde; essai++) {
      const poids = melanger(hasard, Array.from({ length: b.poidsMax }, (_, i) => i + 1)).slice(0, k)
      const lot = (min: number, max: number) => Array.from({ length: entier(hasard, min, max) }, () => entier(hasard, 0, k - 1)).sort((x, y) => x - y)
      const pesees: Pesee[] = []
      for (let n = 0; n < 40 && pesees.length < b.pesees; n++) {
        let gauche = lot(1, OBJETS_PAR_PLATEAU)
        let droite = b.deuxCotes && hasard() < 0.5 ? lot(1, 2) : []
        // Un même objet des deux côtés ne pèse rien : on l'ôte des deux.
        for (const r of [...droite]) {
          const i = gauche.indexOf(r)
          if (i >= 0) { gauche.splice(i, 1); droite.splice(droite.indexOf(r), 1) }
        }
        if (!gauche.length) continue
        let ecart = gauche.reduce((s, r) => s + poids[r]!, 0) - droite.reduce((s, r) => s + poids[r]!, 0)
        if (ecart < 0) { [gauche, droite] = [droite, gauche]; ecart = -ecart }
        if (!ecart) continue
        const p: Pesee = { gauche: { objets: gauche, debens: 0 }, droite: { objets: droite, debens: ecart } }
        // Un objet seul contre des debens se lit d'un regard : bon pour le premier niveau seulement.
        if (niveau > 1 && !droite.length && gauche.length === 1) continue
        if (pesees.some(x => JSON.stringify(x) === JSON.stringify(p))) continue
        pesees.push(p)
      }
      if (pesees.length < b.pesees || rang(k, pesees) !== k) continue
      if (b.deuxCotes && !pesees.some(p => p.droite.objets.length)) continue
      if (deProcheEnProche(k, pesees).tout !== b.procheEnProche) continue
      const question = Array.from({ length: b.question }, () => entier(hasard, 0, k - 1)).sort((x, y) => x - y)
      if (luDUnRegard(k, pesees, question)) continue
      garde = { poids, pesees, question }
    }
    // Le tirage n'en est jamais là, mais une énigme doit toujours sortir : deux pesées qui se lisent en chaîne.
    const r = garde ?? { poids: [3, 5], pesees: [{ gauche: { objets: [0, 0], debens: 0 }, droite: { objets: [], debens: 6 } }, { gauche: { objets: [0, 1], debens: 0 }, droite: { objets: [], debens: 8 } }], question: [1] }
    const k2 = r.poids.length
    const question = r.question
    return {
      id: `balance-${graine}-${niveau}`, moule: 'balance', niveau, tiree: true, essais: 3,
      titre: parmi(hasard, TITRES),
      source: 'Tirée par le programme, sur le modèle des « équations de fruits » des réseaux (depuis 2016), à la balance de Maât',
      recit: [
        'Sur la balance de Maât, chaque sorte d’objet pèse toujours le même nombre de debens — un nombre entier.',
        `Voici ${b.pesees > 2 ? `${['', '', 'deux', 'trois', 'quatre'][b.pesees]} pesées` : 'deux pesées'}, toutes en équilibre.`,
        `Combien pèse${question.length > 1 ? 'nt' : ''} ${objetsEnMots({ objets: objets.slice(0, k2) }, question)} ?`,
      ],
      regle: 'Chaque balance est en équilibre ; un même objet pèse toujours pareil. Réponds en debens.',
      objets: objets.slice(0, k2),
      pesees: r.pesees,
      question,
      poids: r.poids,
    }
  },
}

/**
 * Les trois balances du Livre (le 5 décembre 2026 — le propriétaire : « que d'abord les gens finissent toutes les énigmes
 * dans l'original avant de pouvoir inventer » ; chaque genre a donc ses énigmes écrites). Choisies parmi ce que le
 * tirage invente — de soixante, celle dont le plus court est la médiane, aux niveaux 1, 2 et 3 —, puis **écrites en
 * dur** : une énigme écrite ne se refait jamais de `tirer`, qui changerait sous elle. Le serveur ne tend jamais une
 * graine qui les referait (`graineHorsDuLivre`, `core/puits.ts`).
 */
export const BALANCES: readonly FicheDeBalance[] = [
  {
    id: 'balance-pain', moule: 'balance', niveau: 1,
    titre: 'La pesée du pain',
    source: 'Gardée au Livre, sur le modèle des « équations de fruits » des réseaux (depuis 2016), à la balance de Maât',
    recit: [
      'Sur la balance de Maât, chaque sorte d’objet pèse toujours le même nombre de debens — un nombre entier.',
      'Voici deux pesées, toutes en équilibre.',
      'Combien pèse un œil oudjat ?',
    ],
    regle: 'Chaque balance est en équilibre ; un même objet pèse toujours pareil. Réponds en debens.',
    essais: 3,
    objets: ['oeil', 'plume'],
    pesees: [{ gauche: { objets: [0, 1, 1, 1], debens: 0 }, droite: { objets: [], debens: 10 } }, { gauche: { objets: [1], debens: 0 }, droite: { objets: [], debens: 2 } }],
    question: [0],
    poids: [4, 2],
  },
  {
    id: 'balance-sel', moule: 'balance', niveau: 2,
    titre: 'La pesée du sel',
    source: 'Gardée au Livre, sur le modèle des « équations de fruits » des réseaux (depuis 2016), à la balance de Maât',
    recit: [
      'Sur la balance de Maât, chaque sorte d’objet pèse toujours le même nombre de debens — un nombre entier.',
      'Voici trois pesées, toutes en équilibre.',
      'Combien pèse un scarabée ?',
    ],
    regle: 'Chaque balance est en équilibre ; un même objet pèse toujours pareil. Réponds en debens.',
    essais: 3,
    objets: ['oeil', 'scarabee', 'lotus'],
    pesees: [{ gauche: { objets: [0, 1, 2], debens: 0 }, droite: { objets: [], debens: 13 } }, { gauche: { objets: [1, 1, 1, 2], debens: 0 }, droite: { objets: [], debens: 12 } }, { gauche: { objets: [2, 2, 2], debens: 0 }, droite: { objets: [], debens: 18 } }],
    question: [1],
    poids: [5, 2, 6],
  },
  {
    id: 'balance-or', moule: 'balance', niveau: 3,
    titre: 'La pesée de l’or',
    source: 'Gardée au Livre, sur le modèle des « équations de fruits » des réseaux (depuis 2016), à la balance de Maât',
    recit: [
      'Sur la balance de Maât, chaque sorte d’objet pèse toujours le même nombre de debens — un nombre entier.',
      'Voici trois pesées, toutes en équilibre.',
      'Combien pèsent un lotus et un œil oudjat ?',
    ],
    regle: 'Chaque balance est en équilibre ; un même objet pèse toujours pareil. Réponds en debens.',
    essais: 3,
    objets: ['lotus', 'oeil', 'scarabee'],
    pesees: [{ gauche: { objets: [0, 1], debens: 0 }, droite: { objets: [2], debens: 8 } }, { gauche: { objets: [0], debens: 0 }, droite: { objets: [1], debens: 7 } }, { gauche: { objets: [0, 0, 0], debens: 0 }, droite: { objets: [], debens: 27 } }],
    question: [0, 1],
    poids: [9, 2, 3],
  },
]
