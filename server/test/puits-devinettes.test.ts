// Les devinettes du puits : une réponse tapée, jugée comme au Sphinx de l'accueil — juste, brûlante sans coûter
// d'essai, ou fausse —, ce que le Sphinx souffle du mot, et rien de la réponse dans ce qui part au téléphone avant
// la fin. La devinette des épreuves est celle du Sphinx de Thèbes, que tout le monde connaît : elle ne gâche rien.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import Database from 'better-sqlite3'
import { readFileSync } from 'node:fs'
import { bilanDe, compteurDe, resteDit } from '../../shared/puits/dire'
import { CHUTE_DE_L_ATELIER, etoilesDe, niveauxDuPalier, peutDescendre, rejouer, sortesDuPalier, verifier, type Geste } from '../../shared/puits/socle'
import { devinette, DEVINETTES, DEVINETTES_RENOMMEES, empreinteDuNom, FAUTES_PARDONNEES_DEPUIS, ficheDeDevinette, formeDe, nomQuiTrahit, SOUFFLES_DES_DEVINETTES, telleQueLaPartieLaJuge } from '../src/core/secretsDuPuits/devinette'
import { cordesDuPalier, ficheDe, nomAuTelephone, NOMS_QUITTES } from '../src/core/puits'
import { FICHES_OUVERTES } from '../../shared/puits/catalogue'
import { FICHES_A_SECRET } from '../src/core/secretsDuPuits'
import { FAMILLES_DES_DEVINETTES } from '../../shared/puits/secrets/devinette'
import type { PageDuPuits, PartieDuPuits } from '../../shared/puits/vues'
import { ProfileStore } from '../src/auth/profiles'
import { connexionAnimateur, demarrer, ecrire, inscrireProfil, type Banc } from './banc'

const THEBES = ficheDeDevinette({
  id: 'essai-thebes',
  famille: 'antique',
  niveau: 1,
  titre: 'La question de Thèbes',
  vers: ['Quel être marche à quatre pattes le matin,', 'à deux à midi, à trois le soir ?'],
  solution: 'L’homme',
  acceptees: ['homme', 'l’être humain', 'les hommes'],
  presque: ['enfant', 'vieillard'],
  pourquoi: ['Enfant, il marche à quatre pattes ; adulte, debout ; vieux, avec un bâton.'],
  source: 'Apollodore, Bibliothèque, III, 5, 8',
})
const SECRETS = ['solution', 'acceptees', 'presque', 'cle', 'pourquoi', 'explication']
const cles = (x: unknown, vues = new Set<string>()): Set<string> => {
  if (Array.isArray(x)) for (const y of x) cles(y, vues)
  else if (x && typeof x === 'object') for (const [k, v] of Object.entries(x)) { vues.add(k); cles(v, vues) }
  return vues
}

test('une devinette se juge comme au Sphinx de l’accueil : sans casse ni accents ni article, les synonymes acceptés', () => {
  assert.ok(verifier(devinette, THEBES).ok)
  for (const juste of ['homme', 'L’HOMME', 'un homme', 'Les hommes', 'l etre humain', 'c’est l’homme']) {
    const r = rejouer(devinette, THEBES, 1, [{ coup: { repond: juste } }])
    assert.deepEqual(r.fin, { gagne: true }, juste)
    assert.equal(etoilesDe(devinette, THEBES, verifier(devinette, THEBES), r), 3)
  }
})

test('ce qui brûle se dit sans coûter d’essai ; une réponse fausse en coûte un, et trois l’ensablent', () => {
  // Brûlant : un refus, en mots, et la liste s'arrête là — rien ne s'écrit.
  const brule = rejouer(devinette, THEBES, 1, [{ coup: { repond: 'Un vieillard' } }])
  assert.match(brule.refus ?? '', /tu brûles/)
  assert.equal(brule.lus, 0)
  assert.equal(brule.defaites, 0)
  // Faux : un essai perdu, l'énigme repart.
  const faux = rejouer(devinette, THEBES, 1, [{ coup: { repond: 'le chat' } }])
  assert.deepEqual(faux.fin, { perdu: '« le chat » : non, ce n’est pas ça.' })
  assert.equal(faux.defaites, 1)
  const deux = rejouer(devinette, THEBES, 1, [{ coup: { repond: 'chat' } }, { coup: { repond: 'homme' } }])
  assert.deepEqual(deux.fin, { gagne: true })
  assert.equal(etoilesDe(devinette, THEBES, verifier(devinette, THEBES), deux), 2)
  const trois = rejouer(devinette, THEBES, 1, ['chat', 'chien', 'cheval'].map(r => ({ coup: { repond: r } })))
  assert.equal(trois.defaites, 3, 'ses trois essais perdus : elle s’ensable')
  // Une charge tordue : un refus, jamais une exception.
  for (const coup of [null, 3, 'homme', {}, { repond: 4 }, { repond: '' }, { repond: '   ' }, { souffle: 'oui' }] as unknown[]) {
    const r = devinette.jouer(THEBES, devinette.depart(THEBES, 0), coup as never)
    assert.ok(typeof r.refus === 'string' && !r.etat, JSON.stringify(coup))
  }
})

test('une faute de frappe se pardonne comme au Cabinet — dès cinq lettres, jamais à l’oreille — aux seules parties commencées depuis qu’elle l’est', () => {
  // La tablée du 30 novembre 2026 : une lettre doublée oubliée coûtait un essai à Camille.
  const pardonne = telleQueLaPartieLaJuge(THEBES, [], FAUTES_PARDONNEES_DEPUIS)
  const strict = telleQueLaPartieLaJuge(THEBES, [], FAUTES_PARDONNEES_DEPUIS - 1)
  assert.equal(strict.fautes, undefined, 'une partie d’avant garde la règle de son départ')
  const fin = (f: typeof THEBES, repond: string) => rejouer(devinette, f, 1, [{ coup: { repond } }])
  // Une lettre oubliée, changée, ajoutée, deux voisines inversées : juste, et trois étoiles — rien ne s'en retient.
  for (const tape of ['home', 'hpmme', 'hommme', 'hmome', 'l’être humian']) {
    assert.deepEqual(fin(pardonne, tape).fin, { gagne: true }, tape)
    assert.equal(etoilesDe(devinette, pardonne, verifier(devinette, pardonne), fin(pardonne, tape)), 3, tape)
    assert.deepEqual(fin(strict, tape).fin, { perdu: `« ${tape} » : non, ce n’est pas ça.` }, `${tape}, avant`)
  }
  // Deux fautes, ou ce qui sonne pareil sans s'écrire pareil : faux. Une devinette joue sur les homophones.
  for (const tape of ['ome', 'hmoem', 'om']) assert.equal(fin(pardonne, tape).defaites, 1, tape)
  // Ce qui brûle, à une faute près, brûle encore — sans coûter d'essai ; tapé tel quel, il brûle même à une lettre d'une juste.
  for (const tape of ['vieilard', 'enfnat']) {
    const r = fin(pardonne, tape)
    assert.match(r.refus ?? '', /tu brûles/, tape)
    assert.equal(r.defaites, 0, tape)
  }
  const voisine = telleQueLaPartieLaJuge({ ...THEBES, solution: 'Le marin', acceptees: ['marin'], presque: ['marins'] }, [], FAUTES_PARDONNEES_DEPUIS)
  assert.match(fin(voisine, 'marins').refus ?? '', /tu brûles/, 'tapée telle quelle, la brûlante brûle')
  // Sous cinq lettres, chaque lettre est le mot.
  const court = telleQueLaPartieLaJuge({ ...THEBES, solution: 'Le feu', acceptees: ['feu'], presque: [] }, [], FAUTES_PARDONNEES_DEPUIS)
  assert.equal(fin(court, 'fue').defaites, 1)
  assert.equal(fin(court, 'fe').defaites, 1)
  // Les réponses que le QG a acceptées se pardonnent de même ; la fiche jugée ne part jamais au téléphone.
  const avecLeQg = telleQueLaPartieLaJuge(THEBES, ['le bipède'], FAUTES_PARDONNEES_DEPUIS)
  assert.deepEqual(fin(avecLeQg, 'bipdee').fin, { gagne: true })
  assert.equal('fautes' in devinette.vue(pardonne), false)
})

test('le bilan d’une devinette soufflée dit son indice, et la forme du mot se dit en mots au lecteur d’écran', () => {
  // La tablée du 30 novembre 2026 : soufflée puis trouvée, elle disait « Du premier coup. » sous deux étoiles.
  const f = DEVINETTES[0]!
  const verdict = verifier(devinette, f)
  assert.equal(bilanDe(devinette, f, verdict, { coups: 1, defaites: 0 }), 'Du premier coup.')
  assert.equal(bilanDe(devinette, f, verdict, { coups: 1, defaites: 0, indices: 1 }), 'Du premier coup, avec un indice.')
  assert.equal(bilanDe(devinette, f, verdict, { coups: 2, defaites: 1, indices: 2 }), 'Au 2ᵉ essai, avec 2 indices.')
  // L'indice : un `aria-label` sur un paragraphe ne se lit pas, et ses cases sont cachées au lecteur d'écran — il le lisait vide.
  const plateau = readFileSync(new URL('../../client/src/views/puits/plateaux/Devinette.tsx', import.meta.url), 'utf8')
  assert.match(plateau, /<p className="pz-dv-forme">\s*<span className="sr-only">\{`Le mot, \$\{lettres\} lettres/)
  assert.doesNotMatch(plateau, /pz-dv-forme" aria-label/)
})

test('le Sphinx souffle la forme du mot, puis sa première lettre, puis sa dernière — et la troisième étoile s’envole', () => {
  assert.deepEqual(formeDe('L’homme', 1), [null, null, null, null, null])
  assert.deepEqual(formeDe('L’homme', 2), ['H', null, null, null, null])
  assert.deepEqual(formeDe('L’homme', 3), ['H', null, null, null, 'E'])
  // Les blancs et les traits d'union se montrent : ils disent combien de mots, pas lesquels.
  assert.deepEqual(formeDe('Le pot-au-feu', 1), [null, null, null, '-', null, null, '-', null, null, null])
  assert.deepEqual(formeDe('La lune', 9).filter(Boolean), ['L', 'E'], 'trois pas au plus')
  // Un pas soufflé est un coup permis, compté comme un indice ; ce qu'il révèle survit à une réponse fausse.
  const gestes: Geste[] = [{ coup: { souffle: true }, indice: true }, { coup: { repond: 'chat' } }, { coup: { souffle: true }, indice: true }]
  const r = rejouer(devinette, THEBES, 1, gestes)
  assert.equal(r.refus, undefined)
  assert.equal(r.indices, 2)
  const vu = devinette.voir(THEBES, r.etat, r.indices)
  assert.deepEqual(vu.forme, formeDe('L’homme', 2))
  const gagne = rejouer(devinette, THEBES, 1, [...gestes, { coup: { repond: 'homme' } }])
  assert.deepEqual(gagne.fin, { gagne: true })
  assert.equal(etoilesDe(devinette, THEBES, verifier(devinette, THEBES), gagne), 2, 'soufflée, deux étoiles au plus')
  assert.equal(devinette.souffle?.max, SOUFFLES_DES_DEVINETTES)
})

test('la réserve : des centaines de devinettes, chaque famille et chaque niveau, chacune juste, citée, et qui ne se trahit pas', () => {
  // Le souhait du propriétaire : « des centaines », toutes écrites par des humains et citées.
  assert.ok(DEVINETTES.length >= 300, `${DEVINETTES.length} devinettes seulement`)
  assert.equal(new Set(DEVINETTES.map(d => d.id)).size, DEVINETTES.length, 'deux devinettes portent le même nom')
  for (const famille of Object.keys(FAMILLES_DES_DEVINETTES)) {
    const siennes = DEVINETTES.filter(d => d.famille === famille)
    assert.ok(siennes.length >= 25, `${famille} : ${siennes.length} devinettes`)
  }
  // Chaque niveau a ses devinettes : les cordes d'un palier n'en prennent qu'au niveau exact.
  for (const niveau of [1, 2, 3, 4, 5]) assert.ok(DEVINETTES.filter(d => d.niveau === niveau).length >= 15, `niveau ${niveau}`)
  const normal = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ')
  for (const d of DEVINETTES) {
    assert.ok(verifier(devinette, d).ok, `${d.id} : ${verifier(devinette, d).note}`)
    assert.ok(d.source.length > 10 && d.pourquoi.length && d.vers.length && d.titre.length <= 40, `${d.id} : incomplète`)
    // Le titre ne dit pas la réponse (son mot principal, quatre lettres ou plus).
    const mots = normal(d.solution).split(' ').filter(m => m.length >= 4 && !['les', 'des'].includes(m))
    assert.ok(!mots.some(m => ` ${normal(d.titre)} `.includes(` ${m} `)), `${d.id} : son titre dit la réponse`)
    // Rien de la réponse dans ce qui part au téléphone avant la fin.
    assert.deepEqual([...cles(devinette.vue(d))].filter(k => SECRETS.includes(k)), [], d.id)
    // Une réponse qui brûle n'est jamais juste.
    for (const p of d.presque) assert.notDeepEqual(rejouer(devinette, d, 1, [{ coup: { repond: p } }]).fin, { gagne: true }, `${d.id} : « presque » juste`)
  }
})

test('aucune devinette n’a un nom de code qui dise sa réponse ; les noms quittés ne se retiennent que par leur empreinte', () => {
  // Treize s'appelaient « auteur-année-réponse » (la revue du QG, le 29 novembre 2026) : comparé comme le Sphinx compare
  // (`normaliser`), lettres seules, le nom contenait la solution ou une réponse acceptée. Le message tait les noms, qui
  // la diraient : une famille et un niveau.
  const trahies = DEVINETTES.filter(d => nomQuiTrahit(d.id, [d.solution, ...d.acceptees]))
  assert.deepEqual(trahies.map(d => `${d.famille}, niveau ${d.niveau}`), [], `${trahies.length} devinettes ont un nom de code qui dit leur réponse`)
  // La règle : la réponse entière, sans casse ni accents ni article, collée ou entre deux tirets ; trois lettres au moins.
  assert.ok(nomQuiTrahit('apollodore-thebes-homme', THEBES.acceptees))
  assert.ok(nomQuiTrahit('apollodore-etrehumain', THEBES.acceptees), 'une réponse de deux mots, collée')
  assert.ok(!nomQuiTrahit('apollodore-n01', [THEBES.solution, ...THEBES.acceptees]))
  assert.ok(!nomQuiTrahit('essai-xy-n01', ['XY']), 'deux lettres : n’importe quel nom en contiendrait')
  // La correspondance des noms quittés (`renommees`) : des empreintes, jamais un nom, chacune vers une devinette de la
  // réserve ; et aucun nom d'aujourd'hui n'y passe pour un ancien.
  assert.ok(DEVINETTES_RENOMMEES.size >= 13, `${DEVINETTES_RENOMMEES.size} noms quittés retenus`)
  const noms = new Set(DEVINETTES.map(d => d.id))
  for (const [empreinte, nom] of DEVINETTES_RENOMMEES) {
    assert.match(empreinte, /^[0-9a-f]{16}$/)
    assert.ok(noms.has(nom), `${nom} n’est plus dans la réserve`)
  }
  assert.ok(!DEVINETTES.some(d => DEVINETTES_RENOMMEES.has(empreinteDuNom(d.id))), 'un nom d’aujourd’hui passe pour un nom quitté')
})

test('une corde de chaque palier est une devinette, et une seule : à son niveau, là où le palier la range, et jamais la même pour tous', () => {
  // Le 5 décembre 2026, le choix du propriétaire : « que les trois cordes, ça soit à chaque fois un thème, dont une est à
  // chaque fois une énigme ». Jusque-là, les devinettes étaient un genre parmi trente-cinq : une corde sur vingt.
  const tendues = new Set<string>()
  for (let tirages = 0; tirages < 120; tirages++) {
    for (const palier of [0, 12, 30]) {
      const cordes = cordesDuPalier(`essai-${tirages}`, palier, tirages, {})
      const rang = sortesDuPalier(palier).indexOf('deviner')
      assert.deepEqual(cordes.map(c => ficheDe(c)?.moule === 'devinette'), [0, 1, 2].map(r => r === rang), `palier ${palier} : la devinette à sa corde, et là seulement`)
      const devinette = ficheDe(cordes[rang]!)!
      assert.equal(devinette.niveau, niveauxDuPalier(palier)[rang], `palier ${palier} : au niveau de sa corde`)
      tendues.add(devinette.id)
    }
  }
  assert.ok(tendues.size > 100, `${tendues.size} devinettes différentes en 360 cordes`)
})

test('les devinettes ne s’inventent pas : leur niveau épuisé, la corde tend la plus proche ; toutes trouvées, une énigme inventée la remplace', () => {
  // Les autres énigmes écrites faites, il ne reste d'écrites que des devinettes : les deux autres cordes sont des tirées
  // — jusqu'au 29 novembre 2026, les devinettes rangées avec les écrites tenaient alors la corde la plus sage de chaque
  // palier, et la plus dure n'était plus jamais une tirée.
  const sansLesAutres = Object.fromEntries(FICHES_OUVERTES.map(f => [f.id, true]).concat(FICHES_A_SECRET.filter(f => f.moule !== 'devinette').map(f => [f.id, true])))
  for (let tirages = 0; tirages < 40; tirages++) {
    for (const palier of [12, 30, 300]) {
      const trois = cordesDuPalier(`epuise-${tirages}`, palier, tirages, sansLesAutres)
      const rang = sortesDuPalier(palier).indexOf('deviner')
      assert.deepEqual(trois.map(c => 'id' in c), [0, 1, 2].map(r => r === rang), `palier ${palier} : une devinette écrite, deux énigmes tirées`)
    }
  }
  // Un niveau de devinettes épuisé : la corde tend la plus proche qui reste — une devinette encore, jamais une faite.
  const palier = Array.from({ length: 400 }, (_, p) => p).find(p => niveauxDuPalier(p)[sortesDuPalier(p).indexOf('deviner')] === 5)!
  const rang = sortesDuPalier(palier).indexOf('deviner')
  const sansLeCinq = Object.fromEntries(DEVINETTES.filter(d => d.niveau === 5).map(d => [d.id, true]))
  for (let tirages = 0; tirages < 40; tirages++) {
    const f = ficheDe(cordesDuPalier('sans-cinq', palier, tirages, sansLeCinq)[rang]!)!
    assert.equal(f.moule, 'devinette')
    assert.equal(f.niveau, 4, 'la plus proche du niveau voulu')
    assert.equal(sansLeCinq[f.id], undefined)
  }
  // Toutes trouvées : plus de corde à deviner, mais toujours trois cordes, de trois genres, toutes inventées.
  const toutesFaites = Object.fromEntries([...FICHES_OUVERTES, ...FICHES_A_SECRET].map(f => [f.id, true]))
  for (let tirages = 0; tirages < 40; tirages++) {
    const trois = cordesDuPalier('tout-fait', palier, tirages, toutesFaites)
    assert.equal(trois.length, 3)
    assert.ok(trois.every(c => !('id' in c)), 'trois énigmes inventées')
    assert.equal(new Set(trois.map(c => ficheDe(c)!.moule)).size, 3)
    assert.deepEqual(trois.map(c => ficheDe(c)!.niveau), [...niveauxDuPalier(palier)])
  }
})

test('par les routes : un pas soufflé révèle la forme, ce qui brûle ne coûte rien, la fin dit la réponse — et l’atelier range les familles', async () => {
  const banc = await demarrer()
  try {
    const admin = await connexionAnimateur(banc.url)
    assert.equal((await ecrire(banc.url, '/api/admin/maintenance/pages/puits', { etat: 'ouverte' }, admin, 'PUT')).status, 200)
    ProfileStore.tirageEclat = () => false
    const lea = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')
    const poster = (chemin: string, corps: unknown = {}) => ecrire(banc.url, chemin, corps, lea).then(async r => ({ status: r.status, corps: (await r.json()) as any }))
    // L'atelier : la catégorie et ses cinq familles, chaque devinette rangée sous la sienne.
    const page = (await (await fetch(`${banc.url}/api/puits`, { headers: { Cookie: lea } })).json()) as PageDuPuits
    const moule = page.moules.find(m => m.cle === 'devinette')!
    assert.deepEqual(moule.familles?.map(f => f.cle), Object.keys(FAMILLES_DES_DEVINETTES))
    assert.equal(moule.tire, false, 'aucune devinette ne s’invente')
    assert.equal(page.atelier.filter(e => e.moule === 'devinette').length, DEVINETTES.length)
    assert.ok(page.atelier.filter(e => e.moule === 'devinette').every(e => e.famille && e.famille in FAMILLES_DES_DEVINETTES))
    // Une devinette qui a de quoi brûler, et une réponse juste de six lettres au moins (pour la faute de frappe, plus bas).
    const d = DEVINETTES.find(x => x.presque.length > 0 && !x.acceptees.some(a => a.length < 3) && [x.solution, ...x.acceptees].some(a => a.replace(/[^\p{L}]/gu, '').length >= 6))!
    const partie = (await poster('/api/puits/parties', { enigme: d.id })).corps as PartieDuPuits
    assert.equal(partie.secret?.souffle?.max, SOUFFLES_DES_DEVINETTES)
    assert.equal(partie.secret?.souffle?.deja, 0)
    assert.deepEqual([...cles(partie.secret)].filter(k => SECRETS.includes(k)), [], 'rien du secret au départ')
    const jouer = (depuis: number, gestes: Geste[]) => poster(`/api/puits/parties/${partie.id}/gestes`, { depuis, gestes })
    // Un pas soufflé : la forme du mot, et le compte des pas.
    const souffle = await jouer(0, [{ coup: { souffle: true }, indice: true }])
    assert.equal(souffle.corps.gestes, 1)
    assert.deepEqual(souffle.corps.secret.etat.forme, formeDe(d.solution, 1))
    assert.equal(souffle.corps.secret.souffle.deja, 1)
    // Ce qui brûle : un refus en mots, rien de gardé, aucun essai perdu.
    const brule = await jouer(1, [{ coup: { repond: d.presque[0] } }])
    assert.match(brule.corps.refus, /tu brûles/)
    assert.equal(brule.corps.gestes, 1)
    // Une réponse fausse : un essai perdu, la forme soufflée reste.
    const faux = await jouer(1, [{ coup: { repond: 'zzzz' } }])
    assert.equal(faux.corps.gestes, 2)
    assert.match(faux.corps.perdu, /ce n’est pas ça/)
    assert.deepEqual(faux.corps.secret.etat.forme, formeDe(d.solution, 1))
    assert.equal(faux.corps.secret.compteur.nombre, '2', 'deux essais restants')
    // La bonne, une lettre oubliée : une partie d'aujourd'hui pardonne la faute de frappe (`FAUTES_PARDONNEES_DEPUIS`) —
    // gagnée, deux étoiles (soufflée, et un essai perdu), et la fin dit la réponse telle qu'elle s'écrit.
    const longue = [d.solution, ...d.acceptees].find(a => a.replace(/[^\p{L}]/gu, '').length >= 6)!
    const milieu = [...longue].findIndex((l, i) => i >= longue.length / 2 && /\p{L}/u.test(l))
    const fin = await jouer(2, [{ coup: { repond: longue.slice(0, milieu) + longue.slice(milieu + 1) } }])
    assert.equal(fin.corps.fin?.issue, 'gagnee', 'la faute de frappe pardonnée')
    assert.equal(fin.corps.fin.etoiles, 2)
    assert.equal(fin.corps.fin.revele[0], `La réponse : « ${d.solution} ».`)
  } finally {
    await banc.close()
  }
})

test('rien de la réponse ne part au téléphone avant la fin ; la fin dit la réponse et son pourquoi', () => {
  const vue = devinette.vue(THEBES)
  assert.deepEqual([...cles(vue)].filter(k => SECRETS.includes(k)), [])
  assert.deepEqual(vue.vers, THEBES.vers)
  assert.equal(vue.famille, 'antique')
  for (const souffles of [0, 1, 2, 3]) {
    const etat = devinette.voir(THEBES, { tour: 0, propose: 'chat' }, souffles)
    assert.deepEqual([...cles(etat)].filter(k => SECRETS.includes(k)), [])
    assert.ok(!JSON.stringify(etat).toLowerCase().includes('homme'), 'le mot entier ne se lit jamais dans la forme')
  }
  assert.deepEqual(devinette.reveler!(THEBES, devinette.depart(THEBES, 0)), ['La réponse : « L’homme ».', ...THEBES.pourquoi])
  assert.deepEqual(devinette.secrets, ['solution', 'acceptees', 'presque', 'cle', 'pourquoi'])
})

const enBase = <T>(banc: Banc, faire: (db: Database.Database) => T): T => {
  const db = new Database(banc.quizDbUrl.replace(/^file:/, ''))
  try {
    return faire(db)
  } finally {
    db.close()
  }
}

test('autant d’essais qu’on veut : rien ne s’ensable sans la langue au chat ; une corde dit ce qu’il reste pour descendre, et ne fait descendre que dans ses essais', async () => {
  // Le choix du propriétaire du 30 novembre 2026 : « avoir le nombre d'essais que l'on veut, et pouvoir aussi sortir […]
  // sans en dévoiler le résultat ». En pur d'abord : trois réponses fausses, la partie attend ; la quatrième, juste, gagne.
  const quatre = rejouer(devinette, THEBES, 1, ['chat', 'chien', 'cheval', 'homme'].map(repond => ({ coup: { repond } })))
  assert.deepEqual(quatre.fin, { gagne: true })
  assert.equal(etoilesDe(devinette, THEBES, verifier(devinette, THEBES), quatre), 1)
  assert.equal(peutDescendre(THEBES, quatre), false)
  assert.equal(peutDescendre(THEBES, { defaites: 2 }), true)
  assert.equal(peutDescendre({ essais: undefined }, { defaites: 40 }), true, 'une énigme sans essais descend toujours')
  const cinq = rejouer(devinette, THEBES, 1, ['chat', 'chien', 'cheval', 'loup', 'rat'].map(repond => ({ coup: { repond } })))
  assert.equal(cinq.fin && 'gagne' in cinq.fin, false)
  assert.equal(cinq.defaites, 5, 'cinq essais, et elle attend encore')
  // Le compteur : à une corde, ce qu'il reste pour descendre, puis l'essai où l'on en est — comme à l'atelier.
  const v = verifier(devinette, THEBES)
  const r = (defaites: number) => ({ etat: { tour: defaites }, coups: 0, defaites })
  assert.deepEqual(compteurDe(devinette, THEBES, v, r(0), true), { nombre: '3', mots: 'essais pour descendre' })
  assert.deepEqual(compteurDe(devinette, THEBES, v, r(2), true), { nombre: '1', mots: 'essai pour descendre' })
  assert.deepEqual(compteurDe(devinette, THEBES, v, r(3), true), { nombre: '4', mots: 'ᵉ essai' })
  assert.deepEqual(compteurDe(devinette, THEBES, v, r(0)), { nombre: '1', mots: 'ᵉʳ essai' })
  assert.equal(resteDit(0), 'Tu ne descendras plus avec celle-ci, mais cherche autant que tu veux.')

  // Par les routes, une corde du puits : la partie commencée à l'atelier, puis tenue pour une corde de son palier, en base.
  const banc = await demarrer()
  try {
    const admin = await connexionAnimateur(banc.url)
    assert.equal((await ecrire(banc.url, '/api/admin/maintenance/pages/puits', { etat: 'ouverte' }, admin, 'PUT')).status, 200)
    ProfileStore.tirageEclat = () => false
    const lea = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')
    const poster = (chemin: string, corps: unknown = {}) => ecrire(banc.url, chemin, corps, lea).then(async x => ({ status: x.status, corps: (await x.json()) as any }))
    const [d1, d2, d3, d4] = DEVINETTES
    const enCorde = async (f: typeof d1) => {
      const p = (await poster('/api/puits/parties', { enigme: nomAuTelephone(f!) })).corps as PartieDuPuits
      // Jamais faite, elle ferait descendre à l'atelier aussi (le 5 décembre 2026) : ses essais s'y comptent de même.
      assert.deepEqual([p.chute, p.secret?.compteur], [CHUTE_DE_L_ATELIER, { nombre: '3', mots: 'essais pour descendre' }])
      const { profondeur } = enBase(banc, db => (db.prepare('SELECT profondeur FROM puits_profils WHERE profile_id = (SELECT profile_id FROM puits_parties WHERE id = ?)').get(p.id) as { profondeur: number } | undefined) ?? { profondeur: 0 })
      enBase(banc, db => db.prepare("UPDATE puits_parties SET origine = 'puits', palier = ? WHERE id = ?").run(profondeur, p.id))
      return p
    }
    const p = await enCorde(d1)
    const repondre = (depuis: number, repond: string) => poster(`/api/puits/parties/${p.id}/gestes`, { depuis, gestes: [{ coup: { repond } }] })
    const un = await repondre(0, 'zzz un')
    assert.match(un.corps.perdu, /ce n’est pas ça\. Encore \*deux\* essais pour descendre\.$/)
    assert.deepEqual(un.corps.secret.compteur, { nombre: '2', mots: 'essais pour descendre' })
    assert.match((await repondre(1, 'zzz deux')).corps.perdu, /Plus qu’\*un\* essai pour descendre\.$/)
    const trois = await repondre(2, 'zzz trois')
    assert.equal(trois.corps.fin, undefined, 'ses trois essais passés, elle attend : rien ne se dévoile')
    assert.match(trois.corps.perdu, /Tu ne descendras plus avec celle-ci, mais cherche autant que tu veux\.$/)
    assert.deepEqual(trois.corps.secret.compteur, { nombre: '4', mots: 'ᵉ essai' })
    assert.match((await repondre(3, 'zzz quatre')).corps.perdu, /ce n’est pas ça\.$/, 'dit une fois')
    // Trouvée au cinquième : résolue, une étoile, mais on reste au palier — et la fin le dit.
    const trouvee = await repondre(4, d1!.acceptees[0]!)
    assert.deepEqual([trouvee.corps.fin.issue, trouvee.corps.fin.etoiles, trouvee.corps.fin.chute, trouvee.corps.fin.profondeur, trouvee.corps.fin.horsDesEssais], ['gagnee', 1, 0, 0, true])
    // Une autre corde, trouvée dans ses essais : elle fait descendre, comme avant.
    const q = await enCorde(d2)
    const vite = await poster(`/api/puits/parties/${q.id}/gestes`, { depuis: 0, gestes: [{ coup: { repond: 'zzz' } }, { coup: { repond: d2!.acceptees[0]! } }] })
    assert.equal(vite.corps.fin.issue, 'gagnee')
    assert.ok(vite.corps.fin.chute > 0, 'dans ses essais, elle descend')
    assert.equal(vite.corps.fin.horsDesEssais, undefined)

    // À l'atelier, la même règle, pour un palier (« une devinette, un palier », le 5 décembre 2026) : ses essais se
    // disent, et elle ne fait descendre que trouvée dans ses essais — sans avoir vu la réponse.
    const profondeur = vite.corps.fin.profondeur as number
    const aLAtelier = async (f: typeof d1) => (await poster('/api/puits/parties', { enigme: nomAuTelephone(f!) })).corps as PartieDuPuits
    const a = await aLAtelier(d3)
    const faux = (n: number) => Array.from({ length: n }, (_, i): Geste => ({ coup: { repond: `zzz ${i}` } }))
    const rate = await poster(`/api/puits/parties/${a.id}/gestes`, { depuis: 0, gestes: faux(1) })
    assert.match(rate.corps.perdu, /Encore \*deux\* essais pour descendre\.$/)
    const tard = await poster(`/api/puits/parties/${a.id}/gestes`, { depuis: 1, gestes: [...faux(2), { coup: { repond: d3!.acceptees[0]! } }] })
    assert.deepEqual([tard.corps.fin.issue, tard.corps.fin.chute, tard.corps.fin.profondeur, tard.corps.fin.horsDesEssais], ['gagnee', 0, profondeur, true])
    // Trouvée dans ses essais : un palier, quel que soit son niveau.
    const b = await aLAtelier(d4)
    const trouveeLa = await poster(`/api/puits/parties/${b.id}/gestes`, { depuis: 0, gestes: [...faux(1), { coup: { repond: d4!.acceptees[0]! } }] })
    assert.deepEqual([trouveeLa.corps.fin.issue, trouveeLa.corps.fin.chute, trouveeLa.corps.fin.profondeur, trouveeLa.corps.fin.horsDesEssais], ['gagnee', CHUTE_DE_L_ATELIER, profondeur + CHUTE_DE_L_ATELIER, undefined])
    // Donnée au chat, puis retapée : apprise, elle ne fait pas descendre — et ne le promet plus.
    const d5 = DEVINETTES[4]!
    const c = await aLAtelier(d5)
    assert.equal((await poster(`/api/puits/parties/${c.id}/abandon`)).corps.issue, 'ensablee')
    const reprise = await aLAtelier(d5)
    assert.deepEqual([reprise.chute, reprise.secret?.compteur], [0, { nombre: '1', mots: 'ᵉʳ essai' }])
    const apprise = await poster(`/api/puits/parties/${reprise.id}/gestes`, { depuis: 0, gestes: [{ coup: { repond: d5.acceptees[0]! } }] })
    assert.deepEqual([apprise.corps.fin.issue, apprise.corps.fin.chute, apprise.corps.fin.profondeur], ['gagnee', 0, profondeur + CHUTE_DE_L_ATELIER])
  } finally {
    await banc.close()
  }
})

test('une partie et un résumé écrits sous un nom qu’une devinette a quitté la retrouvent : son or, ses coups, ses comptes, le QG', async () => {
  // Les vrais anciens noms disaient la réponse : l'épreuve pose les siens, retenus comme `puits-devinettes.ts renommer`
  // les retient, par leur empreinte. Avant la correspondance, la partie ne se lisait plus et l'or ne comptait plus.
  const [faite, enRoute] = [DEVINETTES[0]!, DEVINETTES[1]!]
  const ancienDeLaFaite = 'essai-ancien-nom-un'
  const ancienDeLEnRoute = 'essai-ancien-nom-deux'
  NOMS_QUITTES.set(empreinteDuNom(ancienDeLaFaite), faite.id)
  NOMS_QUITTES.set(empreinteDuNom(ancienDeLEnRoute), enRoute.id)
  ProfileStore.tirageEclat = () => false
  const banc = await demarrer()
  try {
    const admin = await connexionAnimateur(banc.url)
    assert.equal((await ecrire(banc.url, '/api/admin/maintenance/pages/puits', { etat: 'ouverte' }, admin, 'PUT')).status, 200)
    const lea = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')
    const poster = (chemin: string, corps: unknown = {}) => ecrire(banc.url, chemin, corps, lea).then(async r => ({ status: r.status, corps: (await r.json()) as any }))
    // Ce que la préproduction tient d'avant le renommage : une devinette résolue sous l'ancien nom — et rejouée sous le
    // neuf, ensablée, entre les deux versions —, une autre en route, un pas soufflé, sous l'ancien.
    enBase(banc, db => {
      const id = (db.prepare('SELECT id FROM profiles WHERE login = ?').get('lea') as { id: string }).id
      db.prepare('INSERT INTO puits_profils (profile_id, profondeur, tirages, faites) VALUES (?, 0, 0, ?)').run(id, JSON.stringify({ [ancienDeLaFaite]: { e: 'or', etoiles: 3 }, [faite.id]: { e: 'sable' } }))
      db.prepare(`INSERT INTO puits_parties (id, profile_id, corde, enigme, origine, palier, graine, gestes, commencee_le) VALUES ('partie-d-avant', ?, ?, ?, 'atelier', 0, 7, ?, ?)`).run(
        id, JSON.stringify({ id: ancienDeLEnRoute }), ancienDeLEnRoute, JSON.stringify([{ coup: { souffle: true }, indice: true }]), Date.now(),
      )
    })
    const lireLesComptes = () => enBase(banc, db => JSON.parse((db.prepare(`SELECT comptes FROM puits_comptes WHERE profile_id = (SELECT id FROM profiles WHERE login = 'lea')`).get() as { comptes: string }).comptes))
    const page = (await (await fetch(`${banc.url}/api/puits`, { headers: { Cookie: lea } })).json()) as PageDuPuits
    // Son or se lit sous le nom que la page connaît à la devinette, la meilleure des deux lignes ; l'ancien nom ne part pas.
    assert.deepEqual(page.faites[nomAuTelephone(faite)], { e: 'or', etoiles: 3 })
    assert.ok(!(ancienDeLaFaite in page.faites) && !(faite.id in page.faites))
    // Son rattrapage l'a comptée : sous l'ancien nom, elle passait pour retirée du catalogue.
    assert.equal(lireLesComptes().resolues, 1)
    // L'autre est en route, sous son nom d'aujourd'hui, et se reprend où elle en était.
    const enCours = page.enRoute.find(e => e.partie === 'partie-d-avant')
    assert.ok(enCours, 'la partie écrite sous l’ancien nom n’est plus en route')
    assert.deepEqual([enCours.enigme, enCours.titre, enCours.gestes], [nomAuTelephone(enRoute), enRoute.titre, 1])
    const reprise = await poster('/api/puits/parties', { partie: 'partie-d-avant' })
    assert.equal(reprise.status, 200)
    assert.equal((reprise.corps as PartieDuPuits).secret?.souffle?.deja, 1)
    const fin = await poster('/api/puits/parties/partie-d-avant/gestes', { depuis: 1, gestes: [{ coup: { repond: enRoute.solution } }] })
    assert.equal(fin.corps.fin?.issue, 'gagnee')
    // Le résumé se réécrit sous les noms neufs, l'or de la première gardé ; les comptes tiennent les deux.
    const faites = enBase(banc, db => JSON.parse((db.prepare(`SELECT faites FROM puits_profils WHERE profile_id = (SELECT id FROM profiles WHERE login = 'lea')`).get() as { faites: string }).faites))
    assert.deepEqual(Object.keys(faites).sort(), [faite.id, enRoute.id].sort())
    assert.deepEqual(faites[faite.id], { e: 'or', etoiles: 3 })
    assert.equal(lireLesComptes().resolues, 2)
    // Le QG compte la partie d'avant avec sa devinette, sous son rang dans le catalogue.
    const qg = (await (await fetch(`${banc.url}/api/admin/puits`, { headers: { Cookie: admin } })).json()) as { ecrites: { gagnee: number }[] }
    assert.equal(qg.ecrites[[...FICHES_OUVERTES, ...FICHES_A_SECRET].findIndex(f => f.id === enRoute.id)]!.gagnee, 1)
  } finally {
    NOMS_QUITTES.delete(empreinteDuNom(ancienDeLaFaite))
    NOMS_QUITTES.delete(empreinteDuNom(ancienDeLEnRoute))
    await banc.close()
  }
})
