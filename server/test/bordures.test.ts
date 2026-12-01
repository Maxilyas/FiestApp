// Les bordures de ligue (le souhait du propriétaire du 12 octobre 2026, sur
// la maquette des alliages : « Go pour implémenter ça ») : chaque ligue
// atteinte en duel ouvre sa bordure autour de l'avatar, chaque duel gagné
// dans la ligue ou plus haut en sertit un cran, douze la sertissent. Rien ne
// se tient à côté : les crans se relisent dans le journal des duels, seul le
// choix s'enregistre.
//
// Son dessin, depuis le 17 novembre 2026 (la planche de trois pistes,
// `retours/2026-11-17/bordures/`, « Mets en place tes recommandations ») :
// une parure — un fil toujours entier, l'insigne de la ligue en bas, un brin
// de feuilles par cran, du bas vers le haut des deux côtés —, au métal de sa
// ligue. Le bandeau cranté d'avant prenait le métal de la finition et
// dessinait en pointillé ce qui restait à gagner : quatorze bordures sur
// dix-neuf, en production, étaient un coin de métal sur une roue fantôme.
//
// « Ou plus haut » depuis le 10 novembre 2026 (le propriétaire : « une
// victoire compte aussi pour les ligues d'en dessous ») : comptée dans sa
// seule ligue, une victoire laissait le bronze et l'argent à six crans sur
// douze pour tout le monde — cent points, dix-sept par victoire, et gardées,
// on n'y revient pas.
//
// Ce qui sort d'un médaillon passe par-dessus elle (« je veux garder ce truc
// pour les avatars ») ; la lumière des finitions 15, 20 et 25 garde son
// atmosphère et lui laisse ses anneaux ; un Divin la porte depuis le
// 22 novembre 2026, sa gloire derrière elle.
// Chaque test échouait avant.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import Database from 'better-sqlite3'
import { ADMIN, baseDEssai, connexionAnimateur, demarrer, ecranCommun, ecrire, inscrireProfil, instantane, invite, type Banc, type Invite } from './banc'
import { CATEGORIES } from '../../shared/categories'
import { VIES, semaineDe } from '../../shared/campagne'
import { jourDe } from '../../shared/jour'
import { AUCUNE_BORDURE, CRANS_D_UNE_BORDURE, bordurePortee, choixDeBordure, coteDuScore, ligueDe, ouSeGagnentSesCrans, releverLesDuels, type BordureDeLigue, type DuelJoue } from '../../shared/duels'
import { xpDuNiveau } from '../../shared/profil'
import { ProfileStore } from '../src/auth/profiles'

ProfileStore.tirageEclat = () => false

// Un mardi : la semaine a de quoi se jouer.
const DEBUT = Date.UTC(2026, 9, 6, 8, 0)
const BASE = baseDEssai(12 * CATEGORIES.length, { categories: [...CATEGORIES] })
const semaine = (t: number) => semaineDe(jourDe(t))

const url = (fichier: string) => new URL(`../../client/src/${fichier}`, import.meta.url).href
const CSS = readFileSync(new URL('../../client/src/styles.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')

/**
 * Un duel classé fini, tel que le journal le relit : ses bonnes réponses, celles d'en face — contre quelqu'un, classé
 * à la cote de ce score. Au dé, à chances égales depuis le 16 octobre 2026, un gros score battu ne rapporte pas plus
 * qu'un petit (`duels-de.test.ts`).
 */
const duel = (i: number, justes: number, sesJustes: number): DuelJoue => ({
  serie: `s${String(i).padStart(3, '0')}`,
  justes,
  sesJustes,
  finiLe: DEBUT + i * 60_000,
  coteAdverse: coteDuScore(sesJustes),
})

/** Dix victoires contre des joueurs à 1400 — quinze bonnes réponses : quatre en bronze, quatre en argent, deux en or — une cote de 1 241. */
const DIX_VICTOIRES = [...Array(10)].map((_, i) => duel(i, 16, 15))

/**
 * Quatorze victoires au dé, écrites au journal de qui les a jouées, finies ces dernières heures : à chances égales,
 * dix-sept points chacune sous l'Or, treize dès l'Or — six en bronze, six en argent, deux en or, une cote de 1 230.
 */
const VICTOIRES_AU_DE = 14
const victoiresAuJournal = (banc: Banc, profileId: string) => {
  for (let i = 0; i < VICTOIRES_AU_DE; i++) duelAuJournal(banc, profileId, 16, 15, DEBUT - (VICTOIRES_AU_DE - i) * 3_600_000)
}
/** Ce qu'elles sertissent : chacune compte pour sa ligue et celles d'en dessous — les quatorze en bronze, huit dès l'argent, deux en or. */
const BORDURES_DU_DE: BordureDeLigue[] = [
  { ligue: 'bronze', crans: 12 },
  { ligue: 'argent', crans: 8 },
  { ligue: 'or', crans: 2 },
]

/** Un duel au dé, tel que le journal le relit : sans cote figée en face — à chances égales, sur la cote qu'on voit. */
const auDe = (i: number, justes: number, sesJustes: number): DuelJoue => ({ serie: `s${String(i).padStart(3, '0')}`, justes, sesJustes, finiLe: DEBUT + i * 60_000 })

const cransDe = (duels: DuelJoue[]) => Object.fromEntries(releverLesDuels(duels, semaine).bordures.map(b => [b.ligue, b.crans]))

// ── 1. Les crans se relisent dans le journal ──────────────────────────────

test('un duel gagné sertit un cran de sa ligue et de celles d’en dessous ; rien ne se reprend en redescendant', () => {
  // Aucun duel : aucune bordure — l'absence, pas une bordure de bronze.
  assert.deepEqual(releverLesDuels([], semaine).bordures, [])
  // Chaque victoire compte dans la ligue de sa cote avant le duel — quatre en bronze, quatre en argent, deux en or — et
  // dans celles d'en dessous ; atteindre l'or ouvre sa bordure.
  const dix = releverLesDuels(DIX_VICTOIRES, semaine)
  assert.equal(dix.cote, 1241)
  assert.deepEqual(dix.bordures, [
    { ligue: 'bronze', crans: 10 },
    { ligue: 'argent', crans: 6 },
    { ligue: 'or', crans: 2 },
  ])
  // Une défaite, une égalité ne sertissent rien — mais le premier duel ouvre la bordure de sa ligue.
  assert.deepEqual(releverLesDuels([duel(0, 3, 14), duel(1, 8, 8)], semaine).bordures, [{ ligue: 'bronze', crans: 0 }])
  // Monté en diamant, redescendre en platine ne reprend ni le diamant ni ses crans ; une victoire en platine sertit
  // la platine, jamais le diamant : un cran ne monte pas. (L'argent, l'or et la platine, une fois atteints, ne se
  // perdent plus — la platine depuis le 17 octobre 2026 : c'est du diamant qu'on redescend.)
  const montee = [...DIX_VICTOIRES, ...Array.from({ length: 10 }, (_, k) => duel(10 + k, 21, 20))]
  const chute = [...montee, ...[20, 21, 22, 23].map(i => duel(i, 1, 9))]
  const apres = releverLesDuels(chute, semaine)
  assert.ok(apres.cote >= 1300 && apres.cote < 1400, `redescendu en platine (${apres.cote})`)
  assert.deepEqual(apres.bordures.find(b => b.ligue === 'diamant'), { ligue: 'diamant', crans: 2 })
  // Cinq victoires en platine, et les deux du diamant, qui comptent pour elle.
  assert.deepEqual(apres.bordures.find(b => b.ligue === 'platine'), { ligue: 'platine', crans: 7 })
  const relevee = releverLesDuels([...chute, duel(24, 16, 15)], semaine)
  assert.deepEqual(relevee.bordures.find(b => b.ligue === 'platine'), { ligue: 'platine', crans: 8 })
  assert.deepEqual(relevee.bordures.find(b => b.ligue === 'diamant'), { ligue: 'diamant', crans: 2 })
  // Douze crans au plus : treize victoires en bronze la sertissent, sans rien de plus.
  const treize = releverLesDuels([...Array(13)].map((_, i) => duel(i, 3, 0)), semaine)
  assert.deepEqual(treize.bordures, [{ ligue: 'bronze', crans: CRANS_D_UNE_BORDURE }])
})

test('une ligue gardée se sertit d’en haut : le bronze et l’argent, qu’on traverse en six victoires, ne restent plus à six crans', () => {
  // Rien que des victoires au dé : dix-sept points chacune sous l'Or, la sixième fait quitter le bronze — pour
  // toujours, l'argent se garde. Comptées dans leur seule ligue, la bordure du bronze s'arrêtait là, à six crans sur douze.
  const victoires = (n: number) => [...Array(n)].map((_, i) => auDe(i, 9, 8))
  assert.deepEqual(cransDe(victoires(6)), { bronze: 6, argent: 0 })
  // Les suivantes se jouent en argent, puis en or : elles comptent aussi pour le bronze, qui se sertit à la douzième.
  assert.deepEqual(cransDe(victoires(11)), { bronze: 11, argent: 5 })
  assert.deepEqual(cransDe(victoires(12)), { bronze: 12, argent: 6, or: 0 })
  assert.deepEqual(cransDe(victoires(14)), { bronze: 12, argent: 8, or: 2 })
  // L'argent se finit en or : douze victoires dès l'argent — la dix-huitième de toutes.
  assert.deepEqual(cransDe(victoires(18)), { bronze: 12, argent: 12, or: 6 })
  // Une défaite ou une égalité en or ne sertit rien, ni chez elle ni plus bas.
  assert.deepEqual(cransDe([...victoires(14), auDe(14, 3, 9), auDe(15, 8, 8)]), { bronze: 12, argent: 8, or: 2 })

  // Les crans ne font que monter, duel après duel, et chaque bordure a au moins les victoires de sa ligue : la
  // règle n'a rien repris à personne. Une carrière au hasard, toujours la même — quatre cents duels au dé.
  let graine = 20261110
  const hasard = () => (graine = (graine * 1103515245 + 12345) % 2147483648) / 2147483648
  const carriere = [...Array(400)].map((_, i) => (hasard() < 0.45 ? auDe(i, 9, 8) : auDe(i, 3, 9)))
  let avant: Record<string, number> = {}
  for (let n = 1; n <= carriere.length; n++) {
    const crans = cransDe(carriere.slice(0, n))
    for (const [ligue, c] of Object.entries(avant)) assert.ok(crans[ligue] >= c, `au duel ${n}, ${ligue} redescend de ${c} à ${crans[ligue]}`)
    avant = crans
  }
  // Au bout, les ligues gardées sont serties ; chaque bordure tient les victoires de sa ligue et de plus haut.
  const releve = releverLesDuels(carriere, semaine)
  const jouees = new Map<string, number>()
  let cote = 1000
  for (const d of carriere) {
    const e = releve.ecarts.get(d.serie)!
    assert.equal(e.avant, cote)
    if (d.justes > d.sesJustes) jouees.set(ligueDe(cote).cle, (jouees.get(ligueDe(cote).cle) ?? 0) + 1)
    cote += e.ecart
  }
  let dePlusHaut = 0
  for (const b of [...releve.bordures].reverse()) {
    dePlusHaut += jouees.get(b.ligue) ?? 0
    assert.equal(b.crans, Math.min(CRANS_D_UNE_BORDURE, dePlusHaut), `${b.ligue} : ses victoires et celles de plus haut`)
  }
  for (const ligue of ['bronze', 'argent', 'or']) assert.equal(avant[ligue], CRANS_D_UNE_BORDURE, `${ligue} sertie`)

  // Ce que la loge et les albums en disent, des mêmes mots : « ou plus haut », sauf tout en haut.
  assert.equal(ouSeGagnentSesCrans('bronze'), 'en ligue de bronze ou plus haut')
  assert.equal(ouSeGagnentSesCrans('or'), 'en ligue d’or ou plus haut')
  assert.equal(ouSeGagnentSesCrans('maitre'), 'en ligue des maîtres')
})

test('la bordure portée : auto, la plus haute qui a un cran ; une ligue choisie, même vide ; aucune', () => {
  const bordures: BordureDeLigue[] = [
    { ligue: 'bronze', crans: 12 },
    { ligue: 'argent', crans: 4 },
    { ligue: 'or', crans: 0 },
  ]
  // Auto : la plus haute qui a un cran — l'or, encore vide, attend sa première victoire.
  assert.deepEqual(bordurePortee('auto', bordures), { ligue: 'argent', crans: 4 })
  assert.deepEqual(bordurePortee(null, bordures), { ligue: 'argent', crans: 4 })
  // Choisie : elle, même vide — il la montre s'il le veut.
  assert.deepEqual(bordurePortee('or', bordures), { ligue: 'or', crans: 0 })
  assert.deepEqual(bordurePortee('bronze', bordures), { ligue: 'bronze', crans: 12 })
  assert.equal(bordurePortee(AUCUNE_BORDURE, bordures), null)
  // Une ligue qu'il n'a pas atteinte — une page d'avant, une règle changée — se lit auto.
  assert.deepEqual(bordurePortee('maitre', bordures), { ligue: 'argent', crans: 4 })
  // Sans duel, ou sans un cran nulle part : rien d'office.
  assert.equal(bordurePortee('auto', undefined), null)
  assert.equal(bordurePortee('auto', []), null)
  assert.equal(bordurePortee('auto', [{ ligue: 'bronze', crans: 0 }]), null)
  // Ce qui n'est pas un choix vaut auto.
  for (const brut of ['arc-en-ciel', 42, null, undefined, '']) assert.equal(choixDeBordure(brut), 'auto', String(brut))
  assert.equal(choixDeBordure(AUCUNE_BORDURE), AUCUNE_BORDURE)
  assert.equal(choixDeBordure('maitre'), 'maitre')
})

// ── 2. Le dessin : une parure qui pousse, au métal de sa ligue ────────────

interface Dessins {
  ANGLES: readonly number[]
  svgDuCadre(ligue: string, crans: number): string
  svgDeLaSilhouette(ligue: string, crans: number): string | null
  dessinDeBordure(ligue: string, crans: number): { cadre: string; silhouette: string | null }
}

const LES_LIGUES = ['bronze', 'argent', 'or', 'platine', 'diamant', 'maitre']

test('chaque cran est une victoire : un brin de feuilles de plus, un bourgeon de moins ; sertie, elle s’illumine', async () => {
  const d: Dessins = await import(url('components/dessinDesBordures.ts'))
  // Un cran à gagner est un bourgeon sur le fil, un cran gagné un brin de deux feuilles et sa pierre : jamais un
  // pointillé — quatorze bordures sur dix-neuf, en production, étaient une roue fantôme.
  const bourgeons = (svg: string) => (svg.match(/<path d="([^"]*)" fill="url\(#s\)" stroke="[^"]*" stroke-width="\.45"\/>/)?.[1].match(/M/g) ?? []).length
  const feuilles = (svg: string) => (svg.match(/fill="url\(#m\)" stroke="[^"]*" stroke-width="0\.5" stroke-linejoin="round"\/>/g) ?? []).length
  for (const n of [0, 1, 2, 7, 11, 12]) {
    const svg = d.svgDuCadre('or', n)
    assert.equal(bourgeons(svg), 12 - n, `${n} crans : ses bourgeons`)
    assert.equal(feuilles(svg), n, `${n} crans : ses brins`)
    assert.doesNotMatch(svg, /stroke-dasharray/, `${n} crans : aucun pointillé`)
  }
  // Le fil est toujours entier, de 59,8 à 62,6 : sans un duel gagné, la bordure est déjà un cadre, et son insigne dit la ligue.
  for (const ligue of LES_LIGUES) assert.match(d.svgDuCadre(ligue, 0), /^<svg[^>]*><defs>.*<\/defs><g[^>]*>.*<\/g><path d="M37\.4 100a62\.6 62\.6[^"]*M40\.2 100a59\.8 59\.8[^"]*" fill-rule="evenodd" fill="url\(#m\)"/, ligue)
  assert.ok(new Set(LES_LIGUES.map(l => d.svgDuCadre(l, 0))).size === LES_LIGUES.length, 'six insignes, six métaux')
  // Sa lueur ne s'allume que sertie.
  assert.doesNotMatch(d.svgDuCadre('argent', 11), /stroke-width="7" opacity="\.5" filter="url\(#b\)"/)
  assert.match(d.svgDuCadre('argent', 12), /stroke-width="7" opacity="\.5" filter="url\(#b\)"/)
  // Hors de ses bornes, un compte se ramène à ce qui se dessine.
  assert.equal(d.svgDuCadre('or', 40), d.svgDuCadre('or', 12))
  assert.equal(d.svgDuCadre('or', -3), d.svgDuCadre('or', 0))
  // Rien au milieu : l'emoji garde son halo, le médaillon son cercle.
  for (const ligue of LES_LIGUES) assert.doesNotMatch(d.svgDuCadre(ligue, 12), /<circle cx="100" cy="100" r="(5\d|[1-4]\d)(\.\d+)?" fill="(?!none)/, ligue)
  // Une image par ligue et par nombre de crans, faite une fois pour la page.
  assert.equal(d.dessinDeBordure('or', 7), d.dessinDeBordure('or', 7))
  assert.match(d.dessinDeBordure('or', 7).cadre, /^data:image\/svg\+xml,/)
})

test('les crans montent du bas, des deux côtés à la fois : à chaque victoire, la bordure reste symétrique', async () => {
  const d: Dessins = await import(url('components/dessinDesBordures.ts'))
  // Douze places, toutes différentes, une tous les trente degrés.
  assert.equal(d.ANGLES.length, 12)
  assert.deepEqual([...d.ANGLES].sort((a, b) => a - b), [15, 45, 75, 105, 135, 165, 195, 225, 255, 285, 315, 345])
  // Chaque paire se fait face, de part et d'autre de la verticale : la droite d'abord, sa jumelle ensuite.
  for (let i = 0; i < 12; i += 2) assert.equal(d.ANGLES[i] + d.ANGLES[i + 1], 360, `les crans ${i + 1} et ${i + 2}`)
  // Du bas (180°) vers le haut : sertis depuis midi dans le sens des aiguilles d'une montre, les premiers faisaient un
  // coin de travers, et ce qui sort d'un médaillon couvrait le haut.
  const duBas = d.ANGLES.filter((_, i) => i % 2 === 0).map(a => 180 - a)
  assert.deepEqual(duBas, [...duBas].sort((a, b) => a - b))
  assert.equal(d.ANGLES[0], 165)
})

test('le métal est celui de la ligue, quelle que soit la finition — et l’éclat ne suit que le métal', async () => {
  const d: Dessins = await import(url('components/dessinDesBordures.ts'))
  const { METAUX } = await import(url('components/metaux.ts'))
  // Le bronze est de bronze, l'or des maîtres autour de leur émail noir : la finition n'entre plus dans le dessin.
  for (const ligue of LES_LIGUES) {
    const metal = METAUX[ligue === 'maitre' ? 'or' : ligue]
    assert.ok(d.svgDuCadre(ligue, 12).includes(`stop-color="${metal.m[1]}"`), `${ligue} : son métal`)
  }
  assert.equal(d.svgDuCadre.length, 2, 'ni finition, ni alliage')
  // Aucune couleur d'une finition irisée : en Holo, Prisme ou Aurore, le bandeau d'avant faisait un arc-en-ciel pastel.
  for (const finition of ['holo', 'prisme', 'aurore']) for (const c of METAUX[finition].m) assert.ok(!d.svgDuCadre('bronze', 12).includes(c), `${finition} ${c}`)
  // L'éclat qui fait le tour : l'argent et le diamant, comme avant, et les maîtres à la place de leurs rayons. Sa
  // silhouette est le métal seul — ni ombre ni lueur : il ne passe pas entre les feuilles.
  for (const ligue of ['bronze', 'or', 'platine']) assert.equal(d.svgDeLaSilhouette(ligue, 12), null, ligue)
  for (const ligue of ['argent', 'diamant', 'maitre']) {
    const silhouette = d.svgDeLaSilhouette(ligue, 12)!
    assert.doesNotMatch(silhouette, /filter="url\(#[bo]\)"/, `${ligue} : ni ombre ni lueur`)
    assert.equal(d.dessinDeBordure(ligue, 12).silhouette, `data:image/svg+xml,${encodeURIComponent(silhouette)}`)
  }
  assert.equal(d.dessinDeBordure('or', 12).silhouette, null)
})

// ── 3. Autour de l'avatar ─────────────────────────────────────────────────

/** Ce que le test lit du module des dessins — écrit à la main, comme `medaillons.test.ts`. */
interface Medaillons {
  sortesDesAvatars(avatars: readonly { legendaire?: string | null; finition?: string | null; bordure?: unknown }[]): string[]
}

/** Un avatar du client, rendu en HTML — la même recette que `lumieres.test.ts`. */
async function avatar(props: object): Promise<string> {
  Object.assign(globalThis, { React: (await import('react')).default })
  const { Avatar } = await import(url('components/Avatar.tsx'))
  const { renderToStaticMarkup } = await import('react-dom/server')
  const React = (await import('react')).default
  return renderToStaticMarkup(React.createElement(Avatar, { avatar: '🦊', ...props }))
}

const OR_3 = { ligue: 'or', crans: 3 }

test('la bordure vient avec son fichier, derrière l’avatar ; ce qui sort d’un médaillon passe par-dessus ; un Divin la porte, sa gloire derrière elle', async () => {
  const m: Medaillons = await import(url('components/medaillons.ts'))
  // Une page où personne n'en porte ne la télécharge pas ; un Divin bordé la fait venir comme un autre.
  assert.deepEqual(m.sortesDesAvatars([{ finition: 'or' }, {}]), [])
  assert.deepEqual(m.sortesDesAvatars([{ finition: 'or', bordure: OR_3 }]), ['bordure'])
  assert.deepEqual(m.sortesDesAvatars([{ legendaire: 'dv:lotus', bordure: OR_3 }]), ['divin', 'bordure'])
  assert.deepEqual(m.sortesDesAvatars([{ legendaire: 'dv:lotus' }]), ['divin'])
  // En l'attendant, l'avatar d'avant : rien autour.
  assert.doesNotMatch(await avatar({ finition: 'or', bordure: OR_3 }), /class="bo |av-bordure/)

  for (const f of ['Bordure', 'Lumiere', 'Legendaire', 'Divin']) await import(url(`components/${f}.tsx`))
  const emoji = await avatar({ finition: 'or', bordure: OR_3 })
  assert.match(emoji, /class="av av-or av-bordure"/)
  // Derrière l'emoji : posée avant lui, qui passe au-dessus (`.av-emoji`).
  assert.ok(emoji.indexOf('class="bo bo-or"') >= 0 && emoji.indexOf('class="bo bo-or"') < emoji.indexOf('class="av-emoji"'))
  // Muette : l'oreille entend l'avatar, pas ses crans.
  assert.match(emoji, /<span class="bo bo-or" aria-hidden="true">/)
  assert.doesNotMatch(emoji, /<img(?![^>]*alt="")/, 'chaque image est décorative')
  // Sertie, elle le dit à sa classe. Aux maîtres, à l'argent et au diamant, son éclat : un calque découpé à la forme
  // de son métal, et dedans le pinceau de lumière qui tourne — le masque, lui, ne tourne pas.
  const maitre = await avatar({ finition: 'or', bordure: { ligue: 'maitre', crans: 12 } })
  assert.match(maitre, /class="bo bo-maitre bo-sertie" aria-hidden="true"><img class="bo-cadre"[^>]*\/><i class="bo-reflet" style="[^"]*mask-image:url\(&quot;data:image\/svg\+xml,[^"]*&quot;\)"><i><\/i><\/i><\/span>/)
  assert.doesNotMatch(emoji, /bo-reflet/, 'l’or n’a pas d’éclat')
  // Le métal est celui de la ligue : la même bordure sous toutes les finitions.
  const cadreDe = (html: string) => html.match(/class="bo-cadre" src="([^"]*)"/)?.[1]
  assert.ok(cadreDe(emoji))
  assert.equal(cadreDe(await avatar({ finition: 'holo', bordure: OR_3 })), cadreDe(emoji))
  // Le Phénix éclaté sort de son cadre par-dessus la bordure : son débord vit dans l'avatar, posé après elle.
  const phenix = await avatar({ legendaire: 'lg:phenix', finition: 'or', eclat: true, bordure: { ligue: 'or', crans: 12 } })
  assert.match(phenix, /lg-debord/)
  assert.ok(phenix.indexOf('class="bo bo-or bo-sertie"') < phenix.indexOf('lg-debord'))
  // Un Divin la porte, en gloire (le 22 novembre 2026) : ses rayons posés avant elle — elle passe devant, ils en
  // sortent entre ses feuilles —, à sa lumière, puis le bijou par-dessus son fil.
  const divin = await avatar({ legendaire: 'dv:lotus', bordure: { ligue: 'maitre', crans: 12 } })
  assert.match(divin, /class="av av-divin av-bordure"/)
  const [gloire, cadre, bijou] = ['class="dv-gloire"', 'class="bo bo-maitre bo-sertie"', 'class="av-emoji"'].map(c => divin.indexOf(c))
  assert.ok(gloire >= 0 && gloire < cadre && cadre < bijou, 'la gloire, la bordure, le bijou — dans cet ordre')
  assert.match(divin, /<span class="dv-gloire" style="--dv-rvb:255, 176, 204;--dv-rvb-clair:[\d, ]+" aria-hidden="true"><span class="dv-rayons"><\/span><span class="dv-rayons dv-rayons-2"><\/span><\/span>/)
  // Sans bordure, il reste comme avant : ses rayons dans son bijou, pas de gloire.
  assert.doesNotMatch(await avatar({ legendaire: 'dv:lotus' }), /dv-gloire|av-bordure/)
  // Sous la lumière d'une finition, sa gloire reste (le 1er décembre 2026 — la lumière en prenait la place) : dans la
  // lumière, puis la bordure devant elle, puis le bijou ; ce que la lumière pose devant lui vient après.
  const eclaire = await avatar({ legendaire: 'dv:lotus', finition: 'constellation', bordure: { ligue: 'maitre', crans: 12 } })
  assert.match(eclaire, /class="av av-divin av-lumiere av-bordure"/)
  const [arriere, gloireEclairee, cadreEclaire, bijouEclaire, avant] = ['class="lu lu-arriere"', 'class="dv-gloire"', 'class="bo bo-maitre bo-sertie"', 'class="av-emoji"', 'class="lu lu-avant"'].map(c => eclaire.indexOf(c))
  assert.ok(arriere >= 0 && arriere < gloireEclairee && gloireEclairee < cadreEclaire && cadreEclaire < bijouEclaire && bijouEclaire < avant, 'la lumière derrière, la gloire, la bordure, le bijou, la lumière devant')
})

test('un Divin bordé : ses rayons sortent du bijou, qui grandit dans son fil ; dans une liste, ni gloire ni rayons', () => {
  const regle = (sel: string) => CSS.match(new RegExp(`(?:^|[},])\\s*${sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*(?:,[^{]*)?\\{([^}]*)\\}`))?.[1]
  // Les rayons du bijou passeraient devant la bordure et s'arrêteraient à son fil : ils s'effacent pour la gloire.
  assert.match(CSS, /\.av-divin\.av-bordure \.dv-peint > \.dv-rayons \{ display: none; \}/)
  // À sa taille il était posé dans le fil comme dans une cage ; à 1,25, le Panthéon cachait sa bordure.
  assert.match(regle('.av-divin.av-bordure .av-emoji > .dv') ?? '', /scale: 1\.12/)
  // Derrière la bordure (posée avant elle, au même plan), sans rien qui se touche.
  const gloire = regle('.dv-gloire') ?? ''
  assert.match(gloire, /position: absolute/)
  assert.match(gloire, /z-index: 0/)
  assert.match(gloire, /pointer-events: none/)
  // Elle ne bouge que par la rotation de ses rayons (`dv-tourne`), et s'arrête avec eux : dans une liste, quand le
  // système demande moins de mouvement.
  for (const ou of ['.av.lb-avatar:not(.av-sujet)', '.player-chip']) {
    assert.ok(CSS.includes(`${ou} .dv-gloire *,`), `${ou} : la gloire s’y tient tranquille`)
    // Ses rayons portent la classe de ceux du bijou : la règle qui les efface d'une liste les efface aussi.
    assert.match(CSS, new RegExp(`${ou.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} \\.dv-rayons,`))
  }
  assert.match(CSS, /@media \(prefers-reduced-motion: reduce\) \{\s*\.dv \* \{ animation: none !important; \}\s*\.dv-gloire \* \{ animation: none !important; \}/)
  // Sur l'Ivoire, une lumière pâle ne se verrait pas : elle prend sa version sombre, sauf sur un fond de carte.
  assert.match(CSS, /:root\[data-theme='ivoire'\] :is\(\.dv-peint, \.dv-gloire\):where\(:not\(\.carte-fond, \.carte-fond \*\)\) \{ --dv-rvb: var\(--dv-rvb-clair\) !important; \}/)
})

test('là où un médaillon est agrandi — la carte, le podium, le bilan —, sa bordure grandit avec lui : elle ne passe pas dessous', () => {
  // « Sur voir ma carte, la finition passe au-dessus de la bordure » (le propriétaire, le 17 novembre 2026) : sur sa
  // carte, un médaillon est agrandi de 1,3 ; la bordure, restée à la taille d'un emoji, passait tout entière sous lui, et
  // l'on ne voyait plus que le cercle de sa finition.
  // `sel` en entier, à côté de ses sélecteurs : une virgule dans un `:is()` ne sépare pas deux sélecteurs.
  const regles = [...CSS.matchAll(/([^{}@]+)\{([^{}]*)\}/g)].map(([, sel, corps]) => ({ sel: sel.replace(/\s+/g, ' ').trim(), sels: sel.split(',').map(s => s.trim()), corps }))
  const em = (corps: string, propriete: string) => Number(corps.match(new RegExp(`${propriete}:\\s*([\\d.]+)em`))?.[1])
  // Chaque écran qui agrandit un médaillon, et de combien.
  const agrandis = new Map<string, number>()
  for (const r of regles) for (const s of r.sels) {
    const ecran = s.match(/^(\.[\w-]+) \.av-emoji > \.(?:lg|pt|dv)$/)?.[1]
    if (ecran && em(r.corps, 'font-size')) agrandis.set(ecran, em(r.corps, 'font-size'))
  }
  assert.deepEqual([...agrandis.keys()].sort(), ['.bilan-avatar', '.carte-avatar', '.podium-avatar'])
  const taille = em(regles.find(r => r.sels.includes('.bo'))!.corps, '--d')
  assert.equal(taille, 1.9)
  for (const [ecran, facteur] of agrandis) {
    // Un légendaire comme un portrait, un compagnon ou un Divin : leurs classes, pas l'emoji qui tient la place en attendant.
    const suit = regles.find(r => `, ${r.sel},`.includes(`, ${ecran}:is(.av-legendaire, .av-portrait, .av-divin) .bo,`))
    assert.ok(suit, `${ecran} : sa bordure suit son médaillon`)
    assert.ok(Math.abs(em(suit.corps, '--d') - taille * facteur) < 0.005, `${ecran} : ${taille} em × ${facteur}`)
    // La gloire d'un Divin grandit du même facteur : restée à sa taille, elle ne sortirait plus de la bordure agrandie.
    const gloire = regles.find(r => r.sels.includes(`${ecran} .dv-gloire`) && /--k:/.test(r.corps))
    assert.equal(Number(gloire?.corps.match(/--k:\s*([\d.]+)/)?.[1]), facteur, `${ecran} : la gloire suit le bijou`)
  }
  // Agrandie, son insigne tient encore dans la plus petite illustration d'une carte (132 px, l'avatar à 58 px) : il
  // descend à 92 du repère de 200, soit 0,46 de sa taille sous le centre.
  const insigne = 0.46 * taille * 1.3 * 58
  assert.ok(insigne <= 132 / 2, `l’insigne à ${insigne.toFixed(1)} px du centre, pour ${132 / 2}`)
})

test('une carte attend sa bordure avant de s’ouvrir, comme la lumière de sa finition', async () => {
  // La carte s'ouvrait sans l'attendre, et la bordure se posait ensuite sous les yeux.
  const { dessinsDeLaCarte } = await import(url('components/CarteJoueur.tsx'))
  const carte = (plus: object = {}, profil: object = {}) => ({ nom: 'Tom', avatar: '🐻', finition: 'or', ...plus, profil: { legendaires: [], divins: [], ...profil } })
  assert.deepEqual(dessinsDeLaCarte(carte({ bordure: { ligue: 'maitre', crans: 12 } })), ['bordure'])
  assert.deepEqual(dessinsDeLaCarte(carte({ finition: 'aurore', bordure: OR_3 })), ['lumiere', 'bordure'])
  // Sans bordure, rien de plus ; sans profil, rien du tout.
  assert.deepEqual(dessinsDeLaCarte(carte()), [])
  assert.deepEqual(dessinsDeLaCarte({ nom: 'Invité', avatar: '🐸' }), [])
})

test('sous une bordure, la lumière des finitions 15, 20 et 25 garde son atmosphère et lui laisse ses anneaux', async () => {
  for (const f of ['Bordure', 'Lumiere', 'Legendaire']) await import(url(`components/${f}.tsx`))
  const couronne = { ligue: 'diamant', crans: 12 }
  // Le Diamant : ses arcs-en-ciel et son étincelle restent ; sa bague de cristal laisse la place.
  const diamant = await avatar({ finition: 'prisme', bordure: couronne })
  for (const c of ['lu-dispersion', 'lu-spectres-1', 'lu-etincelle', 'lu-glace']) assert.match(diamant, new RegExp(c), c)
  assert.doesNotMatch(diamant, /lu-cristal|lu-feux|lu-balayage/)
  // L'Astrolabe : sa nébuleuse et son étoile en orbite, sans le limbe ni l'anneau serti.
  const astrolabe = await avatar({ finition: 'constellation', bordure: couronne })
  for (const c of ['lu-nebuleuse', 'lu-poussiere', 'lu-orbite-arriere', 'lu-orbite-avant']) assert.match(astrolabe, new RegExp(c), c)
  assert.doesNotMatch(astrolabe, /lu-astrolabe|lu-gemmes/)
  // Les Voiles se lèvent derrière elle.
  assert.match(await avatar({ finition: 'aurore', bordure: couronne }), /lu-voile-1/)
  // L'ordre : la lumière de derrière, la bordure, l'avatar, la lumière de devant.
  const ordre = ['lu lu-arriere', 'class="bo ', 'class="av-emoji"', 'lu lu-avant'].map(t => astrolabe.indexOf(t))
  assert.deepEqual([...ordre].sort((a, b) => a - b), ordre, `l'ordre des calques (${ordre})`)
  assert.ok(ordre.every(i => i >= 0))
  // Sans bordure, la lumière garde tout.
  assert.match(await avatar({ finition: 'prisme' }), /lu-cristal/)
  assert.match(await avatar({ finition: 'constellation' }), /lu-astrolabe/)
})

test('la bordure ne bouge que par ce que le navigateur compose, se fige dans les listes, s’arrête avec moins de mouvement', () => {
  const regles = [...CSS.matchAll(/([^{}@]+)\{([^{}]*)\}/g)].map(([, sel, corps]) => ({ sel: sel.trim(), corps }))
  const regle = (selecteur: string) => regles.find(r => r.sel.split(',').some(s => s.trim() === selecteur))
  // L'éclat : son pinceau tourne par `rotate`, dans un calque qui ne bouge pas — un masque qui tournerait avec lui
  // ferait tourner la forme de la bordure.
  assert.match(regle('.bo-reflet > i')?.corps ?? '', /animation:\s*av-tourne\b/, 'le pinceau tourne par rotate')
  assert.doesNotMatch(regle('.bo-reflet')?.corps ?? 'animation', /animation|transform|rotate/, 'le calque masqué ne bouge pas')
  assert.match(regle('.bo-reflet')?.corps ?? '', /mask:\s*center \/ 100% 100% no-repeat/)
  // Plus de rayons à part : les flammes des maîtres sont leurs feuilles.
  assert.doesNotMatch(CSS, /\.bo-rayons/)
  const figee = regle('.av.lb-avatar:not(.av-sujet) .bo *')
  assert.ok(figee && /animation:\s*none/.test(figee.corps), 'figée dans une ligne de classement')
  // Dans une liste et dans une puce, l'éclat s'en va tout entier : arrêté, il ne serait qu'une tache claire.
  for (const s of ['.av.lb-avatar:not(.av-sujet) .bo-reflet', '.player-chip .bo-reflet']) assert.match(regle(s)?.corps ?? '', /display:\s*none/, s)
  assert.match(CSS, /\.bo \* \{ animation: none !important; \}/)
  // Avec moins de mouvement aussi, dans la même requête que l'arrêt des animations.
  assert.match(CSS, /@media \(prefers-reduced-motion: reduce\) \{\s*\.bo \* \{ animation: none !important; \}\s*\.bo \.bo-reflet \{ display: none; \}\s*\}/)
  // Autour d'un fil, le filet du halo d'Or ferait un second cercle, plus grand qu'elle.
  assert.match(regle('.av-bordure.av-or::before')?.corps ?? '', /box-shadow:\s*none/)
})

// ── 4. Le serveur : son choix, ses refus, et ce que les autres voient ─────

const lire = (banc: Banc, cookie: string, chemin: string) =>
  fetch(`${banc.url}${chemin}`, { headers: { Cookie: cookie } }).then(async r => ({ status: r.status, corps: (await r.json()) as any }))
const porter = (banc: Banc, cookie: string, bordure: unknown) =>
  ecrire(banc.url, '/api/joueur/moi', { bordure }, cookie, 'PUT').then(async r => ({ status: r.status, corps: (await r.json()) as any }))

function base<T>(banc: Banc, fn: (db: Database.Database) => T): T {
  const db = new Database(banc.quizDbUrl.replace(/^file:/, ''))
  try {
    return fn(db)
  } finally {
    db.close()
  }
}

const idDe = (banc: Banc, login: string) => base(banc, db => (db.prepare('SELECT id FROM profiles WHERE login = ?').get(login) as { id: string }).id)

/** Un duel au hasard joué, écrit au journal : `justes` contre `sesJustes`, fini à `quand`. */
function duelAuJournal(banc: Banc, profileId: string, justes: number, sesJustes: number, quand: number) {
  const adversaire = { serie: randomUUID(), profil: randomUUID(), reponses: [...Array(sesJustes).fill(true), ...Array(VIES).fill(false)] }
  base(banc, db =>
    db
      .prepare(
        `INSERT INTO campagne_series (id, profile_id, questions, position, vies, justes, commencee_le, finie_le, mode, adversaire)
         VALUES (?, ?, '[]', ?, 0, ?, ?, ?, 'rencontre', ?)`,
      )
      .run(randomUUID(), profileId, justes + VIES, justes, quand - 30_000, quand, JSON.stringify(adversaire)),
  )
}

test('la loge propose ses bordures ; le serveur garde son choix, refuse une ligue pas atteinte, et la montre au classement et sur sa carte', async () => {
  const horloge = { t: DEBUT }
  const banc = await demarrer({ horlogeDuJour: () => horloge.t, baseDeLaCampagne: BASE })
  try {
    const lea = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')
    const tom = await inscrireProfil(banc.url, 'tom', 'Tom', '🐻')
    const idLea = idDe(banc, 'lea')

    // Avant son premier duel : rien à proposer, rien à porter.
    const neuve = (await lire(banc, lea, '/api/joueur/moi')).corps.profile
    assert.equal(neuve.bordures, undefined)
    assert.equal(neuve.bordureChoisie, 'auto')
    const tropTot = await porter(banc, lea, 'bronze')
    assert.equal(tropTot.status, 400)
    assert.equal(tropTot.corps.error, 'Cette bordure s’ouvre en atteignant la ligue de bronze en duel')

    // Quatorze duels gagnés au dé, ces dernières heures : le bronze, l'argent et l'or, leurs crans.
    victoiresAuJournal(banc, idLea)
    const page = (await lire(banc, lea, '/api/joueur/moi')).corps.profile
    assert.deepEqual(page.bordures, BORDURES_DU_DE)
    // Au classement des duels, d'office : sa plus haute qui a un cran.
    const ligneDe = async (qui: string) => (await lire(banc, qui, '/api/duels')).corps.classement.lignes.find((l: any) => l.profileId === idLea)
    assert.deepEqual((await ligneDe(tom)).bordure, { ligue: 'or', crans: 2 })

    // Elle choisit l'argent : sa page le garde, sa carte le montre à Tom.
    const argent = await porter(banc, lea, 'argent')
    assert.equal(argent.status, 200, argent.corps.error)
    assert.equal(argent.corps.profile.bordureChoisie, 'argent')
    const carte = (await lire(banc, tom, `/api/joueur/carte/${idLea}`)).corps
    // Portée avec son avatar, comme sa finition : pas recopiée dans son profil. Ses crans : six victoires en argent,
    // deux en or.
    assert.deepEqual(carte.bordure, { ligue: 'argent', crans: 8 })
    assert.equal(carte.profil.bordure, undefined)
    assert.deepEqual(carte.profil.duels, { ligue: 'or', cote: 1230 }, 'sa ligue et sa cote, sans ses bordures recopiées')
    assert.deepEqual((await ligneDe(tom)).bordure, { ligue: 'argent', crans: 8 })

    // Une ligue qu'elle n'a pas atteinte, ou qui n'existe pas : refusées en clair, rien n'est écrit.
    const platine = await porter(banc, lea, 'platine')
    assert.equal(platine.status, 400)
    assert.equal(platine.corps.error, 'Cette bordure s’ouvre en atteignant la ligue de platine en duel')
    const inconnue = await porter(banc, lea, 'arc-en-ciel')
    assert.equal(inconnue.status, 400)
    assert.equal(inconnue.corps.error, 'Cette bordure n’existe pas')
    assert.equal((await lire(banc, lea, '/api/joueur/moi')).corps.profile.bordureChoisie, 'argent')

    // Aucune : ni au classement ni sur sa carte ; puis auto de nouveau.
    assert.equal((await porter(banc, lea, AUCUNE_BORDURE)).status, 200)
    assert.equal((await ligneDe(tom)).bordure, undefined)
    assert.equal((await lire(banc, tom, `/api/joueur/carte/${idLea}`)).corps.bordure, undefined)
    const auto = await porter(banc, lea, null)
    assert.equal(auto.corps.profile.bordureChoisie, 'auto')
    assert.deepEqual((await ligneDe(lea)).bordure, { ligue: 'or', crans: 2 })
    // Et l'accueil la reçoit avec ses duels : sa ligne d'identité la montre.
    assert.deepEqual((await lire(banc, lea, '/api/joueur/moi?accueil')).corps.profile.duels.bordures, page.bordures)
  } finally {
    await banc.close()
  }
})

// ── 5. La salle : sa bordure le suit jusque sur l'écran commun ─────────────

test('en soirée, sa bordure suit son avatar : relue à son entrée, changée de sa loge, jamais à un anonyme — et sous un Divin aussi, à sa propre lumière', async () => {
  const banc = await demarrer({ horlogeDuJour: () => DEBUT, baseDeLaCampagne: BASE })
  const sockets: { close(): unknown }[] = []
  try {
    const lea = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')
    const tom = await inscrireProfil(banc.url, 'tom', 'Tom', '🐻')
    const nina = await inscrireProfil(banc.url, 'nina', 'Nina', '🐸')
    const [idLea, idNina] = [idDe(banc, 'lea'), idDe(banc, 'nina')]
    // Léa et Nina ont gagné quatorze duels ; Tom n'en a joué aucun. Nina a Hélios, un Divin.
    for (const id of [idLea, idNina]) victoiresAuJournal(banc, id)
    base(banc, db => {
      db.prepare(`INSERT INTO profile_badges (profile_id, badge, soiree_id, space_id, emoji, title, created_at) VALUES (?, 'dv:helios', 'une-soiree-d-avant', '', '', '', 1)`).run(idNina)
      // Nina au niveau 26 : Constellation est à elle, et « Auto » la lui ferait porter d'office.
      db.prepare('UPDATE profiles SET xp = ? WHERE id = ?').run(xpDuNiveau(26), idNina)
    })
    await banc.redemarrer()

    const host = await ecranCommun(banc.url, await connexionAnimateur(banc.url))
    sockets.push(host)
    const elle = await invite(banc.url, 'Léa', '🦊', { cookie: lea })
    const lui = await invite(banc.url, 'Tom', '🐻', { cookie: tom })
    const zoe = await invite(banc.url, 'Zoé', '🐙')
    const ninaIci = await invite(banc.url, 'Nina', '🐸', { cookie: nina })
    sockets.push(elle.socket, lui.socket, zoe.socket, ninaIci.socket)
    const sur = (s: any, qui: Invite) => s.players.find((p: any) => p.id === qui.playerId)

    // Relue en fond à son entrée, sans rien attendre d'elle : la salle la
    // reçoit d'elle-même — l'écran commun et les téléphones.
    const salle = await instantane(host, s => !!sur(s, elle)?.bordure && !!sur(s, ninaIci)?.bordure, 'les bordures de Léa et de Nina')
    assert.deepEqual(sur(salle, elle).bordure, { ligue: 'or', crans: 2 })
    assert.deepEqual(sur(await instantane(zoe.socket, s => !!sur(s, elle)?.bordure, 'au téléphone de Zoé'), elle).bordure, { ligue: 'or', crans: 2 })
    // Sans duel classé, rien ; un invité anonyme, rien du tout.
    assert.equal(sur(salle, lui).bordure, undefined)
    assert.equal(sur(salle, zoe).bordure, undefined)

    // Elle choisit l'argent dans sa loge : la salle le voit aussitôt, puis plus rien quand elle n'en veut aucune.
    assert.equal((await porter(banc, lea, 'argent')).status, 200)
    await instantane(host, s => sur(s, elle)?.bordure?.ligue === 'argent', 'l’argent de Léa')
    assert.equal((await porter(banc, lea, AUCUNE_BORDURE)).status, 200)
    await instantane(host, s => !!sur(s, elle) && !sur(s, elle).bordure, 'Léa sans bordure')
    assert.equal((await porter(banc, lea, null)).status, 200)
    await instantane(host, s => sur(s, elle)?.bordure?.ligue === 'or', 'Léa revenue à l’or')

    // Sa carte, touchée dans la salle : la bordure relue avec sa cote, au même endroit que sa finition.
    const carte = (await lire(banc, tom, `/s/${ADMIN.slug}/joueurs/${elle.playerId}.json`)).corps
    assert.deepEqual(carte.bordure, { ligue: 'or', crans: 2 })
    assert.equal(carte.profil.bordure, undefined)

    // Nina, en « Auto », porte la plus belle finition qu'elle a.
    assert.equal(sur(salle, ninaIci).finition, 'constellation')
    // Elle porte Hélios : sa bordure reste (le 22 novembre 2026 — elle s'effaçait), et « Auto » lui laisse sa propre
    // lumière — `mat`, pour la salle comme pour sa page et sa carte.
    const ninaPorte = async (corps: Record<string, unknown>) => {
      const res = await ecrire(banc.url, '/api/joueur/moi', corps, nina, 'PUT')
      assert.equal(res.status, 200)
      return ((await res.json()) as { profile: { finition: string; finitionChoisie: string } }).profile
    }
    const sousHelios = await ninaPorte({ legendaire: 'dv:helios' })
    assert.deepEqual([sousHelios.finition, sousHelios.finitionChoisie], ['mat', 'auto'])
    const divine = await instantane(host, s => sur(s, ninaIci)?.legendaire === 'dv:helios', 'Nina sous Hélios')
    assert.deepEqual(sur(divine, ninaIci).bordure, { ligue: 'or', crans: 2 })
    assert.equal(sur(divine, ninaIci).finition, 'mat')
    const saCarte = (await lire(banc, tom, `/s/${ADMIN.slug}/joueurs/${ninaIci.playerId}.json`)).corps
    assert.deepEqual([saCarte.bordure, saCarte.finition], [{ ligue: 'or', crans: 2 }, 'mat'])
    // Une finition qu'elle épingle elle-même l'habille : la salle la reçoit — une lumière, puis un métal.
    for (const finition of ['constellation', 'or']) {
      assert.equal((await ninaPorte({ finition })).finition, finition)
      await instantane(host, s => sur(s, ninaIci)?.finition === finition, `Nina sous Hélios, en ${finition}`)
    }
    // Revenue à « Auto », sa lumière ; son emoji repris, la plus belle de nouveau.
    assert.equal((await ninaPorte({ finition: 'auto' })).finition, 'mat')
    assert.equal((await ninaPorte({ legendaire: null })).finition, 'constellation')
  } finally {
    for (const s of sockets) s.close()
    await banc.close()
  }
})

// ── 6. Les classements du solo : de mémoire, sans attendre la base ────────

test('les classements du quiz du jour et du défi la montrent de mémoire : la page ne l’attend jamais', async () => {
  const banc = await demarrer({ horlogeDuJour: () => DEBUT, baseDeLaCampagne: BASE })
  try {
    const lea = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')
    const tom = await inscrireProfil(banc.url, 'tom', 'Tom', '🐻')
    const [idLea, idTom] = [idDe(banc, 'lea'), idDe(banc, 'tom')]
    victoiresAuJournal(banc, idLea)
    // Tous deux ont joué le quiz du jour et relevé le défi de la semaine.
    base(banc, db => {
      for (const [id, points] of [[idLea, 900], [idTom, 700]] as const) {
        db.prepare(`INSERT INTO jour_parties (profile_id, jour, commencee_le, question, servie_le, points, justes, finie_le, xp) VALUES (?, ?, 1, 10, NULL, ?, 5, 1, 0)`).run(id, jourDe(DEBUT), points)
        db.prepare(
          `INSERT INTO campagne_series (id, profile_id, questions, position, vies, justes, commencee_le, finie_le, mode, semaine)
           VALUES (?, ?, '[]', 8, 0, ?, ?, ?, 'defi', ?)`,
        ).run(randomUUID(), id, points / 100, DEBUT - 60_000, DEBUT - 30_000, semaine(DEBUT))
      }
    })
    const auJour = async (id: string) => (await lire(banc, tom, '/api/jour/classement')).corps.lignes.find((l: any) => l.profileId === id)
    const auDefi = async (id: string) => (await lire(banc, tom, '/api/campagne/defi')).corps.lignes.find((l: any) => l.profileId === id)

    // Pas encore lue : le classement part sans elle — il ne l'attend pas —
    // et la fait relire en fond ; la lecture suivante la montre.
    assert.equal((await auJour(idLea)).bordure, undefined, 'la première lecture n’attend pas la base')
    let ligne: any
    for (let i = 0; i < 100 && !(ligne = await auJour(idLea)).bordure; i++) await new Promise(r => setTimeout(r, 20))
    assert.deepEqual(ligne.bordure, { ligue: 'or', crans: 2 })
    assert.deepEqual((await auDefi(idLea)).bordure, { ligue: 'or', crans: 2 }, 'le défi de la semaine aussi')
    // Sans duel classé, rien autour de lui.
    assert.equal((await auJour(idTom)).bordure, undefined)
    assert.equal((await auDefi(idTom)).bordure, undefined)
    // Elle n'en veut aucune : aucun classement ne la montre plus.
    assert.equal((await porter(banc, lea, AUCUNE_BORDURE)).status, 200)
    assert.equal((await auJour(idLea)).bordure, undefined)
    assert.equal((await auDefi(idLea)).bordure, undefined)
  } finally {
    await banc.close()
  }
})

test('toutes lues une fois — le classement des duels, le préchauffage —, une bordure inconnue ne se relit plus : aucun duel', async () => {
  const banc = await demarrer({ horlogeDuJour: () => DEBUT, baseDeLaCampagne: BASE })
  try {
    const lea = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')
    const tom = await inscrireProfil(banc.url, 'tom', 'Tom', '🐻')
    const [idLea, idTom] = [idDe(banc, 'lea'), idDe(banc, 'tom')]
    victoiresAuJournal(banc, idLea)
    base(banc, db => {
      for (const id of [idLea, idTom]) db.prepare(`INSERT INTO jour_parties (profile_id, jour, commencee_le, question, servie_le, points, justes, finie_le, xp) VALUES (?, ?, 1, 10, NULL, 500, 5, 1, 0)`).run(id, jourDe(DEBUT))
    })
    // Le classement des duels lit tous les duels d'un coup : chaque bordure est retenue au passage.
    assert.equal((await lire(banc, tom, '/api/duels')).status, 200)
    const lignes = (await lire(banc, tom, '/api/jour/classement')).corps.lignes
    // Dès la première lecture du jour, sans relecture en fond.
    assert.deepEqual(lignes.find((l: any) => l.profileId === idLea).bordure, { ligue: 'or', crans: 2 })
    assert.equal(lignes.find((l: any) => l.profileId === idTom).bordure, undefined)
  } finally {
    await banc.close()
  }
})
