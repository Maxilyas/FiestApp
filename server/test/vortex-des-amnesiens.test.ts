// L'arrivée des Amnésiens (`client/src/components/ArriveeDesAmnesiens.tsx`), l'animation qui présente l'Invasion : la
// maquette validée par le propriétaire le 12 décembre 2026 (« Maquette parfaite ! »,
// `retours/2026-12-12/l-arrivee-des-amnesiens/`), portée telle quelle. Ce qui se voit — chaque instant, la version
// fixe, l'accueil rendu tel qu'avant — se photographie (`rendu-invasion.ts`, `SEULEMENT=arrivee`). Ici, ce qui ne se voit
// qu'en lisant : le serveur la retient une fois par saison et par profil (« Elle se lance au déclenchement de la saison,
// passable »), rien pour un invité sans profil ni hors de la saison ; l'accueil ne la joue qu'au repos ; ses répliques
// sont celles de la maquette, mot pour mot ; la trame est une fonction pure du temps ; et elle ne part qu'à la demande.
//
// Un nom choisi pour son rang (règle `tests.md`) : rangé parmi les derniers, il ne décale que `vue-du-monde.test.ts`.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'
import { importsStatiques } from './chemin-des-imports'
import { connexionAnimateur, demarrer, ecrire, inscrireProfil, cookieDe, type Banc } from './banc'
import type { InvasionEnVue } from '../../shared/invasion'
import type { ProfilDAccueil } from '../../shared/profil'

const ici = path.dirname(fileURLToPath(import.meta.url))
const racine = path.resolve(ici, '../..')
const client = path.join(racine, 'client/src')
const lire = (fichier: string) => readFileSync(path.join(racine, fichier), 'utf8')
const url = (fichier: string) => new URL(`../../client/src/${fichier}`, import.meta.url).href
const MAQUETTE = 'retours/2026-12-12/l-arrivee-des-amnesiens/maquette'

const H = 3_600_000
// Le vendredi 18 décembre 2026 à midi, heure de Paris : la veille de la saison de Noël.
const VEILLE = Date.UTC(2026, 11, 18, 11, 0)
/** Le jour `n` de la saison (1 = le 19 décembre), à `h` heures de Paris. */
const a = (n: number, h: number) => Date.UTC(2026, 11, 18, 23, 0) + (n - 1) * 24 * H + h * H

async function accueilDe(banc: Banc, cookie: string): Promise<InvasionEnVue | undefined> {
  const r = await fetch(`${banc.url}/api/joueur/moi?accueil`, { headers: { Cookie: cookie } })
  return ((await r.json()) as { profile: ProfilDAccueil }).profile.invasion
}

// ── Au serveur : une fois par saison et par profil ────────────────────────

test('l’arrivée se joue une fois par saison et par profil, retenue au serveur dès qu’elle commence', async () => {
  const horloge = { t: VEILLE }
  const banc = await demarrer({ horlogeDuJour: () => ++horloge.t })
  try {
    const admin = await connexionAnimateur(banc.url)
    const lea = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')
    const tom = await inscrireProfil(banc.url, 'tom', 'Tom', '🐻')
    const voir = (cookie?: string) => ecrire(banc.url, '/api/campagne/invasion/arrivee', undefined, cookie)

    // Sans saison, l'accueil n'en dit rien ; programmée, non plus : c'est une surprise. La marquer vue n'y retient rien.
    assert.equal(await accueilDe(banc, lea), undefined)
    await ecrire(banc.url, '/api/admin/invasion', { jour: '2026-12-19', jours: 16 }, admin)
    assert.equal(await accueilDe(banc, lea), undefined, 'la veille, rien')
    assert.equal((await voir(lea)).status, 200)

    // La saison ouvre : l'accueil la jouera — elle n'est pas vue, ni chez Léa, ni chez Tom.
    horloge.t = a(1, 10)
    assert.equal((await accueilDe(banc, lea))?.arriveeVue, false, 'vue la veille, elle ne compte pas pour la saison')
    assert.equal((await accueilDe(banc, tom))?.arriveeVue, false)

    // Un invité sans profil n'a rien de l'Invasion : la route le refuse.
    assert.equal((await voir()).status, 401)

    // Elle commence chez Léa (« Passer » ou pas : la page la marque dès sa première image) : vue, pour elle seule.
    assert.equal((await voir(lea)).status, 200)
    assert.equal((await voir(lea)).status, 200, 'une seconde fois, rien de plus')
    assert.equal((await accueilDe(banc, lea))?.arriveeVue, true)
    assert.equal((await accueilDe(banc, tom))?.arriveeVue, false, 'Tom ne l’a pas vue')
    // Le tutoriel, lui, reste à voir : l'arrivée ne l'efface pas, ni l'annonce de l'accueil.
    assert.equal((await accueilDe(banc, lea))?.tutorielVu, false)

    // Sur un autre téléphone — une autre session —, et après un réveil : toujours vue.
    const ailleurs = cookieDe(await ecrire(banc.url, '/api/joueur/connexion', { login: 'lea', password: 'motdepasse1' }), 'qz_joueur')
    assert.notEqual(ailleurs, lea)
    assert.equal((await accueilDe(banc, ailleurs))?.arriveeVue, true, 'un autre appareil ne la rejoue pas')
    await banc.redemarrer()
    assert.equal((await accueilDe(banc, lea))?.arriveeVue, true, 'retenue en base')

    // Close, l'Invasion se montre trois jours, mais l'arrivée ne s'y joue plus (`ouverte` : faux), et ne s'y retient pas.
    horloge.t = a(17, 10)
    const close = await accueilDe(banc, tom)
    assert.equal(close?.ouverte, false)
    assert.equal(close?.arriveeVue, false)
    assert.equal((await voir(tom)).status, 200)
    assert.equal((await accueilDe(banc, tom))?.arriveeVue, false, 'close, rien ne se retient')

    // La saison suivante se joue de nouveau : vue, elle l'était pour l'autre.
    horloge.t = a(20, 10)
    assert.equal(await accueilDe(banc, lea), undefined, 'hors de ses jours, rien')
    await ecrire(banc.url, '/api/admin/invasion', { jour: '2027-01-10', jours: 3 }, admin)
    horloge.t = Date.UTC(2027, 0, 10, 9, 0)
    assert.equal((await accueilDe(banc, lea))?.arriveeVue, false, 'une saison qui revient se raconte de nouveau')
  } finally {
    await banc.close()
  }
})

// ── À l'accueil : seulement au repos ──────────────────────────────────────

test('l’accueil ne la joue qu’au repos : jamais sans profil, hors saison, par-dessus une soirée ou une autre annonce', async () => {
  const { arriveeAJouer } = await import(url('arrivee.ts'))
  const ouverte: InvasionEnVue = { saison: 's', ouverte: true, point: true, tutorielVu: false, arriveeVue: false }
  const repos = { invasion: ouverte, epingle: true, soireesEnCours: 0, missionsLues: true, sphinx: false, fete: false, annonces: 0, fenetre: false }
  assert.equal(arriveeAJouer(repos, true), true, 'la saison ouverte, l’accueil au repos : elle se joue')
  assert.equal(arriveeAJouer({ ...repos, invasion: undefined }, true), false, 'un invité sans profil, ou hors de ses jours : rien')
  assert.equal(arriveeAJouer({ ...repos, invasion: { ...ouverte, ouverte: false } }, true), false, 'la saison close : rien')
  assert.equal(arriveeAJouer({ ...repos, invasion: { ...ouverte, arriveeVue: true } }, true), false, 'vue : plus jamais d’elle-même')
  assert.equal(arriveeAJouer({ ...repos, soireesEnCours: 1 }, true), false, 'une soirée l’attend : on revient pour jouer')
  assert.equal(arriveeAJouer({ ...repos, sphinx: true }, true), false, 'le Sphinx passe d’abord')
  assert.equal(arriveeAJouer({ ...repos, fete: true }, true), false, 'la fête d’un Grand Prix d’abord')
  assert.equal(arriveeAJouer({ ...repos, annonces: 1 }, true), false, 'une annonce de l’administrateur d’abord')
  assert.equal(arriveeAJouer({ ...repos, fenetre: true }, true), false, 'une fenêtre déjà ouverte')
  assert.equal(arriveeAJouer({ ...repos, missionsLues: false }, true), false, 'les missions pas lues : le Sphinx passe peut-être')
  assert.equal(arriveeAJouer({ ...repos, epingle: false }, true), false, 'sans l’épingle — la campagne fermée —, rien à aspirer')
  assert.equal(arriveeAJouer(repos, false), false, 'sans ses poses peintes, rien à jouer')

  // L'accueil la décide une fois, la marque vue dès qu'elle commence, et la rend à « Passer ».
  const page = lire('client/src/views/ProfilApp.tsx')
  assert.match(page, /onCommence=\{\(\) => void api\.campagne\.invasion\.arrivee\(\)/, 'marquée vue dès sa première image')
  assert.match(page, /onFini=\{\(\) => setArrivee\('finie'\)\}/)
  // Elle se revoit depuis la page de l'Invasion, à côté du tutoriel — sans rien retenir.
  const carte = lire('client/src/views/Invasion.tsx')
  assert.match(carte, /aria-label="Revoir le tuto"[\s\S]{0,400}<RevoirLArrivee \/>/, 'à côté du tutoriel')
  const revoir = lire('client/src/components/RevoirLArrivee.tsx')
  assert.match(revoir, /aria-label="Revoir l’arrivée des Amnésiens"/)
  assert.doesNotMatch(revoir, /invasion\.arrivee\(\)/, 'revue, rien ne se retient')
})

// ── La trame : la maquette, mot pour mot ──────────────────────────────────

test('la trame est celle de la maquette : ses temps, ses répliques mot pour mot, la référence à Astérix dite par le second', async () => {
  const trame = await import(url('components/arrivee-des-amnesiens.ts'))
  const maquette = lire(`${MAQUETTE}/arrivee.js`)
  // Les temps de la maquette, rejoués tels qu'elle les écrit.
  const debut = maquette.indexOf('const COUPE')
  const fin = maquette.indexOf('const DUREE')
  const ctx: { T?: Record<string, number> } = {}
  vm.runInNewContext(`${maquette.slice(debut, fin).replace('const T =', 'T =')}; this.T = T`, ctx)
  // Recopiés hors du contexte de la maquette : ses objets n'ont pas le prototype de ceux d'ici.
  assert.deepEqual({ ...trame.T }, JSON.parse(JSON.stringify(ctx.T)), 'chaque moment commence où la maquette le fait commencer')
  assert.equal(trame.DUREE, ctx.T!.fin)
  assert.ok(Math.abs(trame.DUREE - 37) < 1e-9, '37 secondes')

  // Chaque réplique de la maquette, dans son ordre — ses bulles et ses prises —, et rien d'autre.
  const dansLaMaquette = [...maquette.matchAll(/texte: '([^']+)'/g)].map(m => m[1])
  const prises = [...maquette.matchAll(/bulle: '([^']+)'/g)].map(m => m[1])
  const attendues = [...dansLaMaquette.slice(0, 5), ...prises, ...dansLaMaquette.slice(5)]
  assert.deepEqual(
    trame.BULLES.map((b: { texte: string }) => b.texte),
    attendues,
  )
  assert.ok(attendues.includes('Chef… un village peuplé d’irréductibles Gaulois…') && attendues.includes('…résiste encore et toujours à l’envahisseur !'))
  // Le clin d'œil à Astérix est dit par le second, et rien d'autre d'Astérix : ni nom, ni image.
  for (const b of trame.BULLES.filter((x: { texte: string }) => /Gaulois|envahisseur/.test(x.texte))) assert.equal(b.qui, 'second')
  // Ses commentaires le nomment, pour dire d'où vient la phrase ; rien de ce qui s'écrit à l'écran ou se lit à l'oreille.
  const sansCommentaires = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '')
  for (const fichier of ['client/src/components/arrivee-des-amnesiens.ts', 'client/src/components/ArriveeDesAmnesiens.tsx', 'client/src/components/arrivee.css']) assert.doesNotMatch(sansCommentaires(lire(fichier)), /Astérix|Obélix/, fichier)
  // La chute et son geste.
  const html = lire(`${MAQUETTE}/index.html`)
  assert.match(html, /<p>L’irréductible,<br \/>c’est toi\.<\/p><span>Défendre la Terre<\/span>/)
  assert.equal(trame.CHUTE, 'L’irréductible, c’est toi.')
  assert.equal(trame.GESTE, 'Défendre la Terre')
  assert.match(html, /📡 SIGNAL INCONNU/)
  assert.equal(trame.SIGNAL, 'SIGNAL INCONNU')
  assert.match(html, /<span>Emprise des Amnésiens<\/span>/)
  assert.equal(trame.EMPRISE, 'Emprise des Amnésiens')
  // Les trois prises, leurs lieux et leur jauge.
  for (const p of trame.PRISES) {
    const zoom = String(p.zoom).replace('.', '\\.')
    assert.match(maquette, new RegExp(`lieu: '${p.lieu}', ancre: \\[${p.ancre.join(', ')}\\], zoom: ${zoom}(?:\\.0)?, prise: '${p.prise.replace(/[+²]/g, '.')}', bulle: '${p.bulle}', jauge: ${p.jauge}`))
  }
})

test('la trame est une fonction pure du temps : la même seconde, la même pose — « Passer », les bulles, le vortex', async () => {
  const { poser, T, BULLES, DEPART_DES_BLOCS, ecartDesBlocs } = await import(url('components/arrivee-des-amnesiens.ts'))
  // Treize morceaux, l'écart de la maquette ; plus, il se resserre pour que tout soit avalé avant la carte.
  assert.equal(ecartDesBlocs(13), 0.15)
  assert.ok(ecartDesBlocs(20) < 0.15)
  assert.ok(DEPART_DES_BLOCS + 19 * ecartDesBlocs(20) + 0.85 <= T.carte - T.vortex)

  const blocs = [
    { cx: -200, cy: -180 }, // la tête de l'accueil, loin
    { cx: -10, cy: 4 }, // le titre « Seul », juste à côté de l'épingle
    { cx: -150, cy: 380 }, // le menu, tout en bas
  ]
  assert.deepEqual(poser(12.34, blocs), poser(12.34, blocs), 'la même seconde donne la même image')
  // La première seconde a l'air d'une vraie panne : l'accueil se voit, brouillé, et « Passer » n'y est pas encore.
  const panne = poser(1.2, blocs)
  assert.equal(panne.accueil, true)
  assert.ok(panne.brouillage && panne.brouillage.length >= blocs.length)
  assert.equal(panne.passer, false)
  assert.equal(panne.bulle, null)
  // « Passer » paraît dès que la transmission commence.
  assert.equal(poser(T.mouahaha, blocs).passer, true)
  assert.equal(poser(T.mouahaha + 0.3, blocs).accueil, false, 'la transmission couvre l’accueil')
  // Chaque bulle à son moment, celle du second souffle comprise.
  for (const b of BULLES) assert.equal(poser((b.de + b.a) / 2, blocs).bulle?.texte, b.texte)
  assert.equal(poser(T.souffle + 0.6, blocs).transmission?.second?.pose, 'souffle')
  assert.equal(poser(T.oubli + 1, blocs).transmission?.chef.pose, 'oubli')
  // Le casse : la jauge monte jusqu'à 97, puis recule d'un cran quand le chef comprend.
  assert.equal(Math.round(poser(T.encore - 0.01, blocs).jauge!.valeur), 97)
  assert.equal(poser(T.quoi + 0.5, blocs).jauge!.valeur, 96)
  // Le vortex : l'accueil revient, le plus proche de l'épingle part le premier, tous sont avalés avant que la carte s'ouvre.
  const debut = poser(T.vortex + DEPART_DES_BLOCS + 0.1, blocs).vortex!
  assert.equal(poser(T.vortex + 0.1, blocs).accueil, true)
  assert.ok(debut.blocs[1].avance > 0, '« Seul », à côté de l’épingle, est déjà parti')
  assert.equal(debut.blocs[0].avance, 0, 'la tête, loin, attend encore')
  const avale = poser(T.carte - 0.01, blocs).vortex!
  for (const b of avale.blocs) assert.equal(b.opacite, 0)
  // « Passer » se tait le temps du vortex, comme sur la maquette, puis revient avec le bouton de la fin.
  assert.equal(poser(T.vortex + 1, blocs).passer, false)
  assert.equal(poser(T.fin, blocs).passer, true)
  // La carte s'ouvre depuis l'épingle, puis la chute et son bouton.
  assert.equal(poser(T.carte - 0.1, blocs).carte, null)
  assert.ok(poser(T.carte + 0.4, blocs).carte! > 0)
  const fin = poser(T.fin, blocs)
  assert.equal(fin.final?.phrase, 1)
  assert.equal(fin.final?.bouton.opacite, 1)
})

// ── Ce que la page charge, et comment elle se tient ──────────────────────

test('l’arrivée ne part qu’à la demande : ni l’accueil, ni la soirée, ni l’entrée ne la téléchargent', () => {
  const composant = path.join(client, 'components/ArriveeDesAmnesiens.tsx')
  const trame = path.join(client, 'components/arrivee-des-amnesiens.ts')
  for (const page of ['views/ProfilApp.tsx', 'views/PlayerApp.tsx', 'views/LandingApp.tsx', 'views/InvasionApp.tsx', 'main.tsx', 'components/Entree.tsx']) {
    const chemin = importsStatiques(path.join(client, page))
    assert.ok(!chemin.has(composant), `${page} n’emporte pas l’animation`)
    assert.ok(!chemin.has(trame), `${page} n’emporte pas sa trame`)
  }
  // Ce qui décide si elle se joue est sur le chemin de l'accueil ; elle, son code et sa feuille, à la demande, ensemble.
  assert.ok(importsStatiques(path.join(client, 'views/ProfilApp.tsx')).has(path.join(client, 'arrivee.ts')))
  const leger = lire('client/src/arrivee.ts')
  assert.match(leger, /aLaDemande\(\(\) => Promise\.all\(\[import\('\.\/components\/ArriveeDesAmnesiens'\), import\('\.\/components\/arrivee\.css'\)\]\)/)
  // Aucun composant n'importe sa feuille : rendue dans Node, elle ferait échouer l'import.
  for (const f of ['components/ArriveeDesAmnesiens.tsx', 'components/RevoirLArrivee.tsx', 'views/ProfilApp.tsx', 'views/Invasion.tsx']) assert.doesNotMatch(lire(`client/src/${f}`), /arrivee\.css/, f)
})

test('elle se tient comme une fenêtre : modale, sans autoFocus, lue au lecteur d’écran, fixe sous « moins de mouvement »', () => {
  const source = lire('client/src/components/ArriveeDesAmnesiens.tsx')
  // Un voile modal comme les autres : le reste de la page inerte, Échap la ferme, le focus rendu en partant.
  assert.equal(source.match(/useModale\(boite/g)?.length, 2, 'l’animation et sa version fixe')
  assert.match(source, /role="dialog" aria-modal="true" aria-label="L’arrivée des Amnésiens"/)
  for (const f of ['components/ArriveeDesAmnesiens.tsx', 'components/RevoirLArrivee.tsx', 'arrivee.ts']) assert.doesNotMatch(lire(`client/src/${f}`), /autoFocus/, f)
  // Le lecteur d'écran lit les répliques, qui les dit, et la chute — la scène, elle, se tait.
  assert.match(source, /function Repliques\(\)[\s\S]*?className="sr-only"[\s\S]*?REPLIQUES\.map/)
  assert.match(source, /'Le chef des Amnésiens' : 'Son second'/)
  // Moins de mouvement : une seule image qui dit la même chose — le chef, sa menace, la riposte, le bouton.
  assert.match(source, /matchMedia\('\(prefers-reduced-motion: reduce\)'\)/)
  assert.match(source, /fixe \? <ArriveeFixe \{\.\.\.props\} \/> : <ArriveeAnimee \{\.\.\.props\} \/>/)
  const fixe = source.slice(source.indexOf('function ArriveeFixe'))
  for (const piece of ["pose('chef-menace')", 'MENACE.map', 'SonAvatarDansLeHalo', '{CHUTE}', '<LeGeste']) assert.ok(fixe.includes(piece), `la version fixe montre ${piece}`)
  assert.doesNotMatch(fixe, /requestAnimationFrame|blocsDeLaPage/, 'la version fixe ne bouge rien, ni ne touche à l’accueil')
  // Rien ne reste sur l'accueil : chaque propriété empruntée est rendue au démontage, et le débordement de côté coupé le temps
  // de l'animation (règle `css.md`).
  assert.match(source, /for \(const e of emprunts\.values\(\)\) rendre\(e\)/)
  assert.match(source, /accueil\.style\.setProperty\('overflow-x', 'clip'\)/)
  // Sans un son (« Son coupé par défaut ») : ni `Audio`, ni `<audio>`, ni le module des sons.
  for (const f of ['components/ArriveeDesAmnesiens.tsx', 'components/arrivee-des-amnesiens.ts']) assert.doesNotMatch(lire(`client/src/${f}`), /new Audio|<audio|from '\.\.\/sound'/, f)
})

test('ses couleurs s’écrivent en dur : aucun thème du joueur ne repeint sa nuit', () => {
  const feuille = lire('client/src/components/arrivee.css').replace(/\/\*[\s\S]*?\*\//g, '')
  // Ses seules variables sont les siennes — ses couleurs, l'échelle et la colonne de sa scène, l'épingle mesurée, la pointe
  // d'une bulle — : jamais `--accent`, `--bg` ou `--ink`, que chaque thème repeint.
  const lues = new Set([...feuille.matchAll(/var\((--[a-z-]+)/g)].map(m => m[1]))
  for (const v of lues) assert.match(v, /^--(arr-|k$|w$|ex$|ey$|et$|pointe$)/, `${v} n’est pas à elle`)
  // Ses pièces sont préfixées `arr-` ; l'épingle reprend celle de l'accueil, telle quelle.
  for (const [, selecteur] of feuille.matchAll(/^([^{}@/\n][^{}]*)\{/gm)) {
    for (const classe of selecteur.match(/\.[a-z][a-z0-9-]*/g) ?? []) assert.match(classe, /^\.(arr-|arr$|emoji$|vers-bas$|sans$|av$)/, `${classe} dans « ${selecteur.trim()} »`)
  }
  assert.match(feuille, /font-family: Figtree, 'Segoe UI', system-ui, sans-serif/)
})
