// Les deux thèmes du puits du Sphinx (le 29 novembre 2026) : Le Papyrus au palier 100, La Nuit du Sphinx au palier 250 —
// à l'entrée de la Nappe et de l'Obsidienne depuis le 30 novembre 2026 (40 et 80 avant).
// Leur règle pure (`themeGagne`), ce que le magasin des profils en lit (`puitsDuProfil`, posé ici à la main — le serveur le
// branche), le refus de les porter ou de les acheter sans leur palier, et la surprise : tant que le puits est scellé pour
// lui, rien ne les nomme ni ne les compte (`themesMontres`) — sauf ceux qu'il a.
import { after, test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { ProfileStore } from '../src/auth/profiles'
import {
  PALIERS_DES_THEMES_DU_PUITS,
  THEMES,
  THEMES_DU_PUITS,
  ceQueDonnentLesConfettis,
  enBoutique,
  prixDe,
  theme,
  themeGagne,
  themesMontres,
  type CeQuOuvreUnTheme,
} from '../../shared/themes'
import { themesEnRayon } from '../../shared/rayons'
import { prixDeLEnvie } from '../../shared/envie'
import { compteDeLaCollection } from '../../shared/collection'
import { RIEN_DU_PUITS, type StatsDuPuits } from '../../shared/puits/gains'
import { strateDe } from '../../shared/puits/strates'

ProfileStore.tirageEclat = () => false

const dossiers: string[] = []
after(() => {
  for (const d of dossiers) rmSync(d, { recursive: true, force: true })
})

const CLES = ['papyrus', 'nuitdusphinx'] as const
// Le catalogue que montre un puits ouvert : tous les thèmes, moins celui de l'Invasion, qu'aucun profil de ces épreuves n'a.
const TOUS = THEMES.filter(t => !t.invasion).length
const stats = (profondeur: number): StatsDuPuits => ({ ...RIEN_DU_PUITS, profondeur })
const rien: CeQuOuvreUnTheme = { maitres: 0, recompenses: new Map() }

async function unProfil() {
  const d = mkdtempSync(path.join(tmpdir(), 'quizz-puits-themes-'))
  dossiers.push(d)
  const profils = new ProfileStore(`file:${path.join(d, 'profils.db')}`)
  await profils.init()
  const { profile } = await profils.register({ login: 'lea', password: 'motdepasse1', name: 'Léa', avatar: '🦊' })
  return { profils, id: profile.id }
}

test('chaque thème du puits s’ouvre à son palier, et pas un palier avant', () => {
  assert.deepEqual(THEMES_DU_PUITS.map(t => t.key), [...CLES])
  assert.deepEqual(CLES.map(c => PALIERS_DES_THEMES_DU_PUITS[c]), [100, 250])
  for (const c of CLES) assert.equal(strateDe(PALIERS_DES_THEMES_DU_PUITS[c]).debut, PALIERS_DES_THEMES_DU_PUITS[c], `${c} à l’entrée d’une strate`)
  for (const t of THEMES_DU_PUITS) {
    const palier = (t.gagne!.par as { puits: number }).puits
    assert.equal(t.rarete, 'legendaire', t.key)
    assert.equal(t.gagne!.regle, `le palier ${palier} du puits du Sphinx`, t.key)
    assert.deepEqual(t.gagne!.ou, { nom: 'Le puits du Sphinx', lien: '/puits' }, t.key)
    assert.ok(themeGagne(t, { ...rien, puits: palier }), `${t.key} ouvert au palier ${palier}`)
    assert.ok(!themeGagne(t, { ...rien, puits: palier - 1 }), `${t.key} pas au palier ${palier - 1}`)
    // Ni les maîtres, ni les trophées ne l'ouvrent, et sans profondeur dite, aucun.
    assert.ok(!themeGagne(t, { maitres: 12, recompenses: new Map([['hf:laurier', 99], ['hf:alpiniste:3', 1]]) }), t.key)
  }
  assert.equal(themeGagne(theme('papyrus')!, { ...rien, puits: 249 }), true)
  assert.equal(themeGagne(theme('nuitdusphinx')!, { ...rien, puits: 249 }), false)
  // Relever un palier reprendrait le thème à qui le porte : un thème gagné se relit à chaque lecture, sans rien retenir.
  assert.equal(themeGagne(theme('nuitdusphinx')!, { ...rien, puits: 250 }), true)
  assert.equal(themeGagne({ ...theme('nuitdusphinx')!, gagne: { ...theme('nuitdusphinx')!.gagne!, par: { puits: 251 } } }, { ...rien, puits: 250 }), false)
})

test('jamais en boutique, jamais achetable, jamais à l’envie', () => {
  for (const t of THEMES_DU_PUITS) {
    assert.equal(enBoutique(t, '2026-03-15'), false, t.key)
    assert.equal(prixDeLEnvie({ sorte: 'theme', cle: t.key }), null, t.key)
    assert.ok(!themesEnRayon([], '2026-03-15').some(x => x.key === t.key), t.key)
    assert.ok(prixDe(t) > 0)
  }
  const ceux = ceQueDonnentLesConfettis(['velours', 'ivoire'], 1_000_000, '2026-03-15')
  assert.equal(ceux.vise, null, 'même riche, rien à viser parmi ceux du puits')
})

test('le magasin lit la profondeur : porté à son palier, refusé avant, repris quand la profondeur s’efface', async () => {
  const { profils, id } = await unProfil()
  try {
    const possedes = async () => (await profils.boutiqueDe((await profils.byId(id))!, '2026-03-15')).possedes
    assert.ok(!(await possedes()).includes('papyrus'), 'aucun crochet : pas de puits ici')
    profils.puitsOuvert = () => true
    profils.puitsDuProfil = () => ({ stats: stats(99), confettis: 0 })
    assert.ok(!(await possedes()).includes('papyrus'))
    await assert.rejects(profils.update(id, { theme: 'papyrus' }), /se gagne avec le palier 100 du puits du Sphinx/)
    profils.puitsDuProfil = () => ({ stats: stats(100), confettis: 0 })
    assert.ok((await possedes()).includes('papyrus'))
    assert.ok(!(await possedes()).includes('nuitdusphinx'))
    await profils.update(id, { theme: 'papyrus' })
    assert.equal((await profils.byId(id))!.theme, 'papyrus')
    await profils.update(id, { plaque: 'papyrus' })
    await assert.rejects(profils.update(id, { theme: 'nuitdusphinx' }), /se gagne avec le palier 250 du puits du Sphinx/)
    profils.puitsDuProfil = () => ({ stats: stats(250), confettis: 0 })
    await profils.update(id, { theme: 'nuitdusphinx' })
    assert.deepEqual((await possedes()).filter(k => (CLES as readonly string[]).includes(k)), [...CLES])
    // Il n'est qu'à sa profondeur : elle s'efface, il n'est plus à lui.
    profils.puitsDuProfil = () => null
    assert.deepEqual((await possedes()).filter(k => (CLES as readonly string[]).includes(k)), [])
    // Et il ne s'achète pas : le refus dit qu'il se gagne.
    await assert.rejects(profils.acheterTheme(id, 'papyrus', '2026-03-15'), /ne se vend pas/)
  } finally {
    profils.close()
  }
})

test('scellé pour lui, le puits ne se nomme pas : ni le refus, ni la liste, ni le compte de la collection', async () => {
  const { profils, id } = await unProfil()
  try {
    // Ce que la page lit : son détail, et sa boutique que la route y joint (`boutiqueDe`).
    const detail = async () => {
      const p = (await profils.byId(id))!
      return { ...(await profils.toDetail(p)), boutique: await profils.boutiqueDe(p, '2026-03-15') }
    }
    const compte = async () => compteDeLaCollection((await detail()) as never).familles.find(f => f.famille === 'style')!.parties.find(p => p.partie === 'themes')!

    // Pas de puits (la production) : rien du puits, et le compte de tous n'a pas bougé.
    let d = await detail()
    assert.equal(d.puitsMontre, false)
    assert.equal(themesMontres(d.boutique!.possedes, d.puitsMontre).length, TOUS - 2)
    assert.equal((await compte()).total, TOUS - 2)
    // Le refus ne dit pas la règle d'un thème que personne ne devrait connaître.
    await assert.rejects(profils.update(id, { theme: 'papyrus' }), /Ce thème n’existe pas/)
    await assert.rejects(profils.update(id, { plaque: 'nuitdusphinx' }), /n’existe pas/)

    // Scellé, personne n'y a rien fait : une surprise.
    profils.puitsOuvert = () => false
    profils.puitsDuProfil = () => null
    d = await detail()
    assert.equal(d.puitsMontre, false)
    assert.equal((await compte()).total, TOUS - 2)
    await assert.rejects(profils.update(id, { theme: 'nuitdusphinx' }), /Ce thème n’existe pas/)

    // Le puits ouvert : les deux se montrent et se comptent, à gagner — et leur lieu mène au puits.
    profils.puitsOuvert = () => true
    d = await detail()
    assert.equal(d.puitsMontre, true)
    assert.equal((await compte()).total, TOUS)
    assert.deepEqual(themesMontres(d.boutique!.possedes, d.puitsMontre).filter(t => THEMES_DU_PUITS.includes(t)).map(t => t.gagne!.ou.lien), ['/puits', '/puits'])
    await assert.rejects(profils.update(id, { theme: 'papyrus' }), /se gagne avec le palier 100 du puits du Sphinx/)

    // Scellé de nouveau, mais il y a descendu : il les voit, et ceux qu'il a se comptent.
    profils.puitsOuvert = () => false
    profils.puitsDuProfil = () => ({ stats: stats(100), confettis: 0 })
    d = await detail()
    assert.equal(d.puitsMontre, true)
    assert.ok(d.boutique!.possedes.includes('papyrus'))
    assert.equal((await compte()).total, TOUS)
  } finally {
    profils.close()
  }
})

test('le catalogue montré : un thème du puits qu’il possède se montre toujours', () => {
  assert.equal(themesMontres([], false).length, TOUS - 2)
  assert.equal(themesMontres(undefined, undefined).length, TOUS - 2)
  assert.equal(themesMontres([], true).length, TOUS)
  assert.deepEqual(themesMontres(['papyrus'], false).filter(t => THEMES_DU_PUITS.includes(t)).map(t => t.key), ['papyrus'])
  // Les autres thèmes ne dépendent jamais du puits.
  assert.ok(themesMontres([], false).every(t => !THEMES_DU_PUITS.includes(t)))
})

test('chaque thème du puits a sa feuille, sans image ni police venue d’ailleurs', () => {
  for (const cle of CLES) {
    const css = readFileSync(new URL(`../../client/src/themes/${cle}.css`, import.meta.url), 'utf8')
    assert.match(css, new RegExp(`:root\\[data-theme='${cle}'\\] \\{`), cle)
    assert.doesNotMatch(css.replace(/url\("data:[^"]*"\)/g, ''), /url\((?!['"]?\/fonts\/themes\/)/, `${cle} : aucune image externe`)
  }
})
