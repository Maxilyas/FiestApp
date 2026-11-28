// Les parcours de thème — « les sentiers à thème » jusqu'au 12 octobre 2026 —
// ont quitté le dessous des douze sentiers pour l'onglet « Apprendre », sous
// le carnet (la proposition 1 de la maquette, validée par le propriétaire le
// même jour, qui voulait les remettre en question : rangés sous les sentiers,
// dont ils n'ont ni les vies ni les avatars, on prenait les uns pour les
// autres) ; puis, le 28 novembre 2026, le dessous du carnet pour leur volet à
// eux (« ça fait un peu délaissé car déjà ça fait scroller », « vraiment trop
// de thèmes de proposés ») : une carte — où il en est, l'étape à reprendre,
// deux ou trois parcours proposés, la recherche —, une entrée par famille, et
// tous les parcours dans une feuille. Les mots de la page : un parcours, ses
// étapes.
//
// Pas de serveur : le volet, la feuille, la fiche et la fin d'une étape,
// rendus en HTML. La règle même des parcours se joue contre un serveur
// (`sentiers-sujets.test.ts`), leurs trophées aussi (`parcours-trophees.test.ts`).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import React from 'react'
import { FAMILLES_DE_SUJETS, SUJETS, aUnParcours, sujetParCle, sujetsTrouves } from '../../shared/sujets'
import { PARCOURS_POUR_COMMENCER, PARCOURS_PROPOSES, parcoursPourToi, type EpreuveDeSujet, type EtatDesSujets, type SentierDeSujet } from '../../shared/sentiersDeSujets'
import { ADRESSE_DES_PARCOURS, ADRESSE_D_APPRENDRE, versApprendre } from '../../shared/depart'
import { lienDeLaMission } from '../../shared/missions'

Object.assign(globalThis, {
  React,
  window: { location: { pathname: '/campagne', search: '', hash: '#carnet', origin: 'http://banc', host: 'banc' }, addEventListener: () => {} },
  document: { addEventListener: () => {}, visibilityState: 'visible', hidden: false },
})

const client = (f: string) => new URL(`../../client/src/${f}`, import.meta.url)
const rendre = async (composant: string, props: Record<string, unknown>): Promise<string> => {
  const module = await import(client('views/Parcours.tsx').href)
  const { renderToStaticMarkup } = await import('react-dom/server')
  return renderToStaticMarkup(React.createElement(module[composant], props))
}

const parcours = (sujet: string, paliers: number, etoiles: number[] = [0, 0, 0, 0, 0, 0]): SentierDeSujet => ({ sujet, paliers, etoiles })
const LAISSEE: EpreuveDeSujet = {
  id: 's1',
  sujet: 'animaux',
  palier: 1,
  rejeu: false,
  seuil: 7,
  justes: 1,
  fausses: 0,
  total: 10,
  issue: null,
  finie: false,
  question: { index: 1, texte: '…', reponses: ['a', 'b', 'c', 'd'], niveau: 'facile', categorie: 'Nature' },
}

// Ce que la tuile disait, la ligne le dit : où il en est, la difficulté de l'étape à jouer — on sait
// contre quoi on joue avant d'entrer (le souhait du propriétaire du 11 octobre 2026) —, ses étoiles.
test('une ligne de parcours dit où il en est, la difficulté de son étape à jouer et ses étoiles', async () => {
  const deux = await rendre('LigneDeParcours', { parcours: parcours('animaux', 1, [2, 0, 0, 0, 0, 0]), onFiche: () => {} })
  assert.match(deux, /aria-label="Les animaux : étape 2 sur 6, facile à moyen, 2 étoiles"/)
  assert.match(deux, /<b>Les animaux<\/b><span class="muted small">étape 2 sur 6 · facile à moyen<\/span><\/span><span class="parcours-etoiles">★ 2<\/span>/)
  assert.match(await rendre('LigneDeParcours', { parcours: parcours('inventions', 0), onFiche: () => {} }), /<span class="muted small">à commencer · facile<\/span>/)
  // Accompli : plus rien à jouer, plus de difficulté ; la couronne à la place de son icône.
  const fini = await rendre('LigneDeParcours', { parcours: parcours('annees-80', 6, [3, 3, 3, 3, 3, 3]), onFiche: () => {} })
  assert.match(fini, /class="parcours-ligne parcours-accompli" aria-label="Les années 80 : accompli, 18 étoiles"/)
  assert.match(fini, /<span class="muted small">accompli<\/span>/)
})

/** Ce que le serveur sert : les sujets qui ont un parcours — pas les fêtes (`aUnParcours`). */
const TOUS = SUJETS.filter(aUnParcours)
const etatDe = (ou: Record<string, SentierDeSujet> = {}, epreuve: EpreuveDeSujet | null = null): EtatDesSujets => ({ sujets: TOUS.map(s => ou[s.cle] ?? parcours(s.cle, 0)), epreuve })
const familleDe = (cle: string) => sujetParCle(cle)?.famille
const FAMILLES = FAMILLES_DE_SUJETS.map(f => f.famille)
/** Les noms des parcours d'une liste, dans l'ordre. */
const noms = (html: string) => [...html.matchAll(/<b>([^<]+)<\/b>/g)].map(m => m[1])

test('les parcours qu’on propose disent pourquoi : ceux qu’il a commencés, ceux de son carnet, celui de sa dernière série — jamais celui qui attend, ni un accompli', () => {
  const etat = etatDe(
    { 'annees-80': parcours('annees-80', 2, [3, 2, 0, 0, 0, 0]), japon: parcours('japon', 4, [1, 1, 1, 1, 0, 0]), pieges: parcours('pieges', 6, [1, 1, 1, 1, 1, 1]) },
    LAISSEE,
  )
  const ce = { familleDe, familles: FAMILLES, graine: 7 }
  // Deux, le plus avancé d'abord : il a une étape en route, son bouton est au-dessus.
  assert.equal(PARCOURS_PROPOSES, 2)
  assert.deepEqual(parcoursPourToi(etat, ce), [
    { sujet: 'japon', raison: 'commence' },
    { sujet: 'annees-80', raison: 'commence' },
  ])
  // Un seul commencé : son carnet complète, le sujet le plus chargé d'abord — pas une rubrique ni une fête, qui n'ont pas
  // de parcours, ni celui dont l'étape attend, ni un accompli.
  const un = etatDe({ japon: parcours('japon', 1, [1, 0, 0, 0, 0, 0]), pieges: parcours('pieges', 6, [1, 1, 1, 1, 1, 1]) }, LAISSEE)
  const carnet = [
    { sujet: 'sport/football', enTout: 30 },
    { sujet: 'noel', enTout: 20 },
    { sujet: 'animaux', enTout: 12 },
    { sujet: 'pieges', enTout: 9 },
    { sujet: 'marvel', enTout: 4 },
    { sujet: 'france', enTout: 7 },
  ]
  assert.deepEqual(parcoursPourToi(un, { ...ce, carnet }), [
    { sujet: 'japon', raison: 'commence' },
    { sujet: 'france', raison: 'carnet', n: 7 },
  ])
  // Sans rien de commencé qu'une étape en route : son carnet, puis le sujet de sa dernière série.
  const enRoute = etatDe({}, LAISSEE)
  assert.deepEqual(parcoursPourToi(enRoute, { ...ce, carnet: [{ sujet: 'marvel', enTout: 4 }], retenu: 'annees-90' }), [
    { sujet: 'marvel', raison: 'carnet', n: 4 },
    { sujet: 'annees-90', raison: 'serie' },
  ])
  // Le sujet de sa série, s'il est celui qui attend ou déjà proposé, ne se redit pas : le hasard complète.
  const complete = parcoursPourToi(enRoute, { ...ce, retenu: 'animaux' })
  assert.equal(complete.length, 2)
  assert.ok(complete.every(p => p.raison === 'famille' && p.sujet !== 'animaux'), JSON.stringify(complete))
})

test('qui n’a rien joué reçoit trois parcours de trois familles, tirés au hasard — les mêmes d’un rendu à l’autre, rien de la semaine', () => {
  assert.equal(PARCOURS_POUR_COMMENCER, 3)
  const vide = etatDe()
  const vues = new Set<string>()
  const familles = new Set<string>()
  for (let graine = 1; graine <= 60; graine++) {
    const proposes = parcoursPourToi(vide, { familleDe, familles: FAMILLES, graine })
    assert.equal(proposes.length, 3)
    assert.ok(proposes.every(p => p.raison === 'famille'))
    assert.equal(new Set(proposes.map(p => familleDe(p.sujet))).size, 3, `trois familles : ${JSON.stringify(proposes)}`)
    assert.ok(proposes.every(p => TOUS.some(s => s.cle === p.sujet)), 'des sujets qui ont un parcours')
    // La même graine, les mêmes parcours : rien ne change sous le doigt d'un rendu à l'autre.
    assert.deepEqual(parcoursPourToi(vide, { familleDe, familles: FAMILLES, graine }), proposes)
    for (const p of proposes) {
      vues.add(p.sujet)
      familles.add(familleDe(p.sujet)!)
    }
  }
  // Le hasard parcourt le catalogue : les cinq familles, pas toujours les trois premières de l'écran.
  assert.deepEqual([...familles].sort(), ['epoque', 'fil', 'pays', 'theme', 'univers'])
  assert.ok(vues.size > 40, `${vues.size} sujets seulement en soixante visites`)
  // Le sujet de sa dernière série passe devant le hasard, d'une autre famille que lui.
  const avec = parcoursPourToi(vide, { familleDe, familles: FAMILLES, graine: 3, retenu: 'harry-potter' })
  assert.deepEqual(avec[0], { sujet: 'harry-potter', raison: 'serie' })
  assert.ok(avec.slice(1).every(p => p.raison === 'famille' && familleDe(p.sujet) !== 'univers'), JSON.stringify(avec))
})

test('la recherche trouve un parcours par son nom, accents et articles à part — puis par ce qu’il raconte', () => {
  const trouves = (texte: string) => sujetsTrouves(TOUS, texte).map(s => s.cle)
  assert.deepEqual(trouves('japon'), ['japon'])
  assert.deepEqual(trouves('  JAPON '), ['japon'])
  assert.deepEqual(trouves('le japon'), ['japon'])
  // Sans son accent, puis avec son article élidé : son nom d'abord, puis qui la cite dans son récit — l'Afrique dit qu'elle a la sienne.
  assert.deepEqual(trouves('egypte'), ['egypte', 'afrique'])
  assert.deepEqual(trouves('l’égypte'), ['egypte', 'afrique'])
  assert.deepEqual(trouves('annees 80'), ['annees-80'])
  // À moitié tapé, son nom reste en tête : l'entre-deux-guerres, qui raconte ses Années folles jusqu'en 1938, vient derrière.
  assert.equal(trouves('annees 8')[0], 'annees-80')
  assert.deepEqual(trouves('potter'), ['harry-potter'])
  // Par son récit, après les noms : « pirates » est dans ce que raconte la mer.
  assert.deepEqual(trouves('pirates'), ['mer'])
  const guerre = trouves('guerre')
  assert.equal(guerre[0], 'seconde-guerre-mondiale', 'le nom d’abord')
  assert.ok(guerre.includes('1939-1949'), 'puis ce qu’ils racontent')
  // Rien de tapé, rien de trouvé ; un mot que rien ne porte non plus.
  assert.deepEqual(trouves(''), [])
  assert.deepEqual(trouves('   '), [])
  assert.deepEqual(trouves('zzz'), [])
})

test('le volet des parcours : une carte — où il en est, l’étape à reprendre, deux parcours proposés, la recherche —, puis une entrée par famille', async () => {
  const etat = etatDe({ 'annees-80': parcours('annees-80', 2, [3, 2, 0, 0, 0, 0]), pieges: parcours('pieges', 6, [1, 1, 1, 1, 1, 1]) }, LAISSEE)
  const html = await rendre('ParcoursDeTheme', { etat, carnet: [{ sujet: 'japon', enTout: 4 }], retenu: null, onEtape: () => {} })
  // Sa tête : son titre, où il en est, la règle en une ligne.
  assert.match(html, /<section class="parcours" aria-labelledby="parcours-titre"><div class="parcours-carte"><div class="parcours-tete"><h2 id="parcours-titre">Les parcours de thème<\/h2>/)
  assert.match(html, new RegExp(`<span class="muted small">1 accompli sur ${TOUS.length}</span>`))
  assert.match(html, /<p class="muted small parcours-regle">6 étapes · 7 sur 10 pour passer · sans vies<\/p>/)
  // L'étape laissée : son parcours, « Reprendre », et ses six points.
  assert.match(html, /<button type="button" class="parcours-reprise" aria-label="Reprendre Les animaux, étape 1 sur 6">/)
  assert.match(html, /<b>Les animaux<\/b><span class="muted small">Reprendre · étape 1 sur 6<\/span>/)
  assert.equal(html.match(/<span class="parcours-points" aria-hidden="true">(.*?)<\/span>/)![1].match(/<i/g)!.length, 6)
  assert.match(html, /<i class="parcours-point-vise"><\/i>/)
  // Deux proposés, chacun sa raison : celui qu'il a commencé, puis le sujet de son carnet — ni celui qui attend, ni l'accompli.
  const pourToi = html.slice(html.indexOf('aria-label="Des parcours pour toi"'), html.indexOf('</ul>'))
  assert.match(html, /<p class="label">Pour toi<\/p>/)
  assert.deepEqual(noms(pourToi), ['Les années 80', 'Le Japon'])
  assert.match(pourToi, /aria-label="Les années 80 : Commencé, étape 3 sur 6, 5 étoiles"/)
  assert.match(pourToi, /<span class="parcours-raison">Commencé<\/span> · étape 3 sur 6<\/span>/)
  assert.match(pourToi, /aria-label="Le Japon : 4 questions de ton carnet, facile"/)
  assert.match(pourToi, /<span class="parcours-raison">4 questions de ton carnet<\/span> · facile<\/span>/)
  // La recherche, qui ouvre la feuille ; puis « Les miens » et une entrée par famille, chacune son compte.
  assert.match(html, new RegExp(`<button type="button" class="parcours-chercher">.*?<span>Chercher parmi les ${TOUS.length} sujets…</span></button>`))
  const entrees = [...html.matchAll(/<button type="button" class="parcours-entree[^"]*" aria-label="([^"]+)">/g)].map(m => m[1])
  const compte = (famille: string) => TOUS.filter(s => s.famille === famille).length
  assert.deepEqual(entrees, [
    'Les miens : 3 parcours',
    `Thèmes : ${compte('theme')} parcours`,
    `Univers : ${compte('univers')} parcours`,
    `Pays : ${compte('pays')} parcours`,
    `Époques : ${compte('epoque')} parcours`,
    `Fils rouges : ${compte('fil')} parcours`,
  ])
  // La page ne liste plus les parcours : trois lignes au plus, les autres dans leur feuille, fermée.
  assert.equal(html.match(/class="parcours-ligne/g)?.length, 2)
  assert.doesNotMatch(html, /role="tab"|quoi-tuile|à commencer/)
})

test('qui n’a rien commencé : trois parcours pour commencer, de trois familles, et pas de « miens »', async () => {
  const html = await rendre('ParcoursDeTheme', { etat: etatDe(), onEtape: () => {} })
  assert.match(html, new RegExp(`<span class="muted small">${TOUS.length} sujets</span>`))
  assert.match(html, /<p class="label">Pour commencer<\/p><ul class="parcours-liste" aria-label="Des parcours pour commencer">/)
  assert.equal(html.match(/class="parcours-ligne"/g)?.length, 3)
  // Chacun dit sa famille, à la place d'« à commencer » : « Un univers · facile ».
  const raisons = [...html.matchAll(/<span class="parcours-raison">([^<]+)<\/span> · facile/g)].map(m => m[1])
  assert.equal(raisons.length, 3)
  assert.equal(new Set(raisons).size, 3, raisons.join(', '))
  for (const r of raisons) assert.ok(FAMILLES_DE_SUJETS.some(f => f.nom === r), r)
  assert.doesNotMatch(html, /parcours-reprise|Les miens|à commencer/)
  // D'une seule famille, une seule entrée ; sans parcours accompli ni commencé, le compte des sujets.
  const seuls = await rendre('ParcoursDeTheme', { etat: { sujets: [parcours('annees-80', 0), parcours('annees-90', 0)], epreuve: null }, onEtape: () => {} })
  assert.equal(seuls.match(/class="parcours-entree"/g)?.length, 1)
  assert.match(seuls, /<span class="muted small">2 sujets<\/span>/)
})

test('la feuille des parcours : la recherche, un rayon à la fois en puces comptées, et des tuiles qui ne disent que ce qui est à lui', async () => {
  const etat = etatDe(
    { 'harry-potter': parcours('harry-potter', 2, [3, 2, 0, 0, 0, 0]), kaamelott: parcours('kaamelott', 6, [3, 3, 2, 2, 2, 2]), disney: parcours('disney', 0), animaux: parcours('animaux', 0) },
    { ...LAISSEE, sujet: 'disney', palier: 1 },
  )
  const feuille = (depart: string) => rendre('FeuilleDesParcours', { etat, laissee: etat.epreuve, depart, chercher: false, onFiche: () => {}, onFermer: () => {} })
  const html = await feuille('univers')
  assert.match(html, /role="dialog" aria-modal="true" aria-label="Les parcours de thème"/)
  assert.match(html, /<label class="recherche-sobre">.*?<input type="search"[^>]*placeholder="Chercher un sujet…"[^>]*aria-label="Chercher un sujet"/)
  assert.doesNotMatch(html, /autofocus/i, 'le focus se pose par la recherche seulement, jamais d’office')
  // Ses rayons : « Les miens » d'abord — commencés, accomplis, celui dont l'étape attend —, puis chaque famille, comptés en entier.
  const univers = TOUS.filter(s => s.famille === 'univers')
  assert.deepEqual(
    [...html.matchAll(/role="tab" aria-selected="(true|false)"[^>]*>([^<]+)<span class="onglet-pastille" aria-hidden="true">(\d+)<\/span>/g)].map(m => `${m[2]} ${m[3]}${m[1] === 'true' ? ' *' : ''}`),
    ['Les miens 3', `Thèmes ${TOUS.filter(s => s.famille === 'theme').length}`, `Univers ${univers.length} *`, 'Pays 25', 'Époques 17', `Fils rouges ${TOUS.filter(s => s.famille === 'fil').length}`],
  )
  assert.match(html, /class="onglets onglets-puces"/)
  // Les tuiles du rayon ouvert, dans l'ordre du catalogue — les autres rayons ne se rendent pas.
  const tuiles = [...html.matchAll(/<button type="button" class="quoi-tuile[^"]*" aria-label="([^"]+)">/g)].map(m => m[1])
  assert.equal(tuiles.length, univers.length)
  assert.deepEqual(
    tuiles.map(t => t.split(' : ')[0]),
    univers.map(s => s.nom),
  )
  // Une tuile ne dit que ce qui est à lui : son étape, celle qui attend, « accompli » et ses étoiles — rien pour les autres.
  assert.ok(tuiles.includes('Harry Potter : étape 3 sur 6'))
  assert.ok(tuiles.includes('Disney et Pixar : étape 1 en route'))
  assert.ok(tuiles.includes('Kaamelott : accompli, 14 étoiles'))
  assert.ok(tuiles.includes('Astérix'))
  assert.match(html, /Harry Potter<span class="quoi-compte vif">étape 3 sur 6<\/span>/)
  assert.match(html, /class="quoi-tuile parcours-tuile-accomplie" aria-label="Kaamelott : accompli, 14 étoiles">/)
  assert.match(html, /Kaamelott<span class="quoi-compte vif">accompli · ★ 14<\/span>/)
  assert.doesNotMatch(html, /à commencer|Les animaux/)
  // « Les miens » : ses trois, et seulement eux.
  const miens = await feuille('miens')
  assert.deepEqual(
    [...miens.matchAll(/<button type="button" class="quoi-tuile[^"]*" aria-label="([^":]+)/g)].map(m => m[1].trim()),
    ['Disney et Pixar', 'Harry Potter', 'Kaamelott'],
  )
  // Sans rien à lui, pas de rayon « Les miens » : la feuille s'ouvre sur la première famille.
  const neuve = await rendre('FeuilleDesParcours', { etat: etatDe(), laissee: null, depart: 'miens', chercher: false, onFiche: () => {}, onFermer: () => {} })
  assert.doesNotMatch(neuve, /Les miens/)
  assert.match(neuve, /role="tab" aria-selected="true"[^>]*>Thèmes</)
})

test('la fiche d’un parcours : ses six étapes, la suivante à jouer, celle laissée à reprendre, les autres fermées', async () => {
  const sujet = SUJETS.find(s => s.cle === 'animaux')!
  const fiche = (p: SentierDeSujet, laissee: EpreuveDeSujet | null = null) =>
    rendre('FicheDuParcours', { parcours: p, description: sujet.description, laissee, busy: false, onJouer: () => {} })
  const html = await fiche(parcours('animaux', 1, [2, 0, 0, 0, 0, 0]))
  assert.equal(html.match(/<b>Étape \d<\/b>/g)?.length, 6)
  assert.match(html, /<li class="etape-faite">.*?<b>Étape 1<\/b><span class="muted small">10 faciles<\/span>.*?aria-label="Rejouer l’étape 1"/)
  assert.match(html, /<li class="etape-visee">.*?<b>Étape 2<\/b><span class="muted small">7 faciles et 3 moyennes<\/span><\/span><button type="button" class="btn btn-primary btn-small">Jouer<\/button>/)
  assert.equal(html.match(/<li class="etape-avenir">/g)?.length, 4)
  // L'étape laissée sur ce parcours : « Reprendre », le serveur la reprend telle quelle.
  const reprise = await fiche(parcours('animaux', 0), LAISSEE)
  assert.match(reprise, /aria-label="Reprendre l’étape 1">Reprendre<\/button>/)
  assert.doesNotMatch(reprise, />Jouer<\/button>/)
  assert.match(await fiche(parcours('animaux', 6, [3, 3, 3, 3, 3, 3])), /Parcours accompli : rejoue une étape pour ses étoiles\./)
})

test('la fin d’une étape parle d’étapes et de parcours : l’étape d’après, réessayer, le retour aux parcours', async () => {
  const fin = (e: Partial<EpreuveDeSujet>, reste: object = {}) =>
    rendre('FinDeLEtape', {
      fin: { e: 'fin', reponse: { juste: true, bonne: 0, anecdote: null, xp: 5, epreuve: { ...LAISSEE, question: undefined, finie: true, ...e }, ...reste }, xp: 40, justesIci: 8, correction: null },
      busy: false,
      erreur: '',
      onCorrection: () => {},
      onRejouer: () => {},
      onSuivant: () => {},
      onRetour: () => {},
    })
  const validee = await fin({ issue: 'validee', justes: 8, fausses: 2 }, { etoiles: 1 })
  assert.match(validee, /<span class="label epreuve-validee">Les animaux · étape 1 sur 6<\/span>/)
  assert.match(validee, /<h1>Étape validée<\/h1>/)
  assert.match(validee, /<\/svg>Jouer l’étape 2<\/button>/)
  assert.match(validee, />Retour aux parcours<\/button>/)
  const ratee = await fin({ issue: 'ratee', justes: 3, fausses: 4 })
  assert.match(ratee, /<h1>Pas cette fois<\/h1>/)
  assert.match(ratee, /<\/svg>Réessayer<\/button>/)
  assert.match(await fin({ issue: 'validee', palier: 6, justes: 10, fausses: 0 }, { etoiles: 3 }), /<h1>Parcours accompli !<\/h1>/)
  // Ses mots, pas ceux des sentiers (ses classes, elles, gardent l'habit des épreuves).
  for (const html of [validee, ratee]) assert.doesNotMatch(html.replace(/<[^>]*>/g, ' '), /[Pp]alier|[Ss]entier/, 'ni palier ni sentier')
})

test('l’onglet « Apprendre » a deux volets, le carnet d’office — une barre fine, le carnet intact, les parcours à leur adresse', () => {
  const page = readFileSync(client('views/CampagneApp.tsx'), 'utf8')
  assert.match(page, /\{\s*id: 'carnet',\s*nom: 'Apprendre',\s*icone: 'book',/)
  const carnet = readFileSync(client('views/Carnet.tsx'), 'utf8')
  // Le sous-menu : la barre fine, deux volets, le carnet d'abord — et le volet de l'adresse à l'ouverture, le carnet sauf à celle des parcours.
  assert.match(carnet, /\{ id: 'carnet', nom: 'Carnet' \},\s*\{ id: 'parcours', nom: 'Parcours de thème', \.\.\.\(etapeEnRoute && \{ point: 'une étape t’attend' \}\) \},/)
  assert.match(carnet, /className="onglets-fins volets-apprendre"/)
  assert.match(carnet, /const voletDe = \(hash: string\): Volet => \(hash === ADRESSE_DES_PARCOURS \? 'parcours' : 'carnet'\)/)
  assert.match(carnet, /useState<Volet>\(\(\) => voletDe\(window\.location\.hash\)\)/)
  assert.deepEqual([ADRESSE_D_APPRENDRE, ADRESSE_DES_PARCOURS], ['#carnet', '#parcours'])
  assert.ok(versApprendre('#carnet') && versApprendre('#parcours') && !versApprendre('#sentiers') && !versApprendre(''))
  // Changer de volet n'empile rien dans l'historique, comme changer d'onglet.
  assert.match(carnet, /history\.replaceState\(history\.state, '', v === 'parcours' \? ADRESSE_DES_PARCOURS : ADRESSE_DU_CARNET\)/)
  // Le point d'or ne dit que l'étape laissée en route.
  assert.match(carnet, /const etapeEnRoute = !!parcours\?\.epreuve\?\.question/)
  // Chaque volet se rend seul : les parcours ne sont plus sous le carnet.
  const volets = carnet.split("if (volet === 'parcours') {")
  assert.equal(volets.length, 2)
  assert.ok(volets[1].indexOf('<ParcoursDeTheme') < volets[1].indexOf('carnet-heros'), 'le volet des parcours se rend avant, et sans, le carnet')
  assert.equal(carnet.match(/<ParcoursDeTheme/g)?.length, 1)
  // La tuile du carnet reste telle quelle — son titre, son chiffre, la frise de ses rendez-vous, sa ligne de gains (« Je ne
  // veux pas perdre la frise du carnet », le propriétaire, le 28 novembre 2026).
  assert.match(carnet, /<section className="atlas-branche campagne-heros carnet-heros" style=\{lueur\(LILAS\)\}>/)
  assert.match(carnet, /<h1>Ce que tu rates revient<\/h1>/)
  assert.match(carnet, /<ol className="carnet-rendez-vous" aria-label="Les rendez-vous d’une question ratée">/)
  assert.match(carnet, /<p className="carnet-gains">/)
  assert.doesNotMatch(carnet, /campagne-puces/)
  // L'étape prend la place de la page, sans quitter l'onglet ; revenue, la page reprend au volet des parcours.
  assert.match(carnet, /if \(etape\) \{\s*return \(\s*<JeuDuParcours\s+key=\{etape\.id\}\s+depart=\{etape\}/)
  assert.match(carnet, /onRetour=\{\(\) => \{[^}]*choisirVolet\('parcours'\)/)
  assert.match(readFileSync(client('views/Parcours.tsx'), 'utf8'), /<Sortie vers="Partir" href=\{`\/campagne\$\{ADRESSE_DES_PARCOURS\}`\}/)
  // Le carnet et les parcours demandés ensemble à l'ouverture, quel que soit le volet : la règle du préchargement (`depart.test.ts`).
  assert.match(carnet, /api\.campagne\.carnet\s*\.etat\(\)[\s\S]*?api\.campagne\.sujets\s*\.etat\(\)/)
  // Le bouton « Les parcours » d'une mission du jour mène à leur volet : à l'adresse du carnet, il n'en montrait aucun.
  assert.deepEqual(lienDeLaMission({ sorte: 'parcours', cible: 1 }), { href: `/campagne${ADRESSE_DES_PARCOURS}`, libelle: 'Les parcours' })
  assert.deepEqual(lienDeLaMission({ sorte: 'revision', cible: 5 }), { href: `/campagne${ADRESSE_D_APPRENDRE}`, libelle: 'Mon carnet' })
  // Sa feuille : la barre garde 38 px, chaque volet se touche sur 44, et le volet reprend l'écart de la colonne.
  const feuille = readFileSync(client('styles.css'), 'utf8')
  assert.match(feuille, /\.volets-apprendre\.onglets \{ margin: -12px 0 -8px; \}/)
  assert.match(feuille, /\.volets-apprendre \.onglet::after \{ content: ''; position: absolute; inset: -3px 0; \}/)
  assert.match(feuille, /\.volet-apprendre \{ display: flex; flex-direction: column; gap: 18px; \}/)
})
