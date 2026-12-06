// Le puits du Sphinx : le socle des énigmes qu'on joue.
//
// Né de deux maquettes du 28 novembre 2026 (`retours/2026-11-28/`). Le
// propriétaire voulait « vraiment beaucoup d'énigmes sur une grande variété de
// sujets et de types », et « un jeu qui est modulaire et que l'on peut tester et
// utiliser sur plusieurs jeux ». D'où trois étages :
//
//   - une ÉNIGME est une fiche : son récit, sa source, ses pièces — des données ;
//   - un MOULE est une façon de jouer (traverser, verser, poser des reines…) : il
//     sait partir d'une fiche, appliquer un coup, dire si c'est fini ;
//   - un SOCLE est ce que des moules partagent, et la façon dont on les vérifie.
//
// Tout ici est pur. C'est ce qui laisse le serveur rejouer une partie coup par
// coup pour la juger, le téléphone la jouer sans attendre, et les tests résoudre
// chaque énigme avant qu'elle entre (`server/test/puits-enigmes.test.ts`).

/** Les six socles : ce qu'on fait dans une énigme, et donc ce que le programme en vérifie. */
export type Socle = 'chemin' | 'pose' | 'preuve' | 'sonde' | 'duel' | 'lettre'
export const SOCLES: Record<Socle, { nom: string; dit: string }> = {
  chemin: { nom: 'Le Chemin', dit: 'Une suite de coups, jusqu’au but.' },
  pose: { nom: 'La Pose', dit: 'Placer ou tracer, sous une contrainte.' },
  preuve: { nom: 'La Preuve', dit: 'Des indices, une seule conclusion.' },
  sonde: { nom: 'La Sonde', dit: 'Le Sphinx cache quelque chose : questionne-le.' },
  // « Et il ne se trompe jamais », jusqu'au 5 décembre 2026 : il se trompe désormais aux petits niveaux (`CHANCE_D_ERREUR_DU_SPHINX`).
  duel: { nom: 'Le Duel', dit: 'Tu joues contre lui. Plus bas, il ne se trompe plus.' },
  lettre: { nom: 'La Lettre', dit: 'Des mots, des chiffres, des codes.' },
}
export const ORDRE_DES_SOCLES = Object.keys(SOCLES) as Socle[]

/** De la plus facile à la plus dure : c'est le niveau qui dit de combien de paliers une énigme fait descendre. */
export type Niveau = 1 | 2 | 3 | 4 | 5

/** Ce que toute fiche dit, quel que soit son moule. Chaque moule y ajoute ses pièces. */
export interface Fiche {
  /** Son nom de code : il ne change jamais, les parties s'y rattachent. */
  id: string
  moule: string
  niveau: Niveau
  titre: string
  /** D'où vient l'énigme : un auteur, un titre, une année — ou le modèle dont le programme l'a tirée. */
  source: string
  /** Ce que le Sphinx raconte avant qu'on joue, phrase par phrase. */
  recit: readonly string[]
  /** La règle en une ligne, écrite au-dessus du plateau. */
  regle: string
  /**
   * Une preuve ou une lettre se tranche d'une réponse : combien d'essais pour descendre. Au-delà, on essaie autant
   * qu'on veut — le sable ne vient plus que de la langue au chat (`peutDescendre`, le 30 novembre 2026).
   */
  essais?: number
  /** Une sonde : combien de questions au plus. */
  coupsMax?: number
  /** Une énigme sans solution, et il faut le dire. */
  impossible?: boolean
  /** La solution en mots, quand elle ne se rejoue pas sur le plateau. */
  explication?: readonly string[]
  /** Fabriquée par son moule (`tirer`), pas écrite : c'est par elles que le puits n'a pas de fond. */
  tiree?: boolean
  /** Sa famille dans son moule (`Moule.familles`), quand le moule en a : l'atelier les range par elle. */
  famille?: string
  /**
   * Un duel où le Sphinx peut se tromper (`riposteDuSphinx`) : jamais écrit sur une fiche — posé sur sa copie par les
   * règles sous lesquelles la partie a commencé (`sousSesRegles`, `shared/puits/catalogue.ts`). Une partie d'avant garde
   * son Sphinx sans faute : son rejeu ne change jamais.
   */
  faillible?: true
  /**
   * Un chemin qui se réussit d'une traite : s'y faire prendre, même une fois, coûte la troisième étoile de la partie
   * (`etoilesDe`). Pour les salles où l'on ne voit pas ce qui guette — les gardiens dans le noir, le 6 décembre 2026,
   * « je veux que les gens y arrivent d'un coup » : sans ce prix, se faire prendre exprès montrait ce que la salle cache.
   * Observer reste gratuit : attendre, puis « Du début », n'est pas une défaite.
   */
  dUneTraite?: true
}

export type Fin = { gagne: true } | { perdu: string } | null
export type Joue<E> = { etat: E; refus?: undefined } | { refus: string; etat?: undefined }

/** Ce que le programme sait d'une fiche avant qu'elle entre. */
export interface Verdict<C = unknown> {
  ok: boolean
  /** Le plus petit nombre de coups (un chemin), de pièces (une pose), de questions qui suffit toujours (une sonde). */
  coups?: number
  /** Une suite de coups qui gagne, que `jouer` accepte un à un. */
  solution?: C[]
  note?: string
}

/**
 * Un moule. Sa règle ne connaît que de vrais coups : ce qu'on choisit à l'écran
 * avant de jouer — qui embarque, quelle cruche on tient — vit dans l'écran, pas
 * ici. C'est ce qui rend une partie rejouable d'après la seule liste de ses coups.
 */
export interface Moule<F extends Fiche = Fiche, E = unknown, C = unknown> {
  cle: string
  /** Sa catégorie, telle qu'on la lit : « Les traversées ». */
  nom: string
  socle: Socle
  /** Ce que compte un coup, au singulier et au pluriel. */
  unite: readonly [string, string]
  /** `tour` compte les fois où le joueur a recommencé : un secret s'y retire. */
  depart(f: F, tour: number): E
  jouer(f: F, e: E, coup: C): Joue<E>
  fini(f: F, e: E): Fin
  /** Tous les coups permis : c'est par là qu'un chemin se résout. */
  coups?(f: F, e: E): C[]
  /** Un état en peu de mots, quand son JSON pèserait sur le parcours. */
  signature?(e: E): string
  /** Dans un duel, le coup du Sphinx. Son hasard lui est donné : le serveur doit pouvoir le rejouer. */
  riposte?(f: F, e: E, hasard: () => number): C
  /**
   * Dans un duel : celui qui doit jouer d'ici peut-il gagner, quoi que fasse l'autre ? De quoi dire, après une défaite,
   * à quel coup la partie a tourné (`tournantDe`) — jamais quel coup il fallait jouer.
   */
  peutGagner?(f: F, e: E): boolean
  verifier?(f: F): Verdict<C>
  /** Fabrique une énigme : même graine, même énigme. */
  tirer?(graine: number, niveau: Niveau): F
  /** Ce que l'en-tête dit à la place du compte des coups (« 12 min sur 18 »). */
  jauge?(f: F, e: E): string | null
  /**
   * Ce qu'un chemin compte à la place de ses coups, quand ses coups ne sont pas son chemin : le scarabée se programme
   * instruction par instruction — en graver, en effacer, le lancer —, et c'est la longueur du programme qui se compare
   * au plus court, pas le nombre de retouches (`etoilesDe`, `compteurDe`, `bilanDe`).
   */
  mesure?(f: F, e: E): number
  /** Le pas que le Sphinx souffle de cet état, quand le parcours du socle n'y suffit pas (`indiceDe`) : null s'il n'en sait rien. */
  indice?(f: F, e: E): C | null
  /**
   * Ses familles, dans l'ordre de l'atelier, quand ses énigmes écrites sont trop nombreuses pour une seule liste (les
   * devinettes, des centaines) : chaque fiche dit la sienne (`Fiche.famille`).
   */
  familles?: Readonly<Record<string, { readonly nom: string; readonly dit: string }>>
}

/** Un moule dont on ne sait pas le détail : ce que le serveur et l'écran manient, chaque moule ayant sa fiche, son état et son coup. */
export type MouleQuelconque = Moule<any, any, any>

/**
 * Un moule à secret : sa fiche, ou l'état qu'il en tire, porte ce qu'il faut
 * trouver — un code caché, le nom du menteur, une lettre en clair. Il vit au
 * serveur seul (`server/src/core/secretsDuPuits/`) : le téléphone n'en reçoit
 * que deux vues, que le moule écrit champ par champ (invariant 1), et chaque
 * coup s'y juge au serveur, sans rien rejouer sur le téléphone.
 */
export interface MouleASecret<F extends Fiche = Fiche, E = unknown, C = unknown, FV extends Fiche = Fiche, EV = unknown> extends Moule<F, E, C> {
  /** La fiche telle que le téléphone la reçoit : de quoi la raconter et dessiner son plateau, sans rien de sa réponse. */
  vue(f: F): FV
  /**
   * L'état tel que le téléphone le reçoit : ce qu'il a joué, et ce que le Sphinx lui a répondu. `souffles` compte les
   * pas soufflés de toute la partie (`Rejeu.indices`) : ce qu'ils ont révélé survit à une réponse fausse, qui fait
   * repartir l'état.
   */
  voir(f: F, e: E, souffles?: number): EV
  /**
   * Le Sphinx y souffle : le coup `{ souffle: true }`, envoyé comme un pas soufflé (`indice`), est permis, et la vue
   * d'après dit ce qu'il révèle. Un moule à secret n'a pas sa règle au téléphone : c'est ici qu'il le dit.
   */
  souffle?: { readonly max: number }
  /** Ce qui se révèle une fois la partie finie, pas à pas : la réponse et son pourquoi. Sans elle, l'explication de la fiche. */
  reveler?(f: F, e: E): readonly string[]
  /**
   * Les champs de sa fiche et de son état qui portent la réponse (`reponse`, `secret`…) : aucune vue ne les a, à aucune
   * profondeur, ni `explication` — le banc d'essai et `puits-secrets.test.ts` les y cherchent.
   */
  secrets: readonly string[]
}
export type SecretQuelconque = MouleASecret<any, any, any, any, any>

/* ------------------------------------------------------------------ */
/* Le hasard, toujours le même pour une même graine                    */
/* ------------------------------------------------------------------ */

/** Une énigme tirée se retrouve telle quelle : le palier 40 du puits est le même à chaque visite, sur le serveur comme au téléphone. */
export function alea(graine: number): () => number {
  let a = (graine >>> 0) || 1
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
export const entier = (hasard: () => number, a: number, b: number): number => a + Math.floor(hasard() * (b - a + 1))
export const parmi = <T>(hasard: () => number, liste: readonly T[]): T => liste[Math.floor(hasard() * liste.length)]!
export function melanger<T>(hasard: () => number, liste: readonly T[]): T[] {
  const l = liste.slice()
  for (let i = l.length - 1; i > 0; i--) {
    const j = Math.floor(hasard() * (i + 1))
    ;[l[i], l[j]] = [l[j]!, l[i]!]
  }
  return l
}
/** Une graine tirée d'un texte : le hasard d'une partie se retrouve d'après son nom. */
export function graineDe(texte: string): number {
  let h = 2166136261
  for (let i = 0; i < texte.length; i++) h = Math.imul(h ^ texte.charCodeAt(i), 16777619)
  return h >>> 0
}

/* ------------------------------------------------------------------ */
/* Résoudre                                                            */
/* ------------------------------------------------------------------ */

const signatureDe = <E>(m: Moule<Fiche, E, unknown>, e: E): string => (m.signature ? m.signature(e) : JSON.stringify(e))

/** Le plus court chemin d'une fiche : null si elle n'a pas de solution (ou si le parcours dépasse `max` états). */
export function plusCourt<F extends Fiche, E, C>(m: Moule<F, E, C>, f: F, max = 400_000): { coups: number; solution: C[] } | null {
  return plusCourtDepuis(m, f, m.depart(f, 0), max)
}

/** Le plus court chemin d'un état quelconque jusqu'au but : c'est par lui que le Sphinx souffle le pas suivant. */
export function plusCourtDepuis<F extends Fiche, E, C>(m: Moule<F, E, C>, f: F, depart: E, max = 400_000): { coups: number; solution: C[] } | null {
  if (!m.coups) return null
  const sig = (e: E) => signatureDe(m as unknown as Moule<Fiche, E, unknown>, e)
  const vus = new Map<string, { d: string; coup: C } | null>([[sig(depart), null]])
  let front: E[] = [depart]
  let profondeur = 0
  while (front.length && vus.size <= max) {
    const suivant: E[] = []
    for (const e of front) {
      const fin = m.fini(f, e)
      if (fin && 'gagne' in fin) {
        const solution: C[] = []
        for (let k = sig(e); vus.get(k); k = vus.get(k)!.d) solution.unshift(vus.get(k)!.coup)
        return { coups: profondeur, solution }
      }
      for (const coup of m.coups(f, e)) {
        const r = m.jouer(f, e, coup)
        if (!r.etat) continue
        const apres = m.fini(f, r.etat)
        if (apres && 'perdu' in apres) continue
        const k = sig(r.etat)
        if (vus.has(k)) continue
        vus.set(k, { d: sig(e), coup })
        suivant.push(r.etat)
      }
    }
    front = suivant
    profondeur++
  }
  return null
}

/** Ce que le programme sait d'une fiche : son moule le dit, sinon le plus court chemin. */
export function verifier<F extends Fiche, E, C>(m: Moule<F, E, C>, f: F): Verdict<C> {
  if (m.verifier) return m.verifier(f)
  const r = plusCourt(m, f)
  return r ? { ok: true, coups: r.coups, solution: r.solution } : { ok: false, note: 'aucune solution' }
}

/* ------------------------------------------------------------------ */
/* Rejouer                                                             */
/* ------------------------------------------------------------------ */

/** Où en est une partie, d'après la seule liste de ses coups. */
export interface Rejeu<E> {
  etat: E
  /** Les coups qui ont compté depuis le dernier départ (un coup annulé ne compte plus). */
  coups: number
  /** Les fois où l'énigme est repartie du début : une défaite, ou « Recommencer ». */
  tours: number
  /** Les défaites : dans un duel, les parties perdues ; ailleurs, les essais dépensés. */
  defaites: number
  /** Les pas que le Sphinx a soufflés, de toute la partie : un seul, et la troisième étoile est perdue. */
  indices: number
  fin: Fin
}

/** Le hasard du Sphinx à tel coup de telle partie : le même au téléphone et au serveur. */
export const hasardDuCoup = (graine: number, rang: number): (() => number) => alea(graine * 31 + rang * 7919 + 1)

/**
 * Ce que les essais d'avant ont coûté, quand la liste ne les garde plus (`tasser`) : combien de gestes la précédaient
 * (`avant` — le hasard d'un duel se tire au rang de chaque geste, compté depuis le départ de la partie), et où en
 * étaient ses comptes au départ de l'essai en cours.
 */
export interface Report { avant: number; tours: number; defaites: number; indices: number }

/**
 * Un geste d'une partie : un coup du moule — joué par le joueur, ou soufflé par
 * le Sphinx (`indice`) —, l'énigme reprise du début, ou le dernier coup annulé.
 * Le serveur rejoue les quatre : c'est la liste qui dit ce que la partie a coûté.
 * Le cinquième, `report`, n'est pas un geste du joueur : le serveur seul l'écrit, en tête d'une liste qu'il a tassée
 * (`tasser`) — venu d'un téléphone, il effacerait des défaites.
 */
export type Geste<C = unknown> = { coup: C; indice?: true } | { recommence: true } | { annule: true } | { report: Report }

/** Ce qu'un report en tête décale : le rang d'un geste se compte depuis le départ de la partie, pas depuis la tête de la liste. */
function decalageDe(gestes: readonly Geste[]): number {
  const tete = gestes[0]
  return tete && 'report' in tete ? tete.report.avant - 1 : 0
}
/**
 * Combien de gestes une partie compte depuis son départ, ceux qu'un report a remplacés compris : le téléphone et le
 * serveur se disent où ils en sont par ce nombre (`depuis`, `IssueDesGestes.gestes`), jamais par la longueur d'une liste
 * — le serveur a pu tasser la sienne pendant que le téléphone gardait la sienne entière.
 */
export const compteDe = (gestes: readonly Geste[]): number => gestes.length + decalageDe(gestes)
/** Les gestes d'une liste à partir de tel rang, compté depuis le départ de la partie : ce que l'autre ne tient pas encore. */
export const depuisLeRang = <C>(gestes: readonly Geste<C>[], rang: number): Geste<C>[] => gestes.slice(Math.max(0, rang - decalageDe(gestes)))
/** Les gestes d'une liste jusqu'à tel rang, compté de même : ce que l'autre en a gardé. */
export const jusquAuRang = <C>(gestes: readonly Geste<C>[], rang: number): Geste<C>[] => gestes.slice(0, Math.max(0, rang - decalageDe(gestes)))

/**
 * « Annuler » : le dernier coup d'un chemin ou d'une pose se reprend (le doigt qui glisse au neuvième pas d'une
 * traversée faisait tout recommencer). Une pose l'a depuis la tablée du 30 novembre 2026 : on y ôtait une reine ou on y
 * vidait une case, mais un trait tracé restait tracé, et une allumette posée ne revenait qu'en refaisant le
 * déplacement à l'envers. Il ne change pas sa note : les étoiles d'une pose comptent ses départs (`tours`), jamais ses
 * coups (`etoilesSansAide`), et annuler n'en fait pas un — l'impasse d'un trait, elle, est une défaite qui fait
 * repartir l'énigme et vide ce qui s'annule (`repartir`) : sa troisième étoile ne se rachète pas d'un « Annuler ».
 * « C'est impossible » (le damier, le trait) finit la partie : rien ne s'annule après. Jamais dans un duel, où l'on
 * reprendrait son coup après avoir vu la riposte, ni dans une énigme à secret (`vue`), qui a appris ce qu'elle a demandé.
 */
export const peutAnnuler = (m: Pick<Moule, 'socle' | 'riposte'> & Partial<Pick<SecretQuelconque, 'vue'>>): boolean =>
  (m.socle === 'chemin' || m.socle === 'pose') && !m.riposte && !m.vue

/**
 * Rejoue une partie depuis son départ. C'est le seul chemin : le téléphone y
 * passe pour montrer l'énigme, le serveur pour la juger — une partie qu'on dit
 * gagnée l'est parce que ses coups, rejoués ici, mènent au but.
 * Un geste refusé arrête le rejeu et se rend (`refus`) : la liste était fausse.
 * Il dit aussi où commence l'essai en cours (`debut`, sa place dans la liste) et ce que les essais d'avant ont coûté
 * (`report`) : de quoi tasser la liste (`tasser`).
 */
export function rejouer<F extends Fiche, E, C>(m: Moule<F, E, C>, f: F, graine: number, gestes: readonly Geste<C>[]): Rejeu<E> & { refus?: string; lus: number; debut: number; report: Report } {
  let tours = 0
  let defaites = 0
  let coups = 0
  let indices = 0
  let etat = m.depart(f, 0)
  let fin: Fin = null
  let lus = 0
  // L'essai en cours : où il commence dans la liste, et ce que les pas soufflés comptaient à son départ — ceux qu'on
  // souffle depuis se recomptent en rejouant ce qui reste.
  let debut = 0
  let indicesAuDepart = 0
  // Ce qu'un report a remplacé : le hasard d'une riposte se tire au rang du geste dans la partie, pas dans la liste.
  let decalage = 0
  // Les états d'avant chaque coup depuis le dernier départ : « Annuler » y revient. Une défaite ou « Recommencer » la vide.
  let avant: E[] = []
  const repartir = (place: number) => { tours++; coups = 0; etat = m.depart(f, tours); fin = null; avant = []; debut = place + 1; indicesAuDepart = indices }
  // Les défaites et les tours ne bougent qu'en repartant : ceux d'ici sont ceux du départ de l'essai.
  const ici = (refus?: string) => ({ etat, coups, tours, defaites, indices, fin, lus, debut, report: { avant: debut + decalage, tours, defaites, indices: indicesAuDepart }, ...(refus !== undefined && { refus }) })
  for (const [place, geste] of gestes.entries()) {
    // Une partie gagnée ne se rejoue pas ; une défaite, elle, a déjà fait repartir l'énigme.
    if (fin && 'gagne' in fin) return ici('La partie est finie.')
    if ('report' in geste) {
      // Ce que le serveur a mis en tête d'une liste tassée, et là seulement : ailleurs, la liste est fausse.
      if (place !== 0) return ici('Ces coups ne se lisent pas.')
      ;({ tours, defaites, indices } = geste.report)
      indicesAuDepart = indices
      decalage = geste.report.avant - 1
      etat = m.depart(f, tours)
      debut = 1
      lus++
      continue
    }
    if ('recommence' in geste) {
      // Un duel commencé qu'on recommence est une partie laissée au Sphinx : sans quoi on essayait ses ripostes et l'on
      // repartait juste avant de perdre, trois étoiles au bout (la revue du 29 novembre 2026).
      if (m.riposte && coups > 0) defaites++
      repartir(place)
      lus++
      continue
    }
    if ('annule' in geste) {
      if (!peutAnnuler(m)) return ici('Ici, un coup joué ne se reprend pas.')
      const precedent = avant.pop()
      if (precedent === undefined) return ici('Il n’y a rien à annuler.')
      etat = precedent
      coups--
      fin = null
      lus++
      continue
    }
    const r = m.jouer(f, etat, geste.coup)
    if (!r.etat) return ici(r.refus)
    avant.push(etat)
    etat = r.etat
    coups++
    if (geste.indice === true) indices++
    lus++
    fin = m.fini(f, etat)
    if (!fin && m.riposte) {
      const reponse = m.jouer(f, etat, m.riposte(f, etat, hasardDuCoup(graine, place + decalage)))
      if (reponse.etat) { etat = reponse.etat; fin = m.fini(f, etat) }
    }
    if (fin && 'perdu' in fin) {
      defaites++
      // Des essais épuisés ne l'ensablent plus : elle repart, autant de fois qu'on veut (le choix du propriétaire du
      // 30 novembre 2026 — « réessayer plus tard cette énigme sans en dévoiler le résultat »). Seule la langue au chat
      // montre la réponse ; les essais disent jusqu'où une corde fait descendre (`peutDescendre`).
      const perdue = fin
      repartir(place)
      fin = lus === gestes.length ? perdue : null
    }
  }
  return ici()
}

/**
 * Une liste tassée : l'essai en cours, et en tête ce que les essais d'avant ont coûté (`Report`). Rejouée, elle mène au
 * même état, aux mêmes comptes et aux mêmes ripostes que la liste entière — sa suite aussi : « Annuler » ne remontait
 * déjà pas au-delà d'un départ. Le serveur ne tasse que ce qui dépasse sa borne (`GESTES_MAX`) : jusqu'au 5 décembre
 * 2026 il gardait tout, « Du début » n'était qu'un geste de plus, et une partie arrivée à la borne refusait pour
 * toujours le coup suivant — « recommence-la », disait-il, et recommencée elle le redisait (le retour d'un joueur, sur
 * une grille du jour et de la nuit résolue deux fois). `r` est le rejeu de cette liste même, lue jusqu'au bout.
 */
export function tasser<C>(gestes: readonly Geste<C>[], r: { debut: number; report: Report }): Geste<C>[] {
  // Un seul geste avant l'essai en cours : un report à sa place ne raccourcirait rien.
  if (r.debut <= 1) return gestes.slice()
  return [{ report: r.report }, ...gestes.slice(r.debut)]
}

/* ------------------------------------------------------------------ */
/* Le Sphinx d'un duel                                                 */
/* ------------------------------------------------------------------ */

/**
 * La chance que le Sphinx laisse passer une faute du joueur, niveau par niveau : quand il a un coup qui gagne, celle
 * de jouer autre chose — un choix de produit (`docs/reference/baremes.md`), arrêté avec le propriétaire le 5 décembre
 * 2026. Jusque-là il ne se trompait jamais, à aucun niveau : qui commence pouvait toujours gagner, mais une seule faute
 * perdait la partie, et un joueur qui cherche gagnait une partie sur vingt au premier niveau de la tablette, trois sur
 * mille au quatrième (« le seul moyen de gagner, c'est que l'adversaire fasse une erreur, et je crois bien qu'il est
 * programmé pour ne pas en faire », un joueur). Au plus haut niveau, il ne se trompe toujours pas.
 */
export const CHANCE_D_ERREUR_DU_SPHINX: Readonly<Record<Niveau, number>> = { 1: 0.6, 2: 0.4, 3: 0.25, 4: 0.1, 5: 0 }

/**
 * La riposte du Sphinx, parmi ses coups permis (`tous`) : un de ceux qui gagnent (`bons`) s'il en a — sauf, dans une
 * partie où il peut se tromper (`Fiche.faillible`), la fois où il en joue un autre —, sinon n'importe lequel. `bons`
 * est fait des mêmes objets que `tous`. Une partie d'avant (sans `faillible`) tire son hasard comme avant, un seul
 * appel : son rejeu ne change pas.
 */
export function riposteDuSphinx<C>(f: Pick<Fiche, 'niveau' | 'faillible'>, hasard: () => number, bons: readonly C[], tous: readonly C[]): C {
  if (!bons.length) return parmi(hasard, tous)
  if (f.faillible) {
    const autres = tous.filter(c => !bons.includes(c))
    // Le tirage se fait à chaque riposte, même là où il ne peut pas se tromper : la suite du hasard n'en dépend pas.
    if (hasard() < CHANCE_D_ERREUR_DU_SPHINX[f.niveau] && autres.length) return parmi(hasard, autres)
  }
  return parmi(hasard, bons)
}

/**
 * À quel coup du joueur une partie perdue a tourné : le dernier où il pouvait encore gagner et a laissé au Sphinx de
 * quoi le battre — le dernier, parce qu'un Sphinx faillible a pu lui rendre la main entre-temps. `gestes` finit par le
 * coup qui a perdu la partie. Rien de la solution : on apprend où chercher, pas quoi jouer. Null là où le moule ne sait
 * pas le dire (`peutGagner`).
 */
export function tournantDe<F extends Fiche, E, C>(m: Moule<F, E, C>, f: F, graine: number, gestes: readonly Geste<C>[]): number | null {
  if (!m.peutGagner || !m.riposte || !gestes.length) return null
  const dernier = gestes.length - 1
  // La partie perdue commence où commençait l'essai en cours avant son dernier coup : ce coup-là a déjà fait repartir l'énigme.
  const debut = rejouer(m, f, graine, gestes.slice(0, dernier)).debut
  let tournant: number | null = null
  let coups = 0
  for (let place = debut; place <= dernier; place++) {
    const geste = gestes[place]!
    if (!('coup' in geste)) continue
    const avant = rejouer(m, f, graine, gestes.slice(0, place)).etat
    const joue = m.jouer(f, avant, geste.coup)
    if (!joue.etat) return null
    coups++
    const fin = m.fini(f, joue.etat)
    const perdLa = fin ? 'perdu' in fin : m.peutGagner(f, joue.etat)
    if (perdLa && m.peutGagner(f, avant)) tournant = coups
  }
  return tournant
}

/**
 * Le pas que le Sphinx souffle, de l'état où l'on est : celui du moule s'il sait le dire (`Moule.indice`) ; sinon,
 * pour un chemin, le pas suivant de sa solution si l'on est encore dessus, ou le premier pas du plus court chemin
 * d'ici. Null quand il n'en sait rien — une pose sans `indice`, un chemin trop vaste pour être parcouru sur un
 * téléphone : la page n'offre alors pas d'indice — ou, dans un duel, d'une position que plus aucun coup ne gagne. Le damier et le trait n'en ont pas, et n'en auront pas sans le
 * donner à toutes leurs fiches : ils ont des énigmes « C'est impossible », et un indice offert sur l'une et refusé
 * sur l'autre dirait laquelle l'est (« Une énigme sans solution se gagne en le disant », règle `puits.md`).
 */
export function indiceDe<F extends Fiche, E, C>(m: Moule<F, E, C>, f: F, verdict: Verdict<C>, etat: E): C | null {
  if (m.indice) return m.indice(f, etat)
  if (!peutSouffler(m)) return null
  if (m.fini(f, etat)) return null
  const sig = (e: E) => signatureDe(m as unknown as Moule<Fiche, E, unknown>, e)
  const cherche = sig(etat)
  // Sur le chemin de la solution connue : le pas suivant, sans rien parcourir — et des indices suivis y restent.
  if (verdict.solution) {
    let e = m.depart(f, 0)
    for (const coup of verdict.solution) {
      if (sig(e) === cherche) return coup
      const r = m.jouer(f, e, coup)
      if (!r.etat) break
      e = r.etat
    }
  }
  return plusCourtDepuis(m, f, etat, ETATS_POUR_UN_INDICE)?.solution[0] ?? null
}
/** Le Sphinx ne souffle que là où il sait trouver le pas suivant : un chemin qui dit ses coups, ou un moule qui sait le dire. */
export const peutSouffler = (m: Pick<Moule, 'socle' | 'riposte' | 'coups' | 'indice'>): boolean => !!m.indice || (m.socle === 'chemin' && !m.riposte && !!m.coups)
/** Ce que le téléphone parcourt au plus pour souffler un pas, d'un état qui n'est pas sur la solution connue. */
const ETATS_POUR_UN_INDICE = 200_000

/**
 * Ce qu'une recherche a déjà visité, et ce qu'elle peut visiter au plus : passé `max`, elle s'arrête. Une pose qui
 * souffle cherche toutes ses façons de finir pour viser la plus proche de ce qu'on a posé (`Moule.indice` de
 * l'échiquier, du carré) ; bornée, elle ne gèle pas le téléphone — au pire, le Sphinx vise parmi celles qu'il a vues.
 */
export interface Visites { faites: number; readonly max: number }
/**
 * Les nœuds qu'une pose parcourt au plus pour trouver ses façons de finir, une fois par fiche, au premier indice. Un
 * nœud ne joue aucun coup — il pose une pièce ou un nombre et compte ce qui reste —, bien moins cher qu'un état du
 * parcours d'un chemin (`ETATS_POUR_UN_INDICE`). Le 30 novembre 2026, la fiche écrite la plus vaste en visitait les
 * quatre cinquièmes, à peu près ce que `verifier` venait d'y parcourir en ouvrant l'énigme ; une énigme tirée de niveau
 * 5, quelques milliers au plus (`puits-enigmes.test.ts` les compte).
 */
export const VISITES_POUR_UN_INDICE = 2_000_000
/** Une visite de plus : fausse quand la recherche a passé sa borne, et doit s'arrêter là. */
export const visiter = (v: Visites | undefined): boolean => !v || ++v.faites <= v.max

/* ------------------------------------------------------------------ */
/* Compter                                                             */
/* ------------------------------------------------------------------ */

/** Le niveau qu'un palier vise : il monte d'un cran tous les six paliers. */
export const niveauDuPalier = (palier: number): Niveau => Math.min(5, 1 + Math.floor(palier / PALIERS_PAR_NIVEAU)) as Niveau
export const PALIERS_PAR_NIVEAU = 6

/** Trois niveaux tendus par un palier, du plus sage au plus dur. */
export type NiveauxTendus = readonly [Niveau, Niveau, Niveau]

/**
 * Les paliers du premier souffle : les cordes y tendent 1, 2 et 3, toujours — on apprend le puits avant d'y tirer au
 * sort. Au-delà, les niveaux se tirent (`NIVEAUX_DES_CORDES`).
 */
export const PALIERS_DU_PREMIER_SOUFFLE = 12
/** Le palier où les niveaux tirés atteignent leurs chances du fond (`NIVEAUX_DES_CORDES`) : l'entrée de l'Obsidienne. */
export const PALIER_DES_CHANCES_DU_FOND = 250
/**
 * Les trois niveaux qu'un palier peut tendre, et leurs chances — un choix de produit (le 1er décembre 2026, le
 * propriétaire : « dès que l'on descend un peu on a plus du tout d'énigme facile, c'est dommage. J'aimerais avoir de la
 * variété à chaque fois »). La plus sage entre 1 et 3, celle du milieu entre 2 et 4, la plus dure entre 3 et 5, toujours
 * distinctes : les dix façons de les ranger. Chacune a deux poids, au palier 12 (`haut`) et au fond (`fond`), et la
 * profondeur passe de l'un à l'autre : elle déplace les chances, elle ne ferme aucun niveau. Mesuré sur des milliers de
 * paliers : au fond, la plus sage est de niveau 1 ou 2 sept paliers sur dix (de niveau 1 plus d'un sur quatre), la plus
 * dure de niveau 5 quatre sur cinq, garantie comprise (`PALIER_DU_CINQ_GARANTI`), et les dix façons paraissent. Le
 * risque reste au rang : la plus sage fait descendre d'un palier, quel que soit son niveau (`chuteDe`).
 */
export const NIVEAUX_DES_CORDES: readonly { niveaux: NiveauxTendus; haut: number; fond: number }[] = [
  { niveaux: [1, 2, 3], haut: 2, fond: 0.5 },
  { niveaux: [1, 2, 4], haut: 2, fond: 0.5 },
  { niveaux: [1, 2, 5], haut: 1, fond: 0.5 },
  { niveaux: [1, 3, 4], haut: 2, fond: 1 },
  { niveaux: [1, 3, 5], haut: 1, fond: 1 },
  { niveaux: [1, 4, 5], haut: 0.5, fond: 1 },
  { niveaux: [2, 3, 4], haut: 4, fond: 2 },
  { niveaux: [2, 3, 5], haut: 2, fond: 2 },
  { niveaux: [2, 4, 5], haut: 1, fond: 3 },
  { niveaux: [3, 4, 5], haut: 1, fond: 5 },
]
/**
 * Passé ce palier, jamais deux paliers d'affilée sans une corde de niveau 5 : la plus dure du second le devient. Ce
 * qui ne se gagne qu'au plus haut niveau garde un passage à chaque pas de la descente, comme quand la plus dure était
 * toujours de niveau 5 (avant le 1er décembre 2026).
 */
export const PALIER_DU_CINQ_GARANTI = 18

/** Les niveaux qu'un palier tire, avant la garantie du niveau 5 : la même chose pour tous, à chaque visite. */
function niveauxTires(palier: number): NiveauxTendus {
  if (palier < PALIERS_DU_PREMIER_SOUFFLE) return [1, 2, 3]
  const t = Math.min(1, (palier - PALIERS_DU_PREMIER_SOUFFLE) / (PALIER_DES_CHANCES_DU_FOND - PALIERS_DU_PREMIER_SOUFFLE))
  const poids = NIVEAUX_DES_CORDES.map(n => n.haut + (n.fond - n.haut) * t)
  let reste = alea(graineDe(`niveaux des cordes|${palier}`))() * poids.reduce((a, p) => a + p, 0)
  for (const [i, p] of poids.entries()) {
    reste -= p
    if (reste < 0) return NIVEAUX_DES_CORDES[i]!.niveaux
  }
  return NIVEAUX_DES_CORDES[NIVEAUX_DES_CORDES.length - 1]!.niveaux
}

/**
 * Les trois niveaux qu'un palier tend, de la corde la plus sage à la plus dure, toujours distincts. Jusqu'au
 * 1er décembre 2026, trois crans voisins fixés par la profondeur — 1, 2, 3 ; 2, 3, 4 ; puis 3, 4, 5 pour toujours dès
 * le palier 18 : en descendant un peu, plus une énigme facile (le propriétaire, plus haut). Ils se tirent depuis
 * (`NIVEAUX_DES_CORDES`), un tirage par palier, le même pour tous et à chaque visite — « D'autres cordes » change les
 * énigmes, pas leurs niveaux : sinon on retirerait jusqu'à une plus dure de niveau 3. La chute se lit au rang
 * (`chuteDe`) : elle se lisait au niveau seul, et les trois cordes des douze premiers paliers disaient toutes « ↓ 1 »
 * (la revue du 29 novembre 2026).
 */
export function niveauxDuPalier(palier: number): NiveauxTendus {
  const tires = niveauxTires(palier)
  if (palier <= PALIER_DU_CINQ_GARANTI || tires[2] === 5 || niveauxTires(palier - 1)[2] === 5) return tires
  return [tires[0], tires[1], 5]
}
/**
 * Ce qu'on fait dans une corde. Depuis le 5 décembre 2026, les trois cordes d'un palier en tendent une de chaque (le
 * choix du propriétaire, après les premiers retours de la production : « que les trois cordes, ça soit à chaque fois
 * un thème, dont une est à chaque fois une énigme » ; « dans deviner, que ça soit vraiment énigmes ») :
 *   - à deviner : une énigme en mots, dont on tape la réponse — les devinettes, et elles seules ;
 *   - à déduire : une seule bonne réponse, qu'on prouve en réfléchissant — les preuves, les sondes, les codes, et les
 *     poses qui sont des grilles de logique ;
 *   - à manœuvrer : une suite de gestes qui est la solution — les chemins, les duels, et les poses où l'on manipule.
 * Jusque-là, chaque genre avait la même chance de tenir une corde : sur trente-cinq, les devinettes en tenaient une sur
 * vingt, et un palier pouvait tendre trois grilles.
 */
export type SorteDeCorde = 'deviner' | 'deduire' | 'manoeuvrer'
export const SORTES_DE_CORDES: Readonly<Record<SorteDeCorde, { nom: string; dit: string }>> = {
  deviner: { nom: 'À deviner', dit: 'Une énigme en mots : on tape sa réponse.' },
  deduire: { nom: 'À déduire', dit: 'Une seule bonne réponse, qu’on prouve.' },
  manoeuvrer: { nom: 'À manœuvrer', dit: 'Une suite de gestes, jusqu’au but.' },
}
export const ORDRE_DES_SORTES = Object.keys(SORTES_DE_CORDES) as SorteDeCorde[]
/** La seule catégorie qu'on devine : des énigmes en mots, écrites par des humains. */
const SE_DEVINE = 'devinette'
/** Les poses où l'on manipule — une allumette qu'on déplace, un trait qu'on trace — : les autres sont des grilles de logique. */
const POSES_QUI_SE_MANOEUVRENT: ReadonlySet<string> = new Set(['allumettes', 'trait'])
/**
 * La sorte de corde d'un genre, de son socle — sauf la devinette, la seule lettre qu'on devine, et les deux poses qui
 * se manœuvrent. Un genre de plus prend la sorte de son socle : une pose de plus est « à déduire » tant qu'elle n'entre
 * pas dans `POSES_QUI_SE_MANOEUVRENT`, et `puits-enigmes.test.ts` tient la liste de chaque sorte, pour qu'il s'y range
 * exprès.
 */
export function sorteDeCorde(m: Pick<Moule, 'cle' | 'socle'>): SorteDeCorde {
  if (m.cle === SE_DEVINE) return 'deviner'
  if (m.socle === 'chemin' || m.socle === 'duel') return 'manoeuvrer'
  if (m.socle === 'pose') return POSES_QUI_SE_MANOEUVRENT.has(m.cle) ? 'manoeuvrer' : 'deduire'
  return 'deduire'
}
/**
 * La sorte de chacune des trois cordes d'un palier, de la plus sage à la plus dure : le risque tourne entre elles —
 * à sorte fixe, la devinette serait toujours la sortie facile, ou toujours la corde qu'on évite. Tiré de la graine du
 * palier, comme ses niveaux (`niveauxDuPalier`) : le même pour tous et à chaque visite, « D'autres cordes » ne le
 * change pas.
 */
export function sortesDuPalier(palier: number): readonly [SorteDeCorde, SorteDeCorde, SorteDeCorde] {
  const [a, b, c] = melanger(alea(graineDe(`sortes des cordes|${palier}`)), ORDRE_DES_SORTES)
  return [a!, b!, c!]
}

/**
 * De combien de paliers une énigme fait descendre : son rang parmi les trois
 * niveaux que tend le palier où on l'a prise — la plus sage d'un, celle à sa
 * mesure de deux, la plus dure de trois. Un niveau hors de ces trois (une énigme
 * de l'atelier reprise comme corde) prend le rang le plus proche, le plus sage
 * des deux à égale distance : les niveaux tirés ne se suivent plus (1, 3, 5).
 */
export function chuteDe(niveau: Niveau, palier: number): number {
  const tendus = niveauxDuPalier(palier)
  let rang = 0
  for (let i = 1; i < 3; i++) if (Math.abs(niveau - tendus[i]!) < Math.abs(niveau - tendus[rang]!)) rang = i
  return rang + 1
}
/** Ce qu'un palier pèse sous le sable, pour le dire en mètres. */
export const METRES_PAR_PALIER = 5

/**
 * De combien de paliers une énigme **écrite** fait descendre hors d'une corde de son palier — à l'atelier, ou reprise
 * d'un palier qu'on a quitté —, **la première fois qu'on la trouve** (le choix du propriétaire du 5 décembre 2026 :
 * « j'aimerais que l'atelier compte dans les paliers », et « une devinette, un palier : c'est mérité si on trouve »).
 * Un seul, quel que soit son niveau : prise en corde, la même énigme en vaut jusqu'à trois — le risque se paie au puits.
 * Un choix de produit (`docs/reference/baremes.md`).
 */
export const CHUTE_DE_L_ATELIER = 1
/**
 * Ce qu'une énigme ferait descendre hors d'une corde de son palier : `CHUTE_DE_L_ATELIER` tant qu'elle n'a jamais été
 * faite — ni trouvée, ni ensablée : la langue au chat montre sa solution, et la retaper ne prouve rien —, rien ensuite.
 * Une énigme inventée, jamais : il y en a sans fin, et l'atelier en tire à volonté.
 */
export const chuteHorsDUneCorde = (f: Pick<Fiche, 'tiree'>, faite: unknown): number => (!f.tiree && faite === undefined ? CHUTE_DE_L_ATELIER : 0)

/**
 * Un genre est fini quand chacune de ses énigmes écrites est résolue (`e` à `or`) — trouvée, ou **apprise** : résolue
 * après en avoir vu la solution (le choix du propriétaire du 5 décembre 2026, « Option A »). Ensablée, elle reste à
 * retenter. C'est ce qui ouvre ses inventions à l'atelier (« que d'abord les gens finissent toutes les énigmes dans
 * l'original avant de pouvoir inventer », « verrou par genre, c'est bien ») : le serveur le juge en commençant une
 * invention, la page le lit pour dessiner le verrou — la même règle des deux côtés. Un genre sans énigme écrite n'a
 * rien à finir. Un choix de produit (`docs/reference/baremes.md`).
 */
export const genreFini = (ecrites: readonly string[], faites: Readonly<Record<string, { e: string } | undefined>>): boolean => ecrites.every(enigme => faites[enigme]?.e === 'or')

/**
 * Une énigme à essais trouvée dans ses essais : elle ne fait descendre qu'ainsi, en corde comme à l'atelier. Au-delà,
 * elle se résout — son étoile, ce qu'elle rapporte —, mais on reste au palier : sans quoi des essais sans fin feraient
 * descendre à coup sûr — accuser chaque suspect des menteurs l'un après l'autre, et c'était une descente gratuite. Une
 * énigme sans essais (un chemin, une pose, un duel, une sonde) descend toujours.
 */
export const peutDescendre = (f: Pick<Fiche, 'essais'>, r: Pick<Rejeu<unknown>, 'defaites'>): boolean => f.essais == null || r.defaites < f.essais

/**
 * Les étoiles d'une énigme résolue, contre la meilleure façon possible — que le
 * programme connaît. Chaque socle la compte à sa manière : un chemin à ses
 * coups, un duel à ses parties perdues, une preuve à ses essais.
 */
export function etoilesDe(m: MouleQuelconque, f: Fiche, verdict: Verdict, r: Pick<Rejeu<unknown>, 'coups' | 'tours' | 'defaites'> & Partial<Pick<Rejeu<unknown>, 'indices' | 'etat'>>): 1 | 2 | 3 {
  const sans = etoilesSansAide(m, f, verdict, r)
  // Un pas soufflé, et la plus belle façon n'est plus à lui : deux étoiles au plus — jamais moins que ce qu'il a fait.
  return r.indices ? (Math.min(ETOILES_D_UN_PAS_SOUFFLE, sans) as 1 | 2 | 3) : sans
}
/** Les étoiles au plus d'une partie où le Sphinx a soufflé un pas : un choix de produit (`docs/reference/baremes.md`). */
export const ETOILES_D_UN_PAS_SOUFFLE = 2
function etoilesSansAide(m: MouleQuelconque, f: Fiche, verdict: Verdict, r: Pick<Rejeu<unknown>, 'coups' | 'tours' | 'defaites'> & Partial<Pick<Rejeu<unknown>, 'etat'>>): 1 | 2 | 3 {
  if (f.essais != null) return r.defaites === 0 ? 3 : r.defaites === 1 ? 2 : 1
  if (m.socle === 'duel') return r.defaites === 0 ? 3 : r.defaites <= 2 ? 2 : 1
  if (m.socle === 'sonde') return verdict.coups != null && r.coups <= verdict.coups ? 3 : 2
  if (m.socle === 'pose' || verdict.coups == null) return r.tours === 0 ? 3 : 2
  const n = mesureDe(m, f, r)
  const aSesPas = n <= verdict.coups ? 3 : n <= verdict.coups * 1.5 ? 2 : 1
  // D'une traite : une défaite dans la partie, et la plus belle façon n'est plus à lui — jamais moins que ses pas.
  return f.dUneTraite && r.defaites > 0 ? (Math.min(ETOILES_APRES_UNE_PRISE, aSesPas) as 1 | 2 | 3) : aSesPas
}
/** Les étoiles au plus d'un chemin à réussir d'une traite (`Fiche.dUneTraite`) où l'on s'est fait prendre : un choix de produit (`docs/reference/baremes.md`). */
export const ETOILES_APRES_UNE_PRISE = 2
/** Ce qu'une partie compte contre le plus court : ses coups, ou ce que son moule mesure à leur place (`Moule.mesure`). */
export const mesureDe = (m: MouleQuelconque, f: Fiche, r: Pick<Rejeu<unknown>, 'coups'> & Partial<Pick<Rejeu<unknown>, 'etat'>>): number =>
  m.mesure && r.etat !== undefined ? m.mesure(f, r.etat) : r.coups

export const pluriel = (n: number, mot: string, mots = mot + 's'): string => `${n} ${n > 1 ? mots : mot}`
