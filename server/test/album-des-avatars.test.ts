// L'album « Mes avatars » : une seule collection, rangée par rareté (la
// maquette 1, choisie le 13 octobre 2026). Trois lignes de « Ma collection »
// séparaient les portraits, les légendaires et les emojis de collection, et
// les gens étaient « confus » : ici, la règle pure de l'album — la rareté de
// chaque avatar, où il se gagne, ses pages, et comment l'obtenir —, et ce que
// le Cabinet de curiosités y ajoute, son drapeau forcé : la règle, la fiche et
// la galerie des compagnons, rendues en HTML. L'écran : `ma-collection.test.ts`.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  AVATARS_DE_L_ALBUM,
  RARETES_D_AVATAR,
  avatarDeLAlbum,
  compteDeLAlbum,
  ouIlSeGagne,
  pageDuDebut,
  pageDuProchain,
  pagesDeLAlbum,
  voiesDeLAvatar,
  voiesDeSaCarte,
} from '../../shared/album'
import { compteDeLaCollection } from '../../shared/collection'
import { LEGENDAIRES, LEGENDAIRES_DU_CABINET, cleDeLaVoie, estUneVoieDExpedition, legendaire, voiesDe, voiesMontrees, voiesTenues, LEGENDAIRE_DES_DEFIS } from '../../shared/legendaires'
import { CABINET_EN_PRODUCTION } from '../../shared/cabinet/ouverture'
import { GARDIENS_DE_SAISON } from '../../shared/cabinet/salles'
import { GARDIENS_DES_ACTES, GARDIENS_DE_LA_TRAVERSEE, GARDIEN_D_HALLOWEEN } from '../../shared/cabinet/traversee'
import { DIVINS } from '../../shared/divins'
import { BRANCHES, PORTRAITS } from '../../shared/branches'
import { AVATARS, COLLECTION } from '../../shared/avatars'
import { COMPAGNONS, COMPAGNONS_DE_LA_BOUTIQUE, FORMES_DES_COMPAGNONS, METAMORPHOSES } from '../../shared/compagnons'
import { hautFait, type HautFaitVu } from '../../shared/hautsfaits'
import { importsStatiques } from './chemin-des-imports'

/**
 * Les épreuves d'avant le Cabinet se lisent le Cabinet fermé, en le disant :
 * c'est leur règle, et le jour où il ouvre en production, le drapeau du code ne
 * doit pas les faire rougir — elles le lisaient d'office, et trois d'entre
 * elles tombaient, le drapeau passé à vrai. Celles du Cabinet, plus bas, le
 * forcent ouvert ; la dernière vérifie que le drapeau du code décide d'office.
 */
const FERME = false

/** Un haut fait du catalogue, tel que la page du profil le reçoit. */
function vu(key: string, fois: number, plus: Partial<HautFaitVu> = {}): HautFaitVu {
  const h = hautFait(key)!
  return { key, famille: h.famille, emoji: h.emoji, title: h.title, rule: 'règle', ton: 'ton' in h ? h.ton : 'eclat', fois, ...plus } as HautFaitVu
}

/** Léa : le Phénix, le Séraphin, deux portraits de la forêt, le niveau 8 — et quelques hauts faits en route. */
const LEA = {
  avatar: '🦊',
  legendaire: 'lg:phenix' as string | null,
  niveau: 8,
  legendaires: ['lg:phenix'],
  divins: [{ key: 'dv:seraphin', legende: 'Il est descendu un soir de grand vent.', ton: 'eclat' as const }],
  sentiers: { foret: 5 },
  hautsFaits: [
    vu('hf:phenix', 1),
    vu('hf:seul-contre-tous', 1),
    vu('hf:seul-au-monde', 0, { origine: 'jour' }),
    vu('hf:habitue', 1, { valeur: 4, prochain: 10 }),
    vu('hf:assidu', 0, { origine: 'jour', valeur: 2, prochain: 7 }),
    vu('hf:podium', 1, { valeur: 3, prochain: 15 }),
    vu('hf:alpiniste', 2, { origine: 'campagne', valeur: 17, prochain: 20 }),
  ],
}

test('l’album : tous les avatars qui se gagnent, une fois chacun, rangés en six pages', () => {
  // Les légendaires, les portraits, les formes des compagnons et leurs
  // métamorphoses, les emojis de collection, les Divins — pas ceux de
  // l'inscription, à tout le monde.
  assert.equal(AVATARS_DE_L_ALBUM.length, LEGENDAIRES.length + PORTRAITS.length + FORMES_DES_COMPAGNONS.length + METAMORPHOSES.length + COLLECTION.length + DIVINS.length)
  assert.equal(new Set(AVATARS_DE_L_ALBUM.map(a => a.cle)).size, AVATARS_DE_L_ALBUM.length)
  for (const emoji of AVATARS) assert.equal(avatarDeLAlbum(emoji), undefined, emoji)
  const parPage = Object.fromEntries(RARETES_D_AVATAR.map(r => [r, AVATARS_DE_L_ALBUM.filter(a => a.rarete === r).length]))
  // Cinq compagnons, une forme sur chacune des pages commune, rare, épique et légendaire — et la métamorphose de
  // chacun, légendaire : la luciole a la sienne depuis le 20 octobre 2026, le panda roux la sienne le même jour. Les
  // cinq légendaires des fêtes du 1er novembre 2026, légendaires aussi, et le Djinn des défis du Cabinet, le même jour ;
  // les dix emojis des niveaux 18 à 29, peu communs, le même jour encore ; et ceux du 31 au 49, huit rares, huit épiques.
  // L'album entier : les deux secrets d'un Grand Prix compris (Pégase et Pégase couronné) — la valeur d'une collection s'y
  // lit —, que les pages ne montrent qu'à qui les a (`pagesDeLAlbum`, plus bas) ; et le premier légendaire offert,
  // Jörmungandr, la Baleine runique et le Dragon du drakkar (le 26 novembre 2026), secrets de même ; et Dédale et
  // Œdipe, ceux du puits du Sphinx (le 29 novembre 2026), et Le Minotaure (le 30), qu'une surprise tait à qui le puits
  // ne se montre pas ; et la Mémoire du monde, l'avatar du butin de l'Invasion (le 6 décembre 2026), secrète, et les
  // quatre formes du Transfuge, son compagnon, une par page, et sa métamorphose, légendaire, qu'on ne voit qu'à qui l'a.
  assert.deepEqual(parPage, { commune: 24, peucommune: 28, rare: 38, epique: 26, legendaire: 65, divin: 19 })
})

test('la rareté dit ce qu’un avatar demande : plus haut sur le sentier, plus rare ; sa forme ultime, légendaire', () => {
  // Chaque branche : le visage commun, le deuxième peu commun, le geste et la lumière rares, le débord épique, la forme ultime légendaire.
  for (const b of BRANCHES) {
    assert.deepEqual(
      b.portraits.map(p => avatarDeLAlbum(p.key)!.rarete),
      ['commune', 'peucommune', 'rare', 'rare', 'epique', 'legendaire'],
      b.key,
    )
  }
  // Les légendaires des hauts faits sont légendaires ; les Divins, à part.
  for (const l of LEGENDAIRES) assert.equal(avatarDeLAlbum(l.key)!.rarete, 'legendaire', l.key)
  for (const d of DIVINS) assert.equal(avatarDeLAlbum(d.key)!.rarete, 'divin', d.key)
  // Les emojis de collection : communs jusqu'au niveau 10 — l'anneau de la loge passe au bleu au même niveau —, peu communs après.
  assert.deepEqual(
    COLLECTION.map(c => `${c.emoji} ${avatarDeLAlbum(c.emoji)!.rarete}`),
    [
      '🦚 commune', '🐢 commune', '🦈 commune', '🦔 commune', '🐝 commune', '🦩 commune',
      '🦥 peucommune', '🐳 peucommune', '🦜 peucommune', '🦦 peucommune', '🐲 peucommune', '🪐 peucommune',
      '🦝 peucommune', '🦑 peucommune', '🦓 peucommune', '🦒 peucommune', '🦘 peucommune', '🦢 peucommune',
      '🦕 peucommune', '🧜 peucommune', '🧚 peucommune', '🌋 peucommune',
      // Au-delà du 30, la couleur de la pierre de leur dizaine : rares, puis épiques.
      '🐬 rare', '🦞 rare', '🐡 rare', '🦀 rare', '🐆 rare', '🦏 rare', '🦍 rare', '🌈 rare',
      '🪁 epique', '🪂 epique', '🧝 epique', '🧙 epique', '🎷 epique', '🎻 epique', '🪕 epique', '🛸 epique',
    ],
  )
})

test('chaque avatar dit où il se gagne — voie après voie ; un Divin, nulle part', () => {
  const lieux = Object.fromEntries(LEGENDAIRES.map(l => [l.key.slice(3), avatarDeLAlbum(l.key, FERME)!.lieux.join(' ')]))
  // L'Expédition effacée (le 31 octobre 2026, le choix du propriétaire), l'album tait sa voie (`voiesMontrees`) : elle
  // mènerait à une page qui n'existe plus. Un légendaire gardé là-bas reste à qui l'a (`cabinet-ouverture.test.ts`).
  assert.deepEqual(lieux, {
    phenix: 'soiree jour',
    dragon: 'soiree jour',
    oracle: 'soiree',
    chouette: 'soiree jour',
    tigre: 'soiree jour',
    licorne: 'soiree jour',
    lion: 'soiree jour',
    renard: 'soiree jour',
    comete: 'soiree',
    kraken: 'soiree jour',
    fantome: 'soiree jour',
    'trou-noir': 'soiree',
    sphinx: 'jour',
    citrouille: 'saison',
    sapin: 'saison',
    bouquet: 'saison',
    // Les cinq fêtes du 1er novembre 2026 : leur saison seule — ni l'Expédition ni le Cabinet.
    rose: 'saison',
    oeuf: 'saison',
    gramophone: 'saison',
    coquillage: 'saison',
    cartable: 'saison',
    aigle: 'jour',
    ouroboros: 'jour',
    scarabee: 'jour',
    coq: 'jour',
    'chauve-souris': 'jour',
    salamandre: 'campagne',
    elephant: 'campagne',
    serpent: 'campagne',
    // Les trois mondes à la fois.
    chimere: 'soiree jour campagne',
    janus: 'soiree jour',
      // Le Djinn ne se gagne qu'au Cabinet, ses dix défis tenus à l'Or : fermé, l'album n'en dit rien.
    djinn: '',
    // Les avatars en plus d'un Grand Prix : rangés le jour venu, à qui bat le fantôme — ou à la fêtée, sa version à elle.
    pegase: 'grand-prix',
    'pegase-couronne': 'grand-prix',
    // Il ne se gagne pas : il s'offre, du QG (`Legendaire.offert`).
    jormungandr: 'cadeau',
    baleine: 'cadeau',
    drakkar: 'cadeau',
    // Ils se gagnent au puits du Sphinx : rangés quand on y descend (`cleDuPuits`).
    dedale: 'puits',
    oedipe: 'puits',
    minotaure: 'puits',
    // Elle tombe avec le vaisseau-mère, dans l'Invasion (`Legendaire.invasion`).
    memoire: 'invasion',
  })
  for (const p of PORTRAITS) assert.deepEqual(avatarDeLAlbum(p.key, FERME)!.lieux, ['sentiers'], p.key)
  for (const c of COLLECTION) assert.deepEqual(avatarDeLAlbum(c.emoji, FERME)!.lieux, ['niveau'], c.emoji)
  for (const d of DIVINS) assert.deepEqual(avatarDeLAlbum(d.key, FERME)!.lieux, [], d.key)
  // Un compagnon s'achète — la luciole aussi, depuis le 31 octobre 2026 — ; ses formes suivantes, dans sa niche ; sa métamorphose, par l'Éclat.
  // Le Transfuge, lui, vient de l'Invasion (`Compagnon.invasion`), puis grandit dans sa niche comme les autres.
  for (const f of FORMES_DES_COMPAGNONS) {
    const venue = f.compagnon === 'transfuge' ? 'invasion' : 'boutique'
    assert.deepEqual(avatarDeLAlbum(f.key, FERME)!.lieux, f.rang === 0 ? [venue] : [venue, 'niche'], f.key)
  }
  for (const f of METAMORPHOSES) {
    const venue = f.compagnon === 'transfuge' ? 'invasion' : 'boutique'
    assert.deepEqual(avatarDeLAlbum(f.key, FERME)!.lieux, [venue, 'niche', 'eclat'], f.key)
  }
  // D'une phrase, à l'oreille : ses voies sont l'une ou l'autre, les étapes d'une voie toutes à la fois.
  const dit = (cle: string) => ouIlSeGagne(avatarDeLAlbum(cle, FERME)!, FERME)
  assert.equal(dit('lg:licorne'), 'en soirée ou au quiz du jour')
  // Une voie de plusieurs lieux : un seul mot pour tous, « en soirée, au quiz du jour et en campagne ».
  assert.equal(dit('lg:chimere'), 'en soirée, au quiz du jour et en campagne')
  assert.equal(dit('lg:janus'), 'en soirée et au quiz du jour')
  assert.equal(dit('lg:phenix'), 'en soirée ou au quiz du jour')
  assert.equal(dit('lg:sphinx'), 'au quiz du jour')
  assert.equal(dit('lg:aigle'), 'au quiz du jour')
  assert.equal(dit('lg:bouquet'), 'pour le Nouvel An')
  assert.equal(dit('lg:oeuf'), 'pour Pâques')
  assert.equal(dit('lg:rose'), 'pour la Saint-Valentin')
  // Comment l'obtenir : sa fête en dates, sans jauge, et ses deux façons — le Cabinet ouvert n'y change rien, il n'y garde pas.
  for (const cabinet of [FERME, true]) {
    assert.deepEqual(voiesDeLAvatar('lg:oeuf', LEA, cabinet), [
      [{ lieu: 'saison', titre: 'Pour Pâques, du vendredi saint au lundi de Pâques', regle: '2 jours de quiz du jour, ou une soirée ces jours-là', tenue: false, progres: null }],
    ])
  }
  assert.equal(dit('br:lynx'), 'sur les sentiers')
  assert.equal(dit('🐳'), 'au niveau 12')
  assert.equal(dit('dv:seraphin'), '')
  assert.equal(dit('cp:loup-louveteau'), 'en boutique')
  assert.equal(dit('cp:chat-adulte'), 'en boutique, puis à 300 bonnes réponses avec lui')
  // Chacun à son genre : « en le portant » se lisait de travers sous la tortue.
  assert.equal(dit('cp:tortue-ile'), 'en boutique, puis à 500 bonnes réponses avec elle')
  assert.equal(dit('cp:tortue-fleurs'), 'en boutique, puis à 500 bonnes réponses avec elle et par l’Éclat')
  // La luciole se gagnait en expédition (la Première traversée, le 20 octobre 2026) ; elle s'achète désormais.
  assert.equal(dit('cp:luciole-ver'), 'en boutique')
  assert.equal(dit('cp:luciole-constellation'), 'en boutique, puis à 500 bonnes réponses avec elle')
  assert.equal(dit('cp:luciole-aurore'), 'en boutique, puis à 500 bonnes réponses avec elle et par l’Éclat')
})

test('une page par rareté : ce qu’on a d’abord, puis ce qui reste, chacun dans l’ordre du catalogue — le compte de la collection est le sien', () => {
  const pages = pagesDeLAlbum(LEA)
  assert.deepEqual(
    pages.map(p => `${p.rarete} ${p.acquis}/${p.total}`),
    // Le blaireau (palier 4) et l'écureuil (palier 2) ; cinq emojis jusqu'au niveau 8 ; le Phénix ; le Séraphin.
    ['commune 6/23', 'peucommune 1/28', 'rare 0/37', 'epique 0/25', 'legendaire 1/54', 'divin 1/19'],
  )
  const commune = pages[0].avatars
  assert.deepEqual(
    commune.filter(a => a.aLui).map(a => a.avatar.cle),
    ['br:ecureuil', '🦚', '🐢', '🦈', '🦔', '🐝'],
  )
  assert.ok(commune.findIndex(a => !a.aLui) === 6 && commune.slice(6).every(a => !a.aLui), 'ce qui reste vient ensuite')
  // Le Phénix d'abord, puis les trente et un autres légendaires — le Djinn des défis du Cabinet compris —, puis les
  // douze formes ultimes des sentiers, et les quatre des compagnons, chacune suivie de sa métamorphose.
  const legendaires = pages[4].avatars.map(a => a.avatar.cle)
  assert.equal(legendaires[0], 'lg:phenix')
  // Les secrets d'un Grand Prix se taisent : il n'en a aucun. Ceux du puits du Sphinx aussi : il ne se montre pas à elle.
  assert.deepEqual(legendaires.slice(1, 32), LEGENDAIRES.filter(l => l.key !== 'lg:phenix' && !l.secret && !l.puits).map(l => l.key))
  // Le puits ouvert ou déjà joué, Dédale, Œdipe et Le Minotaure prennent leur place, à la suite des autres.
  const avecLePuits = pagesDeLAlbum({ ...LEA, puitsMontre: true })[4].avatars.map(a => a.avatar.cle)
  assert.deepEqual(avecLePuits.slice(1, 35), LEGENDAIRES.filter(l => l.key !== 'lg:phenix' && !l.secret).map(l => l.key))
  assert.deepEqual(legendaires.slice(32, 44), BRANCHES.map(b => b.portraits[5].key))
  assert.deepEqual(legendaires.slice(44), [
    'cp:loup-ultime',
    'cp:loup-tempete',
    'cp:chat-esprit',
    'cp:chat-soleil',
    'cp:tortue-ile',
    'cp:tortue-fleurs',
    'cp:luciole-constellation',
    'cp:luciole-aurore',
    'cp:panda-erable',
    'cp:panda-sakura',
  ])
  // Le Transfuge se tait à qui ne l'a pas : ceux de la boutique seulement.
  assert.deepEqual(legendaires.slice(44), COMPAGNONS_DE_LA_BOUTIQUE.flatMap(c => [c.formes[3].key, ...(c.lumiere ? [c.lumiere.key] : [])]))
  // Une seule règle compte l'album, sa ligne de « Ma collection » et son total.
  assert.deepEqual(compteDeLAlbum(LEA), { acquis: 9, total: 186 })
  assert.deepEqual(compteDeLAlbum(LEA), { acquis: pages.reduce((s, p) => s + p.acquis, 0), total: pages.reduce((s, p) => s + p.total, 0) })
  const avatars = compteDeLaCollection({ ...LEA, ouvertes: [], prix: [], ecussons: [] } as any).familles.find(f => f.famille === 'avatars')!
  assert.deepEqual(avatars.parties, [{ partie: 'avatars', acquis: 9, total: 186 }])
})

test('les compagnons dans l’album : chaque forme à sa page, achetées en boutique, puis grandies dans sa niche', () => {
  for (const c of COMPAGNONS) {
    assert.deepEqual(
      c.formes.map(f => avatarDeLAlbum(f.key)!.rarete),
      ['commune', 'rare', 'epique', 'legendaire'],
      c.key,
    )
  }
  // Le loup acheté et grandi d'une forme : ses deux premières sont à lui, le reste à gagner.
  const AVEC_LE_LOUP = {
    ...LEA,
    legendaire: 'cp:loup-jeune',
    compagnons: [{ compagnon: 'loup' as const, rang: 1 }],
    boutique: { confettis: { gagnes: 0, depenses: 0, solde: 0 }, possedes: [], porte: null, jour: '2026-10-13', compagnons: [{ compagnon: 'loup' as const, rang: 1, justes: 162 }] },
  }
  assert.deepEqual(compteDeLAlbum(AVEC_LE_LOUP), { acquis: 11, total: 186 })
  assert.equal(pageDuDebut(AVEC_LE_LOUP), 'rare', 'il porte le jeune loup : la page rare')
  assert.equal(pageDuProchain(LEA, 'compagnon'), 'commune', 'aucun acheté : la première forme de chacun')
  assert.equal(pageDuProchain(AVEC_LE_LOUP, 'compagnon'), 'commune', 'le chat et la tortue restent à acheter')
  // Comment l'obtenir : l'acheter ; puis tant de bonnes réponses dans sa niche, et où il en est.
  assert.deepEqual(voiesDeLAvatar('cp:tortue-bebe', LEA, FERME), [
    [{ lieu: 'boutique', titre: 'En boutique : 1000 confettis', regle: 'La Tortue-île s’achète à sa première forme, puis grandit avec toi', tenue: false, progres: null }],
  ])
  // La luciole s'achète comme eux depuis le 31 octobre 2026 : l'Expédition, dont la Première traversée l'amenait, est effacée.
  assert.deepEqual(voiesDeLAvatar('cp:luciole-ver', LEA, FERME), [
    [{ lieu: 'boutique', titre: 'En boutique : 1000 confettis', regle: 'La Luciole s’achète à sa première forme, puis grandit avec toi', tenue: false, progres: null }],
  ])
  assert.equal(voiesDeLAvatar('cp:luciole-jeune', { ...LEA, compagnons: [{ compagnon: 'luciole', rang: 0 }] }, FERME)[0][0].tenue, true, 'à lui : sa première étape est tenue')
  const [[achat, adulte]] = voiesDeLAvatar('cp:loup-adulte', AVEC_LE_LOUP, FERME)
  assert.equal(achat.tenue, true)
  assert.deepEqual(adulte, {
    lieu: 'niche',
    titre: 'Dans sa niche : 300 bonnes réponses',
    regle: 'Celles qui rapportent un confetti, en soirée, au quiz du jour et en campagne',
    tenue: false,
    progres: { acquis: 162, requis: 300, dit: '162 sur 300' },
  })
  // Pas encore acheté : rien à compter.
  assert.equal(voiesDeLAvatar('cp:chat-jeune', AVEC_LE_LOUP, FERME)[0][1].progres, null)
  assert.equal(voiesDeLAvatar('cp:tortue-jeune', AVEC_LE_LOUP, FERME)[0][1].titre, 'Dans sa niche : 100 bonnes réponses')
  // Atteinte, une forme le reste : sa jauge est pleine, même si ses bonnes réponses ont redescendu.
  assert.deepEqual(voiesDeLAvatar('cp:loup-jeune', { ...AVEC_LE_LOUP, boutique: { ...AVEC_LE_LOUP.boutique, compagnons: [{ compagnon: 'loup', rang: 1, justes: 40 }] } }, FERME)[0][1].progres, {
    acquis: 100,
    requis: 100,
    dit: '100 sur 100',
  })
  // Sa métamorphose : l'acheter, sa forme ultime, puis l'Éclat en portant l'une de ses formes — un tirage, sans jauge.
  const [[, ultime, eclat]] = voiesDeLAvatar('cp:loup-tempete', AVEC_LE_LOUP, FERME)
  assert.equal(ultime.titre, 'Dans sa niche : 500 bonnes réponses')
  assert.deepEqual(eclat, {
    lieu: 'eclat',
    titre: 'Par l’Éclat : en portant l’une de ses formes',
    regle: 'Une chance sur 40 par soirée à deux ou quiz du jour, sur 20 au défi de la semaine',
    tenue: false,
    progres: null,
  })
  // L'Éclat tombé — sur le louveteau, il y a longtemps — : tenu ; sa métamorphose s'ouvre à sa forme ultime, et pas avant.
  const ECLATE = { ...AVEC_LE_LOUP, compagnons: [{ compagnon: 'loup' as const, rang: 1, eclat: true as const }] }
  assert.equal(voiesDeLAvatar('cp:loup-tempete', ECLATE, FERME)[0][2].tenue, true)
  assert.deepEqual(compteDeLAlbum(ECLATE), { acquis: 11, total: 186 })
  const ULTIME = { ...ECLATE, compagnons: [{ compagnon: 'loup' as const, rang: 3, eclat: true as const }] }
  assert.deepEqual(compteDeLAlbum(ULTIME), { acquis: 14, total: 186 }, 'ses quatre formes, et sa métamorphose')
  // La luciole éclatée à sa forme ultime : ses quatre formes, et sa luciole-aurore (le 20 octobre 2026) ; sans l'Éclat, les quatre seules.
  const LUCIOLE = { ...LEA, compagnons: [{ compagnon: 'luciole' as const, rang: 3, eclat: true as const }] }
  assert.deepEqual(compteDeLAlbum(LUCIOLE), { acquis: 14, total: 186 })
  assert.deepEqual(compteDeLAlbum({ ...LEA, compagnons: [{ compagnon: 'luciole' as const, rang: 3 }] }), { acquis: 13, total: 186 })
  assert.ok(pagesDeLAlbum(ULTIME)[4].avatars.some(a => a.aLui && a.avatar.cle === 'cp:loup-tempete'))
  // Sa voie part de la boutique, comme ses formes : l'achat, sa forme ultime, puis l'Éclat.
  assert.deepEqual(
    voiesDeLAvatar('cp:luciole-aurore', LEA, FERME)[0].map(e => [e.lieu, e.titre]),
    [
      ['boutique', 'En boutique : 1000 confettis'],
      ['niche', 'Dans sa niche : 500 bonnes réponses'],
      ['eclat', 'Par l’Éclat : en portant l’une de ses formes'],
    ],
  )
})

test('l’album s’ouvre sur la page de ce qu’il porte, sinon sur la première où il reste à gagner', () => {
  assert.equal(pageDuDebut(LEA), 'legendaire')
  assert.equal(pageDuDebut({ ...LEA, legendaire: 'br:blaireau' }), 'peucommune')
  assert.equal(pageDuDebut({ ...LEA, legendaire: 'dv:seraphin' }), 'divin')
  assert.equal(pageDuDebut({ ...LEA, legendaire: null, avatar: '🐝' }), 'commune')
  // Un emoji de l'inscription : la première page où il reste à gagner.
  assert.equal(pageDuDebut({ ...LEA, legendaire: null }), 'commune')
  // Un emoji de collection au-dessus de son niveau ne se porte pas : il ne compte pas.
  assert.equal(pageDuDebut({ ...LEA, legendaire: null, avatar: '🪐' }), 'commune')
  // « N à gagner : où ? », dans la loge : la page du prochain de sa sorte.
  assert.equal(pageDuProchain(LEA, 'legendaire'), 'legendaire')
  assert.equal(pageDuProchain(LEA, 'portrait'), 'commune')
  assert.equal(pageDuProchain(LEA, 'emoji'), 'commune')
  assert.equal(pageDuProchain({ ...LEA, niveau: 9 }, 'emoji'), 'peucommune')
  // Au-delà du 30, le prochain est sur la page de la pierre de sa dizaine ; au 49, il n'en reste plus.
  assert.equal(pageDuProchain({ ...LEA, niveau: 30 }, 'emoji'), 'rare')
  assert.equal(pageDuProchain({ ...LEA, niveau: 40 }, 'emoji'), 'epique')
  assert.equal(pageDuProchain({ ...LEA, niveau: 49 }, 'emoji'), null)
  assert.equal(pageDuProchain({ ...LEA, sentiers: Object.fromEntries(BRANCHES.map(b => [b.key, 6])) }, 'portrait'), 'rare')
})

test('comment l’obtenir : ses voies — l’une suffit —, chacune ses étapes, son lieu et où il en est', () => {
  // La Licorne : en soirée, ou au quiz du jour — la maquette de la fiche.
  assert.deepEqual(voiesDeLAvatar('lg:licorne', LEA, FERME), [
    [
      {
        lieu: 'soiree',
        titre: 'En soirée : 3 fois « Seul contre tous »',
        regle: 'Seul de la salle à trouver une question, six réponses au moins',
        tenue: false,
        progres: { acquis: 1, requis: 3, dit: '1 sur 3' },
      },
    ],
    [
      {
        lieu: 'jour',
        titre: 'Au quiz du jour : 3 fois « Seul au monde »',
        regle: 'Seul de tous les joueurs du jour à trouver une question',
        tenue: false,
        progres: { acquis: 0, requis: 3, dit: '0 sur 3' },
      },
    ],
  ])
  // Un palier de carrière : ce qu'il compte, et où il en est.
  const [habitue, assidu] = voiesDeLAvatar('lg:renard', LEA, FERME).map(v => v[0])
  assert.equal(habitue.titre, 'En soirée : « L’Habitué » · Argent')
  assert.equal(habitue.regle, '10 soirées jouées')
  assert.deepEqual(habitue.progres, { acquis: 4, requis: 10, dit: '4 sur 10' })
  assert.equal(assidu.titre, 'Au quiz du jour : « L’Assidu » · Argent')
  assert.deepEqual(assidu.progres, { acquis: 2, requis: 30, dit: '2 sur 30' })
  // La Chimère : une seule voie, trois étapes à la fois — chacune son lieu ; celle qu'il a déjà, tenue.
  const [chimere] = voiesDeLAvatar('lg:chimere', LEA, FERME)
  assert.deepEqual(
    chimere.map(e => [e.lieu, e.titre, e.tenue, e.progres?.dit ?? null]),
    [
      ['soiree', 'En soirée : « L’Habitué du Podium » · Bronze', true, '3 sur 3'],
      // Un seul jour suffit au bronze : rien à compter.
      ['jour', 'Au quiz du jour : « Le Champion du jour » · Bronze', false, null],
      ['campagne', 'En campagne : « L’Alpiniste » · Or', false, '17 sur 20'],
    ],
  )
  // Un haut fait qu'il suffit de décrocher une fois : pas de jauge.
  assert.deepEqual(voiesDeLAvatar('lg:phenix', LEA, FERME)[0], [
    { lieu: 'soiree', titre: 'En soirée : « Le Phénix »', regle: 'Gagner un quiz après avoir fini dans la moitié basse du précédent', tenue: true, progres: null },
  ])
  // Un légendaire de saison : ses dates, sans jauge — l'expédition partie ces jours-là ne se dit plus, effacée le 31 octobre 2026.
  assert.deepEqual(voiesDeLAvatar('lg:citrouille', LEA, FERME), [
    [
      {
        lieu: 'saison',
        titre: 'Pour Halloween, du 25 octobre au 1er novembre',
        regle: '3 jours de quiz du jour, ou une soirée ces jours-là',
        tenue: false,
        progres: null,
      },
    ],
  ])
  // Un portrait : le palier de son sentier ; un emoji de collection : son niveau.
  assert.deepEqual(voiesDeLAvatar('br:lynx', LEA, FERME), [
    [
      {
        lieu: 'sentiers',
        titre: 'Sur les sentiers : le palier 6 du sentier de la forêt',
        regle: 'Un portrait tous les deux paliers d’un sentier du savoir, dans la campagne',
        tenue: false,
        progres: { acquis: 5, requis: 6, dit: 'palier 5 sur 6' },
      },
    ],
  ])
  assert.deepEqual(voiesDeLAvatar('🐳', LEA, FERME)[0][0].titre, 'Au niveau 12')
  assert.deepEqual(voiesDeLAvatar('🐳', LEA, FERME)[0][0].progres, { acquis: 8, requis: 12, dit: 'niveau 8 sur 12' })
  assert.equal(voiesDeLAvatar('🐝', LEA, FERME)[0][0].tenue, true)
  // Chaque légendaire a au moins une voie, chaque étape son titre ; ni l'emoji de l'inscription ni une clé inconnue n'en ont.
  // Un titre ne dit jamais une clé brute — un haut fait, une voie rangée : une voie montrée que l'album ne sait pas
  // dire tombait sur « En soirée : « cabinet:phenix » » (la voie du Cabinet, que l'album tait tant qu'il est fermé).
  for (const l of LEGENDAIRES) {
    // Le Djinn n'a que sa voie du Cabinet, que l'album tait le Cabinet fermé : ouvert, il la dit, sans clé brute.
    const voies = voiesDeLAvatar(l.key, LEA, l.key === LEGENDAIRE_DES_DEFIS ? true : FERME)
    assert.ok(voies.length > 0 && voies.every(v => v.length > 0 && v.every(e => e.titre && !/\b(hf|saison|expedition|cabinet):/.test(e.titre))), l.key)
  }
  assert.deepEqual(voiesDeLAvatar(LEGENDAIRE_DES_DEFIS, LEA, FERME), [], 'fermé, le Cabinet ne se dit pas')
  assert.equal(voiesDeLAvatar(LEGENDAIRE_DES_DEFIS, LEA, true)[0][0].titre, 'Au Cabinet : tenir les dix défis de tes cartes à l’Or')
  assert.deepEqual(voiesDeLAvatar('🦊', LEA, FERME), [])
  assert.deepEqual(voiesDeLAvatar('lg:inconnu', LEA, FERME), [])
})

test('une voie rangée se dit tenue s’il a le légendaire : les hauts faits que la page reçoit ne la portent jamais', () => {
  // Le Kraken gardé au bout de l'acte 3 : une ligne `expedition:kraken`, qu'aucun haut fait ne dit. Lue des hauts faits,
  // l'étape se disait à faire, le légendaire en main. L'Expédition effacée (le 31 octobre 2026), sa voie se tait ; celle
  // du Cabinet est rangée de même (`cabinet:kraken`), et se lit à la même règle, le Cabinet ouvert.
  const kraken = (legendaires: string[]) => voiesDeLAvatar('lg:kraken', { ...LEA, legendaires }, true).flat().find(e => e.lieu === 'cabinet')!
  assert.equal(kraken(['lg:phenix', 'lg:kraken']).tenue, true)
  assert.equal(kraken(['lg:phenix']).tenue, false)
  // Une voie qui se compte, elle, se lit toujours de ses hauts faits : le Kraken à lui n'en fait pas trois lanternes rouges.
  const lanterne = voiesDeLAvatar('lg:kraken', { ...LEA, legendaires: ['lg:kraken'] }, FERME)[0][0]
  assert.equal(lanterne.lieu, 'soiree')
  assert.equal(lanterne.tenue, false)
})

test('un Divin ne dit pas comment il descend : ni voie, ni lieu, ni progression — descendu ou non (invariant 21)', () => {
  for (const d of DIVINS) {
    assert.deepEqual(voiesDeLAvatar(d.key, LEA), [], d.key)
    assert.deepEqual(voiesDeLAvatar(d.key, { ...LEA, divins: DIVINS.map(x => ({ key: x.key, legende: '…', ton: 'eclat' as const })) }), [], d.key)
  }
  // L'album ne connaît des Divins que leur liste publique.
  const source = readFileSync(new URL('../../shared/album.ts', import.meta.url), 'utf8')
  assert.doesNotMatch(source, /core\/divins|regleDuDivin|descend(re|u) si/)
  assert.match(source, /import \{ DIVINS \} from '\.\/divins'/)
})

// ── Le Cabinet de curiosités ───────────────────────────────────────────────
// Vingt gardiens s'y gagnent, choisis au bout d'une traversée gagnée dont ils
// gardent un acte, et la Citrouille de même à Halloween (la traversée, depuis
// le soir du 31 octobre 2026 : le musée d'avant — une salle à compléter, à
// dorer, la poussière d'or — n'a plus d'écran, et l'album le disait encore le
// 10 novembre 2026). Le drapeau du code (`voiesMontrees`) est ouvert depuis le
// 31 octobre 2026 ; les épreuves le forcent, ouvert ou fermé, pour lire l'un et
// l'autre album.

/** Les gardiens de saison que la traversée fait garder un acte à leur fête : la Citrouille seule (`choisirLesGardiens`). */
const GARDENT_A_LEUR_FETE = GARDIENS_DE_SAISON.filter(g => GARDIENS_DE_LA_TRAVERSEE.some(t => t.cle === g))
/** Les vingt et un qui se gagnent au Cabinet : les vingt à voie, et la Citrouille, dont il range la condition même. */
const GARDIENS = [...LEGENDAIRES_DU_CABINET, ...GARDENT_A_LEUR_FETE]

/**
 * Le Cabinet ouvert, l'album dit-il encore la voie de l'Expédition ? Ce qu'en
 * décide `voiesMontrees` pour les légendaires qu'elle garde : vrai tant que son
 * départ est ouvert, faux le jour où il ferme et où leur voie se tait — ce qui
 * suit se lit sous l'un et l'autre, la voie du Cabinet dite au bout.
 */
const EXPEDITION_DITE = LEGENDAIRES.some(l => voiesMontrees(l, true).some(estUneVoieDExpedition))
const EN_EXPEDITION = EXPEDITION_DITE ? (['expedition'] as const) : []

test('le Cabinet ouvert, chaque gardien s’y gagne aussi : son lieu, sa phrase, voie après voie', () => {
  assert.deepEqual(GARDENT_A_LEUR_FETE, [GARDIEN_D_HALLOWEEN])
  assert.equal(GARDIENS.length, 21)
  // Ce que l'album promet « au Cabinet », la traversée le tient : chacun y garde un acte — sinon sa fiche enverrait
  // chercher un gardien qu'aucune traversée ne tire.
  assert.deepEqual([...GARDIENS].sort(), GARDIENS_DE_LA_TRAVERSEE.map(g => g.cle).sort())
  assert.deepEqual([...LEGENDAIRES_DU_CABINET].sort(), GARDIENS_DES_ACTES.flat().sort())
  for (const l of LEGENDAIRES) {
    const ferme = avatarDeLAlbum(l.key, false)!.lieux
    const ouvert = avatarDeLAlbum(l.key, true)!.lieux
    // Une voie de plus, au bout : rien de ce qu'il disait ne bouge, la pastille non plus (son premier lieu). Le Djinn,
    // qui ne se gagne qu'au Cabinet — ses dix défis tenus à l'Or —, n'a que celle-là.
    assert.deepEqual(ouvert, GARDIENS.includes(l.key) || l.key === LEGENDAIRE_DES_DEFIS ? [...ferme, 'cabinet'] : ferme, l.key)
  }
  assert.deepEqual(avatarDeLAlbum('lg:phenix', true)!.lieux, ['soiree', 'jour', ...EN_EXPEDITION, 'cabinet'])
  assert.deepEqual(avatarDeLAlbum('lg:citrouille', true)!.lieux, ['saison', ...EN_EXPEDITION, 'cabinet'], 'sa fête, au Cabinet aussi')
  // Le Sapin et le Bouquet final ne gardent aucun acte : le musée rangeait leur fête d'une œuvre gagnée, la traversée non.
  for (const cle of ['lg:sapin', 'lg:bouquet']) assert.deepEqual(avatarDeLAlbum(cle, true)!.lieux, ['saison', ...EN_EXPEDITION], cle)
  assert.deepEqual(avatarDeLAlbum('lg:licorne', true)!.lieux, ['soiree', 'jour'], 'sans joker, pas de gardien')
  const dit = (cle: string) => ouIlSeGagne(avatarDeLAlbum(cle, true)!, true)
  assert.equal(dit('lg:phenix'), EXPEDITION_DITE ? 'en soirée, au quiz du jour, en expédition ou au Cabinet' : 'en soirée, au quiz du jour ou au Cabinet')
  assert.equal(dit('lg:sphinx'), EXPEDITION_DITE ? 'au quiz du jour, en expédition ou au Cabinet' : 'au quiz du jour ou au Cabinet')
  // Une voie de plusieurs lieux : chaque « ou » se dit, sans quoi le Cabinet se lisait dans la même voie que l'expédition.
  assert.equal(dit('lg:chimere'), `en soirée, au quiz du jour et en campagne, ${EXPEDITION_DITE ? 'ou en expédition, ' : ''}ou au Cabinet`)
  assert.equal(dit('lg:janus'), `en soirée et au quiz du jour, ${EXPEDITION_DITE ? 'ou en expédition, ' : ''}ou au Cabinet`)
  assert.equal(dit('lg:licorne'), 'en soirée ou au quiz du jour')
  assert.equal(dit('lg:citrouille'), 'pour Halloween', 'un légendaire de saison se dit par sa fête')
})

test('comment l’obtenir au Cabinet : le choisir au bout d’une traversée gagnée — sans jauge, tenu s’il a le légendaire, plus un mot du musée', () => {
  const auCabinet = (cle: string, p = LEA) => voiesDeLAvatar(cle, p, true).flat().filter(e => e.lieu === 'cabinet')
  // Une seule phrase pour les vingt : le gardien d'une salle comme le Scarabée et le Trou noir, que le musée réveillait
  // d'une série et de toutes ses œuvres. Plus aucun écran ne complète une salle, ne dore un cadre ni ne dépense de poussière.
  const titre = 'Au Cabinet : le choisir au bout d’une traversée'
  const regle = 'Quand il garde un acte, gagne la traversée — ses trois gardiens vaincus —, puis choisis-le parmi eux'
  assert.deepEqual(auCabinet('lg:phenix'), [{ lieu: 'cabinet', titre, regle, tenue: true, progres: null }])
  for (const cle of ['lg:ouroboros', 'lg:coq', 'lg:chimere', 'lg:chouette', 'lg:scarabee', 'lg:trou-noir']) {
    assert.deepEqual(auCabinet(cle), [{ lieu: 'cabinet', titre, regle, tenue: false, progres: null }], cle)
  }
  // Les étapes que le Cabinet touche — la sienne, et la fête d'un gardien de saison : un haut fait de soirée, lui, parle de
  // « la salle » sans rien dire du musée.
  for (const l of LEGENDAIRES) {
    for (const e of voiesDeLAvatar(l.key, LEA, true).flat()) {
      if (e.lieu !== 'cabinet' && e.lieu !== 'saison') continue
      assert.doesNotMatch(`${e.titre} ${e.regle}`, /musée|salle|Vestibule|dor(er|é)|œuvre|poussière|revenir chaque jour/i, l.key)
    }
  }
  // Une voie à elle, au bout : celle de l'Expédition reste, l'une ou l'autre suffit.
  const phenix = voiesDeLAvatar('lg:phenix', LEA, true)
  assert.deepEqual(phenix.slice(0, -1), voiesDeLAvatar('lg:phenix', LEA, false))
  assert.deepEqual(phenix.at(-1)!.map(e => e.lieu), ['cabinet'])
  // Sa tenue se lit des légendaires qu'il a : la ligne `cabinet:kraken` n'est pas un haut fait que la page reçoive.
  assert.equal(auCabinet('lg:kraken', { ...LEA, legendaires: ['lg:kraken'] })[0].tenue, true)
  assert.equal(auCabinet('lg:kraken')[0].tenue, false)
  // Chacun des vingt a la sienne, dite en mots — jamais « En soirée : « cabinet:phenix » », qu'un lieu oublié faisait lire.
  for (const cle of LEGENDAIRES_DU_CABINET) {
    const [e] = auCabinet(cle)
    assert.ok(e && e.titre.startsWith('Au Cabinet : ') && e.regle && e.progres === null, cle)
  }
  for (const l of LEGENDAIRES) {
    for (const e of voiesDeLAvatar(l.key, LEA, true).flat()) assert.doesNotMatch(e.titre, /\b(hf|saison|expedition|cabinet):/, l.key)
  }
  // Ceux de saison n'ont pas de voie à eux. La Citrouille garde l'acte I d'une traversée partie à Halloween, une fois sur
  // deux : choisie au bout, le Cabinet range sa fête même — sa règle le dit dans ses dates.
  assert.deepEqual(voiesDeLAvatar('lg:citrouille', LEA, true), [
    [
      {
        lieu: 'saison',
        titre: 'Pour Halloween, du 25 octobre au 1er novembre',
        regle: EXPEDITION_DITE
          ? '3 jours de quiz du jour, une soirée ces jours-là, la choisir au bout d’une traversée du Cabinet partie ces jours-là, si elle y garde un acte, ou le garder au bout d’une expédition partie ces jours-là'
          : '3 jours de quiz du jour, une soirée ces jours-là, ou la choisir au bout d’une traversée du Cabinet partie ces jours-là, si elle y garde un acte',
        tenue: false,
        progres: null,
      },
    ],
  ])
  // Le Sapin et le Bouquet final : ni acte à garder, ni œuvre à gagner — le Cabinet ouvert ne change rien à leur fiche.
  for (const cle of ['lg:sapin', 'lg:bouquet']) {
    assert.deepEqual(voiesDeLAvatar(cle, LEA, true), voiesDeLAvatar(cle, LEA, false), cle)
    assert.doesNotMatch(voiesDeLAvatar(cle, LEA, true)[0][0].regle, /Cabinet/, cle)
  }
  // Ni l'Aigle, ni la Licorne, ni l'Éléphant : ils ne gardent rien. Un Divin, toujours rien (invariant 21).
  for (const cle of ['lg:aigle', 'lg:licorne', 'lg:elephant']) assert.deepEqual(voiesDeLAvatar(cle, LEA, true), voiesDeLAvatar(cle, LEA, false), cle)
  for (const d of DIVINS) {
    assert.deepEqual(voiesDeLAvatar(d.key, LEA, true), [], d.key)
    assert.deepEqual(avatarDeLAlbum(d.key, true)!.lieux, [], d.key)
  }
})

test('la luciole, le Cabinet ouvert ou fermé : en boutique, comme les autres — sa voie, ses lieux, sa phrase', () => {
  // La première salle complète du Cabinet l'amenait d'abord, quand l'Expédition fermait son départ (le 25 octobre 2026) ;
  // depuis le 31 octobre 2026, l'Expédition effacée, elle s'achète à la boutique (le choix du propriétaire). Le Cabinet
  // l'offre toujours à sa première salle complète (`cabinet-gardiens.test.ts`), comme un coffre peut l'offrir : un
  // cadeau, pas une voie que l'album promet.
  for (const cle of ['cp:luciole-ver', 'cp:luciole-constellation', 'cp:luciole-aurore']) {
    assert.deepEqual(voiesDeLAvatar(cle, LEA, true), voiesDeLAvatar(cle, LEA, false), cle)
    assert.deepEqual(avatarDeLAlbum(cle, true)!.lieux, avatarDeLAlbum(cle, false)!.lieux, cle)
  }
  assert.deepEqual(voiesDeLAvatar('cp:luciole-ver', LEA, true), [
    [{ lieu: 'boutique', titre: 'En boutique : 1000 confettis', regle: 'La Luciole s’achète à sa première forme, puis grandit avec toi', tenue: false, progres: null }],
  ])
  // Ses formes suivantes : l'acheter, puis grandir — et l'Éclat pour sa métamorphose.
  assert.deepEqual(
    voiesDeLAvatar('cp:luciole-aurore', LEA, true).map(v => v.map(e => e.lieu)),
    [['boutique', 'niche', 'eclat']],
  )
  const sienne = { ...LEA, compagnons: [{ compagnon: 'luciole' as const, rang: 0 }] }
  assert.ok(voiesDeLAvatar('cp:luciole-ver', sienne, true).every(v => v[0].tenue), 'à lui : sa venue est tenue, par où qu’elle soit venue')
  const dit = (cle: string) => ouIlSeGagne(avatarDeLAlbum(cle, true)!, true)
  assert.equal(dit('cp:luciole-ver'), 'en boutique')
  assert.equal(dit('cp:luciole-constellation'), 'en boutique, puis à 500 bonnes réponses avec elle')
  assert.equal(dit('cp:luciole-aurore'), 'en boutique, puis à 500 bonnes réponses avec elle et par l’Éclat')
  assert.equal(dit('cp:loup-louveteau'), 'en boutique')
  // Plus aucun compagnon ne se gagne : l'album gardait pour un tel compagnon une voie prête, que rien n'atteignait —
  // « Complète une salle de ton musée », « En expédition : la Première traversée » —, deux pages qui n'existent plus.
  // Elle est partie le 10 novembre 2026, et ce qui disait un compagnon gagné (`Compagnon.gagne`) le 16, avec
  // l'Expédition : tous se vendent, et un compagnon qui se gagnerait écrirait d'abord sa voie dans l'album
  // (`shared/album.ts`), sans quoi sa fiche dirait « En boutique ».
  // Le seul hors de la boutique, le Transfuge (le 6 décembre 2026), a la sienne : l'Invasion (`Compagnon.invasion`).
  assert.deepEqual(COMPAGNONS.filter(c => !COMPAGNONS_DE_LA_BOUTIQUE.includes(c)).map(c => c.key), ['transfuge'], 'un compagnon hors de la boutique : sa voie est à écrire dans l’album')
  assert.deepEqual(voiesDeLAvatar('cp:transfuge-eclos', LEA, true).map(v => v.map(e => e.lieu)), [['invasion']])
  const album = readFileSync(new URL('../../shared/album.ts', import.meta.url), 'utf8')
  assert.doesNotMatch(album, /Complète une salle de ton musée|compléter une salle`|la Première traversée'/, 'une voie du musée ou de l’Expédition, que rien n’atteint')
})

test('l’Expédition effacée, l’album n’en dit plus rien : ni lieu, ni voie, sous aucun drapeau du Cabinet', () => {
  // Le jour où son départ fermait, la voie de l'Expédition se taisait aux légendaires qu'elle garde (`voiesMontrees`) et
  // à la luciole avec. Effacée le 31 octobre 2026, elle mènerait à une page qui n'existe plus : aucun avatar ne la dit,
  // et un légendaire gardé là-bas reste à qui l'a (`cabinet-ouverture.test.ts`).
  assert.equal(EXPEDITION_DITE, false)
  for (const cabinet of [true, false]) {
    for (const a of AVATARS_DE_L_ALBUM) {
      assert.ok(!avatarDeLAlbum(a.cle, cabinet)!.lieux.includes('expedition'), `${a.cle}, Cabinet ${cabinet ? 'ouvert' : 'fermé'}`)
      assert.doesNotMatch(ouIlSeGagne(avatarDeLAlbum(a.cle, cabinet)!, cabinet), /expédition/, a.cle)
      assert.ok(!voiesDeLAvatar(a.cle, LEA, cabinet).flat().some(e => e.lieu === 'expedition' || /expédition/i.test(e.titre + e.regle)), a.cle)
    }
  }
})

/** Un composant du client, rendu en HTML. Son JSX est compilé pour un `React` global : posé avant d'importer le premier. */
async function rendu(fichier: string, composant: string, props: object): Promise<string> {
  const React = (await import('react')).default
  Object.assign(globalThis, { React })
  const module = await import(`../../client/src/components/${fichier}.tsx`)
  const { renderToStaticMarkup } = await import('react-dom/server')
  return renderToStaticMarkup(React.createElement(module[composant], props))
}

/** La fiche d'un avatar dans l'album, le drapeau du Cabinet donné. */
const ficheDeLAlbum = (cle: string, cabinet: boolean) =>
  rendu('AlbumDesAvatars', 'FicheDeLAvatar', { a: avatarDeLAlbum(cle, cabinet), aLui: false, porte: false, profil: { ...LEA, eclats: [] }, dessin: null, cabinet })

test('la fiche de l’album, le Cabinet ouvert : son étape sous l’arche du Cabinet, et son chemin', async () => {
  // L'icône du lieu : l'arche du gros bouton de l'accueil.
  const arche = await rendu('Icon', 'Icon', { name: 'landmark' })
  // Les espaces insécables de `espacesFines`, lues comme des espaces.
  const ouroboros = (await ficheDeLAlbum('lg:ouroboros', true)).replace(/[  ]/g, ' ')
  assert.ok(ouroboros.includes(`<span class="album-etape-icone" aria-hidden="true">${arche}</span><span class="album-etape-texte"><b>Au Cabinet : le choisir au bout d’une traversée</b>`), 'l’étape du Cabinet, sous son arche')
  assert.match(ouroboros, /<span class="album-ou">ou<\/span><div class="album-voie">(?:(?!album-ou).)*Au Cabinet/, 'une voie de plus, après un « ou »')
  assert.doesNotMatch(await ficheDeLAlbum('lg:ouroboros', false), /Cabinet/)
  // La luciole : la boutique, sous les deux drapeaux — elle s'achète depuis le 31 octobre 2026, l'Expédition effacée.
  for (const cabinet of [true, false]) {
    assert.match(await ficheDeLAlbum('cp:luciole-ver', cabinet), /<a class="btn btn-small album-aller" href="\/boutique#compagnon-luciole">Aller à la boutique<\/a>/)
  }
  // Un gardien mène à la première voie qui reste et qui a un écran : l'expédition tant que l'album la dit — sa voie
  // passe devant celle du Cabinet —, puis le Cabinet, sa traversée ; plus à la salle qu'il gardait (`#salle-devin`), que
  // la page n'a plus.
  const oracle = await ficheDeLAlbum('lg:oracle', true)
  if (EXPEDITION_DITE) assert.match(oracle, /<a class="btn btn-small album-aller" href="\/expedition">Partir en expédition<\/a>/)
  else assert.match(oracle, /<a class="btn btn-small album-aller" href="\/cabinet">Aller au Cabinet<\/a>/)
})

test('l’album, le Cabinet ouvert : la luciole sous la pastille de la boutique, l’arche à ses gardiens seuls — fermé, rien de lui', async () => {
  // Jusqu'au 31 octobre 2026, la luciole prenait l'arche du Cabinet, qui l'amenait d'abord ; elle s'achète désormais, et
  // sa case dit la boutique comme celle du louveteau (le choix du propriétaire, l'Expédition effacée).
  const album = (cabinet: boolean, page: string) => rendu('AlbumDesAvatars', 'AlbumDesAvatars', { profil: { ...LEA, eclats: [] }, page, onPage: () => {}, cabinet })
  const arche = await rendu('Icon', 'Icon', { name: 'landmark' })
  const sac = await rendu('Icon', 'Icon', { name: 'bag' })
  const ouverte = await album(true, 'commune')
  const caseDeLaLuciole = ouverte.slice(ouverte.indexOf('aria-label="La petite luciole'), ouverte.indexOf('</button>', ouverte.indexOf('aria-label="La petite luciole')))
  assert.ok(caseDeLaLuciole.startsWith('aria-label="La petite luciole, commune, à gagner en boutique"'), caseDeLaLuciole.slice(0, 80))
  assert.ok(caseDeLaLuciole.includes(`<span class="album-lieu" aria-hidden="true">${sac}</span>`), 'la pastille de la boutique')
  assert.ok(!ouverte.includes(arche), 'aucune case commune ne se gagne au Cabinet')
  // Sa page légendaire : la pastille d'un gardien reste son premier lieu ; seul le Djinn, que le Cabinet seul donne, prend
  // l'arche — ni la luciole-constellation, ni la luciole-aurore.
  const legendaire = await album(true, 'legendaire')
  assert.equal(legendaire.split(`<span class="album-lieu" aria-hidden="true">${arche}</span>`).length - 1, 1, 'l’arche au seul Djinn')
  assert.match(legendaire, /aria-label="Le Djinn, légendaire, à gagner au Cabinet"/)
  assert.match(legendaire, /aria-label="Le Phénix, légendaire, porté"/)
  const ouroboros = ouIlSeGagne(avatarDeLAlbum('lg:ouroboros', true)!, true)
  assert.ok(ouroboros.endsWith(' ou au Cabinet'), ouroboros)
  assert.ok(legendaire.includes(`aria-label="L’Ouroboros, légendaire, à gagner ${ouroboros}"`), 'sa case le dit à l’oreille')
  // Fermé, l'album de toujours : rien du Cabinet, ni pastille, ni légende, ni mot.
  for (const page of ['commune', 'legendaire']) {
    const fermee = await album(false, page)
    assert.doesNotMatch(fermee, /Cabinet/, page)
    assert.ok(!fermee.includes(arche), page)
  }
  assert.match(await album(false, 'commune'), /aria-label="La petite luciole, commune, à gagner en boutique"/)
})

/** La galerie des compagnons (« Tous les voir ») : la grille, ou la fiche d'un compagnon. */
const galerie = (cabinet: boolean | undefined, ouverteSur: string | null = null) =>
  rendu('GalerieDesCompagnons', 'GalerieDesCompagnons', {
    siens: [],
    niche: null,
    solde: 0,
    busy: false,
    ouverteSur,
    onAdopter: async () => null,
    onInstaller: () => {},
    onNommer: async () => null,
    onFermer: () => {},
    cabinet,
  })

test('la galerie des compagnons : la luciole à son prix, comme les autres — le Cabinet ouvert ou fermé', async () => {
  // Elle se gagnait au bout d'une expédition, puis au Cabinet d'abord ; depuis le 31 octobre 2026, l'Expédition
  // effacée, elle s'adopte sur place comme les autres (le choix du propriétaire).
  const fermee = await galerie(false)
  assert.match(fermee, /aria-label="La Luciole : 1000 confettis"/)
  assert.doesNotMatch(fermee, /Cabinet|xpédition/)
  const ouverte = await galerie(true)
  assert.equal(ouverte, fermee, 'le Cabinet n’y change rien')
  // Sa fiche : rien d'un chemin vers une expédition ni vers le Cabinet ; elle se fait comme celle du loup.
  const fiche = await galerie(true, 'luciole')
  assert.doesNotMatch(fiche, /Cabinet|xpédition|href="\/expedition"/)
  assert.equal(fiche, await galerie(false, 'luciole'))
  assert.match(fiche, /<span class="galerie-forme-seuil" aria-hidden="true">Adoption<\/span>/)
  // D'office, le drapeau du code.
  assert.equal(await galerie(undefined), CABINET_EN_PRODUCTION ? ouverte : fermee)
  assert.equal(await galerie(true, 'loup'), await galerie(false, 'loup'))
})

test('« Tes compagnons », d’où l’on ouvre la galerie, dit la luciole comme elle : son prix', async () => {
  // La rangée disait « Expédition », puis « Cabinet » ; la luciole s'achète depuis le 31 octobre 2026.
  const tes = (cabinet: boolean | undefined) =>
    rendu('MonCompagnon', 'TesCompagnons', { siens: [{ compagnon: 'loup', rang: 0, justes: 0 }], niche: { compagnon: 'loup', rang: 0 }, busy: false, onInstaller: () => {}, onVoir: () => {}, cabinet })
  const fermee = await tes(false)
  const ouverte = await tes(true)
  for (const html of [fermee, ouverte]) {
    assert.match(html, /aria-label="La Luciole : 1000 confettis, voir comment l’avoir"/)
    assert.match(html, /aria-label="Le Chat des lanternes : 1000 confettis, voir comment l’avoir"/)
    assert.doesNotMatch(html, /Cabinet|xpédition/)
  }
  assert.equal(await tes(undefined), CABINET_EN_PRODUCTION ? ouverte : fermee, 'd’office, le drapeau du code')
})

test('le Cabinet fermé, l’album ne dit rien de lui — et le drapeau du code décide d’office', () => {
  for (const a of AVATARS_DE_L_ALBUM) {
    const ferme = avatarDeLAlbum(a.cle, false)!
    assert.ok(!ferme.lieux.includes('cabinet'), a.cle)
    assert.doesNotMatch(ouIlSeGagne(ferme, false), /Cabinet/, a.cle)
    assert.ok(!voiesDeLAvatar(a.cle, LEA, false).flat().some(e => e.lieu === 'cabinet' || /Cabinet/.test(e.titre + e.regle)), a.cle)
    // Le drapeau d'office, celui du code : l'album de la page est celui-là.
    assert.deepEqual(avatarDeLAlbum(a.cle), avatarDeLAlbum(a.cle, CABINET_EN_PRODUCTION), a.cle)
    assert.equal(ouIlSeGagne(a), ouIlSeGagne(avatarDeLAlbum(a.cle, CABINET_EN_PRODUCTION)!, CABINET_EN_PRODUCTION), a.cle)
    assert.deepEqual(voiesDeLAvatar(a.cle, LEA), voiesDeLAvatar(a.cle, LEA, CABINET_EN_PRODUCTION), a.cle)
  }
  // Ouvert ou fermé, le même album : les mêmes avatars, dans le même ordre, chacun sa sorte et sa rareté — seuls
  // leurs lieux changent. Ses pages comptent donc autant sous les deux drapeaux.
  const sans = (cabinet: boolean) => AVATARS_DE_L_ALBUM.map(a => avatarDeLAlbum(a.cle, cabinet)!).map(({ cle, sorte, rarete }) => ({ cle, sorte, rarete }))
  assert.deepEqual(sans(true), sans(false))
  const compte = (cabinet: boolean) => pagesDeLAlbum(LEA, cabinet).map(p => [p.rarete, p.acquis, p.total, p.avatars.map(x => x.avatar.cle).join()])
  assert.deepEqual(compte(true), compte(false))
  assert.deepEqual(pagesDeLAlbum(LEA), pagesDeLAlbum(LEA, CABINET_EN_PRODUCTION), 'd’office, le drapeau du code')
})

test('l’album et le Cabinet ne partent pas avec l’accueil, la soirée ni la page du profil : la collection les fait venir à la demande', () => {
  // L'album tire les salles du Cabinet pour dire ce qui réveille un gardien : un import de plus sur l'un de ces chemins
  // les ferait télécharger à chaque invité, l'anonyme compris.
  const racine = new URL('../../', import.meta.url).pathname
  for (const page of ['client/src/main.tsx', 'client/src/views/ProfilApp.tsx', 'client/src/views/PlayerApp.tsx']) {
    const chemin = importsStatiques(racine + page)
    for (const lourd of ['shared/album.ts', 'shared/cabinet/salles.ts', 'shared/cabinet/oeuvres.ts']) assert.ok(!chemin.has(racine + lourd), `${page} tire ${lourd}`)
  }
  // Et la collection, si : sans quoi l'épreuve ne verrait rien.
  assert.ok(importsStatiques(racine + 'client/src/components/Collection.tsx').has(racine + 'shared/album.ts'))
})

// Sur la carte d'un autre, ses légendaires n'étaient que des dessins muets, et
// les secrets n'avaient leur nom nulle part (le propriétaire, le 22 décembre
// 2026 : « je vois que Ben a eu 3 avatars […] que je n'avais jamais vus »).

test('par où il a eu un légendaire : chaque voie qu’il tient, aucune de celles qu’il ne tient pas', () => {
  const de = (cle: string, ...etagere: [string, number][]) => voiesTenues(legendaire(cle)!, new Map(etagere))
  assert.deepEqual(de('lg:phenix', ['hf:phenix-du-jour', 1]), ['hf:phenix-du-jour'])
  assert.deepEqual(de('lg:phenix', ['hf:phenix', 2], ['cabinet:phenix', 1]), ['hf:phenix', 'cabinet:phenix'], 'toutes, s’il en tient plusieurs')
  // Trois lanternes rouges, pas deux ; et la Chimère les demande toutes les trois.
  assert.deepEqual(de('lg:kraken', ['hf:lanterne-rouge', 2], ['cabinet:kraken', 1]), ['cabinet:kraken'])
  assert.deepEqual(de('lg:chimere', ['hf:podium:1', 1], ['hf:champion-du-jour:1', 1]), [])
  assert.deepEqual(de('lg:chimere', ['hf:podium:1', 1], ['hf:champion-du-jour:1', 1], ['hf:alpiniste:3', 1]), ['hf:podium+hf:champion-du-jour+hf:alpiniste'])
  // L'Expédition se dit, que les voies montrées taisent : la carte saura qu'il l'a eu autrement.
  assert.deepEqual(de('lg:sphinx', ['expedition:sphinx', 1]), ['expedition:sphinx'])
  // Une voie se retrouve par son nom : aucun légendaire n'en a deux du même.
  for (const l of LEGENDAIRES) assert.equal(new Set(voiesDe(l).map(cleDeLaVoie)).size, voiesDe(l).length, l.key)
})

test('sur sa carte, chaque légendaire dit la voie qu’il tient, la première et la seule cochée, dans les mots de l’album', () => {
  for (const cabinet of [true, false]) {
    for (const l of LEGENDAIRES) {
      const mots = voiesDeLAvatar(l.key, LEA, cabinet).map(v => v.map(e => [e.titre, e.regle]))
      const montrees = voiesMontrees(l, cabinet)
      assert.equal(mots.length, montrees.length, `${l.key} : une phrase par voie montrée`)
      montrees.forEach((v, i) => {
        const lues = voiesDeSaCarte(l.key, [cleDeLaVoie(v)], cabinet)
        assert.deepEqual(lues.map(x => x.tenue), montrees.map((_, k) => k === 0), l.key)
        assert.deepEqual(lues[0].etapes.map(e => [e.titre, e.regle]), mots[i], `${l.key} : la voie ${cleDeLaVoie(v)}`)
        // Ce qu'il faut, jamais où il en est : la carte d'un autre ne le sait pas.
        for (const e of lues.flatMap(x => x.etapes)) assert.equal(e.progres, null)
        for (const x of lues) for (const e of x.etapes) assert.equal(e.tenue, x.tenue)
      })
      // Gardé d'une voie qui ne se montre plus, ou d'un serveur qui ne le dit pas : toutes ses voies, aucune cochée.
      for (const tenues of [['expedition:rien'], [], undefined]) assert.ok(voiesDeSaCarte(l.key, tenues, cabinet).every(v => !v.tenue), l.key)
    }
  }
})

test('sur sa carte, les secrets que l’album tait à tous s’expliquent aussi, chacun sa phrase', () => {
  const dit = (cle: string) => {
    const l = legendaire(cle)!
    return voiesDeSaCarte(cle, voiesDe(l).map(cleDeLaVoie)).map(v => v.etapes.map(e => e.titre).join(' et '))
  }
  assert.deepEqual(dit('lg:jormungandr'), ['En cadeau : offert par l’administrateur'])
  assert.deepEqual(dit('lg:pegase'), ['Au Grand Prix : battre le fantôme, le jour venu'])
  // La personne fêtée n'a pas battu le fantôme : c'est elle.
  assert.deepEqual(dit('lg:pegase-couronne'), ['Au Grand Prix : être la personne fêtée, le jour venu'])
  assert.deepEqual(dit('lg:memoire'), ['Dans l’Invasion : faire tomber le vaisseau-mère'])
  assert.deepEqual(dit('lg:minotaure'), ['Au puits : descendre jusqu’au palier 500'])
  for (const l of LEGENDAIRES.filter(l => l.secret || l.puits)) assert.equal(dit(l.key).length, 1, l.key)
})

test('sur sa carte, ce qu’il porte d’autre n’a qu’une voie, qu’il tient ; un Divin et un emoji de l’inscription n’en ont pas', () => {
  for (const a of AVATARS_DE_L_ALBUM.filter(a => a.sorte === 'portrait' || a.sorte === 'compagnon' || a.sorte === 'emoji')) {
    const voies = voiesDeSaCarte(a.cle)
    assert.deepEqual(voies.map(v => v.tenue), [true], a.cle)
    assert.ok(voies[0].etapes.length > 0 && voies[0].etapes.every(e => e.tenue && !e.progres), a.cle)
  }
  for (const d of DIVINS) assert.deepEqual(voiesDeSaCarte(d.key, ['hf:phenix']), [], `${d.key} (invariant 21)`)
  for (const emoji of AVATARS) assert.deepEqual(voiesDeSaCarte(emoji), [], emoji)
})
