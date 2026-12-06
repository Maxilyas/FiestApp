// Le puits du Sphinx, côté téléphone : ce qui ne se voit qu'en lisant le code
// ou en rendant ses écrans dans Node — chaque moule a son plateau, un coup du
// téléphone mène où le serveur conclura, la margelle, l'atelier et la salle
// montrent ce que la page leur donne, l'accueil range le puits à côté du
// Cabinet sans une ligne de plus, et ses feuilles ne partent qu'à la demande.
// Ce qui tient à l'écran se mesure au navigateur (`scripts/rendu-puits.ts`).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import React from 'react'
import { FICHES_OUVERTES, MOULES_OUVERTS } from '../../shared/puits/catalogue'
import { CHUTE_DE_L_ATELIER, METRES_PAR_PALIER as METRES, SOCLES, chuteDe, peutAnnuler, peutSouffler, rejouer, sorteDeCorde, tasser, verifier, type Fiche, type Geste } from '../../shared/puits/socle'
import { TROP_DE_COUPS, ditLeGenreFerme, ditLeGenreFini, ditLeTournant } from '../../shared/puits/dire'
import { GARDIENS, NOMS_DES_GARDIENS, ceQuIlsVoient, gardiensLa, priseDe, type EtatDesGardiens, type FicheDesGardiens } from '../../shared/puits/moules/gardiens'
import { REPLIQUE_D_UNE_STRATE_MAX } from '../../shared/puits/strates'
import { MOULES_A_SECRET } from '../src/core/secretsDuPuits'
import { suivre, trajetDe } from '../src/core/secretsDuPuits/rayons'
import { GESTES_AVANT_DE_PREVENIR, GESTES_MAX, type EnigmeEnRoute, type EnigmeProposee, type PageDuPuits } from '../../shared/puits/vues'

const memoire = new Map<string, string>()
Object.assign(globalThis, {
  React,
  window: { location: { pathname: '/puits', search: '', hash: '', origin: 'http://banc', host: 'banc' }, addEventListener: () => {} },
  document: { addEventListener: () => {}, visibilityState: 'visible', hidden: false, querySelector: () => null },
  localStorage: { getItem: (k: string) => memoire.get(k) ?? null, setItem: (k: string, v: string) => memoire.set(k, v), removeItem: (k: string) => memoire.delete(k) },
})
const client = (f: string) => new URL(`../../client/src/${f}`, import.meta.url)
const lire = (f: string) => readFileSync(client(f), 'utf8')
/** Les espaces insécables rendues ordinaires : ce que l'épreuve compare, ce sont les mots. */
const lisible = (s: string) => s.replace(/[  ⁠]/g, m => (m === '⁠' ? '' : ' '))
const rendre = async (composant: unknown, props: object) => {
  const { renderToStaticMarkup } = await import('react-dom/server')
  return lisible(renderToStaticMarkup(React.createElement(composant as React.FC, props)))
}

const proposee = (id: string): EnigmeProposee => {
  const f = FICHES_OUVERTES.find(x => x.id === id)!
  return { corde: { id }, enigme: id, moule: f.moule, titre: f.titre, niveau: f.niveau, source: f.source, chute: chuteDe(f.niveau, 3) }
}
/** Les deux premiers moules, et leurs sept énigmes : la page d'essai ne grossit pas avec le catalogue. */
const DE_LA_PAGE = FICHES_OUVERTES.filter(f => f.moule === 'traversee' || f.moule === 'cruches')
/** Une page du puits telle que le serveur la rend : le palier 3, trois cordes, une énigme résolue, une ensablée. */
const PAGE: PageDuPuits = {
  profondeur: 3,
  cordes: [proposee('missionnaires'), proposee('fontaine-5-3'), proposee('pont-lanterne')],
  // Dans la liste de l'atelier, ce qu'une énigme écrite y vaut la première fois qu'on la trouve.
  atelier: DE_LA_PAGE.map(f => ({ ...proposee(f.id), chute: CHUTE_DE_L_ATELIER })),
  moules: [MOULES_OUVERTS.traversee!, MOULES_OUVERTS.cruches!].map(m => ({ cle: m.cle, nom: m.nom, socle: m.socle, sorte: sorteDeCorde(m), tire: !!m.tirer })),
  faites: { 'loup-chevre-chou': { e: 'or', etoiles: 3 }, 'couples-jaloux': { e: 'sable' } },
  inventee: { enigme: 'tiree-du-sphinx', niveau: 3, chute: 2 },
  enRoute: [],
  ouvertPar: { nom: 'Ben', le: 1 },
}
const rien = () => {}
/** Une énigme laissée en route, telle que la page la liste : de quoi la nommer et la rouvrir. */
const enRoute = (id: string, partie: string, gestes = 0, origine: 'puits' | 'atelier' = 'atelier'): EnigmeEnRoute => {
  const f = FICHES_OUVERTES.find(x => x.id === id)!
  return { partie, enigme: id, moule: f.moule, titre: f.titre, niveau: f.niveau, origine, gestes }
}

test('« Les plus profonds » : rang, avatar, prénom, palier et mètres ; sa ligne mise en avant, au bout s’il est plus bas ; une phrase quand personne n’est descendu', async () => {
  const { Profonds } = await import(client('views/puits/Profonds.tsx').href)
  const ligne = (id: string, nom: string, profondeur: number, rang: number) => ({ profileId: id, nom, avatar: '🦊', niveau: 3, finition: 'mat', profondeur, rang })
  const base = { onRetour: rien, occupe: false }
  const c = { joueurs: 3, lignes: [ligne('a', 'Ana', 12, 1), ligne('b', 'Ben', 12, 1), ligne('c', 'Cléo', 4, 3)], sienne: 'c' }
  const html = await rendre(Profonds, { classement: c, ...base })
  assert.match(html, /<h1 tabindex="-1">Les plus profonds<\/h1>/)
  assert.match(html, /aria-label="Revenir au puits"/)
  // Deux à la même profondeur : le même rang, puis le troisième au rang 3.
  assert.deepEqual([...html.matchAll(/<span class="pz-rang"[^>]*>(\d+)<\/span>/g)].map(x => x[1]), ['1', '1', '3'])
  assert.deepEqual([...html.matchAll(/<b>palier (\d+)<\/b><span>(\d+) m<\/span>/g)].map(x => [x[1], x[2]]), [['12', String(12 * METRES)], ['12', String(12 * METRES)], ['4', String(4 * METRES)]])
  assert.equal([...html.matchAll(/class="pz-profond pz-profond-moi"/g)].length, 1, 'sa ligne seule est mise en avant')
  assert.match(html, /pz-profond pz-profond-moi"[^>]*aria-label="La carte de Cléo — rang 3, palier 4, /)
  for (const nom of ['Ana', 'Ben', 'Cléo']) assert.ok(html.includes(nom), nom)
  // Plus bas que la liste : sa ligne vient au bout, après des points de suite.
  const loin = await rendre(Profonds, { classement: { joueurs: 60, lignes: [ligne('a', 'Ana', 12, 1)], moi: ligne('z', 'Zoé', 1, 60), sienne: 'z' }, ...base })
  assert.ok(loin.indexOf('pz-points-de-suite') < loin.indexOf('Zoé'), 'sa ligne vient après les points de suite')
  assert.equal([...loin.matchAll(/pz-profond-moi/g)].length, 1)
  // Personne n'est descendu : une phrase, pas une liste vide.
  const vide = await rendre(Profonds, { classement: { joueurs: 0, lignes: [] }, ...base })
  assert.match(vide, /Personne n’est encore descendu\./)
  assert.doesNotMatch(vide, /pz-profond"/)
})

test('chaque moule du catalogue a son plateau et son dessin : une énigme que le serveur propose se joue à l’écran', async () => {
  const { PLATEAUX, GLYPHES } = await import(client('views/puits/plateaux/index.ts').href)
  for (const cle of Object.keys(MOULES_OUVERTS)) {
    assert.equal(typeof PLATEAUX[cle], 'function', `le moule « ${cle} » n’a pas de plateau`)
    assert.equal(GLYPHES[cle]?.length, 9, `le moule « ${cle} » n’a pas son dessin de neuf lignes`)
    assert.ok(GLYPHES[cle].every((l: string) => /^[.#]{9}$/.test(l)), `le dessin de « ${cle} » sort de sa grille`)
  }
})

test('un coup du téléphone mène où le serveur conclura : refusé il ne s’ajoute pas, un malheur se montre puis l’énigme repart, la solution gagne', async () => {
  const { apresUnCoup, compteurDe, bilanDe } = await import(client('views/puits/partie.ts').href)
  const m = MOULES_OUVERTS.traversee!
  const f = FICHES_OUVERTES.find(x => x.id === 'loup-chevre-chou')!
  const v = verifier(m, f)

  // Le loup ne mène pas la barque : la règle le refuse, dans ses mots, et rien ne s'ajoute.
  assert.deepEqual(apresUnCoup(m, f, 7, [], { traverse: ['loup'] }), { refus: 'Seul l’homme sait mener la barque.' })

  // L'homme emmène le chou : le loup reste avec la chèvre. Le plateau du malheur se garde pour le montrer ;
  // dans la liste, l'énigme est déjà repartie — comme au serveur.
  const malheur = apresUnCoup(m, f, 7, [], { traverse: ['homme', 'chou'] })
  assert.ok('gestes' in malheur)
  assert.equal(malheur.perdue.phrase, 'Le loup a mangé la chèvre.')
  assert.deepEqual(malheur.perdue.etat.rive, { homme: 1, loup: 0, chevre: 0, chou: 1 })
  assert.equal(malheur.gagnee, false)
  // Une défaite ne l'ensable jamais : seule la langue au chat montre la réponse (le 30 novembre 2026).
  assert.equal('ensablee' in malheur, false, 'une défaite ne l’ensable pas')
  assert.deepEqual(malheur.rejeu.etat.rive, { homme: 0, loup: 0, chevre: 0, chou: 0 })
  assert.equal(malheur.rejeu.coups, 0)

  // La solution du programme, coup par coup : gagnée au dernier, et pas avant.
  let gestes: Geste[] = malheur.gestes
  for (const [i, coup] of v.solution!.entries()) {
    const r = apresUnCoup(m, f, 7, gestes, coup)
    assert.ok('gestes' in r, `le coup ${i + 1} de la solution est refusé`)
    assert.equal(r.gagnee, i === v.solution!.length - 1)
    gestes = r.gestes
  }
  // Ce que l'écran conclut est ce que le serveur conclura des mêmes gestes.
  const rejeu = rejouer(m, f, 7, gestes)
  assert.deepEqual(rejeu.fin, { gagne: true })
  assert.deepEqual(compteurDe(m, f, v, rejeu), { nombre: '7', mots: 'traversées · 7 au mieux' })
  assert.equal(bilanDe(m, f, v, rejeu), '7 traversées : on ne fait pas mieux.')
  assert.equal(bilanDe(m, f, v, { coups: 9, defaites: 0 }), '9 traversées. On peut le faire en 7.')

  // Un pont se compte en minutes : sa jauge prend la place du compte des coups, et son bilan ne promet pas mieux.
  const pont = FICHES_OUVERTES.find(x => x.id === 'pont-lanterne')!
  assert.deepEqual(compteurDe(m, pont, verifier(m, pont), rejouer(m, pont, 1, [])), { nombre: '0', mots: 'min sur 18' })
  assert.equal(bilanDe(m, pont, verifier(m, pont), { coups: 5, defaites: 0 }), '5 traversées.')
})

test('le téléphone tient la borne avant le serveur : il prévient, refuse le geste de trop — jamais celui qui gagne —, et « Du début » rend la place', async () => {
  // Le 5 décembre 2026 : l'écran laissait résoudre une grille que le serveur refusait ensuite (« Trop de coups »), et
  // rien ne prévenait avant. La borne ne compte que l'essai en cours, et le téléphone la tient le premier.
  const { apresUnCoup, apresUneAnnulation } = await import(client('views/puits/partie.ts').href)
  const m = MOULES_OUVERTS.astres!
  const f = m.tirer!(4242, 1) as Fiche
  const solution = verifier(m, f).solution as { case: number; met: string }[]
  const c = solution[0]!.case
  // Un joueur qui cherche : il pose et ôte le même astre, sans jamais finir.
  const cherche = (n: number): Geste[] => Array.from({ length: n }, (_, i) => ({ coup: { case: c, met: i % 2 ? '.' : 'S' } }))
  const unCoup = { case: c, met: 'L' }

  // À cent gestes de la borne, le Sphinx prévient — une fois : ni au geste d'avant, ni à celui d'après.
  const loin = GESTES_MAX - 1 - GESTES_AVANT_DE_PREVENIR
  assert.equal(apresUnCoup(m, f, 7, cherche(loin - 2), unCoup).bientotPlein, undefined)
  const prevenu = apresUnCoup(m, f, 7, cherche(loin - 1), unCoup)
  assert.match(prevenu.bientotPlein, new RegExp(`\\*${GESTES_AVANT_DE_PREVENIR}\\* coups`))
  assert.match(prevenu.bientotPlein, /reprendre du début/)
  assert.equal(apresUnCoup(m, f, 7, cherche(loin), unCoup).bientotPlein, undefined)

  // L'essai plein : ni un coup ni un « Annuler » de plus — la phrase du serveur, avant lui.
  const plein = cherche(GESTES_MAX - 1)
  assert.ok('gestes' in apresUnCoup(m, f, 7, plein.slice(1), unCoup), 'le dernier geste permis passe')
  assert.deepEqual(apresUnCoup(m, f, 7, plein, unCoup), { refus: TROP_DE_COUPS })
  assert.deepEqual(apresUneAnnulation(m, f, 7, plein), { refus: TROP_DE_COUPS })
  // Sauf le coup qui gagne : une énigme résolue ne se refuse jamais pour sa longueur, le serveur la prend.
  const auBout: Geste[] = [...cherche(GESTES_MAX - solution.length), ...solution.slice(0, -1).map(coup => ({ coup }))]
  assert.equal(auBout.length, GESTES_MAX - 1)
  assert.equal(apresUnCoup(m, f, 7, auBout, solution.at(-1)).gagnee, true)
  // « Du début » rend la place — à l'écran comme dans la liste que le serveur tasse, qui se rejoue pareil.
  const reparti: Geste[] = [...plein, { recommence: true }]
  assert.ok('gestes' in apresUnCoup(m, f, 7, reparti, unCoup))
  const tassee = tasser(reparti, rejouer(m, f, 7, reparti))
  assert.equal(tassee.length, 1, 'un report, et un essai vide')
  assert.ok('gestes' in apresUnCoup(m, f, 7, tassee, unCoup))
  assert.ok('gestes' in apresUneAnnulation(m, f, 7, [...tassee, { coup: unCoup }]))
})

test('un duel perdu dit au téléphone à quel coup il a tourné, sans rien dire du coup qu’il fallait', async () => {
  // Le 5 décembre 2026 : une défaite ne disait rien de sa cause, et des joueurs lisaient « impossible à gagner » d'un
  // duel perdu dès leur premier coup.
  const { apresUnCoup } = await import(client('views/puits/partie.ts').href)
  const m = MOULES_OUVERTS.dalles!
  const f = FICHES_OUVERTES.find(x => x.moule === 'dalles')!
  const depart = m.depart(f, 0)
  // Un premier coup qui laisse la partie au Sphinx, trouvé par le programme — jamais écrit ici.
  const faute = m.coups!(f, depart).find(c => { const e = m.jouer(f, depart, c).etat; return e && !m.fini(f, e) && m.peutGagner!(f, e) })
  assert.ok(faute, 'une faute possible au premier coup')
  let r = apresUnCoup(m, f, 7, [], faute)
  for (let pas = 0; pas < 40 && !r.perdue; pas++) r = apresUnCoup(m, f, 7, r.gestes, m.coups!(f, r.rejeu.etat)[0])
  assert.ok(r.perdue, 'contre un Sphinx sans faute, la partie est perdue')
  assert.equal(r.perdue.tournant, ditLeTournant(1))
  assert.equal(ditLeTournant(1), 'Tout s’est joué à ton *premier* coup.')
  assert.equal(ditLeTournant(3), 'Tout s’est joué à ton *3ᵉ* coup : avant, tu pouvais gagner.')
  // Deux lignes de la boîte du Sphinx au plus, comme les autres répliques d'une salle.
  assert.ok(ditLeTournant(12).replace(/\*/g, '').length <= 58, ditLeTournant(12))
  // La défaite se dit d'abord d'un mot, aux trois duels — dans les seuls mots du genre, un joueur au lecteur d'écran
  // ne savait plus s'il avait gagné (la tablée du 5 décembre 2026) —, et tient sur deux lignes de la boîte.
  for (const cle of ['dalles', 'cailloux', 'tablette']) {
    const duel = MOULES_OUVERTS[cle]!
    const perdues = FICHES_OUVERTES.filter(x => x.moule === cle).flatMap(fiche => {
      const d = duel.depart(fiche, 0)
      const fautive = duel.coups!(fiche, d).find(c => { const e = duel.jouer(fiche, d, c).etat; return e && !duel.fini(fiche, e) && duel.peutGagner!(fiche, e) })
      if (!fautive) return []
      let p = apresUnCoup(duel, fiche, 7, [], fautive)
      for (let pas = 0; pas < 60 && !p.perdue; pas++) p = apresUnCoup(duel, fiche, 7, p.gestes, duel.coups!(fiche, p.rejeu.etat)[0])
      return p.perdue ? [p.perdue.phrase as string] : []
    })
    assert.ok(perdues.length > 0, `${cle} : aucune partie perdue à lire`)
    for (const phrase of perdues) {
      assert.match(phrase, /^Perdu : /, `${cle} : ${phrase}`)
      assert.ok(phrase.length <= REPLIQUE_D_UNE_STRATE_MAX, `${cle} : ${phrase}`)
    }
  }
  // Un coup soufflé se dit avec la victoire, comme aux devinettes : « Battu du premier coup. » seul, sous deux
  // étoiles, se lisait comme un faux compte (vu au rendu, le même soir).
  const { bilanDe } = await import(client('views/puits/partie.ts').href)
  const cailloux = MOULES_OUVERTS.cailloux!
  const sept = FICHES_OUVERTES.find(x => x.moule === 'cailloux')!
  assert.equal(bilanDe(cailloux, sept, verifier(cailloux, sept), { coups: 3, defaites: 0 }), 'Battu du premier coup.')
  assert.equal(bilanDe(cailloux, sept, verifier(cailloux, sept), { coups: 3, defaites: 0, indices: 2 }), 'Battu du premier coup, avec 2 indices.')
  assert.equal(bilanDe(cailloux, sept, verifier(cailloux, sept), { coups: 3, defaites: 1, indices: 1 }), 'Battu à la 2ᵉ partie, avec un indice.')
  // Un duel gagné par un coup soufflé : le Sphinx propose d'en dire la stratégie — « l'indice m'a fait gagner, je n'ai
  // rien appris », quatre retours de la même tablée —, la note d'une énigme écrite figée avant qu'il la dise.
  const page = lire('views/PuitsApp.tsx')
  const pourquoi = page.indexOf("sur.info.socle === 'duel' && sur.moule && sur.fiche.explication?.length && rejouer(sur.moule, sur.fiche, sur.partie.graine, sur.gestes).indices > 0")
  assert.ok(pourquoi > 0, 'la question ne se pose qu’après un duel gagné par un indice, quand sa stratégie se dit')
  const suite = page.slice(pourquoi, pourquoi + 900)
  assert.match(suite, /Tu veux savoir pourquoi \? Tes gains s’arrêteront à cette note\./)
  assert.ok(suite.indexOf('api.puits.solutionVue(sur.fiche.id)') > 0 && suite.indexOf('api.puits.solutionVue(sur.fiche.id)') < suite.indexOf('montrerLaSolution(j)'), 'dit au serveur avant de montrer')
  // Un chemin n'a pas de tournant : son malheur se dit seul.
  const chemin = FICHES_OUVERTES.find(x => x.id === 'loup-chevre-chou')!
  assert.equal(apresUnCoup(MOULES_OUVERTS.traversee!, chemin, 7, [], { traverse: ['homme', 'chou'] }).perdue.tournant, undefined)
})

test('« Montre-moi » : l’exemple des rayons montre, joyaux visibles, ce que le serveur dit de chaque rayon — et la page le propose une fois par genre', async () => {
  // Le 5 décembre 2026 : « J'ai pas compris comment fonctionnaient les gemmes, un exemple concret pourrait aider. »
  const { EXEMPLES } = await import(client('views/puits/exemples/index.ts').href)
  const { SCENES_DE_RAYONS, COTE_DE_L_EXEMPLE } = await import(client('views/puits/exemples/rayons.ts').href)
  const { ExempleDeRayons, brinsDe, sceneEnMots } = await import(client('views/puits/exemples/Rayons.tsx').href)
  const { PLATEAUX } = await import(client('views/puits/plateaux/index.ts').href)
  // Un exemple est celui d'un genre qui se joue, en quelques pas ; chaque réplique tient sur deux lignes de la boîte.
  for (const [cle, exemple] of Object.entries(EXEMPLES) as [string, { pas: string[]; aToi: string }][]) {
    assert.ok(PLATEAUX[cle], `${cle} : un exemple sans plateau`)
    assert.ok(exemple.pas.length >= 2, `${cle} : un exemple d’un seul pas`)
    for (const dit of [...exemple.pas, exemple.aToi]) assert.ok(dit.replace(/\*/g, '').length <= 58, `${cle} : « ${dit} » passe deux lignes`)
  }
  assert.ok(EXEMPLES.rayons, 'les rayons ont leur exemple')

  // Chaque scène dit vrai : le rayon y devient ce que la règle du serveur en dit, par les dalles qu'elle dit — des
  // données écrites à la main, que rien d'autre ne tient. Et les trois issues du jeu y passent.
  const n = COTE_DE_L_EXEMPLE as number
  const issues = new Set<string>()
  for (const s of SCENES_DE_RAYONS as { dit: string; joyaux: number[]; entree: number; issue: 'absorbe' | 'revenu' | number; trajet: number[] }[]) {
    const joyaux = new Uint8Array(n * n)
    for (const c of s.joyaux) joyaux[c] = 1
    assert.equal(suivre(n, joyaux, s.entree), s.issue, s.dit)
    assert.deepEqual(trajetDe(n, joyaux, s.entree), s.trajet, s.dit)
    issues.add(typeof s.issue === 'number' ? 'ressorti' : s.issue)
    // À l'écran : ses joyaux visibles, le trajet tracé sur les dalles traversées, la scène dite en mots — et rien à toucher.
    const html = await rendre(ExempleDeRayons, { pas: SCENES_DE_RAYONS.indexOf(s) })
    assert.equal((html.match(/pz-ra-pose/g) ?? []).length, s.joyaux.length, 'ses joyaux se voient')
    assert.equal(brinsDe(n, s).size, new Set(s.trajet).size)
    assert.equal((html.match(/pz-ex-brin/g) ?? []).length, [...brinsDe(n, s).values()].reduce((somme: number, b: { cotes: Set<string> }) => somme + b.cotes.size, 0))
    assert.ok(html.includes(sceneEnMots(n, s)), sceneEnMots(n, s))
    assert.equal(/<button/.test(html), false, 'rien ne s’y touche : le Sphinx fait avancer les scènes')
  }
  assert.deepEqual([...issues].sort(), ['absorbe', 'ressorti', 'revenu'])
  // Là où il rebrousse chemin, un seul demi-rayon : il repart par où il est venu.
  const demiTour = SCENES_DE_RAYONS.find((s: { issue: unknown; trajet: number[] }) => s.issue === 'revenu' && s.trajet.length > 1)
  assert.deepEqual([...brinsDe(n, demiTour).get(demiTour.trajet[1]).cotes], ['o'])
  // Le trajet du serveur dit bien ce que `suivre` conclut : dans une chambre vide, un rayon traverse tout droit.
  assert.deepEqual(trajetDe(4, new Uint8Array(16), 13), [4, 5, 6, 7])
  assert.equal(suivre(4, new Uint8Array(16), 13), 5)

  // La page le propose à la première énigme du genre sur ce téléphone, puis à qui relit — retenu sous try/catch.
  const page = lire('views/PuitsApp.tsx')
  assert.match(page, /Je te montre sur un exemple \?/)
  assert.match(page, /try \{\s*const offerts = exemplesOfferts\(\)/)
  assert.match(page, /onRelire=\{\(\) => jouer\(j => raconterPuisJouer\(j, true, true\)\)\}/)
})

test('les gardiens dans le noir : ni rondes ni regards à l’écran — leur nez seul —, le rouge une fois pris, et « Montre-moi » gardien par gardien', async () => {
  // Le 6 décembre 2026, le propriétaire, d'une première maquette où tout était affiché : « tout est trop prévisible. Il
  // faudrait qu'on ne voie pas la détection des gardiens » ; puis, de la suivante : « une explication disponible sur les
  // différents types, que ce soit visuel », et « je veux que les gens y arrivent d'un coup ».
  const { PlateauDesGardiens, REGLES_DES_GARDIENS } = await import(client('views/puits/plateaux/Gardiens.tsx').href)
  const { EXEMPLES, exempleDe } = await import(client('views/puits/exemples/index.ts').href)
  const { ExempleDesGardiens } = await import(client('views/puits/exemples/Gardiens.tsx').href)
  const { ORDRE_DES_SCENES, SCENES_DES_GARDIENS, imagesDe, scenesDeLaSalle } = await import(client('views/puits/exemples/gardiens.ts').href)
  const { UNE_ETOILE_DE_MOINS } = await import(client('views/puits/partie.ts').href)
  const m = MOULES_OUVERTS.gardiens!
  const noires = GARDIENS.filter(f => f.noir)
  const veille = GARDIENS.find(f => f.id === 'gardiens-veille-2')!
  const muet = { agir: rien, dire: rien, fige: false }

  // Une salle de toujours : ses rondes en pointillés, la case devant chaque gardien en rouge — rien n'y a changé.
  const visible = await rendre(PlateauDesGardiens, { f: veille, e: m.depart(veille, 0), ...muet })
  assert.equal((visible.match(/pz-ga-ronde/g) ?? []).length, new Set(veille.gardiens.flatMap(g => g.ronde)).size)
  assert.equal((visible.match(/pz-ga-vue/g) ?? []).length, veille.gardiens.length)
  assert.match(visible, /Le rouge : là où ils regardent\./)
  assert.doesNotMatch(visible, /rotate\(|pz-ga-alerte|pz-ga-cle|pz-ga-scellee/)

  // Dans le noir : pas un pointillé, pas un rouge, à aucun moment du plus court chemin — un gardien par dessin, tourné
  // vers où il regarde ; l'oreille entend qui il est et vers où, jamais ce qu'il voit.
  for (const f of noires) {
    let e = m.depart(f, 0)
    const gardes = f.gardiens.length + (f.girouettes?.length ?? 0) + (f.curieux?.length ?? 0)
    for (const coup of [null, ...verifier(m, f).solution!.slice(0, -1)]) {
      if (coup) e = m.jouer(f, e, coup).etat
      const html = await rendre(PlateauDesGardiens, { f, e, ...muet })
      assert.doesNotMatch(html, /pz-ga-ronde|pz-ga-vue|regarde cette case|as été vu/, `${f.id} montre ce qu’elle cache`)
      // Deux gardiens qui se croisent sur une case n'y font qu'un dessin.
      const dessines = Math.min(gardes, new Set(gardiensLa(f, e).map(g => g.c)).size)
      assert.equal((html.match(/rotate\(/g) ?? []).length, dessines, `${f.id} : chaque gardien montre son nez`)
      assert.equal((html.match(/qui regarde vers (le haut|le bas|la gauche|la droite)/g) ?? []).length, dessines)
      assert.match(html, /Pris, tu perds une étoile\./)
      // La clé sur sa case et l'escalier éteint tant qu'on ne l'a pas ; ensuite, plus de clé au sol.
      assert.equal(/pz-ga-scellee/.test(html), e.cle === false, `${f.id} : l’escalier`)
      assert.equal(/pz-ga-cle/.test(html), e.cle === false)
    }
  }
  // Une fois pris, le plateau figé montre ce qui a vu — et cela seulement : la rangée de la girouette, ou la case fatale.
  const grandJeu = noires.at(-1)!
  const depart = m.depart(grandJeu, 0)
  const fatal = m.coups!(grandJeu, depart).map(coup => m.jouer(grandJeu, depart, coup).etat).find(e => priseDe(grandJeu, e))
  assert.ok(fatal, 'un premier pas du grand jeu fait prendre')
  const fige = await rendre(PlateauDesGardiens, { f: grandJeu, e: fatal, agir: rien, dire: rien, fige: true })
  assert.equal((fige.match(/pz-ga-vue/g) ?? []).length, priseDe(grandJeu, fatal)!.vues.length)
  assert.equal((fige.match(/c’est par là que tu as été vu/g) ?? []).length, priseDe(grandJeu, fatal)!.vues.length)
  assert.doesNotMatch(await rendre(PlateauDesGardiens, { f: grandJeu, e: fatal, ...muet }), /pz-ga-vue/, 'pas figé, rien ne se montre')
  // Le curieux qui a vu quelque chose porte son « ! », et l'oreille l'entend.
  const curieux = noires.find(f => f.id === 'gardiens-noir-3')!
  const vu = { ...m.depart(curieux, 0), curieux: [{ c: 14, d: 'g', m: 'va', k: 12, de: 14 }] }
  const alerte = await rendre(PlateauDesGardiens, { f: curieux, e: vu, ...muet })
  assert.match(alerte, /pz-ga-alerte/)
  assert.match(alerte, /le curieux, qui regarde vers la gauche : il t’a vu, et vient voir/)

  // Ce que le Sphinx redit d'un gardien touché, et la phrase d'une prise avec l'étoile qu'elle coûte : deux lignes de sa boîte.
  for (const phrase of Object.values(REGLES_DES_GARDIENS) as string[]) assert.ok(phrase.length <= REPLIQUE_D_UNE_STRATE_MAX, phrase)
  for (const sorte of ['rondier', 'girouette', 'curieux'] as const) {
    const le = NOMS_DES_GARDIENS[sorte][1]
    for (const phrase of [`Pris : ${le} est sur ta case.`, `Pris : tu as croisé ${le}.`, `Pris : juste devant ${le}.`, `Pris : ${le} t’a vu de loin.`]) assert.ok(`${phrase} ${UNE_ETOILE_DE_MOINS}`.length <= REPLIQUE_D_UNE_STRATE_MAX, phrase)
  }
  const page = lire('views/PuitsApp.tsx')
  assert.match(page, /sur\.fiche\.dUneTraite && r\.rejeu\.defaites === 1 \? UNE_ETOILE_DE_MOINS : ''/, 'la première prise dit l’étoile qu’elle coûte')

  // « Montre-moi » : une scène par gardien, dans une salle fabriquée pour lui. Ses images sortent de la règle : aucune
  // n'est une prise ni une sortie, et chacune montre ce que sa réplique annonce.
  assert.deepEqual(ORDRE_DES_SCENES, ['rondier', 'girouette', 'curieux', 'ecran'])
  assert.deepEqual(EXEMPLES.gardiens.pas, ORDRE_DES_SCENES.map((s: string) => SCENES_DES_GARDIENS[s].dit))
  for (const scene of ORDRE_DES_SCENES as string[]) {
    const { f, sansJoueur, mots } = SCENES_DES_GARDIENS[scene]
    const images = imagesDe(scene) as EtatDesGardiens[]
    assert.equal(images.length, SCENES_DES_GARDIENS[scene].gestes.length + 1, `${scene} : un pas refusé`)
    assert.ok(!GARDIENS.some(g => JSON.stringify([g.piliers, g.gardiens, g.girouettes, g.curieux]) === JSON.stringify([f.piliers, f.gardiens, f.girouettes, f.curieux])), `${scene} : une salle du Livre`)
    for (const e of images) assert.equal(m.fini(f, e), null, `${scene} : une image prise, ou sortie`)
    const html = await rendre(ExempleDesGardiens, { scene })
    assert.match(html, /pz-ga-vue/, `${scene} : ce qui prend se voit`)
    assert.ok(html.includes(lisible(mots)), `${scene} : la scène se dit en mots`)
    assert.equal(/<button/.test(html), false, `${scene} : rien ne s’y touche`)
    assert.equal(/<circle cx="12" cy="12" r="10"/.test(html), !sansJoueur, `${scene} : l’explorateur`)
  }
  // Le rondier : un tour de ronde, sans redire une image ; devant lui, toujours une case rouge, et une seule.
  const ronde = imagesDe('rondier') as EtatDesGardiens[]
  assert.equal(ronde.length, SCENES_DES_GARDIENS.rondier.f.gardiens[0].ronde.length)
  for (const e of ronde) assert.equal(ceQuIlsVoient(SCENES_DES_GARDIENS.rondier.f, e).pris.length, 1)
  // La girouette : ses quatre quarts de tour, et sa rangée qui s'arrête au pilier.
  const tours = (imagesDe('girouette') as EtatDesGardiens[]).map(e => ceQuIlsVoient(SCENES_DES_GARDIENS.girouette.f, e).pris)
  assert.equal(tours.length, 4)
  assert.equal(new Set(tours.map(String)).size, 4, 'quatre regards différents')
  assert.ok(tours.every(t => !t.includes(SCENES_DES_GARDIENS.girouette.f.piliers[0])))
  // Le curieux : il aperçoit, il vient jusqu'où il a vu, il rentre, et la boucle se referme à son poste.
  const venue = (imagesDe('curieux') as EtatDesGardiens[]).map(e => e.curieux![0]!)
  const poste = SCENES_DES_GARDIENS.curieux.f.curieux[0].poste
  assert.deepEqual([...new Set(venue.map(s => s.m))], ['poste', 'va', 'rentre'])
  const cible = venue.find(s => s.m === 'va')!.k
  assert.ok(venue.some(s => s.m === 'va' && s.c === cible), 'il va jusqu’où il a vu')
  assert.deepEqual([venue[0]!.c, venue.at(-1)!.c, venue.at(-1)!.m], [poste, poste, 'poste'])
  assert.match(await rendre(ExempleDesGardiens, { scene: 'curieux' }), /pz-ex-ga-intrigue/)
  // L'un cache l'autre : quand la girouette regarde sa rangée, l'explorateur y est — et n'est pas vu, le rondier entre eux.
  const ecran = SCENES_DES_GARDIENS.ecran.f as FicheDesGardiens
  const cachee = (imagesDe('ecran') as EtatDesGardiens[]).filter(e => gardiensLa(ecran, e).some(g => g.sorte === 'girouette' && g.d === 'd'))
  assert.equal(cachee.length, 1)
  assert.equal(Math.floor(cachee[0]!.ici / ecran.large), Math.floor(ecran.girouettes![0]!.poste / ecran.large), 'sur sa rangée')
  assert.ok(!ceQuIlsVoient(ecran, cachee[0]!).pris.includes(cachee[0]!.ici))
  assert.ok(priseDe({ ...ecran, gardiens: [] }, cachee[0]!), 'sans le rondier, il serait vu')

  // Ce que la page propose : rien pour une salle où tout se voit ; dans le noir, les gardiens de la salle que ce
  // téléphone n'a pas encore vus — retenus un par un — ; « Relire » les ramène tous. Les rayons, eux, une fois par genre.
  assert.deepEqual(scenesDeLaSalle(veille), [])
  assert.equal(exempleDe('gardiens', veille, [], true), null)
  assert.deepEqual(noires.map(f => scenesDeLaSalle(f)), [['rondier'], ['rondier', 'girouette', 'ecran'], ['curieux'], ['rondier', 'curieux', 'ecran'], ['girouette', 'curieux', 'ecran'], ['rondier', 'girouette', 'curieux', 'ecran']])
  const premiere = exempleDe('gardiens', noires[0], [], false)
  assert.deepEqual([premiere.cles, premiere.exemple.pas], [['gardiens:rondier'], [SCENES_DES_GARDIENS.rondier.dit]])
  assert.equal(premiere.exemple.question, 'Je te montre qui garde cette salle ?')
  assert.ok(premiere.exemple.aToi.length <= REPLIQUE_D_UNE_STRATE_MAX && premiere.exemple.question.length <= REPLIQUE_D_UNE_STRATE_MAX)
  assert.equal(exempleDe('gardiens', noires[0], ['gardiens:rondier'], false), null, 'déjà vu : il ne se repropose pas')
  assert.deepEqual(exempleDe('gardiens', noires[1], ['gardiens:rondier'], false).cles, ['gardiens:girouette', 'gardiens:ecran'])
  assert.deepEqual(exempleDe('gardiens', noires[1], ['gardiens:rondier', 'gardiens:girouette', 'gardiens:ecran'], true).cles, ['gardiens:rondier', 'gardiens:girouette', 'gardiens:ecran'])
  const scene = await rendre(exempleDe('gardiens', noires[1], ['gardiens:rondier'], false).exemple.Scene, { pas: 0 })
  assert.ok(scene.includes(lisible(SCENES_DES_GARDIENS.girouette.mots)), 'la première scène proposée est celle du gardien neuf')
  const rayons = FICHES_OUVERTES[0]!
  assert.deepEqual(exempleDe('rayons', rayons, [], false).cles, ['rayons'])
  assert.equal(exempleDe('rayons', rayons, ['rayons'], false), null)
  assert.equal(exempleDe('rayons', rayons, ['rayons'], true).exemple, EXEMPLES.rayons)
  assert.equal(exempleDe('lampes', rayons, [], true), null, 'un genre sans exemple')
  assert.match(page, /exempleDe\(sur\.info\.cle, sur\.fiche, exemplesOfferts\(\), relu\)/)
  assert.match(page, /for \(const cle of choix\.cles\) retenirLExemple\(cle\)/)
})

test('la margelle dit où il en est et tend ses trois cordes ; l’atelier range chaque énigme sous son socle, sans rien d’éteint', async () => {
  const { Margelle, Atelier } = await import(client('views/puits/Margelle.tsx').href)
  const gestes = { occupe: false, onCorde: rien, onInventee: rien, onReprendre: rien, onEnRoute: rien, onAtelier: rien, onAutresCordes: rien, onClassement: rien }
  const margelle = await rendre(Margelle, { page: PAGE, ...gestes })
  // Le palier, sa carotte de forage devant lui, et sa strate à la place du sourcil (les strates, le 29 novembre 2026 au soir).
  assert.match(margelle, /<h1[^>]*><span class="carotte" aria-hidden="true">(<span class="carotte-couche"[^>]*><\/span>)+<\/span>Palier 3<\/h1>/)
  assert.match(margelle, /<p class="pz-sourcil">Le Sable<\/p>/)
  assert.match(margelle, /<b>15 m<\/b> sous le sable · 1 énigme résolue/)
  // La prochaine récompense prend la place de ses énigmes résolues, dans la même ligne (le 30 novembre 2026) : un lien
  // qui fait parler le Sphinx — une ligne de plus faisait défiler le pire cas de la margelle.
  const avecLeProchain = await rendre(Margelle, { page: { ...PAGE, prochain: { palier: 25, cadeaux: [{ sorte: 'fond', nom: 'La Grotte calcaire' }, { sorte: 'trophee', nom: 'Le Spéléologue', metal: 1 }] } }, ...gestes })
  assert.match(avecLeProchain, /<b>15 m<\/b> sous le sable · <button type="button" class="pz-prochain">2 récompenses au palier 25<\/button><\/p>/)
  assert.doesNotMatch(avecLeProchain, /énigme résolue/)
  assert.equal([...margelle.matchAll(/class="pz-corde"/g)].length, 3)
  for (const titre of ['Les trois ogres et les trois moines', 'La fontaine et les deux cruches', 'Le pont et la lanterne']) assert.ok(margelle.includes(titre), titre)
  // Sa chute se lit sur chaque corde, et sa classe la dit à la feuille, qui allume les plus risquées : on choisit son risque.
  assert.deepEqual([...margelle.matchAll(/class="pz-chute pz-chute-(\d)">↓ ([^<]*)</g)].map(x => `${x[1]} ${x[2]}`), ['3 3 paliers', '2 2 paliers', '3 3 paliers', '2 2 paliers' /* la quatrième : celle que le Sphinx invente */])
  assert.match(margelle, /La plus sage descend|sous le sable/)
  assert.match(margelle, /L’atelier · 7 énigmes/)
  assert.match(margelle, /D’autres cordes/)
  // Le nom de qui l'a descellé se lit sur la margelle même, une énigme en route comprise ; à un palier, la ligne du fond
  // prend sa place — les deux ensemble faisaient défiler le pire cas de 71 px en 360 × 640 (le 29 novembre 2026).
  assert.doesNotMatch(margelle, /Descellé/)
  assert.match(await rendre(Margelle, { page: { ...PAGE, profondeur: 0, enRoute: [enRoute('dudeney-375', 'p')] }, ...gestes }), /Descellé par Ben, le premier à tenir ses douze maîtres\./)
  assert.match(margelle, /<a class="pz-sortie" href="\/">/)
  assert.doesNotMatch(margelle, /Reprendre/)
  // La margelle d'un nouveau venu, et une énigme laissée en route.
  const neuve = await rendre(Margelle, { page: { ...PAGE, profondeur: 0, faites: {}, ouvertPar: null, enRoute: [enRoute('dudeney-375', 'p')] }, ...gestes })
  assert.match(neuve, /<h1[^>]*>La margelle<\/h1>/)
  // Sans énigme en route, la margelle d'un nouveau venu dit le risque avant qu'il choisisse.
  assert.match(await rendre(Margelle, { page: { ...PAGE, profondeur: 0, faites: {}, ouvertPar: null }, ...gestes }), /La plus sage descend d’un palier, la plus dure de trois\./)
  assert.match(neuve, /Reprendre : Les cinq maris jaloux/)
  assert.doesNotMatch(neuve, /Reprendre ·/)
  assert.doesNotMatch(neuve, /Descellé/)
  // Plusieurs énigmes en route : un seul bouton, qui dit combien — et n'en nomme aucune.
  const plusieurs = await rendre(Margelle, { page: { ...PAGE, enRoute: [enRoute('dudeney-375', 'p'), enRoute('missionnaires', 'q', 4, 'puits'), enRoute('fontaine-5-3', 'r')] }, ...gestes })
  assert.match(plusieurs, /Reprendre · 3 énigmes en route/)
  assert.doesNotMatch(plusieurs, /Reprendre : /)
  assert.equal([...plusieurs.matchAll(/class="pz-reprendre"/g)].length, 1)
  // Une corde du palier déjà en route le dit, au lieu de son genre.
  assert.match(await rendre(Margelle, { page: { ...PAGE, enRoute: [enRoute('missionnaires', 'q', 4, 'puits')] }, ...gestes }), /class="pz-corde pz-en-route"[^>]*>.*?<span class="pz-cat">En route<\/span>/)
  // La quatrième corde : « Le Sphinx en invente une » paraît quand la page la porte, et pas sinon — sans dire son genre.
  assert.match(margelle, /class="pz-invente"[^>]*>.*?Le Sphinx en invente une/)
  assert.match(margelle, /class="pz-invente".*?↓ 2 paliers/)
  const sansInventee = await rendre(Margelle, { page: { ...PAGE, inventee: null }, ...gestes })
  assert.doesNotMatch(sansInventee, /pz-invente|Le Sphinx en invente une/)
  // Elle est déjà en route : elle le dit, et sa partie se reprend d'où qu'on la rouvre.
  assert.match(await rendre(Margelle, { page: { ...PAGE, enRoute: [{ ...enRoute('fontaine-5-3', 'z', 2, 'puits'), enigme: 'tiree-du-sphinx' }] }, ...gestes }), /class="pz-invente pz-en-route"[^>]*>.*?Celle du Sphinx, en route/)
  // Une demande en route : rien ne part deux fois. Les trois cordes, celle du Sphinx, l'atelier, « D'autres cordes » et « Classement ».
  assert.equal([...(await rendre(Margelle, { page: PAGE, ...gestes, occupe: true })).matchAll(/<button[^>]*disabled=""/g)].length, 7)
  assert.equal([...(await rendre(Margelle, { page: { ...PAGE, inventee: null }, ...gestes, occupe: true })).matchAll(/<button[^>]*disabled=""/g)].length, 6)
  // « Classement » : sur la ligne d'« Accueil », à droite, pas une ligne de plus — la margelle tient en 360 × 640 au pixel près.
  assert.match(margelle, /<div class="pz-barre"><a class="pz-sortie" href="\/">.*?Accueil<\/a><button type="button" class="pz-classement">.*?Classement<\/button><\/div>/)
  assert.equal([...margelle.matchAll(/Classement/g)].length, 1)

  // Deux parties (le 5 décembre 2026) : Le Livre — les énigmes écrites, qui valent un palier —, puis les inventions, à
  // part. Repliée, chaque catégorie tient sur sa ligne : dans le Livre, son nom et ce qu'on en a résolu, rien de ses
  // énigmes ; parmi les inventions, la même catégorie — fermée tant que son Livre n'est pas fini (le verrou du 5 décembre
  // 2026) : sa ligne dit ce qu'il lui reste, un cadenas à la place du chevron, et rien ne s'y déplie.
  const { cleDesInventions } = await import(client('views/puits/Margelle.tsx').href)
  const replie = await rendre(Atelier, { page: PAGE, occupe: false, onEnigme: rien, onTirer: rien, onReprendre: rien, onRetour: rien })
  const quiInventent = PAGE.moules.filter(m => m.tire)
  const traversees = DE_LA_PAGE.filter(f => f.moule === 'traversee').length
  assert.deepEqual([...replie.matchAll(/class="pz-ligne pz-categorie[^"]*" aria-expanded="(true|false)">.*?<span class="pz-nom">([^<]*)<\/span><span class="pz-detail">([^<]*)</g)].map(x => [x[1], x[2], lisible(x[3]!)]), [
    ['false', 'Les traversées', `1 sur ${traversees} résolues`],
    ['false', 'Les cruches', '0 sur 2 résolues'],
  ])
  assert.deepEqual([...replie.matchAll(/class="pz-ligne pz-categorie pz-ligne-fermee">.*?<span class="pz-nom">([^<]*)<\/span><span class="pz-detail">([^<]*)<\/span><\/span><svg[^>]*class="[^"]*pz-verrou/g)].map(x => [x[1], lisible(x[2]!)]), [
    ['Les traversées', `1 sur ${traversees} au Livre · à finir d’abord`],
    ['Les cruches', '0 sur 2 au Livre · à finir d’abord'],
  ])
  assert.equal(quiInventent.length, 2)
  // Sa ligne du Livre porte l'ancre où le verrou envoie.
  assert.match(replie, /<li id="pz-livre-cruches"><button type="button" class="pz-ligne pz-categorie" aria-expanded="false">/)
  const livre = replie.indexOf('<h2>Le Livre</h2>')
  assert.ok(livre >= 0 && livre < replie.indexOf('<h2>Mes inventions</h2>'), 'Le Livre d’abord, les inventions ensuite')
  // Chaque partie dit sa règle : ce qui fait descendre, ce qui ne le fait pas.
  assert.match(replie, /<h2>Le Livre<\/h2><p>[^<]*La première fois que tu en trouves une, tu descends d’un palier\.<\/p>/)
  assert.match(replie, /<h2>Mes inventions<\/h2><p>Finis un genre au Livre : [^<]*Ici, elles ne font pas descendre\.<\/p>/)
  for (const f of DE_LA_PAGE) assert.ok(!replie.includes(lisible(f.titre)), `${f.titre} se lit dans une catégorie repliée`)
  assert.match(replie, /<div class="pz-filtre" role="group"[^>]*><button type="button" aria-pressed="true">Toutes<\/button><button type="button" aria-pressed="false">À résoudre<\/button><\/div>/)
  // Dépliées : les deux catégories du Livre, et les mêmes parmi les inventions — sous une autre clé, l'une ne déplie pas l'autre.
  const soloDuLivre = await rendre(Atelier, { page: PAGE, occupe: false, onEnigme: rien, onTirer: rien, onReprendre: rien, onRetour: rien, ouvrir: ['cruches'] })
  assert.doesNotMatch(soloDuLivre, /class="pz-niveaux"/, 'dépliée dans le Livre, une catégorie ne déplie pas son invention')
  const atelier = await rendre(Atelier, { page: PAGE, occupe: false, onEnigme: rien, onTirer: rien, onReprendre: rien, onRetour: rien, ouvrir: ['traversee', 'cruches', ...quiInventent.map(m => cleDesInventions(m.cle))] })
  // Rien en route : pas de section « En route ».
  assert.doesNotMatch(atelier, /En route/)
  // En route, l'atelier les range en tête, avant le premier socle, chacune avec ses coups ; la corde du puits le dit.
  const route = await rendre(Atelier, { page: { ...PAGE, enRoute: [enRoute('missionnaires', 'q', 4, 'puits'), enRoute('dudeney-375', 'p')] }, occupe: false, onEnigme: rien, onTirer: rien, onReprendre: rien, onRetour: rien })
  const enTete = route.indexOf('<h2 class="pz-sourcil">En route</h2>')
  assert.ok(enTete >= 0, 'la section « En route » manque')
  assert.ok(enTete < route.indexOf('<h2>Le Livre</h2>') && enTete < route.indexOf('<h3 class="pz-sourcil">Le Chemin</h3>'), '« En route » passe après le Livre')
  assert.match(route, /4 coups joués · une corde du puits/)
  assert.match(route, /pas encore commencée/)
  assert.equal([...route.matchAll(/class="pz-ligne pz-en-route"/g)].length, 2)
  // Le mot du code (« moule ») ne se lit plus : on parle de catégories.
  const inventeuses = PAGE.moules.filter(m => m.tire).length
  assert.match(lisible(atelier), new RegExp(`<b>1</b> sur 7 énigmes écrites, et ${inventeuses} catégories? où j’en invente sans fin\\.</p>`))
  assert.doesNotMatch(atelier, /rien ne fait descendre/, 'l’atelier fait descendre : sa tête ne dit plus le contraire')
  assert.doesNotMatch(atelier, /moule/)
  assert.match(atelier, /<h3 class="pz-sourcil">Le Chemin<\/h3>/)
  for (const f of DE_LA_PAGE) assert.ok(atelier.includes(lisible(f.titre)), f.titre)
  // Trouvée, ses étoiles et son filet d'or ; ensablée, son pointillé, « À retenter » ; les autres, leur difficulté.
  assert.match(atelier, /class="pz-ligne pz-ligne-or"[^>]*>.*?aria-label="3 étoiles sur 3"/)
  assert.match(atelier, /class="pz-ligne pz-ligne-sable"[^>]*>.*?<span class="pz-detail">À retenter · /)
  assert.equal([...atelier.matchAll(/<span class="pz-points" role="img" aria-label="difficulté \d sur 5">/g)].length, 6, 'six énigmes à faire — et aucun niveau à choisir : ses deux genres sont fermés')
  assert.doesNotMatch(atelier, /class="pz-niveaux"/, 'un genre fermé n’offre aucun niveau, même retenu déplié')
  // Jamais faite, une énigme écrite dit le palier qu'elle vaut — pas l'ensablée, dont la solution s'est montrée, ni la trouvée.
  assert.equal([...atelier.matchAll(/<span class="pz-palier">↓ 1 palier<\/span>/g)].length, DE_LA_PAGE.length - 2, 'les cinq jamais faites')
  assert.doesNotMatch(atelier, /pz-ligne-sable"[^>]*>(?:(?!<\/button>).)*pz-palier/, 'une ensablée promet un palier')
  // Apprise — résolue après en avoir vu la solution (`gel` à 0) : résolue pour sa catégorie, sous une marque moins belle.
  const apprise = await rendre(Atelier, { page: { ...PAGE, faites: { ...PAGE.faites, 'fontaine-5-3': { e: 'or', etoiles: 2, gel: 0 } } }, occupe: false, onEnigme: rien, onTirer: rien, onReprendre: rien, onRetour: rien, ouvrir: ['cruches'] })
  assert.match(apprise, /class="pz-ligne pz-ligne-apprise"[^>]*>.*?<span class="pz-detail">Apprise · .*?aria-label="2 étoiles sur 3"/)
  assert.match(apprise, /<span class="pz-nom">Les cruches<\/span><span class="pz-detail">1 sur 2 résolues</)
  // L'atelier se souvient des catégories dépliées plus haut : la seule trouvée de la page garde son filet d'or, l'apprise n'en a pas.
  assert.equal([...apprise.matchAll(/class="pz-ligne pz-ligne-or"/g)].length, 1, 'une apprise n’a pas le filet d’or d’une trouvée')
  // Son Livre fini — une trouvée, une apprise : les deux comptent —, la catégorie invente : sa ligne reprend son socle et
  // « sans fin », et dépliée, le niveau se choisit, un bouton par niveau (il tournait au gré des répliques du Sphinx).
  // L'autre, pas finie, reste fermée.
  const [cruche, autreCruche] = DE_LA_PAGE.filter(f => f.moule === 'cruches').map(f => f.id) as [string, string]
  const ouvert = await rendre(Atelier, { page: { ...PAGE, faites: { ...PAGE.faites, [cruche]: { e: 'or', etoiles: 2, gel: 0 }, [autreCruche]: { e: 'or', etoiles: 3 } } }, occupe: false, onEnigme: rien, onTirer: rien, onReprendre: rien, onRetour: rien })
  assert.match(lisible(ouvert), new RegExp(`class="pz-ligne pz-categorie" aria-expanded="true">(?:(?!</button>).)*<span class="pz-nom">Les cruches</span><span class="pz-detail">${SOCLES.chemin.nom} · sans fin<`))
  assert.match(ouvert, /Je t’en invente une, de niveau :<\/span><div class="pz-niveaux" role="group" aria-label="M’en inventer une : Les cruches">/)
  assert.deepEqual([...ouvert.matchAll(/class="pz-niveau" aria-label="(Niveau \d sur 5)"/g)].map(x => x[1]), [1, 2, 3, 4, 5].map(n => `Niveau ${n} sur 5`))
  assert.deepEqual([...ouvert.matchAll(/class="pz-ligne pz-categorie pz-ligne-fermee">.*?<span class="pz-nom">([^<]*)</g)].map(x => x[1]), ['Les traversées'])
  // Le verrou ne s'ouvre pas en silence : le Sphinx le dit en revenant au puits, sur deux lignes de sa boîte au plus
  // — sous le nom de genre le plus long ; sur trois, la margelle défilerait.
  for (const m of [...Object.values(MOULES_OUVERTS), ...Object.values(MOULES_A_SECRET)].filter(x => x.tirer)) {
    assert.ok(ditLeGenreFini(m.nom).replace(/\*/g, '').length <= REPLIQUE_D_UNE_STRATE_MAX, ditLeGenreFini(m.nom))
    assert.ok(ditLeGenreFerme(m.nom).replace(/\*/g, '').length <= REPLIQUE_D_UNE_STRATE_MAX, ditLeGenreFerme(m.nom))
  }
  // Un genre fermé touché mène au Livre, et le Sphinx dit pourquoi : sans un mot, quatre joueurs sur cinq ne savaient
  // pas « si c'est verrouillé ou cassé » (la tablée du 5 décembre 2026).
  assert.match(lire('views/puits/Margelle.tsx'), /versLeLivre\(m\.cle\)\s+onFerme\?\.\(m\.nom\)/)
  assert.match(lire('views/PuitsApp.tsx'), /onFerme=\{nom => parler\(ditLeGenreFerme\(nom\)\)\}/)
  assert.match(lire('views/PuitsApp.tsx'), /if \(genreFini && quittee\) await dire\(j, ditLeGenreFini\(quittee\.info\.nom\)\)/)

  // Les devinettes en tête, sous « En route », hors de leur socle : sous La Lettre, le dernier, elles arrivaient après
  // vingt-trois catégories (Jeanne, la tablée du 30 novembre 2026).
  const devinettes = { cle: 'devinette', nom: 'Les devinettes', socle: 'lettre' as const, sorte: 'deviner' as const, tire: false, familles: [{ cle: 'populaire', nom: 'Populaires', dit: 'Des veillées.' }] }
  const uneDevinette: EnigmeProposee = { corde: { id: 'essai-devinette' }, enigme: 'cle-opaque', moule: 'devinette', famille: 'populaire', titre: 'Une devinette d’essai', niveau: 1, source: 'essai', chute: 1 }
  const avecDevinettes = await rendre(Atelier, {
    page: { ...PAGE, moules: [...PAGE.moules, devinettes], atelier: [...PAGE.atelier, uneDevinette], enRoute: [enRoute('missionnaires', 'q', 4)] },
    occupe: false, onEnigme: rien, onTirer: rien, onReprendre: rien, onRetour: rien,
  })
  const ou = (texte: string) => avecDevinettes.indexOf(texte)
  assert.ok(ou('<h2 class="pz-sourcil">En route</h2>') < ou('<h3 class="pz-sourcil">À deviner</h3>'), '« En route » d’abord')
  assert.ok(ou('<h3 class="pz-sourcil">À deviner</h3>') < ou('Les devinettes') && ou('Les devinettes') < ou('<h3 class="pz-sourcil">Le Chemin</h3>'), 'les devinettes avant le premier socle')
  // Une seule fois : plus sous leur socle, et pas parmi les inventions — elles ne s'inventent pas.
  assert.equal([...avecDevinettes.matchAll(/Les devinettes/g)].length, 1, 'une seule fois')
  assert.doesNotMatch(avecDevinettes, /<h3 class="pz-sourcil">La Lettre<\/h3>/, 'leur socle, vide sans elles, ne se montre pas')
})

test('la salle pose le plateau de son moule, compte ses coups, et ne garde plus d’issue quand on regarde la solution', async () => {
  const { Salle } = await import(client('views/puits/Salle.tsx').href)
  const m = MOULES_OUVERTS.traversee!
  const f = FICHES_OUVERTES.find(x => x.id === 'loup-chevre-chou')!
  const { compteurDe } = await import(client('views/puits/partie.ts').href)
  // La salle ne sait pas d'où viennent la fiche et l'état : la page les lui donne, avec ce que l'en-tête compte.
  const departDe = (moule: typeof m, fiche: typeof f) => {
    const r = rejouer(moule, fiche, 1, [])
    return { fiche, cle: moule.cle, nom: moule.nom, etat: r.etat, compteur: compteurDe(moule, fiche, verifier(moule, fiche), r) }
  }
  const props = {
    ...departDe(m, f), fige: false, solution: false, rang: 0,
    onAgir: rien, onDire: rien, onQuitter: rien, onRecommencer: rien, onRelire: rien, onLangueAuChat: rien,
  }
  const salle = await rendre(Salle, props)
  assert.match(salle, /<p class="pz-sourcil">Les traversées<\/p>/)
  assert.match(salle, /<p class="pz-compteur"><b>0<\/b>traversée · 7 au mieux<\/p>/)
  assert.match(salle, /Touche qui embarque, puis la barque\./)
  // Tout le monde au départ, la barque vide et éteinte : elle ne part pas seule.
  assert.equal([...salle.matchAll(/class="pz-tr-qui"/g)].length, 4)
  assert.match(salle, /<button type="button" class="pz-tr-part" disabled="">La barque · 2 places<\/button>/)
  for (const nom of ['L’homme', 'Le loup', 'La chèvre', 'Le chou']) assert.ok(salle.includes(`aria-label="${nom}"`), nom)
  // Ses outils, chacun son dessin et son mot ; « Annuler » et « Un indice » seulement quand la page les donne.
  const outils = (html: string) => [...html.matchAll(/<button type="button" class="pz-outil"[^>]*><span class="pz-outil-rond" aria-hidden="true"><svg[^>]*>.*?<\/svg><\/span><span>([^<]*)<\/span><\/button>/g)].map(x => x[1])
  assert.deepEqual(outils(salle), ['Du début', 'Relire', 'Langue au chat'])
  // « Du début » : le mot court, et l'oreille entend le geste entier, qui le contient.
  assert.match(salle, /<button type="button" class="pz-outil" aria-label="Recommencer du début">/)
  const aide = await rendre(Salle, { ...props, onAnnuler: rien, peutAnnuler: false, onIndice: rien })
  assert.deepEqual(outils(aide), ['Annuler', 'Du début', 'Un indice', 'Relire', 'Langue au chat'])
  assert.match(aide, /<button type="button" class="pz-outil" disabled=""><span class="pz-outil-rond"[^>]*><svg[^>]*>.*?<\/svg><\/span><span>Annuler<\/span>/, 'rien à annuler : éteint')
  // Quitter, en toutes lettres sous sa croix : l'énigme attend, on la reprend quand on veut.
  assert.match(salle, /<button type="button" class="pz-quitter" aria-label="Quitter l’énigme">.*?<span aria-hidden="true">Quitter<\/span><\/button>/)

  // Un malheur se regarde : le plateau montré n'est pas celui de la liste, et rien ne se touche.
  const malheur = await rendre(Salle, { ...props, etat: { rive: { homme: 1, loup: 0, chevre: 0, chou: 1 }, barque: 1, temps: 0 }, fige: true })
  // Chaque rive, un groupe à son nom (la tablée du 30 novembre 2026) : trois « Un moine » ne disaient pas où ils étaient.
  assert.match(malheur, /pz-tr-arrivee" role="group" aria-label="L’autre rive"><small aria-hidden="true">L’autre rive<\/small><button[^>]*aria-label="L’homme"[^>]*disabled=""/)
  assert.match(malheur, /class="pz-tr-rive" role="group" aria-label="Le départ">/)
  // La solution : son nom, plus d'issue ni de retour — on regarde.
  const solution = await rendre(Salle, { ...props, solution: true, fige: true })
  assert.match(solution, /<p class="pz-sourcil">La solution<\/p>/)
  assert.doesNotMatch(solution, /pz-outils|Quitter l’énigme/)
  // Tant qu'elle se rejoue coup par coup, « Passer » prend la place de la croix (la tablée du 30 novembre 2026 : des
  // dizaines de coups défilaient sans rien pour les sauter) ; rejouée, la place reste vide.
  assert.doesNotMatch(solution, /Passer/)
  const quiDefile = await rendre(Salle, { ...props, solution: true, fige: true, onPasser: rien })
  assert.match(quiDefile, /<button type="button" class="pz-quitter" aria-label="Passer : voir la fin de la solution">.*?<span aria-hidden="true">Passer<\/span><\/button>/)
  assert.doesNotMatch(quiDefile, /pz-outils/)

  // Les cruches : leur but en une phrase, une cruche par vase, la fontaine tant qu'on n'en tient aucune éteinte.
  const c = MOULES_OUVERTS.cruches!
  const fontaine = FICHES_OUVERTES.find(x => x.id === 'fontaine-5-3')!
  const cruches = await rendre(Salle, { ...props, ...departDe(c, fontaine) })
  assert.match(cruches, /Le but : 4 mesures dans l’une d’elles\./)
  assert.deepEqual([...cruches.matchAll(/aria-label="(La (?:grande|petite) : \d sur \d)"/g)].map(x => x[1]), ['La grande : 0 sur 5', 'La petite : 0 sur 3'])
  assert.match(cruches, /<button type="button" class="pz-bouton" disabled="">Remplir à la fontaine<\/button>/)

  // Une pose a ses deux aides, comme la page les lui donne (`PuitsApp.tsx`) : « Annuler », éteint tant que rien n'est
  // posé, et « Un indice » là où le Sphinx sait le trouver — pas au damier, dont certaines énigmes sont impossibles.
  const page = lire('views/PuitsApp.tsx')
  assert.match(page, /onAnnuler=\{jeu\.moule && peutAnnuler\(jeu\.moule\) \? annuler : undefined\}/)
  assert.match(page, /onIndice=\{jeu\.secret\?\.souffle \|\| \(jeu\.moule && jeu\.verdict\?\.ok && peutSouffler\(jeu\.moule\)\) \? souffler : undefined\}/)
  const aides = async (cle: string) => {
    const mp = MOULES_OUVERTS[cle]!
    const fp = FICHES_OUVERTES.find(x => x.moule === cle && !x.impossible)!
    const r = rejouer(mp, fp, 1, [])
    return outils(await rendre(Salle, { ...props, ...departDe(mp, fp), onAnnuler: peutAnnuler(mp) ? rien : undefined, peutAnnuler: r.coups > 0, onIndice: peutSouffler(mp) ? rien : undefined }))
  }
  for (const cle of ['echiquier', 'carre', 'allumettes']) assert.deepEqual(await aides(cle), ['Annuler', 'Du début', 'Un indice', 'Relire', 'Langue au chat'], cle)
  assert.deepEqual(await aides('damier'), ['Annuler', 'Du début', 'Relire', 'Langue au chat'])
})

test('aux allumettes, celle qu’on tient se repose d’un second toucher, et l’écran le dit — au pied du plateau comme à l’oreille', async () => {
  const { PlateauDAllumettes, TableDAllumettes, apresUnToucher } = await import(client('views/puits/plateaux/Allumettes.tsx').href)
  const m = MOULES_OUVERTS.allumettes!
  const f = FICHES_OUVERTES.find(x => x.moule === 'allumettes')!
  const e = m.depart(f, 0)
  const prise = e.occ.indexOf(1)
  const vide = e.occ.indexOf(0)
  // Rien en main : on prend, et l'égalité se lit.
  const libre = await rendre(PlateauDAllumettes, { f, e, agir: rien, dire: rien, fige: false })
  assert.match(libre, /<p>Touche une allumette pour la prendre\.<\/p>/)
  assert.doesNotMatch(libre, /Reposer|place d’origine|pz-al-main/)
  // Une allumette en main : le pied dit qu'elle se repose, et elle-même est le bouton qui la repose — enfoncée, comme un
  // passager à bord de la barque d'une traversée (la tablée du 30 novembre 2026 : rien ne le disait).
  const tenue = await rendre(TableDAllumettes, { f, e, fige: false, prise, onToucher: rien })
  assert.match(tenue, /<p>Pose-la sur une place en pointillé\. <span class="pz-al-repose">Touche-la pour la reposer\.<\/span><\/p>/)
  assert.match(tenue, /<button type="button" class="pz-al-main" aria-pressed="true" aria-label="Reposer l’allumette"><\/button>/)
  // Sa place d'origine ne se dit pas comme les autres places libres, qui gardent leur nom et leur position.
  assert.equal([...tenue.matchAll(/aria-label="Sa place d’origine : la reposer"/g)].length, 1)
  assert.match(tenue, /class="pz-al-vide pz-al-origine"[^>]*aria-label="Sa place d’origine : la reposer"/)
  assert.match(tenue, /class="pz-al-vide" [^>]*aria-label="(Chiffre \d|Signe d’opération|Signe égal), [^"]+"/)
  // Le toucher : reposer est un geste du plateau, jamais un coup — la règle refuse d'ailleurs de la poser où on l'a prise.
  assert.deepEqual(apresUnToucher(e.occ, prise, prise), { prise: null })
  assert.deepEqual(apresUnToucher(e.occ, null, prise), { prise })
  assert.deepEqual(apresUnToucher(e.occ, prise, vide), { coup: { deplace: [prise, vide] } })
  assert.ok('dire' in apresUnToucher(e.occ, null, vide), 'rien en main, une place libre ne reçoit rien')
  assert.ok(m.jouer(f, e, { deplace: [prise, prise] }).refus)
  // Sa cible tient 44 px : le bâtonnet dessiné n'en a que 9 de haut.
  const css = lire('views/puits/puits.css').replace(/\/\*[\s\S]*?\*\//g, '')
  assert.match(css, /\.pz-al-main \{[^}]*width: 52px; height: 44px;/)
})

test('sur l’accueil, le puits partage la rangée du Cabinet : pas une ligne de plus, leur nom entier à l’oreille — et scellé, il ne s’y montre pas', async () => {
  const { AccueilJouer, boutonDuPuits } = await import(client('components/AccueilDesRoles.tsx').href)
  const accueil = (props: object) => rendre(AccueilJouer, { enCours: [], onRejoindre: rien, lendemain: null, jour: { serie: 0, jours: [] }, cabinet: true, ...props })

  // Sans puits sur ce serveur — la production d'aujourd'hui —, rien ne change : le Cabinet garde sa rangée entière.
  const sans = await accueil({})
  assert.doesNotMatch(sans, /jouer-paire|puits/)
  assert.match(sans, /<b>Le Cabinet de curiosités<\/b>/)
  assert.match(sans, /aria-labelledby="jouer-seul" style="--jouer-part:5">/)

  // Avec lui : une paire, la dernière rangée de la carte « Seul », et toujours cinq parts.
  const avec = await accueil({ puits: {} })
  assert.match(avec, /aria-labelledby="jouer-seul" style="--jouer-part:5">/)
  const paire = avec.match(/<div class="jouer-paire jouer-duo">(.*?)<\/div><\/div><\/section>/)?.[1]
  assert.ok(paire, 'la paire ferme la carte « Seul »')
  assert.deepEqual([...paire.matchAll(/href="([^"]*)"/g)].map(x => x[1]), ['/cabinet', '/puits'])
  // Leur nom s'écrit court et se dit entier : la tablée et un lecteur d'écran les trouvent sous leur nom de toujours.
  assert.match(paire, /<b>Le Cabinet<span class="sr-only"> de curiosités<\/span><\/b>/)
  assert.match(paire, /<b>Le puits<span class="sr-only"> du Sphinx<\/span><\/b>/)
  assert.match(paire, /Un légendaire au bout/)
  assert.match(paire, /Un puits sans fond/)
  assert.doesNotMatch(paire, /gros-ferme/)
  // Une demi-rangée ne porte pas de pastille : ce qui l'attend se lit dans sa ligne.
  assert.doesNotMatch(paire, /pastille/)

  // Scellé pour lui, il ne se montre pas du tout : ni bouton éteint, ni un mot — l'accueil est celui d'avant, le Cabinet sur
  // sa rangée entière. Il paraîtra le jour où il s'ouvre.
  const scelle = await accueil({ puits: {}, etats: { puits: 'bientot' } })
  assert.equal(scelle, sans, 'scellé, l’accueil est celui d’un serveur sans puits')
  assert.doesNotMatch(scelle, /puits|Scellé/)
  // Qui l'essaie avant tout le monde le voit, et le lit ; une fois ouvert, une maintenance l'éteint sans le retirer.
  assert.match(await accueil({ puits: {}, etats: { puits: 'avant-premiere' } }), /href="\/puits".*En avant-première/)
  assert.match(await accueil({ puits: {}, etats: { puits: 'maintenance' } }), /class="gros-bouton gros-ferme" href="\/puits".*En maintenance/)
  // Ouvert, son palier et son énigme laissée.
  assert.match(await accueil({ puits: { profondeur: 7, enCours: 'Le pont et la lanterne' } }), /Énigme en cours/)
  assert.match(await accueil({ puits: { profondeur: 7 } }), /Palier 7/)
  // Le Cabinet fermé ici, le puits ouvert : il prend une rangée à lui, sous son nom entier.
  assert.match(await accueil({ cabinet: false, puits: {} }), /<b>Le puits du Sphinx<\/b>/)

  // L'essentiel d'une ligne tient à côté d'un titre, en 360 de large : une trentaine de caractères, pas plus.
  for (const ligne of [boutonDuPuits(undefined), boutonDuPuits({}, 'maintenance'), boutonDuPuits({}, 'avant-premiere'), boutonDuPuits({ profondeur: 128 }), boutonDuPuits({ profondeur: 128, enCours: 'x' })]) {
    assert.ok([...ligne.detail].length <= 24, `« ${ligne.detail} » ne tient pas dans une demi-rangée`)
  }

  // Sa feuille : une rangée de la carte, haute comme une ligne — pas comme les deux boutons d'« Entre amis ».
  const css = lire('styles.css')
  assert.match(css, /\.jouer-carte > \.jouer-paire \{ flex: 1 0 auto; border-top: 1px solid var\(--edge\); \}/)
  assert.match(css, /\.jouer-paire > \.gros-bouton \{ min-height: var\(--accueil-rang\);/)
})

test('l’annonce du descellement paraît dès la première image de l’accueil, une fois ; son titre passe à la ligne plutôt que de se couper', async () => {
  const { AnnoncesDeLAdministrateur } = await import(client('components/AccueilDesRoles.tsx').href)
  const annonce = { id: 'puits:puits', sorte: 'puits', par: 'Léa', toi: false, le: 1 }
  // Rendue dans Node, la page ne passe aucun effet : ce qui se lisait dans un effet arrivait une image après le reste, et
  // les boutons sautaient de 4 px en 360 × 640, de 48 dès 844 px de haut (`rendu-accueil.ts`, le 30 novembre 2026).
  const html = await rendre(AnnoncesDeLAdministrateur, { profileId: 'p-annonce', prenom: 'Tom', annonces: [annonce] })
  assert.match(html, /class="annonce-phrase annonce-puits"/)
  assert.match(html, /Le puits du Sphinx est descellé/)
  // Lue sans rien écrire : seul l'effet la retient comme vue. Vue sur ce téléphone, elle ne revient pas.
  assert.equal(memoire.get('quizz.annonces.vues.p-annonce'), undefined)
  memoire.set('quizz.annonces.vues.p-annonce', JSON.stringify(['puits:puits']))
  assert.equal(await rendre(AnnoncesDeLAdministrateur, { profileId: 'p-annonce', prenom: 'Tom', annonces: [annonce] }), '')
  // Au texte agrandi, Jeanne lisait « Le puits du Sphinx e… » : son titre, et lui seul, passe à la ligne.
  assert.match(lire('styles.css'), /\.annonce-puits \.annonce-phrase-texte b \{ white-space: normal; \}/)
})

test('la boîte du Sphinx se touche par un vrai bouton « Suite », la présentation se passe à qui l’a commencée, et la solution se passe', async () => {
  // La tablée du 30 novembre 2026 : quatre joueurs sur cinq ne voyaient pas qu'il fallait toucher la boîte, et le lecteur
  // d'écran n'avait rien à toucher. La page qui le demande a son bouton ; le Sphinx de l'accueil garde son ▼.
  const { BoiteDuSphinx } = await import(client('components/Sphinx.tsx').href)
  const boite = { replique: 'Approche.', calme: true, attend: true, son: false, onSon: rien }
  const avecSuite = await rendre(BoiteDuSphinx, { ...boite, onSuite: rien })
  assert.match(avecSuite, /<button type="button" class="sx-suite-bouton"><span>Suite<\/span><\/button>/)
  assert.doesNotMatch(avecSuite, /class="sx-suite"/)
  const accueil = await rendre(BoiteDuSphinx, boite)
  assert.match(accueil, /<span class="sx-suite" aria-hidden="true"><\/span>/)
  assert.doesNotMatch(accueil, /sx-suite-bouton/)
  // Sa feuille : une cible de 44 px, l'étiquette à cheval sur le filet du bas, visible à l'attente ou sous le focus du clavier.
  const feuille = readFileSync(client('components/sphinx.css'), 'utf8')
  assert.match(feuille, /\.sx-suite-bouton \{[^}]*min-width: 44px;\n  height: 44px;/)
  assert.match(feuille, /\.sx-attend \.sx-suite-bouton,\n\.sx-suite-bouton:focus-visible \{ opacity: 1; pointer-events: auto; \}/)
  // La page le branche sur ce qu'un toucher fait : le clic sur la scène ignore les boutons.
  const page = lire('views/PuitsApp.tsx')
  assert.match(page, /onSuite=\{avancer\}/)
  // La présentation se retient commencée dès sa première réplique, et finie au bout ; commencée à une visite d'avant,
  // « Passer la présentation » la saute.
  assert.match(page, /retenirLeSeuil\('0'\)\n\s+await dire\(j, 'Tu aimes les énigmes/)
  assert.match(page, /\{seuilDejaVu && \(\n\s+<button type="button" className="pz-lien" onClick=\{passerLeSeuil\}>\n\s+Passer la présentation/)
  // « Passer » la solution : l'attente s'interrompt et l'état final se pose, dans le même scénario — le retour au puits suit.
  assert.match(page, /onPasser=\{passerLaSolution \?\? undefined\}/)
  assert.match(page, /if \(passe\.fait\) poserLeJeu\(avant => \(avant \? \{ \.\.\.avant, gestes: solution\.map\(coup => \(\{ coup \}\)\) \} : avant\)\)/)
})

test('« D’un seul trait » se joue au lecteur d’écran : la figure en mots, chaque point dit où il mène, chaque trait se dit', async () => {
  // Hugo n'entendait que « Point 1 » à « Point 5 » (la tablée du 30 novembre 2026). Un triangle d'essai, qui ne gâche rien.
  const { PlateauDeTrait, figureEnMots, pointEnMots, dernierTraitEnMots } = await import(client('views/puits/plateaux/Trait.tsx').href)
  const f = { id: 'essai-triangle', moule: 'trait', niveau: 1, titre: 'Un triangle', source: 'essai', points: [[10, 10], [90, 10], [50, 90]], traits: [[0, 1], [1, 2], [2, 0]] }
  assert.equal(figureEnMots(f), 'Le point 1 est relié aux points 2 et 3. Le point 2 est relié aux points 1 et 3. Le point 3 est relié aux points 1 et 2.')
  const apres = { faits: [0], fin: 1, plume: 1, renonce: false }
  assert.equal(pointEnMots(f, apres, 0), 'Point 1 : libre vers le point 3')
  assert.equal(pointEnMots(f, apres, 1), 'Point 2 : libre vers le point 3')
  assert.equal(pointEnMots(f, { faits: [0, 1, 2], fin: 0, plume: 1, renonce: false }, 0), 'Point 1 : tous ses traits sont tracés')
  assert.equal(dernierTraitEnMots(f, apres), 'Trait du point 1 au point 2. 1 sur 3.')
  assert.equal(dernierTraitEnMots(f, { ...apres, fin: null }), 'Trait entre le point 1 et le point 2. 1 sur 3. Ton doigt est levé.')
  assert.equal(dernierTraitEnMots(f, { faits: [], fin: null, plume: 0, renonce: false }), '')
  // Le plateau : la figure décrit son groupe, chaque point dit son chemin, une région dit le trait tracé.
  const html = await rendre(PlateauDeTrait, { f, e: apres, agir: rien, dire: rien, fige: false })
  assert.match(html, /role="group" aria-label="Une figure de 3 points et 3 traits" aria-describedby="([^"]+)"><p id="\1" class="sr-only">Le point 1 est relié/)
  assert.match(html, /<p class="sr-only" aria-live="polite">/)
  assert.match(html, /aria-label="Point 2 : libre vers le point 3" aria-pressed="true"/)
})

test('la fin d’une énigme tient sous le Sphinx : sa source en deux lignes, rien de coupé en haut, et « Continuer » collé au bas du cadre quand elle le dépasse', async () => {
  const page = lire('views/PuitsApp.tsx')
  const css = lire('views/puits/puits.css').replace(/\/\*[\s\S]*?\*\//g, '')
  const regle = (selecteur: string) => css.match(new RegExp(`(?:^|\\})\\s*${selecteur.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\{([^}]*)\\}`, 'm'))?.[1] ?? ''
  // La source, deux lignes au plus : celle d'une devinette en prenait sept en 360 × 640, et « Continuer » passait sous
  // le Sphinx (le 29 novembre 2026). Le récit l'a montrée entière.
  assert.match(page, /vue\.fin\.issue === 'gagnee' \? <p className="pz-source">\{espacesFines\(jeu\.fiche\.source\)\}<\/p>/)
  assert.match(regle('.pz-gain .pz-source'), /-webkit-line-clamp: 2; line-clamp: 2; overflow: hidden;/)
  // Centré tant qu'il tient, en haut dès qu'il déborde : centré, le haut d'une fin chargée d'un Divin se coupait hors
  // d'atteinte du défilement.
  assert.match(regle('.pz-centre'), /align-content: safe center;/)
  // « Continuer » dans la pièce qui le colle au bas du cadre : sans fond ni ombre à sa place, son voile une fois collé.
  assert.match(page, /<GesteColle>\s*<button type="button" className="pz-bouton pz-continuer" onClick=\{avancer\}>\s*Continuer/)
  assert.match(regle('.pz-gain > .pz-geste'), /background: none; box-shadow: none;/)
  assert.match(regle('.pz-gain > .pz-geste.pz-colle'), /background: var\(--sx-nuit\);/)
  const { GesteColle } = await import(client('views/puits/Pieces.tsx').href)
  assert.equal(await rendre(GesteColle, { children: 'Continuer' }), '<div class="pz-geste">Continuer</div>')
  // « Le porter » se touche sur 44 px sans hausser la dernière ligne de la légende d'un Divin.
  assert.match(regle('.pz-divin a'), /min-height: 44px; margin: -12px 0; padding: 12px 6px;/)
})

test('la page ne fait venir ses feuilles qu’à la demande, et sa feuille ne vise que les siens, sans un texte sous onze pixels', async () => {
  // Aucun composant n'importe une feuille : rendu dans Node, l'import lèverait — c'est le chargeur qui les fait venir.
  for (const f of ['views/PuitsApp.tsx', 'views/puits/Margelle.tsx', 'views/puits/Profonds.tsx', 'views/puits/Salle.tsx', 'views/puits/Pieces.tsx', 'views/puits/partie.ts', 'views/puits/plateaux/index.ts', 'views/puits/plateaux/Traversee.tsx', 'views/puits/plateaux/Cruches.tsx']) {
    assert.doesNotMatch(lire(f), /import[^\n]*\.css['"]/, `${f} importe une feuille`)
  }
  assert.match(lire('puits.ts'), /aLaDemande\(\(\) => Promise\.all\(\[import\('\.\/components\/sphinx\.css'\), import\('\.\/views\/puits\/puits\.css'\)\]\)/)
  // La page elle-même ne part qu'à son adresse : l'accueil n'en télécharge rien.
  assert.match(lire('main.tsx'), /const PuitsApp = \(\) => import\('\.\/views\/PuitsApp'\)/)
  assert.doesNotMatch(lire('components/AccueilDesRoles.tsx'), /from '[^']*(views\/puits|PuitsApp|shared\/puits\/(catalogue|socle|moules))/)

  const css = lire('views/puits/puits.css').replace(/\/\*[\s\S]*?\*\//g, '')
  // Chaque règle vise la scène du puits : une classe à elle (`pz-`), ou une pièce du Sphinx sous sa scène.
  for (const [, selecteurs] of css.matchAll(/(?:^|\})\s*([^{}@]+)\{/g)) {
    for (const s of selecteurs!.split(',').map(x => x.trim()).filter(Boolean)) {
      if (/^(from|to|\d+%)/.test(s)) continue
      // Un nom de balise devant sa classe reste une règle du puits (`button.pz-gr-pierre` : une pierre qu'on touche).
      assert.match(s, /^[a-z]*\.pz-/, `« ${s} » ne commence pas par une classe du puits`)
    }
  }
  // Aucun texte sous 0,6875 rem (onze pixels), et aucune taille en pixels : le texte agrandi agrandit le puits.
  for (const [, taille, unite] of css.matchAll(/font(?:-size)?:[^;{}]*?(\d*\.?\d+)(rem|px|em)\b/g)) {
    assert.notEqual(unite, 'px', `une police en pixels (${taille}px)`)
    if (unite === 'rem') assert.ok(Number(taille) >= 0.6875, `un texte de ${taille} rem`)
  }
  // Sans profil, l'écran dit comment entrer — le chemin anonyme n'est fermé nulle part ailleurs.
  const { EcranSansPuits } = await import(client('views/PuitsApp.tsx').href)
  const anonyme = await rendre(EcranSansPuits, { sorte: 'anonyme', motif: 'Connecte-toi à ton profil pour descendre au puits' })
  assert.match(anonyme, /href="\/\?next=%2Fpuits"[^>]*>Me connecter/)
  assert.match(anonyme, /href="\/\?creer=1&amp;next=%2Fpuits"[^>]*>Créer mon profil/)
})
