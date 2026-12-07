// « Ton année », côté téléphone (`client/src/views/AnneeApp.tsx`) : ce qui ne
// se voit qu'en lisant le code ou en rendant ses écrans dans Node — les écrans
// qui existent selon l'année, la révélation de la personnalité et ce qu'elle
// tait avant la barre, l'état final d'emblée sous « moins de mouvement », la
// descente cran par cran, l'affiche, l'annonce de l'accueil jamais retenue sur
// le téléphone, et le lien sous « Ma carrière » seulement page ouverte. Ce qui
// tient à l'écran se mesure au navigateur (`scripts/rendu-annee.ts`).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import React from 'react'
import type { AnneeDUnJoueur } from '../../shared/annee'
import type { AnnonceDeLAdministrateur } from '../../shared/profil'

const memoire = new Map<string, string>()
let mouvementReduit = false
let stockageRefuse = false
Object.assign(globalThis, {
  React,
  window: { location: { pathname: '/annee', search: '', hash: '', origin: 'http://banc', host: 'banc' }, addEventListener: () => {} },
  // La page servie dit « Ton année » bientôt disponible : la carrière ne doit pas y mener.
  document: { addEventListener: () => {}, visibilityState: 'visible', hidden: false, querySelector: (s: string) => (s === 'meta[name="bientot"]' ? { getAttribute: () => 'annee' } : null) },
  matchMedia: (q: string) => ({ matches: q.includes('reduce') && mouvementReduit }),
  localStorage: {
    getItem: (k: string) => {
      if (stockageRefuse) throw new Error('refusé')
      return memoire.get(k) ?? null
    },
    setItem: (k: string, v: string) => {
      if (stockageRefuse) throw new Error('refusé')
      memoire.set(k, v)
    },
    removeItem: (k: string) => memoire.delete(k),
  },
})
const client = (f: string) => new URL(`../../client/src/${f}`, import.meta.url)
const lire = (f: string) => readFileSync(client(f), 'utf8')
const lisible = (s: string) => s.replace(/[  ]/g, ' ')
const rendre = async (element: React.ReactElement) => {
  const { renderToStaticMarkup } = await import('react-dom/server')
  return lisible(renderToStaticMarkup(element))
}

/** Une année entière, chaque section remplie. */
const ANNEE: AnneeDUnJoueur = {
  annee: 2026,
  joueur: { nom: 'Léa', avatar: '🦄', legendaire: 'lg:phenix', finition: 'or' },
  ouverture: { depuis: '2026-09-24', joursActifs: 87 },
  total: { questions: 2392, parMode: [{ mode: 'campagne', questions: 980 }, { mode: 'jour', questions: 640 }], plusQue: 0.91, jalon: { justes: 1000, le: '2026-11-03' } },
  soirees: { nombre: 14, quizGagnes: 3, podiums: 6, parMois: [0, 0, 0, 0, 0, 0, 0, 0, 3, 4, 5, 2], hotes: 4, qg: { nom: 'Hugo', soirees: 7 }, plusGrande: { le: '2026-10-31', invites: 18, chez: 'Inès' } },
  reflexe: { record: { ms: 740, question: { texte: 'La capitale de l’Australie ?', reponse: 'Canberra', le: '2026-11-08', chez: 'Hugo' } }, moyenMs: 3100, plusVifQue: 0.84, histogramme: Array.from({ length: 20 }, (_, k) => 20 - k) },
  categories: { reine: { categorie: 'Cinéma & séries', qcm: 196, justes: 159 }, beteNoire: { categorie: 'Sciences', qcm: 124, justes: 47, progres: 0.12 } },
  genie: { coup: { texte: 'Les Simpson ?', reponse: '1989', le: '2026-11-22', chez: 'Inès', salle: 24, justes: 2 }, piege: { texte: 'Une araignée ?', reponse: '8', le: '2026-10-12', chez: null, part: 0.96 } },
  calendrier: { jours: ['2026-11-01', '2026-11-02', '2026-11-03'], serie: 3, heure: 23 * 60 + 12, jourFetiche: { jour: 6, fois: 14, sur: 15 }, champion: 2 },
  rival: { adversaire: { nom: 'Hugo', avatar: '🦊' }, duels: 12, victoires: 7, defaites: 5 },
  duels: { nombre: 31, victoires: 18, coteMax: { cote: 1142, le: '2026-11-28' } },
  acolyte: { ami: { nom: 'Camille', avatar: '🦉' }, soirees: 11, podiumsEnsemble: 2, devant: 9 },
  collection: { avatars: 23, legendaires: ['lg:phenix'], compagnon: { nom: 'Nox', espece: 'loup', depuis: '2026-11-19' }, depenses: 3800, plusBelAchat: { nom: 'Aurore', prix: 1500 } },
  personnalite: { cle: 'licorne', emoji: '🦄', nom: 'La Licorne imprévisible', phrase: 'Quand toute la salle se trompe, toi, tu sais.', traits: [{ emoji: '🦄', label: 'Coups de génie' }], ont: 3, sur: 342, rarete: 'legendaire' },
}

test('chaque écran n’existe que si sa section a de quoi le remplir : douze pour une année pleine, cinq pour le seul quiz du jour', async () => {
  const { ecransDe } = await import(client('views/annee/recit.ts').href)
  assert.deepEqual(ecransDe(ANNEE), ['ouverture', 'total', 'soirees', 'reflexe', 'categories', 'genie', 'calendrier', 'rival', 'acolyte', 'collection', 'personnalite', 'recap'])
  const seulLeJour: AnneeDUnJoueur = { ...ANNEE, soirees: null, reflexe: null, categories: null, genie: null, rival: null, duels: null, acolyte: null, collection: null }
  assert.deepEqual(ecransDe(seulLeJour), ['ouverture', 'total', 'calendrier', 'personnalite', 'recap'])
  // Des duels sans rival : l'écran des duels reste, à lui seul.
  assert.ok(ecransDe({ ...seulLeJour, duels: { nombre: 4, victoires: 1, coteMax: null } }).includes('rival'))
})

test('la révélation ne dit rien de la rareté avant la barre : ni effet, ni badge, ni lueur irisée — 100 % au départ', async () => {
  mouvementReduit = false
  const { Calme } = await import(client('views/annee/Ecrans.tsx').href)
  const { EcranPersonnalite } = await import(client('views/annee/Personnalite.tsx').href)
  for (const rarete of ['commune', 'legendaire', 'unique'] as const) {
    const html = await rendre(React.createElement(Calme.Provider, { value: false }, React.createElement(EcranPersonnalite, { a: { ...ANNEE, personnalite: { ...ANNEE.personnalite, rarete } }, onFini: () => {}, poserLaRetenue: () => {} })))
    assert.match(html, /an-phase-carte/, rarete)
    // `an-fx-fond`, le cadre des effets, est là d'emblée — vide.
    assert.doesNotMatch(html, /an-fx-(?!fond)/, `${rarete} : aucun effet avant le verdict`)
    assert.doesNotMatch(html, /an-badge/, `${rarete} : la rareté ne tombe qu’à la fin`)
    assert.match(html, /<span>100 %<\/span>/, `${rarete} : la barre part de 100 %`)
    assert.equal([...html.matchAll(/an-cran an-passe/g)].length, 0, `${rarete} : aucun cran allumé`)
  }
  // Le lecteur d'écran, lui, lit le verdict d'emblée : la barre lui est cachée.
  const html = await rendre(React.createElement(Calme.Provider, { value: false }, React.createElement(EcranPersonnalite, { a: ANNEE, onFini: () => {}, poserLaRetenue: () => {} })))
  assert.match(html, /<p class="sr-only">Rareté : Légendaire\. Presque introuvable : 3 joueurs sur 342 ont cette personnalité\.<\/p>/)
  // La lueur irisée de l'Unique est sous la classe de son effet, jamais sous celle de sa rareté, posée dès la carte.
  const css = lire('views/annee/annee.css')
  assert.doesNotMatch(css, /\.an-r-[a-z]+ /, 'aucune règle sous la classe de la rareté : elle est là avant la barre')
})

test('sous « moins de mouvement », l’état final d’emblée : la part, la rareté, ses effets, ses crans — et la page n’avance pas seule', async () => {
  const { Calme } = await import(client('views/annee/Ecrans.tsx').href)
  const { EcranPersonnalite } = await import(client('views/annee/Personnalite.tsx').href)
  const html = await rendre(React.createElement(Calme.Provider, { value: true }, React.createElement(EcranPersonnalite, { a: ANNEE, onFini: () => {}, poserLaRetenue: () => {} })))
  assert.match(html, /an-phase-fini/)
  assert.match(html, /<span>0,9 %<\/span>/, 'la part, 3 sur 342')
  assert.match(html, /an-badge an-badge-legendaire[^>]*>Légendaire</)
  for (const effet of ['lueur', 'reflet', 'paillettes', 'holo', 'rayons', 'confettis']) assert.match(html, new RegExp(`an-fx-${effet}`), effet)
  assert.doesNotMatch(html, /an-fx-couronne/, 'la couronne est à l’Unique seul')
  assert.equal([...html.matchAll(/an-cran an-passe/g)].length, 4, 'ses quatre crans passés, allumés')
  // La feuille : sous « moins de mouvement », plus rien ne bouge — les retards des entrées laissaient l'écran vide.
  const css = lire('views/annee/annee.css')
  const calme = css.slice(css.lastIndexOf('@media (prefers-reduced-motion: reduce)'))
  assert.match(calme, /\.an-page \*,\s*\.an-page \*::before,\s*\.an-page \*::after \{\s*animation: none !important;/)
  // La page : sous « moins de mouvement », pas de pause à proposer — rien n'avance seul —, la barre de l'écran pleine.
  const { Histoires } = await import(client('views/AnneeApp.tsx').href)
  mouvementReduit = true
  const calmePage = await rendre(React.createElement(Histoires, { annee: ANNEE }))
  mouvementReduit = false
  const vivante = await rendre(React.createElement(Histoires, { annee: ANNEE }))
  assert.doesNotMatch(calmePage, /aria-label="Pause"/)
  assert.match(vivante, /aria-pressed="false" aria-label="Pause"/)
  assert.match(calmePage, /<div class="an-page an-calme">/)
  assert.match(calmePage, /<i><b style="width:100%"><\/b><\/i>/, 'la barre du premier écran, pleine : il ne se remplit pas')
  assert.match(lire('views/AnneeApp.tsx'), /if \(calme \|\| dernier \|\| bloque \|\| pause \|\| tenu\) return/, 'l’écran n’avance jamais seul sous « moins de mouvement », ni avant la fin de la révélation')
})

test('sans part à comparer, une phrase et pas de barre', async () => {
  const { Calme } = await import(client('views/annee/Ecrans.tsx').href)
  const { EcranPersonnalite } = await import(client('views/annee/Personnalite.tsx').href)
  const html = await rendre(React.createElement(Calme.Provider, { value: true }, React.createElement(EcranPersonnalite, { a: { ...ANNEE, personnalite: { ...ANNEE.personnalite, ont: 2, sur: 6, rarete: null } }, onFini: () => {}, poserLaRetenue: () => {} })))
  assert.match(html, /Trop peu de joueurs cette année pour comparer\./)
  assert.doesNotMatch(html, /an-barre|an-badge|an-fx-(?!fond)/)
})

test('plus on est rare, plus ça brille : chaque rareté garde les effets de celles d’en dessous', async () => {
  const { effetsDe, ORDRE_DES_RARETES } = await import(client('views/annee/recit.ts').href)
  assert.deepEqual(effetsDe('commune'), ['lueur'])
  assert.deepEqual(effetsDe(null), [])
  for (let i = 1; i < ORDRE_DES_RARETES.length; i++) {
    const avant: string[] = effetsDe(ORDRE_DES_RARETES[i - 1])
    const ici: string[] = effetsDe(ORDRE_DES_RARETES[i])
    assert.ok(avant.every(e => ici.includes(e)) && ici.length > avant.length, ORDRE_DES_RARETES[i])
  }
  assert.ok(effetsDe('unique').includes('couronne') && effetsDe('legendaire').includes('rayons') && effetsDe('epique').includes('holo'))
})

test('la descente s’arrête sur chaque cran qu’elle passe, de plus en plus longtemps, et finit sur la part', async () => {
  const { planDeLaDescente, positionDansLaDescente, CRANS_DE_LA_BARRE } = await import(client('views/annee/recit.ts').href)
  const { positionSurLaBarre } = await import('../../shared/annee')
  const commune = planDeLaDescente(positionSurLaBarre(0.31))
  assert.equal(commune.etapes.length, 1, 'une Commune ne passe aucun cran')
  const cible = positionSurLaBarre(1 / 342)
  const unique = planDeLaDescente(cible)
  assert.equal(unique.etapes.length, CRANS_DE_LA_BARRE.length + 1, 'l’Unique passe les quatre crans')
  assert.ok(unique.dureeMs > commune.dureeMs + 2000)
  // Les arrêts : entre deux étapes, la barre se tient sur le cran, et chaque arrêt dure plus que le précédent.
  const arrets = unique.etapes.slice(1).map((e: { debutMs: number }, i: number) => e.debutMs - (unique.etapes[i].debutMs + unique.etapes[i].dureeMs))
  assert.ok(arrets.every((a: number, i: number) => a > 0 && (i === 0 || a > arrets[i - 1])), `des arrêts qui s’allongent : ${arrets}`)
  const premier = unique.etapes[0]
  assert.equal(positionDansLaDescente(unique, premier.debutMs + premier.dureeMs + arrets[0] / 2), CRANS_DE_LA_BARRE[0].position, 'arrêtée sur le cran des 20 %')
  // Elle ne remonte jamais, et finit sur la part.
  let avant = 1
  for (let t = 0; t <= unique.dureeMs; t += 50) {
    const p = positionDansLaDescente(unique, t)
    assert.ok(p <= avant + 1e-9, `à ${t} ms`)
    avant = p
  }
  assert.equal(positionDansLaDescente(unique, unique.dureeMs + 1000), cible)
})

test('l’affiche : ses chiffres, sa personnalité et sa rareté, l’emoji porté — sous un légendaire, sa peinture, jamais l’emoji d’en dessous', async () => {
  const { donneesDeLAffiche, texteDeLAffiche } = await import(client('views/annee/affiche.ts').href)
  const d = donneesDeLAffiche(ANNEE)
  assert.equal(d.emoji, null, 'Léa porte le Phénix : pas l’emoji d’en dessous')
  assert.equal(donneesDeLAffiche({ ...ANNEE, joueur: { nom: 'Tom', avatar: '🐻' } }).emoji, '🐻')
  // L'image qu'on poste montre le Phénix peint, rare sous son Éclat ; un emoji porté n'a pas de peinture.
  assert.match(d.peinture ?? '', /^\/medaillons\/phenix-art-512\./)
  assert.match(donneesDeLAffiche({ ...ANNEE, joueur: { ...ANNEE.joueur, eclat: true } }).peinture ?? '', /^\/medaillons\/phenix-rare-512\./)
  assert.equal(donneesDeLAffiche({ ...ANNEE, joueur: { nom: 'Tom', avatar: '🐻' } }).peinture, null)
  assert.equal(d.personnalite.rarete, 'Légendaire · 0,9 % des joueurs')
  assert.deepEqual(
    d.chiffres.map((c: { titre: string }) => c.titre),
    ['Questions', 'Soirées', 'Série', 'Réflexe', 'Catégorie reine', 'Adversaire'],
  )
  assert.match(lisible(texteDeLAffiche(d)), /^Mon année FiestApp 2026, Léa\. La Licorne imprévisible, Légendaire · 0,9 % des joueurs\. Questions : 2392 \(top 9 %\)/)
})

test('l’hôte se dit « chez Hugo » : le serveur ne donne que son prénom', async () => {
  const { chezQui, ouLaQuestion, pointsDeProgres } = await import(client('views/annee/recit.ts').href)
  assert.equal(chezQui('Hugo'), 'chez Hugo')
  assert.equal(chezQui('chez Hugo'), 'chez Hugo')
  assert.equal(lisible(ouLaQuestion({ texte: '?', reponse: null, le: '2026-11-08', chez: 'Hugo' })), 'Soirée du 8 novembre, chez Hugo')
  assert.equal(lisible(ouLaQuestion({ texte: '?', reponse: null, le: '2026-11-01', chez: null })), 'Quiz du jour du 1er novembre')
  // Le progrès d'une bête noire : un écart de parts, dit en points, et seulement s'il monte.
  assert.equal(pointsDeProgres(0.3), 30)
  assert.equal(pointsDeProgres(-0.1), null)
  assert.equal(pointsDeProgres(null), null)
})

test('l’annonce de son année ne se retient jamais sur le téléphone : elle revient tant que le serveur la renvoie', async () => {
  const { annoncesPasVues, retenirCommeVues } = await import(client('components/AccueilDesRoles.tsx').href)
  const annee: AnnonceDeLAdministrateur = { id: 'annee:2026', sorte: 'annee', annee: 2026 }
  const puits: AnnonceDeLAdministrateur = { id: 'puits:puits', sorte: 'puits', par: null, toi: false, le: 1 }
  memoire.clear()
  retenirCommeVues('p1', [annee, puits])
  assert.deepEqual(JSON.parse(memoire.get('quizz.annonces.vues.p1')!), ['puits:puits'], 'le puits, une fois ; son année, jamais')
  assert.deepEqual(annoncesPasVues('p1', [annee, puits]).map((a: AnnonceDeLAdministrateur) => a.id), ['annee:2026'])
  // Même retenue par une page d'avant, elle revient.
  memoire.set('quizz.annonces.vues.p1', JSON.stringify(['annee:2026', 'puits:puits']))
  assert.deepEqual(annoncesPasVues('p1', [annee, puits]).map((a: AnnonceDeLAdministrateur) => a.id), ['annee:2026'])
  // Sans stockage, les autres se taisent ; son année, que le serveur éteint lui-même, reste.
  stockageRefuse = true
  try {
    assert.deepEqual(annoncesPasVues('p1', [annee, puits]).map((a: AnnonceDeLAdministrateur) => a.id), ['annee:2026'])
  } finally {
    stockageRefuse = false
  }
  // Son bandeau : « Ton année 2026 est prête », « Voir mon année ».
  const { CarteDeLAdministrateur } = await import(client('components/CarteDeLAdministrateur.tsx').href)
  const html = await rendre(React.createElement(CarteDeLAdministrateur, { annonce: annee, prenom: 'Léa', onRanger: () => {} }))
  assert.match(html, /<li class="annonce-phrase annonce-annee">/)
  assert.match(html, /aria-label="Ton année 2026 est prête\. Tes chiffres et ta personnalité\. Voir mon année"/)
  assert.match(lire('components/AccueilDesRoles.tsx'), /a\.sorte === 'annee'\s*\? \(\) => window\.location\.assign\('\/annee'\)/)
})

test('« Revoir ton année » sous « Ma carrière » : seulement quand la page s’ouvre à lui', async () => {
  const { VersTonAnnee, CarriereAtlas } = await import(client('components/CarriereAtlas.tsx').href)
  const ouverte = await rendre(React.createElement(VersTonAnnee, { fermee: null, maintenant: new Date(2026, 11, 7) }))
  assert.match(ouverte, /<a class="carriere-annee" href="\/annee">.*Revoir ton année 2026/)
  // En janvier, l'année passée : celle que le serveur montre.
  assert.match(await rendre(React.createElement(VersTonAnnee, { fermee: null, maintenant: new Date(2027, 0, 12) })), /Revoir ton année 2026/)
  assert.equal(await rendre(React.createElement(VersTonAnnee, { fermee: 'bientot' })), '')
  assert.equal(await rendre(React.createElement(VersTonAnnee, { fermee: 'maintenance' })), '')
  // La carrière d'un profil, la page servie la disant bientôt disponible : pas de lien.
  const fiche = { precision: null, justes: 0, qcm: 0, coupDOeil: null, estimationsComparees: 0, flair: null, soirees: 0, quizGagnes: 0, podiumsQuiz: 0, reflexeMoyenMs: null, meilleurTempsMs: null, meilleureSerie: 0, reponses: 0, estimationsExactes: 0, hotes: 0 }
  const carriere = await rendre(React.createElement(CarriereAtlas, { profil: { fiche, categories: {}, soirees: [], jour: null } }))
  assert.match(carriere, /Ma carrière/)
  assert.doesNotMatch(carriere, /Revoir ton année/)
  assert.match(lire('components/CarriereAtlas.tsx'), /<VersTonAnnee fermee=\{fermeePourMoi\('annee'\)\} \/>/)
})

test('la feuille de la page ne vient qu’avec elle, et n’écrit aucun texte sous onze pixels', () => {
  // Jamais importée par un composant : rendu dans Node, l'import d'une feuille lève.
  const racine = new URL('../../client/src/', import.meta.url)
  const importeurs = (readdirSync(racine, { recursive: true }) as string[]).filter(f => /\.tsx?$/.test(f) && /import\(?\s*['"][^'"]*annee\.css['"]/.test(readFileSync(new URL(f.replace(/\\/g, '/'), racine), 'utf8')))
  assert.deepEqual(importeurs, ['annee.ts'])
  const css = lire('views/annee/annee.css')
  for (const [, valeur] of css.matchAll(/font-size:\s*([^;]+);/g)) {
    const premiere = /([\d.]+)(rem|px)/.exec(valeur)
    if (!premiere) continue
    const px = Number(premiere[1]) * (premiere[2] === 'rem' ? 16 : 1)
    assert.ok(px >= 11, `font-size: ${valeur}`)
  }
  // Rien d'un thème : ses polices et ses couleurs sont à elle, sur une scène qui couvre la page.
  assert.match(css, /\.an-page \{[^}]*--an-serif:[^}]*--an-sans:/)
})
