// Les devinettes du puits : une réponse tapée, jugée comme au Sphinx de l'accueil — juste, brûlante sans coûter
// d'essai, ou fausse —, ce que le Sphinx souffle du mot, et rien de la réponse dans ce qui part au téléphone avant
// la fin. La devinette des épreuves est celle du Sphinx de Thèbes, que tout le monde connaît : elle ne gâche rien.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { etoilesDe, rejouer, verifier, type Geste } from '../../shared/puits/socle'
import { devinette, ficheDeDevinette, formeDe, SOUFFLES_DES_DEVINETTES } from '../src/core/secretsDuPuits/devinette'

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
  for (const coup of [null, 3, 'homme', {}, { repond: 4 }, { repond: '' }, { repond: '   ' }, { souffle: 'oui' }]) {
    const r = devinette.jouer(THEBES, devinette.depart(THEBES, 0), coup)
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
