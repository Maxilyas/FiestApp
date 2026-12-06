// Les fonds de carte du puits du Sphinx : quatre le 29 novembre 2026, puis, le 30, un par strate, peints — la Margelle
// (palier 10), le Calcaire (25), la Descente (50), la Nappe (100), le Labyrinthe (150), l'Obsidienne (250), le Magma
// (350), Sans fond (500) —, Les Profondeurs (650), dessinées de la profondeur même, et le Sanctuaire du Sphinx, à qui
// referme son livre. Leur règle pure, ce que le magasin des profils en lit (`puitsDuProfil`, posé ici à la main — le
// serveur le branche), le refus de les porter sans leur palier ou leur exploit, et la surprise : tant que le puits est
// scellé pour lui, rien ne les nomme ni ne les compte (`fondsMontres`) — sauf ceux qu'il a.
import { after, test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { ProfileStore } from '../src/auth/profiles'
import {
  EXPLOIT_DU_SANCTUAIRE,
  FONDS,
  FONDS_DU_PUITS,
  PALIERS_DES_FONDS_DU_PUITS,
  fondsMontres,
  fondsOuverts,
  type CeQuOuvreUnFond,
} from '../../shared/fonds'
import { compteDeLaCollection } from '../../shared/collection'
import { objetsDuStyle } from '../../shared/style'
import { EXPLOIT_DU_LIVRE, RIEN_DU_PUITS, type StatsDuPuits } from '../../shared/puits/gains'
import { STRATES_DES_PROFONDEURS, fondDesProfondeurs, strateDe, strateDeRang } from '../../shared/puits/strates'

ProfileStore.tirageEclat = () => false

const dossiers: string[] = []
after(() => {
  for (const d of dossiers) rmSync(d, { recursive: true, force: true })
})

const AUX_PALIERS = ['margelle', 'calcaire', 'descente', 'nappe', 'labyrinthe', 'obsidienne', 'magma', 'sans-fond', 'profondeurs'] as const
const CLES = [...AUX_PALIERS, 'sanctuaire'] as const
// Le catalogue que montre un puits ouvert : tous les fonds, moins celui de l'Invasion, qu'aucun profil de ces épreuves n'a.
const TOUS = FONDS.filter(f => !f.invasion).length
const DU_PUITS = new Set<string>(CLES)
const stats = (profondeur: number): StatsDuPuits => ({ ...RIEN_DU_PUITS, profondeur })
const rien: CeQuOuvreUnFond = { niveau: 1, jour: { joues: 0, victoires: 0 }, recompenses: new Map() }
const leLivre: CeQuOuvreUnFond = { ...rien, recompenses: new Map([[EXPLOIT_DU_SANCTUAIRE, 1]]) }

async function unProfil() {
  const d = mkdtempSync(path.join(tmpdir(), 'quizz-puits-fonds-'))
  dossiers.push(d)
  const profils = new ProfileStore(`file:${path.join(d, 'profils.db')}`)
  await profils.init()
  const { profile } = await profils.register({ login: 'lea', password: 'motdepasse1', name: 'Léa', avatar: '🦊' })
  return { profils, id: profile.id }
}

test('chaque fond du puits s’ouvre à son palier, et pas un palier avant — un par strate, de la deuxième à la neuvième', () => {
  assert.deepEqual(FONDS_DU_PUITS.map(f => f.key), [...CLES])
  assert.deepEqual(
    AUX_PALIERS.map(c => PALIERS_DES_FONDS_DU_PUITS[c]),
    [10, 25, 50, 100, 150, 250, 350, 500, 650],
  )
  // Chacun à l'entrée d'une strate, sauf la Margelle, le premier cadeau du premier soir — et chaque strate, de la
  // deuxième à la neuvième, la première sans nom, a le sien.
  for (const c of AUX_PALIERS.slice(1)) assert.equal(strateDe(PALIERS_DES_FONDS_DU_PUITS[c]).debut, PALIERS_DES_FONDS_DU_PUITS[c], `${c} à l’entrée d’une strate`)
  assert.deepEqual(
    AUX_PALIERS.slice(1).map(c => strateDe(PALIERS_DES_FONDS_DU_PUITS[c]).rang),
    [2, 3, 4, 5, 6, 7, 8, 9],
  )
  assert.equal(strateDeRang(9).nom, 'La 9ᵉ strate', 'Les Profondeurs : la première strate sans nom')
  for (const f of FONDS_DU_PUITS.filter(x => x.puits && 'palier' in x.puits)) {
    const palier = (f.puits as { palier: number }).palier
    assert.equal(f.regle, `le palier ${palier} du puits du Sphinx`, f.key)
    assert.ok(fondsOuverts({ ...rien, puits: palier }).includes(f.key), `${f.key} ouvert au palier ${palier}`)
    assert.ok(!fondsOuverts({ ...rien, puits: palier - 1 }).includes(f.key), `${f.key} pas au palier ${palier - 1}`)
  }
  assert.deepEqual(fondsOuverts({ ...rien, puits: 50 }), ['margelle', 'calcaire', 'descente'])
  assert.deepEqual(fondsOuverts({ ...rien, puits: 100_000 }), [...AUX_PALIERS], 'aucune profondeur n’ouvre le Sanctuaire')
  // Ni le niveau, ni les maîtres, ni un coffre, ni un achat ne les donnent, et sans profondeur dite, aucun.
  const autres = fondsOuverts({ ...rien, niveau: 100, jour: { joues: 999, victoires: 999 }, maitres: 12, tresors: new Set(CLES.map(c => `fond:${c}`)), achetes: new Set(CLES) })
  assert.deepEqual(autres.filter(c => DU_PUITS.has(c)), [])
})

test('le Sanctuaire du Sphinx s’ouvre au Livre refermé, et à lui seul', () => {
  assert.equal(EXPLOIT_DU_SANCTUAIRE, EXPLOIT_DU_LIVRE, 'la clé recopiée dans shared/fonds.ts est celle de l’exploit')
  const sanctuaire = FONDS.find(f => f.key === 'sanctuaire')!
  assert.deepEqual(sanctuaire.puits, { exploit: EXPLOIT_DU_LIVRE })
  assert.deepEqual(fondsOuverts(leLivre), ['sanctuaire'])
  assert.ok(!fondsOuverts({ ...rien, recompenses: new Map([[EXPLOIT_DU_SANCTUAIRE, 0]]) }).includes('sanctuaire'))
  // Les autres exploits du puits n'y font rien.
  assert.ok(!fondsOuverts({ ...rien, recompenses: new Map([['hf:sans-filet', 1], ['hf:premier-regard', 1]]) }).includes('sanctuaire'))
})

test('Les Profondeurs se dessinent de la profondeur : les dernières strates traversées en anneaux, la sienne au fond', () => {
  const a650 = fondDesProfondeurs(650)
  assert.ok(!/NaN|undefined/.test(a650), a650)
  assert.match(a650, /^radial-gradient\(.+\), radial-gradient\(150% 115% at 50% 106%, .+\)$/)
  // Neuf anneaux, huit filets d'or entre eux, à l'or du décor des fonds (`design.test.ts`).
  assert.equal((a650.match(/rgba\(var\(--fond-or-rgb\), 0\.32\)/g) ?? []).length, STRATES_DES_PROFONDEURS - 1)
  assert.doesNotMatch(a650, /217, 181, 106/)
  // Plus bas, il change : une strate de plus, et la lueur de la sienne au pied.
  assert.notEqual(fondDesProfondeurs(800), a650)
  assert.equal(fondDesProfondeurs(700), a650, 'dans la même strate, le même fond')
  // Une seule bande sur la margelle, et rien qui casse très bas.
  assert.ok(!/--fond-or-rgb/.test(fondDesProfondeurs(0)))
  assert.ok(!/NaN|undefined/.test(fondDesProfondeurs(1_000_000)))
  // La feuille en garde celui du palier qui l'ouvre, pour les vignettes qui ne savent pas la profondeur.
  const css = readFileSync(new URL('../../client/src/styles.css', import.meta.url), 'utf8')
  const regle = /\.carte-fond\.fond-profondeurs \{[^}]*background: var\(--profondeurs, ([^;]+)\);/.exec(css)
  assert.ok(regle, 'la règle des Profondeurs lit --profondeurs')
  assert.equal(regle![1]!.replace(/\s+/g, ' ').trim(), fondDesProfondeurs(PALIERS_DES_FONDS_DU_PUITS.profondeurs))
  // La carte la pose de la profondeur du joueur.
  const carte = readFileSync(new URL('../../client/src/components/CarteJoueur.tsx', import.meta.url), 'utf8')
  assert.match(carte, /'--profondeurs': fondDesProfondeurs\(/)
})

test('le magasin des profils lit la profondeur du puits ; un fond du puits ne se porte pas sans son palier, et se porte avec', async () => {
  const { profils, id } = await unProfil()
  try {
    const lire = async () => profils.fondsOuvertsDe((await profils.byId(id))!, { joues: 0, victoires: 0 }, 0)
    assert.deepEqual(await lire(), [], 'aucun crochet : pas de puits ici')
    profils.puitsOuvert = () => true
    profils.puitsDuProfil = () => ({ stats: stats(49), confettis: 0 })
    assert.deepEqual(await lire(), ['margelle', 'calcaire'])
    profils.puitsDuProfil = () => ({ stats: stats(50), confettis: 0 })
    assert.deepEqual(await lire(), ['margelle', 'calcaire', 'descente'])

    // Un palier de moins que le sien : refusé, en clair ; au palier : porté.
    profils.puitsDuProfil = () => ({ stats: stats(249), confettis: 0 })
    await assert.rejects(profils.update(id, { fond: 'obsidienne' }), /se gagne d’abord : le palier 250 du puits du Sphinx/)
    profils.puitsDuProfil = () => ({ stats: stats(250), confettis: 0 })
    await profils.update(id, { fond: 'obsidienne' })
    assert.equal((await profils.toDetail((await profils.byId(id))!)).fond, 'obsidienne')
    // Il n'est qu'à sa profondeur : une profondeur qui s'efface reprend le fond, comme un titre (`fondPorte`).
    profils.puitsDuProfil = () => null
    assert.equal((await profils.toDetail((await profils.byId(id))!)).fond, null)

    // Le Sanctuaire : refusé sans l'exploit, quelle que soit la profondeur ; porté une fois Le Livre refermé rangé.
    profils.puitsDuProfil = () => ({ stats: stats(10_000), confettis: 0 })
    await assert.rejects(profils.update(id, { fond: 'sanctuaire' }), /se gagne d’abord : Le Livre refermé, au puits du Sphinx/)
    await profils.ranger(id, '#puits:essai', [EXPLOIT_DU_LIVRE])
    await profils.update(id, { fond: 'sanctuaire' })
    assert.equal((await profils.toDetail((await profils.byId(id))!)).fond, 'sanctuaire')
    // Un exploit rangé ne se reprend pas : sans profondeur, il reste à lui.
    profils.puitsDuProfil = () => null
    assert.equal((await profils.toDetail((await profils.byId(id))!)).fond, 'sanctuaire')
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
    assert.equal(fondsMontres(d.fonds, d.puitsMontre).length, TOUS - CLES.length)
    assert.deepEqual(objetsDuStyle('fonds', d as never).map(o => o.cle).filter(c => DU_PUITS.has(c)), [])
    assert.equal((await compte()).total, TOUS - CLES.length)
    // Le refus ne dit pas la règle d'un fond que personne ne devrait connaître.
    await assert.rejects(profils.update(id, { fond: 'sans-fond' }), /Ce fond de carte n’existe pas/)
    await assert.rejects(profils.update(id, { fond: 'sanctuaire' }), /Ce fond de carte n’existe pas/)

    // Scellé, personne n'y a rien fait : une surprise.
    profils.puitsOuvert = () => false
    profils.puitsDuProfil = () => null
    d = await detail()
    assert.equal(d.puitsMontre, false)
    assert.equal((await compte()).total, TOUS - CLES.length)
    await assert.rejects(profils.update(id, { fond: 'margelle' }), /n’existe pas/)

    // Le puits ouvert : tous se montrent et se comptent, à gagner.
    profils.puitsOuvert = () => true
    d = await detail()
    assert.equal(d.puitsMontre, true)
    assert.deepEqual(d.fonds, [])
    assert.equal((await compte()).total, TOUS)
    const objets = objetsDuStyle('fonds', d as never)
    assert.deepEqual(objets.filter(o => DU_PUITS.has(o.cle)).map(o => [o.cle, o.aLui, o.etape.lieu, o.court]), [
      ['margelle', false, 'puits', 'palier 10'],
      ['calcaire', false, 'puits', 'palier 25'],
      ['descente', false, 'puits', 'palier 50'],
      ['nappe', false, 'puits', 'palier 100'],
      ['labyrinthe', false, 'puits', 'palier 150'],
      ['obsidienne', false, 'puits', 'palier 250'],
      ['magma', false, 'puits', 'palier 350'],
      ['sans-fond', false, 'puits', 'palier 500'],
      ['profondeurs', false, 'puits', 'palier 650'],
      ['sanctuaire', false, 'puits', 'exploit'],
    ])
    const sanctuaire = objets.find(o => o.cle === 'sanctuaire')!
    assert.equal(sanctuaire.etape.titre, 'Au puits du Sphinx : Le Livre refermé')
    assert.match(sanctuaire.etape.regle, /énigmes écrites/)
    await assert.rejects(profils.update(id, { fond: 'margelle' }), /se gagne d’abord : le palier 10 du puits du Sphinx/)

    // Scellé de nouveau, mais il y a descendu : il les voit, et ceux qu'il a se comptent.
    profils.puitsOuvert = () => false
    profils.puitsDuProfil = () => ({ stats: stats(10), confettis: 0 })
    d = await detail()
    assert.equal(d.puitsMontre, true)
    assert.deepEqual(d.fonds, ['margelle'])
    assert.deepEqual(await compte(), { partie: 'fonds', acquis: 1, total: TOUS })
  } finally {
    profils.close()
  }
})

test('le catalogue montré : un fond du puits qu’il possède se montre toujours', () => {
  assert.equal(fondsMontres([], false).length, TOUS - CLES.length)
  assert.equal(fondsMontres(undefined, undefined).length, TOUS - CLES.length)
  assert.equal(fondsMontres([], true).length, TOUS)
  assert.deepEqual(fondsMontres(['descente', 'sanctuaire'], false).filter(f => f.puits !== undefined).map(f => f.key), ['descente', 'sanctuaire'])
  // Les autres fonds ne dépendent jamais du puits.
  assert.ok(fondsMontres([], false).every(f => f.puits === undefined))
})

test('la feuille de style peint chaque fond du puits sous son empreinte, son voile compris, et ne dessine plus les anciens', () => {
  const css = readFileSync(new URL('../../client/src/styles.css', import.meta.url), 'utf8')
  const peints = CLES.filter(c => c !== 'profondeurs')
  const bloc = css.slice(css.indexOf('Décors peints : écrit par'), css.indexOf('Fin des décors peints'))
  // La liste des fonds peints : les sélecteurs qui posent l'image sur la carte.
  const debutDeLaListe = css.indexOf('.carte-fond.fond-triomphe,\n')
  const liste = css.slice(debutDeLaListe, css.indexOf('background: var(--fond-peint)', debutDeLaListe))
  for (const cle of peints) {
    assert.match(bloc, new RegExp(`\\.carte-fond\\.fond-${cle} \\{ --fond-peint: url\\(/decors/fond-${cle}-720\\.[0-9a-f]{10}\\.webp\\); \\}`), `${cle} : son image livrée`)
    assert.match(liste, new RegExp(`\\.carte-fond\\.fond-${cle}[,\\s]`), `${cle} : dans la liste des fonds peints`)
    assert.match(css, new RegExp(`\\.carte-fond\\.fond-${cle} \\{ background-color: #[0-9a-f]{6}; \\}`), `${cle} : sa couleur d’attente`)
    assert.match(css, new RegExp(`\\.carte-fond\\.fond-${cle}::before[^{]*\\{\\s*background: linear-gradient\\(180deg`), `${cle} : son voile`)
  }
  // Le bloc dessiné en CSS du 29 novembre est parti avec ses dessins.
  assert.ok(!css.includes('Les quatre fonds du puits du Sphinx'), 'plus de bloc dessiné')
  assert.ok(!/\.fond-margelle::after|\.fond-labyrinthe::after|\.fond-sans-fond::after|\.fond-descente::after/.test(css), 'plus de calque dessiné')
  // Les Profondeurs : dessinées, sans image ni animation, leur voile comme les autres.
  const regles = [...css.matchAll(/\.fond-profondeurs[^{]*\{([^}]*)\}/g)].map(m => m[1]!)
  assert.ok(regles.length >= 2, 'son décor et son voile')
  for (const corps of regles) assert.doesNotMatch(corps, /url\(|animation|transition/)
})
