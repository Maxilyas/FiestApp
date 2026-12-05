// Les strates du puits (le choix du propriétaire du 29 novembre 2026 au soir) : de plus en plus épaisses — 25, 25, 50,
// 50, 100, 100, puis 150 sans fin —, nommées jusqu'au Magma puis par leur rang, purement visuelles. Leur règle pure
// (`shared/puits/strates.ts`), puis ce que la margelle, l'écran de fin et la carte d'un joueur en montrent, rendus dans
// Node. Ce qui tient à l'écran — la margelle qui ne défile pas — se mesure à `rendu-puits.ts`.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import type { CarteDeJoueur } from '../../shared/carte'
import { EPAISSEURS_DES_STRATES, EPAISSEUR_DES_STRATES_SUIVANTES, REPLIQUE_D_UNE_STRATE_MAX, carotteDe, strateDe, strateDeRang, strateFranchie } from '../../shared/puits/strates'

// Le client compile son JSX pour un `React` global : posé avant tout import d'un composant.
Object.assign(globalThis, { React })
const url = (fichier: string) => new URL(`../../client/src/${fichier}`, import.meta.url).href
const source = (fichier: string) => readFileSync(new URL(`../../client/src/${fichier}`, import.meta.url), 'utf8')

test('les strates : de plus en plus épaisses, nommées jusqu’au Magma, puis par leur rang, sans fin', () => {
  assert.deepEqual(EPAISSEURS_DES_STRATES, [25, 25, 50, 50, 100, 100])
  assert.equal(EPAISSEUR_DES_STRATES_SUIVANTES, 150)
  const attendu: [number, number, string][] = [
    [0, 1, 'Le Sable'],
    [24, 1, 'Le Sable'],
    [25, 2, 'Le Calcaire'],
    [49, 2, 'Le Calcaire'],
    [50, 3, 'L’Argile'],
    [100, 4, 'La Nappe'],
    [150, 5, 'Le Granite'],
    [249, 5, 'Le Granite'],
    [250, 6, 'L’Obsidienne'],
    [350, 7, 'Le Magma'],
    [499, 7, 'Le Magma'],
    [500, 8, 'La 8ᵉ strate'],
    [650, 9, 'La 9ᵉ strate'],
  ]
  for (const [profondeur, rang, nom] of attendu) assert.deepEqual([strateDe(profondeur).rang, strateDe(profondeur).nom], [rang, nom], `palier ${profondeur}`)
  // Chaque strate commence où finit la précédente, chacune au moins aussi épaisse, et sa profondeur la retrouve.
  for (let rang = 1; rang <= 40; rang++) {
    const s = strateDeRang(rang)
    assert.equal(strateDe(s.debut).rang, rang)
    assert.equal(strateDe(s.fin - 1).rang, rang)
    if (rang > 1) {
      const avant = strateDeRang(rang - 1)
      assert.equal(s.debut, avant.fin)
      assert.ok(s.fin - s.debut >= avant.fin - avant.debut, `la ${rang}ᵉ n’est pas plus mince que la précédente`)
    }
    assert.match(s.dit, /\*[^*]+\*/, 'le Sphinx la nomme en italique')
    assert.ok(s.dit.replace(/\*/g, '').length <= REPLIQUE_D_UNE_STRATE_MAX, `la réplique de la ${rang}ᵉ tient sur deux lignes`)
    assert.doesNotMatch(s.nom + s.dit, /\p{Extended_Pictographic}/u)
  }
  // Une profondeur négative ou décimale ne casse rien : elle se lit dans le Sable, ou au palier entier.
  assert.equal(strateDe(-3).rang, 1)
  assert.equal(strateDe(25.7).rang, 2)
  // Sept couleurs nommées, toutes différentes ; les suivantes changent d'une strate à l'autre.
  const teintes = Array.from({ length: 12 }, (_, i) => strateDeRang(i + 1).teinte)
  assert.equal(new Set(teintes).size, teintes.length)
})

test('une strate franchie se dit une fois, à la corde qui y entre — jamais deux d’un coup', () => {
  assert.equal(strateFranchie(24, 25)?.nom, 'Le Calcaire')
  assert.equal(strateFranchie(23, 26)?.nom, 'Le Calcaire')
  assert.equal(strateFranchie(25, 28), null, 'déjà dedans')
  assert.equal(strateFranchie(10, 10), null, 'à l’atelier, rien ne descend')
  assert.equal(strateFranchie(348, 351)?.nom, 'Le Magma')
  assert.equal(strateFranchie(499, 500)?.nom, 'La 8ᵉ strate')
  // Une corde fait descendre de trois paliers au plus : sur des milliers de paliers, jamais deux strates d'un coup.
  for (let p = 0; p < 5000; p++) for (const chute of [1, 2, 3]) assert.ok(strateDe(p + chute).rang - strateDe(p).rang <= 1, `palier ${p}`)
})

test('la carotte : ses strates traversées, la sienne remplie de ce qu’il y a descendu, six au plus', () => {
  assert.deepEqual(carotteDe(0).map(c => [c.strate.rang, c.part]), [[1, 0]])
  assert.deepEqual(carotteDe(30).map(c => [c.strate.rang, c.part]), [[1, 1], [2, 0.2]])
  const profonde = carotteDe(10_000)
  assert.equal(profonde.length, 6)
  assert.equal(profonde.at(-1)!.strate.rang, strateDe(10_000).rang)
  assert.ok(profonde.every(c => c.part >= 0 && c.part <= 1))
  assert.equal(carotteDe(10_000, 3).length, 3)
})

test('la margelle dit sa strate sans une ligne de plus, l’écran de fin la fête, et le Sphinx l’annonce en revenant', async () => {
  const { Carotte, dansLaPhrase } = await import(url('components/Carotte.tsx'))
  const html = renderToStaticMarkup(React.createElement(Carotte, { profondeur: 30 }))
  assert.match(html, /role="img"/)
  assert.match(html, /aria-label="Strate : Le Calcaire"/)
  assert.equal((html.match(/carotte-couche/g) ?? []).length, 2)
  assert.match(renderToStaticMarkup(React.createElement(Carotte, { profondeur: 30, decorative: true })), /aria-hidden="true"/)
  assert.deepEqual(['Le Calcaire', 'L’Argile', 'La 8ᵉ strate'].map(dansLaPhrase), ['le Calcaire', 'l’Argile', 'la 8ᵉ strate'])
  // La margelle : le nom de sa strate prend la place du sourcil, sa carotte se pose dans le titre — rien qui ajoute
  // une ligne (la margelle tient en 360 × 640 à quelques pixels).
  const margelle = source('views/puits/Margelle.tsx')
  assert.match(margelle, /<p className="pz-sourcil">\{strate \? strate\.nom : 'Le puits du Sphinx'\}<\/p>/)
  assert.match(margelle, /<h1 tabIndex=\{-1\}>\s*\{strate && <Carotte profondeur=\{page\.profondeur\} decorative \/>\}/)
  // La fin : lue de la profondeur que le serveur a dite (invariant 1), et le Sphinx la dit en revenant au puits.
  const page = source('views/PuitsApp.tsx')
  assert.match(page, /strateFranchie\(vue\.fin\.profondeur - vue\.fin\.chute, vue\.fin\.profondeur\)/)
  assert.match(page, /await revenir\(j, origine === 'atelier' \? 'atelier' : 'margelle', franchie\?\.dit, issue\.genreFini\)/)
  // Ses styles vivent dans la feuille de toute l'application : la carte d'un joueur la montre hors du puits.
  assert.match(source('styles.css'), /\n\.carotte \{/)
  assert.doesNotMatch(source('views/puits/puits.css'), /\n\.carotte \{/)
})

type Profil = NonNullable<CarteDeJoueur['profil']>
const joueur = (plus: Partial<Profil> = {}): Profil => ({
  prenom: 'Léa',
  niveau: 23,
  legendaires: [],
  divins: [],
  vitrine: [],
  hautsFaits: 17,
  fiche: { soirees: 23, precision: 0.71, qcm: 412, justes: 293, coupDOeil: 0.64, estimationsComparees: 58, reflexeMoyenMs: 4200, quizGagnes: 9, meilleureSerie: 11 },
  ...plus,
})

test('la carte d’un joueur montre sa carotte au cadran « Le puits », qu’il joue en soirée ou seul', async () => {
  const { cadransDuDos } = await import(url('components/CarteJoueur.tsx'))
  const puits = { profondeur: 120 } as Profil['puits']
  const enSoiree = cadransDuDos(joueur({ puits })).find((c: { nom: string }) => c.nom === 'Le puits')
  assert.deepEqual([enSoiree.icone, enSoiree.profondeur], ['puits', 120])
  const seul = cadransDuDos(joueur({ puits, fiche: { ...joueur().fiche, soirees: 0 } })).find((c: { nom: string }) => c.nom === 'Le puits')
  assert.deepEqual([seul.icone, seul.profondeur], ['puits', 120])
  // Sans puits, rien : l'absence, pas zéro.
  assert.equal(cadransDuDos(joueur()).find((c: { nom: string }) => c.nom === 'Le puits'), undefined)
})
