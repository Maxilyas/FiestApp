// La carte d'un joueur dans tous ses états, au téléphone, sur un serveur
// jetable : la carte à collectionner (le choix du propriétaire du 20 octobre
// 2026, `retours/2026-10-20/carte-du-joueur/`) — en soirée, son dos, son
// avatar et son compagnon en grand ; sa propre carte, sans compagnon, une
// débutante et son jeune chat, un invité sans profil, sous Ivoire, sur quatre
// fonds de carte, recto et dos (la Nuit étoilée, le Théâtre et son lambrequin,
// la Cité céleste, la Bibliothèque sous Ivoire) ; le cadre de chaque ligue des
// duels, et sans ligue ; un nom, un titre et un compagnon aussi longs qu'ils
// peuvent l'être ; ses faces de plus — son savoir en radar, ses sentiers —,
// retournée une, deux, trois fois, et le doigt qui la fait glisser de côté
// (`glisse`, en vrais événements tactiles). Chaque photo dit la face montrée,
// si elle défile, et de combien.
//
// Léa est une habituée : niveau 23, le Phénix porté, « L'Oracle » en titre —
// et Nox, son loup des étoiles, dont la niche a passé trois paliers. Son
// compagnon, sa niche, son avatar et son titre viennent du serveur ; ce que
// seuls des mois de soirées lui donneraient — ses chiffres, ses écussons, ses
// légendaires, sa vitrine, sa bordure, ses duels, sa soirée de ce soir — est
// posé à la volée sur la carte qu'il rend (`page.route`) : c'est le vrai code
// de la carte qui la dessine.
//
//   npm run build -w client
//   cd server && npx tsx scripts/rendu-carte.ts ../export/rendu-carte [soiree,cadre,…]
//
// Le second argument ne photographie que les états dont le nom contient l'un
// de ses mots (`loge` : l'aperçu de la loge). `ECRAN=390x844` pour un autre
// téléphone (360 × 640 sinon). `FONDS_A_L_ESSAI=<dossier>` : les fonds peints
// qu'on juge avant de les livrer — chaque `fond-<clé>-720.webp` du dossier
// (`../export/decors/app`, que `decors.ts` assemble), posé sur la carte de
// l'habituée, recto et dos, sous une voile comme les fonds livrés (états
// `11-essai-<clé>`) : la feuille n'en sait rien, la page le reçoit à part. Les
// fonds du puits livrés, eux, se regardent tels que la feuille les peint
// (`12-puits`).
import { createRequire } from 'node:module'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { demarrer, ecrire, inscrireProfil } from '../test/banc'
import { ProfileStore, VERSION_BAREME } from '../src/auth/profiles'
import { xpDuNiveau } from '../../shared/profil'
import { hautFait, palierDe, titreDePalier } from '../../shared/hautsfaits'
import { LIGUES } from '../../shared/duels'
import { FONDS, FONDS_DU_PUITS } from '../../shared/fonds'

const ici = path.dirname(fileURLToPath(import.meta.url))
const Database = createRequire(path.join(ici, '..', 'package.json'))('better-sqlite3')
const sortie = path.resolve(process.argv[2] ?? 'rendu-carte')
const seulement = process.argv[3]?.split(',')
const retenu = (nom: string) => !seulement || seulement.some(mot => nom.includes(mot))
mkdirSync(sortie, { recursive: true })
const [largeur, hauteur] = (process.env.ECRAN ?? '360x640').split('x').map(Number)
ProfileStore.tirageEclat = () => false
const { chromium } = createRequire(path.join(spawnSync('npm', ['root', '-g'], { encoding: 'utf8' }).stdout.trim(), 'rendu.js'))('playwright')

/** Un haut fait de la vitrine, tel que l'étagère le range : son emoji et son nom. */
function badge(cle: string, fois = 1) {
  const palier = palierDe(cle)
  const h = palier ? palier.hautFait : hautFait(cle)!
  return { key: cle, emoji: h.emoji, title: palier ? titreDePalier(palier.hautFait, palier.palier) : h.title, fois, dernier: 1, porteurs: 0, rarete: null }
}

/** Sa soirée de ce soir, comme la salle l'ouvre en touchant son nom : troisième sur douze. */
const CE_SOIR = { points: 2450, rang: 3, joueurs: 12, reponses: 14, qcm: 11, justes: 8, estimations: 3, coupDOeil: 0.67 }

/**
 * Son savoir, catégorie par catégorie — tous modes de jeu ensemble : ses
 * écussons en sortent (l'or en histoire, l'argent au cinéma et en musique,
 * ceux de son dos), et ses douze catégories ont leurs dix QCM.
 */
const SAVOIR_DE_LEA = [
  { categorie: 'Culture générale', questions: 100, justes: 70 },
  { categorie: 'Histoire', questions: 262, justes: 212 },
  { categorie: 'Géographie', questions: 83, justes: 52 },
  { categorie: 'Sciences', questions: 69, justes: 38 },
  { categorie: 'Nature', questions: 92, justes: 66 },
  { categorie: 'Cinéma & séries', questions: 212, justes: 182 },
  { categorie: 'Musique', questions: 164, justes: 121 },
  { categorie: 'Arts & lettres', questions: 50, justes: 24 },
  { categorie: 'Sport', questions: 29, justes: 9 },
  { categorie: 'Cuisine', questions: 52, justes: 31 },
  { categorie: 'Jeux & pop culture', questions: 93, justes: 64 },
  { categorie: 'Autour de la fête', questions: 67, justes: 44 },
]

/** La moyenne des joueurs, catégorie par catégorie : le joueur moyen, autour de six sur dix. */
const MOYENNES = {
  'Culture générale': 0.61,
  Histoire: 0.58,
  Géographie: 0.57,
  Sciences: 0.54,
  Nature: 0.6,
  'Cinéma & séries': 0.63,
  Musique: 0.59,
  'Arts & lettres': 0.52,
  Sport: 0.55,
  Cuisine: 0.58,
  'Jeux & pop culture': 0.62,
  'Autour de la fête': 0.64,
}

/** Ses douze sentiers commencés : maître du grand écran et des mythologies, le stade à peine entamé. */
const SENTIERS_DE_LEA = { monde: 8, mythes: 13, oceans: 6, espace: 5, foret: 10, ecran: 13, scene: 11, contes: 4, stade: 1, brigade: 6, arcade: 8, carnaval: 7 }

/** Ce que des mois de soirées lui ont donné, posé sur la carte que rend le serveur — son compagnon, son avatar et son titre restent les siens. */
function habituee(lue: any, ligue = 'or') {
  return {
    ...lue,
    finition: 'or',
    bordure: { ligue, crans: 7 },
    profil: {
      ...lue.profil,
      legendaires: ['lg:phenix', 'lg:licorne', 'lg:dragon', 'lg:chouette'],
      voies: { 'lg:phenix': ['hf:phenix'], 'lg:licorne': ['hf:seul-au-monde'], 'lg:dragon': ['cabinet:dragon'], 'lg:chouette': ['hf:grand-chelem', 'cabinet:chouette'] },
      divins: [],
      vitrine: [badge('hf:grand-chelem'), badge('hf:phenix', 2), badge('hf:oracle')],
      hautsFaits: 17,
      jour: { joues: 46, victoires: 3 },
      duels: { ligue, cote: 1262 },
      campagne: { record: 31, justes: 840, paliers: 12 },
      // Le puits du Sphinx : sa carotte de forage au cadran, quatre strates traversées (les strates, le 29 novembre 2026 au soir).
      puits: { profondeur: 137 },
      ecussons: [
        { categorie: 'Histoire', palier: 3 },
        { categorie: 'Cinéma & séries', palier: 2 },
        { categorie: 'Musique', palier: 2 },
      ],
      savoir: SAVOIR_DE_LEA,
      moyennes: MOYENNES,
      sentiers: SENTIERS_DE_LEA,
      prix: { eus: 7, total: lue.profil.prix?.total ?? 14 },
      fiche: { soirees: 23, precision: 0.71, qcm: 412, justes: 293, coupDOeil: 0.64, estimationsComparees: 58, reflexeMoyenMs: 4200, quizGagnes: 9, meilleureSerie: 11 },
    },
  }
}

/** Une collection où chaque légendaire est venu par un chemin d'une autre sorte. */
const SA_COLLECTION = {
  'lg:chouette': ['hf:grand-chelem', 'cabinet:chouette'],
  'lg:kraken': [],
  'lg:sapin': ['saison:noel'],
  'lg:chimere': ['hf:podium+hf:champion-du-jour+hf:alpiniste'],
  'lg:pegase': ['grandprix:pegase'],
  'lg:jormungandr': ['cadeau:jormungandr'],
  'lg:dedale': ['puits:dedale'],
  'lg:memoire': ['invasion:memoire'],
}

/** La même, le Séraphin au cou : ni Éclat ni sceau, qu'un Divin ne prend pas. */
function divine(carte: any) {
  const { eclat: _eclat, sceau: _sceau, ...reste } = carte
  return { ...reste, legendaire: 'dv:seraphin', finition: 'mat', profil: { ...carte.profil, divins: ['dv:seraphin'] } }
}

interface Etat {
  nom: string
  /** La carte montrée, d'après celle que rend le serveur. */
  carte: (lue: any) => any
  theme?: string
  /** Pas de compagnon à attendre. */
  sansCompagnon?: boolean
  /**
   * Ce qui se touche, une photo chacun : le dos, son savoir, ses sentiers —
   * retournée une, deux, trois fois —, le compagnon, l'avatar ; et le doigt
   * qui glisse vers la gauche, deux fois, puis vers la droite (`glisse`) ;
   * chaque avatar de sa collection touché au dos, puis rendu (`collection`).
   */
  gestes?: readonly ('dos' | 'savoir' | 'sentiers' | 'compagnon' | 'avatar' | 'glisse' | 'collection')[]
  /** Les pièces de sa collection qu'on touche au dos, une photo chacune (`collection`) : toutes, si l'état n'en dit rien. */
  pieces?: readonly string[]
  /** La carte seule, sans la page autour : pour comparer les cadres. */
  seule?: boolean
  /** Un fond peint à l'essai (`FONDS_A_L_ESSAI`) : sa clé, que la page habille d'une feuille à part. */
  essai?: string
}

const avecCeSoir = (c: any) => ({ ...c, ceSoir: CE_SOIR })

const ETATS: Etat[] = [
  { nom: '1-soiree', carte: lue => avecCeSoir(habituee(lue)), gestes: ['dos', 'savoir', 'sentiers', 'compagnon', 'avatar', 'glisse'] },
  { nom: '2-sa-carte', carte: habituee, gestes: ['dos', 'savoir', 'sentiers'] },
  {
    nom: '3-sans-compagnon',
    sansCompagnon: true,
    carte: lue => {
      const c = habituee(lue)
      delete c.profil.compagnon
      return avecCeSoir(c)
    },
  },
  // Une débutante : son emoji, deux soirées, son jeune chat sans nom ni ornement, aucun duel ;
  // cinq catégories à leurs dix QCM — son radar en pétales —, deux sentiers commencés.
  {
    nom: '4-debutante',
    gestes: ['dos', 'savoir', 'sentiers'],
    carte: lue => ({
      ...lue,
      legendaire: undefined,
      finition: 'argent',
      bordure: undefined,
      ceSoir: { ...CE_SOIR, rang: 7, points: 980, justes: 5 },
      profil: {
        ...lue.profil,
        niveau: 4,
        titre: undefined,
        legendaires: [],
        divins: [],
        vitrine: [badge('hf:double')],
        hautsFaits: 1,
        jour: { joues: 3, victoires: 0 },
        duels: undefined,
        campagne: undefined,
        ecussons: [],
        savoir: [
          { categorie: 'Culture générale', questions: 14, justes: 9 },
          { categorie: 'Histoire', questions: 6, justes: 3 },
          { categorie: 'Nature', questions: 11, justes: 6 },
          { categorie: 'Cinéma & séries', questions: 21, justes: 15 },
          { categorie: 'Musique', questions: 12, justes: 7 },
          { categorie: 'Sport', questions: 3, justes: 1 },
          { categorie: 'Jeux & pop culture', questions: 10, justes: 8 },
        ],
        // Un petit serveur : la moyenne des joueurs n'a que huit catégories — des arcs, pas une forme.
        moyennes: Object.fromEntries(Object.entries(MOYENNES).slice(0, 8)),
        sentiers: { foret: 3, ecran: 1 },
        prix: { eus: 1, total: lue.profil.prix?.total ?? 14 },
        fiche: { soirees: 2, precision: 0.55, qcm: 22, justes: 12, coupDOeil: 0.4, estimationsComparees: 5, reflexeMoyenMs: 6100, quizGagnes: 0, meilleureSerie: 3 },
        compagnon: { compagnon: 'chat', rang: 1 },
      },
    }),
  },
  // Un invité sans profil : sa soirée, et rien qui dise ce qui lui manque (invariant 8).
  { nom: '5-anonyme', sansCompagnon: true, carte: () => ({ nom: 'Tom', avatar: '🐼', ceSoir: { ...CE_SOIR, rang: 5, points: 1720, justes: 6, coupDOeil: 0.5 } }) },
  { nom: '6-ivoire', theme: 'ivoire', carte: lue => avecCeSoir(habituee(lue)), gestes: ['dos', 'savoir', 'sentiers'] },
  // Son fond tapisse les deux faces : un dessiné, le théâtre et son lambrequin, un peint — le plus clair, la Cité céleste —, et sous Ivoire.
  { nom: '7-fond-nuit', carte: lue => avecCeSoir({ ...habituee(lue), profil: { ...habituee(lue).profil, fond: 'nuit' } }), gestes: ['dos'] },
  { nom: '7-fond-theatre', carte: lue => ({ ...habituee(lue), profil: { ...habituee(lue).profil, fond: 'theatre' } }), gestes: ['dos'] },
  { nom: '7-fond-cite-celeste', carte: lue => avecCeSoir({ ...habituee(lue), profil: { ...habituee(lue).profil, fond: 'cite-celeste' } }), gestes: ['dos'] },
  { nom: '7-fond-sous-ivoire', theme: 'ivoire', carte: lue => avecCeSoir({ ...habituee(lue), profil: { ...habituee(lue).profil, fond: 'bibliotheque' } }), gestes: ['dos'] },
  // Le cadre de chaque ligue, et sans ligue — la carte seule, côte à côte sur la planche.
  ...LIGUES.map(l => ({ nom: `8-cadre-${l.cle}`, seule: true, carte: (lue: any) => avecCeSoir(habituee(lue, l.cle)) })),
  {
    nom: '8-cadre-sans-ligue',
    seule: true,
    carte: (lue: any) => {
      const c = habituee(lue)
      return avecCeSoir({ ...c, bordure: undefined, profil: { ...c.profil, duels: undefined } })
    },
  },
  // Tout au plus long : un prénom de vingt caractères surnommé ce soir, un long titre, un compagnon nommé de seize.
  {
    nom: '9-au-plus-long',
    carte: lue => {
      const c = habituee(lue, 'maitre')
      return {
        ...c,
        nom: 'Marie-Bérénice (2)',
        laurier: 3,
        ceSoir: CE_SOIR,
        profil: { ...c.profil, prenom: 'Marie-Bérénice', titre: 'hf:grand-chelem', compagnon: { ...c.profil.compagnon, nom: 'Capitaine Moustac' } },
      }
    },
  },
  // Un Divin sur sa carte, habillé depuis le 22 novembre 2026 : en gloire sous sa bordure, à sa propre lumière (`mat`,
  // ce que le serveur dit en « Auto ») ; sans bordure, comme avant ; un métal qui teinte ses rayons ; une lumière qui
  // s'ajoute à sa gloire, sans le faire rapetisser (le 1er décembre 2026) ; sur un fond de carte, et sous Ivoire, où sa
  // lumière s'assombrit pour se lire.
  ...(
    [
      ['en-gloire', {}],
      ['sans-bordure', { bordure: undefined }],
      ['holo', { finition: 'holo' }],
      ['constellation', { finition: 'constellation' }],
      ['helios-maitre', { legendaire: 'dv:helios', bordure: { ligue: 'maitre', crans: 12 } }],
      // Le cas qui a fait changer la règle : Orage épinglé, sous la bordure des maîtres (`retours/2026-12-01/divins-et-lumieres/`).
      ['arbre-orage-maitre', { legendaire: 'dv:arbre', finition: 'orage', bordure: { ligue: 'maitre', crans: 12, motif: 'feuilles-platine' } }],
    ] as const
  ).map(([nom, plus]) => ({
    nom: `10-divin-${nom}`,
    gestes: ['avatar'] as const,
    carte: (lue: any) => avecCeSoir({ ...divine(habituee(lue, 'diamant')), ...plus }),
  })),
  // Sa collection, avatar par avatar (le 22 décembre 2026) : une voie, deux, trois étapes d'un coup, une voie qui n'existe
  // plus, une fête, le puits, et les secrets qu'aucun autre écran ne nomme — un cadeau, un Grand Prix, l'Invasion.
  {
    nom: '13-collection',
    gestes: ['collection'],
    carte: (lue: any) => {
      const c = habituee(lue)
      return avecCeSoir({ ...c, profil: { ...c.profil, legendaires: Object.keys(SA_COLLECTION), voies: SA_COLLECTION, divins: ['dv:seraphin'] } })
    },
  },
  { nom: '13-collection-ivoire', theme: 'ivoire', gestes: ['collection'], pieces: ['lg:chouette'], carte: (lue: any) => avecCeSoir(habituee(lue)) },
  { nom: '13-collection-fond-nuit', gestes: ['collection'], pieces: ['lg:dragon'], carte: (lue: any) => avecCeSoir({ ...habituee(lue), profil: { ...habituee(lue).profil, fond: 'nuit' } }) },
  // Ce qu'il porte dit aussi d'où il vient : un portrait des sentiers, un compagnon, un emoji de collection — et rien d'un emoji de l'inscription.
  ...(
    [
      ['portrait', { legendaire: 'br:cerf' }],
      ['compagnon', { legendaire: 'cp:loup-jeune' }],
      ['emoji', { legendaire: undefined, avatar: '🦚' }],
      ['inscription', { legendaire: undefined, avatar: '🦊' }],
    ] as const
  ).map(([nom, plus]) => ({ nom: `14-porte-${nom}`, gestes: ['avatar'] as const, carte: (lue: any) => avecCeSoir({ ...habituee(lue), ...plus }) })),
  { nom: '10-divin-ivoire', theme: 'ivoire', carte: (lue: any) => avecCeSoir(divine(habituee(lue, 'platine'))), gestes: ['avatar'] },
  { nom: '10-divin-fond-nuit', carte: (lue: any) => avecCeSoir({ ...divine(habituee(lue, 'or')), profil: { ...habituee(lue).profil, fond: 'nuit', divins: ['dv:seraphin'] } }) },
]

// Les fonds à l'essai : un état par image du dossier, recto puis dos.
const DOSSIER_DES_ESSAIS = process.env.FONDS_A_L_ESSAI ? path.resolve(process.env.FONDS_A_L_ESSAI) : null
const ESSAIS = DOSSIER_DES_ESSAIS && existsSync(DOSSIER_DES_ESSAIS) ? readdirSync(DOSSIER_DES_ESSAIS).flatMap(f => /^fond-(.+)-720\.webp$/.exec(f)?.[1] ?? []) : []
// Un fond qui n'est pas encore au catalogue se porte sous la clé d'un fond du puits que l'essai ne montre pas : la carte
// ne pose la classe que d'un fond qu'elle connaît.
const PRETEURS = FONDS_DU_PUITS.map(f => f.key).filter(k => !ESSAIS.includes(k))
const PORTE_SOUS = new Map(ESSAIS.map(cle => [cle, FONDS.some(f => f.key === cle) ? cle : (PRETEURS.shift() ?? cle)]))
for (const cle of ESSAIS) ETATS.push({ nom: `11-essai-${cle}`, essai: cle, carte: (lue: any) => avecCeSoir({ ...habituee(lue), profil: { ...habituee(lue).profil, fond: PORTE_SOUS.get(cle) } }), gestes: ['dos'] })
// Les fonds du puits livrés, tels que la feuille les peint, voile compris (états `12-puits-<clé>`) ; Les Profondeurs à
// leur palier puis bien plus bas, pour voir qu'elles changent avec la profondeur.
for (const f of FONDS_DU_PUITS) {
  const porte = (profondeur: number) => (lue: any) => avecCeSoir({ ...habituee(lue), profil: { ...habituee(lue).profil, fond: f.key, puits: { profondeur } } })
  ETATS.push({ nom: `12-puits-${f.key}`, carte: porte(650), gestes: ['dos'] })
  if (f.key === 'profondeurs') ETATS.push({ nom: '12-puits-profondeurs-1500', carte: porte(1500) })
}
/** La feuille d'un fond à l'essai : son image, la voile des fonds peints, et rien de ce qu'un fond dessiné posait sous la même clé. */
const feuilleDeLEssai = (cle: string) => {
  const sous = PORTE_SOUS.get(cle) ?? cle
  return `
  .carte-fond.fond-${sous} { background: url(/essai-des-fonds/fond-${cle}-720.webp) center top / cover no-repeat, #160c18 !important; border-color: var(--fond-or); }
  .carte-fond.fond-${sous}::before { background: linear-gradient(180deg, rgba(12, 8, 14, 0.42) 0%, rgba(12, 8, 14, 0.5) 38%, rgba(12, 8, 14, 0.64) 66%, rgba(12, 8, 14, 0.74) 100%) !important; }
  .carte-fond.fond-${sous}::after { content: none !important; }`
}

const banc = await demarrer()
const navigateur = await chromium.launch({ headless: true })
const mesures: string[] = []

try {
  const cookie = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')
  const id = ((await (await fetch(`${banc.url}/api/joueur/moi?leger`, { headers: { Cookie: cookie } })).json()) as any).profile.id
  const db = new Database(banc.quizDbUrl.replace(/^file:/, ''))
  db.prepare(`INSERT INTO profile_xp (profile_id, soiree_id, space_id, xp, detail, created_at) VALUES (?, '#rattrapage', '', ?, ?, 1)`).run(id, xpDuNiveau(23), JSON.stringify({ v: VERSION_BAREME }))
  db.prepare('UPDATE profiles SET xp = ?, niche = ? WHERE id = ?').run(xpDuNiveau(23), 'loup', id)
  // Le Phénix (son légendaire) et L'Oracle (son titre), sur son étagère comme une clôture les range.
  const etagere = db.prepare(`INSERT INTO profile_badges (profile_id, badge, soiree_id, space_id, emoji, title, created_at) VALUES (?, ?, 'une-soiree-d-avant', '', ?, ?, 1)`)
  for (const cle of ['hf:phenix', 'hf:oracle', 'hf:grand-chelem']) {
    const b = badge(cle)
    etagere.run(id, cle, b.emoji, b.title)
  }
  // Nox, son loup des étoiles, trois paliers passés.
  db.prepare('INSERT INTO profile_compagnons (profile_id, compagnon, prix, rang, created_at, nom, paliers) VALUES (?, ?, 1000, ?, 1, ?, ?)').run(id, 'loup', 3, 'Nox', 3)
  db.close()
  await banc.redemarrer()
  const porter = (corps: object) => ecrire(banc.url, '/api/joueur/moi', corps, cookie, 'PUT')
  if (!(await porter({ legendaire: 'lg:phenix', titre: 'hf:oracle' })).ok) throw new Error('le Phénix et L’Oracle refusés')

  const ctx = await navigateur.newContext({ viewport: { width: largeur, height: hauteur }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, reducedMotion: 'reduce' })
  const [nom, valeur] = cookie.split('=')
  await ctx.addCookies([{ name: nom, value: valeur, url: banc.url }])
  const page = await ctx.newPage()
  page.on('pageerror', (e: Error) => console.error('[page]', e.message))
  let etat: Etat = ETATS[0]
  await page.route('**/api/joueur/carte', async (route: any) => {
    const reponse = await route.fetch()
    await route.fulfill({ response: reponse, json: etat.carte(await reponse.json()) })
  })
  if (DOSSIER_DES_ESSAIS) {
    await page.route('**/essai-des-fonds/*', (route: any) => route.fulfill({ contentType: 'image/webp', body: readFileSync(path.join(DOSSIER_DES_ESSAIS, path.basename(new URL(route.request().url()).pathname))) }))
  }
  const ouvrir = async () => {
    await page.goto('about:blank')
    await page.goto(`${banc.url}/profil`)
    if (etat.essai) await page.addStyleTag({ content: feuilleDeLEssai(etat.essai) })
    await page.waitForSelector('.profil-boutons .gros-compte')
    await page.click('button.identite-ligne')
    await page.waitForSelector('.carte-joueur .carte-tete')
    if (!etat.sansCompagnon) await page.waitForSelector('.carte-joueur .carte-compagnon .niche-bete img', { timeout: 8000 }).catch(() => console.error(`[${etat.nom}] pas de compagnon`))
    await page.evaluate('Promise.all([...document.images].map(i => i.decode().catch(() => {})))')
    await page.waitForTimeout(700)
  }
  // Ce que la face montrée laisse à défiler, et ce qui sort de l'écran.
  const mesurer = (): Promise<string> =>
    page.evaluate(`(() => {
      const face = [...document.querySelectorAll('.carte-joueur .carte-face')].find(f => !f.inert)
      const d = face && face.querySelector('.carte-defile')
      if (!d) return '(pas de face)'
      const nom = (face.className.match(/carte-(recto|dos|savoir|sentiers)/) || [])[1]
      const boite = document.querySelector('.carte-joueur').getBoundingClientRect()
      const croix = document.querySelector('.carte-croix').getBoundingClientRect()
      const defile = d.scrollHeight > d.clientHeight + 1 ? 'défile de ' + (d.scrollHeight - d.clientHeight) + ' px' : 'tient en entier'
      return nom + ' : face ' + d.clientHeight + ' px, ' + defile + ' · carte ' + Math.round(boite.top) + '→' + Math.round(boite.bottom) + ' · croix ' + (croix.bottom <= innerHeight ? 'en vue' : 'HORS DE L’ÉCRAN') + (document.documentElement.scrollWidth > innerWidth ? ' · DÉBORDE EN LARGEUR' : '')
    })()`)
  const photo = async (fichier: string) => {
    const vu = await mesurer()
    mesures.push(`${fichier} : ${vu}`)
    console.log(`${fichier} : ${vu}`)
    if (etat.seule) {
      const r = await page.locator('.carte-joueur').boundingBox()
      await page.screenshot({ path: path.join(sortie, `${fichier}.png`), clip: { x: Math.max(0, r.x - 8), y: Math.max(0, r.y - 8), width: Math.min(largeur, r.width + 16), height: r.height + 16 } })
    } else await page.screenshot({ path: path.join(sortie, `${fichier}.png`) })
  }
  // Un doigt qui glisse sur la carte, de côté, en vrais événements tactiles
  // (`Input.dispatchTouchEvent`) : la page reçoit des pointeurs `touch`, et
  // le navigateur décide comme au téléphone s'il défile ou s'il les lui laisse.
  const glisser = async (dx: number) => {
    const r = await page.locator('.carte-pivot').boundingBox()
    const cdp = await ctx.newCDPSession(page)
    const y = r.y + r.height * 0.55
    const x0 = r.x + r.width / 2 - dx / 2
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y }] })
    for (let k = 1; k <= 8; k++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x0 + (dx * k) / 8, y }] })
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await cdp.detach()
    await page.waitForTimeout(250)
  }
  for (const e of ETATS.filter(e => retenu(e.nom))) {
    etat = e
    if (e.theme) await porter({ theme: e.theme })
    await ouvrir()
    await photo(e.nom)
    for (const geste of e.gestes ?? []) {
      await ouvrir()
      if (geste === 'glisse') {
        // Deux fois vers la gauche : ses chiffres, puis son savoir ; une fois vers la droite : ses chiffres.
        await glisser(-170)
        await photo(`${e.nom}-glisse-1`)
        await glisser(-170)
        await photo(`${e.nom}-glisse-2`)
        await glisser(170)
        await photo(`${e.nom}-glisse-retour`)
        continue
      }
      if (geste === 'collection') {
        await page.click('.carte-retourner')
        await page.waitForTimeout(400)
        await photo(`${e.nom}-dos`)
        const pieces: string[] = await page.evaluate(`[...document.querySelectorAll('.carte-dos [data-piece]')].map(b => b.dataset.piece)`)
        for (const cle of pieces.filter(p => !e.pieces || e.pieces.includes(p))) {
          await page.tap(`[data-piece="${cle}"]`)
          await page.waitForSelector('.carte-loupe-piece')
          await page.evaluate('Promise.all([...document.images].map(i => i.decode().catch(() => {})))')
          await page.waitForTimeout(450)
          await photo(`${e.nom}-${cle.split(':')[1]}`)
          // Rendue, la carte est au dos, le focus sur l'avatar touché.
          await page.tap('.carte-loupe-bouton')
          await page.waitForSelector(`[data-piece="${cle}"]:focus`, { timeout: 2000 }).catch(() => console.error(`[${e.nom}] le focus n’est pas revenu à ${cle}`))
        }
        continue
      }
      // Le dos, son savoir, ses sentiers : la carte retournée une, deux, trois fois.
      const retournements = { dos: 1, savoir: 2, sentiers: 3 }[geste as string] ?? 0
      for (let k = 0; k < retournements; k++) await page.click('.carte-retourner')
      if (!retournements) await page.click(geste === 'compagnon' ? '.carte-compagnon' : '.carte-avatar-bouton')
      // Ses avatars des sentiers viennent quand la carte se retourne : on attend leurs images.
      if (geste === 'sentiers') await page.waitForSelector('.carte-sentiers .pt image', { timeout: 6000 }).catch(() => console.error(`[${e.nom}] pas d’avatar des sentiers`))
      await page.evaluate('Promise.all([...document.images].map(i => i.decode().catch(() => {})))')
      await page.waitForTimeout(retournements ? 700 : 900)
      await photo(`${e.nom}-${geste}`)
    }
    if (e.theme) await porter({ theme: null })
  }
  // L'aperçu de la loge : « Aperçu de ta carte » au-dessus, « Porter » au pied — un essai en cours.
  etat = { nom: '10-loge-apercu', carte: lue => avecCeSoir(habituee(lue)) }
  if (retenu(etat.nom)) {
    await page.goto('about:blank')
    await page.goto(`${banc.url}/profil#titre`)
    await page.waitForSelector('.loge-panneau')
    await page.locator('.loge-panneau button', { hasText: 'Aucun' }).first().click()
    await page.click('.loge-carte-ouvrir')
    await page.waitForSelector('.carte-joueur .carte-tete')
    await page.waitForSelector('.carte-joueur .carte-compagnon .niche-bete img', { timeout: 8000 }).catch(() => console.error('[loge] pas de compagnon'))
    await page.waitForTimeout(700)
    await photo(etat.nom)
  }
  writeFileSync(path.join(sortie, 'mesures.txt'), mesures.join('\n') + '\n')
} finally {
  await navigateur.close()
  await banc.close()
}
process.exit(0)
