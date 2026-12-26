// Les thèmes et leurs confettis : une bonne réponse, un confetti — en soirée
// qui compte comme au quiz du jour —, dépensés dans la boutique de sa page.
// On ne porte que ce qu'on a ; un thème acheté se garde, même quand une
// soirée retirée fait passer le solde sous zéro ; et le thème ne suit que le
// téléphone de son profil (`shared/themes.ts`).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import Database from 'better-sqlite3'
import React from 'react'
import {
  attendre,
  connecter,
  connexionAnimateur,
  creerQuiz,
  demarrer,
  ecranCommun,
  ecrire,
  emitAck,
  estimation,
  inscrireProfil,
  invite,
  lancerQuiz,
  patienter,
  qcm,
  ADMIN,
  type Banc,
  type Invite,
  type Socket,
} from './banc'
import { ProfileStore, VERSION_BAREME } from '../src/auth/profiles'
import {
  ceQueDonnentLesConfettis,
  confettisDeSoiree,
  enBoutique,
  nConfettis,
  phraseDesConfettis,
  prixDe,
  PRIX_DES_THEMES,
  theme,
  campConnu,
  campDuTheme,
  lendemain,
  lireLaRotation,
  refusDeLaRotation,
  themeDuJour,
  THEMES,
} from '../../shared/themes'
import { gainVide, releveVide } from '../../shared/profil'
import { BRANCHES } from '../../shared/branches'
import { gestesDuPresentoir } from '../../shared/rayons'
import { essayer, lignesDeLEssai } from '../../shared/loge'

// L'Éclat se tire une chance sur quarante, et le premier fait tomber un
// palier : ici, le hasard ne décide de rien.
ProfileStore.tirageEclat = () => false

// Le client compile son JSX pour un `React` global : posé avant tout import d'un composant.
Object.assign(globalThis, { React })

// ── Le catalogue, pur ─────────────────────────────────────────────────────

test('trente-trois thèmes en boutique, rangés à l’échelle de rareté — et huit qui se gagnent', () => {
  // Le Grand Bleu, le 1er décembre 2026 : le trente-neuvième, le cinquième Légendaire en boutique ; l'Almanach, le même
  // jour, le quarantième et le sixième ; Le Signal, le butin de l'Invasion, le 6 décembre 2026 : le quarante et unième.
  assert.equal(THEMES.length, 41)
  assert.equal(new Set(THEMES.map(t => t.key)).size, 41, 'une clé par thème')
  const de = (rarete: string) => THEMES.filter(t => t.rarete === rarete && !t.gagne).map(t => t.key)
  assert.deepEqual(de('offert'), ['velours', 'ivoire'], 'deux offerts à tous')
  assert.deepEqual(
    ['commune', 'peucommune', 'rare', 'epique', 'legendaire'].map(r => de(r).length),
    [5, 7, 8, 5, 6],
  )
  // Babel ne se vend pas : il se gagne aux douze paliers de maître des
  // sentiers ; les quatre autres thèmes peints, au quiz du jour et en campagne.
  assert.deepEqual(
    THEMES.filter(t => t.gagne).map(t => [t.key, t.gagne!.par]),
    [
      ['babel', { maitres: 12 }],
      ['horloge', { hautFait: 'hf:laurier', fois: 50 }],
      ['ciel', { cle: 'hf:infatigable:2' }],
      ['heures', { pages: 12 }],
      ['sommet', { cle: 'hf:alpiniste:3' }],
      ['papyrus', { puits: 100 }],
      ['nuitdusphinx', { puits: 250 }],
      ['lesignal', { cle: 'invasion:signal' }],
    ],
  )
  for (const t of THEMES.filter(x => x.gagne)) assert.equal(enBoutique(t, '2026-09-29'), false, `${t.key} : jamais en boutique`)
  assert.equal(theme('licorne')?.rarete, 'rare')
  assert.equal(theme('neon')?.rarete, 'epique')
  assert.deepEqual(PRIX_DES_THEMES, { offert: 0, commune: 150, peucommune: 250, rare: 400, epique: 650, legendaire: 1000 })
  // La boutique se lit dans l'ordre du catalogue : jamais un thème moins
  // cher après un plus cher.
  for (let i = 1; i < THEMES.length; i++) assert.ok(prixDe(THEMES[i]) >= prixDe(THEMES[i - 1]), THEMES[i].key)
  assert.equal(theme('inconnu'), undefined)
  assert.equal(theme(42), undefined)
})

test('les Deux Bannières ont deux camps : on porte le sien, le premier d’office', () => {
  // Le seul thème à camps (le choix du propriétaire du 19 novembre 2026 : « l'option choisir son camp »).
  assert.deepEqual(
    THEMES.filter(t => t.camps).map(t => [t.key, t.camps!.map(c => c.key)]),
    [['bannieres', ['clans', 'royaume']]],
  )
  const bannieres = theme('bannieres')
  assert.equal(bannieres?.rarete, 'legendaire')
  assert.equal(enBoutique(bannieres!, '2026-11-19'), true, 'en boutique toute l’année')
  // Sans choix, ou un camp qui n'est pas le sien : le premier. Un thème sans camps n'en a aucun.
  assert.equal(campDuTheme(bannieres, null)?.key, 'clans')
  assert.equal(campDuTheme(bannieres, 'royaume')?.key, 'royaume')
  assert.equal(campDuTheme(bannieres, 'inconnu')?.key, 'clans')
  assert.equal(campDuTheme(theme('sommet'), 'royaume'), null)
  // Ce que la colonne garde : un camp du catalogue, rien d'autre.
  assert.equal(campConnu('royaume'), true)
  assert.equal(campConnu('bannieres'), false)
  assert.equal(campConnu(42), false)
})

test('un thème de saison n’est en boutique que pendant sa saison — le Nouvel An enjambe l’année', () => {
  const en = (cle: string, jour: string) => enBoutique(theme(cle)!, jour)
  assert.equal(en('cahier', '2026-03-14'), true, 'hors saison : toute l’année')
  assert.deepEqual(
    ['2026-10-24', '2026-10-25', '2026-11-01', '2026-11-02'].map(j => en('halloween', j)),
    [false, true, true, false],
    'Halloween : du 25 octobre au 1er novembre, comme la Citrouille',
  )
  assert.deepEqual(
    ['2026-12-19', '2026-12-20', '2026-12-26', '2026-12-27'].map(j => en('neige', j)),
    [false, true, true, false],
    'Neige : la saison de Noël',
  )
  assert.deepEqual(
    ['2026-12-29', '2026-12-30', '2027-01-02', '2027-01-03'].map(j => en('feudartifice', j)),
    [false, true, true, false],
    'le Feu d’artifice, du 30 décembre au 2 janvier',
  )
  assert.deepEqual(
    ['2026-01-31', '2026-02-01', '2028-02-29', '2026-03-01'].map(j => en('carnaval', j)),
    [false, true, true, false],
    'le Carnaval, tout février — bissextile comprise',
  )
  assert.deepEqual(['2026-06-30', '2026-07-01', '2026-08-31', '2026-09-01'].map(j => en('plage', j)), [false, true, true, false])
  assert.deepEqual(['2026-03-31', '2026-04-01', '2026-04-30', '2026-05-01'].map(j => en('cerisiers', j)), [false, true, true, false])
})

test('une bonne réponse, un confetti : les justes et les estimations proches — rien d’une soirée jouée seul', () => {
  const releve = { ...releveVide(), justes: 7, estimationsProches: 2, reponses: 12 }
  assert.equal(confettisDeSoiree({ ...gainVide(), reponses: 12 }, releve), 9)
  // Ni la rapidité ni le multiplicateur n'y changent rien : ils sont dans
  // le gain, pas dans le relevé.
  assert.equal(confettisDeSoiree({ ...gainVide(), reponses: 12, reflexe: 300, quiz: 50 }, releve), 9)
  assert.equal(confettisDeSoiree(gainVide(), releve), 0, 'seul devant son quiz, on connaît les réponses')
})

test('ce que donnent les confettis : les thèmes à sa portée, et le prochain qu’il vise', () => {
  const offerts = ['velours', 'ivoire']
  assert.deepEqual(ceQueDonnentLesConfettis(offerts, 0, '2026-09-29'), { abordables: 0, vise: { theme: 'cahier', manque: 150 } })
  assert.deepEqual(ceQueDonnentLesConfettis(offerts, -40, '2026-09-29'), { abordables: 0, vise: { theme: 'cahier', manque: 190 } })
  // 820 paient les Communes, les Peu communes hors saison, les Rares hors
  // saison et les Épiques hors saison ; le prochain est un Légendaire.
  const hors = (t: (typeof THEMES)[number]) => t.rarete !== 'offert' && prixDe(t) <= 820 && enBoutique(t, '2026-09-29')
  assert.deepEqual(ceQueDonnentLesConfettis(offerts, 820, '2026-09-29'), {
    abordables: THEMES.filter(hors).length,
    vise: { theme: 'aurore', manque: 180 },
  })
  // Ce qu'il a déjà ne se vise plus.
  assert.deepEqual(ceQueDonnentLesConfettis([...offerts, 'cahier'], 100, '2026-09-29').vise, { theme: 'carnet', manque: 50 })
  // Toute la boutique à sa portée : plus rien à viser.
  assert.deepEqual(ceQueDonnentLesConfettis(offerts, 5000, '2026-09-29').vise, null)

  // Et ce que la fin de soirée en dit.
  assert.equal(
    phraseDesConfettis({ solde: 3, abordables: 0, vise: { theme: 'cahier', manque: 147 } }),
    'Une bonne réponse, un confetti. Tu en as 3 : plus que 147 pour le thème Cahier d’écolier.',
  )
  assert.equal(
    phraseDesConfettis({ solde: 820, abordables: 1, vise: { theme: 'aurore', manque: 180 } }),
    'Tu en as 820 : 1 thème à ta portée, et plus que 180 pour le thème Aurore boréale.',
  )
  assert.equal(phraseDesConfettis({ solde: 5000, abordables: 26, vise: null }), 'Tu en as 5000 : toute la boutique est à ta portée.')
  assert.equal(phraseDesConfettis({ solde: 40, abordables: 0, vise: null }), 'Une bonne réponse, un confetti. Tu en as 40.')
  assert.deepEqual([0, 1, 2, -1, -3].map(nConfettis), ['0 confetti', '1 confetti', '2 confettis', '-1 confetti', '-3 confettis'])
})

test('chaque thème a son aperçu dans la boutique, et aucun aperçu n’est orphelin', () => {
  // Photographiés dans l'application par `scripts/apercus-themes.ts` : un
  // thème ajouté sans le sien laisserait une case vide dans la boutique.
  const dossier = new URL('../../client/src/themes/apercus/', import.meta.url)
  const apercus = readdirSync(dossier).filter(f => f.endsWith('.webp'))
  assert.deepEqual(apercus.map(f => f.replace(/\.webp$/, '')).sort(), THEMES.map(t => t.key).sort())
  for (const f of apercus) {
    const octets = readFileSync(new URL(f, dossier))
    assert.equal(octets.subarray(8, 12).toString('ascii'), 'WEBP', `${f} est une image WebP`)
    assert.ok(octets.length < 30_000, `${f} reste une vignette (${octets.length} octets)`)
  }
})

test('les polices des thèmes : chacune portée par une feuille, chacune sa licence, aucune oubliée', () => {
  // Une police remplacée (l'Italiana du Kintsugi) laisserait son fichier et sa licence derrière elle, servis pour rien.
  const dossier = new URL('../../client/public/fonts/themes/', import.meta.url)
  const feuilles = THEMES.filter(t => !['velours', 'ivoire'].includes(t.key)).map(t => readFileSync(new URL(`../../client/src/themes/${t.key}.css`, import.meta.url), 'utf8'))
  const citees = new Set(feuilles.flatMap(css => [...css.matchAll(/\/fonts\/themes\/([\w-]+\.woff2)/g)].map(m => m[1])))
  const licences = new Set([...readFileSync(new URL('LICENCES.txt', dossier), 'utf8').matchAll(/[\w-]+\.woff2/g)].map(m => m[0]))
  const livrees = readdirSync(dossier).filter(f => f.endsWith('.woff2')).sort()
  assert.deepEqual([...citees].sort(), livrees, 'les feuilles citent toutes les polices livrées, et elles seules')
  assert.deepEqual([...licences].sort(), livrees, 'LICENCES.txt aussi')
})

test('le Kintsugi se lit : une police aux traits francs, et des chiffres qui ne sont pas des lettres', () => {
  // L'Italiana perdait la barre de son « + » sur un téléphone (« ı »), son « × » se lisait « \ » et 119 « II9 » ; Marcellus
  // écrit son zéro comme un « O » : ses chiffres viennent de Cormorant, déjà chargée par la page, et d'elle seule.
  const css = readFileSync(new URL('../../client/src/themes/kintsugi.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
  assert.doesNotMatch(css, /Italiana/)
  assert.match(css, /--serif:\s*'Chiffres du Kintsugi', Marcellus,/, 'les chiffres passent devant les lettres')
  const chiffres = css.match(/@font-face\s*\{[^}]*'Chiffres du Kintsugi'[^}]*\}/)?.[0] ?? ''
  assert.match(chiffres, /unicode-range:\s*U\+30-39;/, 'les dix chiffres, aucune lettre ni aucun signe')
  const page = readFileSync(new URL('../../client/index.html', import.meta.url), 'utf8')
  const police = chiffres.match(/url\('([^']+)'\)/)?.[1] ?? 'aucune'
  assert.ok(page.includes(`rel="preload" href="${police}"`), `${police} est déjà chargée par la page`)
  assert.match(css, /font-variant-numeric:\s*lining-nums;/, 'Cormorant écrit ses chiffres à l’ancienne : son « 1 » y serait un « I »')
})

test('le thème suit la personne : toutes ses pages le portent, jamais l’écran commun ni le QG', () => {
  // « Mes quiz », « Compte », « Créer un salon », le bilan d'une soirée
  // restaient en Velours sous un profil qui portait la Licorne : les pièces
  // du menu changeaient d'habit d'un toucher à l'autre (le choix du 4
  // octobre 2026). L'écran commun, lui, se projette à la salle : l'animateur
  // y anime en Velours ou en Ivoire, jamais sous ses goûts. Le QG non plus
  // (le choix du 4 novembre 2026) : une salle de contrôle nocturne, dont les
  // couleurs des graphiques et des voyants n'ont été vérifiées que sur sa nuit.
  const client = new URL('../../client/src/', import.meta.url)
  const lire = (fichier: string) => readFileSync(new URL(fichier, client), 'utf8')
  const racine = lire('main.tsx')
  assert.match(
    racine,
    /if \(App === HostApp\) applyTheme\(\)\nelse if \(App === AdminApp\) delete document\.documentElement\.dataset\.theme\nelse if \(!\(route\.kind === 'public' && route\.page === 'bilan\/fiches'\)\) \{\n  poserThemeRetenu\(\)\n  if \(!LISENT_LE_PROFIL\.has\(App\)\) void confirmerTheme\(\)\n\}/,
  )
  assert.doesNotMatch(lire('views/AdminApp.tsx'), /themeJoueur|porterTheme/)
  // La télé ouvre la même page que l'écran commun.
  assert.match(racine, /tele: HostApp,/)
  // Les pages qui lisent le profil en portent le thème elles-mêmes, et
  // seulement elles se passent de la confirmation : une page qui s'y dirait
  // sans appeler `porterTheme` garderait un thème que plus personne ne relit.
  const lisent = /LISENT_LE_PROFIL = new Set<unknown>\(\[([^\]]*)\]\)/.exec(racine)
  assert.ok(lisent, 'la liste des pages qui lisent le profil')
  const listees = lisent[1].split(',').map(n => n.trim()).sort()
  const porteuses = readdirSync(new URL('views/', client))
    .filter(f => f.endsWith('.tsx') && /\bporterTheme\(/.test(lire(`views/${f}`)))
    .map(f => f.replace(/\.tsx$/, ''))
    .sort()
  assert.deepEqual(porteuses, listees)
  assert.ok(listees.includes('PlayerApp'), 'la soirée : toute la salle y arrive d’un coup, sans une requête de plus')
  // Et l'écran commun ne touche jamais au thème d'un profil — pas même son
  // aperçu, dans « Mes quiz », qui prend son habit le temps de s'ouvrir.
  assert.doesNotMatch(lire('views/HostApp.tsx'), /themeJoueur/)
  assert.match(lire('views/EditorApp.tsx'), /useEffect\(\(\) => commeLEcranCommun\(currentTheme\(\)\), \[\]\)/)
})

// ── La boutique, au téléphone ─────────────────────────────────────────────
// Des composants du client, rendus en HTML — la recette de
// `grille-avatars.test.ts` : le rendu se regarde dans un navigateur, ici ce
// qui le décide.

const duClient = (fichier: string) => new URL(`../../client/src/${fichier}`, import.meta.url).href

async function rendu(fichier: string, composant: string, props: object): Promise<string> {
  const module = await import(duClient(`${fichier}.tsx`))
  const { renderToStaticMarkup } = await import('react-dom/server')
  return renderToStaticMarkup(React.createElement(module[composant], props))
}

/** Un composant sans état, appelé tel quel : l'arbre qu'il rend, ses gestes compris. */
async function arbre(fichier: string, composant: string, props: object): Promise<any> {
  const module = await import(duClient(`${fichier}.tsx`))
  return module[composant](props)
}

/** Les éléments de l'arbre, en profondeur, dans l'ordre de la page. */
function elements(noeud: any): any[] {
  if (Array.isArray(noeud)) return noeud.flatMap(elements)
  if (!noeud || typeof noeud !== 'object') return []
  return [noeud, ...elements(noeud.props?.children)]
}

/**
 * Jeanne vient de porter Ivoire : le serveur lui a rendu son profil
 * (`theme`), et sa boutique est encore celle qu'elle a lue en ouvrant la
 * page, où Velours était porté.
 */
const JEANNE = {
  theme: 'ivoire' as string | null,
  boutique: {
    confettis: { gagnes: 820, depenses: 400, solde: 420 },
    possedes: ['velours', 'ivoire', 'neige'],
    porte: null,
    jour: '2026-09-29',
  },
}

/** La boutique — ce qui reste à prendre — et « Mes thèmes », la pièce « Thème » de la loge : ce qu'on a. */
const laBoutique = (profil: typeof JEANNE = JEANNE) => rendu('components/Boutique', 'RayonDesThemes', { profil, onOuvrir: () => {} })
const mesThemes = (profil: typeof JEANNE = JEANNE) => rendu('components/Boutique', 'MesThemes', { profil, essai: {}, essayer: () => {}, busy: false, enregistrer: () => {} })

/** Les cases d'une grille de thèmes — les vignettes de la loge, les tuiles du rayon à la boutique —, et ce que chacune dit d'elle à l'oreille. */
const casesDe = (html: string) =>
  [...html.matchAll(/<button\b[^>]*class="(?:loge-vignette loge-theme-case|article-boutique article-theme)[^"]*"[^>]*>/g)].map(m => ({
    balise: m[0],
    nom: /aria-label="([^"]*)"/.exec(m[0])?.[1],
  }))

test('dans la boutique, toucher un thème ouvre sa fiche : aucun ne se porte ni ne s’achète d’un toucher', async () => {
  // Un thème se portait d'un toucher, enregistré : le doigt qui voulait le
  // regarder habillait déjà toute la page, pour de bon. Le geste est celui de
  // « Mes avatars » — dans la loge, le toucher l'essaie aussi, sans rien
  // enregistrer ; « Porter », dans sa barre, le garde. À la boutique, sa
  // tuile ouvre son présentoir, où il s'essaie et s'achète.
  {
    const html = await laBoutique()
    const cases = casesDe(html)
    assert.ok(cases.length > 0, 'une vitrine')
    for (const { balise } of cases) {
      // Un bouton qui ouvre sa feuille, pas un interrupteur ; et un thème pas
      // encore à lui se touche aussi : sa feuille dit ce qui manque.
      assert.match(balise, /aria-haspopup="dialog"/, balise)
      assert.doesNotMatch(balise, /aria-pressed|disabled/, balise)
    }
    assert.doesNotMatch(html, /role="dialog"/, 'aucune feuille avant le premier toucher')
  }
  {
    // Dans la loge, depuis le 17 novembre 2026, une case comme celle d'un
    // avatar : un interrupteur dont l'état est ce que la page montre — pas ce
    // qu'il porte, sa coche le dit —, et rien ne s'y déplie : la fiche ouverte
    // sous la case poussait les suivantes sous le doigt. Une seule pressée.
    const html = await mesThemes()
    const cases = casesDe(html)
    assert.ok(cases.length > 0, 'une grille')
    for (const { balise } of cases) {
      assert.match(balise, /aria-pressed="(true|false)"/, balise)
      assert.doesNotMatch(balise, /aria-expanded|aria-haspopup|disabled/, balise)
    }
    assert.equal(cases.filter(c => /aria-pressed="true"/.test(c.balise)).length, 1, 'le thème que la page montre')
    assert.doesNotMatch(html, /detail-theme|role="dialog"/, 'aucune fiche dans la loge')
  }
  // Plus de consigne sous le titre : une grille de vignettes se touche sans qu'on le dise (le 17 novembre 2026), et le
  // geste ne renvoie plus à la fiche.
  assert.doesNotMatch(await mesThemes(), /Touches-en un|loge-entete-consigne/)
  assert.doesNotMatch(await mesThemes(), /Touche un thème, puis« Le porter »/)
  // Le geste lui-même : une carte ouvre sa fiche, une gemme change de
  // rareté ; rien d'autre n'enregistre, et la boutique ne porte rien.
  const source = readFileSync(new URL('../../client/src/components/Boutique.tsx', import.meta.url), 'utf8')
  // Dans la loge, le toucher essaie le thème — Velours s'écrit null, comme
  // le serveur le range — sans rien enregistrer ni rien ouvrir.
  const mes = source.slice(source.indexOf('export function MesThemes'), source.indexOf('export function DetailTheme'))
  assert.match(mes, /const toucher = \(cle: string\) => essayer\(\{ theme: cle === 'velours' \? null : cle \}\)/)
  assert.doesNotMatch(mes, /\benregistrer\(|onPorter=|<DetailTheme/)
  // La tuile de la boutique et la case de la loge : un seul geste chacune, celui qu'on leur passe.
  for (const [debut, fin] of [
    ['function TuileDeTheme', 'function CaseDeTheme'],
    ['function CaseDeTheme', 'export function RayonDesThemes'],
  ]) {
    const piece = source.slice(source.indexOf(debut), source.indexOf(fin))
    assert.deepEqual(
      [...piece.matchAll(/onClick=\{([^}]*)\}/g)].map(m => m[1].trim()),
      ['onToucher'],
      debut,
    )
  }
  const corps = source.slice(source.indexOf('export function RayonDesThemes'), source.indexOf('export function DetailTheme'))
  assert.deepEqual(
    [...corps.matchAll(/onToucher=\{([^}]*)\}/g)].map(m => m[1].trim()),
    // Au fil des jours (le 1er décembre 2026) : sa vignette passe d'un mode à l'autre, celle des fêtes les bascule, et
    // chaque thème s'y coche ; hors de ce mode, un thème s'essaie comme avant.
    ['() => onOuvrir(t.key)', '() => (auFil ? toucher(montre) : chaqueJour())', '() => essayer({ rotation: { themes: selection.themes, fetes: !selection.fetes', '() => cocher(t.key)', '() => toucher(t.key)'],
  )
  // Dans son présentoir, deux gestes : l'essayer — un interrupteur, toute la page le porte — et l'acheter, seulement à
  // sa portée ; trop cher, son envie à la place. Et « L'acheter » n'achète pas : il mène à « Confirmer ».
  assert.deepEqual(gestesDuPresentoir({ sorte: 'theme', etape: 'fiche', etat: 'a-vendre', prix: 250 }), [
    { geste: 'essayer', nom: 'L’essayer', presse: false },
    { geste: 'acheter', nom: 'L’acheter · 🎊 250', principal: true },
  ])
  assert.deepEqual(
    gestesDuPresentoir({ sorte: 'theme', etape: 'fiche', etat: 'trop-cher', prix: 1000, aLEssai: true }).map(g => [g.geste, g.presse]),
    [['essayer', true], ['envie', false]],
  )
  const presentoir = readFileSync(new URL('../../client/src/components/Presentoir.tsx', import.meta.url), 'utf8')
  assert.match(presentoir, /aria-pressed=\{g\.presse\}/)
  assert.match(presentoir, /if \(g\.geste === 'acheter'\) return aller\('confirmer'\)/)
  assert.match(presentoir, /if \(g\.geste === 'confirmer'\) return void confirmer\(\)/)
  assert.doesNotMatch(source.slice(source.indexOf('export function RayonDesThemes'), source.indexOf('export function MesThemes')), /\benregistrer\(/)
})

test('le thème porté se lit dans le profil que chaque enregistrement rend, pas dans la boutique lue avec la page', async () => {
  // Après Ivoire, la boutique croyait encore Velours porté : toucher Velours
  // ne faisait plus rien, jusqu'au rechargement de la page.
  const noms = async (html: Promise<string>) => casesDe(await html).map(c => c.nom)
  // Dans la loge, celui qu'il porte en tête, avec sa coche (`porte`), pressé : la page le montre.
  const portes = async (html: Promise<string>) => casesDe(await html).filter(c => /class="[^"]*\bporte\b[^"]*"[^>]*aria-pressed="true"/.test(c.balise)).map(c => c.nom)
  // Et à l'oreille : « porté » se dit chaque fois qu'il porte, même montré (la règle des vignettes).
  // En tête, ses thèmes au fil des jours : une vignette qui n'est pas un thème, et qu'il ne porte pas.
  assert.deepEqual(await noms(mesThemes()), ['Au fil des jours, un thème par jour', 'Ivoire, offert, porté', 'Velours, offert', 'Neige, rare'])
  assert.deepEqual(await portes(mesThemes()), ['Ivoire, offert, porté'])
  assert.deepEqual(await noms(mesThemes({ ...JEANNE, theme: null })), ['Au fil des jours, un thème par jour', 'Velours, offert, porté', 'Ivoire, offert', 'Neige, rare'])
  assert.deepEqual(await portes(mesThemes({ ...JEANNE, theme: null })), ['Velours, offert, porté'])
  // La boutique ne vend que ce qu'elle n'a pas — toutes les raretés à la
  // suite —, et dit de chacun ce qui manque à ses 420 confettis.
  const enVente = await noms(laBoutique())
  assert.ok(enVente.length > 0)
  for (const nom of enVente) assert.match(nom!, /, (Commune|Peu commune|Rare), \d+ confettis$|, (Épique|Légendaire), \d+ confettis, encore \d+$/, nom)
  for (const deja of ['Velours', 'Ivoire', 'Neige']) assert.ok(!enVente.some(n => n!.startsWith(`${deja},`)), deja)
  // Et ce qui n'est pas encore à portée se dit avec ce qui manque.
  const pauvre = { ...JEANNE, boutique: { ...JEANNE.boutique, confettis: { gagnes: 100, depenses: 0, solde: 100 } } }
  assert.deepEqual((await noms(laBoutique(pauvre))).slice(0, 1), ['Cahier d’écolier, Commune, 150 confettis, encore 50'])
})

test('la fiche d’un thème : « Le porter », « L’acheter », ou ce qui manque encore', async () => {
  const { etatDuTheme } = await import(duClient('components/Boutique.tsx'))
  const possedes = new Set(JEANNE.boutique.possedes)
  const etat = (cle: string) => etatDuTheme(theme(cle), 'ivoire', possedes, 420, '2026-09-29')
  assert.deepEqual(['ivoire', 'velours', 'ocean', 'aurore', 'halloween'].map(etat), ['porte', 'a-toi', 'a-vendre', 'trop-cher', 'hors-saison'])

  const portes: (string | null)[] = []
  const achetes: string[] = []
  const props = (cle: string) => ({
    theme: theme(cle),
    etat: etat(cle),
    solde: 420,
    busy: false,
    onPorter: (k: string | null) => portes.push(k),
    onAcheter: (t: { key: string }) => achetes.push(t.key),
  })
  const bouton = async (cle: string) => elements(await arbre('components/Boutique', 'DetailTheme', props(cle))).find(e => e.type === 'button')
  const fiche = (cle: string) => rendu('components/Boutique', 'DetailTheme', props(cle))

  // À elle : « Le porter » — Velours s'écrit null, comme le serveur le range.
  assert.equal(portes.length, 0, 'rien avant le bouton')
  ;(await bouton('velours')).props.onClick()
  assert.deepEqual(portes, [null])
  assert.match(await fiche('velours'), /<button[^>]*>Le porter<\/button>/)
  // Porté : rien à toucher.
  assert.equal(await bouton('ivoire'), undefined)
  assert.match(await fiche('ivoire'), /C’est lui qui habille tes pages\./)
  // À vendre : son prix, ce qui lui restera, et le bouton qui l'achète.
  const ocean = await fiche('ocean')
  assert.match(ocean, /Il coûte 250 confettis : il t’en restera 170\./)
  assert.match(ocean, /<button[^>]*>L’acheter · 🎊 250<\/button>/)
  ;(await bouton('ocean')).props.onClick()
  assert.deepEqual(achetes, ['ocean'])
  // Trop cher, hors de sa saison : ce qui manque, et rien à toucher.
  const aurore = await fiche('aurore')
  assert.match(aurore, /encore 580<\/b>/)
  assert.doesNotMatch(aurore, /<button/)
  const halloween = await fiche('halloween')
  assert.match(halloween, /En boutique du 25 octobre au 1er novembre seulement/)
  assert.doesNotMatch(halloween, /<button/)
})

test('le rayon montre toutes les raretés à la suite, du Commun au Légendaire, et une rareté toute achetée quitte la boutique', async () => {
  // Une rareté à la fois, choisie sur une rangée de gemmes, cachait les quatre
  // autres (la refonte du 1er novembre 2026) ; et son dernier thème acheté, la
  // page lisait le prix d'un thème qui n'était plus là, et tombait. Depuis le
  // 10 novembre 2026, une seule grille : une étagère par rareté, qu'on faisait
  // glisser de côté, montrait deux cartes sur cinq.
  const ORDRE = ['Commune', 'Peu commune', 'Rare', 'Épique', 'Légendaire']
  const raretes = (html: string) => casesDe(html).map(c => /, (Commune|Peu commune|Rare|Épique|Légendaire), /.exec(c.nom!)![1])
  const html = await laBoutique()
  const suite = raretes(html)
  // Les cinq, chacune d'un bloc, du moins cher au plus cher : jamais une rareté ne revient après une plus chère.
  assert.deepEqual([...new Set(suite)], ORDRE)
  assert.deepEqual(suite, [...suite].sort((a, b) => ORDRE.indexOf(a) - ORDRE.indexOf(b)))
  // Une seule grille, où rien ne glisse de côté ; chaque tuile porte la gemme de sa rareté devant son prix.
  assert.equal(html.match(/<ul class="rayon-grille grille-themes" aria-label="Les thèmes">/g)?.length, 1)
  assert.doesNotMatch(html, /etagere/)
  assert.equal(html.match(/<span class="article-prix[^"]*"><i class="article-gemme" aria-hidden="true"><\/i>🎊 \d+<\/span>/g)?.length, suite.length)
  assert.match(html, /style="--gemme:[^"]+"[^>]*aria-label="Aurore boréale, Légendaire, 1000 confettis, encore 580"/)
  // À sa portée, le prix à l'or ; au-delà de ses 420 confettis, en gris.
  assert.match(html, /aria-label="Océan, Peu commune, 250 confettis".*?<span class="article-prix"><i/)
  assert.match(html, /aria-label="Aurore boréale, Légendaire, 1000 confettis, encore 580".*?<span class="article-prix article-prix-loin"><i/)
  const communes = THEMES.filter(t => t.rarete === 'commune').map(t => t.key)
  const sansCommunes = { ...JEANNE, boutique: { ...JEANNE.boutique, possedes: [...JEANNE.boutique.possedes, ...communes] } }
  assert.deepEqual([...new Set(raretes(await laBoutique(sansCommunes)))], ORDRE.slice(1))
  // Un thème de saison n'y paraît que pendant la sienne ; ceux qui se gagnent, jamais.
  assert.doesNotMatch(await laBoutique(), /aria-label="Halloween,|aria-label="Babel,/)
})

// ── Sur un serveur jetable ────────────────────────────────────────────────

/** Le 29 septembre 2026, 10 h à Paris : aucune saison. */
const DEBUT = Date.UTC(2026, 8, 29, 8, 0)

async function avecBanc(scenario: (banc: Banc, horloge: { t: number }) => Promise<void>) {
  const horloge = { t: DEBUT }
  const banc = await demarrer({ horlogeDuJour: () => horloge.t })
  try {
    await scenario(banc, horloge)
  } finally {
    await banc.close()
  }
}

function enBase<T>(banc: Banc, fn: (db: Database.Database) => T): T {
  const db = new Database(banc.quizDbUrl.replace(/^file:/, ''))
  try {
    return fn(db)
  } finally {
    db.close()
  }
}

const idDe = (banc: Banc, login: string) =>
  enBase(banc, db => (db.prepare('SELECT id FROM profiles WHERE login = ?').get(login) as { id: string }).id)

/** Une soirée rangée à son historique, avec ses bonnes réponses : jouée à plusieurs, ou seul. */
function soireeRangee(banc: Banc, profileId: string, soireeId: string, justes: number, aPlusieurs = true) {
  enBase(banc, db =>
    db
      .prepare(`INSERT INTO profile_xp (profile_id, soiree_id, space_id, xp, detail, created_at) VALUES (?, ?, '', 0, ?, ?)`)
      .run(
        profileId,
        soireeId,
        JSON.stringify({
          v: VERSION_BAREME,
          gain: { ...gainVide(), reponses: aPlusieurs ? justes : 0 },
          releve: { ...releveVide(), reponses: justes, qcm: justes, justes },
        }),
        Date.now(),
      ),
  )
}

/** Une partie du quiz du jour, finie, avec ses bonnes réponses. */
function partieDuJour(banc: Banc, profileId: string, jour: string, justes: number) {
  enBase(banc, db =>
    db
      .prepare(
        `INSERT INTO jour_parties (profile_id, jour, commencee_le, question, servie_le, points, justes, finie_le, xp) VALUES (?, ?, 1, 10, NULL, 0, ?, 1, 0)`,
      )
      .run(profileId, jour, justes),
  )
}

const lire = async (banc: Banc, cookie: string) =>
  ((await (await fetch(`${banc.url}/api/joueur/moi`, { headers: { Cookie: cookie } })).json()) as any).profile
const acheter = (banc: Banc, cookie: string | undefined, cle: string) =>
  ecrire(banc.url, '/api/joueur/themes', { theme: cle }, cookie).then(async r => ({ status: r.status, corps: (await r.json()) as any }))
const porter = (banc: Banc, cookie: string, cle: string | null) =>
  ecrire(banc.url, '/api/joueur/moi', { theme: cle }, cookie, 'PUT').then(async r => ({ status: r.status, corps: (await r.json()) as any }))

test('on achète en confettis et l’on porte ce qu’on a ; un achat se garde, même sous zéro', () =>
  avecBanc(async banc => {
    assert.equal((await acheter(banc, undefined, 'cahier')).status, 401, 'sans profil, pas de boutique')
    const cookie = await inscrireProfil(banc.url, 'alice', 'Alice', '🦊')
    const alice = idDe(banc, 'alice')

    // Un profil neuf : rien gagné, les deux offerts, Velours sur le dos.
    let moi = await lire(banc, cookie)
    assert.deepEqual(moi.boutique, {
      confettis: { gagnes: 0, depenses: 0, solde: 0 },
      possedes: ['velours', 'ivoire'],
      porte: null,
      jour: '2026-09-29',
    })
    assert.equal(moi.theme, null)

    // Les offerts se portent ; Velours s'écrit null ; le reste s'achète d'abord.
    assert.equal((await porter(banc, cookie, 'ivoire')).corps.profile.theme, 'ivoire')
    assert.equal((await porter(banc, cookie, 'velours')).corps.profile.theme, null)
    const pasAElle = await porter(banc, cookie, 'aurore')
    assert.equal(pasAElle.status, 400)
    assert.equal(pasAElle.corps.error, 'Le thème Aurore boréale s’achète d’abord, en confettis')
    assert.match((await porter(banc, cookie, 'licorne-noire')).corps.error, /n’existe pas/)
    assert.match((await acheter(banc, cookie, 'licorne-noire')).corps.error, /n’existe pas/)
    const fauche = await acheter(banc, cookie, 'cahier')
    assert.equal(fauche.status, 400)
    assert.equal(fauche.corps.error, 'Il te manque 150 confettis pour le thème Cahier d’écolier')

    // Une soirée à plusieurs (200 bonnes réponses), une soirée seule (qui ne
    // compte pas) et deux quiz du jour (60 et 40) : 300 confettis.
    soireeRangee(banc, alice, 'soiree-a-deux', 200)
    soireeRangee(banc, alice, 'soiree-seule', 50, false)
    partieDuJour(banc, alice, '2026-09-27', 60)
    partieDuJour(banc, alice, '2026-09-28', 40)
    assert.deepEqual((await lire(banc, cookie)).boutique.confettis, { gagnes: 300, depenses: 0, solde: 300 })

    // Halloween n'est pas de saison le 29 septembre.
    assert.equal((await acheter(banc, cookie, 'halloween')).corps.error, 'Le thème Halloween revient en boutique du 25 octobre au 1er novembre')

    // Le Cahier d'écolier, 150 : acheté, et porté aussitôt.
    const achat = await acheter(banc, cookie, 'cahier')
    assert.equal(achat.status, 200)
    assert.equal(achat.corps.profile.theme, 'cahier')
    assert.deepEqual(achat.corps.boutique.confettis, { gagnes: 300, depenses: 150, solde: 150 })
    assert.deepEqual(achat.corps.boutique.possedes, ['velours', 'ivoire', 'cahier'])
    assert.equal(achat.corps.boutique.porte, 'cahier')
    assert.equal((await acheter(banc, cookie, 'cahier')).corps.error, 'Ce thème est déjà à toi')
    assert.equal((await acheter(banc, cookie, 'ivoire')).corps.error, 'Ce thème est déjà à toi')

    // Deux achats partis ensemble pour 150 confettis : un seul passe.
    const ensemble = await Promise.all([acheter(banc, cookie, 'carnet'), acheter(banc, cookie, 'guinguette')])
    assert.deepEqual(ensemble.map(r => r.status).sort(), [200, 400])
    assert.match(ensemble.find(r => r.status === 400)!.corps.error, /^Il te manque 150 confettis pour le thème /)
    moi = await lire(banc, cookie)
    assert.deepEqual(moi.boutique.confettis, { gagnes: 300, depenses: 300, solde: 0 })
    assert.equal(moi.boutique.possedes.length, 4)

    // La soirée à deux retirée de l'historique emporte ses 200 confettis :
    // le solde passe sous zéro, rien ne se reprend.
    enBase(banc, db => db.prepare(`DELETE FROM profile_xp WHERE soiree_id = 'soiree-a-deux'`).run())
    moi = await lire(banc, cookie)
    assert.deepEqual(moi.boutique.confettis, { gagnes: 100, depenses: 300, solde: -200 })
    assert.equal(moi.boutique.possedes.length, 4, 'ses thèmes lui restent')
    assert.equal(moi.theme, moi.boutique.porte, 'et il porte toujours le dernier acheté')
    assert.equal((await porter(banc, cookie, 'cahier')).status, 200, 'un thème à lui se porte, solde négatif ou non')
    assert.equal((await acheter(banc, cookie, 'stade')).corps.error, 'Il te manque 350 confettis pour le thème Stade')

    // Son téléphone le reçoit à la poignée de main d'une soirée — et le
    // même téléphone, sans profil, n'en a pas.
    const tel = connecter(banc.url, cookie)
    const watched = await emitAck<any>(tel, 'party:watch', { slug: ADMIN.slug })
    assert.equal(watched.profile.theme, 'cahier')
    const anonyme = connecter(banc.url)
    assert.equal((await emitAck<any>(anonyme, 'party:watch', { slug: ADMIN.slug })).profile, undefined)
  }))

test('un thème de saison s’achète pendant sa saison, et se garde après', () =>
  avecBanc(async (banc, horloge) => {
    const cookie = await inscrireProfil(banc.url, 'alice', 'Alice', '🦊')
    partieDuJour(banc, idDe(banc, 'alice'), '2026-09-28', 500)
    // Le 26 octobre, 10 h à Paris : Halloween est en boutique.
    horloge.t = Date.UTC(2026, 9, 26, 9, 0)
    const achat = await acheter(banc, cookie, 'halloween')
    assert.equal(achat.status, 200, achat.corps.error)
    assert.equal(achat.corps.boutique.jour, '2026-10-26')
    // Le 2 novembre, la saison est passée : il ne s'achète plus, mais il est à elle.
    horloge.t = Date.UTC(2026, 10, 2, 9, 0)
    assert.equal((await porter(banc, cookie, null)).corps.profile.theme, null)
    assert.equal((await porter(banc, cookie, 'halloween')).corps.profile.theme, 'halloween')
    assert.ok((await lire(banc, cookie)).boutique.possedes.includes('halloween'))
  }))

// On achète aussi un thème de saison avant qu'il ne parte, ou pour son
// album, sans quitter celui qu'on aime (un retour de joueur du 10 octobre
// 2026) : l'achat portait toujours le thème.
test('un thème s’achète aussi sans se porter : celui qu’on aime reste sur le dos', () =>
  avecBanc(async banc => {
    const cookie = await inscrireProfil(banc.url, 'alice', 'Alice', '🦊')
    partieDuJour(banc, idDe(banc, 'alice'), '2026-09-28', 500)
    assert.equal((await porter(banc, cookie, 'ivoire')).corps.profile.theme, 'ivoire')
    const garde = await ecrire(banc.url, '/api/joueur/themes', { theme: 'cahier', porter: false }, cookie).then(async r => ({ status: r.status, corps: (await r.json()) as any }))
    assert.equal(garde.status, 200, garde.corps.error)
    assert.equal(garde.corps.profile.theme, 'ivoire', 'Ivoire reste sur le dos')
    assert.equal(garde.corps.boutique.porte, 'ivoire')
    assert.ok(garde.corps.boutique.possedes.includes('cahier'))
    assert.deepEqual(garde.corps.boutique.confettis, { gagnes: 500, depenses: 150, solde: 350 })
    assert.equal((await lire(banc, cookie)).theme, 'ivoire')
    // Il se porte ensuite comme tout thème à soi.
    assert.equal((await porter(banc, cookie, 'cahier')).corps.profile.theme, 'cahier')
    // Sans le drapeau — une page d'avant —, acheter porte, comme avant.
    assert.equal((await acheter(banc, cookie, 'carnet')).corps.profile.theme, 'carnet')
    // La boutique l'achète sans le porter, puis offre les deux gestes — « Le porter », « Plus tard » —, et dit où est
    // passé le thème gardé. Depuis le 10 novembre 2026, dans son présentoir : un dialogue posé sur la feuille demandait
    // de choisir entre « Acheter et porter » et « L'acheter seulement » avant d'avoir rien acheté.
    const PRESENTOIR = readFileSync(new URL('../../client/src/components/Presentoir.tsx', import.meta.url), 'utf8')
    assert.match(PRESENTOIR, /if \(t\) return acheter\(t\.key, false\)/)
    assert.deepEqual(gestesDuPresentoir({ sorte: 'theme', etape: 'achete', etat: 'a-toi', prix: 150, aPorter: true }), [
      { geste: 'fermer', nom: 'Plus tard' },
      { geste: 'porter', nom: 'Le porter', principal: true },
    ])
    assert.match(PRESENTOIR, /const pris = await enregistrer\(t \? \{ theme: t\.key \}/)
    assert.match(PRESENTOIR, /\{'À toi : '\}\s*<a className="link-inline" href="\/profil#theme">/)
  }))

/**
 * `themeJoueur.ts` tel qu'une page le charge, devant le banc : sa racine, son
 * stockage, et ses requêtes vers le serveur jetable avec le cookie du profil
 * de ce navigateur. Hors de Vite, il ne connaît qu'Ivoire, que `styles.css`
 * porte : c'est lui qu'on le voit poser.
 */
async function auNavigateur(
  banc: Banc,
  cookie: string | undefined,
  scenario: (page: { module: any; theme: () => string | undefined; retenu: () => string | null; reseau: (ok: boolean) => void }) => Promise<void>,
) {
  const stock = new Map<string, string>()
  const racine = { dataset: {} as Record<string, string> }
  let coupe = false
  const avant = {
    document: Object.getOwnPropertyDescriptor(globalThis, 'document'),
    localStorage: Object.getOwnPropertyDescriptor(globalThis, 'localStorage'),
    fetch: globalThis.fetch,
  }
  const reel = avant.fetch
  Object.defineProperty(globalThis, 'document', { configurable: true, writable: true, value: { documentElement: racine, querySelector: () => null } })
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    writable: true,
    value: { getItem: (k: string) => stock.get(k) ?? null, setItem: (k: string, v: string) => void stock.set(k, v), removeItem: (k: string) => void stock.delete(k) },
  })
  // Les adresses de la page sont relatives ; celles du test, entières.
  globalThis.fetch = ((adresse: string, init?: RequestInit) => {
    if (!adresse.startsWith('/')) return reel(adresse, init)
    if (coupe) return Promise.reject(new TypeError('Failed to fetch'))
    return reel(`${banc.url}${adresse}`, { ...init, headers: cookie ? { Cookie: cookie } : {} })
  }) as typeof fetch
  try {
    await scenario({
      module: await import(duClient('themeJoueur.ts')),
      theme: () => racine.dataset.theme,
      retenu: () => stock.get('quizz.theme-joueur') ?? null,
      reseau: ok => {
        coupe = !ok
      },
    })
  } finally {
    globalThis.fetch = avant.fetch
    for (const cle of ['document', 'localStorage'] as const) {
      if (avant[cle]) Object.defineProperty(globalThis, cle, avant[cle]!)
      else delete (globalThis as Record<string, unknown>)[cle]
    }
  }
}

test('les pages qui ne lisent pas le profil demandent son thème, et rien d’autre', () =>
  avecBanc(async banc => {
    const themeDe = async (cookie?: string) => {
      const res = await fetch(`${banc.url}/api/joueur/theme`, cookie ? { headers: { Cookie: cookie } } : {})
      assert.equal(res.status, 200)
      assert.equal(res.headers.get('cache-control'), 'no-store')
      return ((await res.json()) as any).theme
    }
    // Un invité n'est pas une erreur : Velours.
    assert.equal(await themeDe(), null)
    const cookie = await inscrireProfil(banc.url, 'alice', 'Alice', '🦊')
    assert.equal(await themeDe(cookie), null)
    await porter(banc, cookie, 'ivoire')
    assert.equal(await themeDe(cookie), 'ivoire')

    await auNavigateur(banc, cookie, async page => {
      // Connectée par `/connexion`, elle n'avait vu aucune de ses pages sur
      // ce navigateur : rien de retenu, et « Mes quiz » s'ouvrait en Velours.
      assert.equal(page.theme(), undefined)
      await page.module.confirmerTheme()
      assert.equal(page.theme(), 'ivoire')
      assert.equal(page.retenu(), 'ivoire', 'retenu pour le démarrage suivant')
      // La page a lu le profil pendant que la confirmation était en route :
      // le profil lu a le dernier mot.
      const enRoute = page.module.confirmerTheme()
      await page.module.porterTheme(null)
      await enRoute
      assert.equal(page.theme(), undefined)
      assert.equal(page.retenu(), null)
      // Hors ligne, l'habillage du démarrage reste.
      await page.module.porterTheme('ivoire')
      page.reseau(false)
      await page.module.confirmerTheme()
      assert.equal(page.theme(), 'ivoire')
      assert.equal(page.retenu(), 'ivoire')
      page.reseau(true)
      // « Aperçu de l'écran commun », dans « Mes quiz » : l'habit de la salle
      // — Velours ici — passe devant le thème du profil, qui revient à la
      // fermeture, même confirmé pendant l'aperçu.
      const fermer = page.module.commeLEcranCommun('velours')
      assert.equal(page.theme(), undefined)
      await page.module.confirmerTheme()
      assert.equal(page.theme(), undefined, 'l’aperçu garde son habit')
      fermer()
      assert.equal(page.theme(), 'ivoire')
    })

    // Sa session close depuis, le navigateur retenait encore Ivoire : la
    // confirmation le rend à Velours.
    assert.equal((await ecrire(banc.url, '/api/joueur/deconnexion', {}, cookie)).status, 200)
    assert.equal(await themeDe(cookie), null)
    await auNavigateur(banc, cookie, async page => {
      await page.module.porterTheme('ivoire')
      await page.module.confirmerTheme()
      assert.equal(page.theme(), undefined)
      assert.equal(page.retenu(), null)
    })
  }))

// ── Une vraie soirée ──────────────────────────────────────────────────────

type Reponse = { choice: number } | { value: number }

/** Joue un quiz de bout en bout depuis l'écran commun, jusqu'à son podium, puis le referme. */
async function jouerQuiz(host: Socket, quizId: string, questions: [Invite, Reponse][][]): Promise<void> {
  const vue = (sessionId: string, pred: (v: any) => boolean, label: string) =>
    attendre<any>(host, 'session:view', p => p.sessionId === sessionId && pred(p.view), label, 15_000)
  const sessionId = await lancerQuiz(host, quizId)
  let suivante = vue(sessionId, v => v.phase === 'question' && v.qIndex === 0, 'la première question')
  for (let q = 0; q < questions.length; q++) {
    await suivante
    const revelee = vue(sessionId, v => v.phase === 'reveal' && v.qIndex === q, `la révélation ${q + 1}`)
    for (const [qui, reponse] of questions[q]) {
      const action = 'choice' in reponse ? { type: 'answer', ...reponse } : { type: 'guess', ...reponse }
      const ack = await emitAck<any>(qui.socket, 'player:action', { sessionId, action })
      assert.equal(ack.ok, true, `réponse ${q + 1} refusée : ${ack.error}`)
    }
    await revelee
    suivante =
      q + 1 < questions.length
        ? vue(sessionId, v => v.phase === 'question' && v.qIndex === q + 1, `la question ${q + 2}`)
        : vue(sessionId, v => v.phase === 'finished', 'le podium')
    ;(host as any).emit('host:command', { sessionId, command: { type: 'next' } })
  }
  await suivante
  ;(host as any).emit('host:endSession', { sessionId })
}

/** « Clore la soirée ». */
async function clore(host: Socket) {
  const toast = attendre<any>(host, 'toast', () => true, 'la soirée close', 15_000)
  ;(host as any).emit('host:closeParty', { title: 'La soirée des confettis' })
  const t = await toast
  assert.equal(t.kind, 'info', `la clôture a échoué : ${t.message}`)
}

test('une soirée à deux rapporte ses bonnes réponses en confettis, dès le podium du quiz ; sa fin le dit', () =>
  avecBanc(async banc => {
    const cookie = await connexionAnimateur(banc.url)
    const quiz = await creerQuiz(banc.url, cookie, [
      qcm('Le ciel est bleu ?'),
      qcm('L’eau mouille ?'),
      qcm('La Lune est un fromage ?', ['Oui', 'Non'], 1),
      estimation('Combien de marches à la tour Eiffel ?', 1665),
    ])
    const aliceCookie = await inscrireProfil(banc.url, 'alice', 'Alice', '🦊')
    const host = await ecranCommun(banc.url, cookie)
    const alice = await invite(banc.url, 'Alice', '', { cookie: aliceCookie })
    const bob = await invite(banc.url, 'Bob', '🐻')

    // Alice : deux justes, une fausse, l'estimation la plus proche — trois
    // confettis. Bob se trompe partout.
    await jouerQuiz(host, quiz, [
      [
        [alice, { choice: 0 }],
        [bob, { choice: 1 }],
      ],
      [
        [alice, { choice: 0 }],
        [bob, { choice: 1 }],
      ],
      [
        [alice, { choice: 0 }],
        [bob, { choice: 0 }],
      ],
      [
        [alice, { value: 1600 }],
        [bob, { value: 300 }],
      ],
    ])
    // Crédités dès le podium du quiz, comme l'expérience : la page les montre en pleine soirée.
    let confettis: any
    for (const limite = Date.now() + 8000; ; await patienter(100)) {
      confettis = (await lire(banc, aliceCookie)).boutique.confettis
      if (confettis.gagnes > 0 || Date.now() > limite) break
    }
    assert.deepEqual(confettis, { gagnes: 3, depenses: 0, solde: 3 })

    const finAlice = attendre<any>(alice.socket, 'soiree:fin', () => true, 'la fin de soirée d’Alice', 15_000)
    const finBob = attendre<any>(bob.socket, 'soiree:fin', () => true, 'la fin de soirée de Bob', 15_000)
    await clore(host)
    assert.deepEqual((await finAlice).profil.confettis, {
      gagnes: 3,
      solde: 3,
      abordables: 0,
      vise: { theme: 'cahier', manque: 147 },
    })
    assert.equal((await finBob).profil, undefined, 'un invité anonyme n’a ni profil ni confettis')
  }))

test('seul devant son quiz, la soirée ne rapporte aucun confetti, et sa fin n’en parle pas', () =>
  avecBanc(async banc => {
    const cookie = await connexionAnimateur(banc.url)
    const quiz = await creerQuiz(banc.url, cookie, [qcm('Le ciel est bleu ?'), qcm('L’eau mouille ?')])
    const aliceCookie = await inscrireProfil(banc.url, 'alice', 'Alice', '🦊')
    const host = await ecranCommun(banc.url, cookie)
    const alice = await invite(banc.url, 'Alice', '', { cookie: aliceCookie })
    await jouerQuiz(host, quiz, [[[alice, { choice: 0 }]], [[alice, { choice: 0 }]]])
    const fin = attendre<any>(alice.socket, 'soiree:fin', () => true, 'la fin de soirée d’Alice', 15_000)
    await clore(host)
    const profil = (await fin).profil
    assert.ok(profil, 'Alice a un profil')
    assert.equal(profil.confettis, undefined)
    assert.deepEqual((await lire(banc, aliceCookie)).boutique.confettis, { gagnes: 0, depenses: 0, solde: 0 })
  }))

test('Babel ne se vend pas : il se gagne aux douze paliers de maître des sentiers, et se porte alors', () =>
  avecBanc(async banc => {
    const cookie = await inscrireProfil(banc.url, 'alice', 'Alice', '🦊')
    const alice = idDe(banc, 'alice')
    const maitre = (n: number) =>
      enBase(banc, db => {
        const ligne = db.prepare(`INSERT OR REPLACE INTO sentier_acquis (profile_id, branche, paliers, retenu_le) VALUES (?, ?, 13, 1)`)
        for (const b of BRANCHES.slice(0, n)) ligne.run(alice, b.key)
      })

    // Onze maîtres : ni à elle, ni à vendre — même avec de quoi le payer.
    maitre(11)
    soireeRangee(banc, alice, 'soiree-a-deux', 2000)
    assert.ok(!(await lire(banc, cookie)).boutique.possedes.includes('babel'))
    assert.equal((await acheter(banc, cookie, 'babel')).corps.error, 'Le thème Babel ne se vend pas : il se gagne avec les douze paliers de maître des sentiers du savoir')
    assert.equal((await porter(banc, cookie, 'babel')).corps.error, 'Le thème Babel se gagne avec les douze paliers de maître des sentiers du savoir')

    // Le douzième : il est à elle, et se porte, sans rien coûter.
    maitre(12)
    const moi = await lire(banc, cookie)
    assert.ok(moi.boutique.possedes.includes('babel'))
    assert.equal(moi.boutique.confettis.depenses, 0)
    assert.equal((await porter(banc, cookie, 'babel')).corps.profile.theme, 'babel')
  }))

// ── Au fil des jours ──────────────────────────────────────────────────────
// Le souhait d'un joueur, relayé le 1er décembre 2026 : faire tourner ses thèmes
// plutôt que d'en choisir un. Un par jour, à minuit à Paris, le même sur tous ses
// appareils ; ses thèmes de saison seulement pendant leur saison, s'il suit les fêtes.

test('au fil des jours : un thème par jour, en boucle, dans l’ordre du catalogue — et ses fêtes passent devant', () => {
  // L'ordre où il les coche ne change rien : Velours, Babel, le Sommet, comme le catalogue.
  const r = { themes: ['sommet', 'velours', 'babel'], fetes: false }
  const jours = ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04'].map(j => themeDuJour(r, j))
  assert.equal(new Set(jours.slice(0, 3)).size, 3, 'trois jours, trois thèmes')
  assert.equal(jours[3], jours[0], 'puis il recommence')
  assert.ok(jours.includes(null), 'Velours s’écrit null, comme partout')
  assert.equal(lendemain('2026-12-31'), '2027-01-01')

  // Suivre les fêtes : la Neige à Noël, Babel les autres jours — sans elles, la Neige tourne toute l'année.
  const fetes = { themes: ['babel', 'neige'], fetes: true }
  assert.equal(themeDuJour(fetes, '2026-12-24'), 'neige')
  assert.equal(themeDuJour(fetes, '2026-12-10'), 'babel')
  assert.equal(themeDuJour(fetes, '2027-07-14'), 'babel')
  assert.deepEqual(new Set(['2027-07-01', '2027-07-02'].map(j => themeDuJour({ themes: ['babel', 'neige'], fetes: false }, j))), new Set(['babel', 'neige']))

  // Ce qui ne tourne pas se dit en clair.
  assert.equal(refusDeLaRotation({ themes: ['babel'], fetes: false }), 'Coche un deuxième thème')
  assert.equal(refusDeLaRotation({ themes: [], fetes: false }), 'Coche au moins deux thèmes')
  assert.equal(refusDeLaRotation({ themes: ['babel'], fetes: true }), 'Coche un thème de saison, ou un deuxième thème')
  assert.equal(refusDeLaRotation({ themes: ['neige', 'halloween'], fetes: true }), 'Coche au moins un thème qui n’est pas de saison : il se porte les autres jours')
  assert.equal(refusDeLaRotation(fetes), null)
  assert.equal(refusDeLaRotation({ themes: ['velours', 'ivoire'], fetes: false }), null)

  // Lue de la base ou d'un téléphone : des thèmes du catalogue, chacun une fois, dans son ordre ; les fêtes, un vrai booléen.
  assert.deepEqual(lireLaRotation('{"themes":["sommet","inconnu","velours","sommet"],"fetes":1}'), { themes: ['velours', 'sommet'], fetes: false })
  assert.equal(lireLaRotation('pas du json'), null)
  assert.equal(lireLaRotation({ themes: 'babel' }), null)
})

test('au fil des jours, dans la loge : un thème ou ses jours, l’un ôte l’autre — et toucher le thème du jour le fixe', () => {
  const offerts = { themes: ['velours', 'ivoire'], fetes: false }
  const enRotation = { avatar: '🦊', legendaire: null, finitionChoisie: 'auto' as const, titre: null, vitrineChoisie: null, fond: null, gerbe: null, bordureChoisie: 'auto' as const, theme: 'ivoire', rotation: { ...offerts, portee: true } }
  // Sa sélection portée, essayée telle quelle : rien à porter.
  assert.deepEqual(essayer({}, { rotation: offerts }, enRotation), {})
  // Le thème du jour touché seul : c'est le fixer, pas « le porter une seconde fois ».
  assert.deepEqual(essayer({}, { theme: 'ivoire' }, enRotation), { theme: 'ivoire' })
  // Un thème, puis ses jours : l'un ôte l'autre.
  const seul = { ...enRotation, theme: 'ivoire', rotation: { ...offerts, portee: false } }
  assert.deepEqual(essayer({ theme: null }, { rotation: offerts }, seul), { rotation: offerts })
  assert.deepEqual(essayer({ rotation: offerts }, { theme: null }, seul), { theme: null })
  // La barre dit ce qu'il porterait, et le thème d'aujourd'hui.
  const lignes = lignesDeLEssai({ rotation: offerts }, { niveau: 3, boutique: { confettis: { gagnes: 0, depenses: 0, solde: 0 }, possedes: ['velours', 'ivoire'], porte: null, jour: '2026-09-29' } })
  assert.deepEqual(lignes.map(l => [l.piece, l.nom]), [['theme', 'Au fil des jours']])
  assert.match(lignes[0].detail, /^2 thèmes · aujourd’hui (Velours|Ivoire)$/)
})

test('au fil des jours : il coche ce qu’il a, le thème change à minuit à Paris, et porter un thème garde sa sélection', () =>
  avecBanc(async (banc, horloge) => {
    const cookie = await inscrireProfil(banc.url, 'alice', 'Alice', '🦊')
    const auFil = (corps: object) => ecrire(banc.url, '/api/joueur/moi', corps, cookie, 'PUT').then(async r => ({ status: r.status, corps: (await r.json()) as any }))
    const offerts = { themes: ['velours', 'ivoire'], fetes: false }

    // Ce qui ne tourne pas, ce qu'il n'a pas, un thème et ses jours à la fois : refusés en clair.
    assert.equal((await auFil({ rotation: { themes: ['ivoire'], fetes: false } })).corps.error, 'Coche un deuxième thème')
    assert.equal((await auFil({ rotation: { themes: ['ivoire', 'cahier'], fetes: false } })).corps.error, 'Le thème Cahier d’écolier s’achète d’abord, en confettis')
    assert.equal((await auFil({ theme: 'ivoire', rotation: offerts })).corps.error, 'Choisis un thème, ou tes thèmes au fil des jours')
    assert.equal((await lire(banc, cookie)).rotation, null, 'rien de coché')

    // Ses deux thèmes offerts, au fil des jours : le profil dit sa sélection, et le thème du jour.
    const porte = (await auFil({ rotation: { themes: ['ivoire', 'velours'], fetes: false } })).corps.profile
    assert.deepEqual(porte.rotation, { ...offerts, portee: true })
    const aujourdhui = themeDuJour(offerts, '2026-09-29')
    assert.equal(porte.theme, aujourdhui)
    const route = (await (await fetch(`${banc.url}/api/joueur/theme`, { headers: { Cookie: cookie } })).json()) as any
    assert.equal(route.theme, aujourdhui, 'la route du thème dit celui du jour')

    // Minuit passé à Paris : l'autre, sans rien écrire.
    horloge.t += 24 * 3600_000
    const demain = themeDuJour(offerts, '2026-09-30')
    assert.notEqual(demain, aujourdhui)
    assert.equal((await lire(banc, cookie)).theme, demain)

    // Porter un thème le fixe ; sa sélection reste, pour qu'il la retrouve.
    const fixe = (await porter(banc, cookie, 'ivoire')).corps.profile
    assert.equal(fixe.theme, 'ivoire')
    assert.deepEqual(fixe.rotation, { ...offerts, portee: false })

    // Repris, puis relu après un redémarrage : la base le garde.
    await auFil({ rotation: offerts })
    await banc.redemarrer()
    const relu = await lire(banc, cookie)
    assert.deepEqual(relu.rotation, { ...offerts, portee: true })
    assert.equal(relu.theme, demain)
  }))
