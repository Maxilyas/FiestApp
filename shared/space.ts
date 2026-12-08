// Un espace = un compte : son nom dans l'adresse, ses réglages de soirée.
// Partagé : le serveur valide, le client route et affiche.

import { tronquer } from './avatars'
import { de, deNom } from './typographie'

/** Le nom dans l'adresse : minuscules, chiffres, tirets. Court, il se dicte. */
export const SLUG = /^[a-z0-9-]{2,24}$/
/** L'identifiant de connexion d'un animateur. */
export const LOGIN = /^[a-z0-9._-]{2,32}$/

/**
 * Les premiers segments d'adresse que l'application utilise elle-même : un
 * espace qui s'appellerait « host » masquerait l'écran commun.
 */
export const RESERVED_SLUGS = new Set([
  'host',
  'edit',
  'compte',
  'admin',
  'connexion',
  'activer',
  'joueur',
  'profil',
  'jour',
  'salon',
  'tele',
  'boutique',
  'campagne',
  // Les duels, sortis de la campagne avec leur page : oubliés ici jusqu'au 9 novembre 2026, et `portes.test.ts` y force depuis chaque page sans espace.
  'duels',
  'expedition',
  // Le Cabinet de curiosités : réservé dès ses routes, avant que sa page n'arrive — un espace à son nom n'aurait plus d'adresse.
  'cabinet',
  // Le classement des collectionneurs, de même.
  'collectionneurs',
  // Le Grand Prix d'un jour (`shared/grandPrix.ts`).
  'grand-prix',
  // Le puits du Sphinx : réservé avec sa page, un espace à son nom n'aurait plus d'adresse.
  'puits',
  // L'année d'un joueur, sa rétrospective (`shared/annee.ts`).
  'annee',
  // L'Invasion, sa page dans les jours de sa saison (`shared/invasion.ts`).
  'invasion',
  'deconnexion',
  'stats',
  'souvenir',
  'bilan',
  'soirees',
  's',
  'api',
  'media',
  'assets',
  'fonts',
  // Les dossiers d'images peintes que le serveur sert : un espace à leur nom n'aurait plus d'adresse.
  'portraits',
  'medaillons',
  'compagnons',
  'ornements',
  'decors',
  'cartes',
  'healthz',
  'socket.io',
  'manifest.webmanifest',
  'icone.svg',
  'recap.json',
  'bilan.json',
  'soirees.json',
  'index.html',
])

/** « Les Salseras ! » → « les-salseras » : accents retirés, espaces en tirets. */
export function normalizeSlug(raw: unknown): string {
  return String(raw ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 24)
}

/**
 * Le code d'un salon : six chiffres (`server/src/core/salons.ts`). Une
 * adresse de six chiffres est donc un code, jamais le nom d'un espace : il
 * masquerait le salon qui tirerait ce code.
 */
export const CODE_DU_SALON = /^\d{6}$/

/** « 482 157 » : deux groupes de trois, comme on le dicte à une table. */
export const ecrireCode = (code: string) => code.replace(/\D/g, '').replace(/^(\d{3})(\d)/, '$1 $2')

export function isValidSlug(slug: string): boolean {
  return SLUG.test(slug) && !RESERVED_SLUGS.has(slug) && !CODE_DU_SALON.test(slug)
}

export function normalizeLogin(raw: unknown): string {
  return String(raw ?? '')
    .trim()
    .toLowerCase()
    .slice(0, 32)
}

export function isValidLogin(login: string): boolean {
  return LOGIN.test(login)
}

/** Ce qu'un espace dit de sa soirée aux invités et sur ses pages. */
export interface SpaceSettings {
  /** « La soirée de Bob » : le titre des pages souvenir et bilan, et de l'écran commun. */
  title: string
  /** « La soirée » : la ligne au-dessus du grand titre, à l'inscription. */
  eyebrow: string
  /** « de Bob », « d'Hélène » : le grand titre, à l'inscription. */
  headline: string
  /** « samedi 14 mars » : la date, telle qu'on l'écrit. Vide si on ne veut rien. */
  dateLine: string
  /** Inscriptions au-delà desquelles la soirée est déclarée complète. */
  maxPlayers: number
}

export const DEFAULT_MAX_PLAYERS = 150
/** Au-delà, l'instance gratuite de l'hébergeur ne suit plus. */
export const MAX_PLAYERS_CEILING = 500

/**
 * Les réglages d'un espace tout neuf : le prénom de l'animateur fait le titre
 * (« La soirée / de Bob », « La soirée / d’Antoine »). Élidé devant une
 * voyelle : « La soirée de Antoine » s'affichait au mur de toute la famille.
 * La préposition descend avec le prénom : en surtitre, « LA SOIRÉE D’ »
 * restait seul sur sa ligne, l'apostrophe flottant en capitales espacées.
 */
export function defaultSettings(name: string): SpaceSettings {
  return {
    title: `La soirée ${deNom(name)}`,
    eyebrow: 'La soirée',
    headline: deNom(name),
    dateLine: '',
    maxPlayers: DEFAULT_MAX_PLAYERS,
  }
}

/**
 * Le titre que l'animateur a donné à sa soirée, ou `null` s'il a gardé celui
 * par défaut. À la clôture, « Les 40 ans de Sam » nomme la soirée mieux que
 * « Soirée du 23 septembre 2026 » ; mais « La soirée d’Antoine », identique
 * d'une soirée à l'autre, ne distinguerait rien dans l'historique : la date,
 * alors.
 */
export function titreChoisi(space: { title: string; name: string }): string | null {
  const titre = space.title.trim()
  if (!titre || titre === defaultSettings(space.name).title || titre === `La soirée de ${space.name}`) return null
  return titre
}

/**
 * Le nom que « Clore la soirée » propose. La soirée se range d'elle-même après
 * chaque quiz, sous sa date (`archiveTitle`) : ce nom automatique cède devant
 * le titre choisi par l'animateur. Un nom qu'il a tapé dans l'historique, lui,
 * reste proposé tel quel.
 */
export function titreDeCloture(rangee: string | undefined, space: { title: string; name: string }, jour: string): string {
  const automatique = !rangee || /^Soirée du /.test(rangee)
  if (!automatique) return rangee
  return titreChoisi(space) ?? rangee ?? `Soirée du ${jour}`
}

/**
 * Les réglages d'un espace quand on nomme sa soirée d'un seul champ — celui
 * de « Nouveau salon » : le nom fait le titre (la télé, le souvenir, le
 * bilan) et le grand titre de l'entrée, sous « La soirée ». Vidé, il rend le
 * titre d'office. Un salon ouvert depuis un profil ne se nommait nulle part :
 * « Les 40 ans de Sam » restait « La soirée de Nadia » au mur et « Soirée du
 * 9 novembre 2026 » au souvenir (la tablée du 9 novembre 2026).
 *
 * Tous les réglages, pas le seul titre : le serveur les remplace d'un bloc
 * (`AuthStore.updateSettings`), et la date ou le plafond d'invités d'un
 * espace réglé dans « Mon compte » reviendraient à l'office.
 */
export function reglagesAuNom(nom: string, space: { name: string; dateLine: string; maxPlayers: number }): SpaceSettings {
  const d = defaultSettings(space.name)
  const titre = tronquer(nom.trim(), 80)
  return {
    title: titre || d.title,
    eyebrow: d.eyebrow,
    headline: titre ? tronquer(titre, 40) : d.headline,
    dateLine: space.dateLine,
    maxPlayers: space.maxPlayers,
  }
}

/** Borne ce qui arrive du navigateur, et comble ce qui manque. */
export function normalizeSettings(raw: unknown, name: string): SpaceSettings {
  const d = defaultSettings(name)
  const r = { ...(raw && typeof raw === 'object' ? raw : {}) } as Record<string, unknown>
  const text = (v: unknown, fallback: string, max: number) =>
    typeof v === 'string' && v.trim() ? tronquer(v.trim(), max) : fallback
  // Les espaces créés avant l'élision gardent en base « La soirée de Antoine » :
  // l'ancien titre par défaut, reconnu mot pour mot, suit le nouveau. Un titre
  // que l'animateur a tapé lui-même n'est jamais touché.
  if (r.title === `La soirée de ${name}`) r.title = d.title
  // De même pour les défauts d'avant, « La soirée de / Antoine » puis « La
  // soirée d’ / Antoine » : reconnus au prénom seul en grand titre.
  if (
    (r.eyebrow === 'La soirée de' || r.eyebrow === `La soirée ${de(name).trim()}`) &&
    (r.headline === undefined || r.headline === name)
  ) {
    r.eyebrow = d.eyebrow
    r.headline = d.headline
  }
  const n = Number(r.maxPlayers)
  return {
    title: text(r.title, d.title, 80),
    eyebrow: text(r.eyebrow, d.eyebrow, 60),
    headline: text(r.headline, d.headline, 40),
    dateLine: typeof r.dateLine === 'string' ? tronquer(r.dateLine.trim(), 60) : '',
    maxPlayers: Number.isFinite(n) ? Math.min(MAX_PLAYERS_CEILING, Math.max(2, Math.round(n))) : d.maxPlayers,
  }
}

/** L'espace tel que les pages publiques et les téléphones le voient. */
export interface PublicSpace extends SpaceSettings {
  slug: string
  name: string
}

/** Un compte tel que l'administration et la page « Mon compte » le voient. */
export interface PublicAccount {
  id: string
  login: string
  name: string
  slug: string
  role: 'admin' | 'host'
  /** En attente d'activation, actif, ou désactivé par l'administrateur. */
  status: 'pending' | 'active' | 'disabled'
  createdAt: number
  lastLoginAt: number | null
}

/**
 * Un espace, à l'administration : son compte, et ce qui le fait reconnaître
 * d'un coup d'œil — depuis que chacun ouvre son salon, la plupart des
 * espaces n'ont ni mot de passe ni nom à eux, et la liste des seuls comptes
 * (« p-k3x9… », « en attente ») ne disait plus à qui ils étaient.
 */
export interface EspaceDAdministration extends PublicAccount {
  /** Ouvert par « Créer un salon » : sans mot de passe, un profil pour seule porte. */
  salon: boolean
  /** Le profil qui le tient ; null, un espace détaché (son profil supprimé) ou qu'on n'a jamais rattaché. */
  titulaire: { nom: string; avatar: string } | null
  quiz: number
  /** L'espace de l'administrateur qui regarde : il ne se désactive ni ne se supprime d'ici. */
  toi: boolean
}

/**
 * Le nom qu'on lit d'un espace, à l'administration : un salon porte celui de
 * son titulaire — son identifiant `p-…` ne disait rien. Une règle pour « Les
 * salons » et pour les soirées du QG : deux copies diraient deux choses.
 */
export function nomDeLEspace(e: { salon: boolean; titulaire: { nom: string } | null; name: string }): string {
  if (!e.salon) return e.name
  return e.titulaire ? `Le salon ${deNom(e.titulaire.nom)}` : `Un salon sans titulaire · ${e.name}`
}
