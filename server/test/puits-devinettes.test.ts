// Les devinettes du puits : une réponse tapée, jugée comme au Sphinx de l'accueil — juste, brûlante sans coûter
// d'essai, ou fausse —, ce que le Sphinx souffle du mot, et rien de la réponse dans ce qui part au téléphone avant
// la fin. La devinette des épreuves est celle du Sphinx de Thèbes, que tout le monde connaît : elle ne gâche rien.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { etoilesDe, rejouer, verifier, type Geste } from '../../shared/puits/socle'
import { devinette, DEVINETTES, ficheDeDevinette, formeDe, SOUFFLES_DES_DEVINETTES } from '../src/core/secretsDuPuits/devinette'
import { cordesDuPalier, ficheDe } from '../src/core/puits'
import { FAMILLES_DES_DEVINETTES } from '../../shared/puits/secrets/devinette'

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

test('les cordes tirent la catégorie avant l’énigme : des centaines de devinettes ne tiennent pas chaque corde', () => {
  let devinettes = 0
  let cordes = 0
  for (let tirages = 0; tirages < 120; tirages++) {
    for (const palier of [0, 12, 30]) {
      for (const c of cordesDuPalier(`essai-${tirages}`, palier, tirages, {})) {
        cordes++
        if (ficheDe(c)?.moule === 'devinette') devinettes++
      }
    }
  }
  // Une catégorie parmi une vingtaine : à peu près une corde sur vingt, jamais la moitié comme au tirage parmi toutes les énigmes.
  assert.ok(devinettes > 0, 'aucune devinette ne tombe jamais')
  assert.ok(devinettes / cordes < 0.12, `${devinettes} devinettes sur ${cordes} cordes`)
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
