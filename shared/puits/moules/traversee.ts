// Les traversées : mener tout le monde sur l'autre rive, dans une barque trop
// petite, sans jamais laisser ensemble ceux qui ne doivent pas l'être. La plus
// vieille famille d'énigmes qu'on sache dater : Alcuin en pose trois vers l'an
// 800. Le pont et sa lanterne se jouent dans le même moule — la lanterne est la
// barque, et chaque passage coûte le temps du plus lent.
//
// Le moule en tire aussi sans fin, de quatre familles : le berger et ses bêtes
// (Alcuin), les moines et les ogres (les « missionnaires et cannibales » de la
// fin du XIXe siècle), les maris jaloux (Bachet, 1612), et deux marchands
// rivaux dont les sacs d'or suivent la règle des maris jaloux — un brigand et
// son gendarme en plus, venus d'une énigme récente qui court sans auteur
// connu. Il varie ce que la fiche sait dire — combien de chaque sorte, les
// places de la barque, qui sait ramer, si le danger vaut à bord — et ne garde
// que ce que le parcours résout.
import { alea, melanger, plusCourt, type Fiche, type Moule, type Niveau } from '../socle'

export interface Passager {
  cle: string
  /** Un emoji antérieur à Unicode 13 : l'écran commun n'est pas seul sous Windows 10. */
  signe: string
  nom: string
  /** Une lettre ou un nombre au coin du jeton : à qui il est marié, combien de minutes il met. */
  marque?: string
  teinte?: string
  /** Ses minutes pour passer le pont. */
  temps?: number
}
export interface FicheDeTraversee extends Fiche {
  moule: 'traversee'
  passagers: readonly Passager[]
  places: number
  /** Qui sait mener la barque ; tous, sinon. */
  pilotes?: readonly string[]
  sansPilote?: string
  /** La phrase du malheur si ce groupe ne peut rester seul ; rien, sinon. */
  danger?: (groupe: readonly string[]) => string | null
  /** Le danger vaut aussi dans la barque. */
  aBord?: boolean
  /** Des minutes : au-delà, c'est perdu. */
  limite?: number
  tropTard?: string
  /** Ce qui tient lieu de barque : « La lanterne ». */
  barque?: string
}
export interface EtatDeTraversee {
  /** La rive de chacun : 0 le départ, 1 l'autre rive. */
  rive: Record<string, 0 | 1>
  barque: 0 | 1
  temps: number
}
/** Une traversée : ceux qui embarquent. Le choix se fait à l'écran ; la règle ne voit que la barque qui part. */
export interface CoupDeTraversee { traverse: string[] }

const saitMener = (f: FicheDeTraversee, groupe: readonly string[]) => !f.pilotes || groupe.some(c => f.pilotes!.includes(c))
// Tous les groupes de une à `places` personnes prises sur la rive de la barque.
function groupes(liste: readonly string[], places: number): string[][] {
  const r: string[][] = []
  const pousse = (debut: number, pris: string[]) => {
    if (pris.length) r.push(pris)
    if (pris.length === places) return
    for (let i = debut; i < liste.length; i++) pousse(i + 1, [...pris, liste[i]!])
  }
  pousse(0, [])
  return r
}
/** Pourquoi ce groupe ne peut pas partir, ou rien : l'écran le demande avant d'allumer la barque. */
export function refusDeLaBarque(f: FicheDeTraversee, e: EtatDeTraversee, qui: readonly string[]): string | null {
  if (!qui.length) return 'La barque ne part pas seule.'
  if (qui.length > f.places) return f.places > 1 ? `La barque ne porte que ${f.places} passagers.` : 'La barque ne porte qu’un passager.'
  if (new Set(qui).size !== qui.length || qui.some(c => e.rive[c] !== e.barque)) return 'La barque est sur l’autre rive.'
  if (!saitMener(f, qui)) return f.sansPilote || 'Personne à bord ne sait mener la barque.'
  return (f.aBord && f.danger?.(qui)) || null
}

export const traversee: Moule<FicheDeTraversee, EtatDeTraversee, CoupDeTraversee> = {
  cle: 'traversee',
  nom: 'Les traversées',
  socle: 'chemin',
  unite: ['traversée', 'traversées'],
  depart: f => ({ rive: Object.fromEntries(f.passagers.map(p => [p.cle, 0 as const])), barque: 0, temps: 0 }),
  jauge: (f, e) => (f.limite ? `${e.temps} min sur ${f.limite}` : null),
  coups(f, e) {
    const ici = f.passagers.filter(p => e.rive[p.cle] === e.barque).map(p => p.cle)
    return groupes(ici, f.places).filter(g => !refusDeLaBarque(f, e, g)).map(g => ({ traverse: g }))
  },
  jouer(f, e, coup) {
    const qui = Array.isArray(coup?.traverse) ? coup.traverse.filter(c => typeof c === 'string') : []
    const refus = refusDeLaBarque(f, e, qui)
    if (refus) return { refus }
    const rive = { ...e.rive }
    const autre = (1 - e.barque) as 0 | 1
    for (const c of qui) rive[c] = autre
    const cout = f.limite ? Math.max(...qui.map(c => f.passagers.find(p => p.cle === c)!.temps ?? 0)) : 0
    return { etat: { rive, barque: autre, temps: e.temps + cout } }
  },
  fini(f, e) {
    for (const cote of [0, 1] as const) {
      const malheur = f.danger?.(f.passagers.filter(p => e.rive[p.cle] === cote).map(p => p.cle))
      if (malheur) return { perdu: malheur }
    }
    if (f.limite && e.temps > f.limite) return { perdu: f.tropTard || 'Trop tard.' }
    return f.passagers.every(p => e.rive[p.cle] === 1) ? { gagne: true } : null
  },
  // Un pont se juge à ses minutes : la limite de la fiche doit être le plus court temps, pas une minute de trop.
  verifier(f) {
    const r = plusCourt(traversee, f)
    if (!r) return { ok: false, note: 'aucune solution' }
    if (f.limite && plusCourt(traversee, { ...f, limite: f.limite - 1 })) return { ok: false, note: `on fait mieux que ${f.limite} minutes` }
    return { ok: true, coups: r.coups, solution: r.solution, note: f.limite ? `${f.limite} minutes, pas une de moins` : undefined }
  },
  // Une énigme au hasard parmi toutes celles qui conviennent, familles mêlées : tirées famille par famille, les maris
  // jaloux — une seule énigme au niveau 3 — en prenaient le tiers.
  tirer(graine, niveau) {
    const hasard = alea(graine)
    const [min, max] = TRAVERSEES_DU_NIVEAU[niveau]
    for (const faire of melanger(hasard, A_TIRER)) {
      const f = faire(niveau)
      if (voisineDUneEcrite(f.id)) continue
      const m = mesure(f)
      if (m && m.coups >= min && m.coups <= max && m.coups >= m.sansDanger + 2) return f
    }
    // Chaque niveau du barème a des dizaines d'énigmes (`puits-enigmes.test.ts` les tire) : ce repli ne sert qu'à ne jamais lever.
    return moines(4, 4, 3, 'tous', false)(niveau)
  },
}

/* ------------------------------------------------------------------ */

const commun = { moule: 'traversee' as const }

// Des couples jaloux : chacun sa lettre et sa couleur, pour qu'on voie d'un coup d'œil qui est à qui.
const TEINTES: Record<string, string> = { A: '#f3dea6', B: '#6f97c4', C: '#e06c6c', D: '#8fc48a', E: '#c79ad6' }
const couples = (lettres: string): Pick<FicheDeTraversee, 'passagers' | 'danger'> => ({
  passagers: [...lettres].flatMap(l => [
    { cle: 'mari' + l, signe: '🤴', nom: 'Le mari ' + l, marque: l, teinte: TEINTES[l] },
    { cle: 'femme' + l, signe: '👸', nom: 'L’épouse ' + l, marque: l.toLowerCase(), teinte: TEINTES[l] },
  ]),
  danger: g => {
    for (const l of lettres) {
      if (g.includes('femme' + l) && !g.includes('mari' + l) && g.some(c => c.startsWith('mari'))) return `Le mari ${l} est jaloux : sa femme est restée avec un autre.`
    }
    return null
  },
})

export const TRAVERSEES: readonly FicheDeTraversee[] = [
  {
    ...commun, id: 'loup-chevre-chou', niveau: 1,
    titre: 'Le loup, la chèvre et le chou',
    source: 'Alcuin d’York, Propositions pour aiguiser l’esprit des jeunes, vers l’an 800',
    recit: [
      'Un homme doit passer une rivière avec un loup, une chèvre et un chou.',
      'Sa barque ne porte que lui, et l’un des trois.',
      'Sans lui, le loup mange la chèvre, et la chèvre mange le chou.',
    ],
    regle: 'Touche qui embarque, puis la barque.',
    places: 2, pilotes: ['homme'], sansPilote: 'Seul l’homme sait mener la barque.',
    passagers: [
      { cle: 'homme', signe: '👨‍🌾', nom: 'L’homme' },
      { cle: 'loup', signe: '🐺', nom: 'Le loup' },
      { cle: 'chevre', signe: '🐐', nom: 'La chèvre' },
      { cle: 'chou', signe: '🥬', nom: 'Le chou' },
    ],
    danger: g => (g.includes('homme') ? null : g.includes('loup') && g.includes('chevre') ? 'Le loup a mangé la chèvre.' : g.includes('chevre') && g.includes('chou') ? 'La chèvre a mangé le chou.' : null),
  },
  {
    ...commun, id: 'missionnaires', niveau: 3,
    titre: 'Les trois ogres et les trois moines',
    source: 'Tradition, fin du XIXe siècle : « les missionnaires et les cannibales »',
    recit: [
      'Trois moines et trois ogres arrivent ensemble au bord du fleuve.',
      'La barque porte deux passagers, et n’importe lequel sait la mener.',
      'Mais sur une rive, que les ogres soient plus nombreux que les moines… et ils les dévorent.',
    ],
    regle: 'Jamais plus d’ogres que de moines sur une rive où il reste un moine.',
    places: 2,
    passagers: [
      ...[1, 2, 3].map(i => ({ cle: 'm' + i, signe: '🧔', nom: 'Un moine', teinte: '#f3dea6' })),
      ...[1, 2, 3].map(i => ({ cle: 'o' + i, signe: '👹', nom: 'Un ogre', teinte: '#e06c6c' })),
    ],
    danger: g => {
      const moines = g.filter(c => c[0] === 'm').length
      return moines && g.length - moines > moines ? 'Les ogres étaient plus nombreux : ils ont dévoré les moines.' : null
    },
  },
  {
    ...commun, id: 'couples-jaloux', niveau: 4,
    titre: 'Les trois maris jaloux',
    source: 'Bachet de Méziriac, Problèmes plaisants et délectables, 1612 — d’après Alcuin d’York',
    recit: [
      'Trois maris jaloux et leurs trois épouses doivent passer la rivière.',
      'La barque ne porte que deux personnes, et chacun sait la mener.',
      'Aucun mari ne souffre que sa femme reste avec un autre homme s’il n’est pas là, sur une rive comme dans la barque.',
    ],
    regle: 'Une épouse ne reste jamais avec un autre mari sans le sien.',
    places: 2, aBord: true, ...couples('ABC'),
  },
  // Dudeney donne onze traversées : le parcours les retrouve (`puits-enigmes.test.ts`).
  {
    ...commun, id: 'dudeney-375', niveau: 5,
    titre: 'Les cinq maris jaloux',
    source: 'H. E. Dudeney, Amusements in Mathematics, n° 375, 1917',
    recit: [
      'Une crue. Cinq couples cernés par l’eau, et une barque qui porte trois personnes.',
      'Chaque mari est si jaloux qu’il ne souffre pas sa femme auprès d’un autre homme, dans la barque ou sur une rive, s’il n’y est pas lui-même.',
      'Mène-les tous au sec, au plus vite.',
    ],
    regle: 'Trois dans la barque. Une épouse ne reste jamais avec un autre mari sans le sien.',
    places: 3, aBord: true, ...couples('ABCDE'),
  },
  {
    ...commun, id: 'pont-lanterne', niveau: 3,
    titre: 'Le pont et la lanterne',
    source: 'Tradition, XXe siècle',
    recit: [
      'Quatre voyageurs, la nuit, devant un pont de cordes qui ne porte que deux personnes.',
      'Ils n’ont qu’une lanterne, et nul ne passe sans elle : il faut la ramener.',
      'Chacun marche à son pas — une, trois, six et huit minutes —, et deux ensemble vont au pas du plus lent.',
      'Le pont cède dans dix-huit minutes.',
    ],
    regle: 'Deux au plus sur le pont, toujours avec la lanterne.',
    places: 2, limite: 18, barque: 'La lanterne', tropTard: 'Dix-huit minutes ont passé : le pont a cédé.',
    passagers: [
      { cle: 'vif', signe: '🏃', nom: 'Le plus vif, une minute', marque: '1', temps: 1, teinte: '#f3dea6' },
      { cle: 'pose', signe: '🚶', nom: 'Le posé, trois minutes', marque: '3', temps: 3, teinte: '#f3dea6' },
      { cle: 'lent', signe: '🧓', nom: 'Le lent, six minutes', marque: '6', temps: 6, teinte: '#f3dea6' },
      { cle: 'boiteux', signe: '🧙', nom: 'Le plus lent, huit minutes', marque: '8', temps: 8, teinte: '#f3dea6' },
    ],
  },
]

/* ------------------------------------------------------------------ */
/* Le tirage                                                           */
/* ------------------------------------------------------------------ */

/**
 * Combien de traversées demande une énigme tirée, niveau par niveau : un choix de produit, mesuré par le parcours. Une
 * traversée finit toujours sur l'autre rive, son compte est impair : deux niveaux voisins partagent une borne, comme
 * ceux des cruches.
 */
export const TRAVERSEES_DU_NIVEAU: Record<Niveau, readonly [number, number]> = { 1: [5, 7], 2: [7, 9], 3: [9, 11], 4: [11, 13], 5: [13, 17] }

// Les énigmes écrites, sous le nom que le tirage leur donnerait : un tirage ne les refait pas — sa solution, montrée
// après la langue au chat, dirait celle de l'atelier —, ni leurs voisines aux mêmes passagers et à la même barque, où
// moins de monde rame : une solution de la voisine est aussi une solution de l'écrite, souvent au même compte. Le loup,
// la chèvre et le chou n'y sont pas : le tirage ne fait jamais de berger à trois bêtes.
const ECRITES_TIREES = ['traversee-moines-3-3-2', 'traversee-couples-3-2', 'traversee-couples-5-3']
const voisineDUneEcrite = (id: string) => ECRITES_TIREES.some(e => id === e || id.startsWith(`${e}-`))

/**
 * L'énigme est fade quand ses dangers ne coûtent rien : sans eux, le plus court chemin doit être plus court d'un
 * aller-retour au moins, sinon le loup et les ogres ne sont qu'un décor. Pour le mesurer vite, le parcours tient pour un
 * seul état ceux qui ne diffèrent que de passagers qu'on ne distingue pas — deux moines, deux sacs du même marchand,
 * leurs clés ne différant que d'un numéro : le compte des traversées n'en change pas, et dix passagers ne font plus que
 * quelques centaines d'états. Le moule, lui, garde ses états entiers : le Sphinx qui souffle un pas reconnaît l'état où
 * l'on est (`indiceDe`), et deux moines échangés n'y sont pas le même.
 */
const MESURES = new Map<string, { coups: number; sansDanger: number } | null>()
function mesure(f: FicheDeTraversee): { coups: number; sansDanger: number } | null {
  if (!MESURES.has(f.id)) {
    const vite: Moule<FicheDeTraversee, EtatDeTraversee, CoupDeTraversee> = { ...traversee, signature: sansNumeros }
    const r = plusCourt(vite, f)
    const sans = r && plusCourt(vite, { ...f, danger: undefined })
    MESURES.set(f.id, r && sans ? { coups: r.coups, sansDanger: sans.coups } : null)
  }
  return MESURES.get(f.id)!
}
function sansNumeros(e: EtatDeTraversee): string {
  const passes: Record<string, number> = {}
  for (const [cle, rive] of Object.entries(e.rive)) {
    const racine = cle.replace(/\d+$/, '')
    passes[racine] = (passes[racine] ?? 0) + rive
  }
  return `${e.barque}|${e.temps}|${Object.keys(passes).sort().map(r => r + passes[r]).join(',')}`
}

/** Une énigme tirée, à son niveau près : chaque famille en propose, le parcours dit lesquelles retenir. */
type Faire = (niveau: Niveau) => FicheDeTraversee
const MOTS = ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix']
const majuscule = (s: string) => s[0]!.toUpperCase() + s.slice(1)
const minuscule = (s: string) => s[0]!.toLowerCase() + s.slice(1)
const liste = (mots: readonly string[]) => (mots.length > 1 ? `${mots.slice(0, -1).join(', ')} et ${mots[mots.length - 1]}` : mots[0] ?? '')
/** Un titre tient sur une corde : quarante signes au plus. Le premier morceau le nomme ; ce qui ne tient pas derrière se lit dans le récit. */
function titre(nom: string, ...morceaux: (string | false)[]): string {
  let t = nom
  for (const m of morceaux) if (m && `${t}, ${m}`.length <= 40) t = `${t}, ${m}`
  return t
}
const tiree = (niveau: Niveau, f: Omit<FicheDeTraversee, 'moule' | 'niveau' | 'tiree'>): FicheDeTraversee => ({ ...commun, niveau, tiree: true, ...f })
/** Qui sait ramer, dit trois fois : dans le récit (« seuls les moines savent la mener »), au refus de la barque, et au titre s'il y tient. */
interface Rameurs { dit: string; refus?: string; court?: string }

/* Le berger et ses bêtes ------------------------------------------- */

const BETES: Record<string, Passager> = {
  loup: { cle: 'loup', signe: '🐺', nom: 'Le loup' },
  renard: { cle: 'renard', signe: '🦊', nom: 'Le renard' },
  chien: { cle: 'chien', signe: '🐕', nom: 'Le chien' },
  chat: { cle: 'chat', signe: '🐈', nom: 'Le chat' },
  chevre: { cle: 'chevre', signe: '🐐', nom: 'La chèvre' },
  mouton: { cle: 'mouton', signe: '🐑', nom: 'Le mouton' },
  lapin: { cle: 'lapin', signe: '🐇', nom: 'Le lapin' },
  poule: { cle: 'poule', signe: '🐔', nom: 'La poule' },
  souris: { cle: 'souris', signe: '🐁', nom: 'La souris' },
  chou: { cle: 'chou', signe: '🥬', nom: 'Le chou' },
  carotte: { cle: 'carotte', signe: '🥕', nom: 'La carotte' },
  grain: { cle: 'grain', signe: '🌾', nom: 'Le grain' },
  fromage: { cle: 'fromage', signe: '🧀', nom: 'Le fromage' },
}
/** Qui mange qui, quand le berger n'est pas là : le mangeur, le mangé, et le verbe. */
const REPAS: readonly (readonly [string, string, 'mange' | 'chasse' | 'ronge'])[] = [
  ['loup', 'chevre', 'mange'], ['loup', 'mouton', 'mange'], ['loup', 'lapin', 'mange'],
  ['renard', 'poule', 'mange'], ['renard', 'lapin', 'mange'], ['renard', 'souris', 'mange'],
  ['chien', 'chat', 'chasse'], ['chat', 'souris', 'mange'],
  ['chevre', 'chou', 'mange'], ['mouton', 'chou', 'mange'], ['lapin', 'chou', 'mange'], ['lapin', 'carotte', 'mange'],
  ['poule', 'grain', 'mange'], ['souris', 'grain', 'ronge'], ['souris', 'fromage', 'ronge'],
]
const PARTICIPES = { mange: 'a mangé', chasse: 'a chassé', ronge: 'a rongé' } as const
const voisins = (b: string) => REPAS.filter(r => r[0] === b || r[1] === b).map(r => (r[0] === b ? r[1] : r[0]))
const repasEntre = (a: string, b: string) => REPAS.find(r => (r[0] === a && r[1] === b) || (r[0] === b && r[1] === a))

/**
 * Une bête au milieu, et trois qui la mangent ou qu'elle mange, sans se toucher entre elles ; la barque porte le berger
 * et deux d'entre elles. Le berger à trois bêtes, c'est la fiche d'Alcuin : le tirage n'en fait pas.
 */
function berger(centre: string, autour: readonly string[]): Faire {
  const betes = [centre, ...autour]
  const repas = autour.map(b => repasEntre(centre, b)!)
  // Les repas dits par mangeur : « le renard mange la poule et le lapin, et la souris ronge le grain ».
  const parMangeur: string[] = [...new Set(repas.map(r => `${r[0]}|${r[2]}`))].map(k => {
    const [mangeur, verbe] = k.split('|') as [string, string]
    return `${minuscule(BETES[mangeur]!.nom)} ${verbe} ${liste(repas.filter(r => r[0] === mangeur && r[2] === verbe).map(r => minuscule(BETES[r[1]]!.nom)))}`
  })
  return niveau => tiree(niveau, {
    id: `traversee-berger-${betes.join('-')}`,
    titre: `Le berger et ${minuscule(BETES[centre]!.nom)}`,
    source: 'Tirée par le programme, sur le modèle d’Alcuin d’York, vers l’an 800',
    recit: [
      `Un berger doit passer la rivière avec ${liste(betes.map(b => minuscule(BETES[b]!.nom)))}.`,
      'Sa barque ne porte que lui, et deux d’entre eux.',
      `Sans lui, ${parMangeur.length > 1 ? `${parMangeur.slice(0, -1).join(', ')}, et ${parMangeur[parMangeur.length - 1]}` : parMangeur[0]}.`,
    ],
    regle: 'Sans le berger, rien ne reste avec ce qui le mange.',
    places: 3, pilotes: ['berger'], sansPilote: 'Seul le berger sait mener la barque.',
    passagers: [{ cle: 'berger', signe: '👨‍🌾', nom: 'Le berger' }, ...betes.map(b => BETES[b]!)],
    danger: g => {
      if (g.includes('berger')) return null
      const r = REPAS.find(([a, b]) => g.includes(a) && g.includes(b))
      return r ? `${BETES[r[0]]!.nom} ${PARTICIPES[r[2]]} ${minuscule(BETES[r[1]]!.nom)}.` : null
    },
  })
}
const BERGERS: Faire[] = Object.keys(BETES).flatMap(centre => {
  const v = voisins(centre)
  const r: Faire[] = []
  for (let i = 0; i < v.length; i++) for (let j = i + 1; j < v.length; j++) for (let k = j + 1; k < v.length; k++) {
    const autour = [v[i]!, v[j]!, v[k]!]
    if (!autour.some((a, x) => autour.some((b, y) => x < y && repasEntre(a, b)))) r.push(berger(centre, autour))
  }
  return r
})

/* Les moines et les ogres ------------------------------------------ */

type RameursDesMoines = 'tous' | 'moines' | 'ogres' | 'deux' | 'unogre' | 'unmoine'
/**
 * Des moines et des ogres : jamais plus d'ogres que de moines là où il y a un moine. Le tirage varie leur nombre, la
 * barque, qui rame — tous, les moines, les ogres, un seul de chaque, ou tous ceux d'une sorte et un seul de l'autre ;
 * celui qui rame seul de sa sorte est marqué R — et si le danger vaut à bord.
 */
function moines(m: number, o: number, places: number, rameurs: RameursDesMoines, aBord: boolean): Faire {
  // Celui qui rame, seul de sa sorte, porte une clé à lui : sans numéro, le parcours ne le confond pas avec les autres.
  const marque = { moine: rameurs === 'deux' || rameurs === 'unmoine', ogre: rameurs === 'deux' || rameurs === 'unogre' }
  const sorte = (cle: 'moine' | 'ogre', n: number, signe: string, nom: string, teinte: string): Passager[] => [
    ...(marque[cle] ? [{ cle: cle + 'R', signe, nom: `${nom} qui rame`, marque: 'R', teinte }] : []),
    ...Array.from({ length: marque[cle] ? n - 1 : n }, (_, i) => ({ cle: cle + (i + 1), signe, nom, teinte })),
  ]
  const passagers = [...sorte('moine', m, '🧔', 'Un moine', '#f3dea6'), ...sorte('ogre', o, '👹', 'Un ogre', '#e06c6c')]
  const cles = (debut: string) => passagers.filter(p => p.cle.startsWith(debut)).map(p => p.cle)
  const ogres = o > 1 ? 'ogres' : 'ogre'
  const qui: Rameurs & { pilotes?: string[] } = {
    tous: { dit: 'n’importe lequel sait la mener' },
    moines: { dit: 'seuls les moines savent la mener', refus: 'Seuls les moines savent mener la barque.', court: 'les moines rament', pilotes: cles('moine') },
    ogres: o > 1
      ? { dit: 'seuls les ogres savent la mener', refus: 'Seuls les ogres savent mener la barque.', court: 'les ogres rament', pilotes: cles('ogre') }
      : { dit: 'seul l’ogre sait la mener', refus: 'Seul l’ogre sait mener la barque.', court: 'l’ogre rame', pilotes: cles('ogre') },
    deux: { dit: 'seuls deux d’entre eux savent la mener : le moine et l’ogre marqués R', refus: 'Seuls le moine et l’ogre marqués R savent mener la barque.', court: 'deux rameurs', pilotes: ['moineR', 'ogreR'] },
    unogre: { dit: 'tous les moines savent la mener, mais un seul ogre : celui marqué R', refus: 'Seuls les moines et l’ogre marqué R savent mener la barque.', court: 'un seul ogre rame', pilotes: [...cles('moine'), 'ogreR'] },
    unmoine: { dit: 'tous les ogres savent la mener, mais un seul moine : celui marqué R', refus: 'Seuls les ogres et le moine marqué R savent mener la barque.', court: 'un seul moine rame', pilotes: [...cles('ogre'), 'moineR'] },
  }[rameurs]
  return niveau => tiree(niveau, {
    id: `traversee-moines-${m}-${o}-${places}${rameurs === 'tous' ? '' : `-${rameurs}`}${aBord ? '-abord' : ''}`,
    titre: titre(`${majuscule(MOTS[m]!)} moines et ${o > 1 ? MOTS[o] : 'un'} ${ogres}`, qui.court ?? false, places > 2 && `${MOTS[places]} places`),
    source: 'Tirée par le programme, sur le modèle des « missionnaires et cannibales », fin du XIXe siècle',
    recit: [
      `${majuscule(MOTS[m]!)} moines et ${o > 1 ? MOTS[o] : 'un'} ${ogres} arrivent ensemble au bord du fleuve.`,
      `La barque porte ${MOTS[places]} passagers, et ${qui.dit}.`,
      aBord
        ? 'Mais là où les ogres sont plus nombreux que les moines, sur une rive comme dans la barque… ils les dévorent.'
        : 'Mais sur une rive, que les ogres soient plus nombreux que les moines… et ils les dévorent.',
    ],
    regle: aBord ? 'Jamais plus d’ogres que de moines là où il y a un moine, barque comprise.' : 'Jamais plus d’ogres que de moines sur une rive où il reste un moine.',
    places, aBord, passagers,
    ...(qui.pilotes ? { pilotes: qui.pilotes, sansPilote: qui.refus } : {}),
    danger: g => {
      const n = g.filter(c => c.startsWith('moine')).length
      return n && g.filter(c => c.startsWith('ogre')).length > n ? 'Les ogres étaient plus nombreux : ils ont dévoré les moines.' : null
    },
  })
}
// « Un seul ogre rame » quand il n'y a qu'un ogre, c'est « tous rament » : le tirage ne fait pas deux fois la même.
const MOINES: Faire[] = [2, 3].flatMap(places => [2, 3, 4, 5].flatMap(m => Array.from({ length: m }, (_, i) => i + 1).flatMap(o =>
  (['tous', 'moines', 'ogres', 'deux', 'unogre', 'unmoine'] as const)
    .filter(rameurs => m + o > places && !(rameurs === 'unogre' && o < 2) && !(rameurs === 'unmoine' && m < 2))
    .flatMap(rameurs => (places > 2 ? [false, true] : [false]).map(aBord => moines(m, o, places, rameurs, aBord))))))

/* Les maris jaloux -------------------------------------------------- */

type RameursDesCouples = 'tous' | 'maris' | 'epouses' | 'mariA' | 'femmeA' | 'epousesEtA'
function maris(n: number, places: number, rameurs: RameursDesCouples): Faire {
  const lettres = 'ABCDE'.slice(0, n)
  const qui: Rameurs = {
    tous: { dit: 'chacun sait la mener' },
    maris: { dit: 'seuls les maris savent la mener', refus: 'Seuls les maris savent mener la barque.', court: 'les maris rament' },
    epouses: { dit: 'seules les épouses savent la mener', refus: 'Seules les épouses savent mener la barque.', court: 'les épouses rament' },
    mariA: { dit: 'seul le mari A sait la mener', refus: 'Seul le mari A sait mener la barque.', court: 'un seul rameur' },
    femmeA: { dit: 'seule l’épouse A sait la mener', refus: 'Seule l’épouse A sait mener la barque.', court: 'une seule rameuse' },
    epousesEtA: { dit: 'les épouses savent la mener, et des maris le seul A', refus: 'Seuls les épouses et le mari A savent mener la barque.', court: 'les épouses et A rament' },
  }[rameurs]
  const { passagers, danger } = couples(lettres)
  return niveau => tiree(niveau, {
    id: `traversee-couples-${n}-${places}${rameurs === 'tous' ? '' : `-${rameurs}`}`,
    titre: titre(`${majuscule(MOTS[n]!)} maris jaloux`, places > 2 && `${MOTS[places]} places`, qui.court ?? false),
    source: 'Tirée par le programme, sur le modèle des maris jaloux de Bachet de Méziriac, 1612',
    recit: [
      `${majuscule(MOTS[n]!)} maris jaloux et leurs ${MOTS[n]} épouses doivent passer la rivière.`,
      `La barque ne porte que ${MOTS[places]} personnes, et ${qui.dit}.`,
      'Aucun mari ne souffre que sa femme reste avec un autre homme s’il n’est pas là, sur une rive comme dans la barque.',
    ],
    regle: `${places > 2 ? `${majuscule(MOTS[places]!)} dans la barque. ` : ''}Une épouse ne reste jamais avec un autre mari sans le sien.`,
    places, aBord: true, passagers, danger,
    ...(rameurs === 'tous' ? {} : {
      pilotes: passagers
        .filter(p => (rameurs === 'maris' ? p.cle.startsWith('mari') : rameurs === 'epouses' ? p.cle.startsWith('femme') : rameurs === 'epousesEtA' ? p.cle.startsWith('femme') || p.cle === 'mariA' : p.cle === rameurs))
        .map(p => p.cle),
      sansPilote: qui.refus,
    }),
  })
}
const MARIS: Faire[] = [2, 3].flatMap(places => [3, 4, 5].flatMap(n => (['tous', 'maris', 'epouses', 'mariA', 'femmeA', 'epousesEtA'] as const).map(rameurs => maris(n, places, rameurs))))

/* Les marchands, le gendarme et le brigand ------------------------- */

type RameursDesMarchands = 'tous' | 'gendarme' | 'marchands' | 'A' | 'Ag' | 'B' | 'Bg'
/**
 * Deux marchands rivaux et leurs sacs d'or : un sac ne reste jamais auprès de l'autre marchand sans le sien. Avec,
 * parfois, un brigand qui détrousse quiconque reste avec lui sans le gendarme. Ni un sac ni le brigand ne rament.
 */
function marchands(a: number, b: number, brigand: boolean, places: number, rameurs: RameursDesMarchands): Faire {
  const marchand = (l: 'A' | 'B', sacs: number): Passager[] => [
    { cle: 'marchand' + l, signe: '👨‍💼', nom: 'Le marchand ' + l, marque: l, teinte: TEINTES[l] },
    ...Array.from({ length: sacs }, (_, i) => ({ cle: `sac${l}${i + 1}`, signe: '💰', nom: 'Un sac du marchand ' + l, marque: l.toLowerCase(), teinte: TEINTES[l] })),
  ]
  const passagers: Passager[] = [
    ...marchand('A', a), ...marchand('B', b),
    ...(brigand ? [{ cle: 'gendarme', signe: '👮', nom: 'Le gendarme' }, { cle: 'brigand', signe: '🦹', nom: 'Le brigand' }] : []),
  ]
  // Ni un sac ni le brigand ne rament : « tous » ne dit que ceux qui le peuvent.
  const qui: Rameurs & { pilotes: string[] } = {
    tous: brigand
      ? { dit: 'les marchands et le gendarme savent la mener', refus: 'Seuls les marchands et le gendarme savent mener la barque.', pilotes: ['marchandA', 'marchandB', 'gendarme'] }
      : { dit: 'les deux marchands savent la mener', refus: 'Seuls les marchands savent mener la barque.', pilotes: ['marchandA', 'marchandB'] },
    gendarme: { dit: 'seul le gendarme sait la mener', refus: 'Seul le gendarme sait mener la barque.', court: 'le gendarme rame', pilotes: ['gendarme'] },
    marchands: { dit: 'seuls les deux marchands savent la mener', refus: 'Seuls les marchands savent mener la barque.', court: 'les marchands rament', pilotes: ['marchandA', 'marchandB'] },
    A: { dit: 'seul le marchand A sait la mener', refus: 'Seul le marchand A sait mener la barque.', court: 'A seul rame', pilotes: ['marchandA'] },
    Ag: { dit: 'seuls le marchand A et le gendarme savent la mener', refus: 'Seuls le marchand A et le gendarme savent mener la barque.', court: 'A et le gendarme rament', pilotes: ['marchandA', 'gendarme'] },
    B: { dit: 'seul le marchand B sait la mener', refus: 'Seul le marchand B sait mener la barque.', court: 'B seul rame', pilotes: ['marchandB'] },
    Bg: { dit: 'seuls le marchand B et le gendarme savent la mener', refus: 'Seuls le marchand B et le gendarme savent mener la barque.', court: 'B et le gendarme rament', pilotes: ['marchandB', 'gendarme'] },
  }[rameurs]
  const sacs = (n: number) => (n > 1 ? `${MOTS[n]} sacs d’or` : 'un sac d’or')
  return niveau => tiree(niveau, {
    id: `traversee-marchands-${a}-${b}-${places}${brigand ? '-brigand' : ''}-${rameurs}`,
    titre: titre(`${brigand ? 'Le brigand' : 'Deux marchands'} et ${a + b ? sacs(a + b) : 'les deux marchands'}`, qui.court ?? false, places > 2 && `${MOTS[places]} places`),
    source: 'Tirée par le programme, sur le modèle des maris jaloux de Bachet de Méziriac, 1612, un brigand en plus',
    recit: [
      `Deux marchands rivaux attendent la barque${brigand ? ', avec un gendarme et le brigand qu’il conduit' : ''}.`,
      // B n'a jamais plus de sacs que A (`MARCHANDS`) : des sacs, A en a toujours.
      ...(a + b
        ? [`Le marchand A porte ${sacs(a)}, le marchand B ${b > 1 ? MOTS[b] : b ? 'un seul' : 'aucun'} ; un sac ne reste jamais auprès de l’autre marchand si le sien n’est pas là, sur une rive comme dans la barque.`]
        : []),
      ...(brigand ? ['Et le brigand, sans le gendarme à ses côtés, détrousse quiconque reste avec lui.'] : []),
      `La barque porte ${MOTS[places]} passagers ; ${qui.dit}.`,
    ],
    regle: brigand
      ? a + b ? 'Un sac jamais chez l’autre marchand sans le sien ; le brigand jamais sans le gendarme.' : 'Le brigand ne reste jamais avec quelqu’un sans le gendarme.'
      : 'Un sac ne reste jamais avec l’autre marchand sans le sien.',
    places, aBord: true, passagers,
    pilotes: qui.pilotes,
    sansPilote: qui.refus,
    danger: g => {
      if (g.includes('brigand') && !g.includes('gendarme') && g.length > 1) return 'Sans le gendarme, le brigand a détroussé ceux qui étaient avec lui.'
      for (const [l, autre] of [['A', 'B'], ['B', 'A']] as const) {
        if (g.some(c => c.startsWith('sac' + l)) && !g.includes('marchand' + l) && g.includes('marchand' + autre)) return `Le marchand ${autre} est parti avec un sac du marchand ${l}.`
      }
      return null
    },
  })
}
// Le marchand B n'a jamais plus de sacs que A : l'inverse ne serait que la même énigme, les lettres échangées — et à sacs
// égaux, « seul B rame » n'est que « seul A rame ».
const MARCHANDS: Faire[] = [2, 3].flatMap(places => [0, 1, 2, 3, 4, 5].flatMap(a => Array.from({ length: a + 1 }, (_, b) => b).flatMap(b => [false, true].flatMap(brigand =>
  (brigand ? (['tous', 'gendarme', 'marchands', 'A', 'Ag', 'B', 'Bg'] as const) : (['tous', 'A', 'B'] as const))
    .filter(rameurs => 2 + a + b + (brigand ? 2 : 0) <= 10 && (brigand || a + b > 0) && !(a === b && rameurs.startsWith('B')))
    .map(rameurs => marchands(a, b, brigand, places, rameurs))))))

// Dix passagers au plus : deux rangées de jetons sur chaque rive d'un téléphone de 360 pixels, comme les cinq maris
// jaloux de Dudeney ; et trois places, que la barque montre côte à côte.
const A_TIRER: readonly Faire[] = [...BERGERS, ...MOINES, ...MARIS, ...MARCHANDS]
