// Les lettres qui valent des chiffres : une addition dont chaque lettre cache
// un chiffre. Deux lettres différentes, deux chiffres différents ; aucun nombre
// ne commence par zéro. Henry Dudeney l'a donnée au monde avec SEND + MORE =
// MONEY (The Strand Magazine, juillet 1924) et en a fait un genre, que les
// Anglais appellent « cryptarithme ». On ne devine pas : on déduit, colonne
// après colonne, en commençant par la retenue qui crée une lettre de tête.
//
// Se tranche d'une réponse : poser un chiffre, en libérer un ne sont que des
// gestes de brouillon (le plateau les garde), seule la proposition entière part
// au serveur, et la fiche donne trois essais.
//
// Au serveur seul : la fiche porte ce que vaut chaque lettre, et son explication
// la dit. Le téléphone ne reçoit que l'addition (`vue`) et la proposition qu'il a
// faite (`voir`). La preuve énumère toutes les affectations : une seule doit tenir.
import { lettresDe, tetes, type CoupDeCryptarithme, type CryptarithmeVu, type CryptarithmeVue, type ValeursProposees } from '../../../../shared/puits/secrets/cryptarithme'
import { alea, parmi, type Joue, type MouleASecret, type Niveau, type Verdict } from '../../../../shared/puits/socle'

export interface FicheDeCryptarithme extends CryptarithmeVue {
  /** Ce que vaut chaque lettre : la seule suite qui tient. */
  valeursCachees: Record<string, number>
}
export type EtatDeCryptarithme = CryptarithmeVu
export type { CoupDeCryptarithme }

type Termes = Pick<CryptarithmeVue, 'mots' | 'somme'>

const nombre = (mot: string, val: ValeursProposees): number => Number([...mot].map(l => val[l]).join(''))
// Les termes et la somme écrits en chiffres, tels que les voit un joueur qui a tout posé.
const calcul = (f: Termes, val: ValeursProposees) => ({ termes: f.mots.map(m => nombre(m, val)), somme: nombre(f.somme, val) })
const total = (termes: readonly number[]) => termes.reduce((a, b) => a + b, 0)
const juste = (f: Termes, val: ValeursProposees): boolean => {
  const { termes, somme } = calcul(f, val)
  return total(termes) === somme
}

/* Toutes les affectations qui tiennent, `max` au plus : on pose les lettres une à une et, dès qu'une colonne est
   entièrement connue, on vérifie son chiffre et sa retenue. Beaucoup moins de dix factorielle. La vérité reste
   `juste`, qui relit l'addition en nombres : la colonne n'est qu'un élagage. */
function resoudre(f: Termes, max = 2): Record<string, number>[] {
  const lettres = lettresDe(f)
  const l = f.somme.length
  const droite = (m: string) => [...m].reverse()
  const termes = f.mots.map(droite), somme = droite(f.somme)
  const ordre: string[] = []
  for (let k = 0; k < l; k++) for (const t of [...termes, somme]) if (k < t.length && !ordre.includes(t[k]!)) ordre.push(t[k]!)
  const interdit = tetes(f)
  const val: Record<string, number> = {}
  const pris = new Array<boolean>(10).fill(false)
  const trouvees: Record<string, number>[] = []
  const tient = (): boolean => {
    let retenue = 0
    for (let k = 0; k < l; k++) {
      const en = termes.filter(t => k < t.length).map(t => t[k]!)
      if ([...en, somme[k]!].some(x => val[x] === undefined)) return true
      const s = en.reduce((a, x) => a + val[x]!, retenue)
      if (s % 10 !== val[somme[k]!]) return false
      retenue = Math.floor(s / 10)
    }
    return retenue === 0
  }
  const pose = (i: number): void => {
    if (trouvees.length >= max) return
    if (i === ordre.length) { if (tient() && juste(f, val)) trouvees.push({ ...val }); return }
    const lettre = ordre[i]!
    for (let d = 0; d < 10; d++) {
      if (pris[d] || (d === 0 && interdit.has(lettre))) continue
      val[lettre] = d; pris[d] = true
      if (tient()) pose(i + 1)
      delete val[lettre]; pris[d] = false
    }
  }
  if (lettres.length <= 10) pose(0)
  return trouvees
}

const aUnNom = (o: unknown): o is Record<string, unknown> => typeof o === 'object' && o !== null && !Array.isArray(o)

export const cryptarithme: MouleASecret<FicheDeCryptarithme, EtatDeCryptarithme, CoupDeCryptarithme, CryptarithmeVue, CryptarithmeVu> = {
  cle: 'cryptarithme',
  // Le nom court, comme celui des sorites : en capitales sur une corde, « Les lettres qui valent des chiffres » prenait
  // trois lignes, et « Les additions codées » encore (« ADDITIONS » ne tient pas à côté de « LES » sur 93 px).
  nom: 'Les sommes codées',
  socle: 'lettre',
  unite: ['vérification', 'vérifications'],
  secrets: ['valeursCachees'],
  depart: (_f, tour) => ({ tour: tour || 0 }),
  jouer(f, e, coup: unknown): Joue<EtatDeCryptarithme> {
    if (!aUnNom(coup) || !aUnNom(coup.valeurs)) return { refus: 'Je ne comprends pas ce geste : donne un chiffre à chaque lettre.' }
    if (e.propose !== undefined) return { refus: 'Tu as déjà vérifié.' }
    const valeurs = coup.valeurs
    const lettres = lettresDe(f)
    const propre: Record<string, number> = {}
    for (const cle of Object.keys(valeurs)) if (!lettres.includes(cle)) return { refus: 'Une de ces lettres n’est pas dans l’addition.' }
    const manque = lettres.filter(l => !Object.prototype.hasOwnProperty.call(valeurs, l)).length
    if (manque) return { refus: manque > 1 ? `Il manque ${manque} lettres : donne-leur un chiffre.` : 'Il manque une lettre : donne-lui un chiffre.' }
    const interdit = tetes(f)
    for (const l of lettres) {
      const d = valeurs[l]
      if (typeof d !== 'number' || !Number.isInteger(d) || d < 0 || d > 9) return { refus: 'Un chiffre, de 0 à 9, pour chaque lettre.' }
      if (d === 0 && interdit.has(l)) return { refus: 'Un nombre ne commence pas par zéro.' }
      const autre = lettres.find(x => x in propre && propre[x] === d)
      if (autre) return { refus: `${autre} porte déjà le ${d} : deux lettres, deux chiffres.` }
      propre[l] = d
    }
    return { etat: { tour: e.tour, propose: propre } }
  },
  fini(f, e) {
    if (e.propose === undefined) return null
    if (juste(f, e.propose)) return { gagne: true }
    const { termes, somme } = calcul(f, e.propose)
    return { perdu: `${termes.join(' + ')} font ${total(termes)}, pas ${somme}.` }
  },
  vue: f => ({ id: f.id, moule: 'cryptarithme', niveau: f.niveau, titre: f.titre, source: f.source, recit: f.recit, regle: f.regle, essais: f.essais, coupsMax: f.coupsMax, ...(f.tiree && { tiree: f.tiree }), mots: [...f.mots], somme: f.somme }),
  voir: (_f, e) => ({ tour: e.tour, ...(e.propose !== undefined && { propose: { ...e.propose } }) }),
  reveler(f) {
    const dit = lettresDe(f).map(l => `${l} = ${f.valeursCachees[l]}`).join(', ')
    return [`Chaque lettre vaut : ${dit}.`, ...(f.explication ?? [])]
  },
  verifier(f): Verdict<CoupDeCryptarithme> {
    const lettres = lettresDe(f)
    if (lettres.length > 10) return { ok: false, note: `${lettres.length} lettres : il n’y a que dix chiffres` }
    if (f.mots.some(m => m.length > f.somme.length)) return { ok: false, note: 'la somme est plus courte qu’un terme' }
    const sols = resoudre(f, 2)
    if (!sols.length) return { ok: false, note: 'aucune affectation ne tient' }
    if (sols.length > 1) return { ok: false, note: 'au moins deux affectations tiennent' }
    const val = sols[0]!
    if (lettres.some(l => val[l] !== f.valeursCachees[l])) return { ok: false, note: 'la suite de la fiche n’est pas celle qui tient' }
    return { ok: true, coups: 1, solution: [{ valeurs: val }] }
  },
  // Rien à inventer que le choix de l'addition : elles ont été cherchées par le programme, parmi des mots français,
  // et gardées quand elles n'avaient qu'une solution. Le niveau suit le nombre de lettres, puis la forme : à huit
  // lettres ou plus, un double (X + X) se lit par la parité, deux termes différents demandent de vraies retenues.
  tirer(graine: number, niveau: Niveau): FicheDeCryptarithme {
    const hasard = alea(graine)
    const rang = Math.min(5, Math.max(1, niveau)) as Niveau
    const [termes, somme] = parmi(hasard, TROUVEES[rang]).split('=') as [string, string]
    const f = { mots: termes.split('+'), somme }
    return {
      id: `cryptarithme-${rang}-${graine}`, moule: 'cryptarithme', niveau: rang, tiree: true,
      titre: `${f.mots.join(' + ')} = ${f.somme}`,
      source: SOURCE_PROGRAMME,
      recit: [
        'Chaque lettre de cette addition cache un chiffre.',
        'Deux lettres différentes valent deux chiffres différents, et aucun nombre ne commence par zéro.',
        'Dis-moi ce que vaut chacune.',
      ],
      regle: REGLE,
      explication: expliquer(f),
      essais: 3,
      ...f,
      valeursCachees: resoudre(f, 1)[0] ?? {},
    }
  },
}

const SOURCE_PROGRAMME = 'Trouvée par le programme, sur le modèle de Dudeney (1924)'
const REGLE = 'Une lettre, un chiffre ; deux lettres, deux chiffres. Pas de zéro en tête.'

// Les additions de mots français qui n'ont qu'une solution, rangées par niveau (le moule les prouve toutes à chaque tirage).
const TROUVEES: Record<Niveau, readonly string[]> = {
  1: ['ZERO+ZERO=ONZE', 'NEUF+NEUF=LUNE', 'ONZE+ONZE=ZERO', 'ART+ART=LOTO', 'DOS+DOS=LOTO', 'JEU+JEU=FETE', 'ETE+ETE=HUIT', 'ETE+THE=CHAT', 'ROC+ROC=LOTO'],
  2: ['CENT+CENT=REINE', 'PAIN+PAIN=REINE', 'JOUR+TOUR=TERRE', 'ILE+MIEL=LAIT', 'OEIL+OEIL=POULE', 'PIED+PIED=REINE', 'COU+ROC=LOTO', 'DES+DOS=FETE', 'LUNE+LUNE=POULE'],
  3: ['DEUX+JEUX=DOUZE', 'CENT+FETE=CHIEN', 'REINE+REINE=AVRIL', 'TERRE+TERRE=PUITS', 'OIE+ONZE=CHIEN', 'VOIE+ZERO=HIVER', 'HIVER+HIVER=SEIZE', 'VIE+VOIE=CHIEN', 'VACHE+VIE=CHIEN'],
  4: ['SEIZE+SEIZE=PAQUES', 'VINGT+VINGT=TREIZE', 'REINE+REINE=PAQUES', 'TERRE+TERRE=SPHINX', 'SABLE+SABLE=PAQUES', 'PUITS+PUITS=SPHINX', 'BIERE+BIERE=SPHINX', 'COEUR+COEUR=QUINZE', 'MALIN+MALIN=QUINZE'],
  5: ['DEUX+SIX=MILLE', 'CENT+NEUF=CARTE', 'EAU+JEUX=LAPIN', 'NUIT+PIE=BOEUF', 'ILE+SUCRE=TROIS', 'COU+MILLE=COEUR', 'JEU+NEUF=DOUZE', 'HIVER+VOIE=TREIZE', 'LAPIN+PIED=TRENTE'],
}

/* Trois déductions qui valent toujours, sans rien connaître de la solution : la lettre de tête de la somme, quand elle
   dépasse les termes, est une retenue ; un double donne un dernier chiffre pair ; une lettre de tête n'est jamais zéro.
   La dernière phrase donne la réponse. */
function expliquer(f: Termes): string[] {
  const plus = f.somme.length > Math.max(...f.mots.map(m => m.length))
  const lignes: string[] = []
  if (plus && f.mots.length === 2) lignes.push(`${f.somme[0]} est la retenue d’une colonne : elle ne peut valoir que 1.`)
  else lignes.push(`Les lettres de tête, ${[...tetes(f)].join(', ')}, ne valent jamais zéro.`)
  if (f.mots[0] === f.mots[1]) lignes.push(`${f.mots[0]!.slice(-1)} + ${f.mots[0]!.slice(-1)} donne ${f.somme.slice(-1)} : ${f.somme.slice(-1)} est un chiffre pair.`)
  const val = resoudre(f, 1)[0]
  if (val) {
    const { termes, somme } = calcul(f, val)
    lignes.push(`Colonne après colonne, une seule suite tient : ${termes.join(' + ')} = ${somme}.`)
  }
  return lignes
}

/** Une fiche écrite : sa suite cachée se calcule, jamais ne se recopie. */
const ecrite = (f: Omit<FicheDeCryptarithme, 'moule' | 'valeursCachees'>): FicheDeCryptarithme => ({ ...f, moule: 'cryptarithme', valeursCachees: resoudre(f, 1)[0] ?? {} })

/* ---------------------------------------------------------------- */

// Dudeney, au sommet ; trois sœurs françaises en dessous, du puits au Sphinx. Les déductions sont écrites à la main :
// chacune est vraie de toute solution, le vérificateur ne laisse passer que celle de la fiche.
export const CRYPTARITHME: readonly FicheDeCryptarithme[] = [
  ecrite({
    id: 'cryptarithme-dudeney', niveau: 5,
    titre: 'Envoie de l’argent',
    source: 'H. E. Dudeney, The Strand Magazine, juillet 1924',
    recit: ['Un étudiant écrit à son père, en trois mots : SEND, MORE, MONEY. Envoie plus d’argent.', 'Ces trois mots sont des nombres, et l’addition tombe juste.', 'Dis-moi ce que vaut chaque lettre.'],
    regle: REGLE,
    explication: [
      'MONEY a une lettre de plus que SEND et MORE : M est une retenue, donc M vaut 1.',
      'À gauche, S + M (et une retenue) doit atteindre 10 + O. Avec M = 1, O ne peut être que 0 : le 1 est pris, et S vaut 8 ou 9.',
      'Alors E + 0 donne N, et N n’est pas E : il y a une retenue, N vaut E + 1.',
      'Avec les chiffres qui restent, une seule suite tient : SEND = 9567, MORE = 1085.',
    ],
    essais: 3, mots: ['SEND', 'MORE'], somme: 'MONEY',
  }),
  ecrite({
    id: 'cryptarithme-puits', niveau: 2,
    titre: 'Deux huit font le puits',
    source: SOURCE_PROGRAMME,
    recit: ['Un nombre de quatre chiffres, écrit en lettres : HUIT. Deux fois le même, et voilà mon puits.', 'Dis-moi ce que vaut chaque lettre.'],
    regle: REGLE,
    explication: [
      'PUITS a un chiffre de plus que HUIT : P est une retenue, donc P vaut 1.',
      'H + H doit franchir la dizaine : H vaut au moins 5.',
      'T + T donne S : S est un chiffre pair.',
      'Colonne après colonne, une seule suite tient : HUIT = 6249.',
    ],
    essais: 3, mots: ['HUIT', 'HUIT'], somme: 'PUITS',
  }),
  ecrite({
    id: 'cryptarithme-hiver', niveau: 3,
    titre: 'Deux seize font l’hiver',
    source: SOURCE_PROGRAMME,
    recit: ['SEIZE et SEIZE ne font pas trente-deux : ils font HIVER, et le froid s’en mêle.', 'Dis-moi ce que vaut chaque lettre.'],
    regle: REGLE,
    explication: [
      'HIVER n’a pas plus de lettres que SEIZE : pas de retenue en tête, donc S + S reste sous 10 et S vaut 4 au plus.',
      'E + E donne R : R est un chiffre pair.',
      'E + E donne R, puis Z + Z (et une retenue) donne E : les colonnes se répondent. En les suivant, une seule suite tient : SEIZE = 32512.',
    ],
    essais: 3, mots: ['SEIZE', 'SEIZE'], somme: 'HIVER',
  }),
  ecrite({
    id: 'cryptarithme-sphinx', niveau: 4,
    titre: 'Mille et mille font un Sphinx',
    source: SOURCE_PROGRAMME,
    recit: ['MILLE et MILLE, additionnés, donnent mon nom : SPHINX.', 'Neuf lettres, neuf chiffres, et pas un de trop.', 'Dis-moi ce que vaut chaque lettre.'],
    regle: REGLE,
    explication: [
      'SPHINX a une lettre de plus que MILLE : S est une retenue, donc S vaut 1.',
      'En tête, M + M (et une retenue) donne 10 + P : M vaut au moins 5.',
      'E + E donne X : X est un chiffre pair.',
      'Colonne après colonne, une seule suite tient : MILLE = 53664.',
    ],
    essais: 3, mots: ['MILLE', 'MILLE'], somme: 'SPHINX',
  }),
]
