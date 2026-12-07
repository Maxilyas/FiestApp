// Ce que la page de « Ton année » dit de l'année d'un joueur, sans React : les
// écrans qui existent, les phrases, les nombres écrits à la française, le
// calendrier, la barre de la personnalité et ses effets. Pur, et léger : les
// épreuves le lisent dans Node (`annee-ecran.test.ts`), et l'affiche à
// partager (`affiche.ts`) dit les mêmes chiffres que les écrans.
//
// Rien ici ne lit `Intl` d'emblée : la date d'aujourd'hui passe par
// `jourDe` (`shared/jour.ts`), dont les formateurs naissent à leur première
// lecture (règle `client.md`).

import { ECHELLE_DE_KAAMELOTT, NOM_DE_LA_RARETE, NOMS_DES_MODES, PALIERS_DE_RARETE, PERSONNALITES, positionSurLaBarre, type AnneeDUnJoueur, type ModeDeLAnnee, type QuestionDeLAnnee, type RareteDeLAnnee } from '../../../../shared/annee'
import { NOMS_COURTS } from '../../../../shared/categories'
import { jourEnToutesLettres } from '../../../../shared/jour'
import { espacesFines, formatNumber } from '../../../../shared/typographie'

// ——— Les écrans ———

export type CleDEcran =
  | 'ouverture'
  | 'total'
  | 'base'
  | 'soirees'
  | 'reflexe'
  | 'categories'
  | 'niches'
  | 'genie'
  | 'kaamelott'
  | 'calendrier'
  | 'rival'
  | 'acolyte'
  | 'jumeau'
  | 'collection'
  | 'records'
  | 'personnalite'
  | 'recap'

/** Le nom de chaque écran, dit au lecteur d'écran quand il paraît. */
export const NOMS_DES_ECRANS: Readonly<Record<CleDEcran, string>> = {
  ouverture: 'L’ouverture',
  total: 'Le grand chiffre',
  base: 'La base de FiestApp',
  soirees: 'Tes soirées',
  reflexe: 'Ton réflexe',
  categories: 'Ta reine, ta bête noire',
  niches: 'Ta niche, ton angle mort',
  genie: 'Ton coup de génie',
  kaamelott: 'Ton niveau, façon Kaamelott',
  calendrier: 'Ton quiz du jour',
  rival: 'Tes duels',
  acolyte: 'Ton acolyte',
  jumeau: 'Ton jumeau de savoir',
  collection: 'Ta collection',
  records: 'Les records de FiestApp',
  personnalite: 'Ta personnalité',
  recap: 'Ton récap à partager',
}

/**
 * Les écrans de son année, dans l'ordre de la maquette — chacun seulement
 * s'il a de quoi se remplir (le serveur met une section à null quand il n'a
 * rien à dire) : une joueuse du seul quiz du jour a cinq écrans, pas douze
 * écrans à zéro. L'ouverture, la personnalité et le récap sont toujours là.
 * Le deuxième lot (le 7 décembre 2026) se range près de ce qu'il prolonge : la
 * base après le grand chiffre, les niches après la reine, Kaamelott après le
 * coup de génie, le jumeau après l'acolyte, les records après la collection.
 */
export function ecransDe(a: AnneeDUnJoueur): CleDEcran[] {
  const e: CleDEcran[] = ['ouverture']
  if (a.total.questions > 0) e.push('total')
  if (a.base && a.base.questions > 0) e.push('base')
  if (a.soirees && a.soirees.nombre > 0) e.push('soirees')
  if (a.reflexe) e.push('reflexe')
  if (a.categories && (a.categories.reine || a.categories.beteNoire)) e.push('categories')
  if (a.niches) e.push('niches')
  if (a.genie && (a.genie.coup || a.genie.piege)) e.push('genie')
  if (a.kaamelott) e.push('kaamelott')
  if (a.calendrier && a.calendrier.jours.length > 0) e.push('calendrier')
  if (a.rival || (a.duels && a.duels.nombre > 0)) e.push('rival')
  if (a.acolyte) e.push('acolyte')
  if (a.jumeau && a.jumeau.categories.length > 0) e.push('jumeau')
  if (a.collection) e.push('collection')
  if (a.records && (a.records.riche || a.records.depensier || a.records.eclats)) e.push('records')
  e.push('personnalite', 'recap')
  return e
}

// ——— Les nombres, à la française ———

/** « 7 % », « 0,4 % » : une part de 0 à 1, à l'unité dès 1 %, au dixième en dessous. */
export function partEcrite(p: number): string {
  const x = Math.max(0, Math.min(1, p)) * 100
  if (x === 0 || x >= 1) return `${Math.round(x)} %`
  if (x >= 0.1) return `${x.toFixed(1).replace('.', ',')} %`
  return 'moins de 0,1 %'
}

/** « 0,74 s », « 3,1 s » : des millisecondes, à la virgule. */
export const enSecondes = (ms: number, decimales = 1) => `${(Math.max(0, ms) / 1000).toFixed(decimales).replace('.', ',')} s`

/** Le record se dit au centième sous dix secondes — 0,74 s ; le reste au dixième. */
export const secondesDuRecord = (ms: number) => enSecondes(ms, ms < 10_000 ? 2 : 1)

/** « 14 soirées », « 1 soirée » : le nombre et son mot, à la française — collés d'une espace insécable : « 87 / jours » se coupait en bout de ligne. */
export const pluriel = (n: number, un: string, plusieurs = `${un}s`) => `${formatNumber(n)} ${n > 1 ? plusieurs : un}`

/** « 1 000ᵉ » : le rang d'une bonne réponse. */
export const rangEcrit = (n: number) => (n === 1 ? '1ʳᵉ' : `${formatNumber(n)}ᵉ`)

/** « 24 septembre » : un jour `YYYY-MM-DD`, sans son nom de semaine. */
export const leJour = (jour: string) => jourEnToutesLettres(jour, true)

/** « chez Hugo » : le serveur ne dit que le prénom de l'hôte (`QuestionDeLAnnee.chez`, `qg.nom`, `plusGrande.chez`) ; la page écrit le « chez ». */
export const chezQui = (s: string) => (/^chez\s/i.test(s) ? s : `chez ${s}`)

/** Où une question s'est jouée : « Soirée du 8 novembre, chez Hugo », « Quiz du jour du 3 novembre ». */
export function ouLaQuestion(q: QuestionDeLAnnee): string {
  return q.chez ? `Soirée du ${leJour(q.le)}, ${chezQui(q.chez)}` : `Quiz du jour du ${leJour(q.le)}`
}

/**
 * Le progrès de sa bête noire, en points : le serveur le dit en écart de parts,
 * de son premier mois à son dernier (à dix QCM au moins chacun) — 0,3 font
 * trente points. Arrondi, et seulement s'il monte : une bête noire qui recule
 * ne se le fait pas redire.
 */
export function pointsDeProgres(progres: number | null): number | null {
  if (progres === null || !Number.isFinite(progres)) return null
  const points = Math.round(progres * 100)
  return points > 0 ? points : null
}

// ——— Les catégories ———

/** L'emoji d'une catégorie : celui de son spécialiste parmi les personnalités (`shared/annee.ts`) — une seule liste. */
export function emojiDeLaCategorie(categorie: string): string {
  return PERSONNALITES.find(p => p.cle === `specialiste:${categorie}`)?.emoji ?? '📚'
}

/** « Cinéma » pour « Cinéma & séries » : le nom court, là où la place manque. */
export const nomDeLaCategorie = (categorie: string) => NOMS_COURTS[categorie] ?? categorie

/** La part de bonnes réponses d'une catégorie, en pour cent entiers. */
export const reussite = (c: { qcm: number; justes: number }) => (c.qcm > 0 ? Math.round((c.justes / c.qcm) * 100) : 0)

// ——— Les modes ———

/** Les couleurs franches de la maquette, une par mode, sur le violet du grand chiffre. */
export const COULEURS_DES_MODES: Readonly<Record<ModeDeLAnnee, string>> = {
  campagne: '#ffd36e',
  jour: '#ff8fab',
  soirees: '#ffffff',
  duels: '#9b7bff',
  cabinet: '#6ee7d8',
}

/** Ses questions mode par mode, du plus joué au moins joué, chacun sa part de la barre. */
export function repartition(a: AnneeDUnJoueur): { mode: ModeDeLAnnee; nom: string; questions: number; part: number; couleur: string }[] {
  const total = a.total.parMode.reduce((s, m) => s + m.questions, 0)
  return [...a.total.parMode]
    .filter(m => m.questions > 0)
    .sort((x, y) => y.questions - x.questions)
    .map(m => ({ mode: m.mode, nom: NOMS_DES_MODES[m.mode], questions: m.questions, part: total > 0 ? m.questions / total : 0, couleur: COULEURS_DES_MODES[m.mode] }))
}

// ——— Les mois et le calendrier ———

const MOIS_COURTS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.']
const INITIALES_DES_MOIS = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D']

/**
 * Les barres de ses soirées, mois par mois : de son premier mois joué à son
 * dernier — au moins quatre, une année de deux mois aurait deux barres
 * perdues dans la largeur. Six barres ou moins gardent leur nom de mois ; au-delà,
 * leur initiale, qui tient sous une barre étroite.
 */
export function barresDesMois(parMois: readonly number[]): { mois: string; n: number; part: number }[] {
  const joues = parMois.map((n, m) => (n > 0 ? m : -1)).filter(m => m >= 0)
  if (joues.length === 0) return []
  let de = joues[0]
  let a = joues[joues.length - 1]
  while (a - de < 3) {
    if (a < 11) a++
    else de--
  }
  const max = Math.max(...parMois)
  const court = a - de + 1 <= 6
  return Array.from({ length: a - de + 1 }, (_, k) => {
    const m = de + k
    return { mois: court ? MOIS_COURTS[m] : INITIALES_DES_MOIS[m], n: parMois[m] ?? 0, part: max > 0 ? (parMois[m] ?? 0) / max : 0 }
  })
}

const JOUR_MS = 86_400_000
const instantDe = (jour: string) => Date.UTC(Number(jour.slice(0, 4)), Number(jour.slice(5, 7)) - 1, Number(jour.slice(8, 10)))
const jourDeLInstant = (t: number) => new Date(t).toISOString().slice(0, 10)
/** 0 pour le lundi, 6 pour le dimanche. */
const rangDansLaSemaine = (t: number) => (new Date(t).getUTCDay() + 6) % 7

/** Sa plus longue suite de jours joués d'affilée : la plus récente à longueur égale. */
export function plusLongueSuite(jours: readonly string[]): Set<string> {
  const tries = [...new Set(jours)].sort()
  let meilleure: string[] = []
  let courante: string[] = []
  for (const j of tries) {
    const precedent = courante[courante.length - 1]
    courante = precedent && instantDe(j) - instantDe(precedent) === JOUR_MS ? [...courante, j] : [j]
    if (courante.length >= meilleure.length) meilleure = courante
  }
  return new Set(meilleure.length > 1 ? meilleure : [])
}

export type EtatDUnJour = 'vide' | 'joue' | 'serie' | 'avant' | 'avenir'

export interface CalendrierDeLAnnee {
  /** Les semaines, du lundi au dimanche, une colonne chacune. */
  semaines: { jour: string; etat: EtatDUnJour }[][]
  /** Le nom d'un mois sous la colonne de sa première semaine. */
  mois: { colonne: number; nom: string }[]
}

/**
 * Son quiz du jour en carte de chaleur : une colonne par semaine, de celle de
 * son premier jour joué à celle du 31 décembre — 53 au plus —, sa plus longue
 * série cerclée. Les jours d'avant son arrivée ne se dessinent pas, ceux
 * d'après aujourd'hui en pointillé.
 */
export function calendrierDe(jours: readonly string[], annee: number, aujourdhui: string): CalendrierDeLAnnee {
  const joues = new Set(jours)
  const serie = plusLongueSuite(jours)
  const premier = [...joues].sort()[0] ?? `${annee}-01-01`
  const debut = instantDe(premier) - rangDansLaSemaine(instantDe(premier)) * JOUR_MS
  const dernier = instantDe(`${annee}-12-31`)
  const fin = dernier + (6 - rangDansLaSemaine(dernier)) * JOUR_MS
  const semaines: CalendrierDeLAnnee['semaines'] = []
  /** Les mois qui commencent dans la grille, chacun à la colonne de son premier jour. */
  const debuts: { colonne: number; m: number }[] = []
  for (let t = debut, c = 0; t <= fin; t += 7 * JOUR_MS, c++) {
    const semaine: { jour: string; etat: EtatDUnJour }[] = []
    for (let k = 0; k < 7; k++) {
      const jour = jourDeLInstant(t + k * JOUR_MS)
      const etat: EtatDUnJour = jour < premier ? 'avant' : joues.has(jour) ? (serie.has(jour) ? 'serie' : 'joue') : jour > aujourdhui ? 'avenir' : 'vide'
      semaine.push({ jour, etat })
      if (jour.endsWith('-01') && jour.startsWith(String(annee))) debuts.push({ colonne: c, m: Number(jour.slice(5, 7)) - 1 })
    }
    semaines.push(semaine)
  }
  // Un nom court sous une grille de six mois ; l'initiale sous une année entière, où une colonne fait cinq pixels.
  const court = semaines.length <= 26
  const ecart = court ? 3 : 2
  // La première colonne prend le nom de son mois s'il a la place avant le suivant : « sept. » sous la semaine du 21.
  const premierMois = Number(jourDeLInstant(debut + 6 * JOUR_MS).slice(5, 7)) - 1
  if (!debuts.length || (debuts[0].colonne >= ecart && debuts[0].m !== premierMois)) debuts.unshift({ colonne: 0, m: premierMois })
  const mois: CalendrierDeLAnnee['mois'] = []
  for (const d of debuts) {
    const derniere = mois[mois.length - 1]
    if (!derniere || d.colonne - derniere.colonne >= ecart) mois.push({ colonne: d.colonne, nom: court ? MOIS_COURTS[d.m] : INITIALES_DES_MOIS[d.m] })
  }
  return { semaines, mois }
}

const JOURS_DE_LA_SEMAINE = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche']

/** « Dim. » et « 14 dimanches sur 15 » : son jour fétiche (0 = lundi). */
export function jourFetiche(f: { jour: number; fois: number; sur: number }): { court: string; phrase: string } {
  const nom = JOURS_DE_LA_SEMAINE[f.jour] ?? 'lundi'
  return { court: `${nom.slice(0, 3).replace(/^./, c => c.toUpperCase())}.`, phrase: `${pluriel(f.fois, nom)} sur ${formatNumber(f.sur)}` }
}

/** « 23 h 12 » : des minutes depuis minuit. */
export const heureEcrite = (minutes: number) => `${Math.floor(minutes / 60) % 24} h ${String(Math.round(minutes) % 60).padStart(2, '0')}`

/** Ce que son heure dit de lui, en un emoji et quelques mots qui ne disent rien de son genre. */
export function moment(minutes: number): { emoji: string; mots: string } {
  const h = Math.floor(minutes / 60) % 24
  if (h >= 21 || h < 4) return { emoji: '🦉', mots: 'à la nuit tombée' }
  if (h < 9) return { emoji: '🐓', mots: 'au saut du lit' }
  if (h < 12) return { emoji: '☀️', mots: 'dans la matinée' }
  if (h < 14) return { emoji: '☕', mots: 'à la pause de midi' }
  if (h < 18) return { emoji: '🌤️', mots: 'dans l’après-midi' }
  return { emoji: '🌆', mots: 'en fin de journée' }
}

// ——— La personnalité : sa barre, sa rareté, ses effets ———

/** De la plus courante à la plus rare : l'ordre où les effets s'ajoutent. */
export const ORDRE_DES_RARETES: readonly RareteDeLAnnee[] = ['commune', 'peucommune', 'rare', 'epique', 'legendaire', 'unique']

/** La couleur de chaque rareté — celles des gemmes de l'album : le gris, le vert, le saphir, l'améthyste, l'or ; l'irisé pour « Unique ». */
export const COULEURS_DES_RARETES: Readonly<Record<RareteDeLAnnee, string>> = {
  commune: '#c9c1b4',
  peucommune: '#5fd38d',
  rare: '#4aa8ff',
  epique: '#b77bff',
  legendaire: '#ffc247',
  unique: '#ff7ad9',
}

export type EffetDeLaRevelation = 'lueur' | 'reflet' | 'paillettes' | 'holo' | 'particules' | 'rayons' | 'confettis' | 'secousse' | 'couronne' | 'eclair'

/** Ce que chaque rareté ajoute à la précédente (le plan : de la lueur douce à « tout cela, et couronné »). */
const AJOUTS: Readonly<Record<RareteDeLAnnee, readonly EffetDeLaRevelation[]>> = {
  commune: ['lueur'],
  peucommune: ['reflet'],
  rare: ['paillettes'],
  epique: ['holo', 'particules'],
  legendaire: ['rayons', 'confettis', 'secousse'],
  unique: ['couronne', 'eclair'],
}

/** Les effets d'une rareté : les siens et ceux de toutes les plus courantes — plus on est rare, plus ça brille. */
export function effetsDe(rarete: RareteDeLAnnee | null): EffetDeLaRevelation[] {
  if (!rarete) return []
  return ORDRE_DES_RARETES.slice(0, ORDRE_DES_RARETES.indexOf(rarete) + 1).flatMap(r => AJOUTS[r])
}

/** Le plancher de `positionSurLaBarre` : sa position 0. */
const PLANCHER = 0.005

/** La part qu'une position de la barre représente — l'inverse de `positionSurLaBarre` : 1 pour tous, 0,005 au bout. */
export const partALaPosition = (position: number) => PLANCHER * Math.pow(1 / PLANCHER, Math.max(0, Math.min(1, position)))

/** Les crans de la barre, chacun à sa place sur l'échelle de `positionSurLaBarre` : 20 %, 10 %, 5 %, 2 %. */
export const CRANS_DE_LA_BARRE: readonly { rarete: RareteDeLAnnee; position: number; texte: string }[] = PALIERS_DE_RARETE.filter(p => Number.isFinite(p.sous))
  .map(p => ({ rarete: p.rarete, position: positionSurLaBarre(p.sous), texte: partEcrite(p.sous) }))
  .sort((x, y) => y.position - x.position)

/** La rareté d'une position de la barre : celle de la part qu'elle représente (les paliers de `shared/annee.ts`). */
export function rareteALaPosition(position: number): Exclude<RareteDeLAnnee, 'unique'> {
  const p = partALaPosition(position)
  return (PALIERS_DE_RARETE.find(palier => p < palier.sous) ?? PALIERS_DE_RARETE[PALIERS_DE_RARETE.length - 1]).rarete
}

/** Le dégradé de la barre, de la plus rare (à gauche) à la plus courante : chaque zone à sa couleur, fondue à ses crans. */
export function degradeDeLaBarre(): string {
  const zones: { couleur: string; de: number; a: number }[] = []
  let a = 1
  for (const cran of CRANS_DE_LA_BARRE) {
    zones.push({ couleur: COULEURS_DES_RARETES[ORDRE_DES_RARETES[zones.length]], de: cran.position, a })
    a = cran.position
  }
  zones.push({ couleur: COULEURS_DES_RARETES.legendaire, de: 0, a })
  const arrets = zones
    .reverse()
    .flatMap(z => [`${z.couleur} ${(z.de * 100 + (z.de > 0 ? 2 : 0)).toFixed(1)}%`, `${z.couleur} ${(z.a * 100 - (z.a < 1 ? 2 : 0)).toFixed(1)}%`])
  return `linear-gradient(90deg, ${arrets.join(', ')})`
}

export interface EtapeDeLaDescente {
  de: number
  a: number
  debutMs: number
  dureeMs: number
  /** La dernière : elle freine jusqu'à la part ; les autres vont d'un cran au suivant. */
  finale: boolean
}

/**
 * La descente de la barre, cran par cran : elle file jusqu'au premier cran
 * qu'elle passe, s'y arrête — le cran s'allume, la rareté d'en dessous se dit —,
 * repart, et chaque arrêt dure un peu plus que le précédent ; la dernière
 * étape freine jusqu'à la part. Un seul élan qui ralentissait au bout passait
 * les crans d'un trait et traînait ensuite deux secondes sur « 1 % » : le
 * suspense se lit à chaque palier franchi, pas dans le dernier pixel. Plus la
 * part est rare, plus il y a de crans, plus c'est long — de deux secondes pour
 * une Commune à six pour un Unique.
 */
export function planDeLaDescente(cible: number): { etapes: EtapeDeLaDescente[]; dureeMs: number } {
  const points = [1, ...CRANS_DE_LA_BARRE.map(c => c.position).filter(p => p > cible), cible]
  const etapes: EtapeDeLaDescente[] = []
  let t = 0
  for (let i = 0; i < points.length - 1; i++) {
    const de = points[i]
    const a = points[i + 1]
    const finale = i === points.length - 2
    const dureeMs = Math.round(finale ? Math.max(1500, 800 + 2400 * (de - a)) : 380 + 1400 * (de - a))
    etapes.push({ de, a, debutMs: t, dureeMs, finale })
    t += dureeMs
    // L'arrêt sur le cran passé : de plus en plus long, à mesure que la part devient rare.
    if (!finale) t += 260 + 140 * i
  }
  return { etapes, dureeMs: t }
}

/** Où en est la barre au temps `ms` de sa descente : glissée d'un cran à l'autre, freinée à la dernière étape. */
export function positionDansLaDescente(plan: { etapes: readonly EtapeDeLaDescente[] }, ms: number): number {
  for (const e of plan.etapes) {
    if (ms < e.debutMs) return e.de
    if (ms <= e.debutMs + e.dureeMs) {
      const x = (ms - e.debutMs) / e.dureeMs
      const u = e.finale ? 1 - Math.pow(1 - x, 3) : (1 - Math.cos(Math.PI * x)) / 2
      return e.de + (e.a - e.de) * u
    }
  }
  return plan.etapes[plan.etapes.length - 1]?.a ?? 1
}

/** Ce que la barre dit en descendant : la part de la position, à l'unité dès 1 %. */
export const partEnDescente = (position: number) => partEcrite(partALaPosition(position))

/** La part de ses semblables, et ce que la page en écrit une fois arrêtée : « 7 % », ou « 1 sur 12 » quand il est seul. */
export function verdictDe(p: AnneeDUnJoueur['personnalite']): { part: number; position: number; chiffre: string; phrase: string } | null {
  if (!p.rarete || p.sur <= 0) return null
  const part = Math.max(1, p.ont) / p.sur
  if (p.rarete === 'unique') return { part, position: positionSurLaBarre(part), chiffre: `1 sur ${formatNumber(p.sur)}`, phrase: `Personne d’autre que toi, parmi les ${formatNumber(p.sur)} joueurs de l’année.` }
  const debut: Record<Exclude<RareteDeLAnnee, 'unique'>, string> = {
    commune: 'En bonne compagnie',
    peucommune: 'Pas si courant',
    rare: 'Une rareté',
    epique: 'Une perle',
    legendaire: 'Presque introuvable',
  }
  return { part, position: positionSurLaBarre(part), chiffre: partEcrite(part), phrase: espacesFines(`${debut[p.rarete]} : ${formatNumber(p.ont)} joueurs sur ${formatNumber(p.sur)} ont cette personnalité.`) }
}

export const nomDeLaRarete = (r: RareteDeLAnnee) => NOM_DE_LA_RARETE[r]

// ——— L'affiche ———

export interface ChiffreDeLAffiche {
  titre: string
  valeur: string
  sous: string
}

/**
 * Les chiffres de l'affiche et du récap : six au plus, ceux qu'il a, dans
 * l'ordre où on les raconte — ses questions, ses soirées, sa série, son
 * réflexe, sa catégorie reine, son adversaire.
 */
export function chiffresDeLAffiche(a: AnneeDUnJoueur): ChiffreDeLAffiche[] {
  const c: ChiffreDeLAffiche[] = []
  if (a.total.questions > 0) {
    const top = a.total.plusQue !== null && a.total.plusQue >= 0.5 ? `top ${partEcrite(Math.max(0.01, 1 - a.total.plusQue))}` : 'répondues'
    c.push({ titre: 'Questions', valeur: formatNumber(a.total.questions), sous: top })
  }
  if (a.soirees) c.push({ titre: 'Soirées', valeur: formatNumber(a.soirees.nombre), sous: a.soirees.podiums > 0 ? pluriel(a.soirees.podiums, 'podium') : pluriel(a.soirees.quizGagnes, 'quiz gagné', 'quiz gagnés') })
  if (a.calendrier && a.calendrier.serie > 1) c.push({ titre: 'Série', valeur: pluriel(a.calendrier.serie, 'jour'), sous: 'quiz du jour' })
  if (a.reflexe) c.push({ titre: 'Réflexe', valeur: secondesDuRecord(a.reflexe.record.ms), sous: 'record' })
  if (a.categories?.reine) c.push({ titre: 'Catégorie reine', valeur: `${emojiDeLaCategorie(a.categories.reine.categorie)} ${nomDeLaCategorie(a.categories.reine.categorie)}`, sous: `${reussite(a.categories.reine)} %` })
  if (a.rival) c.push({ titre: 'Adversaire', valeur: a.rival.adversaire.nom, sous: `${formatNumber(a.rival.victoires)} – ${formatNumber(a.rival.defaites)}` })
  else if (a.duels && a.duels.nombre > 0) c.push({ titre: 'Duels', valeur: formatNumber(a.duels.nombre), sous: pluriel(a.duels.victoires, 'victoire') })
  if (c.length < 6) c.push({ titre: 'Jours joués', valeur: formatNumber(a.ouverture.joursActifs), sous: `depuis le ${leJour(a.ouverture.depuis)}` })
  if (c.length < 6 && a.collection) c.push({ titre: 'Collection', valeur: pluriel(a.collection.avatars, 'avatar'), sous: pluriel(a.collection.legendaires.length, 'légendaire') })
  return c.slice(0, 6)
}

// ——— Le deuxième lot : la base, les niches, Kaamelott, le jumeau, les records ———

/** La part de la base qu'il a vue, de 0 à 1. */
export const partVue = (b: { questions: number; vues: number }) => (b.questions > 0 ? Math.max(0, Math.min(1, b.vues / b.questions)) : 0)

/**
 * Sa part des réponses de tous, dite en fréquence : « 1,3 % » ne se voit pas, « une sur 76 » si. Arrondie à l'entier ;
 * à une sur une, « toutes » — un serveur où il joue seul.
 */
export function uneSur(siennes: number, deTous: number): string | null {
  if (siennes <= 0 || deTous <= 0) return null
  const n = Math.round(deTous / siennes)
  // Insécable : « une sur » laissait son « 76 » seul à la ligne.
  return n <= 1 ? 'toutes' : `une sur ${formatNumber(n)}`
}

/** Une réussite en pour cent entiers, de ses bonnes réponses sur ses questions. */
export const pourCent = (justes: number, sur: number) => (sur > 0 ? Math.round((justes / sur) * 100) : 0)

/**
 * Un emoji par marche de l'échelle de Kaamelott, rangé par rang (`ECHELLE_DE_KAAMELOTT[rang]`, même ordre — une marche
 * de plus en prend un ici, `annee-ecran.test.ts` compte) : un repère à nous, d'avant Unicode 13, tiré de sa phrase —
 * aucune image de la série, protégée. L'arc du conquérant, la spirale d'une logique à soi, l'épi des champs, la
 * pousse, la cuisse, le mage, la fleur, le haut-de-forme, l'escrimeur, la chouette, le renard, les épées, la couronne.
 */
export const EMOJIS_DE_KAAMELOTT: readonly string[] = ['🏹', '🌀', '🌾', '🌱', '🍗', '🧙', '🌸', '🎩', '🤺', '🦉', '🦊', '⚔️', '👑']

/**
 * La montée du repère sur l'échelle, de la première marche à la sienne : un pas par marche, chacun un peu plus long
 * que le précédent — le suspense est au dernier. Les instants de chaque pas, en millisecondes depuis le départ ; trois
 * secondes pour Arthur, à la treizième marche, rien pour la première.
 */
export function planDeLaMontee(rang: number): number[] {
  const instants: number[] = []
  let t = 0
  for (let k = 1; k <= rang; k++) {
    t += Math.round(120 * Math.pow(1.13, k - 1))
    instants.push(t)
  }
  return instants
}

/** Le temps de lire l'échelle avant que le repère ne parte, puis celui qu'il marque sur sa marche avant le portrait. */
export const AVANT_LA_MONTEE_MS = 900
export const AVANT_LE_PORTRAIT_MS = 650
/** Le personnage paru, le temps de lire son nom et sa phrase avant que l'écran ne tourne seul. */
export const POUR_LIRE_LE_PERSONNAGE_MS = 5000

/** Sa marche, bornée à l'échelle : un rang d'une échelle plus longue (une page d'avant, un serveur d'après) tient au sommet. */
export const marcheDe = (rang: number) => Math.max(0, Math.min(ECHELLE_DE_KAAMELOTT.length - 1, Math.round(Number.isFinite(rang) ? rang : 0)))

/** L'instant où le personnage paraît, depuis l'entrée de l'écran. */
export function arriveeDuPersonnage(rang: number): number {
  const plan = planDeLaMontee(marcheDe(rang))
  return AVANT_LA_MONTEE_MS + (plan[plan.length - 1] ?? 0) + AVANT_LE_PORTRAIT_MS
}

/**
 * Le temps qu'un écran reste avant d'avancer seul : le temps commun, sauf Kaamelott, qui attend que son personnage ait
 * paru et se soit lu — Arthur arrivait à sept secondes de huit, et l'écran tournait sous les yeux.
 */
export function dureeDeLEcran(cle: CleDEcran, a: AnneeDUnJoueur, commune: number): number {
  if (cle === 'kaamelott' && a.kaamelott) return Math.max(commune, arriveeDuPersonnage(a.kaamelott.rang) + POUR_LIRE_LE_PERSONNAGE_MS)
  return commune
}

type CategorieDuJumeau = { categorie: string; toi: number; lui: number }

/**
 * Ce que deux savoirs ont en commun : leurs forces — les catégories où le moins bon des deux réussit le mieux —, et
 * leurs terrains à conquérir — celles où le meilleur des deux réussit le moins. Deux de chaque au plus, jamais la même
 * des deux côtés ; une seule de chaque sous quatre catégories, qu'elles ne se recouvrent pas.
 */
export function forcesEtFaiblesses(categories: readonly CategorieDuJumeau[]): { forces: string[]; faiblesses: string[] } {
  const combien = categories.length >= 4 ? 2 : 1
  const forces = [...categories]
    .sort((a, b) => Math.min(b.toi, b.lui) - Math.min(a.toi, a.lui))
    .slice(0, combien)
    .map(c => c.categorie)
  const faiblesses = [...categories]
    .filter(c => !forces.includes(c.categorie))
    .sort((a, b) => Math.max(a.toi, a.lui) - Math.max(b.toi, b.lui))
    .slice(0, categories.length >= 2 ? combien : 0)
    .map(c => c.categorie)
  return { forces, faiblesses }
}

/**
 * Les catégories que l'écran du jumeau montre : toutes jusqu'à six ; au-delà, ses trois plus fortes et ses trois plus
 * faibles — le serveur les range de sa plus forte à sa plus faible —, le milieu tu : six rangées tiennent en 360 × 640.
 */
export function categoriesDuJumeau<T>(categories: readonly T[]): { montrees: T[]; tues: number } {
  if (categories.length <= 6) return { montrees: [...categories], tues: 0 }
  return { montrees: [...categories.slice(0, 3), ...categories.slice(-3)], tues: categories.length - 6 }
}

export type CleDeRecord = 'riche' | 'depensier' | 'eclats'

/** Les trois records, chacun son emoji, son nom — des choses, pas des gens : « la plus grosse cagnotte » ne dit le genre de personne — et sa valeur dite. */
export const RECORDS: readonly { cle: CleDeRecord; emoji: string; titre: string; valeur: (n: number) => string }[] = [
  { cle: 'riche', emoji: '💰', titre: 'La plus grosse cagnotte', valeur: n => pluriel(n, 'confetti') },
  { cle: 'depensier', emoji: '🛍️', titre: 'Les plus grosses dépenses', valeur: n => pluriel(n, 'confetti dépensé', 'confettis dépensés') },
  { cle: 'eclats', emoji: '💎', titre: 'Le plus d’Éclats', valeur: n => pluriel(n, 'Éclat') },
]

/** Sa place à lui sous un record : « C'est toi ! », « Toi : 12ᵉ sur 87 », ou pas encore au tableau. */
export function saPlace(r: { toi: boolean; rang: number | null; sur: number }): string {
  // `espacesFines` : le « ! » et le « : » ne passent jamais seuls à la ligne, sur une carte étroite.
  if (r.toi) return espacesFines('C’est toi !')
  return espacesFines(r.rang ? `Toi : ${rangEcrit(r.rang)} sur ${formatNumber(r.sur)}` : 'Toi : pas encore au tableau')
}
