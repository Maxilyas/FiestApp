// Les devinettes : une lettre (socle `lettre`) qu'on ne déchiffre pas — on la
// devine. Des devinettes, des charades, des énigmes en vers, **toutes écrites
// par des humains** (le souhait du propriétaire du 29 novembre 2026 : « des
// centaines uniquement réalisées par des humains »), tirées de livres et de
// traditions du domaine public ou racontées avec nos mots, chacune citant sa
// source. Aucune ne se tire : il n'y a pas de `tirer`. Leur réserve,
// `server/content/puits/devinettes.json`, se range par
// `server/scripts/puits-devinettes.ts`, après un test à l'aveugle qui mesure
// leur niveau.
//
// Au serveur seul : la fiche porte la solution, les réponses acceptées, celles
// qui brûlent et le pourquoi. Le téléphone n'en reçoit que les vers et la forme
// que le Sphinx a soufflée. Une réponse se juge comme au Sphinx de l'accueil
// (`normaliser`, `core/sphinx.ts`) : sans casse, accents, ponctuation ni
// espaces, l'article de tête ôté ; une réponse qui brûle se dit sans coûter
// d'essai. Autant d'essais qu'on veut — trois pour qu'une corde fasse
// descendre —, et le Sphinx souffle jusqu'à trois pas — la longueur du mot, sa
// première lettre, sa dernière —, chacun une troisième étoile qui s'envole.
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { SERVEUR } from '../../racine'
import { normaliser } from '../sphinx'
import { tronquer } from '../../../../shared/avatars'
import { uneFauteAuPlus } from '../../../../shared/fautesDeFrappe'
import { FAMILLES_DES_DEVINETTES, type CoupDeDevinette, type DevinetteVu, type DevinetteVue, type FamilleDeDevinette, type FormeDeLaReponse } from '../../../../shared/puits/secrets/devinette'
import type { Joue, MouleASecret, Niveau, Verdict } from '../../../../shared/puits/socle'

export interface FicheDeDevinette extends DevinetteVue {
  /** La réponse telle qu'on l'annonce, avec son article. */
  solution: string
  /** Toutes les façons justes de la taper. */
  acceptees: readonly string[]
  /** Ce qui brûle : voisin, pas juste — sans coûter d'essai. */
  presque: readonly string[]
  /** Le découpage d'une charade. */
  cle?: string
  /** Ce qui explique chaque image. */
  pourquoi: readonly string[]
  /**
   * La fiche telle qu'une partie commencée depuis `FAUTES_PARDONNEES_DEPUIS` la juge : une faute de frappe pardonnée
   * (`juger`). Jamais dans la réserve — une copie, posée par `telleQueLaPartieLaJuge` — ni au téléphone : `vue` recopie
   * la fiche champ par champ.
   */
  fautes?: true
}
export interface EtatDeDevinette {
  tour: number
  propose?: string
}

/** Combien de pas le Sphinx souffle au plus : la longueur, la première lettre, la dernière. */
export const SOUFFLES_DES_DEVINETTES = 3

/**
 * Une faute de frappe se pardonne dès que la réponse a tant de lettres, lue comme le Sphinx la lit (sans article ni
 * espaces) — la règle des Indices du Cabinet et son seuil (`LETTRES_POUR_UNE_FAUTE`, `shared/cabinet/bareme.ts`) : sous
 * cinq lettres, chaque lettre est le mot. Un choix de produit, `docs/reference/baremes.md`.
 */
export const LETTRES_POUR_UNE_FAUTE_AUX_DEVINETTES = 5

/**
 * Depuis quand la faute de frappe se pardonne (le 30 novembre 2026 : Camille perdait un essai pour une lettre doublée
 * oubliée, la tablée du puits). Une partie se juge aux règles de son départ, comme aux réponses que le QG accepte
 * (`PuitsStore.jugee`) : son rejeu ne change jamais, et une réponse refusée sous ses yeux ne deviendrait pas juste à
 * l'envoi suivant. Le puits n'existait pas encore en production (`PUITS_EN_PRODUCTION`, vrai depuis le 1er décembre
 * 2026) : seuls les essais de la préproduction commencés avant gardent la règle stricte.
 */
export const FAUTES_PARDONNEES_DEPUIS = Date.UTC(2026, 10, 30, 7, 0)

const comparable = (s: string) => normaliser(s).replace(/ /g, '')
const aUneFautePres = (r: string, attendu: string) => attendu.length >= LETTRES_POUR_UNE_FAUTE_AUX_DEVINETTES && uneFauteAuPlus(r, attendu)
/**
 * Juste, brûlant ou faux. Ce qui s'écrit pareil d'abord : une réponse juste, puis une qui brûle — tapée telle quelle,
 * une réponse qui brûle brûle toujours, même à une lettre d'une juste. Puis, sous une partie qui la pardonne
 * (`f.fautes`), la faute de frappe : une lettre changée, oubliée, ajoutée, deux voisines inversées (`uneFauteAuPlus`,
 * la règle du Cabinet). Jamais « à l'oreille », que le Cabinet tolère pour un nom propre : une devinette joue sur ce qui
 * sonne pareil (le ver, le verre, le vert), et c'est souvent tout son piège.
 */
function juger(f: FicheDeDevinette, reponse: string): 'juste' | 'brulant' | 'faux' {
  const r = comparable(reponse)
  if (!r) return 'faux'
  const justes = [f.solution, ...f.acceptees].map(comparable)
  const brulantes = f.presque.map(comparable)
  if (justes.includes(r)) return 'juste'
  if (brulantes.includes(r)) return 'brulant'
  if (!f.fautes) return 'faux'
  if (justes.some(j => aUneFautePres(r, j))) return 'juste'
  // Une réponse qui brûle, à une faute près, brûle encore : sans quoi la faute de frappe coûtait l'essai qu'elle épargne.
  if (brulantes.some(b => aUneFautePres(r, b))) return 'brulant'
  return 'faux'
}

/**
 * Une réponse lue comme le Sphinx la juge — sans casse, accents, ponctuation, espaces ni article de tête : la clé d'une
 * réponse contestée, et d'une réponse que le QG accepte. « Le Soleil » et « soleil » sont une seule contestation.
 */
export const cleDUneReponse = (reponse: string): string => comparable(reponse)

/** Le Sphinx tient-il cette réponse pour juste ? Une contestation ne porte que sur une réponse qu'il a refusée. */
export const estJuste = (f: FicheDeDevinette, reponse: string): boolean => juger(f, reponse) === 'juste'

/**
 * La fiche telle que le serveur la juge : ses réponses acceptées, et celles que le QG a acceptées depuis, après une
 * contestation (`puits_acceptees`). Une copie — la réserve reste telle que le dépôt l'écrit, et un autre serveur, un
 * autre banc, ne l'apprend pas par la mémoire de celui-ci. Rien de neuf ne part au téléphone : `vue` recopie la fiche
 * champ par champ, sans `acceptees`.
 */
export function avecLesAcceptees(f: FicheDeDevinette, enPlus: readonly string[]): FicheDeDevinette {
  return enPlus.length ? { ...f, acceptees: [...f.acceptees, ...enPlus] } : f
}

/**
 * La fiche telle qu'une partie la juge, aux règles de son départ (`depuis`) : les réponses que le QG avait acceptées
 * alors, et la faute de frappe pardonnée si elle a commencé depuis `FAUTES_PARDONNEES_DEPUIS`. Une copie, comme
 * `avecLesAcceptees`.
 */
export function telleQueLaPartieLaJuge(f: FicheDeDevinette, enPlus: readonly string[], depuis: number): FicheDeDevinette {
  const avec = avecLesAcceptees(f, enPlus)
  return depuis >= FAUTES_PARDONNEES_DEPUIS ? { ...avec, fautes: true } : avec
}

/**
 * La forme de la réponse, après `souffles` pas : son mot sans l'article de tête, chaque lettre tue — sauf, au deuxième
 * pas, la première, et au troisième, la dernière. Une espace, un trait d'union, une apostrophe se montrent toujours :
 * ils disent combien de mots, pas lesquels.
 */
export function formeDe(solution: string, souffles: number): FormeDeLaReponse {
  const mot = solution.replace(/^(?:les|le|la|l['’]|une|un|des|du|de la|de l['’])\s*/i, '').trim()
  const lettres = [...mot]
  const rangs = lettres.map((l, i) => (/\p{L}|\p{N}/u.test(l) ? i : -1)).filter(i => i >= 0)
  const montrees = new Set<number>()
  if (souffles >= 2 && rangs.length) montrees.add(rangs[0]!)
  if (souffles >= 3 && rangs.length > 2) montrees.add(rangs[rangs.length - 1]!)
  return lettres.map((l, i) => (rangs.includes(i) ? (montrees.has(i) ? l.toUpperCase() : null) : l))
}

const RECITS: Record<FamilleDeDevinette, string> = {
  populaire: 'Une devinette des veillées d’autrefois.',
  monde: 'Une devinette venue de loin.',
  charade: 'Une charade : chaque morceau d’abord, puis le tout.',
  enigme: 'Une énigme en vers, du temps où l’on en faisait dans les salons.',
  antique: 'Une énigme très ancienne.',
}
const REGLES: Record<FamilleDeDevinette, string> = {
  populaire: 'Lis la devinette, puis écris ta réponse : un mot, ou deux.',
  monde: 'Lis la devinette, puis écris ta réponse : un mot, ou deux.',
  charade: 'Trouve chaque morceau, puis écris le tout.',
  enigme: 'Lis l’énigme, puis écris ta réponse : un mot, ou deux.',
  antique: 'Lis l’énigme, puis écris ta réponse : un mot, ou deux.',
}

export const devinette: MouleASecret<FicheDeDevinette, EtatDeDevinette, CoupDeDevinette, DevinetteVue, DevinetteVu> = {
  cle: 'devinette',
  nom: 'Les devinettes',
  socle: 'lettre',
  unite: ['réponse', 'réponses'],
  secrets: ['solution', 'acceptees', 'presque', 'cle', 'pourquoi'],
  familles: FAMILLES_DES_DEVINETTES,
  souffle: { max: SOUFFLES_DES_DEVINETTES },
  // `tour` suit le numéro de la reprise : le plateau vide sa réponse après une erreur.
  depart: (_f, tour) => ({ tour: tour || 0 }),
  jouer(f, e, coup: unknown): Joue<EtatDeDevinette> {
    if (typeof coup !== 'object' || coup === null || Array.isArray(coup)) return { refus: 'Écris ta réponse, puis touche « Répondre ».' }
    // Un pas soufflé ne change rien à l'état : ce qu'il révèle se lit du compte des pas (`voir`), qui survit à une erreur.
    if ((coup as { souffle?: unknown }).souffle === true) return { etat: { ...e } }
    const repond = (coup as { repond?: unknown }).repond
    if (typeof repond !== 'string') return { refus: 'Écris ta réponse, puis touche « Répondre ».' }
    if (e.propose !== undefined) return { refus: 'Tu as déjà répondu.' }
    if (!comparable(repond)) return { refus: 'Écris d’abord ta réponse.' }
    if (repond.length > 40) return { refus: 'C’est trop long : un mot ou deux suffisent.' }
    // Ce qui brûle ne coûte pas d'essai : un refus, que le Sphinx dit, et rien ne s'écrit.
    if (juger(f, repond) === 'brulant') return { refus: `« ${tronquer(repond.trim(), 24)} » : tu brûles ! Cherche encore un peu.` }
    return { etat: { tour: e.tour, propose: repond.trim() } }
  },
  fini(f, e) {
    if (e.propose === undefined) return null
    if (juger(f, e.propose) === 'juste') return { gagne: true }
    return { perdu: `« ${tronquer(e.propose, 24)} » : non, ce n’est pas ça.` }
  },
  vue: f => ({ id: f.id, moule: 'devinette', niveau: f.niveau, titre: f.titre, source: f.source, recit: f.recit, regle: f.regle, essais: f.essais, coupsMax: f.coupsMax, famille: f.famille, vers: f.vers }),
  voir: (f, e, souffles = 0) => ({ tour: e.tour, ...(e.propose !== undefined && { propose: e.propose }), ...(souffles > 0 && { forme: formeDe(f.solution, Math.min(souffles, SOUFFLES_DES_DEVINETTES)) }) }),
  reveler: f => [`La réponse : « ${f.solution} ».`, ...(f.cle ? [f.cle] : []), ...f.pourquoi],
  verifier(f): Verdict<CoupDeDevinette> {
    if (!f.vers.length) return { ok: false, note: 'pas de vers' }
    if (!f.acceptees.length || !f.acceptees.some(a => comparable(a) === comparable(f.solution))) return { ok: false, note: 'la solution n’est pas parmi les réponses acceptées' }
    if (f.presque.some(p => juger(f, p) === 'juste')) return { ok: false, note: 'une réponse qui brûle est aussi juste' }
    return { ok: true, coups: 1, solution: [{ repond: f.solution }] }
  },
}

/**
 * Un nom de code qui contient une réponse acceptée, comparé comme le Sphinx compare (`normaliser`), lettres seules : le
 * nom d'une devinette s'écrit dans la base, dans les journaux, dans un compte rendu — et jusqu'au 29 novembre 2026 il
 * partait au téléphone, où treize devinettes nommées « auteur-année-réponse » donnaient la leur avant qu'on la trouve.
 * Trois lettres au moins : en deçà, n'importe quel nom en contiendrait une. Le rangement le refuse
 * (`puits-devinettes.ts`), l'épreuve de la réserve aussi.
 */
export function nomQuiTrahit(nom: string, reponses: readonly string[]): boolean {
  const lettres = (s: string) => normaliser(s).replace(/[^a-z]/g, '')
  const siennes = lettres(nom)
  return reponses.map(lettres).some(r => r.length > 2 && siennes.includes(r))
}

/**
 * L'empreinte d'un nom qu'une devinette a quitté : c'est elle que la réserve retient (`renommees`), jamais le nom, qui
 * disait la réponse. Une partie ou un résumé écrits sous l'ancien nom retrouvent ainsi leur devinette sans que le dépôt
 * l'écrive nulle part.
 */
export const empreinteDuNom = (nom: string): string => createHash('sha256').update(nom).digest('hex').slice(0, 16)

/** Une devinette de la réserve, telle que `puits-devinettes.ts ranger` l'écrit. */
interface DevinetteDeLaReserve {
  id: string
  famille: FamilleDeDevinette
  niveau: Niveau
  titre: string
  vers: string[]
  solution: string
  acceptees: string[]
  presque?: string[]
  cle?: string
  pourquoi: string[]
  source: string
  presentation?: string
}

/** La fiche d'une devinette de la réserve : son récit et sa règle viennent de sa famille. */
export function ficheDeDevinette(d: DevinetteDeLaReserve): FicheDeDevinette {
  return {
    id: d.id,
    moule: 'devinette',
    niveau: d.niveau,
    titre: d.titre,
    source: d.source,
    // Autant d'essais qu'on veut (le 30 novembre 2026) : le récit ne compte plus les essais — le compteur dit ce qu'il
    // reste pour descendre, là où elle ferait descendre : en corde, et à l'atelier la première fois (le 5 décembre 2026).
    recit: [d.presentation ?? RECITS[d.famille], 'Essaie autant que tu veux. Si tu sèches, je peux te souffler un peu du mot.'],
    regle: REGLES[d.famille],
    essais: 3,
    famille: d.famille,
    vers: d.vers,
    solution: d.solution,
    acceptees: d.acceptees,
    presque: d.presque ?? [],
    ...(d.cle && { cle: d.cle }),
    pourquoi: d.pourquoi,
  }
}

/**
 * La réserve, lue une fois au chargement : un fichier absent ou mal formé ne pose aucune devinette, et le reste du
 * puits vit sans elles. Une devinette qui ne se lit pas s'écarte seule, sans emporter les autres ; une correspondance
 * qui ne se lit pas aussi.
 */
function lireLaReserve(): { devinettes: FicheDeDevinette[]; renommees: Map<string, string> } {
  try {
    const brut = JSON.parse(readFileSync(path.join(SERVEUR, 'content/puits/devinettes.json'), 'utf8')) as { devinettes?: unknown; renommees?: unknown }
    const devinettes = !Array.isArray(brut.devinettes)
      ? []
      : brut.devinettes.flatMap(d => {
          const x = d as DevinetteDeLaReserve
          const bon =
            typeof x?.id === 'string' && x.famille in FAMILLES_DES_DEVINETTES && Number.isInteger(x.niveau) && x.niveau >= 1 && x.niveau <= 5 &&
            typeof x.titre === 'string' && Array.isArray(x.vers) && x.vers.every(v => typeof v === 'string') && typeof x.solution === 'string' &&
            Array.isArray(x.acceptees) && Array.isArray(x.pourquoi) && typeof x.source === 'string'
          return bon ? [ficheDeDevinette(x)] : []
        })
    const renommees = typeof brut.renommees === 'object' && brut.renommees !== null ? brut.renommees : {}
    return { devinettes, renommees: new Map(Object.entries(renommees).filter((e): e is [string, string] => typeof e[1] === 'string')) }
  } catch {
    return { devinettes: [], renommees: new Map() }
  }
}

const RESERVE = lireLaReserve()
export const DEVINETTES: readonly FicheDeDevinette[] = RESERVE.devinettes
/**
 * Les devinettes renommées : l'empreinte du nom qu'elles ont quitté (`empreinteDuNom`), et leur nom d'aujourd'hui.
 * `puits-devinettes.ts` les retient en renommant ; le puits les relit pour ce qui s'était écrit sous l'ancien
 * (`nomDuJour`, `core/puits.ts`).
 */
export const DEVINETTES_RENOMMEES: ReadonlyMap<string, string> = RESERVE.renommees
