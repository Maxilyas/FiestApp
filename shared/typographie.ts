// La typographie de ce qu'on lit au mur : dérivations pures, partagées par le
// client, le serveur et les tests.
//
// Rien de ce qui passe ici n'est écrit en base : un texte saisi reste tel qu'on
// l'a tapé, et c'est son affichage qui se corrige — une règle améliorée
// profite alors aux soirées passées comme aux questions déjà écrites.

/** Espace fine insécable : avant ? ! ; et à l'intérieur des guillemets. */
const FINE = ' '
/** Espace insécable, pleine : avant les deux-points, comme le veut l'usage. */
const INSECABLE = ' '
/**
 * Gluon (U+2060, WORD JOINER) : aucune coupure de part et d'autre, et rien à
 * dessiner. Le trait d'union insécable (U+2011) aurait fait l'affaire, mais ni
 * Figtree ni Cormorant ne l'ont : le navigateur l'aurait pris dans une autre
 * police, trait plus court ou carré vide sous Windows 10. Le gluon, lui, est
 * invisible par définition — aucune police n'a besoin de le connaître.
 */
const GLUON = '\u2060'

/**
 * « de » ou « d’ » devant un prénom : « La soirée d’Antoine », « de Bob ».
 *
 * Le h s'élide aussi (« d’Hugo », « d’Hélène ») : parmi les prénoms, le h
 * aspiré est l'exception, et « de Hugo » sonnait plus faux au mur qu'un
 * « d’Hervé » discutable. Le y reste consonne (« de Yann »), et ce qui ne
 * commence pas par une lettre — un chiffre, un emoji — garde « de ».
 */
export function de(nom: string): string {
  const initiale = nom.trim().normalize('NFD').charAt(0).toLowerCase()
  return /[aeiouh]/.test(initiale) ? 'd’' : 'de '
}

/** « d’Antoine », « de Bob » : la préposition collée au prénom. */
export const deNom = (nom: string) => `${de(nom)}${nom.trim()}`

/**
 * « du Lotus Sacré », « de l’Arbre-Monde », « d’Osiris » : la préposition devant un nom qui peut porter son article —
 * celui d'un Divin, d'un légendaire. `deNom` ne connaît que les prénoms, et la phrase retrouvée s'annonçait « de Le
 * Lotus Sacré » à l'accueil. L'article contracté prend sa minuscule ; sans article, c'est `deNom`.
 */
export function duNom(nom: string): string {
  const n = nom.trim()
  // « Le », « La », « Les » suivis d'une espace, « L’ » collé : « Lea » et « Lena » restent des prénoms.
  const article = n.match(/^(?:(Les|Le|La)\s+|L[’'])(.+)$/)
  if (!article) return deNom(n)
  const [, le, reste] = article
  return le === 'Le' ? `du ${reste}` : le === 'Les' ? `des ${reste}` : le === 'La' ? `de la ${reste}` : `de l’${reste}`
}

/** L'espace fine insécable qui groupe les milliers, celle qu'écrit `toLocaleString('fr-FR')`. */
const MILLIERS = '\u202f'

/**
 * L'écriture décimale la plus courte d'un nombre positif, sans exposant
 * (« 1e-7 » devient « 0.0000001 ») : c'est elle qu'on arrondit, comme le
 * fait `toLocaleString`, et non sa valeur binaire exacte — 1,0005 s'arrondit
 * à 1,001, quand `toFixed(3)` rendait 1,000.
 */
function enClair(x: number): string {
  const ecrit = String(x)
  const m = /^(\d)(?:\.(\d+))?e([+-])(\d+)$/.exec(ecrit)
  if (!m) return ecrit
  const chiffres = m[1] + (m[2] ?? '')
  const exposant = Number(m[4])
  return m[3] === '+' ? chiffres.padEnd(exposant + 1, '0') : `0.${'0'.repeat(exposant - 1)}${chiffres}`
}

/** Un de plus à un entier écrit en chiffres, de n'importe quelle longueur : « 0999 » donne « 1000 ». */
function plusUn(chiffres: string): string {
  let i = chiffres.length - 1
  while (i >= 0 && chiffres[i] === '9') i--
  if (i < 0) return `1${'0'.repeat(chiffres.length)}`
  return `${chiffres.slice(0, i)}${Number(chiffres[i]) + 1}${'0'.repeat(chiffres.length - i - 1)}`
}

/**
 * Un nombre à la française : « 35 000 », « 0,8 », mais « 1889 ». L'usage ne
 * groupe les milliers qu'à partir de cinq chiffres, et une année est l'exemple
 * même de l'estimation : « 1 889 » en grand au mur, et « 1890 » juste à côté,
 * dans la liste des estimations, se lisaient comme deux nombres.
 *
 * Écrit à la main, sans `Intl` : `toLocaleString('fr-FR', …)` chargeait les
 * données du français à son premier nombre — 94 ms au processeur d'un
 * téléphone moyen, sur l'accueil d'un profil (mesuré le 11 octobre 2026) —,
 * puis bâtissait un formateur à chacun. Le résultat est le sien, nombre pour
 * nombre : trois décimales au plus, la moitié arrondie en s'éloignant de zéro
 * (`typographie.test.ts` les compare sur des milliers de nombres).
 */
export function formatNumber(n: number): string {
  if (Number.isNaN(n)) return 'NaN'
  const signe = n < 0 || Object.is(n, -0) ? '-' : ''
  if (!Number.isFinite(n)) return `${signe}∞`
  let [entier, fraction = ''] = enClair(Math.abs(n)).split('.')
  if (fraction.length > 3) {
    const enHaut = fraction[3] >= '5'
    fraction = fraction.slice(0, 3)
    if (enHaut) {
      const arrondi = plusUn(entier + fraction)
      entier = arrondi.slice(0, -3)
      fraction = arrondi.slice(-3)
    }
  }
  fraction = fraction.replace(/0+$/, '')
  if (Math.abs(n) >= 10000) entier = entier.replace(/\B(?=(\d{3})+(?!\d))/g, MILLIERS)
  return `${signe}${entier}${fraction ? `,${fraction}` : ''}`
}

/**
 * « 1ʳᵉ », « 2ᵉ »… Au féminin, parce qu'il se lit devant « place » : on ne
 * sait pas qui tient le téléphone, et « 1ᵉʳ sur 7 » écrivait au masculin la
 * victoire de Camille. Les équipes sont féminines, elles aussi.
 */
export const rang = (n: number) => (n === 1 ? '1ʳᵉ' : `${n}ᵉ`)

/** « 1ʳᵉ place », « 3ᵉ place » : un rang que personne ne lit au masculin. */
export const place = (n: number) => `${rang(n)} place`

/**
 * « 715 pts », « 1 pt », « 0 pt » : zéro et un sont au singulier en français,
 * et « 0 pts » s'écrivait sur chaque téléphone avant le premier quiz.
 */
export const pts = (n: number) => `${formatNumber(n)} ${Math.abs(n) >= 2 ? 'pts' : 'pt'}`

/** « 715 points », « 1 point » : le même, pour l'oreille, qui ne lit pas « pts ». */
export const points = (n: number) => `${formatNumber(n)} ${Math.abs(n) >= 2 ? 'points' : 'point'}`

/**
 * Une suite de groupes de chiffres qu'une seule espace sépare — ordinaire,
 * insécable ou fine : « 2 100 », « 1994 300 », « 06 12 34 56 78 ». La suite
 * entière, toujours : elle commence à un chiffre que rien ne précède, et prend
 * tout ce qui suit. Sans assertion arrière (`(?<!…)`) : avant sa version 16.4,
 * Safari refuse le fichier entier pour une seule d'entre elles, et la page
 * d'un vieil iPhone resterait noire.
 */
const SUITE_DE_CHIFFRES = /\d+(?:[ \u00a0\u202f]\d+)+/g

/**
 * Ce qui, d'une telle suite, est un nombre : un à trois chiffres sans zéro en
 * tête, puis des groupes de trois, exactement. Une année peut le précéder
 * (« En 1994 3 000 personnes ») ; elle reste à part, sur son espace.
 */
const NOMBRE_A_MILLIERS = /^(\d{4}[ \u00a0\u202f])?([1-9]\d{0,2}(?:[ \u00a0\u202f]\d{3})+)$/

/**
 * Les milliers d'un nombre écrit dans un texte, collés d'une espace fine
 * insécable — celle de `formatNumber` : le même nombre ne s'écrit pas de deux
 * largeurs selon qu'on l'a tapé ou calculé.
 *
 * Le contenu écrit ses nombres d'une espace ordinaire (« à plus de 2 100
 * mètres », mille trois cents fois dans la base de la campagne), et la ligne
 * se coupait entre le « 2 » et le « 100 » : l'Épingle du Cabinet en
 * 360 × 640, le 11 novembre 2026.
 *
 * Une suite ne se colle que si elle s'écrit **tout entière** comme un nombre.
 * Dans le doute, rien : « en 1994 300 personnes » collé se lirait comme un
 * seul nombre, quand un vrai nombre laissé tel quel ne fait que se couper
 * comme avant. Restent donc intacts « 1994 300 » (quatre chiffres devant),
 * « 1 2 3 », un téléphone (« 06 12 34 56 78 », « 0 800 123 456 » : des groupes
 * de deux, un zéro en tête), « Formule 1 1950 ». Ce que rien ne distingue d'un
 * nombre se colle : « en 800 300 hommes », qu'une virgule aurait dû séparer.
 */
function milliersColles(texte: string): string {
  return texte.replace(SUITE_DE_CHIFFRES, suite => {
    const nombre = NOMBRE_A_MILLIERS.exec(suite)
    return nombre ? `${nombre[1] ?? ''}${nombre[2].replace(/[ \u00a0\u202f]/g, MILLIERS)}` : suite
  })
}

/**
 * Les espaces insécables de la typographie française, posées à l'affichage.
 *
 * Une espace ordinaire avant « ? » laissait le point d'interrogation seul en
 * début de ligne, au mur, sous une question saisie « …de Sam ? ». On ne
 * remplace que les espaces **déjà là** devant ? ! ; : — une question tapée en
 * anglais (« Why? ») ne reçoit pas une espace qu'elle n'avait pas —, mais on
 * en pose toujours à l'intérieur des guillemets français, qui n'existent que
 * dans un texte français. Le trait d'union de l'inversion (« a-t-il »,
 * « est-elle », « va-t-on ») ne se coupe plus : le mur lisait « Sam a- » en
 * fin de ligne et « t-il marché ? » sous lui. Un nombre écrit avec ses
 * milliers (« 2 100 mètres ») ne se coupe plus entre ses groupes
 * (`milliersColles`). Idempotente : repasser un texte déjà traité ne le change
 * plus.
 */
export function espacesFines(texte: string): string {
  return milliersColles(texte)
    .replace(/[   ]+([?!;])/g, `${FINE}$1`)
    .replace(/[   ]+:/g, `${INSECABLE}:`)
    .replace(/«[   ]*/g, `«${FINE}`)
    .replace(/[   ]*»/g, `${FINE}»`)
    .replace(/-(t-)?(?=(?:il|elle|on)s?(?![\p{L}\p{N}]))/giu, (_, t: string | undefined) => (t ? `-${GLUON}${t.charAt(0)}-${GLUON}` : `-${GLUON}`))
}
