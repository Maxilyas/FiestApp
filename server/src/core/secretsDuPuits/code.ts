// Le code : une sonde. Le Sphinx cache une suite de signes, et ne répond à chaque
// proposition que par deux nombres : combien de signes sont à leur place, combien
// sont dans son code mais ailleurs. C'est « Taureaux et vaches », qu'on jouait au
// crayon avec des chiffres bien avant que Mordecai Meirowitz n'en fasse le
// Mastermind (1970). Rien ne s'écrit à la main : le moule tire, et la stratégie de
// Donald Knuth (1977) — proposer ce qui laisse, au pire, le moins de codes
// possibles — prouve en combien de propositions on trouve à coup sûr. La fiche en
// permet une de plus : un joueur n'est pas un programme.
//
// Le code se tire au départ d'une graine faite de la fiche et du tour, et ne vit
// que dans l'état du serveur : le téléphone n'en voit que les propositions et les
// deux nombres qu'on lui a répondus (`voir`). Ce que la maquette gardait dans
// l'état — la ligne qu'on compose — est dans le plateau : la règle ne voit que la
// proposition entière.
import { SIGNES_DU_CODE, type CodeVu, type CodeVue, type CoupDeCode, type EssaiDeCode } from '../../../../shared/puits/secrets/code'
import { alea, graineDe, parmi, type MouleASecret, type Niveau, type Verdict } from '../../../../shared/puits/socle'

export interface FicheDeCode extends CodeVue {}
export interface EtatDeCode {
  /** Le code du tour : il ne quitte jamais le serveur. */
  codeCache: number[]
  essais: EssaiDeCode[]
}

// Tous les codes qu'une fiche permet : c'est parmi eux que le Sphinx tire, et parmi eux qu'on propose.
const ESPACES = new Map<string, { codes: number[][]; garanti: number }>()
function espace(f: FicheDeCode) {
  const cle = `${f.cases}-${f.glyphes}-${f.repete ? 'r' : 's'}`
  let esp = ESPACES.get(cle)
  if (!esp) {
    const codes: number[][] = []
    const pousse = (c: number[]) => {
      if (c.length === f.cases) {
        codes.push(c)
        return
      }
      for (let g = 0; g < f.glyphes; g++) if (f.repete || !c.includes(g)) pousse([...c, g])
    }
    pousse([])
    esp = { codes, garanti: 0 }
    ESPACES.set(cle, esp)
  }
  return esp
}

// Un signe ne compte qu'une fois : à sa place d'abord, ailleurs ensuite, autant de fois que le code le porte.
function repond(secret: readonly number[], code: readonly number[], glyphes: number): [number, number] {
  let places = 0
  const dansLeSecret = new Array<number>(glyphes).fill(0)
  const dansLeCode = new Array<number>(glyphes).fill(0)
  secret.forEach((g, i) => {
    if (code[i] === g) places++
    else {
      dansLeSecret[g]!++
      dansLeCode[code[i]!]!++
    }
  })
  let ailleurs = 0
  for (let g = 0; g < glyphes; g++) ailleurs += Math.min(dansLeSecret[g]!, dansLeCode[g]!)
  return [places, ailleurs]
}

/* La preuve qu'on trouve toujours : on déroule la stratégie de Knuth contre TOUS les codes à la fois. À chaque
   nœud, on propose le code qui laisse la plus petite « pire réponse » (à égalité, un code encore possible : il
   peut tomber juste), et on recommence dans chaque réponse. La profondeur de l'arbre est le nombre garanti.
   Toutes les réponses sont calculées une fois, dans une table. */
function garanti(f: FicheDeCode): number {
  const esp = espace(f)
  if (esp.garanti) return esp.garanti
  const { codes } = esp
  const n = codes.length
  const gagne = f.cases * (f.cases + 1)
  const table = new Uint8Array(n * n)
  for (let s = 0; s < n; s++) {
    for (let c = s; c < n; c++) {
      const [places, ailleurs] = repond(codes[s]!, codes[c]!, f.glyphes)
      table[s * n + c] = table[c * n + s] = places * (f.cases + 1) + ailleurs
    }
  }
  const parts = new Int32Array(gagne + 1)
  const possible = new Uint8Array(n)
  const profondeur = (candidats: number[]): number => {
    if (candidats.length === 1) return 1
    possible.fill(0)
    for (const s of candidats) possible[s] = 1
    let choisi = -1
    let pire = Infinity
    for (let c = 0; c < n; c++) {
      parts.fill(0)
      let grosse = 0
      for (const s of candidats) {
        const v = ++parts[table[s * n + c]!]!
        if (v > grosse) grosse = v
      }
      if (grosse < pire || (grosse === pire && possible[c] && !possible[choisi])) {
        pire = grosse
        choisi = c
      }
    }
    const suites = new Map<number, number[]>()
    for (const s of candidats) {
      const r = table[s * n + choisi]!
      if (r === gagne) continue
      const suite = suites.get(r)
      if (suite) suite.push(s)
      else suites.set(r, [s])
    }
    let p = 1
    for (const suite of suites.values()) p = Math.max(p, 1 + profondeur(suite))
    return p
  }
  esp.garanti = profondeur(codes.map((_, i) => i))
  return esp.garanti
}

// Un coup vient d'un téléphone : une suite de la bonne longueur, de signes qui existent.
const complet = (f: FicheDeCode, c: unknown): c is number[] => Array.isArray(c) && c.length === f.cases && c.every(g => Number.isInteger(g) && g >= 0 && g < f.glyphes)
const MEME_CODE = 'Dans ce code, un signe ne sert qu’une fois.'

const NIVEAUX = [
  { cases: 3, glyphes: 4, repete: false, sur: 4 },
  { cases: 4, glyphes: 5, repete: false, sur: 5 },
  { cases: 4, glyphes: 6, repete: false, sur: 5 },
  { cases: 4, glyphes: 5, repete: true, sur: 5 },
  { cases: 4, glyphes: 6, repete: true, sur: 5 },
]
const EN_MOTS = ['', '', '', 'trois', 'quatre', 'cinq', 'six']
const SOURCE = '« Taureaux et vaches », jeu de papier traditionnel ; Mastermind, Mordecai Meirowitz, 1970'

export const code: MouleASecret<FicheDeCode, EtatDeCode, CoupDeCode, CodeVue, CodeVu> = {
  cle: 'code',
  nom: 'Le code',
  socle: 'sonde',
  unite: ['proposition', 'propositions'],
  secrets: ['codeCache'],
  depart(f, tour) {
    const hasard = alea(graineDe(`${f.id}|${tour}`))
    return { codeCache: parmi(hasard, espace(f).codes).slice(), essais: [] }
  },
  jauge: (f, e) => `${e.essais.length} sur ${f.coupsMax}`,
  // Les questions qu'il reste à poser : tous les codes possibles, moins ceux déjà proposés.
  coups: (f, e) => espace(f).codes.filter(c => !e.essais.some(x => x.code.join() === c.join())).map(c => ({ propose: c.slice() })),
  jouer(f, e, coup) {
    if (typeof coup !== 'object' || coup === null) return { refus: 'Remplis d’abord toutes les cases.' }
    const c = (coup as { propose?: unknown }).propose
    if (!complet(f, c)) return { refus: 'Remplis d’abord toutes les cases.' }
    if (!f.repete && new Set(c).size < c.length) return { refus: MEME_CODE }
    if (e.essais.some(x => x.code.join() === c.join())) return { refus: 'Tu l’as déjà proposé : je te répondrais la même chose.' }
    const [places, ailleurs] = repond(e.codeCache, c, f.glyphes)
    return { etat: { ...e, essais: [...e.essais, { code: c.slice(), places, ailleurs }] } }
  },
  fini(f, e) {
    const dernier = e.essais[e.essais.length - 1]
    if (dernier && dernier.places === f.cases) return { gagne: true }
    if (e.essais.length < f.coupsMax) return null
    return { perdu: `C’était : ${e.codeCache.map(g => SIGNES_DU_CODE[g]!.nom).join(', ')}. J’en grave un autre.` }
  },
  verifier(f): Verdict<CoupDeCode> {
    const n = garanti(f)
    if (n > f.coupsMax) return { ok: false, note: `il en faut ${n} pour être sûr, la fiche n’en donne que ${f.coupsMax}` }
    return { ok: true, coups: n, note: `trouvé à coup sûr parmi ${espace(f).codes.length} codes ; ${f.coupsMax} permises` }
  },
  vue(f) {
    return {
      id: f.id, moule: 'code', niveau: f.niveau, titre: f.titre, source: f.source, recit: f.recit, regle: f.regle,
      ...(f.tiree != null && { tiree: f.tiree }),
      cases: f.cases, glyphes: f.glyphes, repete: f.repete, coupsMax: f.coupsMax,
    }
  },
  voir(_f, e) {
    return { essais: e.essais.map(x => ({ code: x.code.slice(), places: x.places, ailleurs: x.ailleurs })) }
  },
  reveler(_f, e) {
    return [`Mon code : ${e.codeCache.map(g => SIGNES_DU_CODE[g]!.nom).join(', ')}.`, 'Chaque réponse écartait des codes : c’est en les recoupant qu’on le trouve.']
  },
  // Rien à inventer que le code : il sort de la graine. `sur` est ce que la stratégie de Knuth garantit pour chaque
  // espace — `verifier` le reprouve à chaque fois —, et la fiche permet une proposition de plus.
  tirer(graine: number, niveau: Niveau): FicheDeCode {
    const { cases, glyphes, repete, sur } = NIVEAUX[Math.min(4, Math.max(0, niveau - 1))]!
    const coupsMax = sur + 1
    const en = EN_MOTS[cases]!
    return {
      id: `code-${cases}-${glyphes}-${repete ? 'r' : 's'}-${graine}`, moule: 'code', niveau, tiree: true,
      titre: `${en[0]!.toUpperCase() + en.slice(1)} signes parmi ${EN_MOTS[glyphes]}`,
      source: 'Tirée par le programme, sur le modèle de « Taureaux et vaches », jeu de papier traditionnel, et du Mastermind de Mordecai Meirowitz (1970)',
      recit: [
        `J’ai gravé ${EN_MOTS[cases]} signes, pris parmi ${EN_MOTS[glyphes]}. ${repete ? 'Le même peut revenir.' : 'Tous différents.'}`,
        'Propose une suite : je te dirai combien de signes sont à leur place, et combien sont dans mon code, mais ailleurs.',
        `Tu as ${EN_MOTS[coupsMax]} propositions.`,
      ],
      regle: `Un signe pour le poser, une case pour la vider.${repete ? ' Un signe peut revenir.' : ' Jamais deux fois le même signe.'}`,
      cases, glyphes, repete, coupsMax,
    }
  },
}

// Deux tirages gardés tels quels, pour l'atelier : quatre signes tous différents, puis les répétitions.
export const CODE: readonly FicheDeCode[] = [
  { ...code.tirer!(1970, 2), id: 'code-a', tiree: false, titre: 'Le code du Sphinx', source: SOURCE },
  { ...code.tirer!(1977, 4), id: 'code-b', tiree: false, titre: 'Le code aux signes qui reviennent', source: SOURCE },
]
