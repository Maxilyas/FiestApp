// Le Sphinx de l'accueil, côté écran (l'étape 2 du plan du 24 novembre 2026,
// `retours/2026-11-24/le-sphinx/plan.md`) : ce qui ne se voit qu'en lisant le
// code. Ce qui se voit — l'arrivée, la boîte, l'énigme, le mot qui vole,
// l'épingle, l'album — se photographie (`server/scripts/rendu-sphinx.ts`).
//
// Il ne part qu'avec l'accueil d'un profil qu'il visite, jamais avec la
// soirée, l'entrée ou l'accueil anonyme ; il ne sonne pas sans qu'on le lui
// demande ; il ne pose pas le clavier sur l'énigme ; il dit sa réplique
// entière au lecteur d'écran, et d'un coup à qui demande moins de mouvement ;
// sa police pixel n'arrive qu'avec lui ; et la phrase inventée des photos ne
// se pose jamais en ligne.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { importsStatiques } from './chemin-des-imports'
import { connexionAnimateur, demarrer, ecrire, inscrireProfil } from './banc'
import { motsDeLaLegende } from '../src/core/sphinx'
import { FENETRE_DE_L_HABITUE, JOURS_DE_L_HABITUE, type PhraseDuSphinx } from '../../shared/sphinx'

const ici = path.dirname(fileURLToPath(import.meta.url))
const client = path.resolve(ici, '../../client/src')
const lire = (fichier: string) => readFileSync(path.resolve(ici, '../..', fichier), 'utf8')
const url = (fichier: string) => new URL(`../../client/src/${fichier}`, import.meta.url).href

/** Un composant du client, rendu en HTML — la recette de `medaillons.test.ts`. */
async function rendu(fichier: string, composant: string, props: object): Promise<string> {
  const React = (await import('react')).default
  Object.assign(globalThis, { React })
  const module = await import(url(fichier))
  const { renderToStaticMarkup } = await import('react-dom/server')
  return renderToStaticMarkup(React.createElement(module[composant], props))
}

/** Les espaces de la typographie (`espacesFines` : la fine, l'insécable) lues comme des espaces ordinaires. */
const blancs = (s: string) => s.replace(/[  ]/g, ' ')

/** La phrase inventée des photos : celle de la maquette, qui ne dit la règle d'aucun Divin. */
const INVENTEE = 'Il descend sur qui défie le temps sans jamais perdre l’heure de son rendez-vous'

// ── Chargé à la demande ───────────────────────────────────────────────────

test('le Sphinx ne part qu’à la demande : ni avec l’accueil, ni avec la soirée, ni avec l’entrée', () => {
  const sphinx = path.join(client, 'components/Sphinx.tsx')
  assert.ok(existsSync(sphinx), 'la visite a son composant')
  for (const page of ['views/ProfilApp.tsx', 'views/PlayerApp.tsx', 'views/LandingApp.tsx', 'views/JourApp.tsx', 'main.tsx', 'components/Entree.tsx']) {
    const chemin = importsStatiques(path.join(client, page))
    assert.ok(!chemin.has(sphinx), `${page} n’emporte pas la visite du Sphinx`)
  }
  // Le parcours voit bien le chemin de l'accueil : la règle légère qui décide s'il surgit en est.
  assert.ok(importsStatiques(path.join(client, 'views/ProfilApp.tsx')).has(path.join(client, 'sphinx.ts')), 'ce qui décide s’il surgit est sur le chemin')
  // Ni la collection, qui ne montre que la phrase : son album n'importe pas la visite.
  assert.ok(!importsStatiques(path.join(client, 'components/AlbumDesAvatars.tsx')).has(sphinx), 'l’album n’emporte pas la visite')
})

test('seul un accueil que le Sphinx visite le fait venir, avec sa feuille : jamais quand une soirée attend', async () => {
  const { ceQueMontreLeSphinx } = await import(url('sphinx.ts'))
  assert.deepEqual(ceQueMontreLeSphinx(undefined, 0), { epingle: false, surgit: false }, 'les missions n’en disent rien : rien ne vient')
  assert.deepEqual(ceQueMontreLeSphinx('attend', 0), { epingle: false, surgit: true }, 'une visite attend : il surgit')
  assert.deepEqual(ceQueMontreLeSphinx('attend', 1), { epingle: true, surgit: false }, '« Revenir chez Hugo » : il s’épingle seulement')
  assert.deepEqual(ceQueMontreLeSphinx('epingle', 0), { epingle: true, surgit: false }, 'remis à plus tard : épinglé')
  assert.deepEqual(ceQueMontreLeSphinx('parti', 0), { epingle: false, surgit: false }, 'parti pour aujourd’hui')
  // Son code et sa feuille viennent ensemble, à la demande : la feuille n'est importée nulle part ailleurs.
  const leger = readFileSync(path.join(client, 'sphinx.ts'), 'utf8')
  assert.match(leger, /import\(['"]\.\/components\/Sphinx['"]\)/)
  assert.match(leger, /import\(['"]\.\/components\/sphinx\.css['"]\)/)
  const tous = (readdirSync(client, { recursive: true }) as string[]).filter(f => /\.tsx?$/.test(f))
  const quiLaCite = tous.filter(f => /sphinx\.css/.test(readFileSync(path.join(client, f), 'utf8')))
  // Avec lui, ou avec son puits (`/puits`, le 28 novembre 2026), dont la scène reprend sa boîte : là aussi à la demande,
  // d'un chargeur qu'aucun écran d'entrée n'importe — jamais d'un composant.
  assert.deepEqual(quiLaCite.sort(), ['puits.ts', 'sphinx.ts'], 'la feuille du Sphinx ne part qu’avec lui, ou avec son puits')
  assert.match(readFileSync(path.join(client, 'puits.ts'), 'utf8'), /aLaDemande\(\(\) => Promise\.all\(\[import\(['"]\.\/components\/sphinx\.css['"]\)/)
})

// ── La police pixel ───────────────────────────────────────────────────────

test('la police pixel arrive avec le Sphinx seulement, hébergée chez nous avec sa licence', () => {
  const feuille = readFileSync(path.join(client, 'components/sphinx.css'), 'utf8')
  assert.match(feuille, /@font-face\s*\{[^}]*font-family:\s*'Pixelify Sans'[^}]*url\('\/fonts\/pixelify-sans-latin\.woff2'\)/)
  assert.match(feuille, /@font-face\s*\{[^}]*font-family:\s*'Pixelify Sans'[^}]*url\('\/fonts\/pixelify-sans-latin-ext\.woff2'\)/)
  assert.doesNotMatch(feuille, /fonts\.(googleapis|gstatic)\.com/, 'rien n’est demandé ailleurs')
  for (const f of ['client/public/fonts/pixelify-sans-latin.woff2', 'client/public/fonts/pixelify-sans-latin-ext.woff2']) {
    assert.ok(existsSync(path.resolve(ici, '../..', f)), `${f} est hébergée`)
  }
  assert.match(lire('client/public/fonts/OFL-pixelify-sans.txt'), /SIL Open Font License/)
  // Ni la feuille de toutes les pages, ni la page servie, ni un thème ne la nomment : elle ne part qu'avec lui.
  assert.doesNotMatch(lire('client/src/styles.css'), /Pixelify/i)
  assert.doesNotMatch(lire('client/index.html'), /Pixelify/i)
  for (const f of readdirSync(path.join(client, 'themes')).filter(f => f.endsWith('.css'))) {
    assert.doesNotMatch(readFileSync(path.join(client, 'themes', f), 'utf8'), /Pixelify/i, f)
  }
})

// ── Muet par défaut ───────────────────────────────────────────────────────

test('le Sphinx est muet tant qu’on ne lui a pas donné la parole, et le retient sous try/catch', async () => {
  const { sonVoulu, retenirLeSon } = await import(url('sphinx.ts'))
  const memoire = (valeurs: Record<string, string> = {}) => ({
    getItem: (k: string) => valeurs[k] ?? null,
    setItem: (k: string, v: string) => void (valeurs[k] = v),
    valeurs,
  })
  assert.equal(sonVoulu(memoire()), false, 'rien de retenu : muet')
  assert.equal(sonVoulu(undefined), false, 'pas de stockage : muet')
  const refuse = {
    getItem: () => {
      throw new Error('stockage refusé')
    },
    setItem: () => {
      throw new Error('stockage refusé')
    },
  }
  assert.equal(sonVoulu(refuse), false, 'un stockage refusé ne fait pas sonner')
  assert.doesNotThrow(() => retenirLeSon(true, refuse))
  const m = memoire()
  retenirLeSon(true, m)
  assert.equal(sonVoulu(m), true, 'allumé, il le retient')
  retenirLeSon(false, m)
  assert.equal(sonVoulu(m), false)
  // Il ne passe pas par le son de l'écran commun, qui sonne d'office là-bas.
  assert.doesNotMatch(lire('client/src/components/Sphinx.tsx'), /from ['"]\.\.\/sound['"]/)
})

// ── La boîte, au lecteur d'écran et sans mouvement ────────────────────────

test('la réplique se dit entière au lecteur d’écran, jamais lettre par lettre', async () => {
  const html = await rendu('components/Sphinx.tsx', 'BoiteDuSphinx', {
    replique: '… Psst. *Léa*.',
    calme: false,
    attend: false,
    son: false,
    onSon: () => {},
  })
  const region = html.match(/<p[^>]*aria-live="polite"[^>]*>([^<]*)<\/p>/)
  assert.ok(region, 'une région qui se dit')
  assert.equal(blancs(region[1]), '… Psst. Léa.', 'la réplique entière, sans ses marques')
  // Les lettres qui s'écrivent une à une sont tues à l'oreille.
  assert.match(html, /<p[^>]*class="sx-texte"[^>]*aria-hidden="true"/)
  // Le haut-parleur se nomme, et dit s'il est allumé.
  assert.match(html, /<button[^>]*aria-pressed="false"[^>]*aria-label="Le son du Sphinx"/)
})

test('moins de mouvement : la réplique s’écrit d’un coup, sans mosaïque ni sable', async () => {
  const lettres = (html: string) => [...html.matchAll(/<span class="sx-l( sx-v)?"/g)].map(m => !!m[1])
  const calme = await rendu('components/Sphinx.tsx', 'BoiteDuSphinx', { replique: 'Je suis le Sphinx.', calme: true, attend: false, son: false, onSon: () => {} })
  assert.ok(lettres(calme).length > 10)
  assert.ok(lettres(calme).every(Boolean), 'toutes ses lettres d’un coup')
  const anime = await rendu('components/Sphinx.tsx', 'BoiteDuSphinx', { replique: 'Je suis le Sphinx.', calme: false, attend: false, son: false, onSon: () => {} })
  assert.ok(!lettres(anime).some(Boolean), 'sinon, elles s’écrivent une à une')
  // La visite lit le réglage du système, et sa feuille arrête ce qui bouge encore.
  assert.match(lire('client/src/components/Sphinx.tsx'), /prefers-reduced-motion: reduce/)
  assert.match(lire('client/src/components/sphinx.css'), /@media \(prefers-reduced-motion: reduce\)\s*\{[^}]*\.sx-scene/)
})

// ── Ses ailes, en fondu ───────────────────────────────────────────────────

test('ses ailes partent en fondu sur la toile qui porte la mosaïque et le dessin, sous « moins de mouvement » aussi', () => {
  const feuille = lire('client/src/components/sphinx.css')
  // Les règles de la toile : celle qui la pose, celle qui la masque.
  const regles = [...feuille.matchAll(/\.sx-sphinx canvas\s*\{([^}]*)\}/g)].map(m => m[1]).join('\n')
  for (const [prefixe, composition] of [
    ['-webkit-', /-webkit-mask-composite:\s*source-over,\s*source-over,\s*source-in,\s*source-over;/],
    ['', /(?<!-webkit-)mask-composite:\s*add,\s*add,\s*intersect,\s*add;/],
  ] as const) {
    const masque = regles.match(new RegExp(`(?<![\\w-])${prefixe}mask-image:\\s*([^;]+);`))
    assert.ok(masque, `la toile porte son ${prefixe || 'propre '}masque`)
    const couches = masque[1].split(/,\s*(?=(?:linear|radial)-gradient)/)
    assert.equal(couches.length, 4, 'le bas, la tête, le haut, les côtés')
    assert.match(couches[0], /linear-gradient\(to bottom, transparent \d+%, #000 \d+%\)/, 'le bas — le corps, la queue, les pattes — entier')
    assert.match(couches[1], /radial-gradient\(ellipse [\d.]+% [\d.]+% at [\d.]+% [\d.]+%, #000 \d+%, transparent 100%\)/, 'la tête entière')
    assert.match(couches[2], /linear-gradient\(to bottom, transparent, #000 \d+%\)/, 'le haut se fond')
    assert.match(couches[3], /linear-gradient\(to right, transparent, #000 \d+%, #000 \d+%, transparent\)/, 'les côtés se fondent')
    assert.match(regles, composition, `${prefixe || 'sans préfixe'} : les côtés croisés au haut, puis la tête et le bas ajoutés`)
  }
  // Rien ne le retire : ni « moins de mouvement », ni une autre règle de la feuille.
  assert.doesNotMatch(feuille, /mask(-image)?:\s*none/)
  // La mosaïque et le dessin se peignent sur la même toile : le masque vaut pour les deux.
  const visite = lire('client/src/components/Sphinx.tsx')
  assert.match(visite, /function peindre\(toile: HTMLCanvasElement/)
  assert.match(visite, /className=\{'sx-sphinx'/)
})

// ── L'énigme, sans clavier imposé ─────────────────────────────────────────

test('le champ de la réponse est nommé, et rien ne lui donne le focus d’office', async () => {
  const source = lire('client/src/components/Sphinx.tsx')
  assert.doesNotMatch(source, /autoFocus/, 'le clavier pousserait la boîte hors de l’écran')
  const html = await rendu('components/Sphinx.tsx', 'ParcheminDeLEnigme', {
    enigme: {
      numero: '32',
      sorte: 'enigme',
      vers: ['Premier vers,', 'Second vers.'],
      source: { recueil: 'Un million d’énigmes, charades et logogriphes, publié par Hilaire Le Gai (Pierre-Alexandre Gratet-Duplessis), Paris, Passard, 1858', page: '24', facSimile: 'https://fr.wikisource.org/' },
    },
    essaisRestants: 2,
    versMontres: 2,
    valeur: '',
    faux: false,
    onValeur: () => {},
    onRepondre: () => {},
    onChat: () => {},
  })
  assert.doesNotMatch(html, /autofocus/i)
  assert.match(html, /<label[^>]*for="sx-reponse"[^>]*>Ta réponse<\/label>/)
  assert.match(html, /<input[^>]*id="sx-reponse"/)
  assert.match(html, /aria-label="2 essais restants"/)
  assert.match(html, /L’énigme n°/)
  const charade = await rendu('components/Sphinx.tsx', 'ParcheminDeLEnigme', {
    enigme: { numero: '697', sorte: 'charade', vers: ['Mon premier…'], source: { recueil: 'Un recueil', page: '1', facSimile: 'https://fr.wikisource.org/' } },
    essaisRestants: 3,
    versMontres: 1,
    valeur: '',
    faux: false,
    onValeur: () => {},
    onRepondre: () => {},
    onChat: () => {},
  })
  assert.match(charade, /La charade n°/, 'une charade se présente comme telle')
})

// Le premier essai du propriétaire, en production, le 24 novembre 2026 : « un
// bouton qui permet de revenir plus tard si on ne veut pas y réfléchir de
// suite ». L'énigme ouverte n'avait que la langue au chat — Échap seul la
// remettait à plus tard, et un téléphone n'en a pas —, et le menu disait « Pas
// aujourd'hui » pour un Sphinx qui reste épinglé jusqu'à minuit.
test('l’énigme se remet à plus tard d’un toucher, ses essais gardés, et le Sphinx ne promet pas de revenir demain', async () => {
  const html = await rendu('components/Sphinx.tsx', 'ParcheminDeLEnigme', {
    enigme: { numero: '32', sorte: 'enigme', vers: ['Premier vers,'], source: { recueil: 'Un recueil', page: '1', facSimile: 'https://fr.wikisource.org/' } },
    essaisRestants: 2,
    versMontres: 1,
    valeur: '',
    faux: false,
    onValeur: () => {},
    onRepondre: () => {},
    onChat: () => {},
    onPlusTard: () => {},
  })
  // Les deux sorties, côte à côte sous la réponse : remettre à plus tard d'abord, abandonner ensuite.
  assert.match(html, /<div class="sx-issues"><button type="button" class="sx-plus-tard">Plus tard<\/button><button type="button" class="sx-chat">Je donne ma langue au chat<\/button><\/div>/)
  const source = lire('client/src/components/Sphinx.tsx')
  // Le menu dit ce que fait le Sphinx : il reste, épinglé, jusqu'à la fin de son énigme — elle ne meurt plus à minuit
  // (le choix du propriétaire du 25 novembre 2026), et aucune de ses répliques ne le promet.
  assert.doesNotMatch(source, /Pas aujourd’hui/)
  assert.ok(!/minuit/.test(source), 'ni une réplique, ni un commentaire : son énigme attend sa fin')
  assert.match(source, /demander\(moi, texte, \[\s*\['oui', 'J’écoute !'\],\s*\['non', 'Plus tard'\],?\s*\]\)/)
  // Le geste part au serveur, qui garde ses essais et ses réponses (`sphinx-pur.test.ts`) ; puis le Sphinx s'épingle.
  assert.match(source, /envoyer\(moi, 'plus-tard'\)[\s\S]*?issue\.current\?\.\(\{ quoi: 'plus-tard', verdict: v \}\)/)
  assert.match(source, /if \(fin\.quoi === 'plus-tard'\) return remettre\(moi\)/)
  assert.match(source, /const remettre = async[\s\S]*?onPartir\('epingle'\)/)
  // Une visite n'arrive qu'un jour sur trois : « Reviens demain » promettait ce que le tirage ne tient pas.
  assert.doesNotMatch(source, /[Rr]eviens demain/)
})

// Il ne surgit qu'une fois par visite (le retour du propriétaire du 24 novembre 2026) : la page dit son arrivée au
// serveur, qui l'épingle ensuite (`sphinx-accueil.test.ts`). Dite avant qu'il soit là, une page fermée pendant son
// attente l'aurait épinglé sans qu'il ait jamais parlé.
test('la visite dit son arrivée au serveur, une fois le Sphinx à l’écran', () => {
  const source = lire('client/src/components/Sphinx.tsx')
  assert.match(source, /await arriver\(moi\)\s*\n(?:\s*\/\/.*\n)*\s*if \(v\.etat === 'proposee'\) void api\.joueur\.gesteDuSphinx\('surgir'\)\.catch\(\(\) => \{\}\)/)
})

// Le souhait du propriétaire, le 1er décembre 2026 : « à partir de la seconde visite, passer rapidement le texte ». Le
// serveur dit si le Sphinx lui est déjà apparu (`dejaApparu`, `sphinx-accueil.test.ts`) ; ce qui suit ne se lit qu'au
// code — le bouton et ce qu'il fait se photographient (`rendu-sphinx.ts`, le cas `passer`).
test('la présentation se passe d’un toucher à qui le Sphinx est déjà apparu, et se retient comme dite', () => {
  const source = lire('client/src/components/Sphinx.tsx')
  // Seulement alors, et le temps qu'elle se dit : posé avant « Psst », retiré une fois le Divin du moment nommé.
  const presentation = source.slice(source.indexOf('if (donnees.dejaApparu)'), source.indexOf('return proposer(moi, suite ?'))
  assert.ok(presentation.length > 0, 'la présentation se passe sous `dejaApparu`')
  assert.ok(presentation.indexOf('setPassable(true)') < presentation.indexOf('DIT.psst(prenom)'), 'le bouton paraît avant sa première réplique')
  assert.match(presentation, /DIT\.moment\(v\.divin\.nom\)\)\s*\n(?:\s*\/\/.*\n)*\s*passer\.current = null\s*\n\s*setPassable\(false\)/, 'dite jusqu’au bout, plus rien à passer')
  // Passée : le scénario d'avant s'arrête (son tour change, son toucher ne sert plus), la présentation se retient sur ce
  // téléphone comme si elle s'était dite, et le Sphinx va droit au menu, le Divin du moment à l'écran.
  assert.match(
    source,
    /passer\.current = \(\) => \{\s*passer\.current = null\s*setPassable\(false\)\s*const apres = \+\+tour\.current\s*toucher\.current = null[\s\S]*?setVue\('focus'\)\s*retenirLaPresentation\(v\.jour\)\s*proposer\(apres, DIT\.passee\(/,
  )
  // Un vrai bouton, nommé, loin de la boîte qu'on touche pour avancer ; le toucher sur la scène l'ignore.
  assert.match(source, /\{passable && \(\s*<button type="button" className="sx-passer" onClick=\{\(\) => passer\.current\?\.\(\)\}>\s*<span>Passer la présentation<\/span>/)
  assert.match(source, /const surLaScene = [\s\S]*?closest\('button, input, form, a'\)/)
  const feuille = lire('client/src/components/sphinx.css')
  assert.match(feuille, /\.sx-passer \{[^}]*min-height: 44px;/, 'sa cible fait 44 px')
  assert.match(feuille, /\.sx-calme \.sx-passer,/, 'sans fondu sous moins de mouvement')
})

// ── L'épingle, dans l'accueil ─────────────────────────────────────────────

test('l’épingle se pose près d’« Entre amis », hors de son nom, et rouvre la visite', async () => {
  // L'accueil lit son adresse en se chargeant (`routes.ts`) : celle de l'accueil, comme `accueil-compact.test.ts`.
  if (!('window' in globalThis)) {
    Object.assign(globalThis, { window: { location: { pathname: '/', search: '', hash: '', origin: 'http://banc', host: 'banc' }, addEventListener: () => {} } })
  }
  const html = await rendu('components/AccueilDesRoles.tsx', 'AccueilJouer', {
    enCours: [],
    onRejoindre: () => {},
    lendemain: null,
    cabinet: false,
    epingle: (await import('react')).default.createElement('button', { className: 'sx-epingle', type: 'button' }),
  })
  const section = html.match(/<section[^>]*aria-labelledby="jouer-amis"[^>]*>([\s\S]*?)<\/section>/)
  assert.ok(section, 'la section « Entre amis »')
  assert.match(section[1], /<span class="label" id="jouer-amis">Entre amis<\/span><button class="sx-epingle"/, 'à côté de son nom, pas dedans')
  const epingle = await rendu('components/Sphinx.tsx', 'EpingleDuSphinx', { onOuvrir: () => {} })
  assert.match(epingle, /<button[^>]*type="button"[^>]*aria-label="Le Sphinx t’attend : écouter son énigme"/)
  assert.match(epingle, /sphinx-art-512\.[0-9a-f]{10}\.webp/, 'son médaillon, le grand')
})

// ── L'album ───────────────────────────────────────────────────────────────

const phrase = (plus: Partial<PhraseDuSphinx> = {}): PhraseDuSphinx => ({
  divin: { key: 'dv:osiris', nom: 'Osiris' },
  mots: [{ forme: '__', texte: 'Il', offert: true }, { forme: '_______' }, { forme: '___', texte: 'sur', offert: true }, { forme: '_____', texte: 'temps', sien: true }],
  aTrouver: 2,
  siens: 1,
  parTous: 2,
  reconstituee: false,
  ...plus,
})

test('l’album montre la phrase du Divin du moment à tout profil, et dit à qui n’est pas habitué comment le devenir', async () => {
  const lettres = await rendu('components/PhraseDuDivin.tsx', 'PhraseDuDivin', { phrase: phrase() })
  assert.match(lettres, /Il/)
  assert.match(lettres, /temps/)
  assert.match(lettres, /mot caché de 7 lettres/, 'un mot caché se dit par sa longueur')
  const compte = await rendu('components/PhraseDuDivin.tsx', 'CompteDeLaPhrase', { phrase: phrase() })
  assert.match(blancs(compte), /Toi : 1 mot/)
  assert.match(blancs(compte), /Tous les habitués : 2 sur 2/)
  assert.match(compte, /sx-jauge|phrase-jauge/)
  const novice = await rendu('components/PhraseDuDivin.tsx', 'ConseilDuSphinx', { phrase: phrase({ siens: 0 }), habitue: false })
  assert.match(blancs(novice), new RegExp(`Le Sphinx ne parle qu’aux habitués : joue ${JOURS_DE_L_HABITUE} jours sur ${FENETRE_DE_L_HABITUE}`))
  const habitue = await rendu('components/PhraseDuDivin.tsx', 'ConseilDuSphinx', { phrase: phrase(), habitue: true })
  assert.doesNotMatch(habitue, /ne parle qu’aux habitués/)
  // Ses barèmes viennent de `shared/sphinx.ts`, jamais recopiés.
  assert.doesNotMatch(lire('client/src/components/PhraseDuDivin.tsx'), /\b4 jours sur 7\b/)
  // L'album la lit à la demande, quand la page des Divins s'ouvre.
  const album = lire('client/src/components/AlbumDesAvatars.tsx')
  assert.match(album, /api\.joueur\.sphinx\(\)/)
  assert.match(album, /rarete === 'divin'/)
})

// ── Les mots des autres, inscrits sur sa phrase ──────────────────────────
//
// Le premier retour de la production, le 24 novembre 2026 : « Je vois nulle
// part où rentrer le mot des autres. » Dans l'album, chaque trait se touche
// pour y inscrire un mot qu'on lui a dit ; dessous, à qui les demander.

test('dans l’album, un trait se touche pour y inscrire un mot, un mot appris se lit en argent, et la liste dit à qui demander', async () => {
  const p = phrase()
  const caches = p.mots.flatMap((m: any, i: number) => (m.texte === undefined ? [i] : []))
  // Sans `onInscrire` — la visite —, rien ne se touche ; dans l'album, chaque trait caché est un bouton nommé.
  const visite = await rendu('components/PhraseDuDivin.tsx', 'PhraseDuDivin', { phrase: p })
  assert.doesNotMatch(visite, /<button/)
  const album = await rendu('components/PhraseDuDivin.tsx', 'PhraseDuDivin', { phrase: p, onInscrire: () => {}, choisie: caches[0] })
  assert.equal((album.match(/<button[^>]*phrase-a-inscrire/g) ?? []).length, caches.length)
  assert.match(album, /aria-label="mot caché de \d+ lettres : y inscrire un mot qu’on t’a dit"/)
  assert.match(album, /phrase-choisi[^>]*aria-pressed="true"/)
  // Un mot appris : à lui, en argent, à part de l'or des siens.
  const appris = { ...p, mots: p.mots.map((m: any, i: number) => (i === caches[0] ? { forme: m.forme, texte: 'Appris', appris: true } : m)), appris: 1 }
  assert.match(await rendu('components/PhraseDuDivin.tsx', 'PhraseDuDivin', { phrase: appris }), /phrase-trouve phrase-appris[^>]*>Appris</)
  assert.match(await rendu('components/PhraseDuDivin.tsx', 'CompteDeLaPhrase', { phrase: { ...appris, siens: 1 } }), /Toi\s:\s1 mot, 1 appris/)
  // Le champ : sa longueur dite, nommé, jamais de focus d'office.
  const champ = await rendu('components/PhraseDuDivin.tsx', 'InscrireUnMot', { phrase: p, place: caches[0], onInscrire: async () => ({ juste: true, erreursRestantes: 5 }), onFermer: () => {} })
  assert.match(champ, /<label for="phrase-inscrire-mot">Un mot qu’on t’a dit, pour ce trait\s:\s\d+ lettres?<\/label>/)
  assert.match(champ, /<input id="phrase-inscrire-mot"/)
  assert.doesNotMatch(lire('client/src/components/PhraseDuDivin.tsx'), /autoFocus/)
  // À qui demander (la maquette validée le 6 décembre 2026) : une seule ligne sous la phrase — trois visages, combien en
  // ont, combien en ont qu'il n'a pas —, la même pour trois habitués ou cent ; touchée, la feuille.
  const visages = [
    { id: 'a', avatar: '🦊', ami: true },
    { id: 'b', avatar: '🐻' },
    { id: 'c', avatar: '🐸' },
  ]
  const ligne = await rendu('components/QuiADesMots.tsx', 'QuiADesMotsDeLaPhrase', { phrase: { ...p, apercuDeQui: { combien: 23, pourToi: 12, visages } }, onOuvrir: () => {} })
  assert.match(ligne, /<button type="button" class="qui-ligne" aria-haspopup="dialog" aria-label="23 habitués ont des mots, 12 en ont que tu n’as pas : voir à qui les demander"/)
  assert.equal((ligne.match(/class="qui-visage[ "]/g) ?? []).length, 3, 'trois visages, jamais plus')
  assert.match(ligne, /class="qui-visage qui-visage-ami"/)
  // À l'œil, les mots des onglets de la feuille, une ligne de texte chacun : ceux de la maquette passaient sur deux lignes
  // dans la fiche, en 360 de large ; l'oreille entend la phrase entière.
  assert.match(ligne, /<b>23 ont des mots<\/b>/)
  assert.match(blancs(ligne), /<span class="qui-pour-toi">12 en ont pour toi<\/span>/)
  const seul = await rendu('components/QuiADesMots.tsx', 'QuiADesMotsDeLaPhrase', { phrase: { ...p, apercuDeQui: { combien: 1, pourToi: 0, visages: visages.slice(1, 2) } }, onOuvrir: () => {} })
  assert.match(seul, /aria-label="1 habitué a des mots, tu as déjà tous leurs mots : voir à qui les demander"/)
  assert.match(seul, /<b>1 a des mots<\/b>/)
  assert.match(seul, /<span class="qui-rien">Déjà tous à toi<\/span>/)
  assert.equal(await rendu('components/QuiADesMots.tsx', 'QuiADesMotsDeLaPhrase', { phrase: p, onOuvrir: () => {} }), '', 'personne : rien')
  // La liste de la feuille : ses amis à part, en tête ; « Pour toi », ceux qui en ont pour lui, qui en a le plus d'abord ;
  // « Tous », aussi ceux qui n'ont rien de neuf pour lui ; un prénom cherché ; un nom touché ouvre sa carte.
  const q = (id: string, nom: string, mots: number, pourToi: number, ami = false) => ({ id, nom, avatar: '🦊', mots, pourToi, ...(ami && { ami: true }) })
  const tous = [q('tom', 'Tom', 1, 0, true), q('lea', 'Léa', 3, 1, true), q('hugo', 'Hugo', 5, 3), q('zoe', 'Zoé', 2, 0), q('ines', 'Inès', 2, 2)]
  const liste = (props: object) => rendu('components/QuiADesMots.tsx', 'ListeDeQuiADesMots', { qui: tous, onglet: 'pour-toi', texte: '', onOuvrir: () => {}, onTous: () => {}, ...props })
  const pourToi = await liste({})
  assert.deepEqual([...pourToi.matchAll(/<b>([^<]+)<\/b>/g)].map(m => m[1]), ['Léa', 'Hugo', 'Inès'])
  assert.match(pourToi, /<h3 id="qui-amis-titre" class="label">Ton ami<\/h3>/)
  assert.match(pourToi, /aria-label="La carte d’Inès — 2 mots trouvés, 2 que tu n’as pas"/)
  assert.match(pourToi, /<span class="qui-neuf">3 pour toi<\/span>/)
  assert.doesNotMatch(pourToi, /déjà à toi/)
  const tousVus = await liste({ onglet: 'tous' })
  assert.deepEqual([...tousVus.matchAll(/<b>([^<]+)<\/b>/g)].map(m => m[1]), ['Tom', 'Léa', 'Hugo', 'Zoé', 'Inès'])
  assert.match(tousVus, /aria-label="La carte de Zoé — 2 mots trouvés, tu les as déjà"/)
  assert.match(tousVus, /<span class="qui-deja">déjà à toi<\/span>/)
  assert.deepEqual([...(await liste({ onglet: 'tous', texte: 'INES' })).matchAll(/<b>([^<]+)<\/b>/g)].map(m => m[1]), ['Inès'], 'sans casse ni accents')
  assert.match(blancs(await liste({ onglet: 'tous', texte: 'Paul' })), /Personne ne s’appelle « Paul » parmi eux/)
  const rienPourLui = await liste({ qui: tous.map(x => ({ ...x, pourToi: 0 })) })
  assert.match(blancs(rienPourLui), /Tu as déjà tous les mots qu’ils ont trouvés : le Sphinx en soufflera d’autres/)
  assert.match(rienPourLui, />Voir tous ceux qui en ont</)
  // La feuille lit la liste à son ouverture, par sa route ; jamais de focus d'office — le clavier cacherait la liste.
  const feuille = lire('client/src/components/QuiADesMots.tsx')
  assert.match(feuille, /api\.joueur\s*\.quiADesMotsDuSphinx\(cle\)/)
  assert.match(feuille, /qui\.length >= NOMS_POUR_CHERCHER/)
  assert.doesNotMatch(feuille, /autoFocus/)
  // L'album pose la ligne sous la phrase du Divin du moment et d'une phrase retrouvée pas encore lue, et la feuille avant
  // la carte d'un joueur, qui s'ouvre par-dessus elle ; le Sphinx dit où.
  const album2 = lire('client/src/components/AlbumDesAvatars.tsx')
  assert.match(album2, /api\.joueur\.inscrireUnMotDuSphinx\(cle, place, mot\)/)
  assert.match(album2, /<QuiADesMotsDeLaPhrase phrase=\{phrase\} onOuvrir=\{\(\) => ouvrirQui\(cle\)\} \/>/)
  assert.match(album2, /<FeuilleDeQuiADesMots [^]*?\/>\s*\)\}\s*\{carte\}/)
  assert.match(lire('client/src/components/Sphinx.tsx'), /dans ton album, tu inscriras leurs mots sur ta phrase/)
})

// « Des riddles durs » (le choix du propriétaire du 26 novembre 2026) : un problème difficile, le Sphinx l'annonce
// redoutable, et qu'on a des jours pour y réfléchir — à chaque ouverture, puisqu'il attend sa fin.
test('un problème redoutable, le Sphinx le dit en l’ouvrant', () => {
  const source = lire('client/src/components/Sphinx.tsx')
  assert.match(source, /ecouteRedoutable: 'Cette fois, un problème \*redoutable\*\. Prends des jours s’il le faut : il t’attendra\.'/)
  // Une pièce en vers dit l'année de son livre (`livre`, null pour un problème) ; un problème, redoutable ou non.
  assert.match(source, /const livre = !probleme \? laSource\(v\.enigme\.source\.recueil\) : null/)
  assert.match(source, /livre \? DIT\.ecoute\([^\n]*\) : v\.enigme\.redoutable \? DIT\.ecouteRedoutable : DIT\.ecouteProbleme/)
})

// Un mot neuf par jour en moyenne, la même chance pour chaque énigme résolue, à toute heure (le choix du propriétaire du
// 26 novembre 2026) : pas cette fois, le Sphinx le dit — sans promettre l'heure ni le premier levé.
test('pas de mot neuf cette fois : le Sphinx le dit au joueur qui reçoit un mot déjà trouvé', () => {
  const source = lire('client/src/components/Sphinx.tsx')
  assert.match(source, /pasLeNeuf: 'Pas de mot neuf cette fois : je n’en souffle qu’un par jour, à peu près, et au hasard\./)
  assert.match(source, /dire\(moi, neuf \? DIT\.neuf : v\.pasLeMotNeuf \? DIT\.pasLeNeuf : DIT\.dejaTrouve\)/)
  assert.doesNotMatch(source, /celui d’aujourd’hui est parti/)
})

// Une phrase retrouvée par tous, chacun peut la finir avec le Sphinx, mot à mot (le choix du propriétaire du
// 26 novembre 2026) : l'album le propose, la visite aussi, et le Sphinx parle de la suite plutôt que du Divin du moment.
test('une phrase retrouvée se finit avec le Sphinx : l’album le propose et dit celle qu’il finit, la visite le propose au dernier mot', () => {
  const album = lire('client/src/components/AlbumDesAvatars.tsx')
  assert.match(album, />\s*La finir avec le Sphinx\s*</)
  assert.match(album, /api\.joueur\.finirLaPhraseDuSphinx\(cle\)/)
  assert.match(album, />\s*Revenir au Divin du moment\s*</)
  // Sur une ligne en 360 de large, comme « Sa phrase, retrouvée par tous » : « … que tu finis avec le Sphinx » en prenait deux.
  assert.match(album, /'Sa phrase, que tu finis'/)
  const visite = lire('client/src/components/Sphinx.tsx')
  // Le serveur dit quand son mot était le dernier qui manquait à tous : la visite ne le devine plus.
  assert.match(visite, /const entiere = v\.retrouvee === true/)
  assert.match(visite, /\['finir', 'La finir avec toi'\]/)
  assert.match(visite, /api\.joueur\.finirLaPhraseDuSphinx\(lui\.divin\.key\)/)
  // Une visite pour la suite : le Sphinx en parle, et la dit finie au dernier mot.
  assert.match(visite, /suite \? DIT\.suite\(v\.divin\.nom, suite\.choisie\) : DIT\.moment\(v\.divin\.nom\)/)
  assert.match(visite, /reste === 0 \? DIT\.finie\(nom\) : DIT\.resteAFinir\(reste\)/)
})

// ── Une phrase retrouvée par tous : un choix, jamais imposée ──────────────

test('une phrase retrouvée se dévoile à la demande : l’album la propose, la visite la propose, l’accueil l’annonce sans un mot', async () => {
  // L'album : ses mots, la forme du reste, et le geste — confirmé, puis ce qui s'y dévoile se retourne.
  const album = lire('client/src/components/AlbumDesAvatars.tsx')
  assert.match(album, /La phrase est retrouvée : la lire/)
  // Dévoilée par la descente de son Divin (le 6 décembre 2026), elle ne se dit pas « retrouvée » : ce n'est pas le travail
  // de tous.
  assert.match(album, /confirmDialog\(\{[\s\S]*?title: parSaDescente \? 'Lire sa légende \?' : 'Lire la phrase entière \?'/)
  assert.match(album, /parSaDescente \? 'Il est descendu : lire sa légende' : 'La phrase est retrouvée : la lire'/)
  assert.match(album, /api\.joueur\.lirePhraseDuSphinx\(cle\)/)
  assert.match(album, /placesDevoilees\(avant, phrase\)/)
  // L'album n'emporte toujours pas la visite pour autant.
  assert.ok(!importsStatiques(path.join(client, 'components/AlbumDesAvatars.tsx')).has(path.join(client, 'components/Sphinx.tsx')))
  // La visite : le mot qui manquait à tous, et le Sphinx propose de la lire, de la finir avec lui, ou pas maintenant.
  const visite = lire('client/src/components/Sphinx.tsx')
  assert.match(visite, /if \(entiere && apres\.aDevoiler\)/)
  assert.match(visite, /demander\(moi, DIT\.laLire, \[\s*\['lire', 'La lire'\],\s*\['finir', 'La finir avec toi'\],\s*\['plus-tard', 'Pas maintenant'\],?\s*\]\)/)
  // Ce qui s'y dévoile : seulement ce que la phrase d'après dit de plus.
  const { placesDevoilees } = await import(url('components/PhraseDuDivin.tsx'))
  assert.deepEqual(placesDevoilees(phrase(), phrase({ mots: [...phrase().mots.slice(0, 1), { forme: '_______', texte: 'Tsdfghj' }, ...phrase().mots.slice(2)] })), [1])
  // L'accueil : son Divin et ceux qui l'ont retrouvée, à la place d'« À la une », et toute la ligne mène à l'album ; sa
  // croix, un second bouton à côté de la ligne, la ferme sans y passer.
  const annonce = { id: 'phrase:dv:osiris', sorte: 'phrase', divin: { key: 'dv:osiris', nom: 'Osiris' }, grace: ['Léa', 'Tom', 'Camille (2)'], autres: 4, le: 1 }
  const html = blancs(await rendu('components/CarteDeLAdministrateur.tsx', 'CarteDeLAdministrateur', { annonce, prenom: 'Nina', onRanger: () => {}, onFermer: () => {} }))
  assert.match(
    html,
    /<li class="annonce-phrase annonce-retrouvee annonce-a-fermer"><button type="button" class="annonce-phrase-ligne" aria-label="La phrase d’Osiris est retrouvée, grâce à Léa, Tom, Camille \(2\) et 4 autres\. La voir dans ton album">/,
  )
  assert.match(html, /<\/button><button type="button" class="annonce-phrase-fermer" aria-label="Fermer l’annonce de la phrase d’Osiris">/, 'sa croix, hors de la ligne')
  // Sans geste pour la fermer, pas de croix.
  const sansCroix = await rendu('components/CarteDeLAdministrateur.tsx', 'CarteDeLAdministrateur', { annonce, prenom: 'Nina', onRanger: () => {} })
  assert.match(sansCroix, /<li class="annonce-phrase annonce-retrouvee">/)
  assert.doesNotMatch(sansCroix, /annonce-phrase-fermer/)
  const feuille = lire('client/src/styles.css')
  assert.match(feuille, /\.accueil:has\(\.annonce-phrase\) \.une-cadre \{ display: none; \}/)
  assert.match(feuille, /\.accueil:has\(\.annonce-phrase\) \.haut-en-chemin \{ height: var\(--accueil-missions\); \}/)
  // Ses étincelles luisent — immobiles sous moins de mouvement —, et sa croix se touche sur 44 px.
  assert.match(feuille, /\.annonce-retrouvee \.annonce-phrase-icone \.icon \{ animation: affiche-etincelle /)
  assert.match(feuille, /@media \(prefers-reduced-motion: reduce\) \{\s*\.annonce-retrouvee \.annonce-phrase-icone \.icon \{ animation: none; \}/)
  assert.match(feuille, /\.annonce-phrase-fermer \{[^}]*width: 44px; height: 44px;/)
})

test('la phrase retrouvée reste sur l’accueil jusqu’à ce qu’il la touche : jamais retenue en paraissant, retenue au serveur à son geste', async () => {
  // Le retour du propriétaire du 9 décembre 2026 : montrée une fois, retenue dès qu'elle paraissait, elle passait inaperçue.
  if (!('window' in globalThis)) {
    Object.assign(globalThis, { window: { location: { pathname: '/', search: '', hash: '', origin: 'http://banc', host: 'banc' }, addEventListener: () => {} } })
  }
  const memoire = new Map<string, string>()
  const avant = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { getItem: (k: string) => memoire.get(k) ?? null, setItem: (k: string, v: string) => void memoire.set(k, v), removeItem: (k: string) => memoire.delete(k) },
  })
  try {
    const { annoncesPasVues, retenirCommeVues } = await import(url('components/AccueilDesRoles.tsx'))
    const laPhrase = { id: 'phrase:dv:osiris', sorte: 'phrase', divin: { key: 'dv:osiris', nom: 'Osiris' }, grace: ['Léa'], autres: 0, le: 1 }
    const leDon = { id: 'don:1', sorte: 'confettis', confettis: 20, mot: null, le: 1 }
    // Montrée sur ce téléphone, elle ne s'y retient pas — le don, si.
    retenirCommeVues('p1', [laPhrase, leDon])
    assert.deepEqual(JSON.parse(memoire.get('quizz.annonces.vues.p1')!), ['don:1'])
    assert.deepEqual(
      annoncesPasVues('p1', [laPhrase, leDon]).map((a: { id: string }) => a.id),
      ['phrase:dv:osiris'],
      'elle revient à l’accueil suivant',
    )
    // Même retenue par une page d'avant : c'est le serveur qui la tait.
    memoire.set('quizz.annonces.vues.p1', JSON.stringify(['phrase:dv:osiris', 'don:1']))
    assert.deepEqual(
      annoncesPasVues('p1', [laPhrase, leDon]).map((a: { id: string }) => a.id),
      ['phrase:dv:osiris'],
    )
  } finally {
    if (avant) Object.defineProperty(globalThis, 'localStorage', avant)
    else delete (globalThis as { localStorage?: unknown }).localStorage
  }
  // Rien ne la dit vue au serveur en paraissant ; « La voir » — la requête part avec la page — et sa croix, si.
  const accueil = lire('client/src/components/AccueilDesRoles.tsx')
  assert.doesNotMatch(accueil, /for \(const a of lues\.montrees\) if \(a\.sorte === 'phrase'\)/, 'pas en paraissant')
  assert.match(accueil, /if \(a\.sorte === 'phrase'\) api\.joueur\.phraseAnnoncee\(a\.divin\.key, true\)\.catch\(\(\) => \{\}\)\s*\/\/[^\n]*\n\s*retenirPourLAlbum/, '« La voir »')
  assert.match(accueil, /onFermer=\{\s*\/\/[^\n]*\n\s*a\.sorte === 'phrase'\s*\? \(\) => \{\s*api\.joueur\.phraseAnnoncee\(a\.divin\.key\)/, 'sa croix')
  assert.match(lire('client/src/api.ts'), /'\/api\/joueur\/sphinx\/annonce', \{ method: 'POST', body: JSON\.stringify\(\{ divin \}\), keepalive: enPartant \}/)
})

// ── La phrase inventée des photos ─────────────────────────────────────────

test('la phrase inventée remplace la légende que lit le Sphinx, au banc seulement — jamais en ligne', async () => {
  // En ligne, `index.ts` ne pose ni la phrase inventée, ni la réserve, ni le tirage des tests.
  const enLigne = lire('server/src/index.ts')
  for (const option of ['phraseInventeeDuSphinx', 'enigmesDuSphinx', 'tirageDuSphinx', 'tirageDeLaDifficileDuSphinx']) assert.doesNotMatch(enLigne, new RegExp(option), option)
  const horloge = { t: Date.UTC(2026, 8, 26, 10, 0) }
  const banc = await demarrer({ horlogeDuJour: () => horloge.t, tirageDuSphinx: () => 0, phraseInventeeDuSphinx: INVENTEE })
  try {
    const admin = await connexionAnimateur(banc.url)
    assert.equal((await ecrire(banc.url, '/api/admin/maintenance/pages/sphinx', { etat: 'ouverte' }, admin, 'PUT')).status, 200)
    const lea = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')
    const r = (await (await fetch(`${banc.url}/api/joueur/sphinx`, { headers: { Cookie: lea } })).json()) as { phrase: PhraseDuSphinx }
    const attendus = motsDeLaLegende(INVENTEE)
    assert.deepEqual(
      r.phrase.mots.map(m => m.forme),
      attendus.map(m => m.forme),
      'la forme de la phrase inventée',
    )
    assert.equal(r.phrase.aTrouver, attendus.filter(m => m.cache).length)
    assert.deepEqual(
      r.phrase.mots.filter(m => m.offert).map(m => m.texte),
      attendus.filter(m => !m.cache).map(m => m.texte),
      'ses petits mots offerts sont les siens',
    )
  } finally {
    await banc.close()
  }
})

// Une visite sur cinq, un problème (le souhait du propriétaire du 25 novembre 2026, sur les « Can you solve this
// riddle? » de TED-Ed ; la maquette du même jour) : sans indice, un nombre au clavier des chiffres ou des cartes d'un
// seul toucher, puis la solution pas à pas.
test('un problème : son récit, sa question, un champ au clavier des chiffres ou des cartes d’un seul toucher — sans indice', async () => {
  const probleme = {
    titre: 'Le passeur',
    recit: ['Premier paragraphe.', 'Second paragraphe.'],
    question: 'Combien de traversées ?',
    aide: 'Un aller compte pour une.',
    figure: '🐺 🐐 🥬',
    reponse: { sorte: 'nombre' },
    source: { texte: 'Problème traditionnel' },
  }
  const enigme = { numero: 'p1', sorte: 'probleme', vers: [], source: { recueil: 'Problème traditionnel', page: '', facSimile: '' }, probleme }
  const rien = () => {}
  const props = { essaisRestants: 3, versMontres: 1, valeur: '', faux: false, onValeur: rien, onRepondre: rien, onChat: rien, onPlusTard: rien }
  const html = blancs(await rendu('components/Sphinx.tsx', 'ParcheminDeLEnigme', { ...props, enigme }))
  assert.match(html, /<p class="sx-sourcil">Le problème du passeur<\/p>/)
  assert.match(html, /<p class="sx-la">Premier paragraphe\.<\/p><p>Second paragraphe\.<\/p>/, 'le récit paraît paragraphe par paragraphe')
  assert.match(html, /inputMode="numeric"|inputmode="numeric"/, 'le clavier des chiffres')
  assert.doesNotMatch(html, /autofocus/i, 'le clavier ne s’ouvre que si on touche le champ')
  assert.equal(html.match(/<span class="sx-essais"[^>]*>(.*?)<\/span>/)?.[1].match(/<i/g)?.length, 3)
  assert.match(html, /Plus tard<\/button><button type="button" class="sx-chat">Je donne ma langue au chat/)
  // À choisir : une carte par proposition, et un seul essai.
  const aChoisir = { ...enigme, probleme: { ...probleme, reponse: { sorte: 'choix', propositions: [{ texte: 'Le loup', emoji: '🐺' }, { texte: 'La chèvre' }] } } }
  const choix = blancs(await rendu('components/Sphinx.tsx', 'ParcheminDeLEnigme', { ...props, essaisRestants: 1, enigme: aChoisir }))
  assert.equal(choix.match(/<div class="sx-propositions"[^>]*>(.*?)<\/div>/)?.[1].match(/<button/g)?.length, 2)
  assert.doesNotMatch(choix, /<form/, 'pas de champ')
  assert.equal(choix.match(/<span class="sx-essais"[^>]*>(.*?)<\/span>/)?.[1].match(/<i/g)?.length, 1)
  // Pas d'indice (le choix du propriétaire, le même jour) : la maquette en proposait un.
  assert.ok(!lire('client/src/components/Sphinx.tsx').includes('Un indice'))
})

test('la solution d’un problème s’écrit étape par étape, et dit la réponse au bout', async () => {
  const enigme = {
    numero: 'p1',
    sorte: 'probleme',
    vers: [],
    source: { recueil: 'Problème traditionnel', page: '', facSimile: '' },
    probleme: { titre: 'Le passeur', recit: ['Un.'], question: 'Combien ?', reponse: { sorte: 'nombre' }, source: { texte: 'Problème traditionnel' } },
    solution: 'sept traversées',
    explication: [{ dit: 'D’abord la chèvre.', etat: '🐺🥬 | 🐐' }, { dit: 'Puis le reste.' }],
  }
  const une = blancs(await rendu('components/Sphinx.tsx', 'SolutionDuProbleme', { enigme, etape: 1 }))
  assert.match(une, /1 sur 2/)
  assert.match(une, /<li class="sx-courante"><span class="sx-etape-dit">D’abord la chèvre\.<\/span><span class="sx-etape-etat" aria-hidden="true">🐺🥬 \| 🐐<\/span><\/li><\/ol>/)
  assert.doesNotMatch(une, /Puis le reste|Réponse/)
  const toutes = blancs(await rendu('components/Sphinx.tsx', 'SolutionDuProbleme', { enigme, etape: 2 }))
  assert.match(toutes, /Réponse : sept traversées/)
})

test('l’étape dite reste dans le cadre, la réponse avec la dernière — redite quand la boîte grandit', () => {
  // La dernière réplique, plus longue, relevait le bas du cadre après le défilement : la réponse finissait 36 px sous
  // son bord en 360 × 640 (le 26 novembre 2026). Ce qui se voit se mesure au navigateur (`rendu-sphinx.ts`, `etapeCachee`).
  const source = lire('client/src/components/Sphinx.tsx')
  const montrer = /const montrerLEtape = \(\) => \{([\s\S]*?)\n {2}\}/.exec(source)?.[1] ?? ''
  assert.match(montrer, /querySelector\('\.sx-solution-fin'\) \?\? r\?\.querySelector\('\.sx-courante'\)/, 'la réponse d’abord, sinon l’étape')
  assert.match(montrer, /scrollIntoView\?\.\(\{ block: 'nearest' \}\)/)
  const boite = /const o = new ResizeObserver\(\(\) => \{([\s\S]*?)\}\)/.exec(source)?.[1] ?? ''
  assert.match(boite, /--sx-boite-h[\s\S]*montrerLEtape\(\)/, 'la boîte mesurée, puis l’étape redite')
  assert.match(source, /useLayoutEffect\(montrerLEtape, \[vue, etape\]\)/)
  // Elle paraît à 96 % de sa taille : sa marge de défilement garde son pied dans le cadre une fois à sa mesure.
  assert.match(lire('client/src/components/sphinx.css'), /\.sx-etapes li\.sx-courante \{[^}]*scroll-margin-bottom: \d+px/)
})

test('une énigme plus longue que son cadre se lit et se répond sur tout téléphone : le cadre reçoit le doigt, suit le vers qui paraît, amène le champ', () => {
  // Le retour du 13 décembre 2026, la capture d'un iPhone : une charade de treize vers coupée au bord du cadre, sans
  // champ ni « Plus tard ». Le cadre du haut défilait sous Chrome, pas sous Safari : il portait `pointer-events: none`,
  // et Safari ne fait pas défiler au doigt un cadre qui refuse les gestes, même sur ses enfants qui les reçoivent. Ce
  // qui se voit se mesure au navigateur (`rendu-sphinx.ts`, le cas `longue`) — Chromium seulement : la règle se garde ici.
  const feuilles = ['client/src/components/sphinx.css', 'client/src/styles.css']
  for (const feuille of feuilles) {
    const css = lire(feuille).replace(/\/\*[\s\S]*?\*\//g, '')
    for (const [, selecteur, corps] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      if (!/overflow(-[xy])?\s*:\s*[^;]*\b(auto|scroll)\b/.test(corps)) continue
      assert.ok(!/pointer-events\s*:\s*none/.test(corps), `${feuille} : « ${selecteur.trim()} » défile et refuse les gestes — un iPhone ne le ferait pas défiler`)
    }
  }
  const css = lire('client/src/components/sphinx.css')
  const haut = /\n\.sx-haut \{([^}]*)\}/.exec(css)?.[1] ?? ''
  assert.match(haut, /overflow-y: auto/)
  assert.match(haut, /pointer-events: auto/, 'dit en clair : la règle de son parent, `.sx-cadre`, les refuse')
  // La scène suit le vers qui paraît et amène le champ avec ses sorties — par le cadre, sans faire défiler la page.
  const source = lire('client/src/components/Sphinx.tsx')
  const amener = /const amener = \(selecteur: string\) => \{([\s\S]*?)\n {2}\}/.exec(source)?.[1] ?? ''
  assert.match(amener, /haut\.current/)
  assert.match(amener, /cadre\.scrollTo\(\{ top: cadre\.scrollTop \+ de, behavior: calme \? 'auto' : 'smooth' \}\)/)
  assert.doesNotMatch(amener, /scrollIntoView/)
  assert.match(source, /amener\(`\.sx-de-la-manche\.sx-montre \.sx-vers span:nth-child\(\$\{i\}\)`\)/, 'chaque vers de son énigme de la manche')
  assert.match(source, /if \(champManche && lue === null\) amener\('\.sx-de-la-manche\.sx-montre \.sx-issues'\)/, 'son champ et « Plus tard »')
  assert.match(source, /amener\(`:scope > \.sx-parchemin\.sx-montre \.sx-vers span:nth-child\(\$\{i\}\)`\)/, 'chaque vers d’une visite')
  assert.match(source, /else amener\(':scope > \.sx-parchemin\.sx-montre \.sx-issues'\)/, 'son champ et ses deux sorties')
})

// ── Les trois énigmes ─────────────────────────────────────────────────────
//
// Le plan du 13 décembre 2026 (`retours/2026-12-13/les-trois-enigmes/`) : le tableau de la manche et son énigme, la
// règle en colère la première fois. Des énigmes et des prénoms inventés ; ce qui se voit se photographie
// (`rendu-sphinx.ts`, le cas `manche`).

const membre = (id: string, nom: string, toi = false) => ({ id, nom, avatar: '🦊', ...(toi && { toi: true as const }) })
const enigmeDeLaManche = (e: object) => ({
  id: 100,
  place: 1,
  etat: 'ouverte',
  sorte: 'enigme',
  vers: ['Je passe sans bruit,', 'Et je reviens chaque nuit.'],
  membres: [membre('lea', 'Léa', true), membre('tom', 'Tom')],
  places: 2,
  tentatives: [],
  source: { recueil: 'Un million d’énigmes, charades et logogriphes, publié par Hilaire Le Gai (Pierre-Alexandre Gratet-Duplessis), Paris, Passard, 1858' },
  ...e,
})

test('les trois énigmes : le tableau dit le compte, la sienne et « toi », les jours qui restent — et rien d’une réponse', async () => {
  const manche = {
    rang: 1,
    etat: 'ouverte',
    resolues: 1,
    divin: { key: 'dv:osiris', nom: 'Osiris' },
    enigmes: [
      enigmeDeLaManche({ sienne: true, joursRestants: 2 }),
      enigmeDeLaManche({ id: 110, place: 2, membres: [membre('ines', 'Inès'), membre('hugo', 'Hugo')], etat: 'resolue' }),
      enigmeDeLaManche({ id: 120, place: 3, membres: [], remplacement: 1 }),
    ],
  }
  const html = blancs(await rendu('components/Sphinx.tsx', 'TableauDeLaManche', { manche }))
  assert.match(html, /<b>1\/3<\/b>/)
  assert.match(html, /aria-label="1 résolue sur 3"/)
  assert.match(html, /sx-carte sx-sienne[\s\S]*Ton énigme[\s\S]*Encore 2 jours[\s\S]*toi/)
  assert.match(html, /Énigme 2[\s\S]*Résolue/)
  assert.match(html, /Énigme 3 · nouvelle[\s\S]*Elle attend ses premiers membres/)
  for (const champ of ['solution', 'C’était', 'numero', 'Wikisource']) assert.ok(!html.includes(champ), champ)
  // Son dernier jour se dit.
  assert.match(blancs(await rendu('components/Sphinx.tsx', 'TableauDeLaManche', { manche: { ...manche, enigmes: [enigmeDeLaManche({ sienne: true, joursRestants: 1 })] } })), /Dernier jour/)
})

// De temps en temps, une difficile à la place de la moyenne, et le Sphinx l'annonce (le choix du propriétaire du
// 14 décembre 2026, « Il l'annonce ») : sur sa carte, sur son énigme, et de vive voix en donnant les énigmes.
test('les trois énigmes : une redoutable se dit sur sa carte et sur son énigme, et le Sphinx la nomme en donnant les énigmes', async () => {
  const manche = {
    rang: 7,
    etat: 'ouverte',
    resolues: 0,
    divin: { key: 'dv:osiris', nom: 'Osiris' },
    enigmes: [
      enigmeDeLaManche({ sienne: true, joursRestants: 3 }),
      enigmeDeLaManche({ id: 110, place: 2, membres: [membre('ines', 'Inès')], redoutable: true }),
      enigmeDeLaManche({ id: 120, place: 3, membres: [] }),
    ],
  }
  const html = blancs(await rendu('components/Sphinx.tsx', 'TableauDeLaManche', { manche }))
  assert.equal(html.match(/sx-redoutable/g)?.length, 1, 'une carte, la sienne')
  assert.match(html, /class="sx-carte sx-redoutable"[\s\S]*?Énigme 2<span class="sx-carte-redoutable"> · redoutable<\/span>/)
  const sienne = blancs(await rendu('components/Sphinx.tsx', 'ParcheminDeLaManche', { enigme: enigmeDeLaManche({ sienne: true, essaisRestants: 3, redoutable: true }), champ: true }))
  assert.match(sienne, /class="sx-sourcil">Ton énigme<span class="sx-carte-redoutable"> · redoutable<\/span>/)
  const source = lire('client/src/components/Sphinx.tsx')
  const scenario = source.slice(source.indexOf('const direLaRedoutable = async'), source.indexOf('// Le scénario : joué une fois'))
  // Une redoutable encore ouverte, nommée par son rang — « la tienne » si c'est la sienne.
  assert.match(scenario, /m\.enigmes\.find\(e => e\.redoutable && e\.etat === 'ouverte'\)/)
  assert.match(scenario, /DIT\.redoutable\(RANGS_DE_LA_MANCHE\[r\.place - 1\] \?\? '', r\.id === sienne\?\.id\)/)
  // À la règle comme à la nouvelle énigme : dite chaque fois qu'il donne les énigmes.
  assert.match(scenario, /DIT\.laTienne[^\n]*\n\s*await direLaRedoutable\(moi, m, sienne\)\n\s*await dire\(moi, DIT\.troisJours\)/)
  assert.match(scenario, /DIT\.tuRejoins[^\n]*\n\s*await direLaRedoutable\(moi, m, sienne\)/)
  assert.match(source, /redoutable: \(rang: string, sienne: boolean\) =>/)
})

test('les trois énigmes : la sienne a son champ et « Plus tard », jamais la langue au chat ; celle d’un autre se lit sans champ ; close, sa réponse', async () => {
  const sienne = blancs(await rendu('components/Sphinx.tsx', 'ParcheminDeLaManche', { enigme: enigmeDeLaManche({ sienne: true, essaisRestants: 2 }), champ: true }))
  assert.match(sienne, /Ton énigme/)
  assert.match(sienne, /avec [\s\S]*Tom/)
  assert.ok(!sienne.includes('Léa'), 'il ne se nomme pas lui-même')
  assert.match(sienne, /<input id="sx-reponse-manche"/)
  assert.ok(!/autofocus/i.test(sienne), 'le clavier ne monte pas de lui-même')
  assert.match(sienne, /Plus tard/)
  assert.ok(!sienne.includes('langue au chat'), 'elle est à eux tous')
  assert.equal((sienne.match(/sx-perdu/g) ?? []).length, 1, 'un essai sur trois donné')
  assert.ok(!sienne.includes('Seuls ses membres'))
  const dUnAutre = blancs(await rendu('components/Sphinx.tsx', 'ParcheminDeLaManche', { enigme: enigmeDeLaManche({ membres: [membre('ines', 'Inès')] }), champ: true, onRetour: () => {} }))
  assert.match(dUnAutre, /Seuls ses membres peuvent y répondre\. Tu peux les aider\./)
  assert.ok(!dUnAutre.includes('sx-reponse-manche'), 'pas de champ sur l’énigme d’un autre')
  assert.match(dUnAutre, /← Les trois énigmes/)
  // Ce que ses membres ont tenté, avec leur prénom — « Toi » pour lui.
  const tentee = blancs(
    await rendu('components/Sphinx.tsx', 'ParcheminDeLaManche', {
      enigme: enigmeDeLaManche({ sienne: true, tentatives: [{ ...membre('lea', 'Léa', true), texte: 'la pluie', verdict: 'faux', le: 2 }, { ...membre('tom', 'Tom'), texte: 'le vent', verdict: 'brulant', le: 1 }] }),
    }),
  )
  assert.match(tentee, /Ce qu’ils ont tenté[\s\S]*Toi[\s\S]*« la pluie »[\s\S]*non[\s\S]*Tom[\s\S]*« le vent »[\s\S]*ça brûle/)
  const close = blancs(await rendu('components/Sphinx.tsx', 'ParcheminDeLaManche', { enigme: enigmeDeLaManche({ sienne: true, etat: 'resolue', solution: 'La lune', numero: '999', source: { recueil: 'Un livre, publié par Quelqu’un (X), 1858', facSimile: 'https://fr.wikisource.org/wiki/Page:Livre.djvu/9' } }) }))
  assert.match(close, /C’était « La lune »/)
  assert.match(close, /n° 999/)
  assert.match(close, /Wikisource/)
  assert.ok(!close.includes('sx-reponse-manche'), 'close, plus de champ')
  // Une devinette de Rolland (le 14 décembre 2026) dit son livre à elle, et son fac-similé vit sur l'Internet Archive.
  const deRolland = blancs(
    await rendu('components/Sphinx.tsx', 'ParcheminDeLaManche', {
      enigme: enigmeDeLaManche({
        sienne: true,
        etat: 'resolue',
        solution: 'La lune',
        numero: 'R999',
        source: {
          recueil: 'Devinettes ou énigmes populaires de la France, recueillies par Eugène Rolland, Paris, Vieweg, 1877',
          facSimile: 'https://archive.org/details/devinettesoueni00parigoog/page/n40/mode/1up',
        },
      }),
    }),
  )
  assert.match(deRolland, /<i>Devinettes ou énigmes populaires de la France<\/i>, Eugène Rolland, 1877/)
  assert.match(deRolland, />Internet Archive</)
  assert.doesNotMatch(deRolland, /Wikisource/)
  // Une devinette populaire « se disait » : Rolland l'a recueillie, il ne l'a pas écrite.
  const source = lire('client/src/components/Sphinx.tsx')
  assert.match(source, /DIT\.ecoute\(livre\.annee, \/recueillies par\/\.test\(v\.enigme\.source\.recueil\)\)/)
})

// La première fois, en colère, et l'on ne passe pas (le choix du propriétaire du 13 décembre 2026 : « il faut que ça ne
// soit pas passable la première fois. Puis après […] un texte plus court et le sphinx pas en colère »). Ce qui se voit se
// photographie (`rendu-sphinx.ts`, le cas `manche`, qui sort en erreur si « Passer » paraît ou si la colère reste).
test('les trois énigmes : la règle en colère à qui connaît le Sphinx, sans rien pour la passer — puis il s’apaise, et la visite ne dit « entendu » qu’au bout', () => {
  const source = lire('client/src/components/Sphinx.tsx')
  const scenario = source.slice(source.indexOf('const laManche = async'), source.indexOf('// Le scénario : joué une fois'))
  assert.ok(scenario.length > 0)
  assert.match(scenario, /const colere = regle && !!donnees\?\.dejaApparu/, 'en colère à qui le connaît déjà, jamais à un nouveau venu')
  assert.match(scenario, /DIT\.saisTout[\s\S]*DIT\.parlezVous[\s\S]*DIT\.troisEnigmes[\s\S]*DIT\.troisJours[\s\S]*colere: false[\s\S]*DIT\.aVousTous/, 'il s’apaise au bout de la règle')
  assert.ok(!scenario.includes('setPassable(true)'), 'rien ne passe la règle')
  assert.ok(!scenario.includes("'surgir'"), 'son arrivée n’entend rien : fermée en route, la règle revient')
  assert.ok(scenario.indexOf("gesteDeLaManche('ecouter'") > scenario.indexOf('direLesNouvelles(moi, annonces)'), 'entendue, une fois tout dit')
  const feuille = lire('client/src/components/sphinx.css')
  for (const regle of ['.sx-colere .sx-voile', '.sx-colere .sx-rayons', '.sx-colere .sx-sphinx', '.sx-colere .sx-boite']) assert.ok(feuille.includes(regle), regle)
  assert.match(feuille, /\.sx-colere:not\(\.sx-calme\) \.sx-sphinx canvas \{ animation: sx-gronde/, 'sous moins de mouvement, le rouge seul')
})

// Le rattrapage, dans l'album (le choix du propriétaire du 13 décembre 2026 : « la ligne discrète sous la phrase »).
test('le rattrapage : une ligne discrète sous la phrase, jamais sur un trait ; ses énigmes, un champ chacune sans focus, leur réponse une fois closes', async () => {
  const ligne = blancs(await rendu('components/RattrapageDuSphinx.tsx', 'RattrapageDeLaPhrase', { rattrapages: [{ manche: 3, divin: { key: 'dv:osiris', nom: 'Osiris' } }], onOuvrir: () => {} }))
  assert.match(ligne, /class="rattrapage-ligne" aria-haspopup="dialog"/)
  assert.match(ligne, /Un mot a été trouvé[\s\S]*tu ne l’as pas encore/)
  assert.match(ligne, /aria-label="Un mot de cette phrase a été trouvé par les trois énigmes du Sphinx, et tu ne l’as pas encore : le rattraper"/)
  assert.match(blancs(await rendu('components/RattrapageDuSphinx.tsx', 'RattrapageDeLaPhrase', { rattrapages: [{ manche: 3 }, { manche: 4 }], onOuvrir: () => {} })), /2 mots ont été trouvés[\s\S]*tu ne les as pas encore/)
  assert.equal(await rendu('components/RattrapageDuSphinx.tsx', 'RattrapageDeLaPhrase', { rattrapages: [], onOuvrir: () => {} }), '', 'rien à rattraper : rien')
  // Sous le compte de la phrase, à part de ses traits : lequel des mots tous ont trouvé ne se dit pas (invariant 21).
  const album = lire('client/src/components/AlbumDesAvatars.tsx')
  assert.ok(album.indexOf('<RattrapageDeLaPhrase') > album.indexOf('<CompteDeLaPhrase phrase={phrase} />'), 'sous le compte')
  assert.ok(!lire('client/src/components/PhraseDuDivin.tsx').includes('rattrapage'), 'rien sur un trait')
  assert.ok(!importsStatiques(path.join(client, 'components/RattrapageDuSphinx.tsx')).has(path.join(client, 'components/Sphinx.tsx')), 'l’album n’emporte pas la visite')

  const ouverte = { place: 2, etat: 'ouverte', sorte: 'charade', vers: ['Mon premier est un vers', 'Mon tout est un autre'], essaisRestants: 2, source: { recueil: 'Un livre (X), 1858' } }
  const champ = blancs(await rendu('components/RattrapageDuSphinx.tsx', 'EnigmeDuRattrapage', { e: ouverte, reponse: '', onReponse: () => {}, onRepondre: () => {}, enCours: false }))
  assert.match(champ, /Charade 2/)
  assert.match(champ, /aria-label="Ta réponse à l’énigme 2"/)
  assert.ok(!/autofocus/i.test(champ), 'le clavier ne monte pas de lui-même')
  assert.match(champ, /Encore 2 essais/)
  for (const champDeReponse of ['solution', 'C’était', 'Trouvée', 'La réponse']) assert.ok(!champ.includes(champDeReponse), champDeReponse)
  const perdue = blancs(await rendu('components/RattrapageDuSphinx.tsx', 'EnigmeDuRattrapage', { e: { ...ouverte, etat: 'perdue', essaisRestants: 0, solution: 'La lune', cle: 'La-lune' }, reponse: '', onReponse: () => {}, onRepondre: () => {}, dit: 'Plus d’essai : voici sa réponse.', enCours: false }))
  assert.match(perdue, /La réponse : « La lune »[\s\S]*La-lune[\s\S]*Plus d’essai : voici sa réponse\./)
  assert.ok(!perdue.includes('<input'), 'close, plus de champ')
})

// Le choix du propriétaire du 16 décembre 2026 : « quelqu'un qui résout une énigme laisse la personne avec elle sans
// avoir pu réfléchir ». Trouvée par un autre, sa réponse ne se dit plus d'office : la chercher, ou la voir.
test('trouvée par un autre : « À chercher » sur sa carte, son champ et « Voir la réponse » sous ses vers, le choix du Sphinx — et l’album qui la garde', async () => {
  const aChercher = enigmeDeLaManche({ sienne: true, etat: 'resolue', aChercher: true, essaisRestants: 2 })
  const manche = { rang: 4, etat: 'ouverte', resolues: 1, divin: { key: 'dv:osiris', nom: 'Osiris' }, enigmes: [aChercher] }
  const tableau = blancs(await rendu('components/Sphinx.tsx', 'TableauDeLaManche', { manche }))
  assert.match(tableau, /class="sx-carte sx-sienne sx-a-chercher"[\s\S]*Ton énigme[\s\S]*À chercher/)
  assert.ok(!tableau.includes('Résolue'), 'pas encore pour lui')
  const parchemin = blancs(await rendu('components/Sphinx.tsx', 'ParcheminDeLaManche', { enigme: aChercher, champ: true, onVoir: () => {} }))
  assert.match(parchemin, /Ton binôme l’a trouvée\. À toi de la chercher\./)
  assert.match(parchemin, /id="sx-reponse-manche"/)
  assert.match(parchemin, /class="sx-plus-tard"[^>]*>Plus tard<\/button><button type="button" class="sx-voir">Voir la réponse<\/button>/)
  assert.ok(!parchemin.includes('C’était'), 'rien de sa réponse')
  assert.ok(!/autofocus/i.test(parchemin), 'le clavier ne monte pas de lui-même')
  // Trouvée à son tour : sa réponse, dite autrement.
  const aSonTour = blancs(await rendu('components/Sphinx.tsx', 'ParcheminDeLaManche', { enigme: enigmeDeLaManche({ sienne: true, etat: 'resolue', aSonTour: true, solution: 'La lune' }) }))
  assert.match(aSonTour, /Trouvée, toi aussi : « La lune »/)
  // Le Sphinx : l'annonce sans sa réponse offre le choix — et ce qu'il a choisi de chercher se joue après les nouvelles.
  const source = lire('client/src/components/Sphinx.tsx')
  const nouvelles = source.slice(source.indexOf('const direLesNouvelles = async'), source.indexOf('/** La manche dite, rien de plus à jouer'))
  assert.match(nouvelles, /if \(a\.piece\) await dire\(moi, DIT\.trouvee\([\s\S]*DIT\.trouveeAChercher\(binome, !!a\.avantToi\)[\s\S]*\['chercher', 'La chercher moi-même'\],\s*\['voir', 'Voir la réponse'\]/)
  const scenario = source.slice(source.indexOf('const laManche = async'), source.indexOf('// Le scénario : joué une fois'))
  assert.match(scenario, /if \(ensuite !== null\) return jouerSaManche\(moi, ensuite\)/)
  assert.match(scenario, /\['oui', 'La chercher'\],\s*\['voir', 'Voir la réponse'\],\s*\['non', 'Plus tard'\]/, 'revenu par l’épingle')
  // La page le dit au serveur, à chaque lecture et chaque geste : une page d'avant, qui ne le dit pas, reçoit la réponse.
  const lApi = lire('client/src/api.ts')
  assert.match(lApi, /sphinx: \(\) => req<LeSphinx>\('\/api\/joueur\/sphinx\?chercher'\)/)
  assert.match(lApi, /\{ geste, enigme, chercher: true \} : \{ geste, enigme, reponse, chercher: true \}/)

  // L'album : la ligne sous la phrase, puis la feuille — son champ et « Voir la réponse ».
  const deLaManche3 = { manche: 3, id: 312, place: 2, etat: 'ouverte', sorte: 'enigme', vers: ['Je passe sans bruit,'], essaisRestants: 3, divin: { key: 'dv:osiris', nom: 'Osiris' }, source: { recueil: 'Un livre (X), 1858' } }
  const ligne = blancs(await rendu('components/RattrapageDuSphinx.tsx', 'AChercherDeLaPhrase', { enigmes: [deLaManche3], onOuvrir: () => {} }))
  assert.match(ligne, /class="rattrapage-ligne a-chercher-ligne" aria-haspopup="dialog"/)
  assert.match(ligne, /Ton énigme t’attend[\s\S]*trouvée par un autre, à toi de la chercher/)
  assert.equal(await rendu('components/RattrapageDuSphinx.tsx', 'AChercherDeLaPhrase', { enigmes: [], onOuvrir: () => {} }), '', 'rien à chercher : rien')
  const feuille = blancs(await rendu('components/RattrapageDuSphinx.tsx', 'FeuilleAChercher', { enigmes: [deLaManche3, { ...deLaManche3, manche: 4, id: 412 }], onFermer: () => {}, onVerdict: () => {} }))
  assert.match(feuille, /Tes énigmes à chercher/)
  assert.equal(feuille.match(/Voir la réponse/g)?.length, 2)
  assert.ok(feuille.includes('id="rattrapage-enigme-312"') && feuille.includes('id="rattrapage-enigme-412"'), 'deux manches, deux énigmes à la même place')
  const album = lire('client/src/components/AlbumDesAvatars.tsx')
  assert.ok(album.indexOf('<AChercherDeLaPhrase') > album.indexOf('<CompteDeLaPhrase phrase={phrase} />'), 'sous le compte, à côté du rattrapage')
})
