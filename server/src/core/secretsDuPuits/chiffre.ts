// Les messages chiffrés : un proverbe qu'on ne lit pas tel quel, un outil pour
// le lire, un mot à rendre — le dernier. Quatre chiffres, chacun son outil au
// toucher :
//   - le décalage de César : chaque lettre avancée de quelques rangs, que la
//     molette fait reculer (Suétone, Vie des douze Césars, « César », LVI) ;
//   - l'écriture en miroir de Léonard de Vinci : un bouton retourne le message ;
//   - A = 1, B = 2… : des nombres, et une réglette qui donne le rang de chaque
//     lettre (tradition) ;
//   - le carré de Polybe : une grille de cinq sur cinq, chaque lettre écrite par
//     sa ligne et sa colonne, I et J confondus (Polybe, Histoires, livre X).
//
// Se tranche d'une réponse : tourner la molette, retourner, parcourir les
// nombres ne sont que des gestes d'écran (le plateau les garde), seul le mot
// rendu part au serveur, et la fiche donne trois essais.
//
// Au serveur seul : la fiche porte le clair, le dernier mot et le cran de César.
// Le téléphone n'en reçoit que le message chiffré (`vue`) et la réponse qu'il a
// donnée (`voir`). Le clair n'est pas une donnée de confiance : le vérificateur
// le retrouve par le code même de l'outil, et exige que ce soit un des
// proverbes de la liste — c'est ce qui prouve que la fiche n'a qu'une lecture.
import { APOSTROPHE, ALPHABET, CARRE_DE_POLYBE, decaler, lireLesSignes, type ChiffreDeMessage, type ChiffreVu, type ChiffreVue, type CoupDeChiffre, type MotChiffre } from '../../../../shared/puits/secrets/chiffre'
import { tronquer } from '../../../../shared/avatars'
import { alea, entier, parmi, type Joue, type MouleASecret, type Niveau, type Verdict } from '../../../../shared/puits/socle'

export interface FicheDeChiffre extends ChiffreVue {
  /** Le proverbe en clair. */
  clair: string
  /** Son dernier mot : ce qu'on demande. */
  reponse: string
  /** Le cran de César (0 pour les autres chiffres). */
  decalageCache: number
}
export type EtatDeChiffre = ChiffreVu
export type { CoupDeChiffre }

// Un mot est une chaîne de capitales, avec parfois une apostrophe, qui ne se chiffre jamais.
// Le carré de Polybe : vingt-cinq cases, donc une seule pour I et J. Les proverbes n'ont pas de J, sans quoi la lecture serait ambiguë.
const caseDe = (l: string): string => {
  const c = l === 'J' ? 'I' : l
  const ligne = CARRE_DE_POLYBE.findIndex(g => g.includes(c))
  return String(ligne + 1) + String(CARRE_DE_POLYBE[ligne]!.indexOf(c) + 1)
}

/** `coder` fabrique le message : ce que montre le téléphone, mot après mot. */
const CODER: Record<ChiffreDeMessage, (mot: string, k: number) => MotChiffre> = {
  miroir: mot => mot,
  cesar: (mot, k) => decaler(mot, k),
  nombres: mot => [...mot].map(c => (c === APOSTROPHE ? c : ALPHABET.indexOf(c) + 1)),
  polybe: mot => [...mot].map(c => (c === APOSTROPHE ? c : caseDe(c))),
}

// Anciens et courts. Le dernier mot de chacun se tape sans apostrophe : on le demande, il faut qu'il s'écrive d'un jet.
const PROVERBES: readonly string[] = [
  'PIERRE QUI ROULE N’AMASSE PAS MOUSSE',
  'PETIT A PETIT L’OISEAU FAIT SON NID',
  'L’HABIT NE FAIT PAS LE MOINE',
  'CHAT ECHAUDE CRAINT L’EAU FROIDE',
  'LA NUIT TOUS LES CHATS SONT GRIS',
  'L’UNION FAIT LA FORCE',
  'PAS DE NOUVELLES BONNES NOUVELLES',
  'APRES LA PLUIE LE BEAU TEMPS',
  'LES CHIENS ABOIENT LA CARAVANE PASSE',
  'L’APPETIT VIENT EN MANGEANT',
  'QUI SEME LE VENT RECOLTE LA TEMPETE',
  'A COEUR VAILLANT RIEN D’IMPOSSIBLE',
]
if (PROVERBES.some(p => p.includes('J'))) throw new Error('Un proverbe porte un J : le carré de Polybe le lirait I.')

const nbLettres = (texte: string) => texte.replace(/[^A-Z]/g, '').length
const dernier = (texte: string) => texte.split(' ').pop()!

/** Une réponse tapée se compare sans casse ni accents, sans espaces ni ponctuation. */
const normaliser = (s: string): string => s.toLowerCase().replace(/œ/g, 'oe').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '')

/** Le message lu avec l'outil réglé à `k` (le cran de César ; sans effet pour les autres chiffres) : ce que lit un joueur qui a tout bien tourné. */
function lecture(f: ChiffreVue, k: number): string {
  if (f.chiffre === 'nombres' || f.chiffre === 'polybe') return f.mots.map(m => (typeof m === 'string' ? '?' : lireLesSignes(f.chiffre, m))).join(' ')
  return f.mots.map(m => (f.chiffre === 'cesar' ? decaler(m as string, -k) : (m as string))).join(' ')
}

export const chiffre: MouleASecret<FicheDeChiffre, EtatDeChiffre, CoupDeChiffre, ChiffreVue, ChiffreVu> = {
  cle: 'chiffre',
  nom: 'Les messages chiffrés',
  socle: 'lettre',
  unite: ['réponse', 'réponses'],
  secrets: ['reponse', 'clair', 'decalageCache'],
  // `tour` suit le numéro de la reprise : le plateau s'en sert pour savoir s'il doit se vider après une erreur.
  depart: (_f, tour) => ({ tour: tour || 0 }),
  jouer(f, e, coup: unknown): Joue<EtatDeChiffre> {
    if (typeof coup !== 'object' || coup === null || Array.isArray(coup)) return { refus: 'Je ne comprends pas ce geste : écris le dernier mot.' }
    const repond = (coup as { repond?: unknown }).repond
    if (typeof repond !== 'string') return { refus: 'Je ne comprends pas ce geste : écris le dernier mot.' }
    if (e.propose !== undefined) return { refus: 'Tu as déjà répondu.' }
    if (!normaliser(repond)) return { refus: 'Écris d’abord le mot.' }
    if (repond.length > 40) return { refus: 'C’est trop long : écris seulement le dernier mot.' }
    return { etat: { tour: e.tour, propose: repond.trim() } }
  },
  fini(f, e) {
    if (e.propose === undefined) return null
    if (normaliser(e.propose) === normaliser(f.reponse)) return { gagne: true }
    return { perdu: `« ${tronquer(e.propose, 18)} » : non, ce n’est pas le dernier mot. Relis le message.` }
  },
  vue: f => ({ id: f.id, moule: 'chiffre', niveau: f.niveau, titre: f.titre, source: f.source, recit: f.recit, regle: f.regle, essais: f.essais, coupsMax: f.coupsMax, ...(f.tiree && { tiree: f.tiree }), chiffre: f.chiffre, mots: f.mots }),
  voir: (_f, e) => ({ tour: e.tour, ...(e.propose !== undefined && { propose: e.propose }) }),
  reveler: (f, _e) => f.explication ?? [],
  /* La preuve : on lit le message avec l'outil, dans toutes ses positions, et on compte les lectures qui donnent un
     proverbe connu. Une seule, celle de la fiche, et son dernier mot est la réponse. */
  verifier(f): Verdict<CoupDeChiffre> {
    if (!CODER[f.chiffre]) return { ok: false, note: 'chiffre inconnu' }
    const lectures: { k: number; texte: string }[] = []
    for (let k = 0; k < (f.chiffre === 'cesar' ? 26 : 1); k++) {
      const texte = lecture(f, k)
      if (PROVERBES.includes(texte)) lectures.push({ k, texte })
    }
    if (lectures.length !== 1) return { ok: false, note: lectures.length ? `${lectures.length} lectures donnent un proverbe` : 'aucune lecture ne donne un proverbe' }
    const { k, texte } = lectures[0]!
    if (f.chiffre === 'cesar' && k !== f.decalageCache) return { ok: false, note: 'le message ne se lit pas au cran de la fiche' }
    if (texte !== f.clair) return { ok: false, note: 'le clair de la fiche n’est pas ce que l’outil lit' }
    if (normaliser(dernier(texte)) !== normaliser(f.reponse)) return { ok: false, note: 'le dernier mot n’est pas celui de la fiche' }
    return { ok: true, coups: 1, solution: [{ repond: dernier(texte) }] }
  },
  tirer(graine: number, niveau: Niveau): FicheDeChiffre {
    const hasard = alea(graine)
    const rang = Math.min(5, Math.max(1, niveau)) as Niveau
    const chiffre: ChiffreDeMessage = rang === 1 ? 'miroir' : rang === 2 ? 'nombres' : rang === 3 ? 'cesar' : rang === 4 ? 'polybe' : parmi<ChiffreDeMessage>(hasard, ['cesar', 'polybe'])
    // Au sommet, les proverbes les plus longs : plus de lettres à lire.
    const texte = parmi(hasard, rang === 5 ? PROVERBES.filter(p => nbLettres(p) >= 28) : PROVERBES)
    const decalage = chiffre === 'cesar' ? entier(hasard, 1, 25) : 0
    return { ...fabriquer({ id: `chiffre-${rang}-${graine}`, niveau: rang, chiffre, texte, decalage, titre: TITRES[chiffre] }), tiree: true }
  },
}

const TITRES: Record<ChiffreDeMessage, string> = { miroir: 'Un proverbe en miroir', nombres: 'Un proverbe en nombres', cesar: 'Un proverbe décalé', polybe: 'Un proverbe en carré' }
const SOURCES: Record<ChiffreDeMessage, string> = {
  miroir: 'Les carnets de Léonard de Vinci, écrits en miroir ; proverbe populaire',
  nombres: 'Le chiffre « A = 1 », tradition ; proverbe populaire',
  cesar: 'Suétone, Vie des douze Césars, « César », LVI ; proverbe populaire',
  polybe: 'Polybe, Histoires, livre X, IIe siècle avant notre ère ; proverbe populaire',
}

// Le récit, la règle et la solution se disent avec les mots de la fiche : une seule fabrique pour les écrites et les tirées.
function fabriquer({ id, niveau, chiffre, texte, decalage, titre }: { id: string; niveau: Niveau; chiffre: ChiffreDeMessage; texte: string; decalage: number; titre: string }): FicheDeChiffre {
  const reponse = dernier(texte)
  const recits: Record<ChiffreDeMessage, string[]> = {
    miroir: ['Léonard de Vinci écrivait de droite à gauche, lettres à l’envers : il fallait un miroir pour le lire.', 'Ce proverbe est écrit comme lui. Mon bouton retourne le message.'],
    nombres: ['Un scribe a remplacé chaque lettre par son rang dans l’alphabet : A vaut un, B vaut deux…', 'Ma réglette te dit le rang de chaque lettre.'],
    cesar: [decalage === 3 ? 'Jules César écrivait à ses amis en avançant chaque lettre de trois rangs.' : 'César avançait chaque lettre de trois rangs. Moi, j’ai choisi le nombre à ma façon.', 'Tourne ma molette : les lettres reculent, cran par cran, jusqu’à ce que le message se lise.'],
    polybe: ['Polybe, un Grec, écrivait chaque lettre par deux chiffres : sa ligne, puis sa colonne.', 'Voici sa grille. Le curseur t’aide à suivre le message.'],
  }
  const regles: Record<ChiffreDeMessage, string> = {
    miroir: 'Retourne le message, lis-le, puis écris son dernier mot.',
    nombres: 'Traduis chaque nombre en lettre, puis écris le dernier mot.',
    cesar: 'Tourne la molette jusqu’à lire un proverbe, puis écris son dernier mot.',
    polybe: 'Chaque paire dit une ligne et une colonne. Écris le dernier mot.',
  }
  const etapes: Record<ChiffreDeMessage, string> = {
    miroir: 'Touche « Retourner le message » : il se lit à l’endroit.',
    nombres: 'Cherche chaque nombre sur la réglette : 1 est A, 2 est B…',
    cesar: `Tourne la molette jusqu’au cran ${decalage} : les lettres ont reculé d’autant.`,
    polybe: 'Pour chaque paire, prends la ligne puis la colonne : le chiffre de gauche est la ligne.',
  }
  return {
    id, moule: 'chiffre', niveau, titre, source: SOURCES[chiffre],
    recit: [...recits[chiffre], 'Dis-moi le dernier mot du proverbe.'],
    regle: regles[chiffre],
    explication: [`Le proverbe se lit : « ${texte.charAt(0) + texte.slice(1).toLowerCase()} ».`, `Son dernier mot : ${reponse}.`, etapes[chiffre]],
    essais: 3,
    chiffre,
    mots: texte.split(' ').map(m => CODER[chiffre](m, decalage)),
    clair: texte,
    reponse,
    decalageCache: decalage,
  }
}

/* ---------------------------------------------------------------- */

// Une fiche par chiffre, du plus simple au plus long : le miroir, A = 1, César — de trois crans, comme chez Suétone —, Polybe.
export const CHIFFRE: readonly FicheDeChiffre[] = [
  fabriquer({ id: 'chiffre-miroir', niveau: 1, chiffre: 'miroir', texte: 'L’UNION FAIT LA FORCE', decalage: 0, titre: 'Le carnet de Léonard' }),
  fabriquer({ id: 'chiffre-nombres', niveau: 2, chiffre: 'nombres', texte: 'LA NUIT TOUS LES CHATS SONT GRIS', decalage: 0, titre: 'A vaut un' }),
  fabriquer({ id: 'chiffre-cesar', niveau: 3, chiffre: 'cesar', texte: 'APRES LA PLUIE LE BEAU TEMPS', decalage: 3, titre: 'Le décalage de César' }),
  fabriquer({ id: 'chiffre-polybe', niveau: 4, chiffre: 'polybe', texte: 'CHAT ECHAUDE CRAINT L’EAU FROIDE', decalage: 0, titre: 'Le carré de Polybe' }),
]
