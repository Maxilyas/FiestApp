import { useEffect, useLayoutEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent, type MouseEvent, type Ref, type RefObject } from 'react'
import { api } from '../api'
import { deNom, espacesFines } from '../format'
import { useModale } from '../modale'
import { dejaPresente, retenirLaPresentation, retenirLeSon, retenirPourLAlbum, sonVoulu } from '../sphinx'
import { Divin } from './Divin'
import { Icon } from './Icon'
import { IMAGES } from './legendaires-peints'
import { CompteDeLaPhrase, PhraseDuDivin, placesDevoilees } from './PhraseDuDivin'
import { AvatarEnLigne, Nommes } from './Avatar'
import { DIVINS } from '../../../shared/divins'
import {
  ESSAIS_PAR_HABITUE,
  essaisDe,
  type AnnonceDeLaManche,
  type EnigmeDeLaManche,
  type EnigmeDuSphinx,
  type GesteDuSphinx,
  type HabitueDuSphinx,
  type MancheDuSphinx,
  type PhraseDuSphinx,
  type PieceDevoilee,
  type SorteDePiece,
  type SphinxOuvert,
  type TentativeDuSphinx,
  type VerdictDeLaManche,
  type VerdictDuSphinx,
  type VisiteDuSphinx as LaVisite,
} from '../../../shared/sphinx'

// Le Sphinx de l'accueil, côté écran (l'étape 2 du plan du 24 novembre 2026,
// `retours/2026-11-24/le-sphinx/plan.md` ; la maquette validée par le
// propriétaire, `sphinx.html` du même dossier, fait foi pour le rendu et les
// mots). Parfois, sur l'accueil d'un habitué, il surgit : l'accueil
// s'assombrit, l'écran frissonne, du sable se lève, sa boîte monte du bas en
// crans, et il naît du sable en mosaïque dans un éclair d'or. Il présente les
// Divins, nomme le Divin du moment, propose son énigme ; résolue, elle lui
// souffle un mot de sa phrase, qui vole jusqu'à sa place.
//
// Chargé à la demande (`leSphinx`, `client/src/sphinx.ts`), avec sa feuille et
// sa police pixel : seul un accueil que les missions disent visité le
// télécharge. Posé par-dessus l'accueil, jamais dedans : l'accueil est réglé
// au pixel en 360 × 640. Le serveur décide tout (`server/src/core/sphinx.ts`) ;
// ici, on montre ce qu'il envoie et on lui dit chaque geste.
//
// Muet par défaut — l'application ne fait jamais sonner un téléphone —, un
// haut-parleur dans la boîte l'allume. Moins de mouvement : le texte d'un
// coup, ni mosaïque, ni sable, ni secousse. Le lecteur d'écran entend chaque
// réplique entière, jamais lettre par lettre.

// ── Les mots ────────────────────────────────────────────────────────────────

const NOMBRES = ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize', 'dix-sept', 'dix-huit', 'dix-neuf', 'vingt']

/** Un nombre que le Sphinx dit : en lettres jusqu'à vingt, comme on parle. */
const enLettres = (n: number) => NOMBRES[n] ?? String(n)

/** Ce que le Sphinx pose, dit dans ses répliques : « mon énigme », « mon problème » — une charade se dit énigme. */
const laPiece = (sorte: SorteDePiece) => (sorte === 'probleme' ? 'problème' : 'énigme')

/**
 * « du *Séraphin* », « de l’*Ange Déchu* », « d’*Osiris* », « de *Chronos* » :
 * la préposition devant le nom d'un Divin, l'article fondu, le nom seul en or.
 */
export function deLui(nom: string): string {
  if (nom.startsWith('Le ')) return `du *${nom.slice(3)}*`
  if (nom.startsWith('La ')) return `de la *${nom.slice(3)}*`
  if (/^L[’']/.test(nom)) return `de l’*${nom.slice(2)}*`
  if (nom.startsWith('Les ')) return `des *${nom.slice(4)}*`
  const lie = deNom(nom)
  return `${lie.slice(0, lie.length - nom.trim().length)}*${nom.trim()}*`
}

/**
 * Le recueil d'où vient l'énigme, en trois morceaux : son titre, son auteur, son année — sinon tel quel. « Publié par »
 * le recueil de 1858, « recueillies par » les devinettes populaires de Rolland (1877).
 */
function laSource(recueil: string): { titre: string; auteur: string | null; annee: string | null } {
  const m = /^(.*?), (?:publié|recueillies) par ([^(,]+?)\s*(?:\(|,)/.exec(recueil)
  const annee = /(1[5-9]\d\d)(?!.*\d{4})/.exec(recueil)?.[1] ?? null
  return m ? { titre: m[1], auteur: m[2].trim(), annee } : { titre: recueil, auteur: null, annee }
}

/** Le site du fac-similé, nommé : Wikisource pour le recueil de 1858, l'Internet Archive pour les devinettes de Rolland. */
const leSite = (lien: string) => (/archive\.org/.test(lien) ? 'Internet Archive' : 'Wikisource')

/** Les répliques du Sphinx, telles que la maquette validée les dit — le prénom du joueur à la place de Léa. */
const DIT = {
  psst: (prenom: string) => `… Psst. *${prenom}*.`,
  jeSuis: 'Je suis le Sphinx. Je ne me montre qu’aux habitués… et toi, je te vois presque tous les jours.',
  divins: 'Dis-moi : as-tu déjà entendu parler des *Divins* ?',
  rares: 'Ce sont les avatars les plus rares de FiestApp. Ils ne s’achètent pas, et aucun coffre ne les donne.',
  exploit: 'Un Divin descend sur celui qui accomplit un exploit bien précis… mais personne ne sait lequel.',
  moment: (nom: string) => `En ce moment, tous les habitués cherchent le secret ${deLui(nom)}. Il est caché dans une phrase.`,
  proposer: (sorte: SorteDePiece) => `Chacun en reçoit des mots différents. Résous mon ${laPiece(sorte)}, et je t’en souffle un.`,
  // Une phrase que tous ont retrouvée, qu'il finit avec le Sphinx (le choix du propriétaire du 26 novembre 2026) : celle
  // qu'il a choisie, ou — il porte le Divin du moment, toutes sont retrouvées — la plus ancienne qui lui manque.
  suite: (nom: string, choisie: boolean) =>
    choisie
      ? `Tous les habitués ont retrouvé la phrase ${deLui(nom)}… et toi, tu as choisi de la finir avec moi, mot à mot.`
      : `Tous les habitués ont retrouvé la phrase ${deLui(nom)}, mais il t’en manque des mots. Finissons-la, toi et moi.`,
  proposerLaSuite: (sorte: SorteDePiece) => `Résous mon ${laPiece(sorte)}, et je t’en souffle un que tu n’as pas.`,
  // La présentation passée (le souhait du propriétaire du 1er décembre 2026 : « à partir de la seconde visite, passer
  // rapidement le texte ») : d'une seule réplique, la phrase d'où il souffle et ce qu'il propose — le Divin du moment
  // a pu changer depuis sa dernière visite.
  passee: (nom: string, sorte: SorteDePiece, suite: boolean) =>
    suite
      ? `Finissons la phrase ${deLui(nom)}. Résous mon ${laPiece(sorte)}, et je t’en souffle un mot que tu n’as pas.`
      : `Tous les habitués cherchent le secret ${deLui(nom)}. Résous mon ${laPiece(sorte)}, et je t’en souffle un mot.`,
  revoila: (sorte: SorteDePiece) => `Te revoilà. Mon ${laPiece(sorte)} t’attendait.`,
  // Une énigme attend sa fin, de jour en jour (le choix du propriétaire du 25 novembre 2026) : il ne promet plus d'heure.
  plusTard: 'Comme tu voudras. Je reste là : touche-moi quand tu voudras l’entendre.',
  plusTardEnigme: (sorte: SorteDePiece) => `Prends ton temps. Mon ${laPiece(sorte)} t’attendra, et tes essais aussi.`,
  // L'année de son livre : 1858, le recueil de la maquette ; une devinette populaire « se disait » (Rolland, 1877).
  ecoute: (annee: string | null, populaire: boolean) =>
    annee ? (populaire ? `Celle-ci se disait déjà en *${annee}*. Écoute bien…` : `Celle-ci a été écrite en *${annee}*. Écoute bien…`) : 'Écoute bien…',
  // Une visite sur cinq, un problème (le souhait du propriétaire du 25 novembre 2026, sur les « Can you solve this
  // riddle? » de TED-Ed) : une petite histoire, une réponse fermée, puis la solution pas à pas — sans indice.
  ecouteProbleme: 'Cette fois, un *problème*. Lis bien… et prends ton temps.',
  // Un problème difficile (le choix du propriétaire du 26 novembre 2026, « des riddles durs ») : il attend sa fin de jour en
  // jour, et le Sphinx le dit — on peut y réfléchir des jours, ou en parler à un ami.
  ecouteRedoutable: 'Cette fois, un problème *redoutable*. Prends des jours s’il le faut : il t’attendra.',
  unNombre: (essais: number) => `Écris un nombre en haut. ${essais >= 3 ? 'Tu as trois essais.' : essais === 2 ? 'Il te reste deux essais.' : 'Il te reste un seul essai.'}`,
  aChoisir: 'Choisis en haut. Un seul essai : réfléchis bien.',
  voirLaSolution: 'Tu veux voir comment on le résout ?',
  regarde: 'Regarde comment on le résout.',
  quiSuisJe: (sorte: EnigmeDuSphinx['sorte'], essais: number) =>
    `${sorte === 'charade' ? 'Quel est mon tout ?' : 'Qui suis-je ?'} Écris ta réponse en haut. ${essais >= 3 ? 'Tu as trois essais.' : essais === 2 ? 'Il te reste deux essais.' : 'Il te reste un seul essai.'}`,
  brule: 'Tu brûles… mais ce n’est pas ça. Cet essai ne compte pas.',
  dejaDite: 'Celle-là, tu me l’as déjà dite. Cet essai ne compte pas.',
  faux: (restants: number) => (restants >= 2 ? 'Non… Le sable a bougé, pas ta réponse. Encore *deux essais*.' : 'Non. Plus qu’*un essai*. Réfléchis bien.'),
  exact: (solution: string) => `… Exact. C’était ${solution}.`,
  voici: (nom: string) => `Voici un mot de la phrase ${deLui(nom)}.`,
  neuf: 'Et celui-là, *personne ne l’avait encore*.',
  dejaTrouve: 'Celui-là, d’autres habitués l’avaient déjà. Il est à toi maintenant.',
  // Un mot neuf par jour, en moyenne, et au hasard — la même chance pour chacun, à toute heure (le choix du propriétaire
  // du 26 novembre 2026 : le premier levé l'emportait). Il le dit, sans reproche.
  pasLeNeuf: 'Pas de mot neuf cette fois : je n’en souffle qu’un par jour, à peu près, et au hasard. Celui-là, d’autres l’avaient : il est à toi.',
  resteAFinir: (reste: number) =>
    `Encore ${enLettres(reste)} mot${reste > 1 ? 's' : ''}, et tu l’auras finie toi-même. Je t’en soufflerai un autre à ma prochaine visite.`,
  finie: (nom: string) => `Avec ce mot, tu as retrouvé toi-même chaque mot de la phrase ${deLui(nom)} !`,
  finieAlbum: 'Elle t’attend dans ton album, entière. La prochaine fois, je te parlerai du Divin du moment.',
  autres: (n: number) =>
    n > 0
      ? // « Comparez vos mots » ne disait pas où les mettre (le premier retour de la production, le 24 novembre 2026).
        `Les autres habitués en ont trouvé ${enLettres(n)}. Demande-leur : dans ton album, tu inscriras leurs mots sur ta phrase.`
      : 'Les autres habitués n’en ont encore aucun. Parle-leur : à plusieurs, vous lirez la phrase entière.',
  album: 'Ta phrase t’attend dans ton album. Quand vous l’aurez reconstituée, je vous parlerai d’un autre Divin.',
  entiere: (nom: string) => `Avec ce mot, la phrase ${deLui(nom)} est entière : tous ensemble, vous l’avez *reconstituée* !`,
  entiereAlbum: 'Elle t’attend dans ton album. Je vous parlerai bientôt d’un autre Divin.',
  laLire: 'Tu veux la lire en entier ? Ou la finir avec moi, un mot à chaque visite ? Chacun choisit… quand il veut.',
  laFinir: 'Entendu. À chaque visite, je te soufflerai un mot qui te manque, jusqu’au dernier.',
  laVoici: 'La voici. Je vous parlerai bientôt d’un autre Divin.',
  plusTardDansLAlbum: 'Comme tu voudras. Elle t’attend dans ton album, le jour où tu voudras la lire.',
  perdu: (solution: string) => `Le sable se referme. C’était ${solution}.`,
  chat: (solution: string) => `Dommage. C’était ${solution}.`,
  // La maquette promettait le lendemain : une visite ne vient qu'un jour sur trois.
  autreJour: 'Je reviendrai un autre jour, avec une autre énigme et un autre mot à souffler.',
  sansReseau: (motif: string) => `Le sable m’a retenu. ${motif}.`,

  // ── Les trois énigmes (le plan du 13 décembre 2026) ──
  // La première fois, il est en colère, et l'on ne passe pas (le choix du propriétaire du 13 décembre 2026 : « il faut
  // que ça ne soit pas passable la première fois. Puis après […] un texte plus court et le sphinx pas en colère ») : il
  // sait que ses énigmes passaient de main en main. À qui ne l'a jamais vu, la présentation des Divins, sans reproche.
  colere: (prenom: string) => `… *${prenom}*.`,
  saisTout: 'Je sais tout. Vos petits messages. Mes énigmes qui passent de main en main… et mes réponses avec.',
  parlezVous: 'Vous aimez vous parler ? Alors parlez-vous. Désormais, vous chercherez *ensemble*.',
  troisEnigmes: 'Je pose *trois énigmes* à la fois. Chaque nuit, je tire au sort qui les reçoit : deux par énigme, puis un de plus chaque jour.',
  troisJours: 'Trois jours pour la trouver, trois essais chacun. Passé ce temps, je la change.',
  aVousTous: 'Résolvez les trois, et je vous souffle un mot. *À vous tous*.',
  // Ensuite, court, et calme.
  nouvelle: (prenom: string) => `… Psst. *${prenom}*. Trois énigmes, et un mot pour tous quand elles sont résolues.`,
  laTienne: (rang: string, avec: string) =>
    avec ? `Toi, tu as la *${rang}*… avec ${avec}.` : `Toi, tu as la *${rang}*. Personne d’autre ne l’a encore : quelqu’un te rejoindra.`,
  tuRejoins: (avec: string, tentee: boolean) => `Aujourd’hui, tu rejoins ${avec}.${tentee ? ' Regarde ce qu’ils ont tenté.' : ''}`,
  // De temps en temps, une difficile à la place de la moyenne (le choix du propriétaire du 14 décembre 2026), et il
  // l'annonce : sa difficulté, rien de sa réponse.
  redoutable: (rang: string, sienne: boolean) =>
    sienne
      ? 'Et la tienne est *redoutable* : je n’en pose qu’une de temps en temps. Prenez vos trois jours, et parlez-vous.'
      : `Cette fois, la *${rang}* est *redoutable* : je n’en pose qu’une de temps en temps.`,
  tonEnigme: 'Ton énigme t’attend.',
  trouvee: (binome: boolean, solution: string) => `${binome ? 'Ton binôme a trouvé votre énigme' : 'Votre énigme est trouvée'} ! C’était ${solution}.`,
  // Trouvée par un autre : sa réponse ne se dit plus d'office (le choix du propriétaire du 16 décembre 2026 : « quelqu'un
  // qui résout une énigme laisse la personne avec elle sans avoir pu réfléchir ») — il la cherche, ou la demande.
  trouveeAChercher: (binome: boolean, avantToi: boolean) =>
    avantToi
      ? `${binome ? 'Ton binôme a trouvé votre énigme' : 'Votre énigme est trouvée'}… avant même que tu la voies.`
      : `${binome ? 'Ton binôme a trouvé votre énigme' : 'Votre énigme est trouvée'}… mais pas toi.`,
  laChercher: 'Tu veux la chercher toi-même ? Sa réponse t’attend : demande-la quand tu veux.',
  tonEnigmeAChercher: 'Ton énigme t’attend encore. Tu la cherches, ou tu veux sa réponse ?',
  cetait: (solution: string) => `C’était ${solution}.`,
  aSonTour: (solution: string) => `… Exact. C’était ${solution}. Tu l’as trouvée, toi aussi.`,
  perdueApres: (solution: string) => `Non… Plus d’essai. C’était ${solution}.`,
  tAttendAlbum: 'Ton énigme t’attend dans ton album, quand tu voudras la chercher.',
  changee: (solution: string) => `Personne n’a trouvé la vôtre à temps. C’était ${solution}.`,
  uneAutre: (avec: string) => (avec ? `Je la change. En voici une autre, pour toi et ${avec}.` : 'Je la change. En voici une autre.'),
  lesTrois: 'Les trois énigmes sont résolues !',
  chacun: (n: number) =>
    n > 1 ? `Vous étiez ${enLettres(n)} : chacun de vous reçoit ce mot. Demain, je pose une nouvelle manche.` : 'Demain, je pose une nouvelle manche.',
  sansMot: 'Personne n’a trouvé la dernière à temps : cette manche se clôt *sans mot*. Demain, je vous en pose une autre.',
  resolue: 'Votre énigme est résolue.',
  dejaDiteManche: 'Celle-là, on me l’a déjà dite. Cet essai ne compte pas.',
  fauxManche: (restants: number) => (restants >= 2 ? 'Non… Encore *deux essais* pour toi.' : 'Non. Plus qu’*un essai* pour toi. Réfléchis bien.'),
  plusDEssais: (avec: string) => (avec ? `Non. Tes trois essais sont donnés : c’est à ${avec}, maintenant.` : 'Non. Tes trois essais sont donnés.'),
  plusTardManche: 'Prends ton temps. Ton énigme t’attendra, et tes essais aussi.',
  aider: 'Tu peux lire leurs énigmes, et les aider.',
}

/** La place d'une énigme dans la manche, dite : « la première ». */
const RANGS_DE_LA_MANCHE = ['première', 'deuxième', 'troisième']

/** Des prénoms en or, à la française : « *Tom* », « *Inès* et *Hugo* », « *Léa*, *Tom* et *Max* ». */
function enOr(noms: readonly string[]): string {
  return noms.map(n => `*${n}*`).reduce((a, n, i, t) => (i === 0 ? n : i === t.length - 1 ? `${a} et ${n}` : `${a}, ${n}`), '')
}

/** « d’*Inès* et *Hugo* », « de *Jade* et *Max* » : la préposition élidée devant le premier prénom. */
function deCeuxLa(noms: readonly string[]): string {
  const lie = deNom(noms[0])
  return `${lie.slice(0, lie.length - noms[0].trim().length)}${enOr(noms)}`
}

/**
 * Ce qui reste de la manche, hors de la sienne : « Il ne manque que celle de *Jade* et *Max*. » — et une énigme que
 * personne n'a encore reçue se dit ainsi.
 */
function ceQuiReste(manche: MancheDuSphinx): string {
  const autres = manche.enigmes.filter(e => e.etat === 'ouverte' && !e.sienne)
  const celle = (e: EnigmeDeLaManche) => (e.membres.length ? `celle ${deCeuxLa(e.membres.map(m => m.nom))}` : 'une que personne n’a encore reçue')
  if (autres.length === 0) return ''
  if (autres.length === 1) return `Il ne manque que ${celle(autres[0])}.`
  return `Il manque encore ${autres.map(celle).join(', et ')}.`
}

/** « Une sur trois. Il ne manque que… » : le compte de la manche, dit. */
function leCompte(manche: MancheDuSphinx): string {
  const n = manche.resolues
  return `${n === 0 ? 'Aucune' : enLettres(n).replace(/^./, c => c.toUpperCase()).replace(/^Un$/, 'Une')} sur trois. ${ceQuiReste(manche)}`.trim()
}

/** La solution d'une énigme close de la manche, telle que le Sphinx la dit — comme celle d'une visite. */
const laSolutionDe = (p: Pick<PieceDevoilee, 'solution' | 'cle'>) => `« *${p.solution}* »${p.cle ? ` (${p.cle})` : ''}`

/**
 * La solution telle que le Sphinx la dit, en or entre guillemets : celle de la
 * clé du livre, telle qu'elle s'y écrit — sans article, une majuscule qu'une
 * phrase n'aurait pas : nue dans la phrase, elle se lisait de travers —, et
 * pour une charade, son découpage.
 */
const laSolution = (e: EnigmeDuSphinx) => `« *${e.solution ?? ''}* »${e.cle ? ` (${e.cle})` : ''}`

// ── Le son : de petits bips d'autrefois, faits sur place ───────────────────

export interface Sons {
  /** Ouvre le son — au toucher du haut-parleur, le geste que le navigateur attend. */
  ouvrir(): void
  bip(): void
  grondement(): void
  apparition(): void
  menu(): void
  faux(): void
  presque(): void
  juste(): void
  lettre(): void
}

/**
 * Les sons de la maquette, en WebAudio : rien à télécharger. Ils ne sortent
 * que si `allume()` le dit — le haut-parleur de la boîte — : jamais par le son
 * de l'écran commun (`client/src/sound.ts`), qui sonne d'office là-bas.
 */
export function fabriquerLesSons(allume: () => boolean): Sons {
  let audio: AudioContext | null = null
  const ouvrir = () => {
    if (audio) {
      if (audio.state === 'suspended') void audio.resume()
      return
    }
    try {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      audio = Ctor ? new Ctor() : null
    } catch {
      audio = null
    }
  }
  const note = (freq: number, duree: number, { type = 'square', volume = 0.03, a = 0, glisse }: { type?: OscillatorType; volume?: number; a?: number; glisse?: number } = {}) => {
    if (!allume()) return
    if (!audio) ouvrir()
    if (!audio) return
    try {
      const t = audio.currentTime + a
      const o = audio.createOscillator()
      const g = audio.createGain()
      o.type = type
      o.frequency.setValueAtTime(freq, t)
      if (glisse) o.frequency.exponentialRampToValueAtTime(glisse, t + duree)
      g.gain.setValueAtTime(volume, t)
      g.gain.exponentialRampToValueAtTime(0.0001, t + duree)
      o.connect(g).connect(audio.destination)
      o.start(t)
      o.stop(t + duree + 0.02)
    } catch {
      // Un navigateur qui refuse : le Sphinx se tait, rien d'autre ne change.
    }
  }
  return {
    ouvrir,
    bip: () => note(560 + Math.random() * 90, 0.035, { volume: 0.022 }),
    grondement: () => {
      note(90, 0.9, { type: 'sine', volume: 0.18, glisse: 38 })
      note(1320, 0.5, { type: 'sine', volume: 0.02, a: 0.35, glisse: 1760 })
    },
    apparition: () => [1047, 1319, 1568, 2093].forEach((f, i) => note(f, 0.28, { type: 'sine', volume: 0.03, a: i * 0.07 })),
    menu: () => note(880, 0.05, { volume: 0.025 }),
    faux: () => note(180, 0.28, { volume: 0.05, glisse: 90 }),
    presque: () => {
      note(440, 0.08, { type: 'triangle', volume: 0.05 })
      note(415, 0.12, { type: 'triangle', volume: 0.05, a: 0.09 })
    },
    juste: () => [523, 659, 784, 1047, 1319].forEach((f, i) => note(f, 0.16, { type: 'triangle', volume: 0.06, a: i * 0.085 })),
    lettre: () => note(988, 0.05, { type: 'triangle', volume: 0.04 }),
  }
}

/** La vibration de l'arrivée, d'une réponse fausse, du mot gagné : sous try/catch, un navigateur intégré peut la refuser. */
function vibrer(motif: number | number[]) {
  try {
    navigator.vibrate?.(motif)
  } catch {
    // Refusée : rien.
  }
}

/** Le système demande-t-il moins de mouvement ? Lu une fois par visite. */
export function moinsDeMouvement(): boolean {
  try {
    return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
  } catch {
    return false
  }
}

// ── La boîte de dialogue ────────────────────────────────────────────────────

/** Une réplique : son texte (les mots en or entre astérisques), et son numéro — la même phrase redite se réécrit. */
interface Replique {
  n: number
  texte: string
  /** Une erreur : elle se dit dans la boîte, en rouge, et dit quoi faire. */
  erreur?: boolean
}

/** Ce que la boîte laisse à la visite : finir d'un toucher la réplique qui s'écrit. */
interface FinDeLaFrappe {
  finir: () => void
}

/** Le temps d'une lettre, comme on parle : un souffle aux points de suspension, une pause à la ponctuation. */
const delaiApres = (c: string) => (c === '…' ? 260 : /[.!?]/.test(c) ? 160 : /[,;:]/.test(c) ? 90 : 26)

/** Les lettres d'une réplique, chacune sa place dès le départ : un mot ne saute pas de ligne en s'écrivant. */
function lesLettres(texte: string): { c: string; or: boolean }[] {
  const lettres: { c: string; or: boolean }[] = []
  let or = false
  for (const c of espacesFines(texte)) {
    if (c === '*') or = !or
    else lettres.push({ c, or })
  }
  return lettres
}

/** Une réplique qui s'écrit lettre par lettre — d'un coup sous moins de mouvement —, puis le dit (`onFini`). */
function Frappe({ texte, calme, onFini, fin, bip }: { texte: string; calme: boolean; onFini?: () => void; fin?: RefObject<FinDeLaFrappe | null>; bip?: () => void }) {
  const lettres = useMemo(() => lesLettres(texte), [texte])
  const [vues, setVues] = useState(calme ? lettres.length : 0)
  const rappel = useRef(onFini)
  rappel.current = onFini
  useEffect(() => {
    let vivant = true
    let fini = false
    let minuterie = 0
    const terminer = () => {
      if (fini) return
      fini = true
      window.clearTimeout(minuterie)
      setVues(lettres.length)
      rappel.current?.()
    }
    if (fin) fin.current = { finir: terminer }
    if (calme || lettres.length === 0) {
      terminer()
      return () => void (vivant = false)
    }
    let i = 0
    const suivante = () => {
      if (!vivant || fini) return
      i++
      setVues(i)
      const c = lettres[i - 1].c
      if (i % 2 === 1 && c.trim()) bip?.()
      if (i >= lettres.length) terminer()
      else minuterie = window.setTimeout(suivante, delaiApres(c))
    }
    minuterie = window.setTimeout(suivante, 40)
    return () => {
      vivant = false
      window.clearTimeout(minuterie)
      if (fin?.current?.finir === terminer) fin.current = null
    }
  }, [lettres, calme]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
      {lettres.map(({ c, or }, i) => {
        const lettre = (
          <span key={i} className={i < vues ? 'sx-l sx-v' : 'sx-l'}>
            {c}
          </span>
        )
        return or ? <em key={i}>{lettre}</em> : lettre
      })}
    </>
  )
}

/**
 * La boîte de dialogue : un cadre de jeu d'autrefois, double filet d'or,
 * quatre rivets, l'étiquette « Le Sphinx », la réplique qui s'écrit et le ▼
 * qui attend un toucher. Le lecteur d'écran entend la réplique entière, dans
 * une région qui se dit ; les lettres qui s'écrivent lui sont tues. Le
 * haut-parleur à côté de l'étiquette : muet d'office.
 */
export function BoiteDuSphinx({
  replique,
  calme,
  attend,
  son,
  onSon,
  onFini,
  fin,
  bip,
  etat = 'la',
  refBoite,
  onSuite,
}: {
  replique: string | Replique | null
  calme: boolean
  attend: boolean
  son: boolean
  onSon: () => void
  onFini?: () => void
  fin?: RefObject<FinDeLaFrappe | null>
  bip?: () => void
  /** Elle monte du bas en crans, se tient là, puis repart. */
  etat?: 'cachee' | 'la' | 'part'
  refBoite?: Ref<HTMLDivElement>
  /**
   * La page qui attend un toucher pour passer à la réplique suivante le dit par un vrai bouton (le puits) : « Suite », à
   * cheval sur le filet du bas, à la place du ▼. Quatre joueurs sur cinq ne voyaient pas qu'il fallait toucher la boîte,
   * et au lecteur d'écran rien ne la faisait avancer (la tablée du puits, le 30 novembre 2026). Il ne se montre qu'à
   * l'attente, et reste là sous le focus : qui l'enchaîne au clavier ne le perd pas pendant qu'une réplique s'écrit —
   * le toucher la finit, comme un toucher sur la boîte.
   */
  onSuite?: () => void
}) {
  const r: Replique | null = typeof replique === 'string' ? { n: 0, texte: replique } : replique
  const lue = r ? espacesFines(r.texte.replace(/\*/g, '')) : ''
  return (
    <div className={`sx-boite sx-boite-${etat}${attend ? ' sx-attend' : ''}`} ref={refBoite}>
      <span className="sx-rivet" aria-hidden="true" />
      <span className="sx-rivet" aria-hidden="true" />
      <span className="sx-rivet" aria-hidden="true" />
      <span className="sx-rivet" aria-hidden="true" />
      {/* Le haut-parleur, un rivet de plus à gauche de l'étiquette : à droite, loin du Sphinx couché sur la boîte. */}
      <span className="sx-tete">
        <button type="button" className="sx-son" aria-pressed={son} aria-label="Le son du Sphinx" onClick={onSon}>
          <Icon name={son ? 'volume' : 'volume-off'} />
        </button>
        <span className="sx-etiquette" aria-hidden="true">
          Le Sphinx
        </span>
      </span>
      <p className={r?.erreur ? 'sx-texte sx-erreur' : 'sx-texte'} aria-hidden="true">
        {r && <Frappe key={r.n} texte={r.texte} calme={calme} onFini={onFini} fin={fin} bip={bip} />}
      </p>
      {/* Toujours là, vide d'abord : une région qui apparaît avec son texte n'est pas toujours lue. */}
      <p className="sr-only" aria-live="polite">
        {lue}
      </p>
      {onSuite ? (
        <button type="button" className="sx-suite-bouton" onClick={onSuite}>
          <span>Suite</span>
        </button>
      ) : (
        <span className="sx-suite" aria-hidden="true" />
      )}
    </div>
  )
}

// ── L'énigme ───────────────────────────────────────────────────────────────

/**
 * L'énigme, écrite en haut de l'écran — le clavier du téléphone monte par le
 * bas : son numéro, ses essais en losanges, ses vers qui paraissent un à un,
 * sa source, le champ de la réponse, puis ses deux sorties : « Plus tard » et
 * « Je donne ma langue au chat ». Le champ n'a jamais le focus d'office : le
 * clavier pousserait la boîte hors de l'écran — on le touche quand on a sa
 * réponse. « Plus tard » est le retour du propriétaire du 24 novembre 2026 :
 * Échap seul remettait une énigme ouverte à plus tard, et un téléphone n'en a
 * pas — qui voulait y réfléchir n'avait que la langue au chat.
 */
export function ParcheminDeLEnigme({
  enigme,
  essaisRestants,
  versMontres,
  valeur,
  faux,
  montre = true,
  choisie = null,
  onValeur,
  onRepondre,
  onChoisir,
  onChat,
  onPlusTard,
  refChamp,
}: {
  enigme: EnigmeDuSphinx
  essaisRestants: number
  versMontres: number
  valeur: string
  faux: boolean
  montre?: boolean
  /** Un problème à choisir : la proposition touchée, le temps que le Sphinx juge — puis marquée juste ou fausse. */
  choisie?: number | null
  onValeur: (v: string) => void
  onRepondre: () => void
  onChoisir?: (place: number) => void
  onChat: () => void
  onPlusTard: () => void
  refChamp?: Ref<HTMLInputElement>
}) {
  if (enigme.probleme) {
    return (
      <ParcheminDuProbleme
        enigme={enigme}
        essaisRestants={essaisRestants}
        paragraphesMontres={versMontres}
        valeur={valeur}
        faux={faux}
        montre={montre}
        choisie={choisie}
        onValeur={onValeur}
        onRepondre={onRepondre}
        onChoisir={onChoisir}
        onChat={onChat}
        onPlusTard={onPlusTard}
        refChamp={refChamp}
      />
    )
  }
  const source = laSource(enigme.source.recueil)
  const soumettre = (e: FormEvent) => {
    e.preventDefault()
    onRepondre()
  }
  return (
    <section className={'sx-parchemin' + (montre ? ' sx-montre' : '')} aria-label="L’énigme du Sphinx">
      <div className="sx-parchemin-tete">
        {/* Son numéro ne vient qu'avec sa solution (le serveur le tait avant) : avec le recueil, il menait à la clé du livre. */}
        <p className="sx-sourcil">{`${enigme.sorte === 'charade' ? 'La charade' : 'L’énigme'}${enigme.numero ? ` n° ${enigme.numero}` : ''}`}</p>
        <EssaisDuSphinx total={essaisDe(enigme)} restants={essaisRestants} />
      </div>
      <p className="sx-vers">
        {enigme.vers.map((v, i) => (
          <span key={i} className={i < versMontres ? 'sx-la' : undefined}>
            {espacesFines(v)}
          </span>
        ))}
      </p>
      <p className="sx-source">
        <i>{source.titre}</i>
        {source.auteur && `, ${source.auteur}`}
        {source.annee && `, ${source.annee}`} · domaine public
        {/* Le lien vers sa page du livre, une fois qu'elle a sa solution : avant, il y menait, et à sa clé. */}
        {enigme.source.facSimile && (
          <>
            , via{' '}
            <a href={enigme.source.facSimile} target="_blank" rel="noopener noreferrer">
              {leSite(enigme.source.facSimile)}
            </a>
          </>
        )}
      </p>
      <form className={'sx-reponse' + (faux ? ' sx-faux' : '')} onSubmit={soumettre} autoComplete="off">
        <label className="sr-only" htmlFor="sx-reponse">
          Ta réponse
        </label>
        <input
          id="sx-reponse"
          ref={refChamp}
          value={valeur}
          onChange={e => onValeur(e.target.value)}
          placeholder="Ta réponse"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="done"
          maxLength={80}
        />
        <button type="submit">Répondre</button>
      </form>
      <div className="sx-issues">
        <button type="button" className="sx-plus-tard" onClick={onPlusTard}>
          Plus tard
        </button>
        <button type="button" className="sx-chat" onClick={onChat}>
          Je donne ma langue au chat
        </button>
      </div>
    </section>
  )
}

/** Ses essais en losanges d'or, qui s'éteignent un à un : trois, un seul pour un problème à choisir. */
function EssaisDuSphinx({ total, restants }: { total: number; restants: number }) {
  const perdus = Math.max(0, total - restants)
  return (
    <span className="sx-essais" role="img" aria-label={`${restants} essai${restants > 1 ? 's' : ''} restant${restants > 1 ? 's' : ''}`}>
      {Array.from({ length: total }, (_, i) => (
        <i key={i} className={i < perdus ? 'sx-perdu' : undefined} />
      ))}
    </span>
  )
}

// ── Les trois énigmes : le tableau de la manche, son énigme ─────────────────

/** L'état d'une énigme sur sa carte : « Encore 2 jours », « Dernier jour », « Résolue » — ses jours comptés au serveur. */
function etatDeLaCarte(e: EnigmeDeLaManche): string {
  // Trouvée par un autre, il la cherche encore : elle compte pour la manche, pas encore pour lui.
  if (e.aChercher) return 'À chercher'
  if (e.etat === 'resolue') return 'Résolue'
  if (e.etat === 'changee') return 'Pas trouvée'
  // Personne ne l'a encore reçue : ses jours ne courent pas, sa carte le dit sous son nom (« Elle attend… »).
  if (e.joursRestants === undefined) return ''
  return e.joursRestants <= 1 ? 'Dernier jour' : `Encore ${e.joursRestants} jours`
}

/**
 * Le tableau de la manche (la maquette validée le 13 décembre 2026) : le compte en losanges, « 1/3 », puis les trois
 * énigmes en cartes — la sienne en or —, leurs membres et leur état. Chacune se touche : toutes se lisent, seuls leurs
 * membres répondent.
 */
export function TableauDeLaManche({ manche, montre = true, onOuvrir }: { manche: MancheDuSphinx; montre?: boolean; onOuvrir?: (id: number) => void }) {
  const n = manche.resolues
  return (
    <section className={'sx-manche' + (montre ? ' sx-montre' : '')} aria-label="Les trois énigmes du moment">
      <div className="sx-manche-tete">
        <p className="sx-sourcil">Les trois énigmes</p>
        <p className="sx-compte" role="img" aria-label={`${n} résolue${n > 1 ? 's' : ''} sur 3`}>
          {manche.enigmes.map(e => (
            <i key={e.id} className={e.etat === 'resolue' ? 'sx-trouvee' : undefined} />
          ))}
          <b>{n}/3</b>
        </p>
      </div>
      <ol>
        {manche.enigmes.map(e => (
          <li key={e.id}>
            <button
              type="button"
              className={
                'sx-carte' + (e.redoutable ? ' sx-redoutable' : '') + (e.sienne ? ' sx-sienne' : '') + (e.aChercher ? ' sx-a-chercher' : e.etat === 'resolue' ? ' sx-resolue' : '')
              }
              onClick={() => onOuvrir?.(e.id)}
            >
              <span className="sx-carte-tete">
                <span className="sx-carte-rang">
                  {e.sienne ? 'Ton énigme' : `Énigme ${e.place}`}
                  {e.remplacement ? ' · nouvelle' : ''}
                  {e.redoutable && <span className="sx-carte-redoutable"> · redoutable</span>}
                </span>
                {etatDeLaCarte(e) && <span className="sx-carte-etat">{etatDeLaCarte(e)}</span>}
              </span>
              <span className="sx-membres">
                {e.membres.length === 0 ? (
                  <span className="sx-personne">Elle attend ses premiers membres</span>
                ) : (
                  e.membres.map(m => (
                    <span key={m.id} className="sx-membre">
                      <AvatarEnLigne de={m} /> {m.toi ? 'toi' : m.nom}
                    </span>
                  ))
                )}
              </span>
            </button>
          </li>
        ))}
      </ol>
    </section>
  )
}

/** Ce que ses membres ont tenté, le plus récent d'abord : leur prénom, leur réponse, « non » ou « ça brûle ». Cinq au plus. */
function TentativesDeLaManche({ tentatives }: { tentatives: readonly TentativeDuSphinx[] }) {
  if (tentatives.length === 0) return null
  return (
    <section className="sx-tente" aria-label="Ce qu’ils ont tenté">
      <h3>Ce qu’ils ont tenté</h3>
      <ul>
        {tentatives.slice(0, 5).map((t, i) => (
          <li key={i}>
            <AvatarEnLigne de={t} />
            <b>{t.toi ? 'Toi' : t.nom}</b>
            <span className="sx-tente-dit">{espacesFines(`« ${t.texte} »`)}</span>
            <span className={t.verdict === 'brulant' ? 'sx-tente-brule' : 'sx-tente-non'}>{t.verdict === 'brulant' ? 'ça brûle' : 'non'}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}

/**
 * Une énigme de la manche, en haut de l'écran : à qui elle est (« avec Tom »), ses vers, sa source, et — la sienne,
 * ouverte — ses essais, le champ et « Plus tard » ; close, sa réponse à ses membres ; une autre, « seuls ses membres
 * y répondent ». Dessous, ce que ses membres ont tenté. Pas de langue au chat : elle est à eux tous.
 */
export function ParcheminDeLaManche({
  enigme,
  montre = true,
  versMontres = Infinity,
  champ = false,
  valeur = '',
  faux = false,
  onValeur,
  onRepondre,
  onPlusTard,
  onVoir,
  onRetour,
  refChamp,
}: {
  enigme: EnigmeDeLaManche
  montre?: boolean
  versMontres?: number
  /** Le champ et « Plus tard » : la sienne, ouverte — ou trouvée par un autre, qu'il cherche —, quand le Sphinx attend sa réponse. */
  champ?: boolean
  valeur?: string
  faux?: boolean
  onValeur?: (v: string) => void
  onRepondre?: () => void
  onPlusTard?: () => void
  /** Trouvée par un autre, qu'il cherche : « Voir la réponse », à tout moment. */
  onVoir?: () => void
  /** Ouverte depuis le tableau : « ← Les trois énigmes ». */
  onRetour?: () => void
  refChamp?: Ref<HTMLInputElement>
}) {
  const source = laSource(enigme.source.recueil)
  const autres = enigme.membres.filter(m => !m.toi)
  const ouverte = enigme.etat === 'ouverte'
  // Ouverte, ou trouvée par un autre et qu'il cherche encore : il y répond.
  const aRepondre = ouverte || !!enigme.aChercher
  const soumettre = (e: FormEvent) => {
    e.preventDefault()
    onRepondre?.()
  }
  const sorte = enigme.sorte === 'charade' ? 'charade' : 'énigme'
  return (
    <div className={'sx-de-la-manche' + (montre ? ' sx-montre' : '')}>
      <section className="sx-parchemin sx-montre" aria-label={enigme.sienne ? `Ta ${sorte}` : `L’${sorte} ${enigme.place}`}>
        <div className="sx-parchemin-tete">
          {/* Son numéro ne vient qu'avec sa solution (le serveur le tait avant) : avec le recueil, il menait à la clé du livre. */}
          <p className="sx-sourcil">
            {`${enigme.sienne ? (enigme.sorte === 'charade' ? 'Ta charade' : 'Ton énigme') : `Énigme ${enigme.place}`}${enigme.numero ? ` · n° ${enigme.numero}` : ''}`}
            {enigme.redoutable && <span className="sx-carte-redoutable"> · redoutable</span>}
          </p>
          {enigme.sienne && aRepondre && <EssaisDuSphinx total={ESSAIS_PAR_HABITUE} restants={enigme.essaisRestants ?? 0} />}
        </div>
        {autres.length > 0 && (
          <p className="sx-avec">
            {enigme.sienne ? 'avec ' : ''}
            <Nommes joueurs={autres} />
          </p>
        )}
        <p className="sx-vers">
          {enigme.vers.map((v, i) => (
            <span key={i} className={i < versMontres ? 'sx-la' : undefined}>
              {espacesFines(v)}
            </span>
          ))}
        </p>
        {enigme.aChercher && (
          <p className="sx-a-chercher-dit">{autres.length === 1 ? 'Ton binôme l’a trouvée. À toi de la chercher.' : 'Un autre membre l’a trouvée. À toi de la chercher.'}</p>
        )}
        {enigme.solution && (
          <p className="sx-solution-manche">
            {espacesFines(`${enigme.aSonTour ? 'Trouvée, toi aussi : ' : 'C’était '}« ${enigme.solution} »${enigme.cle ? ` (${enigme.cle})` : ''}`)}
          </p>
        )}
        <p className="sx-source">
          <i>{source.titre}</i>
          {source.auteur && `, ${source.auteur}`}
          {source.annee && `, ${source.annee}`} · domaine public
          {enigme.source.facSimile && (
            <>
              , via{' '}
              <a href={enigme.source.facSimile} target="_blank" rel="noopener noreferrer">
                {leSite(enigme.source.facSimile)}
              </a>
            </>
          )}
        </p>
        {champ && enigme.sienne && aRepondre && (
          <>
            <form className={'sx-reponse' + (faux ? ' sx-faux' : '')} onSubmit={soumettre} autoComplete="off">
              <label className="sr-only" htmlFor="sx-reponse-manche">
                Ta réponse
              </label>
              <input
                id="sx-reponse-manche"
                ref={refChamp}
                value={valeur}
                onChange={e => onValeur?.(e.target.value)}
                placeholder="Ta réponse"
                autoCapitalize="off"
                autoCorrect="off"
                spellCheck={false}
                enterKeyHint="done"
                maxLength={80}
              />
              <button type="submit">Répondre</button>
            </form>
            <div className="sx-issues">
              <button type="button" className="sx-plus-tard" onClick={onPlusTard}>
                Plus tard
              </button>
              {enigme.aChercher && onVoir && (
                <button type="button" className="sx-voir" onClick={onVoir}>
                  Voir la réponse
                </button>
              )}
            </div>
          </>
        )}
        {ouverte && !enigme.sienne && <p className="sx-seuls">Seuls ses membres peuvent y répondre. Tu peux les aider.</p>}
        {onRetour && (
          <button type="button" className="sx-retour" onClick={onRetour}>
            ← Les trois énigmes
          </button>
        )}
      </section>
      <TentativesDeLaManche tentatives={enigme.tentatives} />
    </div>
  )
}

/**
 * Le titre d'un problème, dit comme le Sphinx le dit : « Le passeur » devient
 * « Le problème du passeur », « La balance », « Le problème de la balance » ;
 * un titre sans article, « Problème : … ».
 */
export function nomDuProbleme(titre: string): string {
  return /^(Le |La |Les |L[’'])/.test(titre) ? `Le problème ${deLui(titre).replace(/\*/g, '')}` : `Problème : ${titre}`
}

/**
 * Un problème, en haut : son titre, ses essais, sa figure, son récit qui paraît
 * paragraphe par paragraphe, sa question et ce qui la précise, puis la réponse
 * — un nombre au clavier des chiffres (`inputMode`), ou une proposition d'un
 * seul toucher —, sa source, « Plus tard » et la langue au chat. Plus long
 * qu'une énigme en vers : le haut défile, et la visite y descend jusqu'à la
 * question une fois le récit lu. Pas d'indice (le choix du propriétaire du
 * 25 novembre 2026).
 */
export function ParcheminDuProbleme({
  enigme,
  essaisRestants,
  paragraphesMontres,
  valeur,
  faux,
  montre = true,
  choisie = null,
  onValeur,
  onRepondre,
  onChoisir,
  onChat,
  onPlusTard,
  refChamp,
}: {
  enigme: EnigmeDuSphinx
  essaisRestants: number
  paragraphesMontres: number
  valeur: string
  faux: boolean
  montre?: boolean
  choisie?: number | null
  onValeur: (v: string) => void
  onRepondre: () => void
  onChoisir?: (place: number) => void
  onChat: () => void
  onPlusTard: () => void
  refChamp?: Ref<HTMLInputElement>
}) {
  const p = enigme.probleme!
  const soumettre = (e: FormEvent) => {
    e.preventDefault()
    onRepondre()
  }
  return (
    <section className={'sx-parchemin sx-probleme' + (montre ? ' sx-montre' : '')} aria-label="Le problème du Sphinx">
      <div className="sx-parchemin-tete">
        <p className="sx-sourcil">{nomDuProbleme(p.titre)}</p>
        <EssaisDuSphinx total={essaisDe(enigme)} restants={essaisRestants} />
      </div>
      {p.figure && (
        <p className="sx-figure" aria-hidden="true">
          {p.figure}
        </p>
      )}
      <div className="sx-recit">
        {p.recit.map((r, i) => (
          <p key={i} className={i < paragraphesMontres ? 'sx-la' : undefined}>
            {espacesFines(r)}
          </p>
        ))}
      </div>
      <p className="sx-question">
        {espacesFines(p.question)}
        {p.aide && <small>{espacesFines(p.aide)}</small>}
      </p>
      {p.reponse.sorte === 'nombre' ? (
        <form className={'sx-reponse' + (faux ? ' sx-faux' : '')} onSubmit={soumettre} autoComplete="off">
          <label className="sr-only" htmlFor="sx-reponse">
            Ta réponse : un nombre
          </label>
          <input
            id="sx-reponse"
            ref={refChamp}
            value={valeur}
            onChange={e => onValeur(e.target.value)}
            placeholder="Un nombre"
            inputMode="numeric"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="done"
            maxLength={20}
          />
          <button type="submit">Répondre</button>
        </form>
      ) : (
        <div className="sx-propositions" role="group" aria-label="Ta réponse : un seul toucher">
          {p.reponse.propositions.map((q, i) => (
            <button
              key={i}
              type="button"
              className={choisie === i ? (faux ? 'sx-faux' : 'sx-choisie') : enigme.bonne === i ? 'sx-bonne' : undefined}
              disabled={choisie !== null || enigme.bonne !== undefined}
              aria-pressed={choisie === i}
              onClick={() => onChoisir?.(i)}
            >
              {q.emoji && <span aria-hidden="true">{q.emoji}</span>}
              {espacesFines(q.texte)}
            </button>
          ))}
        </div>
      )}
      <p className="sx-source">
        {espacesFines(enigme.source.recueil)} · raconté par le Sphinx
        {enigme.source.facSimile && (
          <>
            {' · '}
            <a href={enigme.source.facSimile} target="_blank" rel="noopener noreferrer">
              le texte d’origine
            </a>
          </>
        )}
      </p>
      <div className="sx-issues">
        <button type="button" className="sx-plus-tard" onClick={onPlusTard}>
          Plus tard
        </button>
        <button type="button" className="sx-chat" onClick={onChat}>
          Je donne ma langue au chat
        </button>
      </div>
    </section>
  )
}

/**
 * La solution d'un problème, pas à pas — que le joueur l'ait trouvé ou non :
 * c'est le meilleur moment des vidéos qui l'ont inspiré. Le Sphinx dit chaque
 * étape dans sa boîte ; au-dessus, elles restent écrites l'une sous l'autre,
 * chacune ce qu'elle montre (`etat`), la dernière en or.
 */
export function SolutionDuProbleme({ enigme, etape, montre = true }: { enigme: EnigmeDuSphinx; etape: number; montre?: boolean }) {
  const etapes = enigme.explication ?? []
  const faites = Math.min(etape, etapes.length)
  return (
    <section className={'sx-parchemin sx-solution' + (montre ? ' sx-montre' : '')} aria-label="La solution du problème">
      <div className="sx-parchemin-tete">
        <p className="sx-sourcil">La solution</p>
        <p className="sx-solution-compte">{`${faites} sur ${etapes.length}`}</p>
      </div>
      {enigme.probleme?.figure && (
        <p className="sx-figure" aria-hidden="true">
          {enigme.probleme.figure}
        </p>
      )}
      <span className="sx-traits" aria-hidden="true">
        {etapes.map((_, i) => (
          <i key={i} className={i < faites ? 'sx-faite' : undefined} />
        ))}
      </span>
      <ol className="sx-etapes">
        {etapes.slice(0, faites).map((e, i) => (
          <li key={i} className={i === faites - 1 ? 'sx-courante' : undefined}>
            <span className="sx-etape-dit">{espacesFines(e.dit.replace(/\*/g, ''))}</span>
            {e.etat && (
              <span className="sx-etape-etat" aria-hidden="true">
                {e.etat}
              </span>
            )}
          </li>
        ))}
      </ol>
      {enigme.solution && faites === etapes.length && <p className="sx-solution-fin">{espacesFines(`Réponse : ${enigme.solution}`)}</p>}
    </section>
  )
}

// ── L'épingle ──────────────────────────────────────────────────────────────

/** Le médaillon du Sphinx, aux points d'interrogation : le grand, net sur un écran dense. */
const MEDAILLON = IMAGES['lg:sphinx']?.art[0]
/** Sa découpe, couchée sur la boîte : celle de l'album. */
const DECOUPE = IMAGES['lg:sphinx']?.perso

/**
 * Le Sphinx épinglé, remis à plus tard : son médaillon et un « ? », près
 * d'« Entre amis », tant que son énigme n'est pas finie. Le toucher rouvre la visite.
 */
export function EpingleDuSphinx({ onOuvrir }: { onOuvrir: () => void }) {
  return (
    <button type="button" className="sx-epingle" aria-label="Le Sphinx t’attend : écouter son énigme" onClick={onOuvrir}>
      {MEDAILLON && <img src={MEDAILLON} alt="" decoding="async" draggable={false} />}
      <b aria-hidden="true">?</b>
    </button>
  )
}

// ── La vitrine des Divins ──────────────────────────────────────────────────

/** Ceux que la vitrine montre autour du Divin du moment : des noms courts, qui tiennent sous leur voile. */
const DE_LA_VITRINE = ['dv:helios', 'dv:athena', 'dv:ariane', 'dv:thot', 'dv:hecate', 'dv:nike', 'dv:osiris', 'dv:chronos']
/** Combien de voiles dans la vitrine. */
const VOILES = 5

/** Les cinq voiles : quatre Divins et celui du moment, au milieu. */
function voilesDeLaVitrine(moment: string): string[] {
  const autres = DE_LA_VITRINE.filter(k => k !== moment && DIVINS.some(d => d.key === k)).slice(0, VOILES - 1)
  return [...autres.slice(0, 2), moment, ...autres.slice(2)]
}

const nomDe = (cle: string) => DIVINS.find(d => d.key === cle)?.nom ?? ''

// ── Le sable et la mosaïque ────────────────────────────────────────────────

interface Grain {
  x: number
  y: number
  vx: number
  vy: number
  r: number
  vie: number
  usure: number
}

/** Le sable qui se lève, sur une toile de toute la scène : il ne bouge que le temps de la visite. */
function leSable(toile: HTMLCanvasElement) {
  const grains: Grain[] = []
  let actif = false
  let enCours = false
  const dpr = () => Math.min(window.devicePixelRatio || 1, 2)
  const dimensionner = () => {
    const r = toile.getBoundingClientRect()
    toile.width = Math.round(r.width * dpr())
    toile.height = Math.round(r.height * dpr())
  }
  const vent = (n: number) => {
    for (let i = 0; i < n; i++) {
      grains.push({ x: Math.random() * toile.width, y: toile.height * (0.55 + Math.random() * 0.5), vx: 0.15 + Math.random() * 0.4, vy: -(0.2 + Math.random() * 0.6), r: 0.6 + Math.random() * 1.6, vie: 1, usure: 0.002 + Math.random() * 0.004 })
    }
  }
  const boucle = () => {
    const ctx = toile.getContext('2d')
    if (!ctx) return
    ctx.clearRect(0, 0, toile.width, toile.height)
    ctx.fillStyle = 'rgb(241, 206, 120)'
    for (let i = grains.length - 1; i >= 0; i--) {
      const g = grains[i]
      g.x += g.vx + Math.sin((g.y + g.x) * 0.01) * 0.25
      g.y += g.vy
      g.vy -= 0.004
      g.vie -= g.usure
      if (g.vie <= 0 || g.y < -10) {
        grains.splice(i, 1)
        continue
      }
      ctx.globalAlpha = Math.max(0, g.vie) * 0.85
      ctx.beginPath()
      ctx.arc(g.x, g.y, g.r, 0, Math.PI * 2)
      ctx.fill()
    }
    if (actif && grains.length < 60) vent(2)
    if (actif || grains.length) requestAnimationFrame(boucle)
    else enCours = false
  }
  const relancer = () => {
    if (enCours) return
    enCours = true
    requestAnimationFrame(boucle)
  }
  return {
    lever() {
      dimensionner()
      actif = true
      relancer()
    },
    poser() {
      actif = false
    },
    /** Une rafale de grains, d'un point de l'écran (en pixels de la page). */
    rafale(x: number, y: number, n: number) {
      if (!toile.width) dimensionner()
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2
        const v = 0.8 + Math.random() * 3.2
        grains.push({ x: x * dpr(), y: y * dpr(), vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.2, r: 0.7 + Math.random() * 2, vie: 1, usure: 0.008 + Math.random() * 0.012 })
      }
      relancer()
    },
    arreter() {
      actif = false
      grains.length = 0
    },
  }
}

/** La part de sa découpe que la boîte montre : la maquette la prenait telle, ses pattes posées sur le filet d'or. */
const SOURCE: [number, number, number, number] = [0, 0, 256, 172]

/** Le Sphinx, peint sur sa toile : `pas` de 0 à 1, une mosaïque de plus en plus fine ; 1, son dessin ; null, rien. */
function peindre(toile: HTMLCanvasElement, image: HTMLImageElement | null, pas: number | null) {
  const r = toile.getBoundingClientRect()
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  toile.width = Math.max(1, Math.round(r.width * dpr))
  toile.height = Math.max(1, Math.round(r.height * dpr))
  const ctx = toile.getContext('2d')
  if (!ctx) return
  ctx.clearRect(0, 0, toile.width, toile.height)
  if (pas === null || !image || !image.naturalWidth) return
  if (pas >= 1) {
    ctx.imageSmoothingEnabled = true
    ctx.drawImage(image, ...SOURCE, 0, 0, toile.width, toile.height)
    return
  }
  // Une mosaïque de plus en plus fine : le dessin réduit, puis agrandi sans lissage.
  const w = Math.max(3, Math.round(4 + pas * pas * 90))
  const h = Math.max(2, Math.round((w * SOURCE[3]) / SOURCE[2]))
  const petit = document.createElement('canvas')
  petit.width = w
  petit.height = h
  petit.getContext('2d')?.drawImage(image, ...SOURCE, 0, 0, w, h)
  ctx.imageSmoothingEnabled = false
  ctx.globalAlpha = Math.min(1, 0.35 + pas)
  ctx.drawImage(petit, 0, 0, w, h, 0, 0, toile.width, toile.height)
  ctx.globalAlpha = 1
}

/**
 * Le Sphinx couché sur sa boîte, déjà là : son puits (`views/PuitsApp.tsx`) le
 * montre sans sa naissance en mosaïque — on vient chez lui, il n'a pas à surgir.
 * La même toile et le même masque que la visite (`.sx-sphinx`).
 */
export function SphinxCouche() {
  const toile = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    if (!DECOUPE) return
    const image = new Image()
    const peindreIci = () => {
      if (toile.current) peindre(toile.current, image, 1)
    }
    image.onload = peindreIci
    image.src = DECOUPE
    // La toile se peint à sa taille d'écran : un téléphone qu'on tourne la repeint.
    window.addEventListener('resize', peindreIci)
    return () => {
      image.onload = null
      window.removeEventListener('resize', peindreIci)
    }
  }, [])
  return (
    <div className="sx-sphinx" aria-hidden="true">
      <canvas ref={toile} />
    </div>
  )
}

// ── La visite ──────────────────────────────────────────────────────────────

/** Une visite abandonnée en route — la page démontée, Échap : le scénario s'arrête là, sans rien dire. */
class Abandon extends Error {}

/** Ce que la visite rend à l'accueil en partant : épinglé jusqu'à la fin de son énigme, close pour aujourd'hui, ou rien à montrer. */
export type IssueDeLaVisite = 'epingle' | 'close' | 'rien'

type Vue = 'rien' | 'vitrine' | 'focus' | 'enigme' | 'solution' | 'manche' | 'enigme-manche'

/** Ce que la scène porte : assombrie, en énigme (le Sphinx rétréci), secouée, glorieuse — et en colère, la première fois des trois énigmes. */
interface EtatDeLaScene {
  visite: boolean
  enigme: boolean
  non: boolean
  frisson: boolean
  glorieux: boolean
  colere: boolean
}

/** L'issue d'une énigme, attendue par le scénario : juste, perdue, la langue au chat, ou remise à plus tard. */
type Issue = { quoi: 'juste' | 'perdu' | 'abandon' | 'plus-tard'; verdict: VerdictDuSphinx }

/**
 * L'issue de son énigme de la manche : juste ; ses essais donnés, les autres en ont encore ; changée — tous à court
 * d'essais, le Sphinx en pose une autre ; ou remise à plus tard.
 */
type IssueDeLaManche = { quoi: 'juste' | 'epuise' | 'changee' | 'plus-tard' | 'vue'; verdict: VerdictDeLaManche }

/** Une énigme changée, telle que le Sphinx la montre en disant sa réponse : ses vers, sa solution, aux membres de la nouvelle. */
const enigmeDeLaPiece = (p: PieceDevoilee, membres: readonly HabitueDuSphinx[]): EnigmeDeLaManche => ({
  id: -1,
  place: 0,
  etat: 'changee',
  sorte: p.sorte,
  vers: p.vers,
  membres: [...membres],
  places: 0,
  sienne: true,
  tentatives: [],
  source: p.source,
  numero: p.numero,
  solution: p.solution,
  ...(p.cle && { cle: p.cle }),
})

/** La phrase d'avant le mot gagné : sa place encore cachée, ses comptes d'avant. */
function avantLeMot(apres: PhraseDuSphinx, index: number, neuf: boolean): PhraseDuSphinx {
  return {
    ...apres,
    mots: apres.mots.map((m, i) => (i === index ? { forme: m.forme } : m)),
    siens: Math.max(0, apres.siens - 1),
    parTous: Math.max(0, apres.parTous - (neuf ? 1 : 0)),
    reconstituee: false,
  }
}

/**
 * La scène de la visite, données en main : le scénario de la maquette, joué
 * d'une traite — chaque réplique attend son toucher, le menu son choix,
 * l'énigme son issue. Chaque geste part au serveur, son verdict revient ; une
 * erreur se dit dans la boîte. Échap le remet à plus tard.
 */
function SceneDuSphinx({
  prenom,
  donnees,
  erreur,
  onReessayer,
  onPartir,
}: {
  prenom: string
  donnees: SphinxOuvert | null
  erreur: string | null
  onReessayer: () => void
  onPartir: (issue: IssueDeLaVisite) => void
}) {
  const calme = useMemo(moinsDeMouvement, [])
  const [son, setSon] = useState(() => sonVoulu())
  const sonAllume = useRef(son)
  sonAllume.current = son
  const sons = useMemo(() => fabriquerLesSons(() => sonAllume.current), [])
  const [scene, setScene] = useState<EtatDeLaScene>({ visite: false, enigme: false, non: false, frisson: false, glorieux: false, colere: false })
  /**
   * Les trois énigmes : la manche telle que le serveur la dit, tenue à chaque verdict ; l'énigme que le scénario montre
   * (`-1`, l'ancienne d'une énigme changée), celle qu'il a ouverte d'un toucher sur le tableau, et le champ de la sienne.
   */
  const [manche, setManche] = useState<MancheDuSphinx | null>(donnees?.manche ?? null)
  const [enigmeVue, setEnigmeVue] = useState<number | null>(null)
  const [ancienne, setAncienne] = useState<EnigmeDeLaManche | null>(null)
  const [lue, setLue] = useState<number | null>(null)
  const [champManche, setChampManche] = useState(false)
  const issueManche = useRef<((i: IssueDeLaManche) => void) | null>(null)
  const mancheVue = useRef(manche)
  mancheVue.current = manche
  const [boite, setBoite] = useState<'cachee' | 'la' | 'part'>('cachee')
  const [vue, setVue] = useState<Vue>('rien')
  const [replique, setReplique] = useState<Replique | null>(null)
  const [attend, setAttend] = useState(false)
  const [menu, setMenu] = useState<[string, string][] | null>(null)
  const [vise, setVise] = useState(0)
  const [visite, setVisite] = useState<LaVisite | null>(donnees?.visite ?? null)
  // La phrase de sa visite ; sans visite — la manche —, celle du Divin du moment.
  const [phrase, setPhrase] = useState<PhraseDuSphinx | null>(donnees?.visite?.phrase ?? donnees?.phrase ?? null)
  const [retourne, setRetourne] = useState<number | readonly number[] | undefined>(undefined)
  const [vitrineLa, setVitrineLa] = useState(0)
  const [versMontres, setVersMontres] = useState(0)
  const [valeur, setValeur] = useState('')
  const [faux, setFaux] = useState(false)
  const [motVole, setMotVole] = useState<string | null>(null)
  /** Un problème à choisir : la proposition touchée. Sa solution : les étapes déjà dites. */
  const [choisie, setChoisie] = useState<number | null>(null)
  const [etape, setEtape] = useState(0)
  /**
   * « Passer la présentation » : à l'écran le temps qu'elle se dit, à qui l'a déjà entendue (`dejaApparu`). Le geste
   * vit dans une référence, rendue à null au premier toucher : deux touchers dans la même image ne lancent pas deux menus.
   */
  const [passable, setPassable] = useState(false)
  const passer = useRef<(() => void) | null>(null)

  const racine = useRef<HTMLDivElement>(null)
  const refBoite = useRef<HTMLDivElement>(null)
  const toileDuSable = useRef<HTMLCanvasElement>(null)
  const toileDuSphinx = useRef<HTMLCanvasElement>(null)
  const leSphinx = useRef<HTMLDivElement>(null)
  const eclair = useRef<HTMLDivElement>(null)
  const vole = useRef<HTMLDivElement>(null)
  const haut = useRef<HTMLDivElement>(null)
  const champ = useRef<HTMLInputElement>(null)
  const premierChoix = useRef<HTMLButtonElement>(null)

  // Les attentes du scénario : la frappe d'une réplique, un toucher, un choix, l'issue de l'énigme.
  const fin = useRef<FinDeLaFrappe | null>(null)
  const finDeFrappe = useRef<(() => void) | null>(null)
  const toucher = useRef<(() => void) | null>(null)
  const choix = useRef<((v: string) => void) | null>(null)
  const issue = useRef<((i: Issue) => void) | null>(null)
  const repondu = useRef(false)
  const occupe = useRef(false)
  // L'énigme de la manche qu'il joue, et celle qu'il a choisi de chercher en écoutant les nouvelles.
  const enJeu = useRef<number | null>(null)
  const aChercherEnsuite = useRef<number | null>(null)
  /** Le tour du scénario : démontée ou fuie, la visite en change, et l'ancien s'arrête à sa prochaine attente. */
  const tour = useRef(0)
  const compteur = useRef(0)
  const visiteVue = useRef(visite)
  visiteVue.current = visite
  const sable = useRef<ReturnType<typeof leSable> | null>(null)
  const image = useRef<HTMLImageElement | null>(null)
  const vueCourante = useRef(vue)
  vueCourante.current = vue

  /**
   * La solution d'un problème : l'étape que le Sphinx dit reste sous les yeux,
   * les précédentes au-dessus — et à la dernière, la réponse avec elle. Redit
   * quand la boîte grandit : sa réplique la plus longue, la dernière étape,
   * relevait le bas du cadre après coup, et la réponse finissait sous son bord
   * (le rendu des vrais problèmes du 26 novembre 2026, en 360 × 640).
   */
  const montrerLEtape = () => {
    if (vueCourante.current !== 'solution') return
    const r = racine.current
    ;(r?.querySelector('.sx-solution-fin') ?? r?.querySelector('.sx-courante'))?.scrollIntoView?.({ block: 'nearest' })
  }

  /**
   * Amène dans le cadre du haut ce qui en dépasse, du moins qu'il faut : le vers qui paraît, le champ quand le Sphinx
   * le demande. Une énigme plus longue que son cadre — treize vers sur un téléphone — se lisait jusqu'à son bord, et
   * le Sphinx disait « Écris ta réponse en haut » d'un champ resté dessous (le retour du 13 décembre 2026 : sur un
   * iPhone, où le cadre ne défilait pas au doigt, ni champ ni « Plus tard »). Par le cadre lui-même, jamais
   * `scrollIntoView`, qui ferait aussi défiler ce qui le porte ; plus haut que le cadre, son début d'abord.
   */
  const amener = (selecteur: string) => {
    const cadre = haut.current
    const el = cadre?.querySelector(selecteur)
    if (!cadre || !el) return
    const c = cadre.getBoundingClientRect()
    const r = el.getBoundingClientRect()
    // Pas à l'écran (son parchemin caché) : rien à amener.
    if (r.width === 0 && r.height === 0) return
    const MARGE = 10
    const sous = r.bottom + MARGE - c.bottom
    const dessus = c.top + MARGE - r.top
    const de = sous > 0 ? Math.min(sous, Math.max(0, -dessus)) : dessus > 0 ? -dessus : 0
    if (Math.abs(de) < 1) return
    try {
      cadre.scrollTo({ top: cadre.scrollTop + de, behavior: calme ? 'auto' : 'smooth' })
    } catch {
      // Un navigateur d'avant ces options : d'un coup.
      cadre.scrollTop += de
    }
  }

  /**
   * Le Divin du moment tient au-dessus du Sphinx : quand sa phrase est longue
   * — vingt mots, le texte agrandi — ou la boîte haute, son voile rétrécit
   * (`--sx-divin`) plutôt que la phrase ne parte sous la boîte. Au-delà de son
   * plus petit, le cadre défile.
   */
  const ajusterLeVoile = () => {
    const r = racine.current
    const h = haut.current
    const f = r?.querySelector<HTMLElement>('.sx-focus')
    if (!r || !h || !f) return
    r.style.removeProperty('--sx-divin')
    // Sa hauteur de mise en page, pas sa boîte à l'écran : il paraît en fondu depuis 96 %, et mesuré pendant, le voile
    // ne rétrécissait pas assez. Mesures entières, tailles qui ne le sont pas : quatre pixels de marge.
    const trop = f.offsetHeight + 1 + 4 - h.clientHeight
    if (trop <= 0) return
    const g = f.querySelector<HTMLElement>('.sx-grand')
    const taille = g ? parseFloat(getComputedStyle(g).fontSize) : 128
    r.style.setProperty('--sx-divin', `${Math.max(40, Math.floor(taille - trop))}px`)
  }

  // La boîte mesurée : ce qui se pose au-dessus d'elle — le Sphinx, le menu, ce qu'il montre — suit sa hauteur.
  useLayoutEffect(() => {
    const b = refBoite.current
    const r = racine.current
    if (!b || !r || typeof ResizeObserver !== 'function') return
    const o = new ResizeObserver(() => {
      r.style.setProperty('--sx-boite-h', `${b.offsetHeight}px`)
      ajusterLeVoile()
      montrerLEtape()
    })
    o.observe(b)
    // Et ce qu'il montre : une police arrivée après coup — sous moins de mouvement, rien ne l'attend — change sa hauteur.
    const f = r.querySelector('.sx-focus')
    if (f) o.observe(f)
    return () => o.disconnect()
  }, [])
  // Le menu ouvert laisse un peu plus d'air au-dessus de lui (sa feuille) : le voile se remesure aussi.
  // Le menu se mesure d'abord : plus haut que le Sphinx (trois choix), il relève le bas du cadre (`--sx-menu-h`).
  useLayoutEffect(() => {
    const choix = racine.current?.querySelector<HTMLElement>('.sx-choix')
    racine.current?.style.setProperty('--sx-menu-h', `${choix?.offsetHeight ?? 0}px`)
    ajusterLeVoile()
  }, [phrase, vue, menu])
  // Ce que le haut montre de neuf se lit depuis son début : l'énigme défilée laissait le Divin du moment défilé d'autant.
  useLayoutEffect(() => {
    if (haut.current) haut.current.scrollTop = 0
  }, [vue, lue, enigmeVue])
  useLayoutEffect(montrerLEtape, [vue, etape])
  // Le champ de son énigme de la manche arrive sous ses vers : il vient dans le cadre avec « Plus tard », le Sphinx dit
  // « Écris ta réponse en haut ».
  useLayoutEffect(() => {
    if (champManche && lue === null) amener('.sx-de-la-manche.sx-montre .sx-issues')
  }, [champManche, lue]) // eslint-disable-line react-hooks/exhaustive-deps

  // Modale : le reste de la page inerte, le focus dans la scène, Échap la remet à plus tard.
  const fuir = () => {
    tour.current++
    // La manche : rien à écrire — ce qu'il n'a pas entendu jusqu'au bout, la règle comprise, reviendra.
    const m = mancheVue.current
    if (!visiteVue.current && m) return onPartir(m.etat === 'ouverte' ? 'epingle' : 'close')
    const v = visiteVue.current
    if (v && (v.etat === 'proposee' || v.etat === 'plus-tard')) {
      // Écrit en chemin : un échec le laisse proposé, et l'épingle le rouvre de même.
      if (v.etat === 'proposee') void api.joueur.gesteDuSphinx('plus-tard').catch(() => {})
      onPartir('epingle')
    } else onPartir(v ? 'close' : erreur ? 'epingle' : 'rien')
  }
  useModale(racine, fuir)

  const verifier = (moi: number) => {
    if (moi !== tour.current) throw new Abandon()
  }
  const attendre = (moi: number, ms: number) =>
    new Promise<void>(r => window.setTimeout(r, ms)).then(() => {
      verifier(moi)
    })

  /** Une réplique qui s'écrit ; la promesse tient jusqu'à sa dernière lettre. Une nouvelle coupe celle qui s'écrivait. */
  const ecrire = (moi: number, texte: string, erreurDite = false) => {
    verifier(moi)
    finDeFrappe.current?.()
    return new Promise<void>(r => {
      finDeFrappe.current = () => {
        finDeFrappe.current = null
        r()
      }
      setAttend(false)
      setReplique({ n: ++compteur.current, texte, ...(erreurDite && { erreur: true }) })
    }).then(() => verifier(moi))
  }
  /** Une réplique, puis le ▼ : elle attend un toucher. */
  const dire = async (moi: number, texte: string) => {
    await ecrire(moi, texte)
    setAttend(true)
    await new Promise<void>(r => {
      toucher.current = () => {
        toucher.current = null
        r()
      }
    })
    setAttend(false)
    sons.menu()
    verifier(moi)
  }
  /** Une réplique, puis le petit menu au curseur ▶ : la promesse rend le choix. */
  const demander = async (moi: number, texte: string, options: [string, string][]) => {
    await ecrire(moi, texte)
    setVise(0)
    setMenu(options)
    const valeur = await new Promise<string>(r => {
      choix.current = v => {
        choix.current = null
        r(v)
      }
    })
    setMenu(null)
    verifier(moi)
    return valeur
  }

  // Le premier choix du menu prend le focus : au clavier, Entrée répond ; au doigt, rien ne bouge.
  useEffect(() => {
    if (menu) premierChoix.current?.focus({ preventScroll: true })
  }, [menu])

  const position = (): [number, number] => {
    const s = leSphinx.current?.getBoundingClientRect()
    return s ? [s.left + s.width * 0.45, s.top + s.height * 0.45] : [80, window.innerHeight - 220]
  }

  /** Le Sphinx naît du sable en mosaïque, ou y retourne : d'un coup sous moins de mouvement. */
  const materialiser = async (moi: number, inverse = false) => {
    const toile = toileDuSphinx.current
    if (!toile) return
    if (calme) {
      peindre(toile, image.current, inverse ? null : 1)
      return
    }
    const etapes = [0.05, 0.12, 0.2, 0.3, 0.42, 0.56, 0.72, 0.88, 1]
    for (const p of inverse ? [...etapes].reverse() : etapes) {
      peindre(toile, image.current, p)
      await attendre(moi, 85)
    }
    peindre(toile, image.current, inverse ? null : 1)
  }

  /**
   * L'arrivée : l'accueil s'assombrit, l'écran frissonne, le sable se lève, la boîte monte, le Sphinx paraît dans un
   * éclair. En colère (`colere`, la première fois des trois énigmes, à qui le connaît déjà) : l'écran tremble deux fois,
   * le grondement redouble — le rouge, c'est la feuille (`.sx-colere`).
   */
  const arriver = async (moi: number, colere = false) => {
    setScene(s => ({ ...s, visite: true, frisson: !calme }))
    if (!calme) window.setTimeout(() => setScene(s => ({ ...s, frisson: false })), 450)
    sons.grondement()
    if (colere && !calme) {
      window.setTimeout(() => {
        setScene(s => ({ ...s, frisson: true }))
        sons.grondement()
        vibrer([60, 40, 60])
      }, 620)
      window.setTimeout(() => setScene(s => ({ ...s, frisson: false })), 1070)
    }
    if (!calme) sable.current?.lever()
    await attendre(moi, calme ? 0 : 500)
    setBoite('la')
    await attendre(moi, calme ? 0 : 380)
    sons.apparition()
    await materialiser(moi)
    if (!calme && eclair.current) {
      eclair.current.classList.remove('sx-part')
      void eclair.current.offsetWidth
      eclair.current.classList.add('sx-part')
    }
    setScene(s => ({ ...s, glorieux: true }))
    vibrer([18, 50, 40])
    if (!calme) sable.current?.rafale(...position(), 90)
    await attendre(moi, calme ? 0 : 450)
  }

  /** Il s'en va : il retourne au sable, la boîte redescend, l'accueil se rallume. */
  const partir = async (moi: number) => {
    setVue('rien')
    if (!calme) sable.current?.rafale(...position(), 60)
    setScene(s => ({ ...s, glorieux: false }))
    await materialiser(moi, true)
    setBoite('part')
    setScene(s => ({ ...s, visite: false, enigme: false }))
    sable.current?.poser()
    await attendre(moi, calme ? 50 : 500)
  }

  /** Un geste au serveur ; un refus ou un réseau perdu se dit dans la boîte, et la promesse rend null. */
  const envoyer = async (moi: number, geste: GesteDuSphinx, reponse?: string): Promise<VerdictDuSphinx | null> => {
    try {
      const v = await api.joueur.gesteDuSphinx(geste, reponse)
      verifier(moi)
      setVisite(v.visite)
      return v
    } catch (e) {
      if (e instanceof Abandon) throw e
      await ecrire(moi, DIT.sansReseau((e as Error).message.replace(/[.\s]+$/, '')), true).catch(() => {})
      return null
    }
  }

  /**
   * Le menu du Sphinx : écouter son énigme, ou la remettre à plus tard. Un geste qui n'aboutit pas redemande.
   * « Plus tard », et plus « Pas aujourd'hui » (la maquette) : il ne part pas, il reste épinglé jusqu'à la fin de son énigme.
   */
  const proposer = async (moi: number, texte: string): Promise<void> => {
    const r = await demander(moi, texte, [
      ['oui', 'J’écoute !'],
      ['non', 'Plus tard'],
    ])
    if (r === 'non') {
      // Remise à plus tard : écrit pendant qu'il le dit ; déjà épinglée, rien à écrire.
      const deja = visiteVue.current?.etat === 'plus-tard'
      const [ecrit] = await Promise.all([deja ? Promise.resolve(true) : envoyer(moi, 'plus-tard').then(v => !!v), dire(moi, DIT.plusTard)])
      if (!ecrit) return proposer(moi, DIT.proposer(visiteVue.current?.enigme.sorte ?? 'enigme'))
      await partir(moi)
      onPartir('epingle')
      return
    }
    const v = await envoyer(moi, 'ecouter')
    if (!v) return proposer(moi, DIT.proposer(visiteVue.current?.enigme.sorte ?? 'enigme'))
    return enigme(moi, v.visite)
  }

  /**
   * L'énigme : en haut de l'écran, ses vers un à un — d'un problème, son récit paragraphe par paragraphe, puis la page
   * descend jusqu'à sa question —, puis l'issue : juste, perdue, la langue au chat, ou plus tard.
   */
  const enigme = async (moi: number, v: LaVisite) => {
    const probleme = v.enigme.probleme
    repondu.current = false
    setFaux(false)
    setValeur('')
    setChoisie(null)
    setVersMontres(0)
    setScene(s => ({ ...s, enigme: true }))
    setVue('enigme')
    const attendue = new Promise<Issue>(r => {
      issue.current = i => {
        issue.current = null
        r(i)
      }
    })
    const livre = !probleme ? laSource(v.enigme.source.recueil) : null
    const ecrite = ecrire(
      moi,
      livre ? DIT.ecoute(livre.annee, /recueillies par/.test(v.enigme.source.recueil)) : v.enigme.redoutable ? DIT.ecouteRedoutable : DIT.ecouteProbleme,
    ).catch(() => {})
    const morceaux = probleme ? probleme.recit.length : v.enigme.vers.length
    for (let i = 1; i <= morceaux; i++) {
      await attendre(moi, calme ? 0 : probleme ? 1100 : 650)
      // L'énigme a déjà son issue (`issue.current` rendu à null) : plus tard ou la langue au chat touchés pendant les
      // vers ne laissent pas les suivants paraître, puis la réplique s'écrire, avant que le Sphinx réponde.
      if (!issue.current) break
      setVersMontres(i)
      // Le vers qui paraît reste sous les yeux : une énigme plus longue que son cadre le suit.
      if (!probleme) amener(`:scope > .sx-parchemin.sx-montre .sx-vers span:nth-child(${i})`)
    }
    if (issue.current) {
      await ecrite
      // Le récit lu, la page descend jusqu'à la réponse : sur un petit téléphone, le Sphinx disait « en haut » d'un champ
      // encore caché sous l'histoire (la maquette du 25 novembre 2026). Une énigme en vers de même, jusqu'à son champ et
      // ses deux sorties.
      if (probleme) racine.current?.querySelector('.sx-probleme .sx-question')?.scrollIntoView?.({ block: 'start', behavior: calme ? 'auto' : 'smooth' })
      else amener(':scope > .sx-parchemin.sx-montre .sx-issues')
      const consigne = !probleme ? DIT.quiSuisJe(v.enigme.sorte, v.essaisRestants) : probleme.reponse.sorte === 'choix' ? DIT.aChoisir : DIT.unNombre(v.essaisRestants)
      if (!repondu.current) await ecrire(moi, consigne).catch(() => {})
    }
    const fin = await attendue
    verifier(moi)
    if (fin.quoi === 'juste') return victoire(moi, fin.verdict)
    if (fin.quoi === 'plus-tard') return remettre(moi)
    return defaite(moi, fin)
  }

  /** Remise à plus tard depuis l'énigme : elle garde ses essais et ses réponses, et le Sphinx s'épingle jusqu'à sa fin. */
  const remettre = async (moi: number) => {
    setScene(s => ({ ...s, enigme: false }))
    setVue('focus')
    await dire(moi, DIT.plusTardEnigme(visiteVue.current?.enigme.sorte ?? 'enigme'))
    await partir(moi)
    onPartir('epingle')
  }

  /**
   * Le mot gagné vole : il naît là où était l'énigme, puis part se ranger dans la phrase de son Divin, et s'y retourne
   * lettre à lettre. Celui d'une visite comme celui d'une manche, le même vol.
   */
  const voler = async (moi: number, mot: { index: number; texte: string }, apres: PhraseDuSphinx, nom: string, neuf: boolean) => {
    setMotVole(mot.texte)
    setVue('rien')
    const h = haut.current?.getBoundingClientRect()
    if (!calme && h) sable.current?.rafale(h.left + h.width / 2, h.top + h.height / 2, 60)
    vibrer([30, 40, 30])
    setScene(s => ({ ...s, enigme: false }))
    await ecrire(moi, DIT.voici(nom))
    await attendre(moi, calme ? 200 : 700)
    setPhrase(avantLeMot(apres, mot.index, neuf))
    setVue('focus')
    await attendre(moi, calme ? 50 : 500)
    const cible = racine.current?.querySelector(`.sx-focus .phrase-mot[data-i="${mot.index}"]`)?.getBoundingClientRect()
    const el = vole.current
    const depart = el?.getBoundingClientRect()
    if (!calme && el && cible && depart && typeof el.animate === 'function') {
      const vol = el.animate(
        [
          { translate: '0 0', scale: '1', opacity: 1 },
          {
            translate: `${cible.left + cible.width / 2 - (depart.left + depart.width / 2)}px ${cible.top + cible.height / 2 - (depart.top + depart.height / 2)}px`,
            scale: '0.5',
            opacity: 0.3,
          },
        ],
        { duration: 700, easing: 'cubic-bezier(.55,0,.25,1)', fill: 'forwards' },
      )
      await vol.finished.catch(() => {})
      verifier(moi)
      setMotVole(null)
      vol.cancel()
    } else setMotVole(null)
    setPhrase(apres)
    setRetourne(mot.index)
    for (let i = 0; i < [...mot.texte].length; i++) {
      sons.lettre()
      await attendre(moi, calme ? 0 : 120)
    }
    await attendre(moi, calme ? 0 : 250)
  }

  const victoire = async (moi: number, v: VerdictDuSphinx) => {
    const lui = v.visite
    await ecrire(moi, DIT.exact(laSolution(lui.enigme)))
    await attendre(moi, calme ? 300 : 700)
    const mot = lui.mot
    const apres = lui.phrase
    const nom = lui.divin.nom
    const neuf = v.motNeuf === true
    if (mot) {
      await voler(moi, mot, apres, nom, neuf)
    } else {
      setScene(s => ({ ...s, enigme: false }))
      setPhrase(apres)
      setVue('focus')
    }
    // Un problème : sa solution pas à pas, s'il veut la voir — il l'a trouvé, peut-être autrement. Après son mot et ce
    // que le Sphinx en dit, comme dans la maquette : la récompense d'abord.
    const laSolutionSIlVeut = async () => {
      if (!lui.enigme.explication?.length) return
      const voir = await demander(moi, DIT.voirLaSolution, [
        ['oui', 'Montre-moi'],
        ['non', 'Pas besoin'],
      ])
      if (voir === 'oui') await expliquer(moi, lui.enigme)
    }
    // Son mot était le dernier qui manquait à tous (le serveur le dit : `retrouvee`) ; sinon, une phrase déjà retrouvée,
    // c'est qu'il la finit avec le Sphinx (le choix du propriétaire du 26 novembre 2026).
    const entiere = v.retrouvee === true
    const surLaSuite = !entiere && apres.reconstituee
    if (entiere) await laSolutionSIlVeut()
    if (entiere && apres.aDevoiler) {
      // La phrase ne s'impose pas (la décision du 24 novembre 2026). Le Sphinx le dit, et lui laisse le choix : la lire
      // maintenant, la finir avec lui mot à mot, ou plus tard dans l'album.
      await dire(moi, DIT.entiere(nom))
      const choix = await demander(moi, DIT.laLire, [
        ['lire', 'La lire'],
        ['finir', 'La finir avec toi'],
        ['plus-tard', 'Pas maintenant'],
      ])
      if (choix === 'finir') {
        try {
          await api.joueur.finirLaPhraseDuSphinx(lui.divin.key)
          verifier(moi)
          await dire(moi, DIT.laFinir)
        } catch (e) {
          if (e instanceof Abandon) throw e
          await dire(moi, DIT.sansReseau((e as Error).message.replace(/[.\s]+$/, '')))
          await dire(moi, DIT.plusTardDansLAlbum)
        }
      } else if (choix === 'lire') {
        try {
          const { phrase: toute } = await api.joueur.lirePhraseDuSphinx(lui.divin.key)
          verifier(moi)
          setPhrase(toute)
          // Ce qu'il ne savait pas se retourne, lettre à lettre, comme un mot gagné.
          setRetourne(placesDevoilees(apres, toute))
          await attendre(moi, calme ? 300 : 1600)
          await dire(moi, DIT.laVoici)
        } catch (e) {
          if (e instanceof Abandon) throw e
          await dire(moi, DIT.sansReseau((e as Error).message.replace(/[.\s]+$/, '')))
          await dire(moi, DIT.plusTardDansLAlbum)
        }
      } else await dire(moi, DIT.plusTardDansLAlbum)
    } else if (entiere) {
      await dire(moi, DIT.entiere(nom))
      await dire(moi, DIT.entiereAlbum)
    } else if (surLaSuite) {
      // Ce qui lui manque encore, trouvé ou appris : rien, il l'a finie lui-même — elle est entière sous ses yeux.
      const reste = Math.max(0, apres.aTrouver - apres.siens - (apres.appris ?? 0))
      if (mot) await dire(moi, reste === 0 ? DIT.finie(nom) : DIT.resteAFinir(reste))
      await laSolutionSIlVeut()
      if (reste === 0) await dire(moi, DIT.finieAlbum)
    } else {
      if (mot) await dire(moi, neuf ? DIT.neuf : v.pasLeMotNeuf ? DIT.pasLeNeuf : DIT.dejaTrouve)
      await laSolutionSIlVeut()
      await dire(moi, DIT.autres(Math.max(0, apres.parTous - apres.siens)))
      await dire(moi, DIT.album)
    }
    await partir(moi)
    // Puis l'album, où sa phrase l'attend : la fiche du Divin s'y ouvre, son mot s'y retourne.
    retenirPourLAlbum({ divin: lui.divin.key, ...(mot && { mot: mot.index }) })
    onPartir('close')
    window.location.assign('/profil#collection-avatars-divin')
  }

  /**
   * La solution d'un problème, pas à pas : le Sphinx dit chaque étape dans sa boîte, et elles s'écrivent au-dessus de
   * lui l'une sous l'autre. Le haut s'agrandit comme pour l'énigme ; au bout, le Divin du moment revient.
   */
  const expliquer = async (moi: number, e: EnigmeDuSphinx, intro?: string) => {
    const etapes = e.explication ?? []
    setEtape(0)
    setScene(s => ({ ...s, enigme: true }))
    setVue('solution')
    if (intro) await dire(moi, intro)
    for (let i = 0; i < etapes.length; i++) {
      setEtape(i + 1)
      await dire(moi, etapes[i].dit)
    }
    setScene(s => ({ ...s, enigme: false }))
    setVue('focus')
  }

  const defaite = async (moi: number, fin: Issue) => {
    setScene(s => ({ ...s, enigme: false }))
    setPhrase(fin.verdict.visite.phrase)
    setVue('focus')
    const solution = laSolution(fin.verdict.visite.enigme)
    await dire(moi, fin.quoi === 'abandon' ? DIT.chat(solution) : DIT.perdu(solution))
    // Un problème : sa solution pas à pas, toujours — perdu ou abandonné, on veut savoir comment.
    if (fin.verdict.visite.enigme.explication?.length) await expliquer(moi, fin.verdict.visite.enigme, DIT.regarde)
    await dire(moi, DIT.autreJour)
    await partir(moi)
    onPartir('close')
  }

  /** Une réponse envoyée : son verdict se dit tout de suite, même si le Sphinx parlait encore. */
  const repondre = async () => {
    const moi = tour.current
    const texte = valeur.trim()
    if (!texte || occupe.current || !issue.current) return
    occupe.current = true
    repondu.current = true
    // Le clavier se replie : la réaction du Sphinx, dans la boîte du bas, se lit.
    champ.current?.blur()
    try {
      const v = await envoyer(moi, 'repondre', texte)
      if (!v) return
      setFaux(false)
      if (v.verdict === 'juste') {
        sons.juste()
        issue.current?.({ quoi: 'juste', verdict: v })
      } else if (v.verdict === 'perdu') {
        sons.faux()
        vibrer(80)
        issue.current?.({ quoi: 'perdu', verdict: v })
      } else if (v.verdict === 'brulant') {
        sons.presque()
        await ecrire(moi, DIT.brule)
      } else if (v.dejaDite) {
        await ecrire(moi, DIT.dejaDite)
      } else {
        sons.faux()
        vibrer(80)
        requestAnimationFrame(() => setFaux(true))
        if (!calme) {
          setScene(s => ({ ...s, non: true }))
          window.setTimeout(() => setScene(s => ({ ...s, non: false })), 520)
        }
        setValeur('')
        await ecrire(moi, DIT.faux(v.visite.essaisRestants))
      }
    } catch (e) {
      if (!(e instanceof Abandon)) throw e
    } finally {
      occupe.current = false
    }
  }

  const langueAuChat = async () => {
    const moi = tour.current
    if (occupe.current || !issue.current) return
    occupe.current = true
    repondu.current = true
    sons.menu()
    try {
      const v = await envoyer(moi, 'chat')
      if (v) issue.current?.({ quoi: 'abandon', verdict: v })
    } catch (e) {
      if (!(e instanceof Abandon)) throw e
    } finally {
      occupe.current = false
    }
  }

  /** Un problème à choisir : la proposition touchée part au serveur, et un seul toucher suffit — juste ou perdu. */
  const choisir = async (place: number) => {
    const moi = tour.current
    if (occupe.current || !issue.current || choisie !== null) return
    occupe.current = true
    repondu.current = true
    setChoisie(place)
    try {
      const v = await envoyer(moi, 'repondre', String(place))
      if (!v) {
        // Le réseau ou un refus, dits dans la boîte : la proposition se rend, rien n'est joué.
        setChoisie(null)
        return
      }
      if (v.verdict === 'juste') {
        sons.juste()
        issue.current?.({ quoi: 'juste', verdict: v })
      } else {
        sons.faux()
        vibrer(80)
        setFaux(true)
        if (!calme) {
          setScene(s => ({ ...s, non: true }))
          window.setTimeout(() => setScene(s => ({ ...s, non: false })), 520)
        }
        issue.current?.({ quoi: 'perdu', verdict: v })
      }
    } catch (e) {
      if (!(e instanceof Abandon)) throw e
    } finally {
      occupe.current = false
    }
  }

  /** « Plus tard », l'énigme ouverte : écrit au serveur d'abord — un refus ou le réseau perdu se disent, et l'énigme reste. */
  const plusTard = async () => {
    const moi = tour.current
    if (occupe.current || !issue.current) return
    occupe.current = true
    repondu.current = true
    sons.menu()
    try {
      const v = await envoyer(moi, 'plus-tard')
      if (v) issue.current?.({ quoi: 'plus-tard', verdict: v })
    } catch (e) {
      if (!(e instanceof Abandon)) throw e
    } finally {
      occupe.current = false
    }
  }

  /** La présentation des Divins, à qui ne l'a jamais entendue : qui il est, la vitrine, ce qu'est un Divin. */
  const presenterLesDivins = async (moi: number) => {
    await dire(moi, DIT.psst(prenom))
    await dire(moi, DIT.jeSuis)
    setVue('vitrine')
    for (let i = 1; i <= VOILES; i++) {
      await attendre(moi, calme ? 0 : 140)
      setVitrineLa(i)
      sons.lettre()
    }
    await dire(moi, DIT.divins)
    await dire(moi, DIT.rares)
    await dire(moi, DIT.exploit)
  }

  // ── Les trois énigmes ──────────────────────────────────────────────────────
  //
  // Le plan du 13 décembre 2026 (`retours/2026-12-13/les-trois-enigmes/`) : la règle la première fois — en colère à qui
  // le connaît déjà, et sans qu'on puisse passer —, ensuite une réplique courte ; les nouvelles de ses manches, une fois
  // chacune ; puis sa propre énigme, jusqu'à son issue. Dite jusqu'au bout, la visite le dit au serveur (`ecouter`) :
  // fermée avant, tout revient.

  /** Un geste sur la manche ; un refus ou un réseau perdu se dit dans la boîte, et la promesse rend null. */
  const envoyerManche = async (moi: number, geste: GesteDuSphinx, enigme: number, reponse?: string): Promise<VerdictDeLaManche | null> => {
    try {
      const v = await api.joueur.gesteDeLaManche(geste, enigme, reponse)
      verifier(moi)
      if (v.manche) setManche(v.manche)
      return v
    } catch (e) {
      if (e instanceof Abandon) throw e
      await ecrire(moi, DIT.sansReseau((e as Error).message.replace(/[.\s]+$/, '')), true).catch(() => {})
      return null
    }
  }

  /** Son énigme à jouer : l'ouverte d'abord, sinon une qu'un autre a trouvée et qu'il cherche encore, sinon la sienne. */
  const laSienne = (m: MancheDuSphinx | null | undefined) =>
    m?.enigmes.find(e => e.sienne && e.etat === 'ouverte') ?? m?.enigmes.find(e => e.sienne && e.aChercher) ?? m?.enigmes.find(e => e.sienne)
  /** Celle qu'il joue en ce moment : ses gestes la redisent, quelle que soit celle que `laSienne` choisirait ensuite. */
  const laJouee = () => mancheVue.current?.enigmes.find(e => e.id === enJeu.current) ?? laSienne(mancheVue.current)
  /** Les autres membres d'une énigme, en or : « *Tom* », « *Inès* et *Hugo* » ; personne, rien. */
  const avecQui = (e: EnigmeDeLaManche | undefined) => {
    const noms = (e?.membres ?? []).filter(m => !m.toi).map(m => m.nom)
    return noms.length ? enOr(noms) : ''
  }
  const membresDeLaManche = (m: MancheDuSphinx) => new Set(m.enigmes.flatMap(e => e.membres.map(x => x.id))).size

  const montrerLeTableau = () => {
    setLue(null)
    setScene(s => ({ ...s, enigme: true }))
    setVue('manche')
  }
  /** Une énigme de la manche, en haut : ses vers un à un. */
  const montrerLEnigme = async (moi: number, id: number) => {
    setLue(null)
    setEnigmeVue(id)
    setVersMontres(0)
    setScene(s => ({ ...s, enigme: true }))
    setVue('enigme-manche')
    const e = id === -1 ? null : mancheVue.current?.enigmes.find(x => x.id === id)
    const n = id === -1 ? Infinity : (e?.vers.length ?? 0)
    if (n === Infinity) {
      setVersMontres(Infinity)
      // Le temps qu'elle soit à l'écran, d'un bloc.
      await attendre(moi, 80)
    } else
      for (let i = 1; i <= n; i++) {
        await attendre(moi, calme ? 0 : 450)
        setVersMontres(i)
        // Le vers qui paraît reste sous les yeux : une énigme plus longue que son cadre le suit.
        amener(`.sx-de-la-manche.sx-montre .sx-vers span:nth-child(${i})`)
      }
    // Close, sa réponse est sous ses vers : le Sphinx va la dire, elle se lit avec lui.
    amener('.sx-de-la-manche.sx-montre .sx-solution-manche')
  }

  /**
   * Les nouvelles de ses manches, une fois chacune : son énigme trouvée par un autre membre — jamais qui —, changée
   * faute de réponse — sa réponse, et la nouvelle —, une manche finie — sans mot, ou le mot qui vole dans la phrase.
   * Rend vrai si un mot a volé : la visite finit alors à l'album, où sa phrase l'attend.
   */
  const direLesNouvelles = async (moi: number, annonces: readonly AnnonceDeLaManche[]): Promise<{ index: number; divin: string } | null> => {
    let vole: { index: number; divin: string } | null = null
    for (const a of annonces) {
      const m = mancheVue.current
      if (a.sorte === 'trouvee') {
        const e = m?.enigmes.find(x => x.id === a.enigme)
        if (e) await montrerLEnigme(moi, e.id)
        const binome = (e?.membres.filter(x => !x.toi).length ?? 0) === 1
        if (a.piece) await dire(moi, DIT.trouvee(binome, laSolutionDe(a.piece)))
        else {
          // Sa réponse attend : il la cherche — après les nouvelles —, ou la demande tout de suite.
          await dire(moi, DIT.trouveeAChercher(binome, !!a.avantToi))
          const r = await demander(moi, DIT.laChercher, [
            ['chercher', 'La chercher moi-même'],
            ['voir', 'Voir la réponse'],
          ])
          if (r === 'voir') await voirLaReponseDe(moi, a.enigme)
          else aChercherEnsuite.current = a.enigme
        }
        if (m?.etat === 'ouverte') {
          montrerLeTableau()
          await dire(moi, leCompte(m))
        }
      } else if (a.sorte === 'changee') {
        const nouvelle = a.nouvelle === undefined ? undefined : m?.enigmes.find(x => x.id === a.nouvelle)
        setAncienne(enigmeDeLaPiece(a.ancienne, nouvelle?.membres ?? []))
        await montrerLEnigme(moi, -1)
        await dire(moi, DIT.changee(laSolutionDe(a.ancienne)))
        if (nouvelle) {
          montrerLeTableau()
          await dire(moi, DIT.uneAutre(avecQui(nouvelle)))
        }
      } else if (a.issue === 'abandonnee') {
        setScene(s => ({ ...s, enigme: false }))
        setVue(donnees?.phrase ? 'focus' : 'rien')
        await dire(moi, DIT.sansMot)
      } else {
        const laMeme = m && m.rang === a.manche
        if (laMeme) montrerLeTableau()
        await dire(moi, DIT.lesTrois)
        // Les données d'arrivée, pas l'état : le scénario tient les fonctions de son premier rendu.
        const apres = donnees?.phrase ?? null
        if (a.mot && apres && apres.divin.key === a.mot.divin.key) {
          await voler(moi, a.mot, apres, a.mot.divin.nom, true)
          vole = { index: a.mot.index, divin: a.mot.divin.key }
        } else if (a.mot) {
          // Un mot d'une phrase qui n'est plus celle du moment : il le dit, sans le faire voler.
          await dire(moi, `${DIT.voici(a.mot.divin.nom)} « *${a.mot.texte}* ».`)
          vole = { index: a.mot.index, divin: a.mot.divin.key }
        }
        await dire(moi, DIT.chacun(laMeme && m ? membresDeLaManche(m) : 0))
      }
    }
    return vole
  }

  /** La manche dite, rien de plus à jouer : le tableau, ce qui reste, et il s'en va — épinglé tant qu'elle est ouverte. */
  const finirLaManche = async (moi: number) => {
    const m = mancheVue.current
    if (m?.etat === 'ouverte') {
      montrerLeTableau()
      const reste = ceQuiReste(m)
      if (reste) await dire(moi, `${reste} ${DIT.aider}`)
    }
    await partir(moi)
    onPartir(m?.etat === 'ouverte' ? 'epingle' : 'close')
  }

  /** Le mot de la manche a volé : il s'en va, et l'album s'ouvre sur la phrase, son mot retourné. */
  const versLAlbum = async (moi: number, mot: { index: number; divin: string }) => {
    await partir(moi)
    retenirPourLAlbum({ divin: mot.divin, mot: mot.index })
    onPartir('close')
    window.location.assign('/profil#collection-avatars-divin')
  }

  /**
   * Sa propre énigme, ouverte — ou trouvée par un autre, qu'il cherche à son tour : ses vers, la question, puis l'issue —
   * juste, ses essais donnés, changée, plus tard, ou sa réponse demandée.
   */
  const jouerSaManche = async (moi: number, id?: number): Promise<void> => {
    const m = mancheVue.current
    const e = id === undefined ? laSienne(m) : m?.enigmes.find(x => x.id === id)
    const ouverte = !!e && e.etat === 'ouverte' && m?.etat === 'ouverte'
    if (!e || (!ouverte && !e.aChercher)) return finirLaManche(moi)
    enJeu.current = e.id
    repondu.current = false
    setValeur('')
    setFaux(false)
    const attendue = new Promise<IssueDeLaManche>(r => {
      issueManche.current = i => {
        issueManche.current = null
        r(i)
      }
    })
    await montrerLEnigme(moi, e.id)
    setChampManche(true)
    if (!repondu.current) await ecrire(moi, DIT.quiSuisJe(e.sorte, e.essaisRestants ?? ESSAIS_PAR_HABITUE)).catch(() => {})
    const fin = await attendue
    verifier(moi)
    setChampManche(false)
    if (fin.quoi === 'juste') return victoireDeLaManche(moi, fin.verdict)
    if (fin.quoi === 'vue') {
      const vue = fin.verdict.manche?.enigmes.find(x => x.id === e.id)
      if (vue?.solution) await dire(moi, DIT.cetait(laSolutionDe({ solution: vue.solution, cle: vue.cle })))
      return finirLaManche(moi)
    }
    if (fin.quoi === 'changee') {
      await direLesNouvelles(moi, fin.verdict.annonces)
      return jouerSaManche(moi)
    }
    if (fin.quoi === 'plus-tard') {
      montrerLeTableau()
      await dire(moi, DIT.plusTardManche)
      await partir(moi)
      onPartir(mancheVue.current?.etat === 'ouverte' ? 'epingle' : 'close')
      return
    }
    // Ses essais donnés sur une énigme qu'un autre avait trouvée : sa réponse se dit.
    const perdue = fin.verdict.manche?.enigmes.find(x => x.id === e.id)
    if (e.aChercher && perdue?.solution) {
      await dire(moi, DIT.perdueApres(laSolutionDe({ solution: perdue.solution, cle: perdue.cle })))
      return finirLaManche(moi)
    }
    await dire(moi, DIT.plusDEssais(avecQui(laSienne(mancheVue.current))))
    return finirLaManche(moi)
  }

  /** « Voir la réponse » d'une énigme qu'un autre a trouvée, hors de son champ : demandée, elle se dit sous ses vers. */
  const voirLaReponseDe = async (moi: number, id: number) => {
    const v = await envoyerManche(moi, 'voir', id)
    const vue = v?.manche?.enigmes.find(x => x.id === id)
    if (!vue?.solution) return
    await montrerLEnigme(moi, id)
    await dire(moi, DIT.cetait(laSolutionDe({ solution: vue.solution, cle: vue.cle })))
  }

  /** Sa bonne réponse : la réponse dite ; la troisième de la manche, le mot de tous qui vole — sinon le compte. */
  const victoireDeLaManche = async (moi: number, v: VerdictDeLaManche) => {
    const m = v.manche
    const e = m?.enigmes.find(x => x.id === enJeu.current) ?? laSienne(m)
    // Trouvée à son tour, après un autre : bravo, et rien de plus — la manche la comptait déjà.
    if (v.aSonTour) {
      if (e?.solution) await ecrire(moi, DIT.aSonTour(laSolutionDe({ solution: e.solution, cle: e.cle })))
      await attendre(moi, calme ? 300 : 900)
      return finirLaManche(moi)
    }
    if (e?.solution) await ecrire(moi, DIT.exact(laSolutionDe({ solution: e.solution, cle: e.cle })))
    await attendre(moi, calme ? 300 : 900)
    if (m?.etat === 'resolue' && m.mot && v.phrase) {
      montrerLeTableau()
      await dire(moi, DIT.lesTrois)
      await voler(moi, m.mot, v.phrase, m.divin.nom, true)
      await dire(moi, DIT.chacun(membresDeLaManche(m)))
      if (v.retrouvee) {
        await dire(moi, DIT.entiere(m.divin.nom))
        await dire(moi, DIT.entiereAlbum)
      }
      return versLAlbum(moi, { index: m.mot.index, divin: m.divin.key })
    }
    if (m) {
      montrerLeTableau()
      await dire(moi, `${DIT.resolue} ${leCompte(m)}`)
    }
    return finirLaManche(moi)
  }

  /** Une réponse à son énigme : son verdict se dit tout de suite, même si le Sphinx parlait encore. */
  const repondreALaManche = async () => {
    const moi = tour.current
    const texte = valeur.trim()
    const e = laJouee()
    if (!texte || !e || occupe.current || !issueManche.current) return
    occupe.current = true
    repondu.current = true
    champ.current?.blur()
    try {
      const v = await envoyerManche(moi, 'repondre', e.id, texte)
      if (!v) return
      setFaux(false)
      if (v.verdict === 'juste') {
        sons.juste()
        issueManche.current?.({ quoi: 'juste', verdict: v })
        return
      }
      setValeur('')
      if (v.verdict === 'brulant') {
        sons.presque()
        await ecrire(moi, DIT.brule)
        return
      }
      if (v.dejaDite) {
        await ecrire(moi, DIT.dejaDiteManche)
        return
      }
      sons.faux()
      vibrer(80)
      requestAnimationFrame(() => setFaux(true))
      if (!calme) {
        setScene(s => ({ ...s, non: true }))
        window.setTimeout(() => setScene(s => ({ ...s, non: false })), 520)
      }
      // Tous à court d'essais : le Sphinx l'a changée — sa réponse, puis la nouvelle.
      if (v.annonces.some(a => a.sorte === 'changee')) return issueManche.current?.({ quoi: 'changee', verdict: v })
      const restants = v.manche?.enigmes.find(x => x.id === e.id)?.essaisRestants ?? 0
      if (restants <= 0) return issueManche.current?.({ quoi: 'epuise', verdict: v })
      await ecrire(moi, DIT.fauxManche(restants))
    } catch (e) {
      if (!(e instanceof Abandon)) throw e
    } finally {
      occupe.current = false
    }
  }

  /** « Plus tard », son énigme ouverte : écrit au serveur d'abord — un refus ou le réseau perdu se disent, et elle reste. */
  const plusTardALaManche = async () => {
    const moi = tour.current
    const e = laJouee()
    if (!e || occupe.current || !issueManche.current) return
    occupe.current = true
    repondu.current = true
    sons.menu()
    try {
      const v = await envoyerManche(moi, 'plus-tard', e.id)
      if (v) issueManche.current?.({ quoi: 'plus-tard', verdict: v })
    } catch (e) {
      if (!(e instanceof Abandon)) throw e
    } finally {
      occupe.current = false
    }
  }

  /** « Voir la réponse », sous son champ : l'énigme qu'un autre a trouvée et qu'il cherchait se dit. */
  const voirALaManche = async () => {
    const moi = tour.current
    const e = laJouee()
    if (!e || occupe.current || !issueManche.current) return
    occupe.current = true
    repondu.current = true
    sons.menu()
    try {
      const v = await envoyerManche(moi, 'voir', e.id)
      if (v) issueManche.current?.({ quoi: 'vue', verdict: v })
    } catch (e) {
      if (!(e instanceof Abandon)) throw e
    } finally {
      occupe.current = false
    }
  }

  /** Une redoutable encore ouverte dans la manche : il la nomme en donnant les énigmes — la sienne, ou son rang. */
  const direLaRedoutable = async (moi: number, m: MancheDuSphinx, sienne: EnigmeDeLaManche | undefined) => {
    const r = m.enigmes.find(e => e.redoutable && e.etat === 'ouverte')
    if (r) await dire(moi, DIT.redoutable(RANGS_DE_LA_MANCHE[r.place - 1] ?? '', r.id === sienne?.id))
  }

  /**
   * La manche, données en main : la règle la première fois, sinon une réplique courte ; les nouvelles ; puis sa propre
   * énigme — tout de suite si elle est neuve, sinon le tableau et le choix de l'ouvrir.
   */
  const laManche = async (moi: number) => {
    const m = mancheVue.current
    const annonces = donnees?.annonces ?? []
    const sienne = laSienne(m)
    const regle = !!m?.regle
    // En colère à qui le connaît déjà : ses énigmes passaient de main en main. À qui ne l'a jamais vu, sans reproche.
    const colere = regle && !!donnees?.dejaApparu
    if (colere) setScene(s => ({ ...s, colere: true }))
    await arriver(moi, colere)
    if (regle && m) {
      if (colere) {
        await dire(moi, DIT.colere(prenom))
        await dire(moi, DIT.saisTout)
        await dire(moi, DIT.parlezVous)
      } else {
        await presenterLesDivins(moi)
        if (donnees?.phrase) {
          setVue('focus')
          await dire(moi, DIT.moment(donnees.phrase.divin.nom))
        }
      }
      montrerLeTableau()
      await dire(moi, DIT.troisEnigmes)
      if (sienne) await dire(moi, DIT.laTienne(RANGS_DE_LA_MANCHE[sienne.place - 1] ?? 'sienne', avecQui(sienne)))
      await direLaRedoutable(moi, m, sienne)
      await dire(moi, DIT.troisJours)
      // Il s'apaise : la règle est dite.
      setScene(s => ({ ...s, colere: false }))
      await dire(moi, DIT.aVousTous)
    } else if (sienne?.neuve && m && !annonces.some(a => a.sorte === 'changee')) {
      montrerLeTableau()
      await dire(moi, DIT.nouvelle(prenom))
      const avec = avecQui(sienne)
      await dire(moi, avec ? DIT.tuRejoins(avec, sienne.tentatives.length > 0) : DIT.laTienne(RANGS_DE_LA_MANCHE[sienne.place - 1] ?? 'sienne', ''))
      await direLaRedoutable(moi, m, sienne)
    }
    const vole = await direLesNouvelles(moi, annonces)
    // Tout est dit : le serveur l'apprend, la règle et ces nouvelles ne reviendront plus. Fermée avant, tout revient.
    if (regle || annonces.length > 0 || sienne?.neuve) void api.joueur.gesteDeLaManche('ecouter', sienne?.id ?? 0).catch(() => {})
    const ensuite = aChercherEnsuite.current
    aChercherEnsuite.current = null
    if (vole) {
      // Le mot vole à l'album, où l'attend aussi l'énigme qu'il voulait chercher : la manche est close.
      if (ensuite !== null) await dire(moi, DIT.tAttendAlbum)
      return versLAlbum(moi, vole)
    }
    if (ensuite !== null) return jouerSaManche(moi, ensuite)
    const e = laSienne(mancheVue.current)
    if (!e || ((e.etat !== 'ouverte' || mancheVue.current?.etat !== 'ouverte') && !e.aChercher)) return finirLaManche(moi)
    if (regle || e.neuve || annonces.some(a => a.sorte === 'changee')) return jouerSaManche(moi)
    // Revenu par l'épingle, rien de neuf : le tableau, et son énigme s'il le veut — celle qu'un autre a trouvée aussi.
    montrerLeTableau()
    if (e.aChercher) {
      const r = await demander(moi, DIT.tonEnigmeAChercher, [
        ['oui', 'La chercher'],
        ['voir', 'Voir la réponse'],
        ['non', 'Plus tard'],
      ])
      if (r === 'oui') return jouerSaManche(moi, e.id)
      if (r === 'voir') {
        await voirLaReponseDe(moi, e.id)
        return finirLaManche(moi)
      }
      await dire(moi, DIT.plusTardManche)
      await partir(moi)
      onPartir(mancheVue.current?.etat === 'ouverte' ? 'epingle' : 'close')
      return
    }
    const r = await demander(moi, DIT.tonEnigme, [
      ['oui', 'Mon énigme'],
      ['non', 'Plus tard'],
    ])
    if (r === 'oui') return jouerSaManche(moi)
    await dire(moi, DIT.plusTardManche)
    await partir(moi)
    onPartir('epingle')
  }

  // Le scénario : joué une fois, à l'arrivée des données. La page démontée ou la visite fuie l'arrêtent.
  useEffect(() => {
    const moi = ++tour.current
    if (toileDuSable.current) sable.current = leSable(toileDuSable.current)
    const img = new Image()
    img.decoding = 'async'
    const chargee = new Promise<void>(r => {
      img.onload = () => r()
      img.onerror = () => r()
    })
    if (DECOUPE) img.src = DECOUPE
    image.current = img
    const jouer = async () => {
      // Sans visite seul à seul, la manche des trois énigmes, s'il en est ou qu'une de ses nouvelles l'attend.
      const aLaManche = !donnees?.visite && (!!donnees?.manche || (donnees?.annonces?.length ?? 0) > 0)
      if (aLaManche) {
        await chargee
        verifier(moi)
        return laManche(moi)
      }
      if (erreur || !donnees?.visite) {
        // Les données ne sont pas venues : la boîte le dit, et propose de réessayer.
        setScene(s => ({ ...s, visite: true }))
        setBoite('la')
        const r = await demander(moi, DIT.sansReseau((erreur ?? 'Rien à te dire aujourd’hui').replace(/[.\s]+$/, '')), [
          ['oui', 'Réessayer'],
          ['non', 'Plus tard'],
        ])
        setBoite('part')
        setScene(s => ({ ...s, visite: false }))
        await attendre(moi, calme ? 0 : 400)
        if (r === 'oui') onReessayer()
        else onPartir(erreur ? 'epingle' : 'rien')
        return
      }
      const v = donnees.visite
      await chargee
      verifier(moi)
      // Remise à plus tard, ou déjà présentée sur ce téléphone — retenue par le jour de la visite, qui la nomme : il va
      // droit à son énigme.
      const presente = v.etat === 'plus-tard' || dejaPresente(v.jour)
      await arriver(moi)
      // Le voilà sur l'accueil : il ne surgira plus pour cette visite, l'épingle la gardera jusqu'à sa fin (le retour du
      // propriétaire du 24 novembre 2026). Sans attendre ni rien dire : perdu en route, il surgira une fois de plus.
      if (v.etat === 'proposee') void api.joueur.gesteDuSphinx('surgir').catch(() => {})
      if (presente) {
        setVue('focus')
        return proposer(moi, DIT.revoila(v.enigme.sorte))
      }
      // Une phrase retrouvée qu'il finit avec lui : le Sphinx en parle, pas du Divin du moment.
      const suite = donnees.aFinir?.divin.key === v.divin.key ? donnees.aFinir : null
      // Le Sphinx lui est déjà apparu, ici ou sur un autre téléphone (le serveur le dit) : la présentation se passe d'un
      // toucher (le souhait du propriétaire du 1er décembre 2026 : « à partir de la seconde visite, passer rapidement le
      // texte »). Le scénario qui la disait s'arrête à sa prochaine attente — son toucher attendu ne sert plus —, et un
      // autre va droit au menu, le Divin du moment à l'écran : ce qu'il aurait vu au bout.
      if (donnees.dejaApparu) {
        passer.current = () => {
          passer.current = null
          setPassable(false)
          const apres = ++tour.current
          toucher.current = null
          sons.menu()
          setVue('focus')
          retenirLaPresentation(v.jour)
          proposer(apres, DIT.passee(v.divin.nom, v.enigme.sorte, !!suite)).catch(e => {
            if (!(e instanceof Abandon)) throw e
          })
        }
        setPassable(true)
      }
      await dire(moi, DIT.psst(prenom))
      await dire(moi, DIT.jeSuis)
      setVue('vitrine')
      for (let i = 1; i <= VOILES; i++) {
        await attendre(moi, calme ? 0 : 140)
        setVitrineLa(i)
        sons.lettre()
      }
      await dire(moi, DIT.divins)
      await dire(moi, DIT.rares)
      await dire(moi, DIT.exploit)
      setVue('focus')
      await dire(moi, suite ? DIT.suite(v.divin.nom, suite.choisie) : DIT.moment(v.divin.nom))
      // Dite jusqu'au bout : plus rien à passer.
      passer.current = null
      setPassable(false)
      retenirLaPresentation(v.jour)
      return proposer(moi, suite ? DIT.proposerLaSuite(v.enigme.sorte) : DIT.proposer(v.enigme.sorte))
    }
    jouer().catch(e => {
      if (!(e instanceof Abandon)) throw e
    })
    return () => {
      tour.current++
      sable.current?.arreter()
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  /** Un toucher sur la scène, hors d'un bouton ou d'un champ : il finit la réplique qui s'écrit, sinon il passe à la suivante. */
  const surLaScene = (e: MouseEvent) => {
    if ((e.target as HTMLElement).closest('button, input, form, a')) return
    if (finDeFrappe.current) fin.current?.finir()
    else toucher.current?.()
  }
  const auClavier = (e: KeyboardEvent) => {
    if ((e.target as HTMLElement).closest('input, button, a')) return
    if (e.key !== 'Enter' && e.key !== ' ') return
    e.preventDefault()
    if (finDeFrappe.current) fin.current?.finir()
    else toucher.current?.()
  }
  const basculerLeSon = () => {
    const allume = !son
    setSon(allume)
    sonAllume.current = allume
    retenirLeSon(allume)
    if (allume) {
      sons.ouvrir()
      sons.menu()
    }
  }

  const v = visite
  const moment = v?.divin.key ?? phrase?.divin.key ?? ''
  const classes = ['sx-scene']
  if (scene.visite) classes.push('sx-visite')
  if (scene.enigme) classes.push('sx-en-enigme')
  if (scene.non) classes.push('sx-non')
  if (scene.frisson) classes.push('sx-frisson')
  if (calme) classes.push('sx-calme')
  if (scene.colere) classes.push('sx-colere')
  // L'énigme de la manche à l'écran : celle qu'il a ouverte sur le tableau, sinon celle que le scénario montre — l'ancienne
  // d'une énigme changée (`-1`), le temps de dire sa réponse.
  const enigmeMontree =
    lue !== null ? manche?.enigmes.find(e => e.id === lue) : enigmeVue === -1 ? ancienne : enigmeVue !== null ? manche?.enigmes.find(e => e.id === enigmeVue) : undefined
  // Le menu ouvert : le cadre du haut lui laisse de l'air (sa feuille), et la mesure du voile le relit (`ajusterLeVoile`).
  if (menu) classes.push('sx-avec-menu')
  const autres = DIVINS.length - VOILES
  return (
    <div ref={racine} className={classes.join(' ')} role="dialog" aria-modal="true" aria-label="Le Sphinx te parle" tabIndex={-1} onClick={surLaScene} onKeyDown={auClavier}>
      <div className="sx-cadre">
        <div className="sx-voile" aria-hidden="true" />
        <canvas ref={toileDuSable} className="sx-sable" aria-hidden="true" />
        <div ref={haut} className="sx-haut">
          {moment && (
            <section className={'sx-vitrine' + (vue === 'vitrine' ? ' sx-montre' : '')} aria-label="Les Divins">
              <p className="sx-sourcil">Les Divins</p>
              <div className="sx-rangee">
                {voilesDeLaVitrine(moment).map((cle, i) => (
                  <figure key={cle} className={i < vitrineLa ? 'sx-la' : undefined}>
                    <Divin cle={cle} verrouille />
                    <figcaption>{nomDe(cle)}</figcaption>
                  </figure>
                ))}
              </div>
              <p className={'sx-bas' + (vitrineLa >= VOILES ? ' sx-la' : '')}>{`et ${enLettres(autres)} autres, tout aussi secrets`}</p>
            </section>
          )}
          {phrase && (
            <section className={'sx-focus' + (vue === 'focus' ? ' sx-montre' : '')} aria-label={`La phrase ${phrase.divin.nom ? deLui(phrase.divin.nom).replace(/\*/g, '') : ''}`}>
              <div className="sx-grand">
                <Divin cle={phrase.divin.key} verrouille />
              </div>
              {/* Une phrase que tous ont retrouvée — qu'il finit avec le Sphinx, ou que son mot vient de compléter — ne se
                  dit plus « du moment » : le Sphinx est passé au suivant. */}
              <p className="sx-sourcil sx-moment">{phrase.reconstituee ? 'Retrouvée par tous' : 'Le Divin du moment'}</p>
              <h2>{phrase.divin.nom}</h2>
              <PhraseDuDivin phrase={phrase} retourne={retourne} />
              <CompteDeLaPhrase phrase={phrase} />
            </section>
          )}
          {v && (
            <ParcheminDeLEnigme
              enigme={v.enigme}
              essaisRestants={v.essaisRestants}
              versMontres={versMontres}
              valeur={valeur}
              faux={faux}
              montre={vue === 'enigme'}
              choisie={choisie}
              onValeur={setValeur}
              onRepondre={() => void repondre()}
              onChoisir={place => void choisir(place)}
              onChat={() => void langueAuChat()}
              onPlusTard={() => void plusTard()}
              refChamp={champ}
            />
          )}
          {v?.enigme.probleme && <SolutionDuProbleme enigme={v.enigme} etape={etape} montre={vue === 'solution'} />}
          {manche && <TableauDeLaManche manche={manche} montre={vue === 'manche' && lue === null} onOuvrir={id => setLue(id)} />}
          {enigmeMontree && (
            <ParcheminDeLaManche
              enigme={enigmeMontree}
              montre={lue !== null || vue === 'enigme-manche'}
              versMontres={lue !== null ? Infinity : versMontres}
              champ={champManche && lue === null}
              valeur={valeur}
              faux={faux}
              onValeur={setValeur}
              onRepondre={() => void repondreALaManche()}
              onPlusTard={() => void plusTardALaManche()}
              onVoir={() => void voirALaManche()}
              onRetour={lue !== null ? () => setLue(null) : undefined}
              refChamp={champ}
            />
          )}
          <div ref={vole} className={'sx-mot-vole' + (motVole ? ' sx-montre' : '')} aria-hidden="true">
            {motVole}
          </div>
        </div>
        <div ref={leSphinx} className={'sx-sphinx' + (scene.glorieux ? ' sx-glorieux' : '')} aria-hidden="true">
          <span className="sx-rayons" />
          <canvas ref={toileDuSphinx} />
        </div>
        <div ref={eclair} className="sx-eclair" aria-hidden="true" />
        {/* En haut à droite, loin de la boîte qu'on touche pour avancer : un toucher de trop n'y saute rien. */}
        {passable && (
          <button type="button" className="sx-passer" onClick={() => passer.current?.()}>
            <span>Passer la présentation</span>
          </button>
        )}
        {/* Dans le cadre, avec le reste : tout frissonne ensemble, comme dans la maquette. */}
        <BoiteDuSphinx
          replique={replique}
          calme={calme}
          attend={attend}
          son={son}
          onSon={basculerLeSon}
          onFini={() => finDeFrappe.current?.()}
          fin={fin}
          bip={sons.bip}
          etat={boite}
          refBoite={refBoite}
        />
        {menu && (
          <div className="sx-choix" role="group" aria-label="Ta réponse au Sphinx">
            {menu.map(([valeur, libelle], i) => (
              <button
                key={valeur}
                ref={i === 0 ? premierChoix : undefined}
                type="button"
                className={i === vise ? 'sx-vise' : undefined}
                onPointerEnter={() => setVise(i)}
                onFocus={() => setVise(i)}
                onClick={() => {
                  sons.menu()
                  choix.current?.(valeur)
                }}
              >
                {espacesFines(libelle)}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

/**
 * La police pixel, demandée dès que la visite se prépare : sa feuille la
 * déclare, mais un navigateur ne la télécharge qu'à la première lettre qui
 * s'en sert — la boîte s'écrirait d'abord dans une autre police, puis
 * sauterait.
 */
function prechargerLaPolice(): void {
  try {
    void document.fonts?.load('500 1em "Pixelify Sans"').catch(() => {})
  } catch {
    // Pas d'API des polices : elle viendra avec la première lettre.
  }
}

/** Une autre fenêtre ouverte sur l'accueil — une feuille, la carte d'un joueur, un dialogue : le Sphinx attend qu'elle parte. */
const autreFenetre = () => !!document.querySelector('.carte-voile, .dialog-backdrop, [aria-modal="true"]:not(.sx-scene)')

/** Avant de surgir de lui-même, le temps qu'on voie l'accueil : la maquette le faisait paraître une seconde et demie après. */
const AVANT_DE_SURGIR_MS = 1400

/**
 * La visite du Sphinx : elle lit la visite du jour, attend que l'accueil soit
 * à lui — rien d'ouvert par-dessus, la page visible —, puis joue la scène.
 * `touchee` : ouverte d'un toucher sur l'épingle, elle surgit tout de suite.
 * Sans réseau, touchée, sa boîte le dit ; surgie d'elle-même, elle s'épingle
 * sans rien dire.
 */
export function VisiteDuSphinx({ prenom, touchee = false, onPartir }: { prenom: string; touchee?: boolean; onPartir: (issue: IssueDeLaVisite) => void }) {
  const [pret, setPret] = useState<{ n: number; donnees: SphinxOuvert | null; erreur: string | null } | null>(null)
  const [essai, setEssai] = useState(0)
  const partir = useRef(onPartir)
  partir.current = onPartir
  useEffect(() => {
    let vivant = true
    const debut = Date.now()
    prechargerLaPolice()
    const lire = api.joueur.sphinx().then(
      r => ({ donnees: 'fermee' in r && r.fermee ? null : (r as SphinxOuvert), erreur: null as string | null }),
      (e: unknown) => ({ donnees: null as SphinxOuvert | null, erreur: (e as Error).message ?? 'Pas de réseau' }),
    )
    const surgir = async () => {
      const lu = await lire
      if (!vivant) return
      // Rien à dire aujourd'hui — sa page fermée, la visite close d'ailleurs — : il ne vient pas.
      // La manche des trois énigmes compte comme une visite : il en est, ou une de ses nouvelles l'attend.
      const aLaManche = !!lu.donnees?.manche || (lu.donnees?.annonces?.length ?? 0) > 0
      const visiteOuverte = !!lu.donnees?.visite && ['proposee', 'plus-tard'].includes(lu.donnees.visite.etat)
      if (!lu.erreur && !visiteOuverte && !aLaManche) return partir.current('rien')
      if (lu.erreur && !touchee && essai === 0) return partir.current('epingle')
      if (!touchee && essai === 0) {
        while (vivant && (Date.now() - debut < AVANT_DE_SURGIR_MS || autreFenetre() || document.visibilityState === 'hidden')) {
          await new Promise(r => window.setTimeout(r, 250))
        }
      }
      if (vivant) setPret({ n: essai, ...lu })
    }
    void surgir()
    return () => {
      vivant = false
    }
  }, [essai]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!pret || pret.n !== essai) return null
  return (
    <SceneDuSphinx
      key={pret.n}
      prenom={prenom}
      donnees={pret.donnees}
      erreur={pret.erreur}
      onReessayer={() => setEssai(n => n + 1)}
      onPartir={issue => partir.current(issue)}
    />
  )
}
