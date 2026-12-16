// Le Sphinx de l'accueil, sur un serveur jetable (le plan du 24 novembre
// 2026, `retours/2026-11-24/le-sphinx/plan.md`) : à qui il parle, quand, ce
// qu'il laisse partir, ce qu'il écrit. Le tirage de la visite est fixé
// (`tirageDuSphinx`) : une chance sur trois se vérifie en dérivation pure,
// `sphinx-pur.test.ts`. (`sphinx.test.ts` est celui du légendaire, le Sphinx
// du quiz du jour.)
import { test } from 'node:test'
import assert from 'node:assert/strict'
import Database from 'better-sqlite3'
import { connexionAnimateur, cookieDe, demarrer, ecrire, inscrireProfil, type Banc } from './banc'
import { ProfileStore } from '../src/auth/profiles'
import { legendeDe } from '../src/core/divins'
import { ENIGMES_DEJA_VUES_DU_PROPRIETAIRE, ORDRE_DU_SPHINX, enigmesDuSphinx, motsDeLaLegende, type Enigme } from '../src/core/sphinx'
import { jourAvant } from '../../shared/jour'
import { PASSEUR, PASSEUR_A_CHOISIR, laPieceDe } from './passeur'

ProfileStore.tirageEclat = () => false

// ── Le banc ───────────────────────────────────────────────────────────────

/** Midi à Paris, un jour de septembre 2026 (heure d'été, UTC+2). */
const midi = (jour: number) => Date.UTC(2026, 8, jour, 10, 0)
const septembre = (jour: number) => `2026-09-${String(jour).padStart(2, '0')}`

function base<T>(banc: Banc, fn: (db: Database.Database) => T): T {
  const db = new Database(banc.quizDbUrl.replace(/^file:/, ''))
  try {
    return fn(db)
  } finally {
    db.close()
  }
}

const idDe = (banc: Banc, login: string) => base(banc, db => (db.prepare('SELECT id FROM profiles WHERE login = ?').get(login) as { id: string }).id)

/** Des jours joués au quiz du jour, écrits en base : ce qu'un habitué a derrière lui. */
function joue(banc: Banc, login: string, jours: readonly string[]) {
  const id = idDe(banc, login)
  base(banc, db => {
    for (const jour of jours) {
      db.prepare(`INSERT OR IGNORE INTO jour_tirages (jour, questions, annulees, tire_le) VALUES (?, ?, '[]', 1)`).run(
        jour,
        JSON.stringify(Array.from({ length: 10 }, () => ({ reponses: ['a', 'b'], bonne: 0 }))),
      )
      db.prepare(
        `INSERT OR IGNORE INTO jour_parties (profile_id, jour, commencee_le, question, servie_le, points, justes, finie_le, xp) VALUES (?, ?, 1, 10, NULL, 500, 5, 2, 0)`,
      ).run(id, jour)
    }
  })
}

/** Les jours de septembre, du `premier` au `dernier`. */
const jours = (premier: number, dernier: number) => Array.from({ length: dernier - premier + 1 }, (_, i) => septembre(premier + i))

const lire = (banc: Banc, cookie: string, chemin: string) =>
  fetch(`${banc.url}${chemin}`, { headers: { Cookie: cookie } }).then(async r => ({ status: r.status, corps: (await r.json()) as any, texte: '' }))
const leSphinx = async (banc: Banc, cookie: string) => {
  const r = await lire(banc, cookie, '/api/joueur/sphinx')
  assert.equal(r.status, 200, r.corps.error)
  return r.corps
}
const missions = async (banc: Banc, cookie: string) => {
  const r = await lire(banc, cookie, '/api/joueur/missions')
  assert.equal(r.status, 200, r.corps.error)
  return r.corps
}
const geste = (banc: Banc, cookie: string, corps: unknown) => ecrire(banc.url, '/api/joueur/sphinx', corps, cookie).then(async r => ({ status: r.status, corps: (await r.json()) as any }))
const ouvrir = async (banc: Banc, admin: string, etat = 'ouverte') =>
  assert.equal((await ecrire(banc.url, '/api/admin/maintenance/pages/sphinx', { etat }, admin, 'PUT')).status, 200)

/**
 * La réserve de ces épreuves : les énigmes en vers seules. Elles répondent par
 * les réponses acceptées du livre, et une visite sur cinq, sur la vraie
 * réserve, poserait un problème — tiré par l'identifiant de chaque profil,
 * neuf à chaque banc : l'épreuve rougirait une fois sur cinq. Les problèmes ont
 * les leurs, sur le passeur (`passeur.ts`).
 */
const EN_VERS = enigmesDuSphinx().filter(e => e.sorte !== 'probleme')

async function avecBanc(debut: number, reglages: Parameters<typeof demarrer>[0], scenario: (banc: Banc, horloge: { t: number }) => Promise<void>) {
  const horloge = { t: debut }
  // Le Sphinx passe chaque jour qu'il le peut : la chance d'une visite est à part.
  const banc = await demarrer({ horlogeDuJour: () => horloge.t, tirageDuSphinx: () => 0, enigmesDuSphinx: EN_VERS, ...reglages })
  try {
    await scenario(banc, horloge)
  } finally {
    await banc.close()
  }
}

/** La pièce d'une visite, retrouvée par ses vers ou son problème : la page ne reçoit son numéro qu'une fois la visite close. */
const enigmeDe = (vue: Parameters<typeof laPieceDe>[0]): Enigme => laPieceDe(vue, [...enigmesDuSphinx(), PASSEUR, PASSEUR_A_CHOISIR])
const numeroDe = (vue: Parameters<typeof laPieceDe>[0]) => enigmeDe(vue).numero

/** Les mots cachés d'une légende qu'un profil n'a pas gagnés : aucun ne doit partir vers lui. */
function motsQuIlNaPas(divin: string, siens: ReadonlySet<number>): { place: number; texte: string }[] {
  return motsDeLaLegende(legendeDe(divin)!).flatMap((m, i) => (m.cache && !siens.has(i) ? [{ place: i, texte: m.texte }] : []))
}

/**
 * Une réponse, sans l'énigme (ses vers et sa source disent ce qu'ils veulent) : aucun mot caché qu'il n'a pas ne s'y
 * lit. L'échec dit sa place, jamais le mot : le propriétaire joue aussi, et la sortie des épreuves peut lui être montrée.
 */
function rienQueSesMots(reponse: unknown, divin: string, siens: ReadonlySet<number>, ou: string) {
  // Le texte d'une énigme — de la manche aussi : ses vers, sa solution, ce que chacun a tapé — dit ce qu'il veut.
  const TEXTE_D_UNE_ENIGME = new Set(['enigme', 'vers', 'lignes', 'solution', 'cle', 'explication', 'tentatives'])
  const texte = JSON.stringify(reponse, (cle, valeur) => (TEXTE_D_UNE_ENIGME.has(cle) ? undefined : valeur))
  for (const { place, texte: mot } of motsQuIlNaPas(divin, siens)) {
    assert.ok(!new RegExp(`(^|[^\\p{L}])${mot}([^\\p{L}]|$)`, 'iu').test(texte), `${ou} : le mot caché n° ${place}, qu’il n’a pas gagné`)
  }
}

const DIVIN_DU_MOMENT = ORDRE_DU_SPHINX[0]

// ── L'ouverture ───────────────────────────────────────────────────────────

test('le Sphinx démarre « bientôt » une fois : fermé à tous sauf à ses testeurs — sa porte répond 423, ses missions se taisent', () =>
  avecBanc(midi(26), {}, async banc => {
    const admin = await connexionAnimateur(banc.url)
    const lea = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')
    const bob = await inscrireProfil(banc.url, 'bob', 'Bob', '🐻')
    joue(banc, 'lea', jours(23, 26))
    joue(banc, 'bob', jours(23, 26))
    assert.deepEqual(await leSphinx(banc, lea), { fermee: 'bientot' }, 'rien d’autre ne part')
    assert.ok(!('sphinx' in (await missions(banc, lea))))
    const refus = await geste(banc, lea, { geste: 'ecouter' })
    assert.deepEqual([refus.status, refus.corps], [423, { error: 'Le Sphinx arrive bientôt : reviens dans quelques jours', bientot: 'sphinx' }])
    assert.equal(base(banc, db => (db.prepare('SELECT COUNT(*) AS n FROM profile_sphinx').get() as { n: number }).n), 0, 'fermé, rien ne se pose')

    // Léa le teste : il passe chez elle, pas chez Bob.
    assert.equal((await ecrire(banc.url, `/api/admin/maintenance/pages/sphinx/testeurs/${idDe(banc, 'lea')}`, undefined, admin, 'PUT')).status, 200)
    assert.equal((await missions(banc, lea)).sphinx, 'attend')
    assert.ok((await leSphinx(banc, lea)).visite)
    const ecoute = await geste(banc, lea, { geste: 'ecouter' })
    assert.deepEqual([ecoute.status, ecoute.corps.accuse], [200, true], 'un accusé à chaque geste')
    assert.equal((await geste(banc, bob, { geste: 'ecouter' })).status, 423)

    // Ouvert à tous, il le reste au redémarrage suivant : « bientôt » ne se pose qu'une fois.
    await ouvrir(banc, admin)
    await banc.redemarrer()
    assert.equal((await missions(banc, bob)).sphinx, 'attend')
    // En maintenance, ses testeurs attendent avec les autres.
    await ouvrir(banc, await connexionAnimateur(banc.url), 'maintenance')
    assert.deepEqual(await leSphinx(banc, lea), { fermee: 'maintenance' })
  }))

// ── La visite ─────────────────────────────────────────────────────────────

test('seul un habitué est visité, une fois par jour, la même après un rechargement ; la réponse ne part qu’à la fin, et seuls ses mots', () =>
  avecBanc(midi(26), {}, async banc => {
    await ouvrir(banc, await connexionAnimateur(banc.url))
    const lea = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')
    const bob = await inscrireProfil(banc.url, 'bob', 'Bob', '🐻')
    // Léa a joué quatre jours sur sept ; Bob trois, et un huitième jour, hors de la fenêtre.
    joue(banc, 'lea', [septembre(20), septembre(22), septembre(24), septembre(26)])
    joue(banc, 'bob', [septembre(19), septembre(21), septembre(23), septembre(25)])
    assert.ok(!('sphinx' in (await missions(banc, bob))), 'trois jours sur sept : pas encore un habitué')
    const deBob = await leSphinx(banc, bob)
    assert.deepEqual([deBob.habitue, deBob.joursJoues, deBob.visite], [false, 3, null])
    // Il voit la phrase du Divin du moment comme tout profil : sa forme et ce que tous en ont trouvé.
    assert.equal(deBob.phrase.divin.key, DIVIN_DU_MOMENT)
    assert.deepEqual([deBob.phrase.siens, deBob.phrase.parTous, deBob.phrase.reconstituee], [0, 0, false])
    rienQueSesMots(deBob, DIVIN_DU_MOMENT, new Set(), 'Bob')
    // Un petit mot offert n'est jamais un nombre.
    assert.ok(deBob.phrase.mots.filter((m: any) => m.offert).every((m: any) => !/\d|^(un|une|six|dix)$/i.test(m.texte)))

    assert.equal((await missions(banc, lea)).sphinx, 'attend')
    const premiere = await leSphinx(banc, lea)
    assert.deepEqual([premiere.habitue, premiere.joursJoues], [true, 4])
    const v = premiere.visite
    assert.deepEqual([v.etat, v.essaisRestants, v.divin.key, v.jour], ['proposee', 3, DIVIN_DU_MOMENT, septembre(26)])
    const enigme = enigmeDe(v.enigme)
    assert.equal(enigme.difficulte, 'facile', 'sa première visite : une facile')
    assert.deepEqual(v.enigme.vers, enigme.vers)
    // Son livre à elle : le recueil de 1858, ou les devinettes de Rolland (1877), que la pièce tirée sur le profil, neuf à
    // chaque banc, peut être l'une ou l'autre.
    assert.match(v.enigme.source.recueil, enigme.numero.startsWith('R') ? /^Devinettes ou énigmes populaires de la France, recueillies par Eugène Rolland, .*1877$/ : /1858$/)
    // Ni son numéro, ni sa page, ni le lien du fac-similé tant qu'elle est ouverte : avec le recueil, ils menaient au
    // livre, et le livre a sa clé — un morceau d'énigme partagé suffisait à la retrouver entière, réponse comprise.
    assert.deepEqual([v.enigme.numero, v.enigme.source.page, v.enigme.source.facSimile], [undefined, undefined, undefined])
    assert.ok(!JSON.stringify(premiere).includes(enigme.facSimile), 'le lien ne part nulle part ailleurs')
    // La réponse ne part pas avant la fin : ni la solution, ni les réponses acceptées ou brûlantes.
    assert.equal(v.enigme.solution, undefined)
    const sansLesVers = JSON.stringify({ ...premiere, visite: { ...v, enigme: { ...v.enigme, vers: [] } } })
    assert.doesNotMatch(sansLesVers, /acceptees|presque|"solution"|"cle"/)
    assert.ok(!sansLesVers.toLowerCase().includes(`"${enigme.solution.toLowerCase()}"`))
    rienQueSesMots(premiere, DIVIN_DU_MOMENT, new Set(), 'Léa')

    // La même visite, relue, et après un redémarrage — une seule ligne.
    assert.equal(numeroDe((await leSphinx(banc, lea)).visite.enigme), enigme.numero)
    await banc.redemarrer()
    assert.equal(numeroDe((await leSphinx(banc, lea)).visite.enigme), enigme.numero)
    assert.equal(base(banc, db => (db.prepare('SELECT COUNT(*) AS n FROM profile_sphinx WHERE profile_id = ?').get(idDe(banc, 'lea')) as { n: number }).n), 1)

    // Plus tard : épinglé jusqu'à sa fin.
    assert.equal((await geste(banc, lea, { geste: 'plus-tard' })).corps.visite.etat, 'plus-tard')
    assert.equal((await missions(banc, lea)).sphinx, 'epingle')

    // Trois essais : une réponse qui brûle n'en coûte pas, la même fausse redite non plus.
    const brule = await geste(banc, lea, { geste: 'repondre', reponse: enigme.presque.find(p => !enigme.acceptees.includes(p)) })
    assert.deepEqual([brule.corps.verdict, brule.corps.visite.essaisRestants, brule.corps.visite.etat], ['brulant', 3, 'proposee'])
    const faux = await geste(banc, lea, { geste: 'repondre', reponse: 'Une grenouille' })
    assert.deepEqual([faux.corps.verdict, faux.corps.visite.essaisRestants], ['faux', 2])
    const redite = await geste(banc, lea, { geste: 'repondre', reponse: 'la grenouille !' })
    assert.deepEqual([redite.corps.verdict, redite.corps.dejaDite, redite.corps.visite.essaisRestants], ['faux', true, 2])
    assert.equal((await geste(banc, lea, { geste: 'repondre', reponse: 'Un crapaud' })).corps.visite.essaisRestants, 1)
    for (const r of [brule, faux, redite]) {
      assert.equal(r.corps.visite.enigme.solution, undefined, 'toujours rien avant la fin')
      rienQueSesMots(r.corps, DIVIN_DU_MOMENT, new Set(), 'un verdict')
    }
    const perdu = await geste(banc, lea, { geste: 'repondre', reponse: 'Un têtard' })
    assert.deepEqual([perdu.corps.verdict, perdu.corps.visite.etat, perdu.corps.visite.essaisRestants], ['perdu', 'perdue', 0])
    assert.equal(perdu.corps.visite.enigme.solution, enigme.solution, 'la visite close, la solution part')
    assert.deepEqual(
      [perdu.corps.visite.enigme.numero, perdu.corps.visite.enigme.source.page, perdu.corps.visite.enigme.source.facSimile],
      [enigme.numero, enigme.page, enigme.facSimile],
      'et avec elle, d’où elle vient',
    )
    assert.equal(perdu.corps.visite.mot, undefined, 'perdue : pas de mot')
    rienQueSesMots(perdu.corps, DIVIN_DU_MOMENT, new Set(), 'Léa, perdue')
    // Close : plus rien ne s'y joue, et le Sphinx ne repasse pas le même jour.
    assert.equal((await geste(banc, lea, { geste: 'repondre', reponse: enigme.solution })).status, 409)
    assert.ok(!('sphinx' in (await missions(banc, lea))))
    assert.equal((await leSphinx(banc, lea)).visite.etat, 'perdue')
    // Sans visite, un geste le dit ; un geste inconnu aussi ; et un invité sans profil n'a rien.
    assert.equal((await geste(banc, bob, { geste: 'ecouter' })).status, 404)
    assert.equal((await geste(banc, lea, { geste: 'danser' })).status, 400)
    assert.equal((await lire(banc, '', '/api/joueur/sphinx')).status, 401)
  }))

// Le retour du propriétaire, le 24 novembre 2026, au premier jour en
// production : « Est-ce que à chaque fois le sphinx interpelle quand on ouvre
// l'appli ? Il devrait interpeller qu'une seule fois puis c'est à l'utilisateur
// d'ouvrir l'énigme quand il le souhaite. » Une visite proposée surgissait à
// chaque accueil tant qu'on ne l'avait pas remise à plus tard : l'appli fermée
// pendant sa présentation, ou l'énigme ouverte puis quittée, il revenait.
test('le Sphinx ne surgit qu’une fois : arrivé sur l’accueil, ou son énigme écoutée, il s’épingle jusqu’à sa fin', () =>
  avecBanc(midi(26), {}, async banc => {
    await ouvrir(banc, await connexionAnimateur(banc.url))
    const lea = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')
    const tom = await inscrireProfil(banc.url, 'tom', 'Tom', '🐯')
    joue(banc, 'lea', jours(23, 26))
    joue(banc, 'tom', jours(23, 26))

    // Tirée, la visite attend : l'accueil relu avant qu'il n'arrive — une page fermée trop tôt — la fait encore surgir.
    assert.equal((await missions(banc, lea)).sphinx, 'attend')
    assert.equal((await missions(banc, lea)).sphinx, 'attend')
    // Il arrive : rien ne change à la visite, et plus jamais il ne surgit ce jour-là — même après un redémarrage.
    const arrive = await geste(banc, lea, { geste: 'surgir' })
    assert.deepEqual([arrive.status, arrive.corps.accuse, arrive.corps.visite.etat, arrive.corps.visite.essaisRestants], [200, true, 'proposee', 3])
    assert.equal((await missions(banc, lea)).sphinx, 'epingle')
    await banc.redemarrer()
    assert.equal((await missions(banc, lea)).sphinx, 'epingle')
    // L'épingle rouvre la même visite, et l'énigme s'écoute comme avant.
    assert.equal((await leSphinx(banc, lea)).visite.etat, 'proposee')
    assert.equal((await geste(banc, lea, { geste: 'ecouter' })).status, 200)
    assert.equal((await missions(banc, lea)).sphinx, 'epingle')

    // Tom écoute l'énigme sans que son arrivée se soit dite (une page d'avant), puis ferme l'appli : épinglé aussi.
    assert.equal((await missions(banc, tom)).sphinx, 'attend')
    assert.equal((await geste(banc, tom, { geste: 'ecouter' })).corps.visite.etat, 'proposee')
    assert.equal((await missions(banc, tom)).sphinx, 'epingle')
  }))

// Le souhait du propriétaire, le 1er décembre 2026 : « à partir de la seconde
// visite, passer rapidement le texte ». La présentation — Psst, les Divins, le
// Divin du moment — se rejouait entière à chaque visite. La page la laisse
// passer à qui l'a déjà entendue, et c'est le serveur qui le sait, par ses
// visites : sur un autre téléphone aussi.
test('le Sphinx dit s’il est déjà apparu : sa présentation se passe dès qu’une visite a surgi, s’est écoutée ou s’est jouée', () =>
  avecBanc(midi(22), {}, async (banc, horloge) => {
    await ouvrir(banc, await connexionAnimateur(banc.url))
    const lea = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')
    const tom = await inscrireProfil(banc.url, 'tom', 'Tom', '🐯')
    joue(banc, 'lea', jours(16, 28))
    joue(banc, 'tom', jours(16, 28))

    // Sa toute première visite, tirée et relue : rien à passer.
    assert.equal((await missions(banc, lea)).sphinx, 'attend')
    const premiere = await leSphinx(banc, lea)
    assert.equal(premiere.dejaApparu, undefined)
    assert.equal((await leSphinx(banc, lea)).dejaApparu, undefined, 'relue avant qu’il n’arrive, toujours rien')
    // Il arrive : la même visite, rouverte — l'appli fermée pendant qu'il parlait, ou sur un autre téléphone —, se passe.
    assert.equal((await geste(banc, lea, { geste: 'surgir' })).status, 200)
    assert.equal((await leSphinx(banc, lea)).dejaApparu, true)
    // Résolue, puis la suivante, un autre jour, et après un redémarrage : toujours — il ne l'oublie pas.
    assert.equal((await geste(banc, lea, { geste: 'repondre', reponse: enigmeDe(premiere.visite.enigme).acceptees[0] })).corps.verdict, 'juste')
    horloge.t = midi(23)
    await banc.redemarrer()
    const seconde = await leSphinx(banc, lea)
    assert.deepEqual([seconde.visite.jour, seconde.visite.etat, seconde.dejaApparu], [septembre(23), 'proposee', true])

    // Tom : sa visite épinglée sans jamais s'ouvrir — « Revenir chez … » l'épingle sans rien écrire — ne compte pas.
    assert.equal((await missions(banc, tom)).sphinx, 'attend')
    assert.equal((await leSphinx(banc, tom)).dejaApparu, undefined)
    // Ouverte par l'épingle, son énigme écoutée : il l'a entendu.
    assert.equal((await geste(banc, tom, { geste: 'ecouter' })).status, 200)
    assert.equal((await leSphinx(banc, tom)).dejaApparu, true)
    // Une ligne à part — une énigme comptée pour vue au QG — n'est pas une visite : un profil neuf qui n'a qu'elle n'a rien entendu.
    const zoe = await inscrireProfil(banc.url, 'zoe', 'Zoé', '🐸')
    base(banc, db =>
      db
        .prepare(`INSERT INTO profile_sphinx (profile_id, jour, enigme, divin, etat, proposee_le) VALUES (?, ?, ?, '', 'vue', 1)`)
        .run(idDe(banc, 'zoe'), `vue:${EN_VERS[0].numero}`, EN_VERS[0].numero),
    )
    assert.equal((await leSphinx(banc, zoe)).dejaApparu, undefined)
  }))

// Le choix du propriétaire, le 25 novembre 2026 : « peut-être qu'il s'en fout
// […] garder l'énigme pas uniquement la journée mais jusqu'à la résolution ».
// Elle mourait à minuit : ignorée, elle comptait pour vue et ne revenait
// jamais, et le Sphinx en reposait une autre trois jours plus tard.
const visitesDe = (banc: Banc, login: string) =>
  base(banc, db => (db.prepare('SELECT COUNT(*) AS n FROM profile_sphinx WHERE profile_id = ?').get(idDe(banc, login)) as { n: number }).n)
/** Une réponse que le Sphinx ne prend ni pour juste ni pour brûlante. */
const RATEE = 'zzzz'

test('une énigme reste jusqu’à sa fin : épinglée les jours suivants, ses essais gardés, sans autre visite ; finie, il ne repasse pas le même jour', () =>
  avecBanc(midi(22), {}, async (banc, horloge) => {
    await ouvrir(banc, await connexionAnimateur(banc.url))
    const lea = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')
    joue(banc, 'lea', jours(16, 28))
    assert.equal((await missions(banc, lea)).sphinx, 'attend')
    const posee = (await leSphinx(banc, lea)).visite
    assert.equal((await geste(banc, lea, { geste: 'surgir' })).status, 200)
    // Le lendemain, puis deux jours après : la même, épinglée — et pas une de plus.
    for (const jour of [23, 25]) {
      horloge.t = midi(jour)
      assert.equal((await missions(banc, lea)).sphinx, 'epingle', `le ${jour}`)
      const v = (await leSphinx(banc, lea)).visite
      assert.deepEqual([numeroDe(v.enigme), v.jour, v.etat, v.essaisRestants], [numeroDe(posee.enigme), septembre(22), 'proposee', 3], `le ${jour}`)
    }
    assert.equal(visitesDe(banc, 'lea'), 1)
    // Essayée, puis remise à plus tard : ses essais la suivent d'un jour à l'autre, et d'un redémarrage.
    assert.equal((await geste(banc, lea, { geste: 'repondre', reponse: RATEE })).corps.visite.essaisRestants, 2)
    assert.equal((await geste(banc, lea, { geste: 'plus-tard' })).corps.visite.etat, 'plus-tard')
    await banc.redemarrer()
    horloge.t = midi(26)
    assert.equal((await missions(banc, lea)).sphinx, 'epingle')
    const juste = await geste(banc, lea, { geste: 'repondre', reponse: enigmeDe(posee.enigme).acceptees[0] })
    assert.deepEqual([juste.status, juste.corps.verdict, juste.corps.visite.jour, juste.corps.visite.essaisRestants], [200, 'juste', septembre(22), 1])
    assert.ok(juste.corps.visite.mot, 'résolue un autre jour, elle souffle son mot')
    // Finie aujourd'hui : il ne repasse pas ce jour-là, et sa page la montre close.
    assert.ok(!('sphinx' in (await missions(banc, lea))))
    assert.equal((await leSphinx(banc, lea)).visite.etat, 'resolue')
    assert.equal((await geste(banc, lea, { geste: 'repondre', reponse: RATEE })).status, 409)
    assert.equal(visitesDe(banc, 'lea'), 1)
    // Le lendemain, une autre — et elle surgit : il a joué celle d'avant.
    horloge.t = midi(27)
    assert.equal((await missions(banc, lea)).sphinx, 'attend')
    const suivante = (await leSphinx(banc, lea)).visite
    assert.deepEqual([suivante.jour, suivante.etat], [septembre(27), 'proposee'])
    assert.notEqual(numeroDe(suivante.enigme), numeroDe(posee.enigme))
  }))

test('une visite d’avant, restée ouverte sous la règle de minuit, attend encore si c’est sa dernière ; suivie d’une autre, elle ne revient pas', () =>
  avecBanc(midi(26), {}, async banc => {
    await ouvrir(banc, await connexionAnimateur(banc.url))
    const lea = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')
    const tom = await inscrireProfil(banc.url, 'tom', 'Tom', '🐯')
    joue(banc, 'lea', jours(20, 26))
    joue(banc, 'tom', jours(20, 26))
    const [facile, autre, troisieme] = EN_VERS.filter(e => e.difficulte === 'facile')
    const poser = (login: string, jour: string, enigme: string, etat: string, ecoutee: number | null) =>
      base(banc, db =>
        db
          .prepare(`INSERT INTO profile_sphinx (profile_id, jour, enigme, divin, etat, proposee_le, ecoutee_le) VALUES (?, ?, ?, ?, ?, 1, ?)`)
          .run(idDe(banc, login), jour, enigme, DIVIN_DU_MOMENT, etat, ecoutee),
      )
    // Léa avait laissé la sienne d'avant-hier sans répondre, déjà écoutée : elle l'attend, épinglée.
    poser('lea', septembre(24), facile.numero, 'plus-tard', 1)
    // Tom en avait laissé une, puis abandonné la suivante : la première ne revient pas.
    poser('tom', septembre(21), autre.numero, 'proposee', null)
    poser('tom', septembre(23), troisieme.numero, 'abandonnee', 1)
    await banc.redemarrer()
    assert.equal((await missions(banc, lea)).sphinx, 'epingle')
    assert.equal(numeroDe((await leSphinx(banc, lea)).visite.enigme), facile.numero)
    // Tom : une visite neuve, épinglée sans surgir — il avait donné sa langue au chat sans un essai.
    assert.equal((await missions(banc, tom)).sphinx, 'epingle')
    const deTom = (await leSphinx(banc, tom)).visite
    assert.deepEqual([deTom.jour, deTom.etat], [septembre(26), 'proposee'])
    assert.ok(![autre.numero, troisieme.numero].includes(numeroDe(deTom.enigme)), 'une énigme qu’il n’a jamais vue')
  }))

test('la suivante ne surgit que s’il a joué celle d’avant : sa langue au chat sans un essai, elle s’épingle en silence', () =>
  avecBanc(midi(22), {}, async (banc, horloge) => {
    await ouvrir(banc, await connexionAnimateur(banc.url))
    const tom = await inscrireProfil(banc.url, 'tom', 'Tom', '🐯')
    const lea = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')
    joue(banc, 'tom', jours(16, 28))
    joue(banc, 'lea', jours(16, 28))
    // Sa toute première surgit toujours. Tom n'en veut pas : il donne sa langue au chat sans rien essayer.
    assert.equal((await missions(banc, tom)).sphinx, 'attend')
    assert.equal((await geste(banc, tom, { geste: 'chat' })).corps.visite.etat, 'abandonnee')
    // Léa essaie une fois, puis abandonne.
    assert.equal((await missions(banc, lea)).sphinx, 'attend')
    assert.equal((await geste(banc, lea, { geste: 'repondre', reponse: RATEE })).corps.verdict, 'faux')
    assert.equal((await geste(banc, lea, { geste: 'chat' })).corps.visite.etat, 'abandonnee')

    horloge.t = midi(23)
    // Chez Tom, la suivante attend épinglée, sans surgir — relue, et après un redémarrage : rien ne l'écrit, tout se lit.
    assert.equal((await missions(banc, tom)).sphinx, 'epingle')
    assert.equal((await missions(banc, tom)).sphinx, 'epingle')
    await banc.redemarrer()
    assert.equal((await missions(banc, tom)).sphinx, 'epingle')
    const deTom = (await leSphinx(banc, tom)).visite
    assert.deepEqual([deTom.jour, deTom.etat, deTom.essaisRestants], [septembre(23), 'proposee', 3])
    // Chez Léa, elle surgit.
    assert.equal((await missions(banc, lea)).sphinx, 'attend')
    // Tom l'ouvre de lui-même, par l'épingle, et la résout : la suivante surgira chez lui aussi.
    assert.equal((await geste(banc, tom, { geste: 'ecouter' })).status, 200)
    assert.equal((await geste(banc, tom, { geste: 'repondre', reponse: enigmeDe(deTom.enigme).acceptees[0] })).corps.verdict, 'juste')
    horloge.t = midi(24)
    assert.equal((await missions(banc, tom)).sphinx, 'attend')
  }))

test('une énigme qui a attendu souffle un mot du Divin du moment à sa fin, pas de celui dont tous ont retrouvé la phrase entre-temps', () =>
  avecBanc(midi(26), {}, async (banc, horloge) => {
    await ouvrir(banc, await connexionAnimateur(banc.url))
    const lea = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')
    const ana = await inscrireProfil(banc.url, 'ana', 'Ana', '🐸')
    await inscrireProfil(banc.url, 'bob', 'Bob', '🐻')
    joue(banc, 'lea', jours(20, 28))
    joue(banc, 'ana', jours(20, 28))
    // Bob a trouvé tous les mots cachés du Divin du moment, sauf un, en autant de visites d'avant.
    const caches = motsDeLaLegende(legendeDe(DIVIN_DU_MOMENT)!).flatMap((m, i) => (m.cache ? [i] : []))
    base(banc, db =>
      caches.slice(1).forEach((mot, i) =>
        db
          .prepare(`INSERT INTO profile_sphinx (profile_id, jour, enigme, divin, etat, essais, mot, proposee_le) VALUES (?, ?, ?, ?, 'resolue', 1, ?, 1)`)
          .run(idDe(banc, 'bob'), jourAvant('2026-08-01', i), `x${i}`, DIVIN_DU_MOMENT, mot),
      ),
    )
    await banc.redemarrer()
    // Léa reçoit sa visite et la remet à plus tard.
    assert.equal((await missions(banc, lea)).sphinx, 'attend')
    const deLea = (await leSphinx(banc, lea)).visite
    assert.equal(deLea.divin.key, DIVIN_DU_MOMENT)
    assert.equal((await geste(banc, lea, { geste: 'plus-tard' })).status, 200)
    // Ana résout la sienne : le dernier mot, la phrase reconstituée — le Divin du moment passe au suivant.
    const deAna = (await leSphinx(banc, ana)).visite
    const dAna = (await geste(banc, ana, { geste: 'repondre', reponse: enigmeDe(deAna.enigme).acceptees[0] })).corps
    assert.deepEqual([dAna.verdict, dAna.visite.mot.index], ['juste', caches[0]])
    const SUIVANT = ORDRE_DU_SPHINX[1]
    assert.equal((await leSphinx(banc, lea)).phrase.divin.key, SUIVANT)

    // Le lendemain, Léa retrouve son énigme : elle vise le Divin du moment, et sa fin en souffle un mot.
    horloge.t = midi(27)
    const attend = (await leSphinx(banc, lea)).visite
    assert.deepEqual([numeroDe(attend.enigme), attend.jour, attend.divin.key, attend.phrase.divin.key], [numeroDe(deLea.enigme), septembre(26), SUIVANT, SUIVANT])
    rienQueSesMots(attend, SUIVANT, new Set(), 'Léa, son énigme qui attend')
    const sonMot = (await geste(banc, lea, { geste: 'repondre', reponse: enigmeDe(deLea.enigme).acceptees[0] })).corps
    assert.deepEqual([sonMot.verdict, sonMot.motNeuf, sonMot.visite.divin.key], ['juste', true, SUIVANT])
    const duSuivant = motsDeLaLegende(legendeDe(SUIVANT)!)
    assert.ok(duSuivant[sonMot.visite.mot.index]?.cache, 'un mot caché de la phrase du Divin du moment')
    assert.ok(sonMot.visite.mot.texte === duSuivant[sonMot.visite.mot.index].texte, 'son texte, à sa place')
    rienQueSesMots(sonMot, SUIVANT, new Set([sonMot.visite.mot.index]), 'Léa, son mot')
    // Rangé sous ce Divin : sa phrase le compte, et tous avec elle — après un redémarrage aussi.
    await banc.redemarrer()
    const relue = await leSphinx(banc, lea)
    assert.deepEqual([relue.phrase.divin.key, relue.phrase.siens, relue.phrase.parTous], [SUIVANT, 1, 1])
    assert.equal(relue.visite.divin.key, SUIVANT)
  }))

// Le premier retour de la production, le 24 novembre 2026 : « Je vois nulle
// part où rentrer le mot des autres. » Sur la phrase inventée de la maquette
// (`phraseInventeeDuSphinx`) : ses mots s'écrivent ici sans rien dévoiler.
const INVENTEE = 'Il descend sur qui défie le temps sans jamais perdre l’heure de son rendez-vous.'
const placeDe = (texte: string) => motsDeLaLegende(INVENTEE).findIndex(m => m.texte === texte)

/** Des mots trouvés par un profil, des visites résolues les jours d'avant — comme les rendus les écrivent. */
function aTrouve(banc: Banc, login: string, textes: readonly string[]) {
  const id = idDe(banc, login)
  base(banc, db => {
    textes.forEach((texte, k) =>
      db
        .prepare(`INSERT INTO profile_sphinx (profile_id, jour, enigme, divin, etat, essais, reponses, mot, proposee_le, close_le) VALUES (?, ?, ?, ?, 'resolue', 1, '[]', ?, 1, 2)`)
        .run(id, septembre(1 + k), `essai-${k}`, DIVIN_DU_MOMENT, placeDe(texte)),
    )
  })
}

test('un mot qu’on t’a dit s’inscrit sur ton trait : juste et déjà trouvé, il se retourne ; cinq erreurs par jour ; et à qui demander', () =>
  avecBanc(midi(26), { phraseInventeeDuSphinx: INVENTEE }, async (banc, horloge) => {
    const admin = await connexionAnimateur(banc.url)
    const lea = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')
    const tom = await inscrireProfil(banc.url, 'tom', 'Tom', '🐯')
    await inscrireProfil(banc.url, 'zoe', 'Zoé', '🐼')
    const inscrire = (cookie: string, corps: unknown) =>
      ecrire(banc.url, '/api/joueur/sphinx/inscrire', corps, cookie).then(async r => ({ status: r.status, corps: (await r.json()) as any }))
    const qui = (cookie: string, divin: string = DIVIN_DU_MOMENT) => lire(banc, cookie, `/api/joueur/sphinx/qui?divin=${encodeURIComponent(divin)}`)
    const descend = { divin: DIVIN_DU_MOMENT, place: placeDe('descend'), mot: 'DESCEND' }
    // Sa page fermée, sa porte aussi — et la liste ne se lit pas.
    assert.equal((await inscrire(tom, descend)).status, 423)
    assert.deepEqual([(await qui(tom)).status, (await qui(tom)).corps.bientot], [423, 'sphinx'])
    await ouvrir(banc, admin)

    // Léa a trouvé deux mots, Zoé un ; les mots de tous se relisent au démarrage.
    aTrouve(banc, 'lea', ['descend', 'temps'])
    aTrouve(banc, 'zoe', ['défie'])
    await banc.redemarrer()

    // Tom n'en a aucun : la fiche lui dit combien en ont, combien en ont qu'il n'a pas, et leurs visages — jamais lesquels,
    // ni lui-même. La liste entière vient à la demande (la fenêtre « À qui demander », le 6 décembre 2026).
    const avant = (await leSphinx(banc, tom)).phrase
    assert.equal(avant.quiADesMots, undefined, 'la liste d’avant ne part plus')
    assert.deepEqual(avant.apercuDeQui, {
      combien: 2,
      pourToi: 2,
      visages: [
        { id: idDe(banc, 'lea'), avatar: '🦊' },
        { id: idDe(banc, 'zoe'), avatar: '🐼' },
      ],
    })
    for (const cache of ['descend', 'temps', 'défie']) assert.ok(!JSON.stringify(avant).includes(cache), `${cache} ne part pas vers Tom`)
    const tous = await qui(tom)
    assert.equal(tous.status, 200, tous.corps.error)
    assert.deepEqual(
      tous.corps.qui.map((q: any) => [q.nom, q.avatar, q.mots, q.pourToi]),
      [
        ['Léa', '🦊', 2, 2],
        ['Zoé', '🐼', 1, 1],
      ],
    )
    for (const q of tous.corps.qui) assert.ok(!('places' in q), 'des nombres, jamais leurs places')
    for (const cache of ['descend', 'temps', 'défie']) assert.ok(!JSON.stringify(tous.corps).includes(cache), `${cache} ne part pas dans la liste`)
    // Un Divin inconnu, un Divin dont le Sphinx ne parle pas encore : rien.
    assert.equal((await qui(tom, 'dv:inconnu')).status, 400)
    assert.equal((await qui(tom, ORDRE_DU_SPHINX[1])).status, 409)

    // Un mot juste que personne n'a trouvé : la même réponse qu'un faux, et une erreur de moins.
    const personne = await inscrire(tom, { divin: DIVIN_DU_MOMENT, place: placeDe('jamais'), mot: 'jamais' })
    assert.deepEqual([personne.status, personne.corps.juste, personne.corps.erreursRestantes], [200, false, 4])
    assert.equal(personne.corps.phrase.mots[placeDe('jamais')].texte, undefined)
    // Celui que Léa lui a dit, tapé comme il vient : il se retourne, en argent, et ne coûte rien.
    const juste = await inscrire(tom, descend)
    assert.deepEqual([juste.status, juste.corps.juste, juste.corps.erreursRestantes], [200, true, 4])
    assert.deepEqual(juste.corps.phrase.mots[placeDe('descend')], { forme: '_______', texte: 'descend', appris: true })
    assert.deepEqual([juste.corps.phrase.siens, juste.corps.phrase.appris], [0, 1])
    // Ce qui lui manque de Léa a changé : l'aperçu revient avec la phrase, et la liste le dit — un de moins chez elle.
    assert.deepEqual([juste.corps.phrase.apercuDeQui.combien, juste.corps.phrase.apercuDeQui.pourToi], [2, 2])
    assert.deepEqual(
      (await qui(tom)).corps.qui.map((q: any) => [q.nom, q.pourToi]),
      [
        ['Léa', 1],
        ['Zoé', 1],
      ],
    )
    // Il le garde, sur tous ses appareils, après un redémarrage ; il ne s'inscrit pas deux fois.
    await banc.redemarrer()
    assert.equal((await leSphinx(banc, tom)).phrase.mots[placeDe('descend')].appris, true)
    assert.equal((await inscrire(tom, descend)).status, 409)
    // Un petit mot offert ne s'inscrit pas, un Divin inconnu non plus.
    assert.equal((await inscrire(tom, { divin: DIVIN_DU_MOMENT, place: placeDe('sur'), mot: 'sur' })).status, 400)
    assert.equal((await inscrire(tom, { divin: 'dv:inconnu', place: 1, mot: 'x' })).status, 400)
    // Appris n'est pas trouvé : il ne rejoint pas ceux à qui demander, et Léa ne voit que Zoé, qui a un mot pour elle.
    assert.deepEqual(
      (await qui(lea)).corps.qui.map((q: any) => [q.nom, q.mots, q.pourToi]),
      [['Zoé', 1, 1]],
    )
    // Deux Léa au même visage se marquent à l'affichage, sur toute la liste (invariant 17) — jamais en base.
    const autreLea = await inscrireProfil(banc.url, 'lea2', 'Léa', '🦊')
    aTrouve(banc, 'lea2', ['jamais'])
    await banc.redemarrer()
    const avecDeuxLea = (await qui(tom)).corps.qui.map((q: any) => [q.nom, q.pourToi])
    assert.deepEqual(avecDeuxLea[0], ['Léa', 1], 'la plus riche en mots d’abord')
    // Un mot chacune, arrivées le même jour : leur ordre est celui de leur identifiant, tiré à chaque banc.
    assert.deepEqual(avecDeuxLea.slice(1).sort(), [
      ['Léa (2)', 1],
      ['Zoé', 1],
    ])
    assert.deepEqual((await qui(autreLea)).corps.qui.map((q: any) => q.nom), ['Léa', 'Zoé'], 'sans elle-même, elle n’a pas d’homonyme')

    // Cinq erreurs par jour : au-delà, il demande, il ne devine plus — même juste.
    for (const restantes of [3, 2, 1, 0]) {
      assert.equal((await inscrire(tom, { divin: DIVIN_DU_MOMENT, place: placeDe('temps'), mot: 'tempête' })).corps.erreursRestantes, restantes)
    }
    const plusRien = await inscrire(tom, { divin: DIVIN_DU_MOMENT, place: placeDe('temps'), mot: 'temps' })
    assert.equal(plusRien.status, 429)
    assert.match(plusRien.corps.error, /demande/)
    // Le lendemain, ses erreurs sont neuves.
    horloge.t += 24 * 3_600_000
    const lendemain = await inscrire(tom, { divin: DIVIN_DU_MOMENT, place: placeDe('temps'), mot: 'Temps' })
    assert.deepEqual([lendemain.corps.juste, lendemain.corps.erreursRestantes, lendemain.corps.phrase.appris], [true, 5, 2])
  }))

test('le mot gagné : d’abord un que personne n’a ; une énigme vue ne revient jamais ; un profil supprimé emporte ses lignes', () =>
  avecBanc(midi(20), {}, async (banc, horloge) => {
    const admin = await connexionAnimateur(banc.url)
    await ouvrir(banc, admin)
    const cleo = await inscrireProfil(banc.url, 'cleo', 'Cléo', '🐙')
    const dede = await inscrireProfil(banc.url, 'dede', 'Dédé', '🐸')
    const eve = await inscrireProfil(banc.url, 'eve', 'Ève', '🐨')
    const lea = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')
    for (const qui of ['cleo', 'dede', 'eve', 'lea']) joue(banc, qui, jours(14, 28))
    const vues: string[] = []
    const sesMots = new Set<number>()
    for (let jour = 20; jour <= 27; jour++) {
      horloge.t = midi(jour)
      const visite = (await leSphinx(banc, cleo)).visite
      assert.ok(visite, `le ${jour}`)
      vues.push(numeroDe(visite.enigme))
      const enigme = enigmeDe(visite.enigme)
      if (jour <= 22) assert.equal(enigme.difficulte, 'facile', 'ses trois premières visites : des faciles')
      const juste = await geste(banc, cleo, { geste: 'repondre', reponse: enigme.acceptees[0] })
      assert.equal(juste.corps.verdict, 'juste')
      // Personne d'autre ne joue : chaque mot qu'il gagne est un mot que personne n'avait.
      assert.equal(juste.corps.motNeuf, true)
      const mot = juste.corps.visite.mot
      assert.equal(mot.texte, motsDeLaLegende(legendeDe(DIVIN_DU_MOMENT)!)[mot.index].texte)
      assert.equal(juste.corps.visite.enigme.solution, enigme.solution)
      sesMots.add(mot.index)
      assert.deepEqual([juste.corps.phrase.siens, juste.corps.phrase.parTous], [sesMots.size, sesMots.size])
      rienQueSesMots(juste.corps, DIVIN_DU_MOMENT, sesMots, `Cléo, le ${jour}`)
    }
    assert.equal(new Set(vues).size, vues.length, `une énigme vue ne revient jamais : ${vues.join(', ')}`)

    // Dédé résout la sienne le même jour, après Cléo : le premier du jour n'emporte plus le mot neuf (le choix du
    // propriétaire du 26 novembre 2026, « ça tombe toujours sur celui qui se lève le plus tôt »). Chaque énigme résolue a
    // la même chance — une par jour jusqu'ici, elle est entière : un second mot neuf.
    const deDede = (await leSphinx(banc, dede)).visite
    const sonMot = (await geste(banc, dede, { geste: 'repondre', reponse: enigmeDe(deDede.enigme).solution })).corps
    assert.deepEqual([sonMot.verdict, sonMot.motNeuf, sonMot.pasLeMotNeuf], ['juste', true, undefined])
    assert.ok(!sesMots.has(sonMot.visite.mot.index), 'un mot que personne n’avait')
    // Ève, la troisième : deux mots neufs par jour au plus (`MOTS_NEUFS_PAR_JOUR_MAX`). Elle repart avec un mot que
    // d'autres avaient, et le Sphinx dit pourquoi.
    const deTous = new Set([...sesMots, sonMot.visite.mot.index])
    const dEve = (await leSphinx(banc, eve)).visite
    const sonMotAElle = (await geste(banc, eve, { geste: 'repondre', reponse: enigmeDe(dEve.enigme).solution })).corps
    assert.deepEqual([sonMotAElle.verdict, sonMotAElle.motNeuf, sonMotAElle.pasLeMotNeuf], ['juste', false, true])
    assert.ok(deTous.has(sonMotAElle.visite.mot.index), 'un mot déjà trouvé, qu’elle n’avait pas')
    // Léa voit combien ils en ont trouvé ensemble, jamais lesquels.
    const deLea = await leSphinx(banc, lea)
    assert.equal(deLea.phrase.parTous, deTous.size)
    assert.equal(deLea.phrase.siens, 0)
    rienQueSesMots(deLea, DIVIN_DU_MOMENT, new Set(), 'Léa')
    // Le chat clôt la sienne sans rien lui donner.
    const chat = (await geste(banc, lea, { geste: 'chat' })).corps
    assert.deepEqual([chat.verdict, chat.visite.etat, chat.visite.mot], ['abandon', 'abandonnee', undefined])
    assert.ok(chat.visite.enigme.solution)

    // Cléo supprimée : ses lignes partent avec elle, et ses mots du compte de tous — restent ceux de Dédé et d'Ève.
    const idDeCleo = idDe(banc, 'cleo')
    assert.equal((await ecrire(banc.url, `/api/admin/profils/${idDeCleo}`, undefined, admin, 'DELETE')).status, 200)
    assert.equal(base(banc, db => (db.prepare('SELECT COUNT(*) AS n FROM profile_sphinx WHERE profile_id = ?').get(idDeCleo) as { n: number }).n), 0)
    assert.equal((await leSphinx(banc, lea)).phrase.parTous, new Set([sonMot.visite.mot.index, sonMotAElle.visite.mot.index]).size)
  }))

test('une phrase reconstituée par tous ne s’impose à personne — chacun la lit s’il le choisit —, et le Divin du moment passe au suivant', () =>
  avecBanc(midi(26), {}, async banc => {
    const admin = await connexionAnimateur(banc.url)
    await ouvrir(banc, admin)
    const lea = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')
    const bob = await inscrireProfil(banc.url, 'bob', 'Bob', '🐻')
    joue(banc, 'lea', jours(23, 26))
    // Bob a trouvé tous les mots cachés du Divin du moment, sauf un, en autant de visites d'avant.
    const caches = motsDeLaLegende(legendeDe(DIVIN_DU_MOMENT)!).flatMap((m, i) => (m.cache ? [i] : []))
    const idDeBob = idDe(banc, 'bob')
    const poser = (lesquels: readonly number[], depuis: number) =>
      base(banc, db => {
        lesquels.forEach((mot, i) =>
          db
            .prepare(`INSERT INTO profile_sphinx (profile_id, jour, enigme, divin, etat, essais, mot, proposee_le) VALUES (?, ?, ?, ?, 'resolue', 1, ?, 1)`)
            .run(idDeBob, jourAvant('2026-08-01', depuis + i), `x${depuis + i}`, DIVIN_DU_MOMENT, mot),
        )
      })
    poser(caches.slice(1), 0)
    await banc.redemarrer()
    const avant = await leSphinx(banc, lea)
    assert.deepEqual([avant.phrase.divin.key, avant.phrase.parTous, avant.phrase.aTrouver, avant.reconstituees], [DIVIN_DU_MOMENT, caches.length - 1, caches.length, []])
    assert.equal(avant.visite.divin.key, DIVIN_DU_MOMENT)
    // Léa trouve le dernier : le seul que personne n'avait.
    const juste = (await geste(banc, lea, { geste: 'repondre', reponse: enigmeDe(avant.visite.enigme).solution })).corps
    assert.deepEqual([juste.motNeuf, juste.visite.mot.index], [true, caches[0]])
    // La phrase est reconstituée, et le Sphinx passe au suivant. Elle ne s'impose à personne (la décision du 24 novembre
    // 2026) : ni Léa ni Bob ne la reçoivent entière — chacun ses mots, la forme du reste, et qu'elle se dévoile à sa demande.
    const siensDe = new Map([
      [lea, new Set([caches[0]])],
      [bob, new Set(caches.slice(1))],
    ])
    for (const [cookie, siens] of siensDe) {
      const apres = await leSphinx(banc, cookie)
      assert.equal(apres.reconstituees.length, 1)
      const r = apres.reconstituees[0]
      assert.deepEqual([r.divin.key, r.reconstituee, r.aDevoiler, 'legende' in r], [DIVIN_DU_MOMENT, true, true, false])
      rienQueSesMots(apres, DIVIN_DU_MOMENT, siens, 'la phrase retrouvée, pas choisie')
      assert.equal(apres.phrase.divin.key, ORDRE_DU_SPHINX[1])
      assert.equal(apres.phrase.parTous, 0)
    }
    // Sa visite garde son Divin : retrouvée, et pas entière pour autant.
    assert.deepEqual([juste.visite.phrase.reconstituee, juste.visite.phrase.aDevoiler], [true, true])
    rienQueSesMots(juste, DIVIN_DU_MOMENT, siensDe.get(lea)!, 'le verdict')

    // Une phrase pas encore retrouvée ne se lit pas ; un Divin inconnu non plus.
    assert.equal((await ecrire(banc.url, '/api/joueur/sphinx/phrase', { divin: ORDRE_DU_SPHINX[1] }, lea)).status, 409)
    assert.equal((await ecrire(banc.url, '/api/joueur/sphinx/phrase', { divin: 'dv:personne' }, lea)).status, 400)
    // Léa choisit de la lire : entière, pour de bon, et sur tous ses appareils.
    const lue = await ecrire(banc.url, '/api/joueur/sphinx/phrase', { divin: DIVIN_DU_MOMENT }, lea)
    assert.equal(lue.status, 200)
    const corps = (await lue.json()) as any
    assert.ok(corps.accuse && corps.phrase.legende === legendeDe(DIVIN_DU_MOMENT), 'la phrase entière, ponctuation comprise')
    assert.ok(corps.phrase.mots.every((m: any) => m.texte) && !corps.phrase.aDevoiler)
    const autreAppareil = cookieDe(await ecrire(banc.url, '/api/joueur/connexion', { login: 'lea', password: 'motdepasse1' }), 'qz_joueur')
    for (const cookie of [lea, autreAppareil]) {
      const r = (await leSphinx(banc, cookie)).reconstituees[0]
      assert.ok(r.legende === legendeDe(DIVIN_DU_MOMENT) && r.mots.every((m: any) => m.texte), 'entière sur chacun de ses appareils')
    }
    // Rien n'a changé pour Bob, ni pour les mots de tous : la ligne de son choix n'est ni une visite ni un mot.
    rienQueSesMots(await leSphinx(banc, bob), DIVIN_DU_MOMENT, siensDe.get(bob)!, 'Bob, après le choix de Léa')
    assert.equal((await leSphinx(banc, bob)).reconstituees[0].parTous, caches.length)
    // Un second geste ne change rien ; la page fermée, sa porte se ferme aussi.
    assert.equal((await ecrire(banc.url, '/api/joueur/sphinx/phrase', { divin: DIVIN_DU_MOMENT }, lea)).status, 200)
    await ouvrir(banc, admin, 'maintenance')
    assert.equal((await ecrire(banc.url, '/api/joueur/sphinx/phrase', { divin: DIVIN_DU_MOMENT }, bob)).status, 423)
  }))

// Le choix du propriétaire du 26 novembre 2026 : « que les gens puissent finir tout seuls par dévoiler l'énigme en ayant
// tous les mots […] avoir le choix de continuer à avoir des mots sur un Divin même si ceux-ci ont déjà été découverts ».
test('une phrase retrouvée par tous, chacun peut la finir avec le Sphinx, mot à mot — ou revenir au Divin du moment', () =>
  avecBanc(midi(20), {}, async (banc, horloge) => {
    const admin = await connexionAnimateur(banc.url)
    await ouvrir(banc, admin)
    const lea = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')
    const bob = await inscrireProfil(banc.url, 'bob', 'Bob', '🐻')
    const ana = await inscrireProfil(banc.url, 'ana', 'Ana', '🐸')
    for (const qui of ['lea', 'ana']) joue(banc, qui, jours(14, 28))
    const caches = motsDeLaLegende(legendeDe(DIVIN_DU_MOMENT)!).flatMap((m, i) => (m.cache ? [i] : []))
    const SUIVANT = ORDRE_DU_SPHINX[1]
    // Le suivant est descendu sur Ana (plus bas) : dévoilé, le Sphinx ne le cherche plus — le Divin du moment est le troisième
    // (le 6 décembre 2026).
    const TROISIEME = ORDRE_DU_SPHINX[2]
    // Bob a retrouvé à lui seul toute la phrase du premier Divin ; Léa en avait trouvé chaque mot, sauf deux.
    const poser = (login: string, lesquels: readonly number[]) =>
      base(banc, db =>
        lesquels.forEach((mot, i) =>
          db
            .prepare(`INSERT INTO profile_sphinx (profile_id, jour, enigme, divin, etat, essais, mot, proposee_le) VALUES (?, ?, ?, ?, 'resolue', 1, ?, 1)`)
            .run(idDe(banc, login), jourAvant('2026-08-01', i), `x${login}${i}`, DIVIN_DU_MOMENT, mot),
        ),
      )
    poser('bob', caches)
    poser('lea', caches.slice(2))
    // Ana porte le suivant : elle en connaît la légende, et il est dévoilé à tous.
    base(banc, db =>
      db
        .prepare(`INSERT INTO profile_badges (profile_id, badge, soiree_id, space_id, emoji, title, created_at) VALUES (?, ?, '#essai', '', '✨', 'Divin', 1)`)
        .run(idDe(banc, 'ana'), SUIVANT),
    )
    await banc.redemarrer()
    const finir = (cookie: string, divin: unknown) =>
      ecrire(banc.url, '/api/joueur/sphinx/finir', { divin }, cookie).then(async r => ({ status: r.status, corps: (await r.json()) as any }))

    const avant = await leSphinx(banc, lea)
    assert.deepEqual([avant.phrase.divin.key, avant.aFinir, avant.visite.divin.key], [TROISIEME, undefined, TROISIEME], 'd’office, le Divin du moment')
    // Une phrase qui attend encore des mots, un Divin inconnu, une phrase qu'on connaît déjà entière : refusés.
    assert.equal((await finir(lea, TROISIEME)).status, 409)
    assert.equal((await finir(lea, 'dv:personne')).status, 400)
    assert.equal((await finir(bob, DIVIN_DU_MOMENT)).status, 409)

    // Léa choisit de la finir : sa visite en cours, posée pour le Divin du moment, lui en soufflera un mot.
    const choisie = await finir(lea, DIVIN_DU_MOMENT)
    assert.deepEqual([choisie.status, choisie.corps.aFinir], [200, { divin: { key: DIVIN_DU_MOMENT, nom: avant.reconstituees[0].divin.nom }, choisie: true }])
    const ouverte = await leSphinx(banc, lea)
    assert.deepEqual(
      [ouverte.aFinir.divin.key, ouverte.visite.divin.key, ouverte.visite.phrase.divin.key, ouverte.phrase.divin.key],
      [DIVIN_DU_MOMENT, DIVIN_DU_MOMENT, DIVIN_DU_MOMENT, TROISIEME],
    )
    const premier = (await geste(banc, lea, { geste: 'repondre', reponse: enigmeDe(ouverte.visite.enigme).solution })).corps
    // Un mot qu'elle n'avait pas, que d'autres avaient : ni neuf, ni « pas le mot neuf » — celui-là se joue au Divin du moment.
    assert.deepEqual([premier.verdict, premier.motNeuf, premier.pasLeMotNeuf, premier.retrouvee], ['juste', false, undefined, undefined])
    assert.ok(caches.slice(0, 2).includes(premier.visite.mot.index), 'un des deux qui lui manquaient')
    assert.deepEqual([premier.visite.phrase.siens, 'legende' in premier.visite.phrase], [caches.length - 1, false])
    rienQueSesMots(premier, DIVIN_DU_MOMENT, new Set([...caches.slice(2), premier.visite.mot.index]), 'son mot de la suite')
    assert.equal(premier.phrase.divin.key, TROISIEME, 'la chasse commune n’a pas bougé')

    // Elle revient au Divin du moment : la visite du lendemain en vient.
    const revenue = await finir(lea, null)
    assert.deepEqual([revenue.status, revenue.corps.aFinir], [200, null])
    horloge.t = midi(21)
    assert.equal((await leSphinx(banc, lea)).visite.divin.key, TROISIEME)
    // Puis elle la choisit de nouveau, et trouve le dernier mot : elle l'a finie elle-même, la voici entière.
    assert.equal((await finir(lea, DIVIN_DU_MOMENT)).status, 200)
    const reprise = (await leSphinx(banc, lea)).visite
    assert.equal(reprise.divin.key, DIVIN_DU_MOMENT)
    const dernier = (await geste(banc, lea, { geste: 'repondre', reponse: enigmeDe(reprise.enigme).solution })).corps
    assert.equal(dernier.verdict, 'juste')
    assert.equal(dernier.visite.phrase.legende, legendeDe(DIVIN_DU_MOMENT))
    // Le Sphinx revient de lui-même au Divin du moment, et une phrase finie ne se choisit plus.
    const finie = await leSphinx(banc, lea)
    assert.deepEqual([finie.aFinir, finie.reconstituees[0].legende === legendeDe(DIVIN_DU_MOMENT)], [undefined, true])
    assert.equal((await finir(lea, DIVIN_DU_MOMENT)).status, 409)
    horloge.t = midi(22)
    assert.equal((await leSphinx(banc, lea)).visite.divin.key, TROISIEME)

    // Ana porte le suivant, dévoilé : le Sphinx ne le lui cherche pas, et ne lui finit plus de lui-même la plus ancienne des
    // phrases retrouvées (le 6 décembre 2026 : « il ne faut pas avoir une énigme sur un divin déjà dévoilé ») — la chasse
    // commune, comme tout le monde.
    const dAna = await leSphinx(banc, ana)
    assert.deepEqual([dAna.aFinir, dAna.visite.divin.key], [undefined, TROISIEME])
    // Lui, Léa le voit dévoilé, sa phrase à lire : elle peut aussi la finir avec le Sphinx.
    const suivantVu = avant.reconstituees.find((p: any) => p.divin.key === SUIVANT)
    assert.deepEqual([suivantVu?.descendu, suivantVu?.reconstituee, suivantVu?.aDevoiler, 'legende' in (suivantVu ?? {})], [true, false, true, false])
    assert.equal((await finir(lea, SUIVANT)).status, 200)
    // Sa porte se ferme avec la page.
    await ouvrir(banc, admin, 'maintenance')
    assert.equal((await finir(lea, null)).status, 423)
  }))

test('qui porte le Divin, ou en a trouvé chaque mot, voit sa phrase retrouvée sans geste', () =>
  avecBanc(midi(26), {}, async banc => {
    await ouvrir(banc, await connexionAnimateur(banc.url))
    const bob = await inscrireProfil(banc.url, 'bob', 'Bob', '🐻')
    const ana = await inscrireProfil(banc.url, 'ana', 'Ana', '🐸')
    const zoe = await inscrireProfil(banc.url, 'zoe', 'Zoé', '🐼')
    const caches = motsDeLaLegende(legendeDe(DIVIN_DU_MOMENT)!).flatMap((m, i) => (m.cache ? [i] : []))
    // Bob a trouvé chaque mot, à lui seul.
    base(banc, db =>
      caches.forEach((mot, i) =>
        db
          .prepare(`INSERT INTO profile_sphinx (profile_id, jour, enigme, divin, etat, essais, mot, proposee_le) VALUES (?, ?, ?, ?, 'resolue', 1, ?, 1)`)
          .run(idDe(banc, 'bob'), jourAvant('2026-08-01', i), `x${i}`, DIVIN_DU_MOMENT, mot),
      ),
    )
    // Ana porte ce Divin : elle en connaît la légende.
    base(banc, db =>
      db
        .prepare(`INSERT INTO profile_badges (profile_id, badge, soiree_id, space_id, emoji, title, created_at) VALUES (?, ?, '#essai', '', '✨', 'Divin', 1)`)
        .run(idDe(banc, 'ana'), DIVIN_DU_MOMENT),
    )
    await banc.redemarrer()
    for (const [qui, cookie] of [
      ['Bob, qui a tout trouvé', bob],
      ['Ana, qui le porte', ana],
    ] as const) {
      const r = (await leSphinx(banc, cookie)).reconstituees[0]
      assert.ok(r.legende === legendeDe(DIVIN_DU_MOMENT) && !r.aDevoiler, `${qui} la voit entière`)
    }
    // Zoé, ni l'un ni l'autre : rien de plus que la forme.
    const deZoe = await leSphinx(banc, zoe)
    assert.equal(deZoe.reconstituees[0].aDevoiler, true)
    rienQueSesMots(deZoe, DIVIN_DU_MOMENT, new Set(), 'Zoé')
  }))

test('les énigmes que le propriétaire a déjà vues comptent pour vues sur le profil de l’administrateur ; plus rien à lui poser, plus de visite', () => {
  // Les huit et une neuvième : sa seule énigme à voir.
  const neuvieme = enigmesDuSphinx().find(e => !(ENIGMES_DEJA_VUES_DU_PROPRIETAIRE as readonly string[]).includes(e.numero))!
  const reserve = [...ENIGMES_DEJA_VUES_DU_PROPRIETAIRE.map(n => enigmesDuSphinx().find(e => e.numero === n)!), neuvieme]
  return avecBanc(midi(26), { enigmesDuSphinx: reserve }, async (banc, horloge) => {
    await ouvrir(banc, await connexionAnimateur(banc.url))
    const proprio = await inscrireProfil(banc.url, 'proprio', 'Antoine', '🦉')
    joue(banc, 'proprio', jours(23, 27))
    // Sans profil tenu par le compte d'administration, rien ne s'est posé — et le drapeau attend.
    assert.equal(base(banc, db => (db.prepare(`SELECT COUNT(*) AS n FROM profile_sphinx`).get() as { n: number }).n), 0)
    // Le compte d'administration tient son profil : au démarrage suivant, ses huit comptent pour vues, une fois.
    base(banc, db => db.prepare(`UPDATE accounts SET profile_id = ? WHERE role = 'admin'`).run(idDe(banc, 'proprio')))
    await banc.redemarrer()
    await banc.redemarrer()
    const vues = base(banc, db => db.prepare(`SELECT enigme, etat FROM profile_sphinx WHERE profile_id = ? ORDER BY enigme`).all(idDe(banc, 'proprio')))
    assert.deepEqual(vues, [...ENIGMES_DEJA_VUES_DU_PROPRIETAIRE].sort().map(enigme => ({ enigme, etat: 'vue' })))
    const sienne = (await leSphinx(banc, proprio)).visite
    assert.equal(numeroDe(sienne.enigme), neuvieme.numero, 'la seule qu’il n’a pas vue')
    // Comptées pour vues, elles ne sont pas des visites : ce n'est que sa première, une facile si la réserve en a.
    assert.equal((await geste(banc, proprio, { geste: 'chat' })).corps.visite.etat, 'abandonnee')
    // Le lendemain, plus rien à lui poser : pas de visite.
    horloge.t = midi(27)
    assert.equal((await leSphinx(banc, proprio)).visite, null)
    assert.ok(!('sphinx' in (await missions(banc, proprio))))
  })
})

// ── Les problèmes ─────────────────────────────────────────────────────────

// Une visite sur cinq, un problème (le souhait du propriétaire du 25 novembre
// 2026) : sa réponse et sa solution pas à pas ne partent qu'une fois la visite
// close, comme la solution d'une énigme. Le banc ne pose que le passeur, que
// tout le monde connaît (`passeur.ts`).
test('un problème à nombre : son récit et sa question partent, jamais sa réponse ; trois essais ; résolu, sa solution pas à pas et son mot', () =>
  avecBanc(midi(26), { enigmesDuSphinx: [PASSEUR] }, async banc => {
    await ouvrir(banc, await connexionAnimateur(banc.url))
    const lea = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')
    joue(banc, 'lea', jours(20, 26))
    assert.equal((await missions(banc, lea)).sphinx, 'attend')
    const v = (await leSphinx(banc, lea)).visite
    assert.deepEqual([v.enigme.sorte, numeroDe(v.enigme), v.essaisRestants, v.enigme.vers], ['probleme', PASSEUR.numero, 3, []])
    assert.deepEqual(v.enigme.probleme, {
      titre: PASSEUR.probleme!.titre,
      recit: PASSEUR.probleme!.recit,
      question: PASSEUR.probleme!.question,
      aide: PASSEUR.probleme!.aide,
      figure: PASSEUR.probleme!.figure,
      reponse: { sorte: 'nombre' },
      source: PASSEUR.probleme!.source,
    })
    // Ni sa valeur, ni sa solution, ni son explication avant la fin.
    const avant = JSON.stringify(v)
    for (const champ of ['valeur', 'solution', 'explication', 'bonne', 'acceptees']) assert.ok(!avant.includes(`"${champ}"`), `« ${champ} » avant la fin`)
    assert.equal(v.enigme.source.recueil, PASSEUR.probleme!.source.texte, 'sa source à lui, pas le recueil de 1858')
    assert.equal(v.enigme.redoutable, undefined, 'facile : rien de redoutable')

    // Un mot n'est pas un nombre : redemandé, sans coûter d'essai.
    const illisible = await geste(banc, lea, { geste: 'repondre', reponse: 'beaucoup' })
    assert.deepEqual([illisible.status, illisible.corps.error], [400, 'Écris un nombre : en chiffres, comme 12.'])
    const faux = await geste(banc, lea, { geste: 'repondre', reponse: '5' })
    assert.deepEqual([faux.corps.verdict, faux.corps.visite.essaisRestants], ['faux', 2])
    assert.equal(faux.corps.visite.enigme.explication, undefined, 'toujours rien avant la fin')
    const redit = await geste(banc, lea, { geste: 'repondre', reponse: 'cinq' })
    assert.deepEqual([redit.corps.dejaDite, redit.corps.visite.essaisRestants], [true, 2])
    const juste = await geste(banc, lea, { geste: 'repondre', reponse: 'sept' })
    assert.deepEqual([juste.corps.verdict, juste.corps.visite.etat], ['juste', 'resolue'])
    assert.equal(juste.corps.visite.enigme.solution, PASSEUR.solution)
    assert.deepEqual(juste.corps.visite.enigme.explication, PASSEUR.probleme!.explication)
    assert.ok(juste.corps.visite.mot, 'résolu, il souffle son mot comme une énigme')
  }))

// « Des riddles durs » (le choix du propriétaire du 26 novembre 2026) : la visite dit qu'un problème difficile est
// redoutable — sa difficulté, rien de sa réponse —, et le Sphinx l'annonce (`sphinx-ecran.test.ts`).
test('un problème difficile se dit redoutable dans sa visite, sans rien de sa réponse', () =>
  avecBanc(midi(26), { enigmesDuSphinx: [{ ...PASSEUR, difficulte: 'difficile' }] }, async banc => {
    await ouvrir(banc, await connexionAnimateur(banc.url))
    const lea = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')
    joue(banc, 'lea', jours(20, 26))
    const v = (await leSphinx(banc, lea)).visite
    assert.deepEqual([numeroDe(v.enigme), v.enigme.redoutable], [PASSEUR.numero, true])
    for (const champ of ['valeur', 'solution', 'explication', 'bonne']) assert.ok(!JSON.stringify(v).includes(`"${champ}"`), `« ${champ} » avant la fin`)
  }))

test('un problème à choisir se joue d’un seul toucher : une mauvaise proposition le perd, et sa solution part avec la bonne', () =>
  avecBanc(midi(26), { enigmesDuSphinx: [PASSEUR_A_CHOISIR] }, async banc => {
    await ouvrir(banc, await connexionAnimateur(banc.url))
    const tom = await inscrireProfil(banc.url, 'tom', 'Tom', '🐯')
    joue(banc, 'tom', jours(20, 26))
    const v = (await leSphinx(banc, tom)).visite
    assert.equal(v.essaisRestants, 1)
    assert.deepEqual(v.enigme.probleme.reponse, { sorte: 'choix', propositions: [{ texte: 'Le loup', emoji: '🐺' }, { texte: 'La chèvre', emoji: '🐐' }, { texte: 'Le chou', emoji: '🥬' }] })
    assert.equal(v.enigme.bonne, undefined)
    // Une place hors de la liste ne se joue pas.
    assert.equal((await geste(banc, tom, { geste: 'repondre', reponse: '3' })).status, 400)
    const perdu = await geste(banc, tom, { geste: 'repondre', reponse: '0' })
    assert.deepEqual([perdu.corps.verdict, perdu.corps.visite.etat, perdu.corps.visite.essaisRestants], ['perdu', 'perdue', 0])
    assert.deepEqual([perdu.corps.visite.enigme.bonne, perdu.corps.visite.enigme.solution], [1, PASSEUR_A_CHOISIR.solution])
    assert.equal(perdu.corps.visite.enigme.explication.length, PASSEUR.probleme!.explication.length, 'perdu, il voit quand même la solution')
    assert.equal(perdu.corps.visite.mot, undefined)
  }))

// ── Les trois énigmes ─────────────────────────────────────────────────────
//
// Le plan du 13 décembre 2026 (`retours/2026-12-13/les-trois-enigmes/`) : une
// manche de trois énigmes entières pour tout le serveur, deux habitués par
// énigme le premier jour, un de plus chaque jour, trois jours chacune — tirés au
// sort chaque nuit parmi les habitués passés la veille (le choix du
// propriétaire du 13 décembre 2026, « Tirage du soir »). Le banc les éteint
// d'office, et ces épreuves les allument (`troisEnigmes`) ; elles fixent l'ordre
// du tirage (`ordreDuTirageDuSphinx`). Les énigmes en vers de la réserve : elles
// répondent par leurs réponses acceptées.

/** L'ordre du tirage, que chaque épreuve écrit : les identifiants, le premier tiré d'abord ; un absent, après tous. */
type OrdreDuTirage = string[]
const tireDans = (ordre: OrdreDuTirage) => (p: string) => (ordre.includes(p) ? ordre.indexOf(p) : ordre.length)

function troisEnigmes(
  debut: number,
  scenario: (banc: Banc, horloge: { t: number }, ordre: OrdreDuTirage) => Promise<void>,
  reglages: Parameters<typeof demarrer>[0] = {},
) {
  const ordre: OrdreDuTirage = []
  return avecBanc(debut, { troisEnigmes: true, ordreDuTirageDuSphinx: tireDans(ordre), ...reglages }, (banc, horloge) => scenario(banc, horloge, ordre))
}

/**
 * Une nuit : ils passent sur leur accueil — habitués, inscrits au tirage de cette nuit, sans rien recevoir encore —,
 * puis minuit passe, et la première lecture du lendemain tire au sort, dans l'ordre dit.
 */
async function uneNuit(banc: Banc, horloge: { t: number }, ordre: OrdreDuTirage, c: Record<string, string>, tires: readonly string[], lendemain: number) {
  for (const qui of Object.keys(c)) assert.ok(!('sphinx' in (await missions(banc, c[qui]))), `${qui} : inscrit, rien encore`)
  ordre.splice(0, ordre.length, ...tires.map(qui => idDe(banc, qui)))
  horloge.t = lendemain
}

/** Les jours de fin septembre et de début octobre 2026, du `premier` au `dernier` de septembre (au-delà de 30, octobre). */
const joursDe = (premier: number, dernier: number) => Array.from({ length: dernier - premier + 1 }, (_, i) => new Date(Date.UTC(2026, 8, premier + i)).toISOString().slice(0, 10))

/** Des habitués, inscrits et joueurs depuis le 20 septembre, dans l'ordre où ils passeront. */
async function habitues(banc: Banc, qui: readonly [string, string][]): Promise<Record<string, string>> {
  const cookies: Record<string, string> = {}
  for (const [login, nom] of qui) {
    cookies[login] = await inscrireProfil(banc.url, login, nom, '🦊')
    joue(banc, login, joursDe(20, 45))
  }
  return cookies
}

/** Son énigme de la manche, telle qu'il la voit. */
const laSienne = (manche: any) => manche.enigmes.find((e: any) => e.sienne)
const nomsDes = (e: any) => e.membres.map((m: any) => m.nom)
const RANGS = ['facile', 'moyenne', 'difficile']

test('les trois énigmes : trois pour tous, tirées au sort la nuit parmi les habitués passés la veille, deux par énigme le premier jour ; la règle se dit jusqu’au bout ; rien d’une réponse avant la fin', () =>
  troisEnigmes(midi(25), async (banc, horloge, ordre) => {
    await ouvrir(banc, await connexionAnimateur(banc.url))
    // Oscar passe le premier ce jour-là : l'heure de passage ne compte plus.
    const c = await habitues(banc, [
      ['oscar', 'Oscar'],
      ['lea', 'Léa'],
      ['tom', 'Tom'],
      ['ines', 'Inès'],
      ['max', 'Max'],
      ['zoe', 'Zoé'],
      ['paul', 'Paul'],
    ])
    const nina = await inscrireProfil(banc.url, 'nina', 'Nina', '🐼')
    joue(banc, 'nina', jours(25, 26))
    // Nina n'est pas une habituée : ni énigme, ni Sphinx, ni tirage.
    assert.ok(!('sphinx' in (await missions(banc, nina))))
    assert.equal((await leSphinx(banc, nina)).manche, undefined)
    // Le 25, ils passent tous : aucune manche encore, rien ne surgit — inscrits au tirage de la nuit.
    await uneNuit(banc, horloge, ordre, c, ['lea', 'tom', 'ines', 'max', 'zoe', 'paul', 'oscar'], midi(26))
    assert.equal(base(banc, db => (db.prepare(`SELECT COUNT(*) AS n FROM profile_sphinx WHERE jour = ?`).get('candidat:2026-09-25') as { n: number }).n), 7)

    // Le 26, la première lecture tire la nuit : la manche s'ouvre, et Léa, tirée la première, a une énigme ; le Sphinx
    // surgit pour la lui dire.
    assert.equal((await missions(banc, c.lea)).sphinx, 'attend')
    const premiere = await leSphinx(banc, c.lea)
    const m = premiere.manche
    assert.equal(premiere.visite, null, 'plus aucune visite seul à seul')
    assert.deepEqual([m.rang, m.etat, m.resolues, m.enigmes.length, m.divin.key, m.regle], [1, 'ouverte', 0, 3, DIVIN_DU_MOMENT, true])
    const sienne = laSienne(m)
    assert.deepEqual([sienne.place, sienne.neuve, sienne.essaisRestants, sienne.places, nomsDes(sienne)], [1, true, 3, 2, ['Léa', 'Max']])
    assert.equal(sienne.echeance, Date.UTC(2026, 8, 28, 22), 'trois jours, jusqu’à minuit de Paris')
    assert.equal(sienne.joursRestants, 3, 'comptés au serveur, aujourd’hui compris')
    assert.ok(m.enigmes.every((e: any) => e.vers.length > 0), 'toutes se lisent')
    // Deux faciles et une moyenne (le choix du propriétaire du 14 décembre 2026), des devinettes et des charades seulement.
    assert.deepEqual(m.enigmes.map((e: any) => enigmeDe(e).difficulte).sort(), ['facile', 'facile', 'moyenne'])
    // Rien de leur réponse : ni solution, ni clé, ni numéro, ni lien, ni réponses acceptées.
    const texte = JSON.stringify(premiere)
    for (const champ of ['numero', 'solution', 'cle', 'facSimile', 'acceptees', 'presque', 'par', 'mot', 'annonces']) assert.ok(!texte.includes(`"${champ}"`), `« ${champ} » avant la fin`)
    for (const e of m.enigmes) assert.ok(!texte.toLowerCase().includes(`"${enigmeDe(e).solution.toLowerCase()}"`))
    rienQueSesMots(premiere, DIVIN_DU_MOMENT, new Set(), 'Léa')

    // Dans l'ordre du tirage, la moins tenue d'abord : Tom la deuxième, Inès la troisième, puis Max avec Léa, Zoé avec
    // Tom, Paul avec Inès.
    const places: Record<string, number> = {}
    for (const qui of ['tom', 'ines', 'max', 'zoe', 'paul']) {
      assert.equal((await missions(banc, c[qui])).sphinx, 'attend', qui)
      places[qui] = laSienne((await leSphinx(banc, c[qui])).manche).place
    }
    assert.deepEqual(places, { tom: 2, ines: 3, max: 1, zoe: 2, paul: 3 })
    // Oscar, passé le premier, est tiré septième : deux par énigme le premier jour, plus de place pour lui.
    assert.ok(!('sphinx' in (await missions(banc, c.oscar))))
    assert.equal((await leSphinx(banc, c.oscar)).manche, undefined)
    // Léa sait qui a la même que la sienne, et qui a les autres ; elle s'y reconnaît (`toi`), seule.
    const vue = (await leSphinx(banc, c.lea)).manche
    assert.deepEqual(vue.enigmes.map(nomsDes), [['Léa', 'Max'], ['Tom', 'Zoé'], ['Inès', 'Paul']])
    assert.deepEqual(
      vue.enigmes.flatMap((e: any) => e.membres.filter((m: any) => m.toi).map((m: any) => m.nom)),
      ['Léa'],
    )

    // Son arrivée n'entend rien : la règle revient tant qu'elle ne l'a pas écoutée jusqu'au bout.
    assert.equal((await geste(banc, c.lea, { geste: 'surgir', enigme: sienne.id })).status, 200)
    assert.equal((await missions(banc, c.lea)).sphinx, 'attend')
    assert.equal((await leSphinx(banc, c.lea)).manche.regle, true)
    // Écoutée, il s'épingle ; la règle ne revient plus, son énigme n'est plus neuve.
    assert.equal((await geste(banc, c.lea, { geste: 'ecouter', enigme: sienne.id })).status, 200)
    assert.equal((await missions(banc, c.lea)).sphinx, 'epingle')
    const entendue = (await leSphinx(banc, c.lea)).manche
    assert.deepEqual([entendue.regle, laSienne(entendue).neuve], [undefined, undefined])
    // Une page d'avant les trois énigmes, qui ne dit pas laquelle, n'a plus de visite où jouer ; une autre que la sienne ne se répond pas.
    assert.equal((await geste(banc, c.lea, { geste: 'ecouter' })).status, 404)
    const deTom = vue.enigmes.find((e: any) => e.place === 2)
    assert.equal((await geste(banc, c.lea, { geste: 'repondre', enigme: deTom.id, reponse: enigmeDe(deTom).acceptees[0] })).status, 409)
    assert.equal((await geste(banc, c.lea, { geste: 'chat', enigme: sienne.id })).status, 400, 'pas de langue au chat : elle est à eux deux')

    // Le lendemain, une place de plus par énigme : Oscar, inscrit de nouveau en passant le 26, rejoint la première au
    // tirage de la nuit — les autres tiennent déjà la leur.
    horloge.t = midi(27)
    assert.equal((await missions(banc, c.oscar)).sphinx, 'attend')
    const chezOscar = (await leSphinx(banc, c.oscar)).manche
    assert.deepEqual(
      [laSienne(chezOscar).place, laSienne(chezOscar).places, laSienne(chezOscar).joursRestants, nomsDes(laSienne(chezOscar))],
      [1, 3, 2, ['Léa', 'Max', 'Oscar']],
    )
    // Ses lignes ne sont pas des visites : une manche, trois énigmes en base.
    assert.deepEqual(
      base(banc, db => [db.prepare(`SELECT COUNT(*) AS n FROM sphinx_manches`).get(), db.prepare(`SELECT COUNT(*) AS n FROM sphinx_manche_enigmes`).get()]).map((r: any) => r.n),
      [1, 3],
    )
    // Chaque nuit tirée une fois : celle du 24, sans un inscrit — le premier jour, personne ne reçoit rien —, puis six
    // places, puis une ; les inscriptions des nuits tirées s'en vont.
    assert.deepEqual(
      base(banc, db => db.prepare(`SELECT jour, tires FROM sphinx_tirages ORDER BY jour`).all()),
      [
        { jour: septembre(24), tires: 0 },
        { jour: septembre(25), tires: 6 },
        { jour: septembre(26), tires: 1 },
      ],
    )
    assert.deepEqual(
      base(banc, db => db.prepare(`SELECT DISTINCT jour FROM profile_sphinx WHERE jour LIKE 'candidat:%' ORDER BY jour`).all()).map((r: any) => r.jour),
      ['candidat:2026-09-26', 'candidat:2026-09-27'],
    )
  }))

test('les trois énigmes : ce que ses membres ont tenté se lit, une réponse déjà tentée ne coûte rien ; trouvée, le Sphinx le dit à l’autre une fois, sans dire qui ; les trois, le même mot à tous', () =>
  troisEnigmes(midi(25), async (banc, horloge, ordre) => {
    await ouvrir(banc, await connexionAnimateur(banc.url))
    const c = await habitues(banc, [
      ['lea', 'Léa'],
      ['tom', 'Tom'],
      ['ines', 'Inès'],
      ['max', 'Max'],
      ['zoe', 'Zoé'],
      ['paul', 'Paul'],
    ])
    await uneNuit(banc, horloge, ordre, c, Object.keys(c), midi(26))
    const enigmes = (await leSphinx(banc, c.lea)).manche.enigmes
    const [p1, p2, p3] = enigmes
    const [e1, e2, e3] = enigmes.map(enigmeDe)

    // Max se trompe : Léa le lit, avec son prénom ; redite par elle, elle ne lui coûte rien.
    const faux = await geste(banc, c.max, { geste: 'repondre', enigme: p1.id, reponse: 'Une grenouille' })
    assert.deepEqual([faux.status, faux.corps.verdict, laSienne(faux.corps.manche).essaisRestants], [200, 'faux', 2])
    const vu = laSienne((await leSphinx(banc, c.lea)).manche)
    assert.deepEqual(
      vu.tentatives.map((t: any) => [t.nom, t.texte, t.verdict]),
      [['Max', 'Une grenouille', 'faux']],
    )
    const redite = await geste(banc, c.lea, { geste: 'repondre', enigme: p1.id, reponse: 'la grenouille !' })
    assert.deepEqual([redite.corps.verdict, redite.corps.dejaDite, laSienne(redite.corps.manche).essaisRestants], ['faux', true, 3], 'déjà tentée par Max')
    // La même réponse sur une autre énigme, elle, compte : Tom paie la sienne.
    const ailleurs = await geste(banc, c.tom, { geste: 'repondre', enigme: p2.id, reponse: 'Une grenouille' })
    assert.deepEqual([ailleurs.corps.dejaDite, laSienne(ailleurs.corps.manche).essaisRestants], [undefined, 2])

    // Léa trouve la leur : sa réponse à ses membres seulement — Tom la voit trouvée, sans la réponse.
    const juste = await geste(banc, c.lea, { geste: 'repondre', enigme: p1.id, reponse: e1.acceptees[0] })
    const resolue = laSienne(juste.corps.manche)
    // Les réponses se comparent sans s'écrire : un échec ne doit jamais en afficher une (le propriétaire joue aussi).
    assert.deepEqual(
      [juste.corps.verdict, juste.corps.manche.resolues, resolue.etat, resolue.solution === e1.solution, resolue.numero === e1.numero],
      ['juste', 1, 'resolue', true, true],
    )
    assert.ok(resolue.source.facSimile === e1.facSimile, 'close, son lien part avec sa solution')
    assert.deepEqual(juste.corps.annonces, [], 'c’est elle qui l’a dite : rien à lui redire')
    const chezTom = (await leSphinx(banc, c.tom)).manche.enigmes.find((e: any) => e.id === p1.id)
    assert.deepEqual([chezTom.etat, 'solution' in chezTom, 'numero' in chezTom], ['resolue', false, false], 'les autres la trouveront dans l’album')
    // Max l'apprend à l'accueil, une fois : sa réponse, et le compte — jamais qui l'a trouvée.
    horloge.t += 60_000
    assert.equal((await missions(banc, c.max)).sphinx, 'attend')
    const chezMax = await leSphinx(banc, c.max)
    assert.deepEqual(
      chezMax.annonces.map((a: any) => [a.sorte, a.enigme, a.piece.solution === e1.solution, a.resolues, 'par' in a]),
      [['trouvee', p1.id, true, 1, false]],
    )
    assert.ok(!JSON.stringify(chezMax.annonces).includes('Léa'))
    await geste(banc, c.max, { geste: 'ecouter', enigme: p1.id })
    assert.deepEqual([(await missions(banc, c.max)).sphinx, (await leSphinx(banc, c.max)).annonces], ['epingle', undefined])

    // Les deux autres, une minute après : la troisième clôt la manche, et souffle le même mot à tous ses membres.
    horloge.t += 60_000
    assert.equal((await geste(banc, c.zoe, { geste: 'repondre', enigme: p2.id, reponse: e2.acceptees[0] })).corps.manche.resolues, 2)
    const fin = await geste(banc, c.paul, { geste: 'repondre', enigme: p3.id, reponse: e3.acceptees[0] })
    assert.deepEqual([fin.corps.verdict, fin.corps.manche.etat, fin.corps.manche.resolues], ['juste', 'resolue', 3])
    const mot = fin.corps.manche.mot.index
    assert.deepEqual(fin.corps.annonces, [], 'il voit le mot voler à sa réponse')
    rienQueSesMots(fin.corps, DIVIN_DU_MOMENT, new Set([mot]), 'Paul, à la fin')
    for (const qui of ['lea', 'tom', 'ines', 'max', 'zoe']) {
      assert.equal((await missions(banc, c[qui])).sphinx, 'attend', qui)
      const chezLui = await leSphinx(banc, c[qui])
      const laFin = chezLui.annonces.find((a: any) => a.sorte === 'fin')
      assert.deepEqual([laFin.manche, laFin.issue, laFin.mot.index, chezLui.manche.mot.index], [1, 'resolue', mot, mot], qui)
      assert.deepEqual([chezLui.phrase.siens, chezLui.phrase.parTous], [1, 1], `${qui} : le mot est à lui, compté une fois pour tous`)
      rienQueSesMots(chezLui, DIVIN_DU_MOMENT, new Set([mot]), qui)
    }
    await geste(banc, c.lea, { geste: 'ecouter', enigme: p1.id })
    assert.ok(!('sphinx' in (await missions(banc, c.lea))), 'dite, puis rien : la suivante vient demain')
    await banc.redemarrer()
    assert.equal((await leSphinx(banc, c.lea)).manche.mot.index, mot, 'relue de la base au redémarrage')

    // Le lendemain, la nuit tirée parmi ceux passés le 26 : une manche neuve, d'autres énigmes.
    horloge.t = midi(27)
    assert.equal((await missions(banc, c.tom)).sphinx, 'attend')
    const suivante = (await leSphinx(banc, c.tom)).manche
    assert.deepEqual([suivante.rang, suivante.etat, suivante.resolues], [2, 'ouverte', 0])
    const avant = new Set([e1, e2, e3].map(e => e.numero))
    assert.ok(suivante.enigmes.every((e: any) => !avant.has(enigmeDe(e).numero)), 'une énigme posée ne revient jamais')
  }))

// Le choix du propriétaire du 16 décembre 2026 : « quelqu'un qui résout une énigme laisse la personne avec elle sans
// avoir pu réfléchir ». À la page qui le sait (`?chercher`, `chercher: true`), la réponse d'une énigme trouvée par un
// autre membre ne se dit plus d'office : il la cherche, avec ses essais qui restent, ou la voit — sans limite, l'album
// gardant celles d'une manche close. L'épreuve d'avant joue la page d'avant, qui la reçoit comme avant.
test('les trois énigmes : trouvée par un autre, sa réponse attend — chercher à son tour, ou la voir ; d’une manche close, l’album la garde', () =>
  troisEnigmes(midi(25), async (banc, horloge, ordre) => {
    await ouvrir(banc, await connexionAnimateur(banc.url))
    const c = await habitues(banc, [
      ['lea', 'Léa'],
      ['tom', 'Tom'],
      ['ines', 'Inès'],
      ['max', 'Max'],
      ['zoe', 'Zoé'],
      ['paul', 'Paul'],
    ])
    await uneNuit(banc, horloge, ordre, c, Object.keys(c), midi(26))
    const cherche = async (qui: string) => {
      const r = await lire(banc, c[qui], '/api/joueur/sphinx?chercher')
      assert.equal(r.status, 200, r.corps.error)
      return r.corps
    }
    const parLa = (qui: string, corps: object) => geste(banc, c[qui], { ...corps, chercher: true })
    for (const qui of Object.keys(c)) await missions(banc, c[qui])
    const sienneDe = async (qui: string) => laSienne((await cherche(qui)).manche)
    const [p1, p2, p3] = [await sienneDe('lea'), await sienneDe('tom'), await sienneDe('ines')]
    const [e1, e2, e3] = [enigmeDe(p1), enigmeDe(p2), enigmeDe(p3)]
    assert.deepEqual([(await sienneDe('max')).id, (await sienneDe('zoe')).id, (await sienneDe('paul')).id], [p1.id, p2.id, p3.id])

    // Léa trouve la leur au matin, quand Max ne l'a pas encore vue.
    horloge.t += 60_000
    assert.equal((await parLa('lea', { geste: 'repondre', enigme: p1.id, reponse: e1.acceptees[0] })).corps.verdict, 'juste')
    horloge.t += 60_000
    const chezMax = await cherche('max')
    const laSienneChezMax = chezMax.manche.enigmes.find((e: any) => e.id === p1.id)
    assert.deepEqual([laSienneChezMax.etat, laSienneChezMax.aChercher, laSienneChezMax.essaisRestants], ['resolue', true, 3])
    // Rien de sa réponse : ni solution, ni numéro, ni lien, ni l'annonce qui la disait.
    const texte = JSON.stringify(chezMax)
    for (const champ of ['solution', 'numero', 'facSimile', 'piece']) assert.ok(!texte.includes(`"${champ}"`), `« ${champ} » chez Max`)
    assert.ok(!texte.toLowerCase().includes(`"${e1.solution.toLowerCase()}"`), 'sa solution chez Max')
    assert.deepEqual(
      chezMax.annonces.map((a: any) => [a.sorte, a.enigme, a.aChercher, a.avantToi]),
      [['trouvee', p1.id, true, true]],
      'il ne l’avait jamais vue',
    )
    // La page d'avant, sans le dire, la reçoit comme avant.
    assert.ok((await leSphinx(banc, c.max)).annonces[0].piece.solution === e1.solution, 'une page d’avant')
    // Léa, qui l'a trouvée, la lit comme avant.
    assert.ok((await cherche('lea')).manche.enigmes.find((e: any) => e.id === p1.id).solution === e1.solution)

    // Max la cherche : une fausse coûte un essai, redite rien, la bonne la lui donne — rien de la manche ne bouge.
    horloge.t += 60_000
    const faux = await parLa('max', { geste: 'repondre', enigme: p1.id, reponse: 'zzz un' })
    assert.deepEqual([faux.status, faux.corps.verdict, faux.corps.manche.enigmes.find((e: any) => e.id === p1.id).essaisRestants], [200, 'faux', 2])
    assert.ok(!JSON.stringify(faux.corps).includes('"solution"'), 'pas encore')
    assert.deepEqual([(await parLa('max', { geste: 'repondre', enigme: p1.id, reponse: 'zzz un' })).corps.dejaDite], [true])
    const aSonTour = await parLa('max', { geste: 'repondre', enigme: p1.id, reponse: e1.acceptees[0] })
    const apres = aSonTour.corps.manche.enigmes.find((e: any) => e.id === p1.id)
    assert.deepEqual([aSonTour.corps.verdict, aSonTour.corps.aSonTour, apres.aSonTour, 'aChercher' in apres, apres.solution === e1.solution], ['juste', true, true, false, true])
    assert.deepEqual([aSonTour.corps.manche.resolues, aSonTour.corps.manche.mot], [1, undefined], 'la manche n’a rien gagné de plus')
    assert.equal((await parLa('max', { geste: 'repondre', enigme: p1.id, reponse: e1.acceptees[0] })).status, 409, 'trouvée, elle ne se répond plus')
    // Sans le dire, une réponse à une énigme trouvée reste refusée, comme avant.
    assert.equal((await geste(banc, c.max, { geste: 'repondre', enigme: p1.id, reponse: 'zzz deux' })).status, 409)

    // Zoé trouve la leur ; Tom préfère la voir — une fois, puis sans refus.
    horloge.t += 60_000
    await parLa('zoe', { geste: 'repondre', enigme: p2.id, reponse: e2.acceptees[0] })
    const vue = await parLa('tom', { geste: 'voir', enigme: p2.id })
    const deTom = vue.corps.manche.enigmes.find((e: any) => e.id === p2.id)
    assert.deepEqual([vue.status, deTom.solution === e2.solution, 'aChercher' in deTom, deTom.essaisRestants], [200, true, false, 3])
    assert.equal((await parLa('tom', { geste: 'voir', enigme: p2.id })).status, 200, 'redemandée, sans refus')
    // Pas la sienne, pas de geste ; ni « voir » une visite.
    assert.equal((await parLa('lea', { geste: 'voir', enigme: p3.id })).status, 409)
    assert.equal((await geste(banc, c.lea, { geste: 'voir' })).status, 400)

    // Paul trouve la troisième : la manche se clôt, le mot à tous — Inès n'a pas cherché la sienne.
    horloge.t += 60_000
    assert.equal((await parLa('paul', { geste: 'repondre', enigme: p3.id, reponse: e3.acceptees[0] })).corps.manche.etat, 'resolue')
    const chezInes = await cherche('ines')
    assert.equal(chezInes.manche.enigmes.find((e: any) => e.id === p3.id).aChercher, true, 'sur le tableau, la manche close')
    const divin = chezInes.manche.divin.key
    assert.deepEqual(
      chezInes.aChercher.map((x: any) => [x.manche, x.id, x.place, x.etat, x.essaisRestants, x.divin.key, 'solution' in x]),
      [[1, p3.id, p3.place, 'ouverte', 3, divin, false]],
      'dans l’album, sous la phrase du Divin de sa manche',
    )
    assert.equal((await cherche('paul')).aChercher, undefined, 'celui qui l’a trouvée n’a rien à chercher')
    assert.equal((await cherche('max')).aChercher, undefined, 'trouvée à son tour')

    // Le lendemain, une manche neuve : la sienne reste à chercher dans l'album, et seulement là.
    horloge.t = midi(27)
    await missions(banc, c.tom)
    const lendemain = await cherche('ines')
    assert.ok(!lendemain.manche || lendemain.manche.rang === 2)
    assert.deepEqual(lendemain.aChercher.map((x: any) => x.id), [p3.id])
    const premiere = await parLa('ines', { geste: 'repondre', enigme: p3.id, reponse: 'zzz un' })
    assert.deepEqual([premiere.corps.verdict, premiere.corps.cherchee.etat, premiere.corps.cherchee.essaisRestants, 'solution' in premiere.corps.cherchee], ['faux', 'ouverte', 2, false])
    const trouvee = await parLa('ines', { geste: 'repondre', enigme: p3.id, reponse: e3.acceptees[0] })
    assert.deepEqual(
      [trouvee.corps.verdict, trouvee.corps.aSonTour, trouvee.corps.cherchee.etat, trouvee.corps.cherchee.solution === e3.solution, trouvee.corps.aChercher],
      ['juste', true, 'resolue', true, []],
    )
    // Relue de la base, au redémarrage : plus rien à chercher.
    await banc.redemarrer()
    assert.equal((await cherche('ines')).aChercher, undefined)
  }))

test('les trois énigmes : trois jours sans réponse, le Sphinx la change — sa réponse à ses membres, une plus facile aux mêmes — ; à court d’essais, tout de suite ; la deuxième remplaçante ratée clôt la manche sans mot', () =>
  troisEnigmes(midi(25), async (banc, horloge, ordre) => {
    await ouvrir(banc, await connexionAnimateur(banc.url))
    const c = await habitues(banc, [['lea', 'Léa']])
    const { lea } = c
    await uneNuit(banc, horloge, ordre, c, ['lea'], midi(26))
    assert.equal((await missions(banc, lea)).sphinx, 'attend')
    const premiere = laSienne((await leSphinx(banc, lea)).manche)
    const e0 = enigmeDe(premiere)
    await geste(banc, lea, { geste: 'ecouter', enigme: premiere.id })
    // Le 28, elle attend encore.
    horloge.t = midi(28)
    assert.equal((await missions(banc, lea)).sphinx, 'epingle')
    // Le 29, ses trois jours sont passés : le Sphinx dit sa réponse, et en pose une autre, plus facile si possible.
    horloge.t = midi(29)
    assert.equal((await missions(banc, lea)).sphinx, 'attend')
    const lu = await leSphinx(banc, lea)
    const remplacante = laSienne(lu.manche)
    const e1 = enigmeDe(remplacante)
    assert.deepEqual(
      lu.annonces.map((a: any) => [a.sorte, a.ancienne.solution === e0.solution, a.nouvelle]),
      [['changee', true, remplacante.id]],
    )
    assert.deepEqual([remplacante.place, remplacante.remplacement, remplacante.neuve, remplacante.essaisRestants], [premiere.place, 1, true, 3])
    assert.ok(RANGS.indexOf(e1.difficulte) <= RANGS.indexOf(e0.difficulte), 'pas plus difficile')
    assert.notEqual(e1.numero, e0.numero)
    assert.equal((await geste(banc, lea, { geste: 'repondre', enigme: premiere.id, reponse: e0.acceptees[0] })).status, 409, 'changée, elle ne se répond plus')
    await geste(banc, lea, { geste: 'ecouter', enigme: remplacante.id })

    // Ses trois essais donnés, une minute après, elle seule membre : changée tout de suite, la deuxième remplaçante à sa place.
    horloge.t += 60_000
    let dernier: any
    for (const r of ['zzz un', 'zzz deux', 'zzz trois']) dernier = await geste(banc, lea, { geste: 'repondre', enigme: remplacante.id, reponse: r })
    const deuxieme = laSienne(dernier.corps.manche)
    assert.deepEqual([dernier.corps.verdict, deuxieme.remplacement, deuxieme.essaisRestants], ['faux', 2, 3])
    assert.deepEqual(
      dernier.corps.annonces.map((a: any) => [a.sorte, a.ancienne.solution === e1.solution, a.nouvelle]),
      [['changee', true, deuxieme.id]],
    )

    // Le 2 octobre, la deuxième remplaçante a passé ses trois jours : la manche s'est close sans mot à minuit. Léa passe,
    // inscrite au tirage de la nuit ; le 3, la suivante s'ouvre au tirage, et Léa apprend la fin de l'autre.
    horloge.t = midi(32)
    assert.equal((await missions(banc, lea)).sphinx, 'attend')
    horloge.t = midi(33)
    assert.equal((await missions(banc, lea)).sphinx, 'attend')
    const apres = await leSphinx(banc, lea)
    assert.deepEqual(apres.annonces.map((a: any) => [a.sorte, a.manche, a.issue, a.mot]), [['fin', 1, 'abandonnee', undefined]])
    assert.equal(apres.manche.rang, 2)
    assert.deepEqual(
      base(banc, db => db.prepare(`SELECT issue, close_le FROM sphinx_manches WHERE rang = 1`).get()),
      { issue: 'abandonnee', close_le: Date.UTC(2026, 9, 1, 22) },
    )
    assert.equal(base(banc, db => (db.prepare(`SELECT COUNT(*) AS n FROM profile_sphinx WHERE mot IS NOT NULL`).get() as { n: number }).n), 0, 'aucun mot')
  }))

// Deux serveurs d'une mise en ligne tirent la même nuit sur la même mémoire : le premier qui la pose a tiré, et la base
// recompte chaque place — jamais deux tirages, jamais une place de trop, jamais un suspendu.
test('une difficile de temps en temps : tirée, elle prend la place de la moyenne, sa carte se dit redoutable à tous — et jamais deux manches de suite', () =>
  troisEnigmes(
    midi(25),
    async (banc, horloge, ordre) => {
      await ouvrir(banc, await connexionAnimateur(banc.url))
      const c = await habitues(banc, [
        ['lea', 'Léa'],
        ['tom', 'Tom'],
        ['ines', 'Inès'],
        ['max', 'Max'],
        ['zoe', 'Zoé'],
        ['paul', 'Paul'],
      ])
      await uneNuit(banc, horloge, ordre, c, Object.keys(c), midi(26))
      const m = (await leSphinx(banc, c.lea)).manche
      // Le tirage le plus bas : la difficile à la place de la moyenne (le choix du propriétaire du 14 décembre 2026).
      assert.deepEqual(m.enigmes.map((e: any) => enigmeDe(e).difficulte).sort(), ['difficile', 'facile', 'facile'])
      // Sa carte le dit, à ses membres comme aux autres — sa difficulté, rien de sa réponse.
      for (const qui of ['lea', 'tom', 'ines']) {
        const vue = (await leSphinx(banc, c[qui])).manche
        for (const e of vue.enigmes) assert.equal(e.redoutable === true, enigmeDe(e).difficulte === 'difficile', `${qui}, énigme ${e.place}`)
      }
      // Ils passent tous, inscrits à la nuit ; la manche se résout, une minute entre chaque réponse.
      for (const qui of Object.keys(c)) await missions(banc, c[qui])
      for (const qui of ['lea', 'tom', 'ines']) {
        horloge.t += 60_000
        const sienne = laSienne((await leSphinx(banc, c[qui])).manche)
        assert.equal((await geste(banc, c[qui], { geste: 'repondre', enigme: sienne.id, reponse: enigmeDe(sienne).acceptees[0] })).corps.verdict, 'juste', qui)
      }
      // Le lendemain, la manche neuve tire au plus bas encore : la précédente avait sa difficile, celle-ci n'en a pas.
      horloge.t = midi(27)
      await missions(banc, c.tom)
      const deuxieme = (await leSphinx(banc, c.lea)).manche
      assert.equal(deuxieme.rang, 2)
      assert.deepEqual(deuxieme.enigmes.map((e: any) => enigmeDe(e).difficulte).sort(), ['facile', 'facile', 'moyenne'], 'jamais deux de suite')
      assert.ok(deuxieme.enigmes.every((e: any) => !('redoutable' in e)))
    },
    { tirageDeLaDifficileDuSphinx: () => 0 },
  ))

test('le tirage du soir s’écrit une fois : l’autre serveur qui tire la même nuit n’écrit rien ; chaque place se recompte, un suspendu n’en prend pas', () =>
  troisEnigmes(midi(25), async banc => {
    await ouvrir(banc, await connexionAnimateur(banc.url))
    const c = await habitues(banc, [
      ['lea', 'Léa'],
      ['tom', 'Tom'],
      ['ines', 'Inès'],
      ['max', 'Max'],
      ['zoe', 'Zoé'],
    ])
    base(banc, db => db.prepare(`UPDATE profiles SET disabled_at = ? WHERE login = 'zoe'`).run(midi(24)))
    const ailleurs = new ProfileStore(banc.quizDbUrl)
    await ailleurs.init()
    try {
      const [p1, p2, p3] = EN_VERS.slice(0, 3).map(e => e.numero)
      const place = (login: string, id: number, enigme: string) => ({ profileId: idDe(banc, login), id, enigme, places: 2 })
      const premier = midi(25) - 3_600_000
      // L'autre serveur ouvre la manche et tire la nuit du 24 : trois sur la première énigme pour deux places, et Zoé,
      // suspendue entre-temps.
      await ailleurs.poserLaMancheDuSphinx(idDe(banc, 'lea'), {
        aOuvrir: { rang: 1, ouverte: septembre(25), quand: premier, enigmes: [p1, p2, p3].map((enigme, i) => ({ id: 100 + 10 * i, place: i, enigme })) },
        aTirer: {
          jour: septembre(24),
          quand: premier,
          rang: 1,
          divin: DIVIN_DU_MOMENT,
          recue: septembre(25),
          places: [place('lea', 100, p1), place('tom', 100, p1), place('ines', 100, p1), place('zoe', 110, p2)],
        },
      })
      // Puis un autre, une seconde après, sur la même mémoire : sa nuit est déjà tirée.
      await ailleurs.poserLaMancheDuSphinx(idDe(banc, 'max'), {
        aTirer: { jour: septembre(24), quand: premier + 1000, rang: 1, divin: DIVIN_DU_MOMENT, recue: septembre(25), places: [place('max', 110, p2)] },
      })
      const membres = (jour: string) =>
        base(banc, db => db.prepare(`SELECT p.login FROM profile_sphinx s JOIN profiles p ON p.id = s.profile_id WHERE s.jour = ? ORDER BY p.login`).all(jour)).map(
          (r: any) => r.login,
        )
      assert.deepEqual([membres('part:1:100'), membres('part:1:110'), membres('manche:1')], [['lea', 'tom'], [], ['lea', 'tom']])
      assert.deepEqual(base(banc, db => db.prepare(`SELECT jour, tire_le, tires FROM sphinx_tirages`).all()), [{ jour: septembre(24), tire_le: premier, tires: 4 }])
      assert.deepEqual(base(banc, db => db.prepare(`SELECT recue FROM sphinx_manche_enigmes ORDER BY id`).all()).map((r: any) => r.recue), [septembre(25), null, null])
    } finally {
      ailleurs.close()
    }
    // Ici, la nuit se lit tirée : Léa a la sienne, et rien ne se tire de nouveau.
    const chezLea = (await leSphinx(banc, c.lea)).manche
    assert.deepEqual([laSienne(chezLea).place, nomsDes(laSienne(chezLea))], [1, ['Léa', 'Tom']])
    assert.equal((await leSphinx(banc, c.max)).manche, undefined)
    assert.equal(base(banc, db => (db.prepare(`SELECT COUNT(*) AS n FROM sphinx_tirages`).get() as { n: number }).n), 1)
  }))

// Allumées en ligne (le choix du propriétaire du 13 décembre 2026, une fois l'album fait) : un serveur démarré sans
// réglage — comme `index.ts` — pose la manche, et plus aucune visite seul à seul ; celle qui reste ouverte finit d'abord.
test('les trois énigmes sont allumées en ligne : sans réglage, la manche tirée la nuit ; une visite seul à seul encore ouverte finit d’abord sous ses règles', () =>
  avecBanc(midi(25), { troisEnigmes: undefined }, async (banc, horloge) => {
    await ouvrir(banc, await connexionAnimateur(banc.url))
    const c = await habitues(banc, [
      ['lea', 'Léa'],
      ['tom', 'Tom'],
    ])
    // Tom avait une visite d'avant-hier, encore ouverte.
    base(banc, db =>
      db
        .prepare(`INSERT INTO profile_sphinx (profile_id, jour, enigme, divin, etat, essais, reponses, proposee_le) VALUES (?, ?, ?, ?, 'proposee', 0, '[]', ?)`)
        .run(idDe(banc, 'tom'), septembre(23), EN_VERS[0].numero, DIVIN_DU_MOMENT, midi(23)),
    )
    const chezLea = await leSphinx(banc, c.lea)
    assert.deepEqual([chezLea.visite, chezLea.manche], [null, undefined], 'plus de visite seul à seul : inscrite au tirage de la nuit')
    const chezTom = await leSphinx(banc, c.tom)
    assert.deepEqual([chezTom.visite?.jour, chezTom.manche], [septembre(23), undefined], 'sa visite d’avant d’abord')
    // Il donne sa langue au chat : finie aujourd'hui, rien d'autre ce jour-là.
    assert.equal((await geste(banc, c.tom, { geste: 'chat' })).status, 200)
    assert.equal((await leSphinx(banc, c.tom)).manche, undefined)
    // Le 26, la nuit tirée : Léa a sa place dans la manche ; Tom, qui finissait sa visite, s'inscrit aujourd'hui.
    horloge.t = midi(26)
    const lendemainDeLea = await leSphinx(banc, c.lea)
    assert.deepEqual([lendemainDeLea.manche?.rang, !!laSienne(lendemainDeLea.manche)], [1, true])
    assert.deepEqual([(await leSphinx(banc, c.tom)).visite, (await leSphinx(banc, c.tom)).manche], [null, undefined])
    // Le 27, la sienne.
    horloge.t = midi(27)
    const lendemain = await leSphinx(banc, c.tom)
    assert.deepEqual([lendemain.visite, lendemain.manche?.rang, !!laSienne(lendemain.manche)], [null, 1, true])
  }))

// Le rattrapage, dans l'album (le choix du propriétaire du 13 décembre 2026) :
// qui n'était pas de la manche rattrape son mot — ses trois énigmes, seul, ou
// le mot tout de suite. Sur la phrase inventée : ses mots se comparent ici
// sans rien dévoiler.
const rattraper = (banc: Banc, cookie: string, corps: unknown) =>
  ecrire(banc.url, '/api/joueur/sphinx/rattrapage', corps, cookie).then(async r => ({ status: r.status, corps: (await r.json()) as any }))

/** Une réponse ne dit le mot nulle part — hors des vers et des solutions, qui disent ce qu'ils veulent. */
function sansLeMot(reponse: unknown, mot: number, ou: string) {
  const texte = JSON.stringify(reponse, (cle, valeur) => (['vers', 'solution', 'cle', 'tentatives'].includes(cle) ? undefined : valeur))
  const leMot = motsDeLaLegende(INVENTEE)[mot].texte
  assert.ok(!new RegExp(`(^|[^\\p{L}])${leMot}([^\\p{L}]|$)`, 'iu').test(texte), `${ou} : le mot n° ${mot} avant qu’il soit à lui`)
}

test('le rattrapage : qui n’était pas de la manche rattrape son mot dans l’album — ses trois énigmes, seul, ou le mot tout de suite ; appris, jamais trouvé', () =>
  troisEnigmes(
    midi(25),
    async (banc, horloge, ordre) => {
    await ouvrir(banc, await connexionAnimateur(banc.url))
    const c = await habitues(banc, [
      ['lea', 'Léa'],
      ['tom', 'Tom'],
      ['ines', 'Inès'],
      ['max', 'Max'],
      ['zoe', 'Zoé'],
      ['paul', 'Paul'],
      ['oscar', 'Oscar'],
    ])
    await uneNuit(banc, horloge, ordre, c, Object.keys(c), midi(26))
    await missions(banc, c.lea)
    // Nina n'est pas une habituée : elle n'aura jamais d'énigme, mais son album rattrape les manches comme les autres.
    const nina = await inscrireProfil(banc.url, 'nina', 'Nina', '🐼')
    joue(banc, 'nina', jours(25, 26))
    assert.equal((await leSphinx(banc, nina)).rattrapages, undefined, 'rien à rattraper tant que la manche court')
    assert.equal((await rattraper(banc, nina, { manche: 1, geste: 'ouvrir' })).status, 404)

    // La manche se résout, une minute entre chaque réponse.
    const [p1, p2, p3] = (await leSphinx(banc, c.lea)).manche.enigmes
    horloge.t += 60_000
    await geste(banc, c.lea, { geste: 'repondre', enigme: p1.id, reponse: enigmeDe(p1).acceptees[0] })
    horloge.t += 60_000
    await geste(banc, c.zoe, { geste: 'repondre', enigme: p2.id, reponse: enigmeDe(p2).acceptees[0] })
    horloge.t += 60_000
    const fin = await geste(banc, c.paul, { geste: 'repondre', enigme: p3.id, reponse: enigmeDe(p3).acceptees[0] })
    const mot: number = fin.corps.manche.mot.index
    horloge.t += 60_000

    // Ses membres ont le mot : rien à rattraper. Oscar, tiré trop tard, et Nina, si.
    assert.equal((await leSphinx(banc, c.lea)).rattrapages, undefined)
    const chezNina = await leSphinx(banc, nina)
    assert.deepEqual(chezNina.rattrapages, [{ manche: 1, divin: { key: DIVIN_DU_MOMENT, nom: chezNina.phrase.divin.nom } }])
    assert.deepEqual([chezNina.phrase.siens, chezNina.phrase.parTous, chezNina.phrase.mots[mot].texte === undefined], [0, 1, true])
    assert.equal((await leSphinx(banc, c.oscar)).rattrapages.length, 1)

    // Ouvertes : ses trois énigmes, leurs vers, trois essais chacune — rien de leur réponse, ni le mot.
    assert.equal((await rattraper(banc, nina, { geste: 'ouvrir' })).status, 400, 'sans manche')
    assert.equal((await rattraper(banc, nina, { manche: 1, geste: 'repondre', place: 4, reponse: 'x' })).status, 400)
    const ouvert = await rattraper(banc, nina, { manche: 1, geste: 'ouvrir' })
    assert.equal(ouvert.status, 200, ouvert.corps.error)
    const r = ouvert.corps.rattrapage
    assert.deepEqual(
      [r.manche, r.divin.key, r.enigmes.map((e: any) => [e.place, e.etat, e.essaisRestants])],
      [1, DIVIN_DU_MOMENT, [[1, 'ouverte', 3], [2, 'ouverte', 3], [3, 'ouverte', 3]]],
    )
    const texte = JSON.stringify(ouvert.corps)
    for (const champ of ['numero', 'solution', 'facSimile', 'acceptees', 'presque', '"mot"']) assert.ok(!texte.includes(champ.startsWith('"') ? champ : `"${champ}"`), `« ${champ} » avant la fin`)
    sansLeMot(ouvert.corps, mot, 'ouvertes')
    const [e1, e2, e3] = r.enigmes.map(enigmeDe)
    assert.deepEqual([e1.numero, e2.numero, e3.numero], [enigmeDe(p1).numero, enigmeDe(p2).numero, enigmeDe(p3).numero], 'les trois que la manche a trouvées')

    // Une fausse coûte un essai, redite rien ; la troisième la perd, et sa solution se dit.
    const faux = await rattraper(banc, nina, { manche: 1, geste: 'repondre', place: 1, reponse: 'Une grenouille' })
    assert.deepEqual([faux.corps.verdict, faux.corps.rattrapage.enigmes[0].essaisRestants], ['faux', 2])
    const redite = await rattraper(banc, nina, { manche: 1, geste: 'repondre', place: 1, reponse: 'la grenouille !' })
    assert.deepEqual([redite.corps.verdict, redite.corps.dejaDite, redite.corps.rattrapage.enigmes[0].essaisRestants], ['faux', true, 2])
    await rattraper(banc, nina, { manche: 1, geste: 'repondre', place: 1, reponse: 'zzz deux' })
    // Un redémarrage n'y change rien : ses lignes se relisent.
    await banc.redemarrer()
    const perdue = await rattraper(banc, nina, { manche: 1, geste: 'repondre', place: 1, reponse: 'zzz trois' })
    const p = perdue.corps.rattrapage.enigmes[0]
    assert.deepEqual([perdue.corps.verdict, p.etat, p.essaisRestants, p.solution === e1.solution, p.numero === e1.numero], ['perdu', 'perdue', 0, true, true])
    assert.equal(perdue.corps.mot, undefined, 'deux énigmes encore ouvertes')
    assert.equal((await rattraper(banc, nina, { manche: 1, geste: 'repondre', place: 1, reponse: e1.acceptees[0] })).status, 409, 'finie')
    sansLeMot(perdue.corps, mot, 'une perdue')

    // Les deux autres trouvées : le mot est à elle, appris — à part des siens, jamais trouvé.
    const deux = await rattraper(banc, nina, { manche: 1, geste: 'repondre', place: 2, reponse: e2.acceptees[0] })
    assert.deepEqual([deux.corps.verdict, deux.corps.rattrapage.enigmes[1].etat, deux.corps.mot], ['juste', 'resolue', undefined])
    const trois = await rattraper(banc, nina, { manche: 1, geste: 'repondre', place: 3, reponse: e3.acceptees[0] })
    assert.deepEqual(
      [trois.corps.verdict, trois.corps.mot.index, trois.corps.mot.texte === motsDeLaLegende(INVENTEE)[mot].texte, trois.corps.phrase.mots[mot].appris, trois.corps.rattrapages],
      ['juste', mot, true, true, []],
    )
    assert.deepEqual(trois.corps.rattrapage.enigmes.map((e: any) => e.etat), ['perdue', 'resolue', 'resolue'])
    // Ce qui lui manque de chacun a changé : l'aperçu de ceux à qui demander revient refait — six ont le mot, aucun pour elle.
    assert.deepEqual([trois.corps.phrase.apercuDeQui.combien, trois.corps.phrase.apercuDeQui.pourToi], [6, 0])
    const apres = await leSphinx(banc, nina)
    assert.deepEqual([apres.rattrapages, apres.phrase.siens, apres.phrase.appris, apres.phrase.parTous, apres.dejaApparu], [undefined, 0, 1, 1, undefined])
    assert.equal((await rattraper(banc, nina, { manche: 1, geste: 'ouvrir' })).status, 409, 'son mot, elle le lit')
    // Les mots de tous ne la comptent pas : six trouveurs, ses membres.
    assert.equal(base(banc, db => (db.prepare(`SELECT COUNT(*) AS n FROM profile_sphinx WHERE mot IS NOT NULL`).get() as { n: number }).n), 6)

    // Oscar ne veut pas chercher : le mot tout de suite, sans une énigme.
    const vu = await rattraper(banc, c.oscar, { manche: 1, geste: 'voir' })
    assert.deepEqual([vu.status, vu.corps.mot.index, vu.corps.phrase.mots[mot].appris, vu.corps.rattrapages], [200, mot, true, []])
    assert.ok(vu.corps.rattrapage.enigmes.every((e: any) => e.etat === 'ouverte' && !('solution' in e)), 'leurs réponses restent au livre')

    // Le lendemain, une manche neuve s'ouvre au tirage : la première se rattrape encore, à qui ne l'a pas.
    horloge.t = midi(27)
    const jade = await inscrireProfil(banc.url, 'jade', 'Jade', '🐙')
    assert.equal((await missions(banc, c.tom)).sphinx, 'attend')
    assert.equal((await leSphinx(banc, c.lea)).manche.rang, 2)
    assert.deepEqual((await leSphinx(banc, jade)).rattrapages.map((x: any) => x.manche), [1])
    },
    { phraseInventeeDuSphinx: INVENTEE },
  ))
