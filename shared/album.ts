// L'album « Mes avatars » : tous les avatars qui se gagnent, en une seule
// collection rangée par rareté — la maquette 1, choisie par le propriétaire
// le 13 octobre 2026. « Ma collection » les séparait en trois lignes — le
// savoir, les légendaires et les Divins, les emojis de collection —, et les
// gens étaient « confus » (un retour qu'il avait reçu) : on ne savait ni ce
// qu'un portrait valait à côté d'un légendaire, ni où chercher le suivant.
// L'album les range comme les thèmes : une page par rareté, et chaque avatar
// dit où il se gagne.
//
// La rareté dit ce qu'il demande. Le visage d'un sentier et les emojis des
// premiers niveaux sont communs ; plus haut sur le sentier, plus rare ; sa
// forme ultime, au douzième palier, est légendaire — l'égale des trente-deux
// légendaires des hauts faits, des fêtes et du Cabinet. Les compagnons de la boutique de même, forme
// par forme : celle qu'on achète est commune, la forme ultime légendaire — et
// la métamorphose que l'Éclat lui ouvre, une forme de plus, aussi. La
// luciole aussi, qui se gagnait en expédition (le 20 octobre 2026) : elle
// s'achète comme les autres depuis le 31 octobre 2026, l'Expédition effacée.
// Les Divins ont leur page, et n'y disent rien d'eux :
// ni règle, ni lieu, ni progression (invariant 21).
//
// Depuis le 25 octobre 2026, le Cabinet de curiosités est un lieu de plus :
// vingt gardiens s'y gagnent — et, depuis le soir du 31 octobre 2026, par la
// traversée seule : on le choisit au bout, parmi les trois gardiens vaincus.
// Le musée d'avant (une salle à compléter, à dorer, la poussière d'or) n'a
// plus d'écran, et l'album l'a dit jusqu'au 10 novembre 2026 : sa fiche
// envoyait compléter une salle que plus aucune page ne montre. Des trois de
// saison, la Citrouille seule y garde un acte, à Halloween. Le Cabinet est
// ouvert en production depuis le 31 octobre 2026 (`CABINET_EN_PRODUCTION`, le
// drapeau du code, comme `voiesMontrees`) ; chaque lecture qui en dépend prend
// encore le drapeau (`cabinet`) : les épreuves lisent ainsi l'album sans lui
// et avec lui.
//
// Une dérivation pure de ce que la page du profil reçoit déjà : « Ma
// collection » compte ses avatars par elle (`compteDeLaCollection`), une seule
// règle pour la ligne et pour le total.

import { NOM_RARETE, type Rarete } from './badges'
import { PORTRAITS, brancheDe, deLaBranche, portrait, portraitsOuverts } from './branches'
import { COLLECTION, rareteDeLEmoji } from './avatars'
import { DIVINS } from './divins'
import {
  LEGENDAIRES,
  LEGENDAIRE_DES_DEFIS,
  PREFIXE_D_UN_CADEAU,
  PREFIXE_DE_L_INVASION,
  PREFIXE_DU_PUITS,
  cleDuCabinet,
  cleDeLaVoie,
  cleDuPuits,
  legendaire,
  legendaireDeLExpedition,
  legendaireDuCabinet,
  partiesDe,
  voiesMontrees,
  type Legendaire,
  type SimpleCondition,
} from './legendaires'
import { CABINET_EN_PRODUCTION } from './cabinet/ouverture'
import { NOM_PALIER, clePalier, hautFait, origineDe, regleDuPalier } from './hautsfaits'
import { saison } from './saisons'
import { PREFIXE_D_UN_PRIX, cleDuPrix } from './grandPrix'
import { PALIER_DE_DEDALE, PALIER_DU_MINOTAURE, TROIS_ETOILES_POUR_OEDIPE } from './puits/gains'
import { recompensesDe } from './proches'
import { formatNumber } from './typographie'
import { COMPAGNONS, JUSTES_DES_FORMES, PRIX_D_UN_COMPAGNON, avecLui, compagnonDe, formeDeCompagnon, formesOuvertes } from './compagnons'
import { CHANCE_ECLAT, CHANCE_ECLAT_DU_DEFI, type PublicProfileDetail } from './profil'

/** Les pages de l'album : les cinq raretés des thèmes, et les Divins à part. */
export type RareteDAvatar = Rarete | 'divin'

export const RARETES_D_AVATAR: readonly RareteDAvatar[] = ['commune', 'peucommune', 'rare', 'epique', 'legendaire', 'divin']

export const NOM_DE_RARETE_D_AVATAR: Readonly<Record<RareteDAvatar, string>> = { ...NOM_RARETE, divin: 'Divin' }

/** Le nom d'une gemme sous sa rangée : six tiennent sur un téléphone, abrégées ; le lecteur d'écran entend le nom entier. */
export const NOM_COURT_DE_RARETE_D_AVATAR: Readonly<Record<RareteDAvatar, string>> = {
  commune: 'Commune',
  peucommune: 'Peu com.',
  rare: 'Rare',
  epique: 'Épique',
  legendaire: 'Légend.',
  divin: 'Divin',
}

export type SorteDAvatar = 'legendaire' | 'divin' | 'portrait' | 'compagnon' | 'emoji'

/**
 * Où se gagne un avatar : en soirée, au quiz du jour, en campagne — ses
 * séries, ses défis —, sur les sentiers du savoir, en montant de niveau, à sa
 * saison, ou en boutique — un compagnon, qui grandit ensuite dans sa niche
 * (`niche`), et dont l'Éclat ouvre la métamorphose (`eclat`) —, en expédition,
 * au Cabinet de curiosités. La pastille de sa case, et l'icône de chacune de
 * ses voies.
 */
export type LieuDAvatar = 'soiree' | 'jour' | 'campagne' | 'sentiers' | 'niveau' | 'saison' | 'boutique' | 'niche' | 'eclat' | 'expedition' | 'cabinet' | 'grand-prix' | 'cadeau' | 'puits' | 'invasion'

export interface AvatarDeLAlbum {
  /** `lg:phenix`, `dv:seraphin`, `br:cerf`, `cp:loup-jeune`, ou l'emoji de collection lui-même. */
  cle: string
  sorte: SorteDAvatar
  rarete: RareteDAvatar
  /** Ses lieux, voie après voie, sans doublon : le premier fait sa pastille. Aucun pour un Divin. */
  lieux: readonly LieuDAvatar[]
}

/**
 * La rareté d'un portrait, par son rang dans sa branche : le visage commun,
 * le deuxième peu commun, le geste et la lumière rares, le débord épique, la
 * forme ultime légendaire.
 */
const RARETE_DU_RANG: readonly Rarete[] = ['commune', 'peucommune', 'rare', 'rare', 'epique', 'legendaire']

/**
 * Le lieu d'un haut fait qu'une voie demande — ou d'une récompense de saison,
 * d'un légendaire gardé au bout de l'expédition, d'un gardien réveillé au
 * Cabinet. Oublié ici, `cabinet:phenix` passait pour un haut fait de soirée
 * inconnu, et sa voie se disait « En soirée : « cabinet:phenix » ».
 */
function lieuDuHautFait(cle: string): LieuDAvatar {
  if (saison(cle)) return 'saison'
  if (legendaireDeLExpedition(cle)) return 'expedition'
  if (legendaireDuCabinet(cle)) return 'cabinet'
  // Le Djinn, que les dix défis tenus à l'Or font ranger au Cabinet : pas un gardien, mais sa voie est là.
  if (cle === cleDuCabinet(LEGENDAIRE_DES_DEFIS)) return 'cabinet'
  // L'avatar en plus d'un Grand Prix (`shared/grandPrix.ts`) : rangé à qui a battu le fantôme, ce jour-là.
  if (cle.startsWith(PREFIXE_D_UN_PRIX)) return 'grand-prix'
  // Un légendaire offert par l'administrateur (`Legendaire.offert`) : rangé à qui l'a reçu, et à lui seul.
  if (cle.startsWith(PREFIXE_D_UN_CADEAU)) return 'cadeau'
  // Un légendaire du puits du Sphinx (`Legendaire.puits`, le 29 novembre 2026) : rangé quand il y descend. Son lieu
  // ne paraît nulle part pour qui le puits est une surprise (`taitA`).
  if (cle.startsWith(PREFIXE_DU_PUITS)) return 'puits'
  // L'avatar du butin de l'Invasion (`Legendaire.invasion`, le 6 décembre 2026) : rangé à la chute du vaisseau-mère.
  if (cle.startsWith(PREFIXE_DE_L_INVASION)) return 'invasion'
  const h = hautFait(cle)
  const origine = h && origineDe(h)
  return origine ?? 'soiree'
}

/**
 * Les gardiens de saison que la traversée fait garder un acte à leur fête, et
 * ce que leur règle en dit : la Citrouille seule, l'acte I d'une traversée
 * partie à Halloween, une fois sur deux si elle lui manque (`choisirLesGardiens`,
 * `GARDIEN_D_HALLOWEEN`). Choisie au bout, le Cabinet range sa condition même
 * (`saison:halloween`). Ni le Sapin ni le Bouquet final : le musée rangeait
 * leur fête d'une œuvre gagnée en jouant, la traversée ne les tire jamais, et
 * l'album leur promettait encore le Cabinet. Écrit ici plutôt que lu de
 * `shared/cabinet/traversee.ts` — toute la traversée viendrait avec l'album
 * pour une clé — : `album-des-avatars.test.ts` compare les deux.
 */
const GARDE_A_SA_FETE: Readonly<Record<string, string>> = {
  'lg:citrouille': 'la choisir au bout d’une traversée du Cabinet partie ces jours-là, si elle y garde un acte',
}

/**
 * Les lieux d'un légendaire, voie après voie, sans doublon. Un gardien de
 * saison n'a pas de voie du Cabinet — c'est sa saison qu'on y range —, mais
 * le Cabinet ouvert, celui qui y garde un acte à sa fête s'y gagne aussi : son
 * lieu se dit au bout.
 */
export const lieuxDuLegendaire = (l: Legendaire, cabinet: boolean = CABINET_EN_PRODUCTION): LieuDAvatar[] => [
  ...new Set([...voiesMontrees(l, cabinet).flatMap(partiesDe).map(c => lieuDuHautFait(c.hautFait)), ...(cabinet && l.key in GARDE_A_SA_FETE ? (['cabinet'] as const) : [])]),
]

/**
 * D'où vient la première forme d'un compagnon : la boutique, pour tous — la
 * luciole comprise depuis le 31 octobre 2026, l'Expédition qui l'amenait
 * effacée. L'album tenait prête, pour un compagnon qui se gagnerait
 * (`Compagnon.gagne`, que plus aucun ne porte), une voie par lieu — « Au
 * Cabinet : compléter une salle » de son musée, « En expédition : la Première
 * traversée » : deux pages qui n'existent plus, et un texte que rien
 * n'atteignait. Elle est partie le 10 novembre 2026. Un compagnon qui se
 * gagnerait écrit ici sa voie avant de porter `gagne` :
 * `album-des-avatars.test.ts` le réclame. La galerie des compagnons et « Tes
 * compagnons » n'ont plus le leur : leurs branches d'un compagnon gagné, que
 * plus rien n'atteignait, sont parties avec la page de l'Expédition, le
 * 16 novembre 2026.
 */
const SA_VENUE: readonly LieuDAvatar[] = ['boutique']

const avatar = (cle: string, sorte: SorteDAvatar, rarete: RareteDAvatar, lieux: readonly LieuDAvatar[]): AvatarDeLAlbum => ({ cle, sorte, rarete, lieux })

/**
 * Tout l'album, dans l'ordre du catalogue : les légendaires, les portraits
 * branche après branche, les compagnons forme après forme — leur
 * métamorphose après leur forme ultime, dont elle s'ouvre —, les emojis de
 * collection, les Divins. Pas les vingt-quatre emojis de l'inscription : ils
 * sont à tout le monde. Seuls les lieux dépendent du Cabinet.
 */
function lAlbum(cabinet: boolean): readonly AvatarDeLAlbum[] {
  return [
    ...LEGENDAIRES.map(l => avatar(l.key, 'legendaire', 'legendaire', lieuxDuLegendaire(l, cabinet))),
    ...PORTRAITS.map(p => avatar(p.key, 'portrait', RARETE_DU_RANG[p.rang], ['sentiers'])),
    ...COMPAGNONS.flatMap(c => {
      // Le Transfuge ne vient que de l'Invasion (`Compagnon.invasion`) : sa venue est là, pas en boutique.
      const venue: readonly LieuDAvatar[] = c.invasion ? ['invasion'] : SA_VENUE
      return [
        ...c.formes.map(f => avatar(f.key, 'compagnon', f.rarete, f.rang === 0 ? venue : [...venue, 'niche'])),
        ...(c.lumiere ? [avatar(c.lumiere.key, 'compagnon', c.lumiere.rarete, [...venue, 'niche', 'eclat'])] : []),
      ]
    }),
    ...COLLECTION.map(c => avatar(c.emoji, 'emoji', rareteDeLEmoji(c.niveau), ['niveau'])),
    ...DIVINS.map(d => avatar(d.key, 'divin', 'divin', [])),
  ]
}

/** L'album sous chaque drapeau, bâti une fois : celui du code tout de suite, l'autre à la première lecture qui le demande. */
const ALBUMS = new Map<boolean, { liste: readonly AvatarDeLAlbum[]; parCle: ReadonlyMap<string, AvatarDeLAlbum> }>()
function albumSous(cabinet: boolean) {
  let album = ALBUMS.get(cabinet)
  if (!album) {
    const liste = lAlbum(cabinet)
    ALBUMS.set(cabinet, (album = { liste, parCle: new Map(liste.map(a => [a.cle, a])) }))
  }
  return album
}

export const AVATARS_DE_L_ALBUM: readonly AvatarDeLAlbum[] = albumSous(CABINET_EN_PRODUCTION).liste

/** Un avatar de l'album ; `cabinet` force le drapeau du Cabinet, ce qui ne change que ses lieux. */
export function avatarDeLAlbum(cle: unknown, cabinet: boolean = CABINET_EN_PRODUCTION): AvatarDeLAlbum | undefined {
  return typeof cle === 'string' ? albumSous(cabinet).parCle.get(cle) : undefined
}

const DANS: Record<LieuDAvatar, string> = {
  soiree: 'en soirée',
  jour: 'au quiz du jour',
  campagne: 'en campagne',
  sentiers: 'sur les sentiers',
  niveau: 'en montant de niveau',
  saison: 'à sa saison',
  boutique: 'en boutique',
  niche: 'dans sa niche',
  eclat: 'par l’Éclat',
  expedition: 'en expédition',
  cabinet: 'au Cabinet',
  'grand-prix': 'au Grand Prix',
  cadeau: 'en cadeau',
  puits: 'au puits',
  invasion: 'dans l’Invasion',
}

/** « a, b et c », « a ou b » : une liste dite, son dernier lien devant le dernier. */
function dite(elements: readonly string[], mot: string, avant = ''): string {
  if (elements.length < 2) return elements[0] ?? ''
  return `${elements.slice(0, -1).join(', ')}${avant} ${mot} ${elements[elements.length - 1]}`
}

/**
 * Où il se gagne, d'une phrase — ce que sa case dit à l'oreille : « en
 * soirée ou au quiz du jour » quand ses voies sont l'une ou l'autre, « en
 * soirée, au quiz du jour et en campagne » quand une seule les demande
 * toutes — et les deux à la fois, voie par voie : « en soirée, au quiz du
 * jour et en campagne, ou en expédition » (la Chimère, depuis la voie de
 * l'expédition : un seul mot pour tous ses lieux disait qu'un seul suffisait) ;
 * un emoji, son niveau ; un légendaire de saison, sa fête ; une forme de
 * compagnon, ses bonnes réponses — sa métamorphose, l'Éclat avec. Rien pour
 * un Divin. `cabinet` force le drapeau du Cabinet, comme `avatarDeLAlbum`.
 */
export function ouIlSeGagne(a: AvatarDeLAlbum, cabinet: boolean = CABINET_EN_PRODUCTION): string {
  if (a.sorte === 'emoji') return `au niveau ${COLLECTION.find(c => c.emoji === a.cle)!.niveau}`
  const f = formeDeCompagnon(a.cle)
  if (f) {
    const c = compagnonDe(f)
    // En boutique, la luciole comprise (le 31 octobre 2026).
    const vient = dite(SA_VENUE.map(x => DANS[x]), 'ou')
    if (f.metamorphose) return `${vient}, puis à ${JUSTES_DES_FORMES[f.rang]} bonnes réponses ${avecLui(c)} et par l’Éclat`
    return f.rang === 0 ? vient : `${vient}, puis à ${JUSTES_DES_FORMES[f.rang]} bonnes réponses ${avecLui(c)}`
  }
  const l = legendaire(a.cle)
  const s = l?.saison && saison(l.saison)
  if (s) return `pour ${s.nom}`
  if (!l) return dite(a.lieux.map(x => DANS[x]), 'et')
  // Chaque voie, ses lieux liés par « et » ; deux voies au même lieu n'en font qu'une à l'oreille.
  const voies = [...new Set(voiesMontrees(l, cabinet).map(v => dite([...new Set(partiesDe(v).map(c => DANS[lieuDuHautFait(c.hautFait)]))], 'et')))]
  // Une voie de plusieurs lieux se détache des autres, chacune par son « ou » : « …et en campagne, ou en expédition,
  // ou au Cabinet » — « …et en campagne, en expédition, ou au Cabinet », un seul « ou » au bout, rangeait l'expédition
  // parmi les lieux de la première voie.
  return voies.some(v => v.includes(' et ')) ? voies.join(', ou ') : dite(voies, 'ou')
}

/** Ce que l'album lit d'un profil : ce qu'il a. */
export type ProfilDeLAlbum = Pick<PublicProfileDetail, 'niveau' | 'legendaires' | 'divins' | 'sentiers' | 'compagnons' | 'puitsMontre'>

/** Les avatars de l'album qui sont à lui. */
export function avatarsALui(p: ProfilDeLAlbum): Set<string> {
  return new Set([
    ...p.legendaires,
    ...(p.divins ?? []).map(d => d.key),
    ...portraitsOuverts(p.sentiers ?? {}),
    ...formesOuvertes(p.compagnons ?? []),
    ...COLLECTION.filter(c => p.niveau >= c.niveau).map(c => c.emoji),
  ])
}

/**
 * Un légendaire secret qu'il n'a pas — l'avatar en plus d'un Grand Prix,
 * qui ne se gagnait qu'un jour (`Legendaire.secret`) : l'album, la loge et
 * leurs comptes le taisent, comme un trophée qu'on ne peut plus gagner ; à
 * qui l'a, il se montre comme les autres. Il reste dans l'album lui-même
 * (`avatarDeLAlbum`) : sa valeur au classement des collections s'y lit.
 *
 * Même chose d'un légendaire du puits du Sphinx (`Legendaire.puits`) tant que le
 * puits ne se montre pas à lui (`puitsMontre`, dit par le serveur) : sa case, son
 * lieu « au puits », son compte et sa page n'existent pas pour lui.
 */
function taitA(a: AvatarDeLAlbum, siens: ReadonlySet<string>, puitsMontre?: boolean): boolean {
  if (siens.has(a.cle)) return false
  // Le compagnon de l'Invasion (`Compagnon.invasion`) : toutes ses formes se taisent à qui ne l'a pas — à qui l'a, sa
  // première forme est à lui, et les suivantes se montrent à gagner, comme celles de tout compagnon.
  if (a.sorte === 'compagnon') {
    const f = formeDeCompagnon(a.cle)
    const c = f && compagnonDe(f)
    return !!c?.invasion && !siens.has(c.formes[0].key)
  }
  if (a.sorte !== 'legendaire') return false
  const l = legendaire(a.cle)
  return !!l?.secret || (!!l?.puits && !puitsMontre)
}

export interface PageDeLAlbum {
  rarete: RareteDAvatar
  /** Ce qu'il a, puis ce qui reste, chacun dans l'ordre du catalogue — ce qu'on a d'abord, comme la maquette. */
  avatars: readonly { avatar: AvatarDeLAlbum; aLui: boolean }[]
  acquis: number
  total: number
}

/**
 * Les six pages de l'album, de la commune aux Divins. `cabinet` force le
 * drapeau du Cabinet : les mêmes avatars, aux mêmes places, seuls leurs lieux
 * changent — la pastille de leur case.
 */
export function pagesDeLAlbum(p: ProfilDeLAlbum, cabinet: boolean = CABINET_EN_PRODUCTION): PageDeLAlbum[] {
  const siens = avatarsALui(p)
  return RARETES_D_AVATAR.map(rarete => {
    const tous = albumSous(cabinet).liste.filter(a => a.rarete === rarete && !taitA(a, siens, p.puitsMontre)).map(a => ({ avatar: a, aLui: siens.has(a.cle) }))
    const aLui = tous.filter(a => a.aLui)
    return { rarete, avatars: [...aLui, ...tous.filter(a => !a.aLui)], acquis: aLui.length, total: tous.length }
  })
}

/**
 * Ce qu'il peut porter de l'album, rangé comme lui : les pages où il a
 * quelque chose, chacune ses avatars dans l'ordre du catalogue, et ce qui y
 * reste à gagner. La grille de la loge les montre ainsi — elle les rangeait
 * en familles quand l'album les rangeait en raretés.
 */
export function sesPagesDeLAlbum(p: ProfilDeLAlbum): { rarete: RareteDAvatar; avatars: AvatarDeLAlbum[]; reste: number }[] {
  return pagesDeLAlbum(p)
    .filter(page => page.acquis > 0)
    .map(page => ({ rarete: page.rarete, avatars: page.avatars.filter(a => a.aLui).map(a => a.avatar), reste: page.total - page.acquis }))
}

/** Tout l'album, compté : la ligne de « Ma collection », et sa part du total. */
export function compteDeLAlbum(p: ProfilDeLAlbum): { acquis: number; total: number } {
  const siens = avatarsALui(p)
  const visibles = AVATARS_DE_L_ALBUM.filter(a => !taitA(a, siens, p.puitsMontre))
  return { acquis: visibles.filter(a => siens.has(a.cle)).length, total: visibles.length }
}

/**
 * La page où l'album s'ouvre : celle de l'avatar qu'il porte — on vient
 * souvent voir ce qui va avec lui —, sinon la première où il reste à
 * gagner : son prochain avatar est sans doute là.
 */
export function pageDuDebut(p: ProfilDeLAlbum & Pick<PublicProfileDetail, 'legendaire' | 'avatar'>): RareteDAvatar {
  const siens = avatarsALui(p)
  const porte = [avatarDeLAlbum(p.legendaire), avatarDeLAlbum(p.avatar)].find(a => a && siens.has(a.cle))
  if (porte) return porte.rarete
  return pagesDeLAlbum(p).find(page => page.acquis < page.total)?.rarete ?? 'legendaire'
}

/**
 * La page du prochain avatar de cette sorte qui lui reste à gagner : la plus
 * basse qui en a encore un. « 69 portraits à gagner : où ? », dans la loge,
 * y mène. Null s'il les a tous.
 */
export function pageDuProchain(p: ProfilDeLAlbum, sorte: SorteDAvatar): RareteDAvatar | null {
  const siens = avatarsALui(p)
  const reste = AVATARS_DE_L_ALBUM.filter(a => a.sorte === sorte && !siens.has(a.cle) && !taitA(a, siens, p.puitsMontre))
  return RARETES_D_AVATAR.find(r => reste.some(a => a.rarete === r)) ?? null
}

// ── Comment l'obtenir ─────────────────────────────────────────────────────

/**
 * Une étape vers un avatar : ce qu'il faut, où, et où il en est. Une voie en
 * a une, ou plusieurs à tenir à la fois (la Chimère, Janus) ; un avatar a une
 * voie, ou plusieurs dont une seule suffit (le Sphinx, la Licorne…).
 */
export interface EtapeDUneVoie {
  lieu: LieuDAvatar
  /** Ce qu'il faut, avec son lieu : « En soirée : 3 fois « Seul contre tous » », « Au niveau 12 ». */
  titre: string
  /** Sa règle, telle qu'on l'annonce : « Seul de la salle à trouver une question… », « 10 soirées jouées ». */
  regle: string
  /** Il l'a déjà : une étape de la Chimère, un palier passé. */
  tenue: boolean
  /**
   * Où il en est, quand il y a de quoi compter : rien pour ce qu'il suffit
   * de décrocher une fois, ni pour un légendaire de saison — on l'a, ou l'on
   * attend sa période.
   */
  progres: { acquis: number; requis: number; dit: string } | null
}

/** Ce que les voies lisent d'un profil : ce qu'il a, et ses hauts faits — où il en est —, sa boutique — ses compagnons. */
export type ProfilDesVoies = ProfilDeLAlbum & Pick<PublicProfileDetail, 'hautsFaits' | 'boutique'>

const OU: Record<LieuDAvatar, string> = {
  soiree: 'En soirée',
  jour: 'Au quiz du jour',
  campagne: 'En campagne',
  sentiers: 'Sur les sentiers',
  niveau: 'En montant de niveau',
  saison: 'À sa saison',
  boutique: 'En boutique',
  niche: 'Dans sa niche',
  eclat: 'Par l’Éclat',
  expedition: 'En expédition',
  cabinet: 'Au Cabinet',
  'grand-prix': 'Au Grand Prix',
  cadeau: 'En cadeau',
  puits: 'Au puits',
  invasion: 'Dans l’Invasion',
}

const compte = (acquis: number, requis: number, avant = '') => ({ acquis, requis, dit: `${avant}${formatNumber(acquis)} sur ${formatNumber(requis)}` })

/**
 * Ce que le Cabinet demande pour un gardien, en mots : le choisir au bout
 * d'une traversée gagnée dont il garde un acte — la même phrase pour les
 * vingt, qui gardent tous un acte (`GARDIENS_DES_ACTES`, ce que
 * `album-des-avatars.test.ts` vérifie) ; sans dire lequel, pour que la fiche
 * ne mente pas le jour où un gardien change d'acte (le choix du propriétaire,
 * le 10 novembre 2026). Jusque-là, elle disait le musée — « compléter la salle
 * du Rempart », « dorer… », « revenir chaque jour », « compléter tout le
 * musée », la poussière d'or —, que plus aucun écran ne permet depuis le soir
 * du 31 octobre 2026.
 */
const AU_BOUT_D_UNE_TRAVERSEE = {
  quoi: 'le choisir au bout d’une traversée',
  regle: 'Quand il garde un acte, gagne la traversée — ses trois gardiens vaincus —, puis choisis-le parmi eux',
}

/**
 * Une étape d'un légendaire : un haut fait à décrocher tant de fois, ou un
 * palier de carrière à atteindre — ou une voie rangée, qui n'a pas de jauge.
 * Celle-ci se dit tenue s'il a le légendaire (`tenu`) : une ligne
 * `expedition:<clé>` ou `cabinet:<clé>` n'est pas un haut fait, les hauts
 * faits que la page reçoit ne la portent jamais, et l'étape lue d'eux se
 * disait à faire, le légendaire gardé au bout de l'acte 3 en main.
 */
function etapeDuHautFait(c: SimpleCondition, recompenses: ReadonlyMap<string, number>, valeurs: ReadonlyMap<string, number>, tenu: boolean): EtapeDUneVoie {
  const lieu = lieuDuHautFait(c.hautFait)
  if (lieu === 'expedition') {
    // Pas de jauge : il garde l'acte d'une expédition, ou non — on le garde au bout, une fois.
    return {
      lieu,
      titre: 'En expédition : le garder au bout de l’acte 3',
      regle: 'Quand il garde un acte, va au bout des trois, puis choisis-le parmi les gardiens vaincus',
      tenue: tenu,
      progres: null,
    }
  }
  if (lieu === 'grand-prix') {
    // Il ne se gagnait qu'un jour : seul celui qui l'a voit sa fiche, et sa voie se dit tenue. Pégase couronné n'est pas à
    // un vainqueur : la personne fêtée le reçoit, et n'a pas battu le fantôme — c'est elle.
    const quoi = c.hautFait === cleDuPrix('lg:pegase-couronne') ? 'être la personne fêtée' : 'battre le fantôme'
    return { lieu, titre: `${OU['grand-prix']} : ${quoi}, le jour venu`, regle: 'Il ne se gagnait que le jour de son Grand Prix', tenue: tenu, progres: null }
  }
  if (lieu === 'cadeau') {
    // Il ne se gagne pas : seul celui qui l'a reçu voit sa fiche, et sa voie se dit tenue.
    return { lieu, titre: `${OU.cadeau} : offert par l’administrateur`, regle: 'Il ne se gagne pas, il s’offre', tenue: tenu, progres: null }
  }
  if (lieu === 'invasion') {
    // Secret : seul celui qui l'a voit sa fiche, et sa voie se dit tenue. Sans jauge — une saison se gagne ensemble.
    return { lieu, titre: `${OU.invasion} : faire tomber le vaisseau-mère`, regle: 'Mener cinq assauts dans la saison où il tombe', tenue: tenu, progres: null }
  }
  if (lieu === 'puits') {
    // Sans jauge : l'album ne reçoit pas les statistiques du puits (`StatsDuPuits`, tenues en mémoire par le serveur),
    // et une règle d'une phrase suffit, comme au Cabinet. Seul qui voit le puits lit cette fiche (`taitA`).
    // Dédale et Le Minotaure se gagnent à la profondeur, Œdipe aux énigmes écrites.
    const palier = c.hautFait === cleDuPuits('lg:dedale') ? PALIER_DE_DEDALE : c.hautFait === cleDuPuits('lg:minotaure') ? PALIER_DU_MINOTAURE : null
    return {
      lieu,
      titre: palier !== null ? `${OU.puits} : descendre jusqu’au palier ${palier}` : `${OU.puits} : trois étoiles sur ${TROIS_ETOILES_POUR_OEDIPE} énigmes écrites`,
      regle: palier !== null ? 'Chaque corde dont tu viens à bout te fait descendre d’un palier, ou de trois' : 'Une énigme écrite à trois étoiles, sans avoir vu sa solution',
      tenue: tenu,
      progres: null,
    }
  }
  if (lieu === 'cabinet') {
    // Pas de jauge non plus : une traversée se gagne ou non, et il y garde un acte ou non — une fois suffit. Le Djinn
    // ne garde rien : ses dix défis, que la page de la traversée dit, carte par carte.
    if (c.hautFait === cleDuCabinet(LEGENDAIRE_DES_DEFIS)) {
      return { lieu, titre: `${OU.cabinet} : tenir les dix défis de tes cartes à l’Or`, regle: 'Le défi au dos de chacune des dix cartes, à son plus haut rang', tenue: tenu, progres: null }
    }
    return { lieu, titre: `${OU.cabinet} : ${AU_BOUT_D_UNE_TRAVERSEE.quoi}`, regle: AU_BOUT_D_UNE_TRAVERSEE.regle, tenue: tenu, progres: null }
  }
  const h = hautFait(c.hautFait)
  const nom = `« ${h?.title ?? c.hautFait} »`
  if ('palier' in c) {
    if (h?.famille !== 'carriere') return { lieu, titre: `${OU[lieu]} : ${nom}`, regle: '', tenue: false, progres: null }
    const seuil = h.paliers[c.palier - 1]
    // Un palier atteint le reste, même si ce qu'il compte a redescendu.
    const tenue = (recompenses.get(clePalier(h.key, c.palier)) ?? 0) > 0
    const acquis = tenue ? seuil : Math.min(seuil, valeurs.get(h.key) ?? 0)
    return { lieu, titre: `${OU[lieu]} : ${nom} · ${NOM_PALIER[c.palier - 1]}`, regle: regleDuPalier(h, c.palier), tenue, progres: seuil > 1 ? compte(acquis, seuil) : null }
  }
  const n = Math.min(c.fois, recompenses.get(c.hautFait) ?? 0)
  return {
    lieu,
    titre: `${OU[lieu]} : ${c.fois > 1 ? `${c.fois} fois ${nom}` : nom}`,
    regle: h?.famille === 'soiree' ? h.rule : '',
    tenue: n >= c.fois,
    progres: c.fois > 1 ? compte(n, c.fois) : null,
  }
}

/**
 * Comment l'obtenir : ses voies, chacune ses étapes — l'une des voies suffit,
 * toutes les étapes d'une voie sont demandées. Un Divin n'en a aucune : ce qui
 * le fait descendre ne quitte jamais le serveur (invariant 21). `cabinet`
 * force le drapeau du Cabinet, comme `voiesMontrees`.
 */
export function voiesDeLAvatar(cle: string, p: ProfilDesVoies, cabinet: boolean = CABINET_EN_PRODUCTION): EtapeDUneVoie[][] {
  const a = avatarDeLAlbum(cle, cabinet)
  if (!a || a.sorte === 'divin') return []
  if (a.sorte === 'emoji') {
    const niveau = COLLECTION.find(c => c.emoji === cle)!.niveau
    return [
      [
        {
          lieu: 'niveau',
          titre: `Au niveau ${niveau}`,
          regle: 'Un emoji de collection à chaque niveau qui n’ouvre pas de finition',
          tenue: p.niveau >= niveau,
          progres: compte(Math.min(p.niveau, niveau), niveau, 'niveau '),
        },
      ],
    ]
  }
  if (a.sorte === 'portrait') {
    const pt = portrait(cle)!
    const b = brancheDe(pt)
    const valides = p.sentiers?.[b.key] ?? 0
    return [
      [
        {
          lieu: 'sentiers',
          titre: `Sur les sentiers : le palier ${pt.palier} du sentier ${deLaBranche(b)}`,
          regle: 'Un portrait tous les deux paliers d’un sentier du savoir, dans la campagne',
          tenue: valides >= pt.palier,
          progres: compte(Math.min(valides, pt.palier), pt.palier, 'palier '),
        },
      ],
    ]
  }
  if (a.sorte === 'compagnon') {
    // L'acheter — la luciole aussi, depuis le 31 octobre 2026 —, puis le faire
    // grandir dans sa niche — et, pour sa métamorphose, l'Éclat sur lui.
    const f = formeDeCompagnon(cle)!
    const c = compagnonDe(f)
    const sien = (p.compagnons ?? []).find(x => x.compagnon === c.key)
    // Sans jauge, et tenue dès qu'il est à lui, par où qu'il soit venu — un coffre, un cadeau : une fois suffit.
    // Le Transfuge vient de l'Invasion (`Compagnon.invasion`), au troisième palier de son butin — seul qui l'a lit sa fiche.
    const venue: EtapeDUneVoie = c.invasion
      ? {
          lieu: 'invasion',
          titre: `${OU.invasion} : dix-neuf territoires repris`,
          regle: `${c.nom} rejoint qui a mené cinq assauts dans la saison, puis grandit avec toi`,
          tenue: !!sien,
          progres: null,
        }
      : {
          lieu: 'boutique',
          titre: `En boutique : ${formatNumber(PRIX_D_UN_COMPAGNON)} confettis`,
          regle: `${c.nom} s’achète à sa première forme, puis grandit avec toi`,
          tenue: !!sien,
          progres: null,
        }
    if (f.rang === 0) return [[venue]]
    const requis = JUSTES_DES_FORMES[f.rang]
    const tenue = !!sien && sien.rang >= f.rang
    const justes = p.boutique?.compagnons?.find(x => x.compagnon === c.key)?.justes ?? 0
    const grandir: EtapeDUneVoie = {
      lieu: 'niche',
      titre: `Dans sa niche : ${formatNumber(requis)} bonnes réponses`,
      regle: 'Celles qui rapportent un confetti, en soirée, au quiz du jour et en campagne',
      tenue,
      // Une forme atteinte le reste, même si ses bonnes réponses ont redescendu.
      progres: sien ? compte(tenue ? requis : Math.min(justes, requis), requis) : null,
    }
    // Une seule voie : le faire venir, puis grandir — « et » entre ses étapes.
    if (!f.metamorphose) return [[venue, grandir]]
    // Pas de jauge : un tirage, qui tombe sur ce qu'il porte (`cibleEclat`).
    const eclat: EtapeDUneVoie = {
      lieu: 'eclat',
      titre: 'Par l’Éclat : en portant l’une de ses formes',
      regle: `Une chance sur ${CHANCE_ECLAT} par soirée à deux ou quiz du jour, sur ${CHANCE_ECLAT_DU_DEFI} au défi de la semaine`,
      tenue: !!sien?.eclat,
      progres: null,
    }
    return [[venue, grandir, eclat]]
  }
  const l = legendaire(cle)!
  const s = l.saison && saison(l.saison)
  if (s) {
    // Un légendaire de saison ne se gagne qu'à sa période : sa règle se dit en dates, sans jauge — et, le Cabinet ouvert,
    // choisi au bout d'une traversée partie ces jours-là, s'il y garde un acte (`GARDE_A_SA_FETE`) : le Cabinet y range sa
    // saison même, sans voie à lui. Une expédition partie ces jours-là le mettait aussi en gardien de l'acte 3 : cette
    // façon ne se dit plus, sa voie ne se montre plus (`voiesMontrees`).
    const facons = [`${s.jours} jours de quiz du jour`, 'une soirée ces jours-là', ...(cabinet && l.key in GARDE_A_SA_FETE ? [GARDE_A_SA_FETE[l.key]] : [])]
    return [[{ lieu: 'saison', titre: `Pour ${s.nom}, ${s.periode}`, regle: dite(facons, 'ou', ','), tenue: p.legendaires.includes(l.key), progres: null }]]
  }
  const recompenses = recompensesDe(p.hautsFaits)
  const valeurs = new Map(p.hautsFaits.filter(h => h.famille === 'carriere').map(h => [h.key, h.valeur ?? 0]))
  return voiesMontrees(l, cabinet).map(v => partiesDe(v).map(c => etapeDuHautFait(c, recompenses, valeurs, p.legendaires.includes(l.key))))
}

/** Une voie d'un avatar, vue sur la carte de qui l'a : ses étapes, et s'il l'a eu par là. */
export interface VoieDeSaCarte {
  etapes: EtapeDUneVoie[]
  tenue: boolean
}

/** Un profil qui n'a rien : les voies n'en lisent que les mots, jamais où l'on en est. */
const QUI_N_A_RIEN: ProfilDesVoies = { niveau: 0, legendaires: [], divins: [], sentiers: {}, compagnons: [], hautsFaits: [] }

/**
 * Comment il l'a eu, touché sur sa carte (le souhait du propriétaire du
 * 22 décembre 2026 : « pouvoir cliquer sur les avatars qu'ils ont eus et que
 * ça nous dise comment ») : les voies de l'album, dans les mêmes mots, celles
 * qu'il tient d'abord — sans jauge, la carte ne sait pas où il en est des
 * autres. `tenues`, ce que le serveur dit d'un légendaire
 * (`CarteDeJoueur.profil.voies`) ; absent — un serveur d'avant —, aucune ne se
 * coche. Un portrait, un compagnon ou un emoji de collection n'a qu'une voie,
 * et on ne le porte pas sans la tenir.
 *
 * Les légendaires secrets et ceux du puits s'y disent aussi, que l'album tait
 * à qui ne les a pas (`taitA`) : la carte les montre déjà — on y voyait un
 * avatar que rien, nulle part, n'expliquait —, et celle de qui tient un
 * légendaire du puits a déjà son cadran « Le puits ». Vide pour un Divin
 * (invariant 21) et pour un emoji de l'inscription.
 */
export function voiesDeSaCarte(cle: string, tenues?: readonly string[], cabinet: boolean = CABINET_EN_PRODUCTION): VoieDeSaCarte[] {
  const voies = voiesDeLAvatar(cle, QUI_N_A_RIEN, cabinet)
  const l = legendaire(cle)
  // Un légendaire de saison n'a qu'une voie montrée, sa fête : l'une et l'autre listes se lisent rang par rang.
  const noms = l && voiesMontrees(l, cabinet).map(cleDeLaVoie)
  return voies
    .map((etapes, i) => {
      const tenue = noms ? !!tenues?.includes(noms[i]) : true
      return { etapes: etapes.map(e => ({ ...e, tenue, progres: null })), tenue }
    })
    .sort((a, b) => Number(b.tenue) - Number(a.tenue))
}
