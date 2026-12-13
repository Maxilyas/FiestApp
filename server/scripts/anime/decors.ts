// Les décors peints : le Calendrier des Heures, les quatre thèmes qui se
// gagnent sans se vendre (l'Horloge astronomique, le Ciel du jour, les Très
// Riches Heures, le Sommet), deux fonds de carte (le Triomphe, le Cadran
// solaire), le trésor du coffre de la semaine (`shared/coffre.ts`) : ses
// six fonds de carte, et les quatre coffres, fermés puis ouverts — et les
// douze fonds des savoirs, un par catégorie, que la boutique vend. Et le
// podium (le groupe `podium`) : une marche peinte par thème, sur le croquis
// de `gabarit-marche.ts`, plus belle à mesure que son thème est dur à obtenir.
// Et les Deux Bannières (le groupe `bannieres`) : les emblèmes de ses deux
// camps, la frontière repeinte à leurs couleurs sur l'esquisse de la maquette
// validée, et une marche par camp. Et l'Invasion (le groupe `invasion`, le
// 6 décembre 2026) : le fond de carte de son butin, La Terre rallumée ; et sa
// carte habitée — la carte de nuit, peinte sur le croquis de ses terres
// (`croquis-de-l-invasion.ts`), et les trois figures de l'ennemi, détourées
// (`invasion-peinte.ts`, que `--livrer` écrit).
//
//   NODE_USE_ENV_PROXY=1 npx tsx scripts/anime/decors.ts --groupe=calendrier,horloge [--lot]
//   … --seulement=horloge-cadran            # un essai, une image
//   … --tout                                # tout ce qui manque encore
//   … --regenerer=calendrier-03,ciel-jour   # repayer ces images, et ce qui part d'elles
//   … --repeindre=calendrier-03-doree       # repayer celle-ci seule, sur la même source
//   npx tsx scripts/anime/decors.ts [--livrer]   # sans rien nommer : assembler, livrer, rien payer
//
// Trois passes de peinture au plus : les images, puis ce qui part d'elles (la
// page dorée, repeinte sur la même composition ; les trois autres lumières du
// ciel, sur le même paysage ; le cadran de l'horloge, repeint deux fois), puis
// l'assemblage — détourage, recadrage, WebP — dans Chromium. Une image payée
// n'est jamais redemandée sans ces options, et l'ancienne est mise de côté,
// datée, jamais jetée ; le journal garde le coût de chacune, et le script
// refuse de dépasser le budget (`BUDGET`, 9 $).
//
// Les originaux et le journal vivent dans `../export/decors/`, hors du dépôt ;
// seuls les fichiers de l'application entrent au client, nommés par leur
// empreinte (`--livrer`).
import { createHash } from 'node:crypto'
import { appendFileSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { spawnSync } from 'node:child_process'
import path from 'node:path'
import { coutEstime, enPartie, formatDe, generer, lancerLot, lireLot, type FormatDImage, type Partie, type Rendu } from './gemini'
import { dansLaPage, deDataUrl, pagePixels } from './pixels'
import { FACE, FONDS_DES_MARCHES, GABARIT_DE_LA_MARCHE, croquisDeLaMarche, type FondDUneMarche } from './gabarit-marche'
import { CADRE_DE_LA_CARTE, croquisDeLaCarte } from './croquis-de-l-invasion'
import { CADRE_DU_CROQUIS, croquisDuMonde, mondeDansLeCroquis } from './monde-de-l-invasion'
import { FORMES_DU_MONDE, MONDE, TERRES_SANS_NOM } from '../../../client/src/components/monde-de-l-invasion'
import { PAGES } from '../../../shared/calendrier'
import { PAGES_DE_L_ALMANACH, type CleDeLaPage } from '../../../shared/almanach'
import { THEMES } from '../../../shared/themes'
import { PLAQUES, themeDeLaPlaque } from '../../../shared/plaques'

const args = process.argv.slice(2)
const LOT = args.includes('--lot')
const ATTENTE = Number(process.env.ATTENTE ?? 3600)
const MODELE = process.env.MODELE ?? 'gemini-3-pro-image'
/** Le plafond de toute la chaîne, journal compris : au-delà, rien ne part. */
const BUDGET = Number(process.env.BUDGET ?? 9)
const racine = path.resolve('../export/decors')
const sortie = path.join(racine, 'originaux')
mkdirSync(sortie, { recursive: true })
const fichier = (nom: string) => path.join(sortie, nom)
const existant = (nom: string) => ['png', 'jpg', 'webp'].map(e => fichier(`${nom}.${e}`)).find(f => existsSync(f))
const liste = (nom: string) => (args.find(a => a.startsWith(`--${nom}=`))?.slice(nom.length + 3) ?? '').split(',').filter(Boolean)
/** Les deux repères du bloc qu'écrit la livraison, dans chaque feuille qui cite un décor peint (`decors-peints.test.ts` les relit). */
const REPERE_DEBUT = '/* ── Décors peints : écrit par `server/scripts/anime/decors.ts --livrer`, on ne le retouche pas à la main ── */'
const REPERE_FIN = '/* ── Fin des décors peints ── */'

/** Met une image payée de côté, datée : on ne jette jamais ce qui a coûté. */
function mettreDeCote(nom: string) {
  const f = existant(nom)
  if (!f) return
  const ext = path.extname(f)
  renameSync(f, f.slice(0, -ext.length) + `.ancien-${Date.now()}${ext}`)
}

// ── Les consignes ─────────────────────────────────────────────────────────
// En anglais, comme celles des portraits et des légendaires.

type Groupe = 'calendrier' | 'horloge' | 'ciel' | 'heures' | 'sommet' | 'babel' | 'grandbleu' | 'almanach' | 'fonds' | 'tresor' | 'savoirs' | 'puits' | 'podium' | 'bannieres' | 'invasion'
const GROUPES: Groupe[] = ['calendrier', 'horloge', 'ciel', 'heures', 'sommet', 'babel', 'grandbleu', 'almanach', 'fonds', 'tresor', 'savoirs', 'puits', 'podium', 'bannieres', 'invasion']

interface Travail {
  nom: string
  groupe: Groupe
  consigne: string
  format: FormatDImage
  /**
   * 2K pour ce qui se montre en grand — un décor plein écran, le cadran — :
   * Nano Banana Pro facture une image 1K ou 2K au même prix (1 120 jetons),
   * et l'assemblage réduit ensuite. 1K pour les pages du calendrier, livrées
   * en 512, et les pièces détourées. 4K pour le monde de la carte plein écran
   * de l'Invasion, qu'on regarde de près (environ 0,24 $ l'image).
   */
  taille: '1K' | '2K' | '4K'
  /** L'image dont il part (repeinte) : il attend qu'elle existe. */
  source?: string
  /** Le croquis sur lequel il se peint, sur son fond uni (`gabarit-marche.ts`) : une marche du podium. */
  croquis?: FondDUneMarche
  /**
   * Des images qu'il recopie — les emblèmes des deux camps des Deux Bannières,
   * qu'un drapeau ou un écu doit porter tels quels : nommés en mots, le modèle
   * en inventait un autre, ou peignait celui d'un jeu existant. Il attend
   * qu'elles existent, comme sa source ; elles suivent la source ou le croquis.
   */
  references?: string[]
  /**
   * Le croquis dessiné par le code sur lequel il se peint, quand ce n'est pas
   * une marche : la carte de l'Invasion d'avant, ses terres autour des points
   * des territoires (`croquis-de-l-invasion.ts`), que le tutoriel garde ; le
   * monde de la carte plein écran, ses vrais contours (`monde-de-l-invasion.ts`).
   */
  esquisse?: 'carte-de-l-invasion' | 'monde-de-l-invasion'
}

/**
 * Une miniature de livre d'heures. Les Très Riches Heures (vers 1411-1416)
 * sont dans le domaine public ; on en garde l'esprit — le tympan du zodiaque,
 * le lapis et l'or, les travaux du mois devant un château —, jamais une page :
 * chaque composition est neuve.
 */
const ENLUMINURE =
  'Square miniature painting (1:1) for one calendar page of a fifteenth-century French book of hours, in the spirit of the Très Riches Heures du ' +
  'duc de Berry — an original composition that copies no existing page. Layout: across the top, a wide semicircular tympanum arch of deep ' +
  'ultramarine lapis-lazuli blue, framed by bands of burnished gold and studded with tiny gold stars, holding the two zodiac signs of the month as ' +
  'small golden figures on either side of a radiant golden sun; the two upper corners beside the arch are deep blue spandrels with fine gold ' +
  'filigree. Below the arch, filling the rest of the square, the scene of the month. Technique: tempera and shell gold on vellum — jewel-like ' +
  'saturated pigments (ultramarine, vermilion, malachite green, lead white, ochre), meticulous tiny details, elegant elongated figures in ' +
  'late-gothic costumes, castles with slender towers, blue slate roofs and gilded weathervanes, a high horizon and the tilted, stacked perspective ' +
  'of the period, burnished gold highlights. The painting fills the whole square edge to edge inside a thin gold fillet. No text anywhere: no ' +
  'letters, no words, no numerals, no calligraphy, no inscriptions, no banderoles, no signature, no watermark, no page margin, no book.'

/** La page dorée, celle du champion du mois : la même composition, à la feuille d'or — comme la version rare d'un légendaire. */
const DOREE =
  'Edit the attached illumination into its golden edition, the rarest one, reserved for the champion of the month: keep exactly the same ' +
  'composition — the same figures, poses, buildings, animals and landscape at the same places and sizes —, the same framing and the same level ' +
  'of detail. Turn it into a masterpiece of goldsmith’s illumination: the sky becomes burnished gold leaf tooled with tiny punched stars and rays, ' +
  'every garment, roof, tree and field is heightened with fine gold hatching (chrysography), the figures glow, the tympanum shines in gold and ' +
  'lapis, and the thin fillet becomes a rich frame of gold. Keep the jewel-like colors underneath, warmer. No text, no letters, no numerals. ' +
  'Output one square image (1:1 aspect ratio).'

/** Les douze pages : les signes du tympan, et la scène — celle que `PAGES[i].scene` dit en une phrase, détaillée pour le peintre. */
export const PAGES_A_PEINDRE: { mois: string; signes: string; scene: string }[] = [
  {
    mois: '01',
    signes: 'the Goat (Capricorn) and the Water-Bearer (Aquarius)',
    scene:
      'the New Year’s gift banquet: a great hall hung with tapestries of knights and forests, a lord in a deep blue robe embroidered with gold ' +
      'presiding at a long table spread with white linen and golden dishes, a roaring fireplace behind him, courtiers in rich robes of vermilion ' +
      'and green bowing as they offer gifts, servants carrying a peacock pie, two small white dogs on the table.',
  },
  {
    mois: '02',
    signes: 'the Water-Bearer (Aquarius) and the Fishes (Pisces)',
    scene:
      'a farmyard under deep snow: a small timber farmhouse open at the front where three peasants warm their hands at a blazing hearth, sheep ' +
      'huddled in a wattle fold, beehives capped with snow, a woodcutter splitting logs, a man driving a donkey laden with firewood toward a ' +
      'village church on a white hill, crows on the snow, a pale grey winter sky.',
  },
  {
    mois: '03',
    signes: 'the Fishes (Pisces) and the Ram (Aries)',
    scene:
      'ploughing at the foot of a white castle with slender towers and blue slate roofs: a peasant guiding an ox-drawn plough, vine-dressers ' +
      'pruning the vineyards inside low stone walls, a shepherd with his dog and flock, fields in neat strips of brown and fresh green, a small ' +
      'stone wayside shrine at a crossroads, a clear spring sky.',
  },
  {
    mois: '04',
    signes: 'the Ram (Aries) and the Bull (Taurus)',
    scene:
      'a betrothal in a flowering meadow: young nobles in long gowns of blue, rose and vermilion exchanging rings, two young women picking violets, ' +
      'orchards of white blossoming trees, a castle on a green hill above a lake where a boat glides, a walled garden.',
  },
  {
    mois: '05',
    signes: 'the Bull (Taurus) and the Twins (Gemini)',
    scene:
      'the May Day cavalcade: lords and ladies on white and bay horses riding through a spring wood, crowned with green leafy garlands, the ladies ' +
      'in green gowns, trumpeters leading the procession, the towers and blue roofs of a city rising behind the trees.',
  },
  {
    mois: '06',
    signes: 'the Twins (Gemini) and the Crab (Cancer)',
    scene:
      'haymaking along the river: mowers swinging their scythes in a green meadow, women raking and stacking the hay, a river with an arched stone ' +
      'bridge, and across the water the walls, spires and tall gothic chapel of a city.',
  },
  {
    mois: '07',
    signes: 'the Crab (Cancer) and the Lion (Leo)',
    scene:
      'the wheat harvest and the sheep shearing: reapers with sickles in fields of golden wheat, sheaves standing in rows, shearers clipping white ' +
      'sheep in a meadow, a castle with round towers by a river, a hot summer sky.',
  },
  {
    mois: '08',
    signes: 'the Lion (Leo) and the Maiden (Virgo)',
    scene:
      'falconry and bathing: a hawking party of nobles on horseback with falcons on their gloved wrists, a falconer walking ahead with his birds, ' +
      'peasants bathing and swimming in the river below, harvesters loading sheaves on a cart, a great castle beyond the fields.',
  },
  {
    mois: '09',
    signes: 'the Maiden (Virgo) and the Scales (Libra)',
    scene:
      'the grape harvest at the foot of a castle with blue roofs and golden weathervanes: grape pickers bent among the vines, baskets of purple ' +
      'grapes carried to a cart loaded with barrels and drawn by mules, the tall towers of the castle rising behind the vineyard.',
  },
  {
    mois: '10',
    signes: 'the Scales (Libra) and the Scorpion (Scorpio)',
    scene:
      'the sowing: a peasant in a blue smock casting seed by hand across a ploughed field, a horse drawing a harrow weighted with a stone, magpies ' +
      'and crows pecking at the seed, a scarecrow with a bow standing at the edge of the field, a river and a great palace with many towers on the ' +
      'far bank, people strolling along the water.',
  },
  {
    mois: '11',
    signes: 'the Scorpion (Scorpio) and the Archer (Sagittarius)',
    scene:
      'the acorn harvest in a russet autumn forest: a swineherd throwing a stick into an oak to knock down acorns for his pigs feeding beneath, his ' +
      'dog beside him, trees in red, copper and gold, a castle on a rocky spur above a river valley in the distance.',
  },
  {
    mois: '12',
    signes: 'the Archer (Sagittarius) and the Goat (Capricorn)',
    scene:
      'the end of the boar hunt in the heart of a winter forest: huntsmen in red and blue, one sounding his horn, a pack of hounds gathered around ' +
      'the wild boar they have brought to bay, bare golden-brown trees, a castle with tall towers rising above the forest.',
  },
]

/**
 * Le cadran de l'Horloge astronomique, sans ses aiguilles : elles sont des
 * couches à part, que la feuille fait tourner à l'heure de Paris. Le carré
 * autour du disque est uni : l'assemblage le découpe en disque.
 *
 * En deux temps. D'abord un cadran d'or (`CADRAN_D_OR`), dont les douze
 * chiffres romains sont justes et à leur place — redemandé d'un coup en
 * cadran de nuit, il revenait avec XI trois fois et VI deux fois. Puis il
 * est repeint en cadran de nuit (`CADRAN_DE_NUIT`), sur la même composition :
 * le large anneau d'or aux chiffres noirs noyait les aiguilles d'or, et
 * demandait sous le texte clair un voile si lourd que l'or s'y éteignait. La
 * retouche nomme aussi les douze signes un à un : « les signes du zodiaque »
 * avaient donné quatre lions et trois boucs.
 */
const CADRAN_D_OR =
  'Square image (1:1): the dial of a monumental medieval astronomical clock — an original design in the spirit of the great clocks of Prague and ' +
  'Strasbourg —, seen perfectly straight on, perfectly circular and exactly centered, its outer rim touching the four edges of the square. From the ' +
  'center outward: a small round golden boss at the exact center, and no hands at all; a sky disc of deep lapis-lazuli blue enamel strewn with ' +
  'tiny gold stars, with an engraved silver crescent moon; an inner ring of the twelve zodiac signs as small golden figures on blue enamel; a broad ' +
  'ring of burnished gold leaf bearing the twelve hours in Roman numerals in black enamel, evenly spaced, XII at the very top and VI at the very ' +
  'bottom; an outermost rim of fine brass gear teeth. Goldsmith’s work: polished gold, deep glowing enamel, fine filigree engraving, warm light ' +
  'gleaming on the metal, ultra detailed. The four corners of the square outside the dial are plain flat deep midnight blue. No clock hands, no ' +
  'pointers, no letters or words: nothing written except the Roman numerals.'
const CADRAN_DE_NUIT =
  'Edit the attached clock dial into its night version. Keep exactly the same composition: the same circle, the same rings at the same radii, ' +
  'the same gear-tooth rim, the same golden boss at the center, and the same twelve Roman numerals at exactly the same places, with the same ' +
  'shapes and the same orientation. Change only the colors and the zodiac: the broad hour ring becomes deep black enamel and its Roman numerals ' +
  'become burnished gold; in the ring of twelve compartments, replace the animals with the twelve signs of the zodiac, each one clearly ' +
  'recognizable, clockwise from the top: the ram, the bull, the twins, the crab, the lion, the maiden, the scales, the scorpion, the archer, the ' +
  'sea-goat, the water-bearer and the two fishes, as small figures in raised gold on lapis enamel; add a small engraved golden sun on the starry ' +
  'center disc, opposite the silver crescent moon. Keep the deep lapis-lazuli blue enamel, the gold stars, the fine engraving and the warm light ' +
  'gleaming on the metal, with the soft patina of a centuries-old masterpiece. The corners outside the dial stay plain flat deep midnight blue. ' +
  'No hands, no letters or words. Output one square image (1:1 aspect ratio).'
/** La nuit repeinte gardait ses animaux : une troisième retouche ne touche qu'aux douze figures, un signe par case. */
const ZODIAQUE =
  'Edit the attached clock dial. Change only the twelve small gold figures in the ring of twelve blue compartments around the starry center; ' +
  'everything else stays exactly as it is — the Roman numerals, the black hour ring, the rims, the gear teeth, the center disc with its sun, ' +
  'moon and stars, the golden boss, the colors and the lighting. Replace the twelve figures, one per compartment, clockwise starting from the ' +
  'compartment just right of the top: 1 a ram, 2 a bull, 3 the twins (two small human figures holding hands), 4 a crab, 5 a lion, 6 a maiden ' +
  'holding a sheaf of wheat, 7 a pair of balance scales, 8 a scorpion, 9 an archer centaur drawing a bow, 10 a sea-goat with a fish tail, 11 a ' +
  'water-bearer pouring from a jar, 12 two fishes. Each in the same raised gold relief, the same size, on the same lapis enamel. No letters or ' +
  'words. Output one square image (1:1 aspect ratio).'

/** Une aiguille, peinte seule sur un fond uni, son pivot au centre : détourée, elle tourne autour de lui. */
const AIGUILLE = (quoi: string) =>
  `A single ornate hand (pointer) for a medieval astronomical clock — ${quoi} — painted as a goldsmith’s masterpiece in polished gold leaf with ` +
  'fine engraving and a few small gemstones, warm light gleaming on the metal. It is perfectly vertical and points straight up, seen straight on, ' +
  'flat and symmetrical. Its round pivot hub sits at the exact center of the canvas; the long arm rises from the hub almost to the top edge; the ' +
  'short counterweight tail descends from the hub about one fifth of the canvas. Background: a single perfectly flat, uniform chroma-key green ' +
  '(#00FF00) filling the entire canvas edge to edge — no shadow, no glow, no vignette. Do not use any green on the hand. No text. Output one square ' +
  'image (1:1 aspect ratio).'

/** Un engrenage, de face et sous une lumière égale : il tourne, un reflet de côté tournerait avec lui. */
const ENGRENAGE = (quoi: string) =>
  `A single clockwork gear wheel — ${quoi} — in polished antique brass with fine engraving, seen perfectly straight on (flat, frontal, no ` +
  'perspective, no tilt), perfectly circular and centered, filling about 94% of the canvas. Soft, even, frontal lighting, no strong highlight on ' +
  'one side and no cast shadow (it will rotate). Background: a single perfectly flat, uniform chroma-key green (#00FF00) filling the entire canvas ' +
  'edge to edge. Do not use any green on the gear. No text. Output one square image (1:1 aspect ratio).'

/**
 * Le Ciel du jour : un même paysage en quatre lumières. Le jour d'abord, où
 * tout se voit ; les trois autres repeints dessus — « même composition,
 * autres couleurs », la technique des versions rares.
 */
const PAYSAGE =
  'Vertical painting (9:16, a phone wallpaper): a peaceful French countryside seen from a hillside, painted as a richly detailed gouache matte ' +
  'painting for a hand-painted animated film background — soft visible brushwork, luminous atmosphere (an original work: imitate no existing film ' +
  'or studio). Composition, simple and readable from afar: the sky fills the upper half of the image and stays calm and uncluttered, because ' +
  'text will be written over it; low on the horizon, distant blue hills; in ' +
  'the middle ground, a small village of stone houses with terracotta roofs around a slender church bell tower, beside a winding river crossed by ' +
  'an old arched stone bridge, poplars and orchards; in the lower part, a gentle grassy slope with wildflowers and one old oak tree at the right ' +
  'edge. No people, no animals, no text, no frame, no border.'
// Un ciel dégagé : le premier essai posait de gros cumulus blancs là où
// s'écrivent l'en-tête et la question, du blanc sous un texte clair.
const MIDI =
  'The light: a radiant summer midday — a clear, deep blue sky, darker toward the top, with only a few small soft clouds low near the ' +
  'horizon, the sun high and out of frame, vivid greens, crisp shadows.'
const LUMIERE = (quoi: string) =>
  'Edit the attached painting: keep exactly the same composition — every hill, house, tree, the bell tower, the bridge, the river, the slope and ' +
  `the oak at the same place and size — and the same brushwork; change only the time of day, the light and the colors: ${quoi} No text, no frame. ` +
  'Output one vertical image (9:16 aspect ratio).'

/** Le folio des Très Riches Heures : le vélin et sa bordure enluminée, la page du mois s'y pose par-dessus (`heures.css`). */
const FOLIO =
  'Vertical image (9:16): a blank page of a fifteenth-century French book of hours, seen flat and straight on, filling the canvas edge to edge: warm ' +
  'cream vellum with a faint natural grain and the softest stains of age; all around it, a delicate illuminated border in the margins — fine ' +
  'black-ink tendrils of ivy with tiny burnished gold leaves (rinceaux), small acanthus sprays in ultramarine blue, vermilion and rose, a few ' +
  'tiny painted flowers, strawberries, a goldfinch and a snail hidden in the foliage — thin on the left and right edges, a little richer in the ' +
  'four corners. The whole middle of the page is empty, calm vellum. No text, no letters, no lines of writing, no initials, no miniature painting, ' +
  'no book edges, no frame around the page.'

/** Le Sommet : la montagne à l'aube et ses quatre camps ; les drapeaux à part, détourés, pour qu'ils ondulent. */
const SOMMET =
  'Vertical painting (9:16, a phone wallpaper): a colossal Himalayan peak at dawn — an original, epic yet serene composition, painted as a ' +
  'luminous, richly detailed digital matte painting with soft brushwork and cinematic light. The summit pyramid of a giant mountain of snow and ' +
  'ice rises in the upper half, its very tip catching the first rose-gold rays of the rising sun while the lower slopes are still in deep blue ' +
  'shadow; long plumes of spindrift snow stream off the summit ridge in the wind. A ridge route zigzags up from the bottom of the image to the ' +
  'summit, and along it four tiny high-altitude camps, each a small cluster of tents glowing warm orange from within: one near the bottom, two ' +
  'at mid-height, the highest just below the summit pyramid. Sky: deep indigo at the top with the last stars, warming to rose and apricot behind ' +
  'the peak. Foreground at the bottom: a glacier and seracs in cold blue shadow. No people, no flags, no text, no frame, no border.'
const DRAPEAUX =
  'A single string of Tibetan prayer flags (lungta): about twelve small square cotton flags in the traditional order blue, white, red, green, ' +
  'yellow, repeating, hanging in a gentle sagging curve across the whole width of the canvas from the left edge to the right edge, fluttering in ' +
  'a strong wind, slightly faded and weathered, each printed with a small abstract wind-horse pattern (no readable script), on a thin dark cord. ' +
  'Painted in a luminous matte painting style, lit by a warm dawn light from the right. Background: a single perfectly flat, uniform chroma-key ' +
  'magenta (#FF00FF) filling the entire canvas edge to edge — no shadow, no glow. Do not use any pink or magenta on the flags. No text. Output ' +
  'one wide image (16:9 aspect ratio).'

/**
 * Babel : la tour elle-même. Jusqu'au 1er décembre 2026, le thème était la
 * bibliothèque de Borges, dessinée en CSS — du cuir et une lampe verte —, et
 * le propriétaire attendait la tour : « quelque chose de plus grandiose […]
 * plus liés à la tour de Babel », pour le thème le plus dur à gagner (les
 * douze maîtres des sentiers). Une ziggurat de Babylone enroulée en spirale,
 * dans l'esprit des grandes visions de la tour sans en recopier aucune ; son
 * feu au sommet, que la feuille fait respirer ; le haut du ciel calme, où
 * s'écrivent l'en-tête et la question. Choisie sur trois essais (0,43 $) :
 * une tour au milieu de sa ville sortait sage, un cylindre de taille moyenne ;
 * « unimaginably colossal » l'élargissait sans la grandir ; la tour qui sort
 * d'une mer de nuages, en « cinematic concept art », a donné le vertige. Elle
 * ne se repeint pas : un second tirage aurait une autre tour. Une machine neuve
 * la reprend de `retours/2026-12-01/babel/` (`babel-tour.webp`, et sa marche,
 * `marche-babel.webp`, à recopier dans `export/decors/originaux/`).
 */
const BABEL_TOUR =
  'Vertical painting (9:16, a phone wallpaper): the Tower of Babel above the clouds at dusk — an original, sublime, breathtaking composition, ' +
  'painted as epic cinematic concept art: a luminous, richly detailed digital matte painting with painterly realism, deep atmospheric perspective ' +
  'and golden god rays, in the grand tradition of the old-master visions of the tower but copying no existing painting. We are high in the sky: ' +
  'a boundless sea of clouds fills the lower third of the image, lit gold and rose by the setting sun, with a few gaps through which the tiny ' +
  'lights of the city of Babylon glimmer far, far below. Out of this sea of clouds rises the colossal tower, a man-made mountain, in the ' +
  'horizontal center: a gigantic spiralling ziggurat wound into a steep cone, its base wider than the image where it plunges into the clouds, ' +
  'terrace upon terrace narrowing upward, each terrace a ring of hundreds of tiny round arches and colonnades in warm sandstone and baked brick, ' +
  'a great ramp spiralling around it, hanging gardens trailing from its ledges, thin bands of lapis-blue glazed bricks with golden friezes, ' +
  'thousands of tiny warm lamps glowing in its arches; wisps of cloud cling to its flanks. Its unfinished summit — wooden scaffolding, tiny ' +
  'cranes, and a great beacon fire burning at the very top, throwing soft rays of light — stands about one quarter from the top of the image, ' +
  'catching the last golden light of the sun, which sets behind the tower and haloes it. Sky: deep indigo-violet at the top with the first ' +
  'stars, warming to rose and apricot toward the horizon; the top fifth of the image is calm, dark night sky, because text will be written over ' +
  'it. The scale is overwhelming, the detail endless, the mood awe and wonder. No people visible, no text, no letters, no inscriptions, no ' +
  'frame, no border. Output one vertical image (9:16 aspect ratio).'

/**
 * Le Grand Bleu : la pleine eau en plein jour, le souhait d'un joueur relayé
 * le 1er décembre 2026 (« un thème sur la plongée, genre requin baleine ») —
 * à l'opposé de l'Océan, ses abysses de nuit dessinés en CSS. Une baleine à
 * bosse et son petit dans le haut, sous les rayons de la surface, un récif de
 * corail sur les bords et en bas ; le haut de l'eau calme, où s'écrivent
 * l'en-tête et la question. Et à part, détouré sur son magenta, un
 * requin-baleine qui traverse la page de temps en temps.
 */
const GRAND_BLEU =
  'Vertical painting (9:16, a phone wallpaper): the open ocean seen while diving, in deep, clear, luminous blue water — an original, breathtaking yet ' +
  'serene underwater composition, painted as a luminous, richly detailed digital matte painting with cinematic light. Shafts of sunlight fall from the ' +
  'rippling surface far above and fan down through the blue; the top fifth of the image is calm, luminous water with soft light rays and nothing else, ' +
  'because text will be written over it. In the upper middle, a majestic humpback whale and her calf glide across the image, seen from slightly below, ' +
  'their long white pectoral fins spread like wings, catching the light. Lower, a giant manta ray drifts, a sea turtle swims, and a great silvery school ' +
  'of small fish swirls. Along both sides and the bottom of the image, a vibrant coral reef — brain corals, sea fans in coral pink and orange, anemones, ' +
  'sponges, small colourful reef fish —, falling away into the deep blue in the lower middle. Palette: deep sapphire and cobalt blue, turquoise near the ' +
  'surface, warm coral pink and orange on the reef, flecks of sunlight. No divers, no people, no boats, no text, no frame, no border. Output one vertical ' +
  'image (9:16 aspect ratio).'
/** Le requin-baleine, seul sur son magenta : détouré, il traverse la page de droite à gauche (`grandbleu.css`). */
const REQUIN_BALEINE =
  'A single whale shark — the gentle giant of the sea: a broad flat head, a wide mouth, a dark blue-grey back covered with a pattern of pale spots and ' +
  'thin stripes, a pale belly, a tall crescent tail — swimming from right to left, seen exactly from the side, its whole body inside the canvas with a ' +
  'small margin all around, lit by sunlight from above with soft caustic ripples of light on its back. Painted in a luminous, richly detailed digital ' +
  'matte painting style. Background: a single perfectly flat, uniform chroma-key magenta (#FF00FF) filling the entire canvas edge to edge — no water, ' +
  'no bubbles, no fish, no shadow, no glow. Do not use any pink, magenta or violet on the shark. No text. Output one wide image (16:9 aspect ratio).'

/**
 * L'Almanach (le 1er décembre 2026) : le souhait d'un joueur — « un thème qui
 * change non pas selon l'heure, mais selon le mois ou la saison […] avec des
 * éléments de décor selon les mois (Noël pour décembre, Halloween…) ». Une
 * cité-jardin du futur, peinte douze fois sur la même composition — la
 * technique du Ciel du jour : Pâques d'abord, puis chaque page repeinte
 * d'après elle. Chaque mois porte sa fête tout le mois (le choix du
 * propriétaire), sur l'arbre géant du milieu de la place.
 *
 * Choisie sur deux maquettes (`retours/2026-12-01/almanach/`) : un village en
 * livre d'images (« je ne suis pas fan, j'aurais plutôt vu un style futuriste,
 * j'en ai peu »), puis trois pistes du futur — la cité-jardin, la mégapole de
 * verre, le futur d'antan. La cité-jardin, parce que ses jardins disent la
 * saison : dans le verre et l'argent, les mois se ressemblaient.
 */
const ALMANACH_PAQUES =
  'Vertical painting (9:16, a phone wallpaper): a bright, optimistic city of the future where nature and technology live together, seen from ' +
  'a high garden balcony, painted as a luminous, richly detailed digital concept-art painting with soft painterly light — an original ' +
  'composition, imitating no existing film, game or studio. In the middle, a wide round plaza with a single giant tree at its centre; around it, ' +
  'tall white organic towers with rounded balconies overflowing with hanging gardens, glass greenhouse domes, slender wind turbines and solar ' +
  'sails; a transparent monorail tube curving gracefully between the towers; a calm canal with small white electric boats; in the distance, more ' +
  'green towers fading into a soft haze above a line of sea. In the foreground at the bottom, the smooth curved white-and-glass railing of the ' +
  'balcony with planters. The same place will be painted for every month of the year, so it is built to change with the seasons, and its ' +
  'centrepiece will be decorated for each month’s festival. The sky fills the top third of the image and stays calm and uncluttered, because ' +
  'text will be written over it. No people, no animals, no text, no letters, no numbers, no logos, no screens showing words, no frame, no ' +
  'border. Output one vertical image (9:16 aspect ratio). This is April, at Easter: the giant tree in fresh pale green leaves, cherry trees in ' +
  'pink blossom on every terrace, tulips in the planters, a few giant pastel Easter eggs glowing softly like light sculptures around the tree, ' +
  'two or three small drones carrying garlands of spring flowers, bright fresh morning light, a few small white clouds low on the horizon.'

/** Une page de l'Almanach, repeinte sur Pâques : la même cité, une autre saison et sa fête. */
const ALMANACH_MOIS = (saison: string) =>
  'Edit the attached painting: keep exactly the same composition — every tower, the giant tree at the centre of the plaza, the greenhouse ' +
  'domes, the wind turbines, the monorail, the canal, the distance and the balcony railing in the foreground at the same place and size — and ' +
  `the same painting style; remove the Easter eggs and change only the season and its festival: ${saison} The top third of the sky stays calm ` +
  'and uncluttered, because text will be written over it. No people, no animals, no text, no letters, no numbers. Output one vertical image ' +
  '(9:16 aspect ratio).'

/** Les douze pages, de janvier à décembre — mars et avril se partagent le printemps et Pâques, qui suit la lune (`shared/almanach.ts`). */
const ALMANACH: { page: CleDeLaPage; consigne: string }[] = [
  {
    page: 'nouvel-an',
    consigne: ALMANACH_MOIS(
      'it is January, on New Year’s Eve night. Deep winter: soft snow on every roof, terrace, greenhouse dome and on the balcony railing; the ' +
        'giant tree bare and wrapped in silver and white lights; brilliant fireworks bursting in gold, silver and rose low over the sea and ' +
        'between the towers — never in the top third of the image —, their reflections in the frozen canal; glowing warm windows; a few silver ' +
        'streamers caught on the balcony railing. A midnight-blue night sky with stars.',
    ),
  },
  {
    page: 'saint-valentin',
    consigne: ALMANACH_MOIS(
      'it is February, at Saint Valentine’s Day. Late winter: a light frost and thin melting snow on the terraces and the railing; the giant ' +
        'tree bare but hung with dozens of small glowing heart-shaped lanterns in red and pink; a few heart-shaped light sculptures floating over ' +
        'the plaza; red roses in the balcony planters and the first snowdrops; the canal reflecting rose-coloured lights; glowing warm windows. A ' +
        'soft violet and rose twilight sky with the first stars.',
    ),
  },
  {
    page: 'printemps',
    consigne: ALMANACH_MOIS(
      // Au premier tirage, mars sortait presque Pâques sans ses œufs : l'arbre déjà feuillu, les cerisiers en fleurs. Il se
      // dit nu, et les fleurs d'avril se disent absentes.
      'it is March, the very first days of spring, with no festival, clearly earlier in the year than the attached April painting: the ' +
        'giant tree is still BARE — dark branches with only tiny pale green buds, no leaves at all; no cherry trees in pink blossom anywhere, ' +
        'only a few white almond and magnolia blossoms on two or three terraces; the hanging gardens mostly bare green vines; crocuses and ' +
        'daffodils in the planters, no tulips; wet glistening paving and puddles on the plaza after a spring shower, a few raindrops still on ' +
        'the balcony glass; a soft rainbow low over the sea. Fresh, cool, pale morning light, a few small white clouds low on the horizon. No ' +
        'eggs, no decorations.',
    ),
  },
  { page: 'paques', consigne: ALMANACH_PAQUES },
  {
    page: 'mai',
    consigne: ALMANACH_MOIS(
      'it is May, late spring: everything in full bloom — the giant tree in dense fresh green leaves, wisteria cascading in purple from the ' +
        'towers, roses and peonies on every terrace, the hanging gardens lush; little bunches of lily of the valley in the balcony planters. ' +
        'Warm bright sunny morning light, a few small white clouds low on the horizon.',
    ),
  },
  {
    page: 'musique',
    consigne: ALMANACH_MOIS(
      'it is June, at the Fête de la musique, the longest day of the year. Early summer: the giant tree in deep green leaves; a small open-air ' +
        'stage under a light white canopy at the foot of the tree, with instruments waiting on it — a drum kit, a grand piano, guitars on stands, ' +
        'a cello; strings of little coloured lanterns over the plaza; a few gentle ripples of glowing light drifting between the towers like ' +
        'sound waves; flowers on every terrace. Warm golden early-evening sunlight, a clear calm sky.',
    ),
  },
  {
    page: 'ete',
    consigne: ALMANACH_MOIS(
      'it is July, the height of summer and the national holiday: a blazing sunny day under a deep blue sky; the canal turned into a sparkling ' +
        'bathing lagoon with a little sandy beach on the plaza, white parasols and deckchairs around the tree; the giant tree in full green, ' +
        'giving deep shade; sunflowers and lavender on the terraces; blue, white and red bunting strung across the plaza; little sailboats on the ' +
        'sea, a heat shimmer far away.',
    ),
  },
  {
    page: 'aout',
    consigne: ALMANACH_MOIS(
      'it is August, late summer at golden hour: the sun low over the sea, long warm golden light and long shadows; the giant tree deep green ' +
        'with its first golden leaves; lavender and ripe fruit on the terraces; the bathing lagoon still there, its parasols folded; paper ' +
        'lanterns starting to glow. A sky fading from gold to soft apricot, calm at the top.',
    ),
  },
  {
    page: 'rentree',
    consigne: ALMANACH_MOIS(
      'it is September, back to school. The first touches of autumn: a few leaves of the giant tree turning gold, apples ripening on the ' +
        'terrace trees; under the tree, a light glass school pavilion with big round windows; small drones carrying stacks of books and bundles ' +
        'of coloured pencils; a few colourful kites flying between the towers, below the top third of the image. Crisp clear morning light, a ' +
        'few small white clouds low on the horizon.',
    ),
  },
  {
    page: 'halloween',
    consigne: ALMANACH_MOIS(
      'it is October, at Halloween. Deep autumn: the giant tree ablaze in orange, red and gold leaves, leaves drifting over the plaza; glowing ' +
        'carved pumpkins everywhere — on the terraces, along the balcony railing, a big pile of them at the foot of the tree; orange and purple ' +
        'paper lanterns; small bat-shaped drones gliding between the towers; a light mist over the canal. A dramatic violet and orange dusk sky, ' +
        'a big full moon rising low over the sea.',
    ),
  },
  {
    page: 'novembre',
    consigne: ALMANACH_MOIS(
      'it is November, late autumn, with no festival: a soft rainy evening; the giant tree nearly bare, its last golden leaves on the wet ' +
        'plaza, which reflects the warm glowing windows; fog drifting between the towers; the canal grey and calm; chrysanthemums in the ' +
        'planters; little round lamps glowing along the walkways. A deep blue-grey dusk sky.',
    ),
  },
  {
    page: 'noel',
    consigne:
      'Edit the attached painting: keep exactly the same composition — every building, the centrepiece, the transport lines, the water, the ' +
      'distance and the foreground at the same place and size — and the same painting style; change only the season: it is December, at ' +
      'Christmas. Soft deep snow on every roof, terrace, ledge and on the foreground railing, a gentle snowfall; snow on every greenhouse dome ' +
      'and hanging garden; the canal half frozen, the lights reflected in it; the giant tree bare and wrapped in warm golden lights, a big ' +
      'glowing star at its top; garlands of light strung between the towers; a small Christmas market of glass kiosks around the tree; fir ' +
      'branches and red ribbons in the balcony planters. Glowing warm windows everywhere. A deep blue winter dusk sky with the first stars, calm ' +
      'and uncluttered at the top. No people, no animals, no text, no letters, no numbers. Output one vertical image (9:16 aspect ratio).',
  },
]

// ── Les Deux Bannières ────────────────────────────────────────────────────
// Deux factions d'un monde de légende, inventées : le propriétaire voulait le
// thème de son jeu préféré, et ses blasons — ceux de deux factions d'un jeu
// existant, des marques — ne se recopient pas. Les emblèmes ont été choisis
// sur une planche de six (le 19 novembre 2026,
// `retours/2026-11-19/deux-bannieres/`), et chaque image qui les porte les
// reçoit dessinés (`references`).

/** Un emblème de camp : ce que portent ses bannières, ses écus, sa marche — et, redessiné, sa plaque. */
const EMBLEME = (sujet: string) =>
  'A heraldic emblem for one of two rival factions of an epic fantasy world, to be shown on the banners, shields and name plates of a mobile quiz app. ' +
  'Painted like a richly crafted game emblem — bold, symmetric or near-symmetric, with crisp metallic edges and subtle bevels — but with a strong, simple ' +
  'silhouette that still reads as a tiny 24-pixel icon. Centered, filling about 80 % of a plain flat off-white (#f4efe6) background, no scene, no frame ' +
  'around the image, no text, no letters. An original design: it must not resemble any existing emblem, logo or crest from a video game, film or ' +
  `book. Output one square image (1:1).\n\n${sujet}`

/** Ce que les images des Deux Bannières disent de leurs deux emblèmes, joints dans cet ordre après leur source. */
const LES_DEUX_EMBLEMES = (premier: string) =>
  `The ${premier} and the next attached images are the two faction sigils: the first — a black boar head with ivory tusks on a red spiked shield — ` +
  'is the sigil of the war clans of the Ember; the second — a golden lion rampant on an azure shield — is the sigil of the Azure kingdom. Paint every ' +
  'red-and-black banner, shield and emblem of the clans with the first, and every blue-and-gold one of the kingdom with the second, faithfully, as ' +
  'painted heraldry. No other emblem, symbol or crest anywhere — in particular no existing faction emblem from any video game.'

/**
 * L'esquisse : la frontière de la maquette, celle que le propriétaire a
 * choisie (« La frontière OK », le 19 novembre 2026), peinte avec les
 * emblèmes de la maquette — d'autres, depuis remplacés. Elle ne se repeint
 * pas : la frontière part d'elle, et un second tirage aurait une autre
 * composition. Une machine neuve la reprend de la maquette gardée, avec les
 * deux emblèmes choisis (`retours/2026-11-19/deux-bannieres/maquette/` :
 * `bannieres-esquisse.webp`, `embleme-clans.webp`, `embleme-royaume.webp`,
 * à recopier dans `export/decors/originaux/` sous leur nom) — sans rien
 * repayer.
 */
const FRONTIERE_ESQUISSE =
  'Vertical painted backdrop (9:16) for a mobile quiz app theme called « The Two Banners »: an epic high-fantasy world where two rival factions face each ' +
  'other. The war clans of the Ember: red-rock canyons, fortified war camps of hide tents, spiked wooden palisades, horned totem poles, roaring braziers, ' +
  'tall red-and-black war banners bearing their sigil. The Azure kingdom: white stone towers with blue slate roofs and golden domes, glowing cathedral ' +
  'windows, tall blue-and-gold banners bearing their sigil. Composition: the frontier at dusk, the two factions face to face across a deep valley — the ' +
  'Ember’s canyon cliffs and war camp climbing the left edge, the Azure towers and banners climbing the right edge; at the top, a dramatic sky split ' +
  'between ember-red clouds on the left and deep azure with the first stars on the right, a huge pale moon in the center; at the bottom, a stone bridge ' +
  'over the chasm where the torches of both armies meet. The middle of the image is calm, dark, softly lit shadow — mist over a valley — because text ' +
  'will be written over it: the beauties are along the left and right edges, at the top and at the bottom. Painted in a luminous, richly detailed matte ' +
  'painting style, dramatic and warm. Every design is original: imitate no existing video game, film, book or card game — no existing faction emblem, no ' +
  'existing logo, no existing character. No text, no letters, no frame, no border. Output one vertical image (9:16 aspect ratio).'

/** La frontière : l'esquisse, ses blasons repeints aux emblèmes choisis, rien d'autre. */
const FRONTIERE =
  'The first attached image is a finished painted backdrop for a mobile quiz app. Repaint it exactly — the same composition, the same places, the same ' +
  'light, colors and brushwork, the same camps, towers, bridge, moon and sky — changing only the heraldry: the emblems painted on its banners and shields. ' +
  `${LES_DEUX_EMBLEMES('second')} Keep the middle of the image calm and dark. No text, no letters, no frame, no border. Output one vertical image (9:16 aspect ratio).`

/**
 * Un fond de carte : le prénom et tout le reste s'écrivent par-dessus, à
 * l'encre claire (`.carte-fond`, `styles.css`) — l'image reste sombre et
 * calme en son milieu, ses beautés vers les bords et le bas.
 */
const FOND_DE_CARTE = (sujet: string) =>
  'Vertical painting (2:3) used as the background of a player’s profile card in a party quiz game. The card’s text is written over it in light ' +
  `ink, so the whole image stays dark and calm in its middle, with its richest details toward the edges and the bottom. ${sujet} Painted as a ` +
  'rich, luminous digital painting with fine gold-leaf accents. No people, no text, no letters, no numerals, no inscriptions, no frame, no border.'

/**
 * Les fonds du trésor : introuvables en boutique, ils ne sortent que du coffre
 * de la semaine (`shared/coffre.ts`) — deux rares, deux épiques, deux
 * légendaires, chacun sa palette, loin des sept d'avant. Le nom est la clé de
 * `shared/fonds.ts` ; la classe de la carte, `.fond-<clé>`.
 */
export const FONDS_DU_TRESOR: { cle: string; sujet: string }[] = [
  {
    cle: 'voie-lactee',
    sujet:
      'The Milky Way: a perfectly still alpine lake at night between two dark mountain slopes, the Milky Way arching across a deep indigo sky full of stars, mirrored in the black water at the bottom; a few dark pines on the shores, a faint violet and teal nebular glow; the middle of the image is calm night sky. Palette: indigo, violet, silver starlight and a touch of gold.',
  },
  {
    cle: 'lanternes',
    sujet:
      'The Lantern Garden: a Japanese garden at night, round glowing paper lanterns hanging from the dark branches of maple trees along both sides (plain lanterns, no writing on them), a small vermilion arched bridge over a still pond at the bottom where koi glint gold, a few floating candle lanterns on the water; the middle is soft dark night air. Palette: deep indigo, warm amber lantern light, vermilion and gold.',
  },
  {
    cle: 'abysses',
    sujet:
      'The Abyss: the deep ocean, pale shafts of light falling from far above into dark teal water, translucent bioluminescent jellyfish drifting along both sides with glowing cyan tendrils, and at the very bottom a half-buried ancient treasure chest spilling gold coins among corals and swaying seaweed; the middle is calm deep water. Palette: abyssal blue, teal, cyan glow and gold.',
  },
  {
    cle: 'bibliotheque',
    sujet:
      'The Enchanted Library: an endless old library seen in perspective, towering walnut bookshelves rising on both sides into darkness, floating lit candles, a few open books flying like birds with fluttering blank pages, warm golden dust in the air, a reading desk with a brass astrolabe at the bottom; the middle is a calm dark nave of shadow. Palette: walnut brown, deep green, warm candlelight and gold.',
  },
  {
    cle: 'dragon',
    sujet:
      // Le premier essai l'avait posé dans un panneau de laque — un cadre noir, un filet d'or, des coins arrondis, du blanc
      // aux angles : la carte a déjà son bord. La consigne le lui interdit en toutes lettres.
      'The Golden Dragon: a long Eastern dragon with scales of burnished gold leaf coiling along the edges of the image through dark storm clouds, its head near a top corner, its claw holding a luminous pearl near the bottom, crimson silk ribbons and small stylized clouds, in the spirit of Asian lacquer art; the middle stays dark cloud. The painting fills the whole canvas and bleeds off all four edges: it is not a lacquer panel or a screen — no border around it, no gold fillet, no rounded corners, no margin. Palette: black lacquer, crimson and burnished gold.',
  },
  {
    cle: 'cite-celeste',
    sujet:
      'The Sky City: floating islands carrying a white palace with golden domes high above a sea of clouds at sunset, waterfalls pouring from the islands into the clouds, a few birds far away; the islands sit toward the top and the edges, the clouds glow at the bottom; the middle is calm twilight sky. Palette: rose, lilac, peach and gold.',
  },
]

/**
 * Les fonds du puits du Sphinx, peints (le 30 novembre 2026 : « des fonds de cartes supplémentaires et plus jolis […]
 * en récompense pour le puits », le propriétaire). Dessinés en CSS le 29, ils étaient les moins beaux de la collection
 * — une grille brune, des cercles, un bleu presque vide — alors qu'ils se gagnent en descendant. Une scène par strate,
 * de plus en plus profonde et sombre, la nuit et l'or du Sphinx : trois essais d'abord, jugés sur une vraie carte
 * (la Margelle, la Nappe, le Sanctuaire : « c'est top ; go »), puis la série. Rangés dans l'ordre de la descente,
 * leur palette suit la teinte de leur strate (`shared/puits/strates.ts`). Le nom est la clé de `shared/fonds.ts` ;
 * la classe de la carte, `.fond-<clé>`.
 */
export const FONDS_DU_PUITS_PEINTS: { cle: string; sujet: string }[] = [
  {
    cle: 'margelle',
    sujet:
      'The Rim of the Well: the round rim of an ancient, very deep well built of worn sandstone blocks, seen close and from slightly above along the bottom of the image, its stones carved with purely ornamental bands (no readable hieroglyphs, no script), an old wooden pulley and a coiled rope resting on it, two bronze torches burning on either side; beyond it, far away on the desert horizon, the silhouette of a great Sphinx and two pyramids under a dusk sky of deep violet fading to amber, the first stars appearing; the middle is calm darkening sky. Palette: sandstone ochre, dusk violet, amber torchlight and gold.',
  },
  {
    cle: 'calcaire',
    sujet:
      'The Limestone Grotto: a cave of pale cream-white limestone just below the desert, slender stalactites hanging in clusters from the vault at the top, stalagmites and smooth flowstone terraces like frozen waterfalls rising along both edges, tiny pools of still water at the bottom catching the light, a single shaft of warm daylight falling from a crack far above, a few bronze torches; the middle is calm soft shadow. Palette: ivory and cream limestone, warm grey shadow, honey torchlight and gold.',
  },
  {
    cle: 'descente',
    sujet:
      'The Descent: a narrow spiral staircase carved into the red clay wall of the well, winding down and around into deep darkness, its steps worn smooth, old handprints and footprints pressed into the clay along the walls, bronze torches fixed at each turn lighting the curve of the stairs in warm pools, roots hanging from above near the top; the steps run along the edges and the bottom, the middle is the calm dark shaft of the well. Palette: terracotta and red clay, deep umber shadow, amber torchlight and gold.',
  },
  {
    cle: 'nappe',
    sujet:
      'The Underground Lake: a vast cavern far beneath the desert, a perfectly still black lake filling the bottom of the image and mirroring everything, the flames of bronze torches fixed to the rock walls on both sides reflected as long golden streaks on the water, ancient carved sandstone pillars half-sunk in the lake along the edges, slender stalactites hanging from the vault at the top, a single drop falling and spreading one faint glowing ripple; the middle is calm dark water and shadow. Palette: blue-black water, deep teal, amber torchlight and gold.',
  },
  {
    cle: 'labyrinthe',
    sujet:
      'The Labyrinth: a vast granite labyrinth deep underground seen from high above at an angle, its high grey stone walls drawing winding corridors that recede into darkness, tiny bronze torches burning at a few crossings, one corridor lit by a trail of golden light, a faint red thread lying along a passage near the bottom, massive granite pillars rising on both edges toward a dark vault; the middle is calm shadowed corridors. Palette: granite grey with a hint of mauve, deep blue-grey shadow, amber torchlight and gold.',
  },
  {
    cle: 'obsidienne',
    sujet:
      'The Obsidian Cavern: a cavern of black volcanic glass, its walls made of sharp glossy obsidian shards and polished facets that mirror the light like dark mirrors, violet and purple reflections gliding over the glass, a few bronze torches whose flames are multiplied endlessly in the facets, a narrow path of black stone at the bottom; the shards frame the edges and the top, the middle is calm deep violet darkness. Palette: black glass, deep violet and amethyst reflections, amber torchlight and gold.',
  },
  {
    cle: 'magma',
    sujet:
      'The Magma River: a river of glowing molten lava flowing slowly along the bottom of the image under a vault of black basalt columns, the orange glow lighting the hexagonal columns from below, embers and sparks rising, an ancient stone bridge with carved ornamental bands (no script) crossing the lava, heat haze; the basalt frames the edges and the top, the middle is calm dark smoky air lit faintly orange. Palette: black basalt, molten orange and vermilion, ember red and gold.',
  },
  {
    cle: 'sans-fond',
    sujet:
      'The Bottomless Abyss: looking straight down an endless circular shaft far below all the strata, the round walls of rock ringed with faint bands of every color passed on the way down — sand, clay, water-blue, granite, violet glass, ember — growing ever darker as they recede, a spiral of tiny torch flames winding down the walls into the depths, and at the very centre far, far below a single faint golden glow like a distant star; the walls frame the whole image, the middle is the deep dark well. Palette: near-black depths, faint strata colors, a single point of gold.',
  },
  {
    cle: 'sanctuaire',
    sujet:
      'The Sphinx’s Sanctuary: the secret hall deep beneath the desert where the Sphinx keeps its riddles — colossal sandstone columns rising on both sides into darkness, tall niches in the walls stacked with rolled papyrus scrolls and sealed clay tablets, far away at the end of the hall a great stone sphinx lying in a pool of warm golden light, bronze braziers burning, and at the bottom a low stone altar with an unrolled blank papyrus and a few scattered golden keys; the walls carry purely ornamental carved bands, no readable hieroglyphs, no script; the middle is calm warm shadow. Palette: deep lapis-blue shadow, sandstone ochre, amber firelight and gold.',
  },
]

/**
 * Le fond du butin de l'Invasion (le 6 décembre 2026, `shared/invasion.ts`) : La Terre rallumée, à qui a mené cinq
 * assauts quand le serveur reprend son septième territoire. Ce que la saison raconte — les Amnésiens repoussés, le
 * savoir du monde qui revient : la face nocturne de la Terre qui se rallume ville après ville, le vaisseau-mère en
 * morceaux qui s'éloigne. La Terre en bas, sous la carte ; le haut, l'espace calme où s'écrit le prénom. Ni la raie
 * de la Mémoire du monde, qui la survole sur son avatar : chacun son image. Le nom est la clé de `shared/fonds.ts`.
 */
export const FONDS_DE_L_INVASION: { cle: string; sujet: string }[] = [
  {
    cle: 'terre-rallumee',
    sujet:
      'The Earth Relit, after an alien invasion has been pushed back: the night side of planet Earth seen from orbit, filling the bottom of the image with its great curve, its continents lighting up again city by city — a wave of warm golden city lights spreading across them like a sunrise of lights, threads of light linking the cities like a web of knowledge; the thin glowing blue line of the atmosphere along its curve, and on its far edge the first sliver of a real sunrise; a faint green aurora near the pole; high in the dark sky, small and far away, the shattered pieces of a vanquished dark angular alien mothership drifting off among the stars; the middle and the top are calm, deep, starry space. Palette: deep navy and black space, teal atmosphere, warm gold city lights.',
  },
]

/**
 * La carte habitée de l'Invasion (le 6 décembre 2026 ; le propriétaire : « la carte, on ne sait pas trop ce que l'on
 * fait et ce n'est pas assez "habité" […] j'aimerais pouvoir me projeter sur qui je combats ! »). Quatre images : la
 * carte de nuit, peinte sur son croquis — ses terres tracées autour des points des territoires
 * (`croquis-de-l-invasion.ts`) : un planisphère peint d'après des mots les aurait mis ailleurs —, et les trois
 * figures de l'ennemi, détourées, que la carte pose sur ses territoires : l'Amnésien sur un territoire envahi, le
 * Colosse sur un bastion, le vaisseau-mère dans son coin du ciel. Les Amnésiens sont de l'espèce du Transfuge, le
 * compagnon du butin (`compagnons.ts`) — un des leurs, passé de notre côté — : son vert d'eau, sans sa douceur. Leur
 * vert interdit le fond vert : magenta.
 */
const CARTE_DE_L_INVASION =
  'The first attached image is a rough layout sketch of a map: the pale grey shapes are the lands, the dark blue is the sea. Repaint it as a ' +
  'beautiful painted map of a stylized world at night, seen straight from above, like the board of a premium board game about an alien ' +
  'invasion of Earth: keep every land exactly where the sketch puts it, at the same size and with roughly the same outline, only softened into ' +
  'natural coastlines with small bays, capes and a few tiny islands; add no land in the sea, remove none, and keep the sea between the lands. ' +
  'The sea: deep midnight navy, with a very subtle painted swell and faint starlight glints. The lands: dark slate-blue and charcoal terrain with ' +
  'soft painted relief — low mountain ridges, dark forests as texture, a dusting of snow on the northern lands (it is winter, at Christmas) —, ' +
  'their coastlines traced by a thin, soft, warm golden glow, and very faint tiny warm city lights scattered sparsely inland. A few thin wisps ' +
  'of night cloud drift over the sea. The whole map stays dark, calm and low in contrast, so that small markers placed on it later remain ' +
  'readable: no bright spot, no glare. Painted in a luminous matte painting style. No text, no letters, no labels, no names, no borders between ' +
  'countries, no grid, no compass rose, no markers, no pins, no icons, no characters, no creatures, no ships, no frame, no border, no vignette. ' +
  'Output one image (5:4 aspect ratio).'

/**
 * Le monde de la carte plein écran (le 10 décembre 2026 ; le propriétaire : « lorsque l'on clique sur l'invasion on
 * soit vraiment dans la carte, et que l'on bouge pour voir les pays », puis, parmi les propositions, un fond peint sous
 * des contours tracés par le code). Ses vrais contours, resserrés autour de la France (`monde-de-l-invasion.ts`) : la
 * page redessine leurs traits par-dessus la peinture, nets à tout zoom — ses côtes doivent tomber où le croquis les met.
 * La même nuit que la carte d'avant, plus sombre encore : le brouillard et la lumière se posent dessus.
 */
const MONDE_DE_L_INVASION =
  'The first attached image is a precise layout sketch of a world map: the pale grey shapes are the lands, the dark blue is the sea. Repaint it ' +
  'as a beautiful painted map of the world at night, seen straight from above, like the board of a premium board game about an alien invasion of ' +
  'Earth. This painting will sit exactly under thin coastline outlines drawn on top of it, so trace every coastline exactly along the edge of ' +
  'the grey shapes of the sketch — the same place, the same size, the same outline, every peninsula, gulf and island where the sketch draws it; ' +
  'do not move, enlarge, shrink, simplify or reshape any land, add no land in the sea, remove none. The sea: deep midnight navy, with a very ' +
  'subtle painted swell and faint starlight glints, a little lighter near the coasts. The lands: dark slate-blue and charcoal terrain with soft ' +
  'painted relief — mountain ranges where real mountains are, dark forests and plains as texture, deserts slightly warmer, a dusting of snow on ' +
  'the northern lands (it is winter, at Christmas) —, and very faint tiny warm city lights scattered sparsely inland. A few thin wisps of night ' +
  'cloud drift over the oceans. The whole map stays dark, calm and low in contrast, so that a fog, a golden light and small markers placed on it ' +
  'later remain readable: no bright spot, no glare, no glow along the coasts. Painted in a luminous matte painting style. No text, no letters, no ' +
  'labels, no names, no borders between countries, no grid, no meridians, no compass rose, no markers, no pins, no icons, no characters, no ' +
  'creatures, no ships, no frame, no border, no vignette. Output one image (3:2 aspect ratio).'

/** Ce que les trois figures partagent : un style, un fond, et qu'elles se lisent en icône sur la carte. */
const FIGURE_DE_L_INVASION = (sujet: string) =>
  `${sujet}\n\nA bold, readable silhouette that still reads when shrunk to a tiny icon on a map: crisp edges, strong cyan rim light, no thin ` +
  'trailing details reaching the edges of the canvas. Painted in a luminous matte painting style, like a premium board game piece. Background: ' +
  'a single perfectly flat, uniform chroma-key magenta (#FF00FF) filling the entire canvas edge to edge — no ground, no cast shadow, no glow or ' +
  'mist spilling onto the background. Do not use any pink, magenta or violet on the subject. No text, no letters. Output one square image ' +
  '(1:1 aspect ratio).'

const AMNESIEN = FIGURE_DE_L_INVASION(
  'One menacing alien invader, an original design: an Amnésien, of the swarm that devours the memory of the world. It is of the same species as ' +
    'a small, cute, round sea-green alien with axolotl-like frills — but this one is a grown, hostile soldier of the swarm: a hovering, hunched ' +
    'creature with smooth dark teal-green skin (from #1f6f63 to #35a58f), its body tapering below into a short tail of dense teal mist instead of ' +
    'legs; a big round head with two large glowing eyes of cold pale cyan, without pupils, menacing but never gory; six long tattered frills ' +
    'spread around its head like dark fins, their edges glowing faint cyan; two long thin arms with three clawed fingers reaching forward, one ' +
    'claw clutching a small swirling orb of warm golden light — a stolen memory, held close to its body. Three-quarter front view, facing the ' +
    'viewer, the whole creature centered and filling about 80% of the canvas.',
)

const COLOSSE = FIGURE_DE_L_INVASION(
  'One colossal alien warlord guarding a stronghold, an original design: an Amnésien colossus, of the same teal-green alien species with ' +
    'axolotl-like frills, but immense and armored — its massive body clad in dark angular alien armor plates with thin glowing cyan seams, a ' +
    'crown of six huge frills raised behind its head like a spiked collar, two glowing cold pale-cyan eyes without pupils, its arms crossed, ' +
    'immovable; it rises out of a wide, solid fortress of jagged dark obsidian-teal crystal spires that forms its base. Front view, the whole ' +
    'figure and its crystal base centered and inside the canvas, filling about 85% of its height.',
)

/** Les trois figures, dans l'ordre de `invasion-peinte.ts`. */
const FIGURES_DE_L_INVASION = ['invasion-amnesien', 'invasion-colosse', 'invasion-vaisseau'] as const

/**
 * Les poses de l'arrivée des Amnésiens — l'animation qui les présente (le
 * propriétaire, le 12 décembre 2026 : « les amnésiens qui viennent et qui
 * disent "Mouahaha, nous allons voler tout votre savoir" un peu sur le ton
 * humoristique », puis « est ce que l'on pourrait pas faire de l'animation
 * carrément ? pas forcément en ayant à peindre le tout ») : quelques poses
 * clés par personnage, que la page enchaîne — le reste (rebonds, tremblements)
 * est du code. Chacune se repeint D'APRÈS la figure livrée (`source`), à la
 * même place dans la toile : d'après des mots, le modèle inventerait un autre
 * Amnésien, et deux poses ne se superposeraient plus. Jamais « cute » : il
 * ferait dériver vers le Transfuge du butin, qui reste un secret. Sans bouche,
 * comme l'original : nommée, le modèle en peint une différente à chaque pose.
 */
const POSE_DE_L_INVASION = (qui: string, pose: string) =>
  `Edit the attached image: keep exactly the same character — ${qui}, the same colors, the same glowing pale-cyan pupil-less eyes, the same ` +
  'painted matte style and strong cyan rim light, the same size and the same position in the canvas — but change its pose: ' +
  `${pose} It has no visible mouth, as in the original: its expression is carried by its eyes, its frills and its body language. Comical and ` +
  'expressive, with the exaggerated body language of a pompous cartoon villain; never gory, never frightening for a child. Keep the ' +
  'background a single perfectly flat, uniform chroma-key magenta (#FF00FF) filling the entire canvas edge to edge — no ground, no cast ' +
  'shadow, no glow or mist spilling onto the background; no pink, magenta or violet on the subject. No text, no letters, no speech bubble, ' +
  'no motion lines, no sweat drops, no symbols. Output one square image (1:1 aspect ratio).'
const LE_CHEF = 'the armored alien warlord rising out of its fortress of dark crystal spires, with the same armor plates and cyan seams, the same crown of frills and the same crystal base, unchanged'
const LE_SECOND = 'the hovering teal-green alien with tattered axolotl-like frills, long thin clawed arms and a tail of teal mist'
export const POSES_DE_L_ARRIVEE: { nom: string; source: (typeof FIGURES_DE_L_INVASION)[number]; pose: string }[] = [
  {
    nom: 'invasion-chef-rire',
    source: 'invasion-colosse',
    pose:
      'it throws its helmeted head far back in a huge theatrical villain laugh, its chest puffed out, both armored arms raised wide with ' +
      'clenched fists shaking at the sky, its frills flared out — pompous and ridiculous.',
  },
  {
    nom: 'invasion-chef-menace',
    source: 'invasion-colosse',
    pose:
      'it leans forward toward the viewer in the middle of a grandiose, self-important speech, its right arm stretched out with one clawed ' +
      'armored finger pointing straight at the viewer, its left fist planted on its hip, its eyes narrowed into two glowing slits.',
  },
  {
    nom: 'invasion-chef-oubli',
    source: 'invasion-colosse',
    pose:
      'it is frozen in the middle of its speech, having suddenly forgotten its words: one armored hand scratches the side of its helmet, the ' +
      'other arm hangs limp, its head is tilted to one side, its two eyes are wide, round and blank, its frills droop down — confused and sheepish.',
  },
  {
    nom: 'invasion-chef-stupeur',
    source: 'invasion-colosse',
    pose:
      'it recoils in a comical double take, leaning back, both armored arms flung up in alarm with open clawed hands, its two eyes huge and ' +
      'perfectly round, its frills standing straight up.',
  },
  {
    nom: 'invasion-second-souffle',
    source: 'invasion-amnesien',
    pose:
      'it leans far to its left, as toward someone much taller standing beside it, one clawed hand cupped beside its head like someone ' +
      'whispering a discreet reminder, its eyes half closed and glancing sideways, the golden orb hidden behind its back — tactful and sheepish.',
  },
  {
    nom: 'invasion-second-chapardeur',
    source: 'invasion-amnesien',
    pose:
      // Sans « on tiptoe » : le premier essai lui a peint deux jambes de grenouille, et une bouche en coin.
      'it is seen in full profile, gliding fast to the right like a sneaky burglar, hunched low and stretched forward, the swirling golden ' +
      'orb tucked tightly under one arm, its other arm reaching ahead, its one visible eye squinting slyly. It has no legs and no feet: below ' +
      'its waist its body still tapers into a tail of teal mist, as in the original, streaming out horizontally behind it.',
  },
  {
    nom: 'invasion-second-surpris',
    source: 'invasion-amnesien',
    pose:
      'it is frozen in mid-air, caught red-handed, its head turned sharply to face the viewer, its two eyes huge and perfectly round with ' +
      'surprise, its six frills standing straight up, both clawed hands raised and open, the golden orb slipping from its grasp.',
  },
  {
    nom: 'invasion-second-rire',
    source: 'invasion-amnesien',
    pose:
      'it shakes with gleeful villain laughter, its head thrown back, its eyes squeezed into two glowing upturned crescents, one clawed hand ' +
      'on its belly and the other holding the golden orb high above its head like a trophy.',
  },
]
/** Ce que l'arrivée charge : les deux figures au repos et leurs poses, toutes dans la même toile. */
const POSES_AU_CADRE = ['invasion-colosse', 'invasion-amnesien', ...POSES_DE_L_ARRIVEE.map(p => p.nom)]
/** Le nom d'une pose dans `invasion-peinte.ts` : « chef », « chef-rire », « second », « second-souffle ». */
const cleDeLaPose = (nom: string) => (nom === 'invasion-colosse' ? 'chef' : nom === 'invasion-amnesien' ? 'second' : nom.replace(/^invasion-/, ''))

const VAISSEAU_MERE = FIGURE_DE_L_INVASION(
  'One huge alien mothership, an original design, seen from slightly below in three-quarter view: a dark angular hull of layered black-teal ' +
    'metal plates, like a great flattened shell crowned by jagged spires, rows of tiny cold cyan lights along its rims, and underneath a large ' +
    'glowing teal core, like a cold eye. The whole ship centered, filling about 85% of the width of the canvas.',
)

/**
 * Les fonds des savoirs, que la boutique vend (le souhait du propriétaire du
 * 15 octobre 2026 : « de la variété par rapport à ce que l'on a déjà », « en
 * rapport avec les thèmes des catégories ») : un par catégorie
 * (`shared/categories.ts`), chacun sa palette et son sujet, loin des treize
 * fonds d'avant — trois nuits étoilées, un théâtre, une bibliothèque — et des
 * thèmes de la boutique : la Savane plutôt que la Jungle, la terre battue
 * plutôt que le Stade, la table de jeux plutôt que le néon de l'Arcade, les
 * Années folles plutôt que le Carnaval. Le nom est la clé de
 * `shared/fonds.ts` ; la classe de la carte, `.fond-<clé>`.
 */
export const FONDS_DES_SAVOIRS: { cle: string; sujet: string }[] = [
  {
    cle: 'musee',
    sujet:
      'The Museum at Night: the great hall of an old museum after closing time, cold moonlight falling through a vaulted glass-and-iron roof at the top, the huge skeleton of a dinosaur arching along one side, white marble statues on pedestals and gilded picture frames holding abstract paintings along the other, an antique globe and a suspended model of the planets, a polished checkerboard marble floor at the bottom; the middle is calm shadowed air. Palette: moonlit blue-grey, white marble and warm gold.',
  },
  {
    cle: 'egypte',
    sujet:
      'The Egyptian Temple: a hypostyle hall of colossal sandstone columns with papyrus capitals receding on both sides, their shafts covered with purely ornamental carved patterns (no readable hieroglyphs, no script), two colossal seated statues of pharaohs flanking a far doorway that glows with warm light, flames in bronze braziers, a golden scarab amulet, a canopic jar and gold treasures at the bottom; the middle is calm warm shadow. Palette: sandstone ochre, turquoise and lapis-blue accents, amber torchlight and gold.',
  },
  {
    cle: 'navigateurs',
    sujet:
      'The Navigators’ Chart: an antique hand-painted sea chart on dark aged parchment filling the whole canvas, a large ornate compass rose with gilded points near the bottom, fine rhumb lines radiating across the sea, a sailing galleon and a coiling sea serpent along the edges, stylized coastlines and small islands, a brass navigator’s divider and a spyglass lying on the chart at the bottom; strictly no lettering, no labels, no place names and no numbers anywhere on the map; the middle is calm, empty dark sea. Palette: deep teal sea, sepia parchment, burnt umber and gold.',
  },
  {
    cle: 'foudre',
    sujet:
      'The Lightning Laboratory: a nineteenth-century scientist’s laboratory at night, a great copper Tesla coil on one side throwing branching violet-white electric arcs toward a brass sphere on the other side, glass vacuum tubes glowing blue, a brass orrery, glass flasks and coils of copper wire on a workbench at the bottom; the middle is calm dark air crossed only by a faint thin spark. Palette: deep violet, electric blue, copper and brass.',
  },
  {
    cle: 'savane',
    sujet:
      'The Savanna at Dusk: the African savanna after sunset, the silhouettes of flat-topped acacia trees on both sides, a giraffe and a family of elephants walking in silhouette along the bottom, tall golden grass, a huge pale moon rising near the top among the first stars, a last band of orange and violet light low on the horizon; the middle is calm deepening twilight sky. Palette: indigo dusk, burnt orange, ochre grass and gold.',
  },
  {
    cle: 'salle-obscure',
    sujet:
      'The Picture Palace: an empty old cinema in darkness, the long beam of a film projector crossing the image diagonally from a small window high on one side, dust motes sparkling in the beam, strips of film and reels unspooling along the edges, rows of red velvet seats at the bottom, golden art-deco wall sconces glowing softly; the screen itself is out of view; the middle is calm darkness. Palette: black, crimson velvet, warm amber light and gold.',
  },
  {
    cle: 'jazz',
    sujet:
      'The Jazz Club: an empty, intimate jazz club at midnight, a golden saxophone and a double bass resting on a little stage on one side, the curve of a black grand piano with gleaming keys at the bottom, a vinyl record and a few sheets of blank staff paper (no notes, no writing), soft violet and blue light through drifting smoke, small round tables with candles; the middle is calm smoky shadow. Palette: midnight blue, violet, warm brass and gold.',
  },
  {
    cle: 'vitrail',
    sujet:
      'The Stained Glass: inside a gothic cathedral at dusk, a great rose window of stained glass glowing in jewel colors near the top, tall lancet windows of stained glass along both sides casting pools of colored light onto stone pillars, rows of small candles flickering at the bottom; the glass shows abstract geometric and floral patterns only (no figures, no faces, no letters); the middle is calm dark stone and shadow. Palette: ruby, sapphire, emerald and amber glass, dark stone and gold.',
  },
  {
    cle: 'terre-battue',
    sujet:
      'The Clay Court: a grand tennis stadium at dusk seen from the stands, the warm terracotta clay court with crisp white lines and the net at the bottom, a few yellow tennis balls and a wooden racket resting on the clay in the foreground, the empty bottle-green stands curving around, tall floodlights just switching on at the top corners in a deep blue evening sky; no logos, no advertising, no scoreboard; the middle is calm darkening sky. Palette: terracotta orange, bottle green, dusk blue and gold.',
  },
  {
    cle: 'epices',
    sujet:
      'The Spice Market: a covered oriental spice market at night, conical heaps of saffron, paprika, turmeric and cinnamon in copper bowls and wooden barrels at the bottom, hanging pierced-brass lanterns casting star-shaped patterns of light on the walls, strings of dried red chili peppers, sacks of dried rosebuds and star anise, a steaming copper teapot; the middle is calm warm shadow. Palette: saffron yellow, paprika red, cinnamon brown, copper and gold.',
  },
  {
    cle: 'table-de-jeux',
    sujet:
      'The Game Table: a cozy game room at night, a large wooden table covered in green felt at the bottom with a chessboard, carved chess pieces, scattered dice of many shapes, a fan of playing cards with blank faces and game tokens, a vintage pinball machine glowing softly on one side, shelves of plain board game boxes without titles along the other, a warm lamp hanging from the top; the middle is calm warm shadow. Palette: walnut brown, felt green, warm lamplight and gold.',
  },
  {
    cle: 'annees-folles',
    sujet:
      'The Roaring Twenties: a grand art-deco ballroom after midnight, empty of guests, a tall tower of champagne coupes sparkling at the bottom, black-and-gold geometric art-deco patterns and sunburst motifs along the edges, strings of pearls and white ostrich feathers, gold streamers and confetti drifting, a crystal chandelier glowing at the top; the middle is calm dark shadow. Palette: black, champagne gold, ivory and a touch of emerald.',
  },
]

/**
 * Un coffre de la semaine, peint fermé sur un fond uni qu'on détoure, puis
 * repeint ouvert sur la même pose. Ni lueur ni rayon : la lumière qui en
 * jaillit, les rayons et les étincelles sont ceux de la page, qui les anime
 * (`components/Coffre.tsx`) — peints, ils se seraient mêlés au fond uni, et
 * la page n'aurait plus su les éteindre. Assez petit dans le carré pour que
 * le couvercle ouvert y tienne, à la même place fermé et ouvert : les deux
 * se posent l'un sur l'autre.
 */
const COFFRE_FERME = (matiere: string) =>
  'A single treasure chest for the reward screen of a mobile party quiz game, shown alone and centered, seen from the front and slightly above ' +
  `(a three-quarter view), its lid closed. ${matiere} The chest sits in the lower half of the square canvas and fills about 55% of its width, ` +
  'with empty background above it (room for its lid to open later). Painted as a rich, luminous, highly detailed digital painting with crisp ' +
  'edges, warm light from the upper left, deep shadows inside the carvings. Background: a single perfectly flat, uniform chroma-key magenta ' +
  '(#FF00FF) filling the entire canvas edge to edge — no floor, no shadow, no glow, no sparkles, no scenery. Do not use any pink or magenta on ' +
  'the chest. No text, no letters, no numerals. Output one square image (1:1 aspect ratio).'
const COFFRE_OUVERT =
  'Edit the attached image: keep exactly the same treasure chest — the same materials, ornaments, colors and lighting, the same size and position ' +
  'in the canvas, the same three-quarter view — but with its lid thrown wide open, swung back on its hinges, so that we look inside: a dark ' +
  'velvet interior holding a heap of gold coins and a few jewels that catch the light. Do not add any glow, light beams, sparkles or magic ' +
  'effects. Keep the background a single perfectly flat, uniform chroma-key magenta (#FF00FF) filling the entire canvas edge to edge. No text. ' +
  'Output one square image (1:1 aspect ratio).'

/** Les quatre rangs du coffre (`RANGS_DU_COFFRE`, `shared/coffre.ts`) : du plus humble au plus somptueux. */
export const COFFRES_A_PEINDRE: { rang: string; matiere: string }[] = [
  {
    rang: 'bois',
    matiere: 'A sturdy, humble chest of weathered oak planks bound with dark iron bands, iron corner plates with round rivets and a simple iron padlock; charming and well-used.',
  },
  {
    rang: 'argent',
    matiere:
      'A chest of dark polished walnut bound with engraved silver bands, silver filigree corners and a silver lock set with a small blue sapphire; elegant and cool-toned.',
  },
  {
    rang: 'or',
    matiere:
      'A chest of deep red lacquered wood bound with ornate burnished gold bands, gold filigree corners, a gold lock set with a large emerald, and a row of small rubies along the lid; rich and warm.',
  },
  {
    rang: 'royal',
    matiere:
      'A royal chest of midnight-blue enamel and gold, encrusted with sapphires, rubies and amethysts, small golden crowns on its corners, and a lock shaped like a radiant golden sun around a great diamond; magnificent and precious.',
  },
]

/**
 * Une marche du podium, peinte sur le croquis (`gabarit-marche.ts`) : la
 * face avant à sa place, l'avatar debout au milieu du dessus, le décor sur
 * ses deux coins, le rang posé par la page dans le médaillon. Le fond uni est
 * celui que le thème ne porte pas : le vert pour les roses et les violets, le
 * magenta pour les autres — le détourage efface le fond et ses traits.
 */
// Le rappel de géométrie, le 20 novembre 2026 : repeintes avec de petits objets aux coins, quinze marches sur
// trente-sept se sont peintes en boîtes entières, leur pied visible, leur dessus vu d'en haut, leur médaillon plus bas
// que le cercle — un milieu vide invitait le modèle à montrer le dessus. Au premier passage, sept sur trente-cinq.
const MARCHE = (sujet: string, finition: string, fond: FondDUneMarche) => {
  const couleur = fond === 'magenta' ? 'magenta (#FF00FF)' : 'green (#00FF00)'
  const interdit = fond === 'magenta' ? 'pink, magenta or violet' : 'green'
  return (
    'Paint one step of a winners podium for a mobile party quiz game, following the attached layout sketch exactly. The sketch is drawn in ' +
    `darker lines on a flat chroma-key ${couleur} background: the large rectangle is the front face of the step, and it continues past the bottom ` +
    'edge of the canvas (we never see its base); the narrow band just above it is the flat top surface, seen slightly from above; the circle is ' +
    'an empty round medallion on the front face; the two small, low dashed boxes at the outer top corners are the only places where decorations ' +
    'stand, on the top surface; the wide crossed dashed box in the middle must stay completely empty, because the winner floats there. Paint the step exactly over the sketch — the same position, the same size, the same proportions, its front face filling the ' +
    'rectangle edge to edge — and let no sketch line remain visible. Strictly front-facing and orthographic, like an architectural elevation: ' +
    'only the front face and the narrow top band are visible — no side faces, no box corners in perspective, no visible base, no floor; the ' +
    'front face reaches the left, right and bottom edges of the rectangle, and the bottom edge of the image cuts it, like a tall plinth seen from ' +
    'close: its lower edge is never visible. The dashed boxes and the cross are only guides: paint nothing along them, no dashed line, no frame.\n\n' +
    `${sujet}\n\nThe decorations are small and low: one single small object per corner, standing inside the small dashed box at that ` +
    'outer corner and no taller than it; nothing stands above those boxes, nothing hangs down the sides of the step. The wide middle of the top ' +
    'surface stays bare and open, so the winner has room to breathe.\n\nGeometry first, whatever the theme: the step is seen strictly from the ' +
    'front, like a flat elevation drawing — its front face is exactly the large rectangle of the sketch and runs down past the bottom edge of the ' +
    'image (never show its base or its bottom edge); the top surface is only the thin band of the sketch, seen almost edge-on, never a deep ' +
    'surface seen from above; the medallion sits exactly on the circle of the sketch, at the same size. Small objects on the corners change ' +
    `none of this.\n\n${finition} The medallion is exactly the circle of the sketch — the same place, the same size, near the top of the front ` +
    'face —, and its center stays a plain, calm, uncluttered disc: a number will be placed on it later.\n\n' +
    'Painted in a luminous, richly detailed storybook miniature diorama style, crisp readable shapes at small size, soft light from the upper ' +
    `left. No light rays, no beams, no glow spilling onto the background. Background: keep the single perfectly flat, uniform chroma-key ${couleur} ` +
    `filling the entire canvas edge to edge around the step — no floor, no shadow, no gradient. Do not use any ${interdit} in the subject. No ` +
    'text, no letters, no numbers, no digits, no frame, no border. Portrait image, 3:4 aspect ratio.'
  )
}

/**
 * La finition d'une marche suit la rareté de son thème : un thème qui se
 * gagne, ou qui coûte cher, a la plus belle (« par rapport à ceux qui sont dur
 * à obtenir je veux que ce soit encore plus beau », le propriétaire). Velours,
 * celle de qui n'a pas de plaque, a la finition des offerts : personne n'y a
 * l'air d'avoir moins.
 */
const FINITIONS: Record<string, string> = {
  offert:
    'Craft: elegant and simple — a handsome step in fine materials with a small well-chosen object on each top corner; the medallion has a simple rim in the material of the step.',
  commune:
    'Craft: charming and simple — a handsome step with a small well-chosen object on each top corner, clean shapes, modest materials; the medallion has a simple rim in the material of the step.',
  peucommune:
    'Craft: richer — finer details on the front face, quality materials, a little sparkle; the medallion has a neat carved rim.',
  rare: 'Craft: precious — fine materials, intricate ornament along the edges of the front face and around the medallion, delicate details, a soft warm inner glow from the theme’s own light sources; the medallion has a fine gilded rim.',
  epique:
    'Craft: spectacular — luminous precious materials, intricate sculpted or inlaid ornament all over the front face, glowing accents and a few sparkles on the front face; the medallion has a gilded rim set with small gems.',
  legendaire:
    'Craft: a legendary masterpiece — the most precious and magnificent podium step imaginable: jewel-like gilded and gem-set ornament, breathtaking detail, radiant light, its two small corner objects tiny exquisite jewels; the medallion is framed by an ornate gold rim set with gems.',
  gagne:
    'Craft: a legendary masterpiece, a trophy that only the most dedicated players ever earn — the most precious and magnificent podium step imaginable: jewel-like gilded and gem-set ornament, breathtaking detail, radiant light, its two small corner objects tiny exquisite jewels, a fine filigree of gold leaf running along every edge; the medallion is framed by an ornate gold rim set with gems and tiny rays of gold.',
}

/**
 * Les trente-cinq marches : une par thème du catalogue (`shared/themes.ts`),
 * Velours compris, que porte qui n'a pas de plaque. Le sujet dit la matière
 * de la marche et ce qui se tient sur ses deux coins ; sa palette, les
 * couleurs de la plaque du thème (`styles.css`, `.plaque-<clé>`).
 */
export const MARCHES_A_PEINDRE: { cle: string; fond: FondDUneMarche; sujet: string; references?: string[] }[] = [
  {
    cle: 'velours',
    fond: 'vert',
    sujet:
      'Theme — Velvet, the house theme of a night party quiz: the step is draped in deep wine and plum velvet whose heavy soft folds hang over its front, with champagne-gold braided trim and small tassels along the top edge, a row of small brass studs, a small gilded finial on each top corner; elegant and warm, like a theatre stage at night. Palette: near-black plum (#1c1416), wine-red velvet, champagne gold (#d4b06a).',
  },
  {
    cle: 'ivoire',
    fond: 'magenta',
    sujet:
      'Theme — Ivory, the daylight version of the house theme: the front face of the step is a wall of polished ivory marble with soft veins, gilded edges and a carved classical moulding along its top; on its top corners, one small object each: a small golden laurel wreath on one side, a little sprig of white flowers on the other. Palette: ivory (#f9f5ec), warm gold (#ac8536), soft beige.',
  },
  {
    cle: 'cahier',
    fond: 'magenta',
    sujet:
      // Repeinte deux fois le 20 novembre 2026 : « bound by a notebook edge » donnait un cahier posé, vu d'en haut, et un
      // médaillon en double anneau décalé — la face est une page plate, le dessus la tranche du cahier, vue de face.
      'Theme — the French school notebook: the front face of the step is one flat page of crisp white paper ruled in the French Seyès grid (fine blue lines) with a red margin line down its left side, pinned flat like a sheet on a wall, filling the rectangle edge to edge; the top band is only the thin cobalt-blue edge of the notebook, seen edge-on; the medallion is a single plain ring drawn in blue ink on the paper, exactly the circle of the sketch; on its top corners, one small object each: a four-colour ballpoint pen lying on one side, a small eraser on the other. No writing anywhere. Palette: paper white (#fdfdf8), ink blue (#2342a8), a red margin line.',
  },
  {
    cle: 'carnet',
    fond: 'magenta',
    sujet:
      'Theme — the travel journal: the step is wrapped in kraft paper, stamped with travel stamps made only of abstract shapes and wavy lines (no text), a postage stamp and a luggage label; on its top corners, one small object each: a small vintage typewriter on one side, a brass compass on the other. Palette: kraft (#e8d9ba), rust red (#b5452f), dark brown.',
  },
  {
    cle: 'guinguette',
    fond: 'magenta',
    sujet:
      // Le kiosque à piliers et sa guirlande de fanions sous le dessus repoussaient le médaillon au milieu de la face
      // (le 20 novembre 2026) : une face pleine, les ampoules sur l'arête seulement, le médaillon en haut.
      'Theme — the Guinguette, a 1930s French riverside open-air dance hall on a summer night: the front face of the step is one solid panel of navy painted wood, with slim cream pilasters at its two sides, filling the rectangle edge to edge; a string of small warm festoon bulbs runs only along the edge of its top band, nothing hangs below it; the medallion is a round cream-rimmed navy plaque near the top of the front face, exactly the circle of the sketch; on its top corners, one small object each: a tiny accordion on one side, a straw boater hat on the other. Palette: night navy (#14213d), warm yellow light (#ffd166), cream.',
  },
  {
    cle: 'pyjama',
    fond: 'magenta',
    sujet:
      // Le coussin rebondi et sa lune brodée faisaient descendre le médaillon (le 20 novembre 2026) : un panneau plat,
      // le médaillon un rond brodé en haut, les étoiles autour.
      'Theme — the Pyjama, a gentle bedtime night: the front face of the step is a flat quilted panel of deep indigo-blue fabric, filling the rectangle edge to edge, little stars stitched on it in peach thread, a satin piping along its edges; the medallion is a round patch with a peach piped rim near the top of the front face, exactly the circle of the sketch; on its top corners, one small object each: a tiny fluffy sheep on one side, a small sleepy moon night-lamp on the other. Palette: deep indigo blue (#1f1b3a), peach (#ffdcaa), cream.',
  },
  {
    cle: 'stade',
    fond: 'magenta',
    sujet:
      // Le gazon du dessus se peignait en terrain vu d'en haut, la marche tombait au milieu de l'image (le
      // 20 novembre 2026) : le gazon n'est plus que la bande mince du dessus.
      'Theme — the Stadium, a night match under the floodlights: the front face of the step is the dark green painted wall of a stadium stand with a lime-green trim and two thin white stripes, filling the rectangle edge to edge; its top band is only a thin strip of green turf seen edge-on; the medallion is a round dark green badge with a lime rim near the top of the front face, exactly the circle of the sketch; on its top corners, one small object each: a small leather football on one side, a little trophy cup on the other. No digits. Palette: deep pitch green (#0e2616), lime (#e8ff47), white.',
  },
  {
    cle: 'jungle',
    fond: 'magenta',
    sujet:
      'Theme — the Jungle: the step is carved from ancient mossy stone, with moss and small ferns growing on its front face; on its top corners, one small object each: a tiny colourful parrot on one side, a small white orchid on the other. Palette: deep emerald and jungle greens, warm golden light (#f6c052).',
  },
  {
    cle: 'ocean',
    fond: 'magenta',
    sujet:
      'Theme — the Ocean, the abyss: the step is a block of pale stone under the sea, encrusted with coral; on its top corners, one small object each: a small cluster of orange coral on one side, a little seahorse on the other. Palette: deep teal-black (#03202b), glowing aqua (#5ff2da), warm coral orange accents.',
  },
  {
    cle: 'patisserie',
    fond: 'vert',
    sujet:
      'Theme — the Pastry tea room: the step is a tiered cream cake with smooth vanilla icing, raspberry glaze dripping along its top edge and piped cream rosettes; on its top corners, one small object each: a small stack of macarons on one side, a little porcelain teacup on the other. Palette: cream (#fff7f0), raspberry (#b0305a), soft rose, chocolate brown.',
  },
  {
    cle: 'gameboy',
    fond: 'magenta',
    sujet:
      'Theme — the pocket game console: the whole step is chunky pixel art drawn with exactly four shades of green (#0f380f, #306230, #8bac0f, #9bbc0f) — a pixel brick block with a little pixel border; on its top corners, one small object each: a pixel mushroom on one side, a spinning pixel coin on the other. Only those four greens, crisp square pixels.',
  },
  {
    cle: 'foret',
    fond: 'magenta',
    sujet:
      'Theme — the Russet forest on an autumn afternoon: the step is carved from a thick oak stump with its bark and growth rings, moss along its base; on its top corners, one small object each: a little hedgehog on one side, a small red-capped mushroom on the other. Palette: cream (#f7ead8), rust (#b8481a), warm browns and gold.',
  },
  {
    cle: 'carnaval',
    fond: 'vert',
    sujet:
      'Theme — the Carnival: the step is painted with bold harlequin diamonds in purple, gold and turquoise-blue, gold trim along its edges; on its top corners, one small object each: a small Venetian carnival mask on one side, a little burst of streamers on the other. Palette: cream (#fff6e9), deep purple (#6a24a0), gold, turquoise blue.',
  },
  {
    cle: 'plage',
    fond: 'magenta',
    sujet:
      'Theme — the Beach in summer: the step is a little beach cabin painted with wide blue and white stripes, its top covered with golden sand; on its top corners, one small object each: a small beach ball on one side, a little sandcastle on the other. Palette: warm sand (#fff4dc), deep sea blue (#0f3b4a), sunny orange (#ffb347).',
  },
  {
    cle: 'licorne',
    fond: 'vert',
    sujet:
      'Theme — the Unicorn: the step is iridescent mother-of-pearl with holographic pastel reflections (lilac, pink, sky blue), its edges trimmed with pearls; on its top corners, one small object each: a small white unicorn on one side, a little rainbow cloud on the other. Palette: pearl white (#fbf6ff), lilac (#d7a8ff), violet (#9b2fc0), soft pink and sky blue.',
  },
  {
    cle: 'heros',
    fond: 'magenta',
    sujet:
      'Theme — the comic book Hero: the step is drawn like a comic book panel come to life, thick black ink outlines, bold flat colours and halftone dots, a jagged action burst shape on its front (shape only, no letters); on its top corners, one small object each: a little hero mask on one side, a small lightning bolt on the other. Palette: pale yellow (#fff4c7), hero red (#d61f26), black ink, a touch of blue.',
  },
  {
    cle: 'grimoire',
    fond: 'magenta',
    sujet:
      'Theme — the Grimoire: the step is a giant closed spellbook of worn red-brown leather with brass corners and a brass clasp, the gilded edges of its parchment pages showing; on its top corners, one small object each: a quill in an inkwell on one side, a small potion bottle on the other. Palette: parchment (#efe2c2), deep red (#8b1e1e), brass, dark brown.',
  },
  {
    cle: 'filmnoir',
    fond: 'magenta',
    sujet:
      'Theme — the Film noir, in black and white only, with a single colour, red: the front face of the step is the dark polished wooden front of a detective’s desk, filling the rectangle edge to edge, the slanted shadows of venetian blinds across its front, raindrops beading on it; on its top corners, one small object each: a fedora hat on one side, a single red rose on the other. Everything in black, white and greys, except the rose. Palette: black (#111111), greys, white, one red (#ff4a4a).',
  },
  {
    cle: 'disco',
    fond: 'vert',
    sujet:
      'Theme — the Disco: the step is a glowing dance floor block whose front face is made of lit square tiles in gold, pink and violet, with chrome edges; on its top corners, one small object each: a small sparkling mirror ball on one side, a pair of small roller skates on the other. Palette: deep night violet (#1a0b2e), gold (#ffd866), hot pink, violet.',
  },
  {
    cle: 'halloween',
    fond: 'vert',
    sujet:
      'Theme — Halloween, a haunted manor: the step is old dark stone and rotting wood draped with cobwebs, a little iron-barred window glowing orange on its side; on its top corners, one small object each: a small glowing jack-o’-lantern on one side, a tiny black cat on the other. Palette: night purple (#120a18), pumpkin orange (#ff8c1a), bone white.',
  },
  {
    cle: 'neige',
    fond: 'magenta',
    sujet:
      // Repeinte le 19 novembre 2026 : son médaillon sortait plus grand et plus bas que le cercle, puis un ovale de
      // travers, sa face se rétrécissait sous les glaçons, puis les cases en pointillés du croquis se peignaient sur sa
      // neige — la consigne dit la face pleine, le médaillon et un dessus de neige nu.
      'Theme — the Snowy winter night: the front face of the step is one wide wall of blue ice and packed snow, frost patterns on it, filling the rectangle edge to edge, a few short icicles hanging only from the edge of its top band, and the top band itself plain smooth snow with nothing drawn on it — no line, no dash, no frame, no box; the medallion is a perfectly round porthole of clear ice with a thin silver rim, exactly the circle of the sketch; on its top corners, one small object each: a small snow-covered fir tree on one side, a little snowman with a scarf on the other. Palette: midnight blue (#0b1627), ice blue (#a8dcff), white.',
  },
  {
    cle: 'cerisiers',
    fond: 'vert',
    sujet:
      'Theme — the Cherry blossoms of hanami: the step is a black lacquered Japanese wooden platform with fine gold accents; on its top corners, one small object each: a small blossoming cherry branch on one side, a tiny stone lantern on the other. Palette: lacquer black, gold, blossom pink (#f4a6bd), deep rose (#a82d5a).',
  },
  {
    cle: 'neon',
    fond: 'vert',
    sujet:
      'Theme — the Neon arcade, cyberpunk: the front face of the step is a wall of dark metal panels like the front of a futuristic arcade tower, its edges outlined by glowing hot-pink and violet neon tubes, tiny lit windows, cables and vents, a faint glowing grid; on its top corners, one small object each: a tiny neon skyscraper on one side, a small friendly robot on the other. Palette: near-black indigo (#0b0616), hot pink (#ff3fd8), violet, a touch of cyan.',
  },
  {
    cle: 'olympe',
    fond: 'magenta',
    sujet:
      'Theme — Mount Olympus: the front face of the step is a wall of white veined marble with a Greek key frieze inlaid in gold along its top and slender fluted pilasters at its two sides; on its top corners, one small object each: a small golden lyre on one side, a small Greek amphora on the other. Palette: marble white (#f4f2ee), gold (#c9a23a), deep navy (#1f2a36).',
  },
  {
    cle: 'braises',
    fond: 'magenta',
    sujet:
      'Theme — the Embers of the Phoenix: the step is dark volcanic stone cracked with veins of glowing embers, small flames licking its top edge; on its top corners, one small object each: a small fiery phoenix on one side, a little nest of glowing coals on the other. Palette: charcoal black (#140806), ember orange (#ff6a1a), gold, deep red.',
  },
  {
    cle: 'cosmos',
    fond: 'vert',
    sujet:
      'Theme — the Cosmos: the step is a slab of dark crystal full of stars and swirling nebulae in violet, blue and pink, its edges catching starlight; on its top corners, one small object each: a small ringed planet on one side, a tiny comet on the other. Palette: deep space (#070b1f), periwinkle violet (#8f7bff), blue, pink.',
  },
  {
    cle: 'feudartifice',
    fond: 'vert',
    sujet:
      'Theme — the New Year’s fireworks at midnight: the step is a midnight-blue rooftop terrace with a gold balustrade; on its top corners, one small object each: a tiny clock tower on one side, a pair of champagne coupes on the other. Palette: midnight blue (#0a0f2c), gold (#ffcf5a), white, red, blue.',
  },
  {
    cle: 'aurore',
    fond: 'magenta',
    sujet:
      'Theme — the Northern lights: the step is a block of snow and clear blue ice with frosted edges, the green and teal ribbons of the aurora reflected in its ice; on its top corners, one small object each: a small snow-covered fir tree on one side, a little wooden cabin with a glowing window on the other. Palette: arctic night (#06141f), aurora mint (#6bffc2), teal, ice white.',
  },
  {
    cle: 'kintsugi',
    fond: 'magenta',
    sujet:
      'Theme — Kintsugi: the front face of the step is a wall of matte black ceramic, cracked and repaired with shining veins of gold that flow like rivers across it; on its top corners, one small object each: a tiny bonsai pine in a small gold-mended pot on one side, a small black tea bowl mended with gold on the other. Serene and precious. Palette: black, charcoal, warm gold (#e0b54a).',
  },
  {
    cle: 'theatre',
    fond: 'vert',
    sujet:
      // La scène en miniature mettait le médaillon dans son ouverture, au milieu de la face (le 20 novembre 2026) : il
      // est pendu au sommet du cadre de scène.
      'Theme — the Grand theatre: the front face of the step is a miniature stage, framed by a gilded carved proscenium that fills the rectangle edge to edge, crimson velvet curtains drawn and tied on both sides with gold ropes, a row of small glowing footlights along the edge of its top band; the medallion is a gilded round cartouche set at the top centre of the proscenium arch, exactly the circle of the sketch, and nothing else round on the front; on its top corners, one small object each: small golden comedy and tragedy masks on one side, a tiny candelabra on the other. Palette: theatre crimson (#1c0508 in the shadows), velvet red, gold (#e0b34a).',
  },
  // Les Deux Bannières : une marche par camp, chacune son emblème dessiné (`LES_DEUX_EMBLEMES`), joint après le croquis.
  {
    cle: 'bannieres-clans',
    fond: 'magenta',
    references: ['embleme-clans', 'embleme-royaume'],
    sujet:
      'Theme — The Two Banners, the war clans of the Ember: the front face of the step is a wall of dark riveted iron plates and rough red canyon rock, bound by spiked iron bands, with carved bone and curved tusk ornaments at its two upper corners; on its top corners, one small object each: a small roaring iron brazier on one side, a short red-and-black war banner bearing the clans’ sigil — the boar head of the second attached image — on the other. Palette: ember red (#c8361e), black iron, bone ivory, ember orange (#f08a3a).',
  },
  {
    cle: 'bannieres-royaume',
    fond: 'magenta',
    references: ['embleme-clans', 'embleme-royaume'],
    sujet:
      'Theme — The Two Banners, the Azure kingdom: the front face of the step is a wall of white carved stone with fine gold tracery and deep blue enamel inlays, a gilded moulding along its top; on its top corners, one small object each: a short blue-and-gold banner bearing the kingdom’s sigil — the golden lion rampant of the third attached image — on one side, a small gilded kite shield bearing the same lion on the other. Palette: azure blue (#2f6fd1), gold (#d4a24c), white stone.',
  },
  {
    cle: 'grandbleu',
    fond: 'magenta',
    sujet:
      // Pas de corail rose sur le magenta du croquis : le détourage l'aurait pris pour du fond. Au premier tirage, sa
      // face ne prenait que 82 % de la largeur, et un pointillé du croquis restait sous la moulure : elle se dit pleine ;
      // au deuxième, la marche montait au-dessus du croquis, son hublot plus grand que le cercle : il se dit petit.
      'Theme — the Great Blue, the open ocean in daylight: the front face of the step is one wide flat wall of deep ocean-blue sea glass, as wide as the whole rectangle of the sketch — its left and right edges exactly on the sides of the rectangle —, with ripples of sunlight (caustics) dancing across it, fine mother-of-pearl wave inlays and a thin gilded moulding along its top; no dashed line, no stitching, no seam anywhere; the medallion is a SMALL round brass porthole ringed with rivets, deep blue water inside, exactly the circle of the sketch — the same place and the same size, about a quarter of the width of the face, not bigger —; the top surface of the step is exactly the thin band of the sketch, at the same height, never higher; on its top corners, one small object each: a tiny whale tail (fluke) of blue glass rising from a little splash on one side, a small cluster of orange coral with a tiny yellow reef fish on the other. Palette: deep sapphire (#061c34), turquoise light, warm orange coral (#ff8c6b), brass gold.',
  },
  {
    cle: 'almanach',
    fond: 'magenta',
    // Ni rose ni magenta sur la marche : le détourage l'aurait pris pour du fond — les fleurs du coin sont blanches.
    sujet:
      'Theme — the Almanac, a garden city of the future painted for every month of the year: the front face of the step is one smooth flat wall of white organic ceramic, as wide as the whole rectangle of the sketch — its left and right edges exactly on the sides of the rectangle —, with a narrow living band of tiny hanging-garden greenery along its top moulding and four thin inlaid glass seams across it in the colours of the four seasons (pale spring green, summer gold, autumn orange, winter ice blue); no dashed line, no seam of the sketch anywhere; the medallion is a SMALL round window of glass ringed in brushed silver, showing a tiny tree whose crown is split into four quarters — white blossom, green leaves, orange leaves, snow —, exactly the circle of the sketch — the same place and the same size, about a quarter of the width of the face, not bigger —; the top surface of the step is exactly the thin band of the sketch, at the same height, never higher; on its top corners, one small object each: a tiny round white planter with a little tree in white blossom on one side, a tiny tree dusted with snow and wrapped in warm golden fairy lights on the other. Palette: white ceramic, garden green (#237a57), warm gold lights (#f2c464), night teal (#0c1a24).',
  },
  {
    cle: 'babel',
    fond: 'magenta',
    // Repeinte le 1er décembre 2026, avec le thème : la bibliothèque de livres reliés a laissé place à la tour. Au
    // premier tirage, son médaillon de lapis faisait la moitié de la face, sous le cercle : il se dit petit, et haut.
    sujet:
      'Theme — Babel, the Tower of Babel above the clouds, earned by mastering all twelve paths of knowledge: the front face of the step is one terrace of the tower, a flat wall of warm sunlit sandstone and baked brick filling the rectangle edge to edge; along its top moulding runs a narrow band of lapis-blue glazed bricks with tiny golden rosettes; below the medallion, across the lower half of the face, a row of small round arches glowing with tiny warm lamps. The medallion is SMALL and HIGH: a round plaque of lapis-blue glazed brick ringed in gold, only about a quarter of the width of the face, sitting just under the lapis band, exactly the circle of the sketch — not bigger, not lower. On its top corners, one small object each: a tiny spiralling ziggurat tower with a little flame at its tip on one side, a small golden brazier with a steady flame on the other. Palette: night indigo (#121531), sandstone gold (#e8b85a), lapis blue (#2f4fae), warm lamp light.',
  },
  {
    cle: 'horloge',
    fond: 'magenta',
    sujet:
      'Theme — the Astronomical clock, earned by winning the daily quiz fifty times: the step is lapis-lazuli blue enamel and gold, a ring of the twelve zodiac signs in gold leaf circling the medallion, gilded clockwork ornaments; on its top corners, one small object each: a small golden armillary sphere on one side, a little gilded astrolabe on the other. Palette: lapis blue (#0a1024), gold (#e4c06a), ivory.',
  },
  {
    cle: 'ciel',
    fond: 'magenta',
    sujet:
      'Theme — the Sky of the day, earned by playing thirty days in a row: the step is a window onto a luminous painted landscape of rolling hills and a river under a golden sky, framed in deep blue and gold; on its top corners, one small object each: a small radiant golden sun on one side, a small silver crescent moon on the other. Palette: deep blue (#0e1430), gold (#f6cd78), sky blue, warm dawn tones.',
  },
  {
    cle: 'heures',
    fond: 'magenta',
    sujet:
      // « The step is a page » faisait tenir une page debout au milieu du dessus (le 20 novembre 2026) : la page
      // couvre la face, et rien ne monte du dessus que ses deux petits objets.
      'Theme — the Very Rich Hours, a fifteenth-century illuminated manuscript, earned by completing the whole calendar: the front face of the step is covered by an illuminated vellum panel with a border of lapis-lazuli blue and burnished gold leaf, fine gothic filigree and painted acanthus, filling the rectangle edge to edge; nothing stands up from the top band except the two small corner objects — no page, no panel, no sign in the middle; on its top corners, one small object each: a tiny gothic castle on one side, a small golden sun on the other. Palette: vellum (#f3e8cf), lapis blue (#1e4091), burnished gold (#c19a3e), vermilion.',
  },
  {
    cle: 'sommet',
    fond: 'magenta',
    sujet:
      'Theme — the Summit, earned by a twenty-question streak: the step is carved from a block of mountain granite with snow and ice on its top; on its top corners, one small object each: a small snowy peak with a tiny orange tent on one side, a short string of tiny prayer flags on the other. Palette: night blue (#0b1322), dawn apricot (#f2a65a), snow white.',
  },
  {
    cle: 'papyrus',
    fond: 'magenta',
    sujet:
      // Les deux thèmes du puits du Sphinx : un objet bas par coin, rien devant la face (la leçon du piège « Une marche du
      // podium est une peinture »). Pas de vrais signes : des hiéroglyphes abstraits, ni lisibles ni lettres.
      'Theme — the Papyrus, the scribe’s scroll, earned by descending to depth forty in the Sphinx’s well: the front face of the step is one flat block of pale cream limestone engraved with abstract hieroglyph-like carvings (invented decorative signs only — nothing readable, no real hieroglyphs, no letters), filling the rectangle edge to edge, with a fine band of lapis-lazuli blue and gold along its top moulding; the medallion is a round limestone plaque ringed in gold and lapis, exactly the circle of the sketch; on its top corners, one small object each: a tiny rolled papyrus scroll on one side, a small scribe’s inkwell with a reed pen on the other. Palette: papyrus cream (#ebdcb0), ink brown (#3a2512), lapis blue (#1c3f94), a touch of red ochre (#9a3a1c), gold.',
  },
  {
    cle: 'nuitdusphinx',
    fond: 'magenta',
    sujet:
      'Theme — the Night of the Sphinx, earned by descending to depth eighty in the Sphinx’s well: the front face of the step is one flat block of deep midnight-blue basalt inlaid with fine gold lines and tiny gold stars, filling the rectangle edge to edge, with a gilded moulding along its top; the medallion is a round gold plaque, exactly the circle of the sketch; on its top corners, one small object each: a small gold sphinx lying down, seen from the side, on one side, a small lit oil lamp with a tiny steady flame on the other. Palette: night blue-black (#0a0f20), warm gold (#d9b56a), pale gold (#f3dea6).',
  },
  {
    cle: 'lesignal',
    fond: 'magenta',
    // Le butin de l'Invasion (le 6 décembre 2026) : la console de nuit qui a rallié la résistance. Sa face se dit pleine
    // et son médaillon petit, la leçon du Grand Bleu et de l'Almanach ; ses ondes gravées à plat, jamais en rayons qui
    // déborderaient sur le fond. Au premier tirage, la balise était un pylône en treillis deux fois plus haut que sa
    // case, ses jours roses du magenta du fond : elle se dit basse et pleine, pas plus haute que le micro.
    sujet:
      'Theme — the Signal, the night radio console that rallied the resistance against an alien invasion, earned only together by the players of an Invasion season: the front face of the step is one flat panel of dark navy-black brushed metal, as wide as the whole rectangle of the sketch — its left and right edges exactly on the sides of the rectangle —, filling it edge to edge, with fine concentric arcs of radio waves engraved flat across it in glowing phosphor teal, a thin glowing teal oscilloscope waveform line running across its lower half, a row of tiny round amber indicator lights along its gilded top moulding; no dashed line, no seam of the sketch anywhere; the medallion is a SMALL round dial of glass ringed in gold and brushed steel, a calm dark teal glow inside, exactly the circle of the sketch — the same place and the same size, about a quarter of the width of the face, not bigger —; the top surface of the step is exactly the thin band of the sketch, at the same height, never higher; on its top corners, one small, low object each, both no taller than the small dashed boxes: a small vintage brass radio microphone on one side, and on the other a small squat signal beacon — a round amber lamp inside a little brass cage on a short solid brass base, no taller than the microphone, no tower, no mast, no lattice, no openwork. Palette: navy black (#050b14), phosphor teal (#2fe0c4), warm amber (#ffc15e), brushed steel, gold.',
  },
]

// Une marche par plaque du catalogue — par camp pour les Deux Bannières —,
// le Velours compris, et rien de plus : un thème de plus sans sa marche, et
// son podium n'aurait pas d'image.
{
  const attendues = ['velours', ...PLAQUES.map(p => p.cle)].sort().join()
  const peintes = MARCHES_A_PEINDRE.map(m => m.cle).sort().join()
  if (attendues !== peintes) throw new Error(`MARCHES_A_PEINDRE ne suit pas THEMES (shared/themes.ts) : ${peintes} ≠ ${attendues}`)
}

/** La finition d'une marche : la rareté de son thème, ou « gagne » pour un thème qui se gagne. */
const finitionDe = (cle: string) => {
  const t = THEMES.find(x => x.key === themeDeLaPlaque(cle))!
  return FINITIONS[t.gagne ? 'gagne' : t.rarete]
}

const TRAVAUX: Travail[] = [
  ...PAGES_A_PEINDRE.flatMap(p => [
    {
      nom: `calendrier-${p.mois}`,
      groupe: 'calendrier' as const,
      format: '1:1' as const,
      taille: '1K' as const,
      consigne: `${ENLUMINURE}\n\nThe zodiac signs in the tympanum: ${p.signes}.\n\nThe scene of the month: ${p.scene}\n\nOutput one square image (1:1 aspect ratio).`,
    },
    { nom: `calendrier-${p.mois}-doree`, groupe: 'calendrier' as const, format: '1:1' as const, taille: '1K' as const, source: `calendrier-${p.mois}`, consigne: DOREE },
  ]),
  { nom: 'horloge-cadran-or', groupe: 'horloge', format: '1:1', taille: '2K', consigne: CADRAN_D_OR },
  { nom: 'horloge-cadran-nuit', groupe: 'horloge', format: '1:1', taille: '2K', source: 'horloge-cadran-or', consigne: CADRAN_DE_NUIT },
  { nom: 'horloge-cadran', groupe: 'horloge', format: '1:1', taille: '2K', source: 'horloge-cadran-nuit', consigne: ZODIAQUE },
  {
    nom: 'horloge-heures',
    groupe: 'horloge',
    format: '1:1',
    taille: '1K',
    consigne: AIGUILLE(
      'the hour hand: a sturdy arm ending in a small gilded human hand with a pointing index finger, and a radiant golden sun disc with a serene face set halfway along the arm',
    ),
  },
  {
    nom: 'horloge-minutes',
    groupe: 'horloge',
    format: '1:1',
    taille: '1K',
    consigne: AIGUILLE('the minute hand: a long slender arm ending in a sharp gilded star point, with a small openwork fleur-de-lis near the hub'),
  },
  {
    nom: 'horloge-engrenage-grand',
    groupe: 'horloge',
    format: '1:1',
    taille: '1K',
    consigne: ENGRENAGE('a large wheel with a ring of fine regular pointed teeth, six curved openwork spokes and a small round hub'),
  },
  {
    nom: 'horloge-engrenage-petit',
    groupe: 'horloge',
    format: '1:1',
    taille: '1K',
    consigne: ENGRENAGE('a small pinion wheel: a solid disc pierced with five round holes around its hub, with a ring of regular square teeth'),
  },
  { nom: 'ciel-jour', groupe: 'ciel', format: '9:16', taille: '2K', consigne: `${PAYSAGE}\n\n${MIDI}\n\nOutput one vertical image (9:16 aspect ratio).` },
  {
    nom: 'ciel-aube',
    groupe: 'ciel',
    format: '9:16',
    taille: '2K',
    source: 'ciel-jour',
    consigne: LUMIERE(
      'the first light of dawn — a pale sky of rose, apricot and lilac, the sun just rising behind the distant hills with soft rays, a light mist lying on the river, the village still in bluish shade with a few warm lit windows, dew on the grass.',
    ),
  },
  {
    nom: 'ciel-crepuscule',
    groupe: 'ciel',
    format: '9:16',
    taille: '2K',
    source: 'ciel-jour',
    consigne: LUMIERE(
      'a blazing sunset — a sky of orange, rose and violet clouds, the sun setting on the horizon behind the hills, long golden shadows, the river reflecting the fire of the sky, windows lighting up in warm gold.',
    ),
  },
  {
    nom: 'ciel-nuit',
    groupe: 'ciel',
    format: '9:16',
    taille: '2K',
    source: 'ciel-jour',
    consigne: LUMIERE(
      'a deep blue moonlit night — a sky full of stars and the faint Milky Way, a crescent moon reflected in the river, the hills dark blue, the village asleep with a few warm golden lit windows, a few fireflies over the grass.',
    ),
  },
  { nom: 'heures-folio', groupe: 'heures', format: '9:16', taille: '2K', consigne: FOLIO },
  { nom: 'sommet-aube', groupe: 'sommet', format: '9:16', taille: '2K', consigne: SOMMET },
  { nom: 'sommet-drapeaux', groupe: 'sommet', format: '16:9', taille: '1K', consigne: DRAPEAUX },
  { nom: 'babel-tour', groupe: 'babel', format: '9:16', taille: '2K', consigne: BABEL_TOUR },
  { nom: 'grandbleu-ocean', groupe: 'grandbleu', format: '9:16', taille: '2K', consigne: GRAND_BLEU },
  { nom: 'grandbleu-requin', groupe: 'grandbleu', format: '16:9', taille: '1K', consigne: REQUIN_BALEINE },
  ...ALMANACH.map(({ page, consigne }): Travail => ({
    nom: `almanach-${page}`,
    groupe: 'almanach',
    format: '9:16',
    taille: '2K',
    ...(page === 'paques' ? {} : { source: 'almanach-paques' }),
    consigne,
  })),
  {
    nom: 'fond-triomphe',
    groupe: 'fonds',
    format: '2:3',
    taille: '2K',
    consigne: FOND_DE_CARTE(
      'The Triumph, for the champion of the month: an imperial triumph in ancient Rome at dusk — a colonnade of white marble columns with gilded capitals receding on both sides toward a monumental triumphal arch glowing at the far end, deep imperial purple velvet drapes falling from the top corners, golden laurel garlands and a great golden laurel wreath above the arch, rose petals and gold flakes drifting in the air; the attic of the arch is blank, with no inscription. Palette: imperial purple, wine and gold.',
    ),
  },
  {
    nom: 'fond-cadran',
    groupe: 'fonds',
    format: '2:3',
    taille: '2K',
    consigne: FOND_DE_CARTE(
      'The Sundial: a classical sundial of pale weathered stone on a carved pedestal in a formal garden at the golden hour, its bronze gnomon casting a long sharp shadow across the engraved hour lines (lines only, no numerals), clipped boxwood hedges, lavender and old roses around it; the low sun rakes through an arbor of dark foliage, so that the top of the image is deep shade, and warm gold light falls on the stone. Palette: deep green shade, warm gold and honey.',
    ),
  },
  ...FONDS_DU_TRESOR.map(f => ({ nom: `fond-${f.cle}`, groupe: 'tresor' as const, format: '2:3' as const, taille: '2K' as const, consigne: FOND_DE_CARTE(f.sujet) })),
  ...FONDS_DES_SAVOIRS.map(f => ({ nom: `fond-${f.cle}`, groupe: 'savoirs' as const, format: '2:3' as const, taille: '2K' as const, consigne: FOND_DE_CARTE(f.sujet) })),
  ...FONDS_DU_PUITS_PEINTS.map(f => ({ nom: `fond-${f.cle}`, groupe: 'puits' as const, format: '2:3' as const, taille: '2K' as const, consigne: FOND_DE_CARTE(f.sujet) })),
  ...FONDS_DE_L_INVASION.map(f => ({ nom: `fond-${f.cle}`, groupe: 'invasion' as const, format: '2:3' as const, taille: '2K' as const, consigne: FOND_DE_CARTE(f.sujet) })),
  { nom: 'invasion-carte', groupe: 'invasion', format: '5:4', taille: '2K', esquisse: 'carte-de-l-invasion', consigne: CARTE_DE_L_INVASION },
  { nom: 'invasion-monde', groupe: 'invasion', format: '3:2', taille: '4K', esquisse: 'monde-de-l-invasion', consigne: MONDE_DE_L_INVASION },
  { nom: 'invasion-amnesien', groupe: 'invasion', format: '1:1', taille: '1K', consigne: AMNESIEN },
  { nom: 'invasion-colosse', groupe: 'invasion', format: '1:1', taille: '1K', consigne: COLOSSE },
  { nom: 'invasion-vaisseau', groupe: 'invasion', format: '1:1', taille: '1K', consigne: VAISSEAU_MERE },
  ...POSES_DE_L_ARRIVEE.map(p => ({
    nom: p.nom,
    groupe: 'invasion' as const,
    format: '1:1' as const,
    taille: '1K' as const,
    source: p.source,
    consigne: POSE_DE_L_INVASION(p.source === 'invasion-colosse' ? LE_CHEF : LE_SECOND, p.pose),
  })),
  ...COFFRES_A_PEINDRE.flatMap(c => [
    { nom: `coffre-${c.rang}-ferme`, groupe: 'tresor' as const, format: '1:1' as const, taille: '1K' as const, consigne: COFFRE_FERME(c.matiere) },
    {
      nom: `coffre-${c.rang}-ouvert`,
      groupe: 'tresor' as const,
      format: '1:1' as const,
      taille: '1K' as const,
      source: `coffre-${c.rang}-ferme`,
      consigne: COFFRE_OUVERT,
    },
  ]),
  ...MARCHES_A_PEINDRE.map(m => ({
    nom: `marche-${m.cle}`,
    groupe: m.references ? ('bannieres' as const) : ('podium' as const),
    format: '3:4' as const,
    taille: '1K' as const,
    croquis: m.fond,
    references: m.references,
    // Avec ses emblèmes, le croquis n'est plus la seule image jointe : la consigne dit laquelle il est.
    consigne: m.references
      ? MARCHE(m.sujet, finitionDe(m.cle), m.fond).replace('following the attached layout sketch exactly', 'following the first attached image, a layout sketch, exactly') +
        `\n\n${LES_DEUX_EMBLEMES('second')}`
      : MARCHE(m.sujet, finitionDe(m.cle), m.fond),
  })),
  {
    nom: 'embleme-clans',
    groupe: 'bannieres',
    format: '1:1',
    taille: '1K',
    consigne: EMBLEME(
      'The war clans of the Ember (red, black, bone, ember orange): a fierce black boar head seen from the front with two huge ivory tusks, glowing ember eyes, on a ' +
        'red jagged shield with a black spiked iron edge, tribal and savage.',
    ),
  },
  {
    nom: 'embleme-royaume',
    groupe: 'bannieres',
    format: '1:1',
    taille: '1K',
    consigne: EMBLEME(
      'The Azure kingdom (royal blue, gold, white): a golden lion rampant seen in profile, standing on its hind legs, claws out, tongue and claws red, on an azure ' +
        'heater shield with a plain thick gold border — classic medieval European heraldry, noble and proud.',
    ),
  },
  // Sans référence : un emblème repeint ne la met pas de côté (`--regenerer`), elle ne se repeindrait pas à l'identique.
  { nom: 'bannieres-esquisse', groupe: 'bannieres', format: '9:16', taille: '2K', consigne: FRONTIERE_ESQUISSE },
  {
    nom: 'bannieres-frontiere',
    groupe: 'bannieres',
    format: '9:16',
    taille: '2K',
    source: 'bannieres-esquisse',
    references: ['embleme-clans', 'embleme-royaume'],
    consigne: FRONTIERE,
  },
]

// Chaque mois du catalogue a sa page à peindre, et rien de plus.
if (PAGES_A_PEINDRE.map(p => p.mois).join() !== PAGES.map(p => p.mois).join()) throw new Error('PAGES_A_PEINDRE ne suit pas PAGES (shared/calendrier.ts)')

const groupesVoulus = liste('groupe') as Groupe[]
for (const g of groupesVoulus) if (!GROUPES.includes(g)) throw new Error(`--groupe=${g} : inconnu (${GROUPES.join(', ')})`)
// `--seulement=` : un essai, une image à la fois, avant d'engager tout un groupe.
const seulement = liste('seulement')
for (const n of seulement) if (!TRAVAUX.some(t => t.nom === n)) throw new Error(`--seulement=${n} : aucune image de ce nom`)
const dansLesGroupes = (t: Travail) => (groupesVoulus.length === 0 || groupesVoulus.includes(t.groupe)) && (seulement.length === 0 || seulement.includes(t.nom))
// Sans rien de nommé, on assemble et on livre, on ne paie rien : relancer la
// chaîne pour une livraison ne doit pas commander tout ce qui manque encore.
const GENERER = groupesVoulus.length > 0 || seulement.length > 0 || args.includes('--tout')

// Ce qu'on repaie : l'image mise de côté, et ce qui part d'elle avec (`--regenerer`) — ou elle seule (`--repeindre`).
const travail = (nom: string) => TRAVAUX.find(t => t.nom === nom)
for (const nom of liste('regenerer')) {
  if (!travail(nom)) throw new Error(`--regenerer=${nom} : aucune image de ce nom`)
  for (const t of TRAVAUX) if (t.nom === nom || t.source === nom || t.references?.includes(nom)) mettreDeCote(t.nom)
}
for (const nom of liste('repeindre')) {
  if (!travail(nom)) throw new Error(`--repeindre=${nom} : aucune image de ce nom`)
  mettreDeCote(nom)
}

// ── Le journal ────────────────────────────────────────────────────────────
// Une ligne par image payée (JSON Lines) : deux passes peuvent tourner à la
// fois — un lot du calendrier qui attend, un essai de thème —, et un ajout
// en fin de fichier ne réécrit jamais la ligne de l'autre.

const cheminJournal = path.join(racine, 'journal-decors.jsonl')
const lireJournal = (): any[] =>
  existsSync(cheminJournal)
    ? readFileSync(cheminJournal, 'utf8')
        .split('\n')
        .filter(Boolean)
        .map(l => JSON.parse(l))
    : []
const depense = () => lireJournal().reduce((n, e) => n + (e.cout ?? 0), 0)
function ranger(nom: string, r: Rendu, lot: boolean) {
  writeFileSync(fichier(`${nom}.${formatDe(r.image).ext}`), r.image)
  const cout = coutEstime(r.jetons, { lot })
  const t = travail(nom)
  appendFileSync(cheminJournal, JSON.stringify({ nom, date: new Date().toISOString(), modele: MODELE, taille: t?.taille, format: t?.format, lot, jetons: r.jetons, cout }) + '\n')
  console.log(`  ${nom} : environ ${cout.toFixed(3)} $ (total ${depense().toFixed(2)} $)`)
}

// ── Les images ────────────────────────────────────────────────────────────

const cheminLots = path.join(racine, `lots-en-cours-${groupesVoulus.length ? [...groupesVoulus].sort().join('-') : 'tous'}.json`)
async function attendre(noms: string[]) {
  const t0 = Date.now()
  const restants = [...noms]
  while (restants.length) {
    for (const nom of [...restants]) {
      const l = await lireLot(nom)
      if (!l.fini) continue
      console.log(`lot ${nom} : ${l.etat} en ${((Date.now() - t0) / 1000).toFixed(0)} s`)
      for (const [cle, r] of l.resultats) typeof r === 'string' ? console.log(`  ${cle} : ${r}`) : ranger(cle, r, true)
      restants.splice(restants.indexOf(nom), 1)
      writeFileSync(cheminLots, JSON.stringify(restants) + '\n')
    }
    if (!restants.length) return true
    if (Date.now() - t0 > ATTENTE * 1000) return false
    await new Promise(ok => setTimeout(ok, 20_000))
  }
  return true
}

/** Le croquis d'une marche, rendu en PNG une fois : le modèle le reçoit avant la consigne. */
const cheminDuCroquis = (fond: FondDUneMarche) => fichier(`croquis-marche-${fond}.png`)
async function poserLesCroquis(fonds: FondDUneMarche[]) {
  const manquants = [...new Set(fonds)].filter(f => !existsSync(cheminDuCroquis(f)))
  if (!manquants.length) return
  const { chromium } = chargerPlaywright()
  const nav = await chromium.launch({ headless: true })
  try {
    const { largeur, hauteur } = GABARIT_DE_LA_MARCHE
    const page = await nav.newPage({ viewport: { width: largeur, height: hauteur }, deviceScaleFactor: 1 })
    for (const f of manquants) {
      await page.setContent(`<!doctype html><body style="margin:0">${croquisDeLaMarche(f)}</body>`)
      await page.screenshot({ path: cheminDuCroquis(f), clip: { x: 0, y: 0, width: largeur, height: hauteur } })
    }
  } finally {
    await nav.close()
  }
}

/** Le croquis d'une esquisse dessinée par le code, rendu en PNG une fois, comme celui d'une marche. */
const cheminDeLEsquisse = (nom: NonNullable<Travail['esquisse']>) => fichier(`croquis-${nom}.png`)
async function poserLesEsquisses(noms: NonNullable<Travail['esquisse']>[]) {
  const manquantes = [...new Set(noms)].filter(n => !existsSync(cheminDeLEsquisse(n)))
  if (!manquantes.length) return
  const { chromium } = chargerPlaywright()
  const nav = await chromium.launch({ headless: true })
  try {
    for (const n of manquantes) {
      const { largeur, hauteur } = n === 'monde-de-l-invasion' ? CADRE_DU_CROQUIS : CADRE_DE_LA_CARTE
      const svg = n === 'monde-de-l-invasion' ? croquisDuMonde(MONDE, [TERRES_SANS_NOM, ...Object.values(FORMES_DU_MONDE)]) : croquisDeLaCarte()
      const page = await nav.newPage({ viewport: { width: largeur, height: hauteur }, deviceScaleFactor: 1 })
      await page.setContent(`<!doctype html><body style="margin:0">${svg}</body>`)
      await page.screenshot({ path: cheminDeLEsquisse(n), clip: { x: 0, y: 0, width: largeur, height: hauteur } })
      await page.close()
    }
  } finally {
    await nav.close()
  }
}

const enCours = existsSync(cheminLots) ? JSON.parse(readFileSync(cheminLots, 'utf8') || '[]') : []
if (enCours.length && !(await attendre(enCours))) process.exit(0)

for (let passe = 1; GENERER && passe <= 3; passe++) {
  const aFaire = TRAVAUX.filter(t => dansLesGroupes(t) && !existant(t.nom) && (!t.source || existant(t.source)) && (t.references ?? []).every(r => existant(r)))
  if (!aFaire.length) break
  // Le budget se tient avant de payer : au prix plein, une image coûte
  // environ 0,14 $ (0,07 $ en lot), pensée comprise.
  const prevu = aFaire.length * (LOT ? 0.07 : 0.14)
  if (depense() + prevu > BUDGET) {
    throw new Error(`Budget : ${depense().toFixed(2)} $ dépensés, ${prevu.toFixed(2)} $ prévus pour ${aFaire.length} image(s) — au-delà de ${BUDGET} $.`)
  }
  await poserLesCroquis(aFaire.flatMap(t => (t.croquis ? [t.croquis] : [])))
  await poserLesEsquisses(aFaire.flatMap(t => (t.esquisse ? [t.esquisse] : [])))
  const demandes = aFaire.map(t => {
    writeFileSync(fichier(`consigne-${t.nom}.txt`), t.consigne + '\n')
    const references = (t.references ?? []).map(r => enPartie(existant(r)!))
    const parties: Partie[] = t.source
      ? [enPartie(existant(t.source)!), ...references, { text: t.consigne }]
      : t.croquis
        ? [enPartie(cheminDuCroquis(t.croquis)), ...references, { text: t.consigne }]
        : t.esquisse
          ? [enPartie(cheminDeLEsquisse(t.esquisse)), ...references, { text: t.consigne }]
          : [...references, { text: t.consigne }]
    return { cle: t.nom, parties, format: t.format, taille: t.taille }
  })
  console.log(`Passe ${passe} : ${aFaire.map(t => t.nom).join(', ')}`)
  if (LOT) {
    // Un lot par taille : la taille est celle du lot, le format celui de chaque demande.
    const noms: string[] = []
    for (const taille of ['1K', '2K'] as const) {
      const paquet = demandes.filter(d => d.taille === taille)
      if (paquet.length) noms.push(await lancerLot(paquet, { modele: MODELE, taille, nom: `fiestapp-decors-${taille}` }))
    }
    writeFileSync(cheminLots, JSON.stringify(noms) + '\n')
    console.log(`lot(s) ${noms.join(', ')}`)
    if (!(await attendre(noms))) process.exit(0)
  } else {
    for (const d of demandes) {
      try {
        ranger(d.cle, await generer(d.parties, { modele: MODELE, taille: d.taille, format: d.format }), false)
      } catch (e) {
        // Une image refusée n'arrête pas les autres : elle reviendra à la prochaine passe.
        console.log(`  ${d.cle} : ${(e as Error).message}`)
      }
    }
  }
}

// ── L'assemblage : les fichiers de l'application ─────────────────────────
// Dans Chromium, comme les portraits (`pixels.ts`) : le détourage et les
// réductions par moitiés en viennent ; ici, ce qui manquait — une image en
// hauteur réduite sans être carrée, le disque du cadran, une pièce détourée
// recentrée sur son pivot pour tourner autour de lui.

const OUTILS = String.raw`
// Une image recadrée (fractions de la source : x, y, largeur, hauteur) puis
// réduite à l × h par moitiés successives : d'un coup, le navigateur saute
// des pixels et les traits fins se hachent.
async function redimensionner(src, l, h, qualite, cadrage, transparent) {
  const img = await charger(src)
  const [cx, cy, cl, ch] = cadrage || [0, 0, 1, 1]
  let c = toile(Math.round(cl * img.naturalWidth), Math.round(ch * img.naturalHeight))
  c.getContext('2d').drawImage(img, -cx * img.naturalWidth, -cy * img.naturalHeight)
  while (c.width / 2 >= l * 1.5 && c.height / 2 >= h * 1.5) {
    const moitie = toile(Math.round(c.width / 2), Math.round(c.height / 2)), x = moitie.getContext('2d')
    x.imageSmoothingQuality = 'high'
    x.drawImage(c, 0, 0, moitie.width, moitie.height)
    c = moitie
  }
  const fin = toile(l, h), x = fin.getContext('2d')
  x.imageSmoothingQuality = 'high'
  x.drawImage(c, 0, 0, l, h)
  return fin.toDataURL('image/webp', qualite)
}

// Le disque du cadran : le carré autour du centre (cx, cy) et du rayon r
// (fractions de la largeur), réduit, puis détouré. Dedans (sous rDedans, en
// part de r), tout reste ; au-delà de r, rien ; entre les deux, la couronne
// des dents d'engrenage, d'où le fond uni de la consigne (sa couleur lue aux
// coins) s'en va pixel par pixel — le laiton entre les dents laisse voir la
// page, comme un vrai rouage. Le chroma seul ne sépare pas le bleu nuit du
// coin du lapis de l'émail : la distance se lit sur les trois canaux.
async function disque(src, cx, cy, r, rDedans, cote, qualite) {
  const img = await charger(src)
  const W = img.naturalWidth
  const cadre = toile(Math.round(2 * r * W), Math.round(2 * r * W))
  cadre.getContext('2d').drawImage(img, -(cx - r) * W, -(cy - r) * W)
  const fin = reduire(cadre, cote), x = fin.getContext('2d', { willReadFrequently: true })
  const donnees = x.getImageData(0, 0, cote, cote), d = donnees.data
  const coin = (u, v) => [0, 1, 2].map(i => d[(v * cote + u) * 4 + i])
  const K = [coin(2, 2), coin(cote - 3, 2), coin(2, cote - 3), coin(cote - 3, cote - 3)].reduce((s, c) => s.map((v, i) => v + c[i] / 4), [0, 0, 0])
  const c = cote / 2
  for (let v = 0; v < cote; v++)
    for (let u = 0; u < cote; u++) {
      const k = (v * cote + u) * 4
      const rho = Math.hypot(u + 0.5 - c, v + 0.5 - c) / c
      let a = 1
      if (rho >= 1) a = 0
      else if (rho > rDedans) {
        const e = Math.hypot(d[k] - K[0], d[k + 1] - K[1], d[k + 2] - K[2])
        a = Math.max(0, Math.min(1, (e - 28) / 70))
        // Le bord du disque, adouci sur un pixel et demi.
        a *= Math.max(0, Math.min(1, (1 - rho) * c / 1.5))
        if (a > 0.02 && a < 0.98) for (let i = 0; i < 3; i++) d[k + i] = Math.max(0, Math.min(255, Math.round((d[k + i] - (1 - a) * K[i]) / a)))
      }
      d[k + 3] = Math.round(a * 255)
    }
  x.putImageData(donnees, 0, 0)
  return fin.toDataURL('image/webp', qualite)
}

// Une pièce détourée (une aiguille, un engrenage), recentrée sur son pivot
// (fractions de la largeur ; par défaut le milieu de ce qui est opaque) dans
// un carré juste assez grand pour qu'elle y tourne sans jamais toucher le
// bord : la feuille la fait tourner autour du centre de sa boîte. « halo » :
// une ombre sombre tout autour, cuite dans l'image — l'or d'une aiguille se
// perdait sur l'or des signes, et un filtre posé par la feuille se
// recalculerait à chaque pas de l'aiguille. Centrée, elle vaut pour tous les
// angles, là où une ombre portée tournerait avec la pièce.
async function recentrer(src, pivot, cote, qualite, halo) {
  const img = await charger(src)
  const W = img.naturalWidth, H = img.naturalHeight
  const c = toile(W, H), x = c.getContext('2d', { willReadFrequently: true })
  x.drawImage(img, 0, 0)
  const d = x.getImageData(0, 0, W, H).data
  let x0 = W, y0 = H, x1 = 0, y1 = 0
  for (let y = 0; y < H; y++) for (let u = 0; u < W; u++) if (d[(y * W + u) * 4 + 3] > 24) { x0 = Math.min(x0, u); x1 = Math.max(x1, u); y0 = Math.min(y0, y); y1 = Math.max(y1, y) }
  const px = pivot ? pivot[0] * W : (x0 + x1) / 2, py = pivot ? pivot[1] * W : (y0 + y1) / 2
  let R = 0
  for (let y = y0; y <= y1; y++) for (let u = x0; u <= x1; u++) if (d[(y * W + u) * 4 + 3] > 24) R = Math.max(R, Math.hypot(u - px, y - py))
  const flou = halo ? Math.round(R * halo) : 0
  const S = Math.ceil(2 * (R + 2 * flou)) + 4
  const carre = toile(S, S), cx = carre.getContext('2d')
  if (flou) {
    cx.shadowColor = 'rgba(4, 6, 16, 0.75)'
    cx.shadowBlur = flou
  }
  cx.drawImage(c, S / 2 - px, S / 2 - py)
  return { data: reduire(carre, cote).toDataURL('image/webp', qualite), boite: [x0 / W, y0 / H, x1 / W, y1 / H], pivot: [px / W, py / W], rayon: R / W, marge: (2 * flou) / (R + 2 * flou) }
}

// Une pièce détourée rognée à ce qui est opaque, puis réduite à sa largeur.
async function rogner(src, largeur, qualite) {
  const img = await charger(src)
  const W = img.naturalWidth, H = img.naturalHeight
  const c = toile(W, H), x = c.getContext('2d', { willReadFrequently: true })
  x.drawImage(img, 0, 0)
  const d = x.getImageData(0, 0, W, H).data
  let x0 = W, y0 = H, x1 = 0, y1 = 0
  for (let y = 0; y < H; y++) for (let u = 0; u < W; u++) if (d[(y * W + u) * 4 + 3] > 24) { x0 = Math.min(x0, u); x1 = Math.max(x1, u); y0 = Math.min(y0, y); y1 = Math.max(y1, y) }
  const l = x1 - x0 + 1, h = y1 - y0 + 1
  return { data: await redimensionner(src, largeur, Math.round((largeur * h) / l), qualite, [x0 / W, y0 / H, l / W, h / H]), rapport: h / l }
}

// Des pièces détourées de la même taille — un coffre fermé, le même ouvert —
// rognées au même cadre, l'union de ce qui est opaque dans l'une ou l'autre,
// puis réduites à la même largeur : posées l'une sur l'autre, la caisse ne
// saute pas quand le couvercle s'ouvre.
async function rognerEnsemble(srcs, largeur, qualite) {
  const imgs = await Promise.all(srcs.map(charger))
  const W = imgs[0].naturalWidth, H = imgs[0].naturalHeight
  let x0 = W, y0 = H, x1 = 0, y1 = 0
  // Et le haut de chacune : le couvercle fermé commence plus bas que l'ouvert.
  const hauts = []
  for (const img of imgs) {
    const c = toile(W, H), x = c.getContext('2d', { willReadFrequently: true })
    x.drawImage(img, 0, 0, W, H)
    const d = x.getImageData(0, 0, W, H).data
    let haut = H
    for (let y = 0; y < H; y++) for (let u = 0; u < W; u++) if (d[(y * W + u) * 4 + 3] > 24) { x0 = Math.min(x0, u); x1 = Math.max(x1, u); y0 = Math.min(y0, y); y1 = Math.max(y1, y); haut = Math.min(haut, y) }
    hauts.push(haut)
  }
  const l = x1 - x0 + 1, h = y1 - y0 + 1
  const cadre = [x0 / W, y0 / H, l / W, h / H]
  return {
    donnees: await Promise.all(srcs.map(s => redimensionner(s, largeur, Math.round((largeur * h) / l), qualite, cadre))),
    rapport: h / l,
    cadre,
    // Le haut de chaque pièce, en part de la hauteur du cadre commun.
    hauts: hauts.map(y => (y - y0) / h),
  }
}

// Ce qu'une marche du podium a vraiment peint, pour la comparer au croquis :
// la largeur de sa face (le bas de l'image, où rien ne la déborde) et la
// hauteur de son dessus (la première rangée, d'en haut, aussi large qu'elle —
// à 97 % : le bord arrière du dessus, vu d'un peu au-dessus, en fait 94 %),
// en parts de la largeur de l'image.
async function profilDUneMarche(src) {
  const img = await charger(src)
  const W = img.naturalWidth, H = img.naturalHeight
  const c = toile(W, H), x = c.getContext('2d', { willReadFrequently: true })
  x.drawImage(img, 0, 0)
  const d = x.getImageData(0, 0, W, H).data
  const largeurs = []
  for (let y = 0; y < H; y++) {
    let n = 0
    for (let u = 0; u < W; u++) if (d[(y * W + u) * 4 + 3] > 128) n++
    largeurs.push(n)
  }
  const bas = largeurs.slice(Math.round(H * 0.85)).sort((a, b) => a - b)
  const corps = bas[bas.length >> 1]
  const dessus = largeurs.findIndex(n => n >= corps * 0.97)
  return { corps: corps / W, dessus: dessus / W }
}

// La planche de contrôle de l'horloge : le cadran, ses aiguilles posées comme
// la feuille les pose (longueurs en part du rayon), à deux heures — un pivot
// mal mesuré se voit tout de suite.
async function controleHorloge(cadran, heures, minutes, longueurs, temps) {
  const C = 512, c = toile(C * temps.length, C), x = c.getContext('2d')
  const [imgC, imgH, imgM] = await Promise.all([charger(cadran), charger(heures), charger(minutes)])
  temps.forEach(([h, m], i) => {
    const ox = i * C
    x.drawImage(imgC, ox, 0, C, C)
    for (const [img, longueur, angle] of [[imgH, longueurs.heures, (h % 12) * 30 + m * 0.5], [imgM, longueurs.minutes, m * 6]]) {
      const B = C * longueur
      x.save()
      x.translate(ox + C / 2, C / 2)
      x.rotate((angle * Math.PI) / 180)
      x.drawImage(img, -B / 2, -B / 2, B, B)
      x.restore()
    }
  })
  return c.toDataURL('image/png')
}
`

/** Les longueurs des aiguilles, en part du rayon du cadran : la feuille de l'horloge pose les mêmes (`horloge.css`). */
export const LONGUEURS_DES_AIGUILLES = { heures: 0.62, minutes: 0.88 }

/**
 * Ce que l'œil a mesuré sur une image, quand le modèle ne l'a pas posée tout
 * à fait où on le lui demandait : le centre et le rayon du cadran, le pivot
 * d'une aiguille (fractions de la largeur). Vide : la consigne a été suivie.
 */
const MESURES: { cadran?: [number, number, number, number]; pivots: Record<string, [number, number]> } = {
  // Le moyeu de chaque aiguille, mesuré sur son profil (le disque du moyeu,
  // symétrique autour de son centre) : le modèle l'a peint aux deux tiers de
  // la hauteur, pas au centre qu'on lui demandait.
  pivots: { 'horloge-heures': [0.501, 0.666], 'horloge-minutes': [0.4998, 0.6545] },
  // La couronne dentée commence après le filet d'or qui borde l'anneau noir
  // (0,895 du rayon) : partie plus tôt, elle prenait l'émail noir pour le
  // fond bleu nuit et le démêlait en un liseré rougeâtre.
  cadran: [0.5, 0.5, 0.5, 0.905],
}

function chargerPlaywright(): any {
  const globale = spawnSync('npm', ['root', '-g'], { encoding: 'utf8' }).stdout.trim()
  return createRequire(path.join(globale, 'decors.js'))('playwright')
}

const app = path.join(racine, 'app')
mkdirSync(app, { recursive: true })
const poser = (nom: string, data: string) => writeFileSync(path.join(app, `${nom}.webp`), deDataUrl(data))
const enDataUrl = (f: string) => {
  const b = readFileSync(f)
  return `data:${formatDe(b).mime};base64,${b.toString('base64')}`
}

const { chromium } = chargerPlaywright()
const nav = await chromium.launch({ headless: true })
try {
  const page = await pagePixels(nav, 512)
  await page.addScriptTag({ content: OUTILS })
  const manque = (...noms: string[]) => noms.filter(n => !existant(n))

  // Le calendrier : chaque page et sa dorée, en 512 et 256.
  for (const p of PAGES_A_PEINDRE) {
    for (const [nom, cible] of [
      [`calendrier-${p.mois}`, `page-${p.mois}`],
      [`calendrier-${p.mois}-doree`, `page-${p.mois}-doree`],
    ]) {
      const f = existant(nom)
      if (!f) continue
      for (const cote of [512, 256]) poser(`${cible}-${cote}`, await dansLaPage<string>(page, 'redimensionner', enDataUrl(f), cote, cote, 0.84))
    }
  }

  // L'horloge : le cadran en disque, les aiguilles et les engrenages détourés, recentrés sur leur pivot.
  if (existant('horloge-cadran')) {
    // Centre, rayon du carré pris, et début de la couronne dentée (en part du rayon).
    const [cx, cy, r, dedans] = MESURES.cadran ?? [0.5, 0.5, 0.5, 0.86]
    poser('horloge-cadran-960', await dansLaPage<string>(page, 'disque', enDataUrl(existant('horloge-cadran')!), cx, cy, r, dedans, 960, 0.82))
  }
  for (const [nom, cote] of [
    ['horloge-heures', 512],
    ['horloge-minutes', 512],
    ['horloge-engrenage-grand', 512],
    ['horloge-engrenage-petit', 384],
  ] as const) {
    const f = existant(nom)
    if (!f) continue
    // Le fond est lu sur le pourtour, sans couleur attendue : le vert des
    // aiguilles est sorti plus sombre que #00FF00, et l'imposer aurait mal
    // démêlé leurs bords.
    const d = await dansLaPage<any>(page, 'detourer', enDataUrl(f), null, null)
    // Une aiguille tourne autour de son moyeu, mesuré (`MESURES`) ; un
    // engrenage, autour du milieu de ce qui est opaque.
    const aiguille = !nom.includes('engrenage')
    const pivot = MESURES.pivots[nom] ?? (aiguille ? [0.5, 0.5] : null)
    const r = await dansLaPage<any>(page, 'recentrer', d.plein, pivot, cote, 0.86, aiguille ? 0.025 : 0)
    poser(`${nom}-${cote}`, r.data)
    const doute = d.bordFaux || d.transparents < 0.3
    console.log(`  ${doute ? '⚠ ' : ''}${nom} : ${(d.transparents * 100).toFixed(0)} % transparent, boîte ${r.boite.map((v: number) => v.toFixed(3)).join(' ')}, pivot ${r.pivot.map((v: number) => v.toFixed(3)).join(' ')}`)
  }
  if (!manque('horloge-cadran', 'horloge-heures', 'horloge-minutes').length) {
    const png = await dansLaPage<string>(
      page,
      'controleHorloge',
      enDataUrl(path.join(app, 'horloge-cadran-960.webp')),
      enDataUrl(path.join(app, 'horloge-heures-512.webp')),
      enDataUrl(path.join(app, 'horloge-minutes-512.webp')),
      LONGUEURS_DES_AIGUILLES,
      [
        [10, 10],
        [3, 42],
        [7, 25],
      ],
    )
    writeFileSync(path.join(racine, 'controle-horloge.png'), deDataUrl(png))
  }

  // Les décors en hauteur : 720 de large, la mesure d'un téléphone (360 points, deux pixels par point).
  for (const nom of [
    'ciel-aube',
    'ciel-jour',
    'ciel-crepuscule',
    'ciel-nuit',
    'heures-folio',
    'sommet-aube',
    'babel-tour',
    'grandbleu-ocean',
    ...ALMANACH.map(({ page }) => `almanach-${page}`),
    'bannieres-frontiere',
    'fond-triomphe',
    'fond-cadran',
    ...FONDS_DU_TRESOR.map(f => `fond-${f.cle}`),
    ...FONDS_DES_SAVOIRS.map(f => `fond-${f.cle}`),
    ...FONDS_DU_PUITS_PEINTS.map(f => `fond-${f.cle}`),
    ...FONDS_DE_L_INVASION.map(f => `fond-${f.cle}`),
  ]) {
    const f = existant(nom)
    if (!f) continue
    const { l, h } = await page.evaluate(
      `(async () => { const i = await charger(${JSON.stringify(enDataUrl(f))}); return { l: i.naturalWidth, h: i.naturalHeight } })()`,
    )
    poser(`${nom}-720`, await dansLaPage<string>(page, 'redimensionner', enDataUrl(f), 720, Math.round((720 * h) / l), 0.8))
  }
  // Le requin-baleine, détouré sur son magenta, rogné à son corps : il traverse la page.
  if (existant('grandbleu-requin')) {
    const d = await dansLaPage<any>(page, 'detourer', enDataUrl(existant('grandbleu-requin')!), null, [255, 0, 255])
    const r = await dansLaPage<any>(page, 'rogner', d.plein, 720, 0.84)
    poser('grandbleu-requin-720', r.data)
    console.log(`  ${d.bordFaux || d.transparents < 0.3 ? '⚠ ' : ''}grandbleu-requin : ${(d.transparents * 100).toFixed(0)} % transparent, ${(1 / r.rapport).toFixed(2)}:1`)
  }
  // Les drapeaux, détourés sur leur magenta, rognés à leur cordon.
  if (existant('sommet-drapeaux')) {
    const d = await dansLaPage<any>(page, 'detourer', enDataUrl(existant('sommet-drapeaux')!), null, [255, 0, 255])
    const r = await dansLaPage<any>(page, 'rogner', d.plein, 720, 0.84)
    poser('sommet-drapeaux-720', r.data)
    console.log(`  ${d.bordFaux || d.transparents < 0.3 ? '⚠ ' : ''}sommet-drapeaux : ${(d.transparents * 100).toFixed(0)} % transparent, ${(1 / r.rapport).toFixed(2)}:1`)
  }
  // Les coffres : fermé et ouvert détourés sur leur magenta, rognés au même
  // cadre, en 480 de large — la scène du coffre les montre à 240 points. Leur
  // rapport (hauteur sur largeur) part avec eux : la page réserve leur place ;
  // et la fente du couvercle fermé, où la lumière filtre avant l'ouverture —
  // aux deux cinquièmes de la caisse fermée, sous son haut.
  const mesuresDesCoffres: Record<string, { rapport: number; fente: number }> = {}
  for (const c of COFFRES_A_PEINDRE) {
    const noms = [`coffre-${c.rang}-ferme`, `coffre-${c.rang}-ouvert`]
    if (manque(...noms).length) continue
    const detoures = []
    for (const nom of noms) {
      const d = await dansLaPage<any>(page, 'detourer', enDataUrl(existant(nom)!), null, [255, 0, 255])
      console.log(`  ${d.bordFaux || d.transparents < 0.3 ? '⚠ ' : ''}${nom} : ${(d.transparents * 100).toFixed(0)} % transparent`)
      detoures.push(d.plein)
    }
    const r = await dansLaPage<any>(page, 'rognerEnsemble', detoures, 480, 0.86)
    poser(`coffre-${c.rang}-ferme-480`, r.donnees[0])
    poser(`coffre-${c.rang}-ouvert-480`, r.donnees[1])
    const haut = r.hauts[0]
    mesuresDesCoffres[c.rang] = { rapport: Math.round(r.rapport * 1000) / 1000, fente: Math.round((haut + (1 - haut) * 0.4) * 1000) / 1000 }
  }
  writeFileSync(path.join(app, 'coffres.json'), JSON.stringify(mesuresDesCoffres) + '\n')
  // L'Invasion : la carte découpée à la bande du croquis (358 × 300, `CADRE_DE_LA_CARTE`), en 1074 de large — trois
  // pixels par point d'une carte de 358 — ; ses trois figures détourées sur leur magenta, rognées à ce qu'elles
  // montrent, en 320 de large : la carte les pose à une trentaine de points, le tutoriel à une centaine. Leur rapport
  // (hauteur sur largeur) part avec elles, pour réserver leur place.
  const mesuresDeLInvasion: Record<string, number> = {}
  if (existant('invasion-carte')) {
    const { largeur, gauche, carte } = CADRE_DE_LA_CARTE
    poser('invasion-carte-1074', await dansLaPage<string>(page, 'redimensionner', enDataUrl(existant('invasion-carte')!), 1074, 900, 0.8, [gauche / largeur, 0, carte / largeur, 1]))
  }
  // Le monde de la carte plein écran : découpé au monde dans son croquis (`mondeDansLeCroquis`), en 2560 de large — un
  // peu plus d'un pixel par point au zoom d'ouverture d'un téléphone ; plus près, la peinture s'adoucit sous des traits
  // qui restent nets. Plus grand, il pèserait trop pour une page qu'on ouvre en 4G.
  if (existant('invasion-monde')) {
    const m = mondeDansLeCroquis(MONDE)
    const { largeur, hauteur } = CADRE_DU_CROQUIS
    const cadrage = [m.gauche / largeur, m.haut / hauteur, m.largeur / largeur, m.hauteur / hauteur]
    poser('invasion-monde-2560', await dansLaPage<string>(page, 'redimensionner', enDataUrl(existant('invasion-monde')!), 2560, Math.round((2560 * MONDE.hauteur) / MONDE.largeur), 0.78, cadrage))
  }
  for (const nom of FIGURES_DE_L_INVASION) {
    const f = existant(nom)
    if (!f) continue
    const d = await dansLaPage<any>(page, 'detourer', enDataUrl(f), null, [255, 0, 255])
    const r = await dansLaPage<any>(page, 'rogner', d.plein, 320, 0.86)
    poser(`${nom}-320`, r.data)
    mesuresDeLInvasion[nom] = Math.round(r.rapport * 1000) / 1000
    console.log(`  ${d.bordFaux || d.transparents < 0.3 ? '⚠ ' : ''}${nom} : ${(d.transparents * 100).toFixed(0)} % transparent, ${(1 / r.rapport).toFixed(2)}:1`)
  }
  writeFileSync(path.join(app, 'invasion.json'), JSON.stringify(mesuresDeLInvasion) + '\n')
  // Les poses de l'arrivée, et les deux figures au repos dans le même cadre : détourées, gardées dans leur toile carrée
  // — jamais rognées : chaque pose se pose sur la précédente sans sauter —, en 512 : le chef en buste fait 300 points de
  // large sur un téléphone, et la page ne les charge qu'à l'animation.
  for (const nom of POSES_AU_CADRE) {
    const f = existant(nom)
    if (!f) continue
    const d = await dansLaPage<any>(page, 'detourer', enDataUrl(f), null, [255, 0, 255])
    poser(`${nom}-512`, await dansLaPage<string>(page, 'redimensionner', d.plein, 512, 512, 0.84))
    if (d.bordFaux || d.transparents < 0.3) console.log(`  ⚠ ${nom} : ${(d.transparents * 100).toFixed(0)} % transparent`)
  }
  // Les marches du podium : détourées sur leur fond, gardées dans le cadre du
  // croquis — la feuille pose chacune par les mesures du gabarit, jamais par
  // les siennes —, en 360 de large : une marche fait 118 points au plus, deux
  // ou trois pixels par point. Une marche qui ne tombe pas sur son croquis se
  // signale (⚠) : elle se repeint (`--repeindre=marche-<clé>`).
  for (const m of MARCHES_A_PEINDRE) {
    const f = existant(`marche-${m.cle}`)
    if (!f) continue
    const d = await dansLaPage<any>(page, 'detourer', enDataUrl(f), null, [...FONDS_DES_MARCHES[m.fond].rgb])
    const [l, h] = d.taille as [number, number]
    const c = Math.max(l, h)
    const data = await dansLaPage<string>(page, 'redimensionner', d.plein, 360, 480, 0.86, [(c - l) / 2 / c, (c - h) / 2 / c, l / c, h / c])
    poser(`marche-${m.cle}-360`, data)
    const p = await dansLaPage<{ corps: number; dessus: number }>(page, 'profilDUneMarche', data)
    // Le dessus se lit entre son bord arrière et son bord avant : ce qui pose
    // sur les coins, aussi large que la face, le fait lire un peu plus haut.
    const { dessus, profondeur } = GABARIT_DE_LA_MARCHE
    const doute = d.bordFaux || Math.abs(p.dessus - (dessus - profondeur / 2)) > 0.045 || Math.abs(p.corps - FACE) > 0.05
    console.log(`  ${doute ? '⚠ ' : ''}marche-${m.cle} : face ${(p.corps * 100).toFixed(0)} % (${(FACE * 100).toFixed(0)}), dessus à ${p.dessus.toFixed(3)} (${dessus - profondeur} à ${dessus})`)
  }
  // La planche des médaillons : chaque marche, le cercle du gabarit tracé
  // par-dessus — c'est lui qui pose la pièce du rang. Le profil ne mesure que
  // la face et le dessus : le médaillon du Ciel du jour, plus grand et plus
  // bas que le cercle, est passé jusqu'à l'écran d'un joueur, la pièce « 3 »
  // posée sur son bord haut (le retour du propriétaire, le 19 novembre 2026).
  // À juger à l'œil avant de livrer.
  const marchesAssemblees = MARCHES_A_PEINDRE.filter(m => existsSync(path.join(app, `marche-${m.cle}-360.webp`)))
  if (marchesAssemblees.length) {
    const { dessus, medaillon, rayon } = GABARIT_DE_LA_MARCHE
    const cy = 360 * (dessus + FACE * medaillon)
    const r = 360 * FACE * rayon
    const planche = await nav.newPage({ viewport: { width: 1480, height: 400 }, deviceScaleFactor: 1 })
    await planche.setContent(
      '<!doctype html><body style="margin:0;padding:8px;background:#1c181e;display:grid;grid-template-columns:repeat(7,200px);gap:8px;font:12px sans-serif;color:#f0d796">' +
        marchesAssemblees
          .map(
            m =>
              `<figure style="margin:0"><figcaption>${m.cle}</figcaption><svg viewBox="0 60 360 300" width="200" height="167">` +
              `<image href="${enDataUrl(path.join(app, `marche-${m.cle}-360.webp`))}" width="360" height="480"/>` +
              `<circle cx="180" cy="${cy}" r="${r}" fill="none" stroke="#00ffff" stroke-width="3"/></svg></figure>`,
          )
          .join('') +
        '</body>',
    )
    await planche.screenshot({ path: path.join(racine, 'planche-des-medaillons.png'), fullPage: true })
    await planche.close()
    console.log(`  la planche des médaillons : ${path.join(racine, 'planche-des-medaillons.png')}`)
  }
  console.log(app)
  if (args.includes('--livrer')) livrer()
} finally {
  await nav.close()
}

// ── La livraison ──────────────────────────────────────────────────────────
// `--livrer` : les fichiers rejoignent `client/public/decors`, nommés par
// leur empreinte — servis un an sans revalider (`server.ts`), un décor
// repeint change d'adresse —, et ce qui les cite est réécrit :
// - `client/src/components/calendrier-peint.ts`, la table des pages ;
// - dans chaque feuille d'un thème peint et dans `styles.css` (les fonds de
//   carte), le bloc entre ses deux repères, où chaque image devient une
//   propriété (`--horloge-cadran: url(…)`). Le reste de la feuille, écrit à
//   la main, ne lit que ces propriétés : une image repeinte ne touche qu'aux
//   lignes que la chaîne écrit, et une feuille ne cite jamais une adresse
//   qu'un repeint aurait périmée. Une table en TypeScript aurait fait partir
//   les adresses avec toutes les pages, et l'image avec elles dès qu'un style
//   en ligne l'aurait posée : dans la feuille, elle ne part que chez qui porte
//   le thème — et, pour la page du mois, seulement celle du mois.
// Rien n'est livré d'un ensemble incomplet : un thème garde son bloc d'avant.
function livrer() {
  const depot = path.resolve('..')
  const publics = path.join(depot, 'client/public/decors')
  mkdirSync(publics, { recursive: true })
  const empreinte = (f: string) => createHash('sha256').update(readFileSync(f)).digest('hex').slice(0, 10)
  const poses = new Set<string>()
  // Ce qui était livré et n'est pas repris reste : un ensemble incomplet garde ses fichiers d'avant.
  const garder = new Set<string>()
  const adresse = (nom: string): string => {
    const source = path.join(app, `${nom}.webp`)
    if (!existsSync(source)) throw new Error(`${nom}.webp manque : relance l'assemblage`)
    const final = `${nom}.${empreinte(source)}.webp`
    writeFileSync(path.join(publics, final), readFileSync(source))
    poses.add(final)
    return `/decors/${final}`
  }
  const complet = (...noms: string[]) => noms.every(n => existsSync(path.join(app, `${n}.webp`)))

  /** Réécrit le bloc entre les deux repères d'une feuille ; le reste ne bouge pas. */
  const reecrire = (feuille: string, bloc: string) => {
    const chemin = path.join(depot, feuille)
    const css = readFileSync(chemin, 'utf8')
    const debut = css.indexOf(REPERE_DEBUT)
    const fin = css.indexOf(REPERE_FIN)
    if (debut < 0 || fin < debut) throw new Error(`${feuille} : les repères des décors peints manquent`)
    writeFileSync(chemin, css.slice(0, debut + REPERE_DEBUT.length) + '\n' + bloc + css.slice(fin))
  }
  /** Les adresses qu'une feuille cite déjà : un ensemble incomplet les garde. */
  const dejaCitees = (feuille: string) => {
    const chemin = path.join(depot, feuille)
    if (!existsSync(chemin)) return
    for (const [, f] of readFileSync(chemin, 'utf8').matchAll(/url\(\/decors\/([^)]+)\)/g)) garder.add(f)
  }

  // Le calendrier : la table que lit l'écran du calendrier.
  const pages = PAGES_A_PEINDRE.flatMap(p => [`page-${p.mois}`, `page-${p.mois}-doree`])
  if (complet(...pages.flatMap(n => [`${n}-512`, `${n}-256`]))) {
    const paire = (nom: string) => `['${adresse(`${nom}-512`)}', '${adresse(`${nom}-256`)}']`
    const lignes = PAGES_A_PEINDRE.map(p => `  '${p.mois}': {\n    page: ${paire(`page-${p.mois}`)},\n    doree: ${paire(`page-${p.mois}-doree`)},\n  },`)
    writeFileSync(
      path.join(depot, 'client/src/components/calendrier-peint.ts'),
      '// Le Calendrier des Heures, peint : douze enluminures, une par mois\n' +
        "// (`shared/calendrier.ts`), et la version dorée de chacune, celle du\n" +
        '// champion du mois. Leurs fichiers vivent dans `client/public/decors`.\n//\n' +
        '// Écrit par `server/scripts/anime/decors.ts --livrer` : on ne le retouche\n' +
        '// pas à la main, on relance la chaîne. Chaque fichier est nommé par son\n' +
        "// empreinte : une page repeinte change d'adresse, et aucun téléphone ne\n" +
        "// garde l'ancienne. Deux tailles, `[grande, petite]` : 512 et 256 pixels\n" +
        '// de côté. La clé est le mois sur deux chiffres, comme `PAGES[i].mois` ;\n' +
        "// pour les parcourir dans l'ordre de l'année, partir de `PAGES` : les clés\n" +
        "// '10', '11' et '12' sont des entiers, et `Object.keys` les range devant '01'.\n\n" +
        'export const PAGES_PEINTES: Record<string, { page: [string, string]; doree: [string, string] }> = {\n' +
        lignes.join('\n') +
        '\n}\n',
    )
  } else {
    const avant = path.join(depot, 'client/src/components/calendrier-peint.ts')
    if (existsSync(avant)) for (const [, f] of readFileSync(avant, 'utf8').matchAll(/\/decors\/([^']+)/g)) garder.add(f)
    console.log('  calendrier : incomplet, rien de livré')
  }

  // Les thèmes peints : chacun ses images, sous des propriétés `--decor-…` de
  // sa feuille — un préfixe à part, que rien d'autre ne pose : l'horloge de
  // `themeJoueur.ts` pose ses angles sous `--horloge-…`.
  const proprietes = (cle: string, images: [string, string][]) =>
    `:root[data-theme='${cle}'] {\n` + images.map(([prop, nom]) => `  --decor-${prop}: url(${adresse(nom)});\n`).join('') + '}\n'
  // `aussi` : les images que `plus` cite, attendues avec les autres — sans elles, la feuille garde son bloc d'avant.
  const themes: { cle: string; images: [string, string][]; aussi?: string[]; plus?: () => string }[] = [
    {
      cle: 'horloge',
      images: [
        ['cadran', 'horloge-cadran-960'],
        ['aiguille-heures', 'horloge-heures-512'],
        ['aiguille-minutes', 'horloge-minutes-512'],
        ['engrenage-grand', 'horloge-engrenage-grand-512'],
        ['engrenage-petit', 'horloge-engrenage-petit-384'],
      ],
    },
    {
      cle: 'ciel',
      images: [
        ['aube', 'ciel-aube-720'],
        ['jour', 'ciel-jour-720'],
        ['crepuscule', 'ciel-crepuscule-720'],
        ['nuit', 'ciel-nuit-720'],
      ],
    },
    {
      cle: 'heures',
      images: [['folio', 'heures-folio-720']],
      aussi: PAGES_A_PEINDRE.map(p => `page-${p.mois}-512`),
      // La page du mois de Paris (`data-mois`, posé par `themeJoueur.ts`) :
      // une règle par mois, et seule celle du mois fait venir son image.
      plus: () =>
        PAGES_A_PEINDRE.map(p => `:root[data-theme='heures'][data-mois='${p.mois}'] {\n  --decor-page: url(${adresse(`page-${p.mois}-512`)});\n}\n`).join(''),
    },
    {
      cle: 'sommet',
      images: [
        ['montagne', 'sommet-aube-720'],
        ['drapeaux', 'sommet-drapeaux-720'],
      ],
    },
    { cle: 'babel', images: [['tour', 'babel-tour-720']] },
    {
      cle: 'grandbleu',
      images: [
        ['ocean', 'grandbleu-ocean-720'],
        ['requin', 'grandbleu-requin-720'],
      ],
    },
    { cle: 'bannieres', images: [['frontiere', 'bannieres-frontiere-720']] },
    {
      cle: 'almanach',
      images: [],
      aussi: PAGES_DE_L_ALMANACH.map(p => `almanach-${p.cle}-720`),
      // La page du mois de Paris (`data-almanach`, posé par `themeJoueur.ts`) :
      // une règle par page, et seule celle du mois fait venir son image.
      plus: () =>
        PAGES_DE_L_ALMANACH.map(p => `:root[data-theme='almanach'][data-almanach='${p.cle}'] {\n  --decor-page: url(${adresse(`almanach-${p.cle}-720`)});\n}\n`).join(''),
    },
  ]
  for (const t of themes) {
    const feuille = `client/src/themes/${t.cle}.css`
    const noms = [...t.images.map(([, n]) => n), ...(t.aussi ?? [])]
    if (!complet(...noms)) {
      dejaCitees(feuille)
      console.log(`  ${t.cle} : incomplet, son bloc reste celui d'avant`)
      continue
    }
    reecrire(feuille, (t.images.length ? proprietes(t.cle, t.images) : '') + (t.plus?.() ?? ''))
  }

  // Les fonds de carte, dans `styles.css` : posés sur la carte qui les porte,
  // une ligne chacun. Un fond dont l'image manque ici garde sa ligne d'avant —
  // les originaux d'un fond peint ailleurs ne sont pas dans ce dossier, et le
  // trésor ne devait pas attendre qu'on repeigne le Triomphe pour arriver.
  {
    const feuille = 'client/src/styles.css'
    const { dedans } = (() => {
      const css = readFileSync(path.join(depot, feuille), 'utf8')
      return { dedans: css.slice(css.indexOf(REPERE_DEBUT) + REPERE_DEBUT.length, css.indexOf(REPERE_FIN)) }
    })()
    const avant = new Map([...dedans.matchAll(/\.carte-fond\.fond-([\w-]+) \{ --fond-peint: url\(\/decors\/([^)]+)\); \}/g)].map(m => [m[1], m[2]]))
    const lignes: string[] = []
    for (const cle of ['triomphe', 'cadran', ...FONDS_DU_TRESOR.map(f => f.cle), ...FONDS_DES_SAVOIRS.map(f => f.cle), ...FONDS_DU_PUITS_PEINTS.map(f => f.cle), ...FONDS_DE_L_INVASION.map(f => f.cle)]) {
      if (complet(`fond-${cle}-720`)) lignes.push(`.carte-fond.fond-${cle} { --fond-peint: url(${adresse(`fond-${cle}-720`)}); }`)
      else if (avant.has(cle)) {
        garder.add(avant.get(cle)!)
        lignes.push(`.carte-fond.fond-${cle} { --fond-peint: url(/decors/${avant.get(cle)}); }`)
        console.log(`  fond ${cle} : pas d'image ici, sa ligne reste celle d'avant`)
      } else console.log(`  fond ${cle} : pas encore peint`)
    }
    // Les marches du podium, une ligne chacune : la marche de la maison, le
    // Velours, sous le podium entier — qui n'a pas de plaque, ou une plaque
    // encore sans peinture, la reçoit —, puis celle de chaque plaque, sous sa
    // classe. Une marche dont l'image manque ici garde sa ligne d'avant.
    const marchesAvant = new Map([...dedans.matchAll(/^(\.[\w.:()-]+) \{ --marche-peinte: url\(\/decors\/([^)]+)\); \}$/gm)].map(m => [m[1], m[2]]))
    for (const m of MARCHES_A_PEINDRE) {
      const selecteur = m.cle === 'velours' ? '.podium-du-classement' : `.pdc-marche.plaque-${m.cle}`
      if (complet(`marche-${m.cle}-360`)) lignes.push(`${selecteur} { --marche-peinte: url(${adresse(`marche-${m.cle}-360`)}); }`)
      else if (marchesAvant.has(selecteur)) {
        garder.add(marchesAvant.get(selecteur)!)
        lignes.push(`${selecteur} { --marche-peinte: url(/decors/${marchesAvant.get(selecteur)}); }`)
        console.log(`  marche ${m.cle} : pas d'image ici, sa ligne reste celle d'avant`)
      } else console.log(`  marche ${m.cle} : pas encore peinte`)
    }
    reecrire(feuille, lignes.join('\n') + '\n')
  }

  // Les coffres de la semaine : la table que lit la scène du coffre. Rien
  // n'est livré tant qu'un des quatre manque : un rang sans dessin garderait
  // les autres d'avant, et un coffre ne change pas de style d'une semaine à
  // l'autre.
  const rangs = COFFRES_A_PEINDRE.map(c => c.rang)
  const moduleDesCoffres = path.join(depot, 'client/src/components/coffres-peints.ts')
  const mesures: Record<string, { rapport: number; fente: number }> = existsSync(path.join(app, 'coffres.json'))
    ? JSON.parse(readFileSync(path.join(app, 'coffres.json'), 'utf8'))
    : {}
  if (complet(...rangs.flatMap(r => [`coffre-${r}-ferme-480`, `coffre-${r}-ouvert-480`])) && rangs.every(r => mesures[r]?.rapport > 0)) {
    const lignes = rangs.map(
      r =>
        `  ${r}: { ferme: '${adresse(`coffre-${r}-ferme-480`)}', ouvert: '${adresse(`coffre-${r}-ouvert-480`)}', rapport: ${mesures[r].rapport}, fente: ${mesures[r].fente} },`,
    )
    writeFileSync(
      moduleDesCoffres,
      '// Les coffres de la semaine, peints : chacun fermé, puis ouvert sur la même\n' +
        '// pose (`shared/coffre.ts`, ses quatre rangs). Leurs fichiers vivent dans\n' +
        '// `client/public/decors`, détourés, rognés au même cadre : posés l’un sur\n' +
        '// l’autre, la caisse ne saute pas quand le couvercle s’ouvre. `rapport` :\n' +
        '// la hauteur sur la largeur, pour réserver leur place.\n//\n' +
        '// Écrit par `server/scripts/anime/decors.ts --livrer` : on ne le retouche\n' +
        "// pas à la main, on relance la chaîne. Chaque fichier est nommé par son\n" +
        "// empreinte : un coffre repeint change d'adresse. `fente` : où la lumière\n" +
        '// filtre sous le couvercle fermé, en part de la hauteur.\n\n' +
        "import type { RangDuCoffre } from '../../../shared/coffre'\n\n" +
        'export const COFFRES_PEINTS: Partial<Record<RangDuCoffre, { ferme: string; ouvert: string; rapport: number; fente: number }>> = {\n' +
        lignes.join('\n') +
        '\n}\n',
    )
  } else {
    if (existsSync(moduleDesCoffres)) for (const [, f] of readFileSync(moduleDesCoffres, 'utf8').matchAll(/\/decors\/([^']+)/g)) garder.add(f)
    console.log('  coffres : incomplets, rien de livré')
  }

  // La carte habitée de l'Invasion : la table que lisent la carte et le tutoriel. Rien tant qu'une des quatre images
  // manque — la carte se dessine alors par le code —, et un ensemble incomplet garde le module d'avant.
  const moduleDeLInvasion = path.join(depot, 'client/src/components/invasion-peinte.ts')
  const rapports: Record<string, number> = existsSync(path.join(app, 'invasion.json')) ? JSON.parse(readFileSync(path.join(app, 'invasion.json'), 'utf8')) : {}
  if (complet('invasion-carte-1074', ...FIGURES_DE_L_INVASION.map(n => `${n}-320`)) && FIGURES_DE_L_INVASION.every(n => rapports[n] > 0)) {
    const figure = (n: (typeof FIGURES_DE_L_INVASION)[number]) => `{ src: '${adresse(`${n}-320`)}', rapport: ${rapports[n]} }`
    writeFileSync(
      moduleDeLInvasion,
      "// La carte habitée de l'Invasion, peinte : la carte de nuit, et les trois\n" +
        "// figures de l'ennemi que la carte pose sur ses territoires — l'Amnésien, le\n" +
        '// Colosse des bastions, le vaisseau-mère. Leurs fichiers vivent dans\n' +
        '// `client/public/decors`, détourés et rognés pour les figures. `rapport` : la\n' +
        '// hauteur sur la largeur, pour réserver leur place.\n//\n' +
        '// Écrit par `server/scripts/anime/decors.ts --livrer` : on ne le retouche pas\n' +
        '// à la main, on relance la chaîne. Rien tant qu’une des quatre manque : la\n' +
        '// carte se dessine alors par le code, comme avant. `monde` : le fond peint de\n' +
        '// la carte plein écran, sous ses contours (`MondeDeLInvasion`) ; sans lui,\n' +
        '// ses terres se dessinent par le code. `arrivee` : les poses du chef et de\n' +
        "// son second, que l'animation de leur arrivée enchaîne — toutes dans la même\n" +
        "// toile carrée, détourées, jamais rognées : l'une se pose sur l'autre sans\n" +
        '// sauter ; rien tant qu’une pose manque.\n\n' +
        'export interface InvasionPeinte {\n  carte: string\n  monde?: string\n  amnesien: { src: string; rapport: number }\n  colosse: { src: string; rapport: number }\n  vaisseau: { src: string; rapport: number }\n  arrivee?: Record<string, string>\n}\n\n' +
        'export const INVASION_PEINTE: InvasionPeinte | null = {\n' +
        `  carte: '${adresse('invasion-carte-1074')}',\n` +
        (complet('invasion-monde-2560') ? `  monde: '${adresse('invasion-monde-2560')}',\n` : '') +
        `  amnesien: ${figure('invasion-amnesien')},\n` +
        `  colosse: ${figure('invasion-colosse')},\n` +
        `  vaisseau: ${figure('invasion-vaisseau')},\n` +
        (complet(...POSES_AU_CADRE.map(n => `${n}-512`))
          ? `  arrivee: {\n${POSES_AU_CADRE.map(n => `    '${cleDeLaPose(n)}': '${adresse(`${n}-512`)}',\n`).join('')}  },\n`
          : '') +
        '}\n',
    )
  } else {
    if (existsSync(moduleDeLInvasion)) for (const [, f] of readFileSync(moduleDeLInvasion, 'utf8').matchAll(/\/decors\/([^']+)/g)) garder.add(f)
    console.log('  invasion : incomplète, rien de livré')
  }

  // Les fichiers que plus rien ne cite : ceux d'avant un repeint.
  for (const f of readdirSync(publics)) if (!poses.has(f) && !garder.has(f)) rmSync(path.join(publics, f))
  console.log(`${poses.size} fichiers livrés dans client/public/decors`)
}
