// Les quatre fonds de carte du puits du Sphinx (le 29 novembre 2026) : la Margelle (palier 10), la Descente (50), le
// Labyrinthe (150), Sans fond (500) — à l'entrée d'une strate depuis le 30 novembre 2026, sauf la Margelle. Leur règle pure, ce que le magasin des profils en lit (`puitsDuProfil`, posé ici à la
// main — le serveur le branche), le refus de les porter sans leur palier, et la surprise : tant que le puits est scellé
// pour lui, rien ne les nomme ni ne les compte (`fondsMontres`) — sauf ceux qu'il a.
import { after, test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { ProfileStore } from '../src/auth/profiles'
import { FONDS, FONDS_DU_PUITS, PALIERS_DES_FONDS_DU_PUITS, fondsMontres, fondsOuverts, type CeQuOuvreUnFond } from '../../shared/fonds'
import { compteDeLaCollection } from '../../shared/collection'
import { objetsDuStyle } from '../../shared/style'
import { RIEN_DU_PUITS, type StatsDuPuits } from '../../shared/puits/gains'
import { strateDe } from '../../shared/puits/strates'

ProfileStore.tirageEclat = () => false

const dossiers: string[] = []
after(() => {
  for (const d of dossiers) rmSync(d, { recursive: true, force: true })
})

const CLES = ['margelle', 'descente', 'labyrinthe', 'sans-fond'] as const
const stats = (profondeur: number): StatsDuPuits => ({ ...RIEN_DU_PUITS, profondeur })
const rien: CeQuOuvreUnFond = { niveau: 1, jour: { joues: 0, victoires: 0 }, recompenses: new Map() }

async function unProfil() {
  const d = mkdtempSync(path.join(tmpdir(), 'quizz-puits-fonds-'))
  dossiers.push(d)
  const profils = new ProfileStore(`file:${path.join(d, 'profils.db')}`)
  await profils.init()
  const { profile } = await profils.register({ login: 'lea', password: 'motdepasse1', name: 'Léa', avatar: '🦊' })
  return { profils, id: profile.id }
}

test('chaque fond du puits s’ouvre à son palier, et pas un palier avant', () => {
  assert.deepEqual(FONDS_DU_PUITS.map(f => f.key), [...CLES])
  assert.deepEqual(CLES.map(c => PALIERS_DES_FONDS_DU_PUITS[c]), [10, 50, 150, 500])
  // Chacun à l'entrée d'une strate, sauf la Margelle, le premier cadeau du premier soir.
  for (const c of CLES.slice(1)) assert.equal(strateDe(PALIERS_DES_FONDS_DU_PUITS[c]).debut, PALIERS_DES_FONDS_DU_PUITS[c], `${c} à l’entrée d’une strate`)
  for (const f of FONDS_DU_PUITS) {
    const palier = f.puits!
    assert.equal(f.regle, `le palier ${palier} du puits du Sphinx`, f.key)
    assert.ok(fondsOuverts({ ...rien, puits: palier }).includes(f.key as never), `${f.key} ouvert au palier ${palier}`)
    assert.ok(!fondsOuverts({ ...rien, puits: palier - 1 }).includes(f.key as never), `${f.key} pas au palier ${palier - 1}`)
  }
  assert.deepEqual(fondsOuverts({ ...rien, puits: 50 }), ['margelle', 'descente'])
  assert.deepEqual(fondsOuverts({ ...rien, puits: 1000 }), [...CLES])
  // Ni le niveau, ni les maîtres, ni un coffre ne les donnent, et sans profondeur dite, aucun.
  const autres = fondsOuverts({ ...rien, niveau: 100, jour: { joues: 999, victoires: 999 }, maitres: 12, tresors: new Set(CLES.map(c => `fond:${c}`)), achetes: new Set(CLES) })
  assert.deepEqual(autres.filter(c => (CLES as readonly string[]).includes(c)), [])
})

test('le magasin des profils lit la profondeur du puits ; un fond du puits ne se porte pas sans son palier, et se porte avec', async () => {
  const { profils, id } = await unProfil()
  try {
    const lire = async () => profils.fondsOuvertsDe((await profils.byId(id))!, { joues: 0, victoires: 0 }, 0)
    assert.deepEqual(await lire(), [], 'aucun crochet : pas de puits ici')
    profils.puitsOuvert = () => true
    profils.puitsDuProfil = () => ({ stats: stats(49), confettis: 0 })
    assert.deepEqual(await lire(), ['margelle'])
    profils.puitsDuProfil = () => ({ stats: stats(50), confettis: 0 })
    assert.deepEqual(await lire(), ['margelle', 'descente'])

    // Un palier de moins que le sien : refusé, en clair ; au palier : porté.
    profils.puitsDuProfil = () => ({ stats: stats(149), confettis: 0 })
    await assert.rejects(profils.update(id, { fond: 'labyrinthe' }), /se gagne d’abord : le palier 150 du puits du Sphinx/)
    profils.puitsDuProfil = () => ({ stats: stats(150), confettis: 0 })
    await profils.update(id, { fond: 'labyrinthe' })
    assert.equal((await profils.toDetail((await profils.byId(id))!)).fond, 'labyrinthe')
    // Il n'est qu'à sa profondeur : une profondeur qui s'efface reprend le fond, comme un titre (`fondPorte`).
    profils.puitsDuProfil = () => null
    assert.equal((await profils.toDetail((await profils.byId(id))!)).fond, null)
  } finally {
    profils.close()
  }
})

test('scellé pour lui, le puits ne se nomme pas : ni le refus, ni la liste, ni le compte de la collection', async () => {
  const { profils, id } = await unProfil()
  try {
    const detail = async () => profils.toDetail((await profils.byId(id))!)
    const compte = async () => compteDeLaCollection((await detail()) as never).familles.find(f => f.famille === 'style')!.parties.find(p => p.partie === 'fonds')!

    // Pas de puits (la production) : rien du puits.
    let d = await detail()
    assert.equal(d.puitsMontre, false)
    assert.equal(fondsMontres(d.fonds, d.puitsMontre).length, FONDS.length - 4)
    assert.deepEqual(objetsDuStyle('fonds', d as never).map(o => o.cle).filter(c => (CLES as readonly string[]).includes(c)), [])
    assert.equal((await compte()).total, FONDS.length - 4)
    // Le refus ne dit pas la règle d'un fond que personne ne devrait connaître.
    await assert.rejects(profils.update(id, { fond: 'sans-fond' }), /Ce fond de carte n’existe pas/)

    // Scellé, personne n'y a rien fait : une surprise.
    profils.puitsOuvert = () => false
    profils.puitsDuProfil = () => null
    d = await detail()
    assert.equal(d.puitsMontre, false)
    assert.equal((await compte()).total, FONDS.length - 4)
    await assert.rejects(profils.update(id, { fond: 'margelle' }), /n’existe pas/)

    // Le puits ouvert : les quatre se montrent et se comptent, à gagner.
    profils.puitsOuvert = () => true
    d = await detail()
    assert.equal(d.puitsMontre, true)
    assert.deepEqual(d.fonds, [])
    assert.equal((await compte()).total, FONDS.length)
    const objets = objetsDuStyle('fonds', d as never)
    assert.deepEqual(objets.filter(o => (CLES as readonly string[]).includes(o.cle)).map(o => [o.cle, o.aLui, o.etape.lieu, o.court]), [
      ['margelle', false, 'puits', 'palier 10'],
      ['descente', false, 'puits', 'palier 50'],
      ['labyrinthe', false, 'puits', 'palier 150'],
      ['sans-fond', false, 'puits', 'palier 500'],
    ])
    await assert.rejects(profils.update(id, { fond: 'margelle' }), /se gagne d’abord : le palier 10 du puits du Sphinx/)

    // Scellé de nouveau, mais il y a descendu : il les voit, et ceux qu'il a se comptent.
    profils.puitsOuvert = () => false
    profils.puitsDuProfil = () => ({ stats: stats(10), confettis: 0 })
    d = await detail()
    assert.equal(d.puitsMontre, true)
    assert.deepEqual(d.fonds, ['margelle'])
    assert.deepEqual(await compte(), { partie: 'fonds', acquis: 1, total: FONDS.length })
  } finally {
    profils.close()
  }
})

test('le catalogue montré : un fond du puits qu’il possède se montre toujours', () => {
  assert.equal(fondsMontres([], false).length, FONDS.length - 4)
  assert.equal(fondsMontres(undefined, undefined).length, FONDS.length - 4)
  assert.equal(fondsMontres([], true).length, FONDS.length)
  assert.deepEqual(fondsMontres(['descente'], false).filter(f => f.puits !== undefined).map(f => f.key), ['descente'])
  // Les autres fonds ne dépendent jamais du puits.
  assert.ok(fondsMontres([], false).every(f => f.puits === undefined))
})

test('la feuille de style a une règle pour chaque fond du puits, sans or en dur ni animation', () => {
  const css = readFileSync(new URL('../../client/src/styles.css', import.meta.url), 'utf8')
  for (const cle of CLES) {
    assert.match(css, new RegExp(`\\.carte-fond\\.fond-${cle} \\{[^}]*background:`), `fond ${cle} : son décor`)
    assert.match(css, new RegExp(`\\.carte-fond\\.fond-${cle}::(before|after) \\{`), `fond ${cle} : un calque`)
  }
  const bloc = css.slice(css.indexOf('Les quatre fonds du puits du Sphinx'), css.indexOf('Une saison, au quiz du jour'))
  assert.ok(bloc.length > 500, 'le bloc des fonds du puits est lu')
  const sansImages = bloc.replace(/\/\*[\s\S]*?\*\//g, '').replace(/url\("data:[^"]*"\)/g, '')
  assert.doesNotMatch(sansImages, /#d9b56a|217,\s*181,\s*106/i, 'l’or se lit dans --fond-or')
  assert.doesNotMatch(sansImages, /animation|@keyframes|transition/, 'rien ne bouge en boucle')
})
