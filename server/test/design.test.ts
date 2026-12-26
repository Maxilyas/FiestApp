// Le système de design, gardé par des tests : ce qui ne se voit qu'à l'écran,
// mais qui se lit dans le code — une marque d'homonymie qu'on ne coupe pas,
// une règle d'emojis qu'on n'enfreint pas par mégarde.
//
// Les constats viennent de la tablée du 24 septembre 2026
// (`retours/2026-09-24/verification/design.md`) : chacun a été rejoué à
// l'écran avant d'être corrigé ; ici, on garde la cause.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import React from 'react'
import { partsDuNom } from '../../shared/homonymes'
import { IVOIRE, VELOURS, contraste, surFond, teinte, themesDuClient } from './teintes'

// Le client compile son JSX pour un `React` global : posé avant tout import d'un composant.
Object.assign(globalThis, { React })

/** Un composant du client, rendu en HTML — la recette d'`accessibilite.test.ts`. */
async function rendu(fichier: string, composant: string, props: object): Promise<string> {
  const module = await import(new URL(`../../client/src/${fichier}.tsx`, import.meta.url).href)
  const { renderToStaticMarkup } = await import('react-dom/server')
  return renderToStaticMarkup(React.createElement(module[composant], props))
}

const CSS = readFileSync(new URL('../../client/src/styles.css', import.meta.url), 'utf8')

/** Le corps de la première règle dont le sélecteur est exactement celui-ci. */
function regle(selecteur: string): string {
  const echappe = selecteur.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const m = new RegExp(`(?:^|\\})\\s*${echappe}\\s*\\{([^}]*)\\}`, 'm').exec(CSS)
  assert.ok(m, `la règle ${selecteur} existe`)
  return m[1]
}

// ── E6 · La marque d'homonymie ne se coupe jamais ─────────────────────────

test('le prénom d’une pastille se coupe, sa marque « (2) » jamais', () => {
  // Sur la console, « Camille (2) » devenait « Camil… » : les points de
  // suspension mangeaient la marque, la seule chose qui distingue deux
  // invités identiques (invariant 17).
  assert.deepEqual(partsDuNom({ name: 'Camille', nomAffiche: 'Camille (2)' }), { prenom: 'Camille', marque: ' (2)' })
  assert.deepEqual(partsDuNom({ name: 'Camille' }), { prenom: 'Camille', marque: '' })
  assert.deepEqual(partsDuNom({ name: 'Camille', nomAffiche: 'Camille' }), { prenom: 'Camille', marque: '' })

  // Le prénom porte les points de suspension ; la marque ne rétrécit pas.
  assert.match(regle('.chip-prenom'), /text-overflow:\s*ellipsis/)
  assert.match(regle('.chip-marque'), /flex:\s*none/)
  assert.doesNotMatch(regle('.chip-marque'), /overflow/)
  // Et c'est bien la vue qui les sépare.
  const hote = readFileSync(new URL('../../client/src/views/HostApp.tsx', import.meta.url), 'utf8')
  assert.match(hote, /className="chip-marque"/)
})

test('une pastille de profil au prénom long, dans une équipe, tient dans sa carte', () => {
  // Une boîte flex compte le prénom entier dans son `min-content` : avec le
  // bouton à `min-width: min-content`, le plancher du prénom n'était jamais
  // atteint. « Rachid (tél. HS) » hors ligne, badge et équipe, finissait sa
  // croix « Exclure » à 352 px pour une pastille qui s'arrête à 304 — la
  // colonne défilait en largeur, en 1366 comme en 1920.
  const bouton = regle('.player-chip .chip-name')
  assert.match(bouton, /display:\s*inline-grid/)
  // La première colonne descend jusqu'au plancher, jamais en dessous ; la
  // marque a la sienne, entière : le `min-content` vaut « plancher + marque ».
  assert.match(bouton, /grid-template-columns:\s*minmax\(var\(--plancher[^)]*\),\s*max-content\)\s+auto/)
  assert.match(regle('.chip-prenom'), /min-width:\s*0/)
  // Le sélecteur d'équipe cède jusqu'à sa flèche : 3 em de plancher
  // laissaient déborder le pire cas (badge, marque, lune, équipe, croix).
  const equipe = /min-width:\s*([\d.]+)em/.exec(regle('.player-chip .chip-team'))
  assert.ok(equipe && Number(equipe[1]) <= 2.2, `le sélecteur garde ${equipe?.[1]} em`)
  // Le plancher est posé sur le bouton, pas en `minWidth` sur le prénom :
  // posé sur le prénom, il ne pèse pas sur la colonne de la grille.
  const hote = readFileSync(new URL('../../client/src/views/HostApp.tsx', import.meta.url), 'utf8')
  assert.match(hote, /className="chip-name"\s*style=\{\{ '--plancher': /)
  assert.doesNotMatch(hote, /className="chip-prenom" style=/)
})

// ── Le retour à la liste, dans l'éditeur d'un quiz ────────────────────────

test('l’éditeur d’un quiz ouvre son en-tête par le retour à « Mes quiz », flèche devant', () => {
  // « ☰ Mes quiz », rangé à droite entre « prêtes » et « Enregistrer », ne se
  // lisait pas comme un retour : « quand on clique sur un quiz, on n'a plus
  // de bouton pour revenir ». Un retour se cherche en haut à gauche.
  const editeur = readFileSync(new URL('../../client/src/views/EditorApp.tsx', import.meta.url), 'utf8')
  const debut = editeur.indexOf('<header className="editor-header is-collant">')
  assert.ok(debut >= 0, 'l’en-tête collant de l’éditeur existe')
  const entete = editeur.slice(debut, editeur.indexOf('</header>', debut))
  const premier = /<(button|input)\b[^>]*>/.exec(entete.replace(/\{\/\*[\s\S]*?\*\/\}/g, ''))
  assert.match(premier?.[0] ?? '', /className="btn btn-ghost retour-liste"/, 'le retour vient en premier, avant le titre')
  assert.match(entete, /retour-liste"[^>]*onClick=\{close\}>\s*<Icon name="arrow-left" \/>\s*<span className="retour-liste-texte">Mes quiz<\/span>/)
  assert.equal(entete.match(/onClick=\{close\}/g)?.length, 1, 'un seul retour : plus de « Mes quiz » à droite')
  // Au téléphone, le titre passe devant et s'en va avec la page ; le retour
  // reste dans la partie collée, sa flèche seule — son nom reste celui
  // qu'on entend.
  assert.match(regle('.editor-header.is-collant .title-input'), /order:\s*-1/)
  const nom = regle('.editor-header .retour-liste-texte')
  assert.match(nom, /clip-path:\s*inset\(50%\)/)
  assert.doesNotMatch(nom, /display:\s*none/, 'caché aux yeux, pas à l’oreille')
})

// ── Les sortes de question, sans « Vrai/Faux » ─────────────────────────────

test('la carte d’une question propose ses sortes — un vrai ou faux est un QCM, pas un bouton', () => {
  // Rangé avec QCM, Estimation et « Qui dans la salle ? », le bouton
  // Vrai/Faux se lisait comme une quatrième sorte de question, pour ce qu'un
  // QCM à deux réponses fait déjà : « pourquoi un Vrai/Faux, alors que le
  // QCM peut déjà le faire ? ».
  const editeur = readFileSync(new URL('../../client/src/views/EditorApp.tsx', import.meta.url), 'utf8')
  const debut = editeur.indexOf('<div className="kind-toggle"')
  assert.ok(debut >= 0, 'la rangée des sortes existe')
  const rangee = editeur.slice(debut, editeur.indexOf('</div>', debut))
  const sortes = [...rangee.matchAll(/<button\b[\s\S]*?<\/button>/g)].map(m =>
    m[0]
      .replace(/\{\/\*[\s\S]*?\*\/\}/g, '')
      .replace(/<button\b[\s\S]*?[^=]>(?=\s*$)/m, '')
      .replace(/<[^>]+>/g, '')
      .replace(/\s+/g, ' ')
      .trim(),
  )
  assert.deepEqual(sortes, ['QCM', 'Estimation', 'Qui dans la salle ?'])
  assert.doesNotMatch(editeur, /Vrai\/Faux/, 'plus de bouton Vrai/Faux nulle part dans l’éditeur')
})

// ── A1 · Un bouton bascule dit son état, et un seul ───────────────────────

/** Tous les fichiers `.tsx` du client, avec leur texte. */
function sourcesDuClient(): { fichier: string; texte: string }[] {
  const racine = new URL('../../client/src/', import.meta.url)
  return (readdirSync(racine, { recursive: true }) as string[])
    .filter(f => f.endsWith('.tsx'))
    .map(f => ({ fichier: f, texte: readFileSync(new URL(f.replace(/\\/g, '/'), racine), 'utf8') }))
}

/**
 * Les balises ouvrantes `<button …>` d'un source JSX, attributs compris :
 * jusqu'au `>` qui finit sa ligne, et qui n'est pas celui d'une flèche
 * (`onClick={() => …}`).
 */
const boutons = (texte: string) => [...texte.matchAll(/<button\b[\s\S]*?[^=]>(?=[ \t]*$)/gm)].map(m => m[0])

test('chaque bouton en pastille dit s’il est choisi', () => {
  // Le multiplicateur, QCM ou Estimation, les onglets du podium : la couleur
  // disait l'état à l'œil, rien ne le disait à l'oreille (WCAG 4.1.2).
  let vus = 0
  for (const { fichier, texte } of sourcesDuClient()) {
    for (const b of boutons(texte)) {
      if (!/className=\{?['"`(]*pill-btn\b/.test(b)) continue
      vus++
      assert.match(b, /aria-(pressed|current)=/, `${fichier} : ${b.replace(/\s+/g, ' ')}`)
    }
  }
  assert.ok(vus >= 8, `les pastilles sont bien trouvées (${vus})`)
})

test('un bouton bascule garde son nom : l’état ne passe que par aria-pressed', () => {
  // « Couper les sons » avec aria-pressed=true, son allumé : un lecteur
  // d'écran lisait « Couper les sons, activé » — l'inverse de la réalité.
  // L'infobulle et le texte lu non plus : un `title` devient la description
  // du bouton (« Fond clair — Fond sombre (Velours), activé »), et « La plus
  // belle, portée, activé » disait l'état deux fois.
  let vus = 0
  for (const { fichier, texte } of sourcesDuClient()) {
    for (const m of texte.matchAll(/<button\b[\s\S]*?[^=]>(?=[ \t]*$)/gm)) {
      const b = m[0]
      if (!/aria-pressed=/.test(b)) continue
      vus++
      const dit = `${fichier} : ${b.replace(/\s+/g, ' ')}`
      assert.doesNotMatch(b, /aria-label=\{[^}]*\?/, `un libellé qui change avec l'état — ${dit}`)
      // Le contenu lu : sans les icônes, les commentaires, ni ce qui est
      // caché à l'oreille.
      const contenu = texte
        .slice(m.index! + b.length, texte.indexOf('</button>', m.index!))
        .replace(/<Icon\b[^>]*\/>/g, '')
        .replace(/\{\/\*[\s\S]*?\*\/\}/g, '')
        .replace(/<(\w+)\b[^>]*aria-hidden[^>]*>[\s\S]*?<\/\1>/g, '')
      // Une infobulle ou un texte tirés de la condition d'`aria-pressed`,
      // ou de son contraire, redisent l'état. (Une infobulle propre à chaque
      // bouton d'un groupe, elle, ne change pas quand on le presse.)
      const etat = /aria-pressed=\{!?([^}]*)\}/.exec(b)?.[1].trim()
      if (!etat) continue
      const echappe = etat.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      const redit = new RegExp(`[{(]\\s*!?${echappe}\\s*\\?\\s*['"\`]`)
      assert.doesNotMatch(/title=(\{[^}]*\})/.exec(b)?.[1] ?? '', redit, `une infobulle qui change avec l'état — ${dit}`)
      assert.doesNotMatch(contenu, redit, `un texte lu qui redit l'état — ${dit}`)
    }
  }
  assert.ok(vus >= 10, `les bascules sont bien trouvées (${vus})`)
})

// ── Les jetons des deux thèmes : focus, survol, contrôles natifs ─────────
//
// Leurs couleurs et leur contraste se lisent par `teintes.ts`, que le Cabinet partage.

test('A2 · un seul anneau de focus, qui se voit sur les deux thèmes', () => {
  // Neuf sélecteurs recopiaient l'anneau, six composants gardaient celui du
  // navigateur, et un champ n'avait qu'un filet d'un pixel.
  const anneaux = [...CSS.matchAll(/outline:\s*2px solid/g)]
  assert.equal(anneaux.length, 1, 'l’anneau est écrit une fois')
  assert.match(CSS, /:where\([^)]*\)+:focus-visible \{\s*outline: 2px solid var\(--focus\)/)
  assert.doesNotMatch(regle('.input:focus'), /outline:\s*none/, 'un champ garde l’anneau')
  // Un indicateur de focus se détache de son fond à 3:1 au moins (WCAG 1.4.11).
  for (const [nom, theme] of [['Velours', VELOURS], ['Ivoire', IVOIRE]] as const) {
    for (const fond of ['--bg', '--bg-raised']) {
      const c = contraste(teinte(theme, '--focus'), teinte(theme, fond))
      assert.ok(c >= 3, `${nom} : le focus sur ${fond} tient ${c.toFixed(2)}:1`)
    }
  }
})

test('S3 · le survol d’un texte reste lisible, en Ivoire aussi', () => {
  // `--accent-hover` est un aplat : écrit sur la crème, il tombait à 2,49:1.
  assert.doesNotMatch(CSS, /[^-]color:\s*var\(--accent-hover\)/, 'aucun texte n’est écrit en --accent-hover')
  for (const [nom, theme] of [['Velours', VELOURS], ['Ivoire', IVOIRE]] as const) {
    const c = contraste(teinte(theme, '--accent-text-hover'), teinte(theme, '--bg'))
    assert.ok(c >= 4.5, `${nom} : le survol tient ${c.toFixed(2)}:1`)
  }
})

test('sur l’or pâle, un texte s’écrit au bronze du survol, sous chaque thème — et ce qui l’écrit encore à l’or du texte ne fait que baisser', () => {
  // Le rendu du Cabinet du 25 octobre 2026 : l'or du texte (`--accent-text`) est fait pour le fond de la page ; sur l'or pâle
  // (`--accent-soft`) il tombe à 4,09:1 sous le Film noir, 4,26 sous la Forêt rousse, 4,35 sous le Carnet. Le bronze du survol
  // (`--accent-text-hover`) y tient sous chacun.
  for (const { cle, jetons } of themesDuClient()) {
    const c = contraste(teinte(jetons, '--accent-text-hover'), surFond(jetons.get('--accent-soft')!, teinte(jetons, '--bg')))
    assert.ok(c >= 4.5, `${cle} : le bronze du survol sur l’or pâle tient ${c.toFixed(2)}:1`)
  }
  // Ce qui l'écrivait encore à l'or du texte hors du Cabinet, relevé le même jour : chacun se corrige à son écran, regardé (skill
  // `regarder-le-rendu`), et sort de la liste ; aucune règle n'y entre.
  const restent = [
    '.pill-btn.active',
    '.regie-revele',
    '.niveau',
    '.jour-pastille',
    '.installer-numero',
    '.corrige.ok .corrige-marque',
    '.onglet.actif',
    '.pause-bandeau',
    '.quoi-toutes.active, .quoi-case.active',
    '.quoi-tuile.active',
    '.quoi-epoque.active',
    '.quoi-fil.active',
    '.parcours-icone',
    '.epreuve-rejeu',
    // `.exp-pastille-or`, `.exp-rarete-talisman`, `.exp-rarete-fiole` et `.exp-guide-icone` en sont sortis le 16 novembre
    // 2026 : leur page, celle de l'Expédition, est partie avec son code.
  ]
  const ecrivent = [...CSS.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/(?:^|\n)([^{}\n]+?) \{([^}]*)\}/g)]
    .filter(([, , corps]) => /background(?:-color)?: var\(--accent-soft\)/.test(corps) && /(?:^|;)\s*color: var\(--accent-text\)/.test(corps))
    .map(([, selecteur]) => selecteur.trim())
  assert.deepEqual(ecrivent, restent)
})

test('S2 · les contrôles natifs suivent le thème', () => {
  // Sans `color-scheme`, les listes d'équipe s'ouvraient en blanc sur le Velours.
  assert.equal(VELOURS.get('color-scheme'), 'dark')
  assert.equal(IVOIRE.get('color-scheme'), 'light')
})

// ── Les thèmes des profils : chacun sa feuille, les mêmes seuils ───────────

test('chaque thème d’un profil se lit comme Velours et Ivoire : texte, accent, focus, alertes, métaux, formes', async () => {
  // Trente habillages que personne ne relit tous à l'écran : les seuils
  // d'Ivoire valent pour chacun — 4,5:1 pour ce qui s'écrit, 3:1 pour
  // l'anneau du focus et les formes ▲ ◆ ● ■ sur leur carte. La Forêt rousse
  // de la maquette écrivait ses boutons à 4,42:1.
  const { THEMES } = await import('../../shared/themes')
  const dossier = new URL('../../client/src/themes/', import.meta.url)
  const feuilles = readdirSync(dossier).filter(f => f.endsWith('.css'))
  assert.deepEqual(
    feuilles.map(f => f.replace(/\.css$/, '')).sort(),
    THEMES.filter(t => t.rarete !== 'offert').map(t => t.key).sort(),
    'une feuille par thème à vendre, et aucune de trop',
  )
  for (const t of THEMES.filter(t => t.rarete !== 'offert')) {
    const css = readFileSync(new URL(`${t.key}.css`, dossier), 'utf8')
    const ouverture = `:root[data-theme='${t.key}'] {`
    const debut = css.indexOf(ouverture)
    assert.ok(debut >= 0, `${t.key} : le bloc de ses jetons existe`)
    const jetonsDe = (bloc: string) => {
      const corps = css.slice(css.indexOf(bloc), css.indexOf('\n}', css.indexOf(bloc)))
      return [...corps.matchAll(/^\s*(--[\w-]+|color-scheme):\s*([^;]+);/gm)].map(m => [m[1], m[2].trim()] as [string, string])
    }
    const mesurer = (nom: string, theme: Map<string, string>, clair: boolean) => {
      const fond = teinte(theme, '--bg')
      const carte = surFond(theme.get('--surface')!, fond)
      const lit = (quoi: string, c: number, seuil: number) => assert.ok(c >= seuil, `${nom} : ${quoi} tient ${c.toFixed(2)}:1`)
      for (const jeton of ['--ink', '--muted', '--accent-text', '--accent-text-hover', '--alert', '--bronze-text', '--argent-text', '--or-text']) {
        lit(jeton, contraste(teinte(theme, jeton), fond), 4.5)
      }
      lit('le texte d’un bouton plein', contraste(teinte(theme, '--on-accent'), teinte(theme, '--accent')), 4.5)
      for (const f of ['--bg', '--bg-raised']) lit(`le focus sur ${f}`, contraste(teinte(theme, '--focus'), teinte(theme, f)), 3)
      for (const forme of ['--shape-0', '--shape-1', '--shape-2', '--shape-3']) lit(`${forme} sur sa carte`, contraste(teinte(theme, forme), carte), 3)
      // Les contrôles natifs suivent : un fond clair l'annonce au navigateur.
      assert.equal(theme.get('color-scheme'), clair ? 'light' : 'dark', `${nom} : color-scheme`)
    }
    const theme = new Map([...VELOURS, ...jetonsDe(ouverture)])
    mesurer(t.nom, theme, t.clair)
    // Un thème qui change d'habit avec le mois (l'Almanach) : son habit clair, posé par-dessus le sombre comme la page le pose,
    // se lit aux mêmes seuils.
    const habitClair = `:root[data-theme='${t.key}'][data-clair] {`
    if (css.includes(habitClair)) mesurer(`${t.nom} (habit clair)`, new Map([...theme, ...jetonsDe(habitClair)]), true)
    // Ses animations portent son nom : deux feuilles chargées ne se disputent rien.
    for (const [, nom] of css.matchAll(/@keyframes ([\w-]+)/g)) assert.ok(nom.startsWith(`${t.key}-`), `${t.nom} : @keyframes ${nom}`)
    // Son décor s'arrête si le système demande moins de mouvement.
    if (/animation:/.test(css)) assert.match(css, /@media \(prefers-reduced-motion: reduce\)[^@]*animation: none !important/, `${t.nom} : le décor s'arrête`)
    // Rien n'est demandé ailleurs : ses polices sont les nôtres (`client/public/fonts/themes`, ou la
    // Cormorant de la page, déjà chargée, où le Kintsugi prend ses chiffres),
    // et le décor d'un thème peint aussi, sous son empreinte (`client/public/decors`,
    // livré par `server/scripts/anime/decors.ts` — `decors-peints.test.ts` en relit le reste).
    for (const [, adresse] of css.replace(/url\("data:[^"]*"\)/g, '').matchAll(/url\(["']?([^"')]+)/g)) {
      assert.match(adresse, /^\/(fonts\/themes\/[\w-]+\.woff2|fonts\/cormorant-garamond-600\.woff2|decors\/[\w-]+\.[0-9a-f]{10}\.webp)$/, `${t.nom} : ${adresse}`)
      assert.ok(existsSync(new URL(`../../client/public${adresse}`, import.meta.url)), `${t.nom} : ${adresse} est livrée`)
    }
  }
})

test('sous le thème d’un profil, ses quiz, son compte et le souvenir tiennent dans l’écran', () => {
  // Ces pages restaient en Velours jusqu'au 4 octobre 2026. Photographiées
  // sous les trente thèmes : une police large (la Game Boy, le Carnet,
  // l'Olympe) poussait « Toi seul » hors de l'écran de l'administration, et
  // la troisième marche du podium hors de la carte du souvenir — la page
  // défilait en largeur ; l'encadré de « Coller une liste », noirci en dur,
  // virait au gris sous un thème clair, où son texte ne tenait plus que
  // 2,6:1.
  assert.match(regle('.compte-tete'), /flex-wrap:\s*wrap/)
  assert.match(regle('.final-podium'), /grid-template-columns:\s*repeat\(var\(--marches, 3\), minmax\(0, 1fr\)\)/)
  assert.match(regle('.podium-name'), /max-width:\s*100%/)
  assert.doesNotMatch(regle('.import-example'), /rgba\(0, 0, 0/)
  assert.match(regle('.import-example'), /background:\s*color-mix\(in srgb, var\(--bg\)/)
})

// ── Le compteur de ce qui attend : la convention des messages ─────────────

test('le compteur d’un gros bouton se lit en blanc sur rouge sous tous les thèmes, à cheval sur son coin en haut à droite', () => {
  // Le souhait du propriétaire du 12 octobre 2026 : « un petit nombre rouge /
  // blanc, la convention des messages », en haut à droite du bouton des
  // duels (`campagne-ouverture.test.ts`). Une convention, pas une couleur du
  // décor : `--alert` vire au jaune sous Braises et au violet sous Héros.
  assert.match(regle('.gros-bouton'), /position:\s*relative/)
  const compteur = regle('.gros-compteur')
  assert.match(compteur, /position:\s*absolute/)
  assert.match(compteur, /top:\s*-[\d.]+rem/)
  assert.match(compteur, /right:\s*-[\d.]+rem/)
  const rouge = /background:\s*(#[0-9a-f]{6});/i.exec(compteur)?.[1]
  const blanc = /[^-]color:\s*(#[0-9a-f]{6});/i.exec(compteur)?.[1]
  assert.equal(blanc?.toLowerCase(), '#ffffff')
  assert.ok(rouge, 'son rouge est écrit en dur')
  const [r, g, b] = [1, 3, 5].map(i => parseInt(rouge!.slice(i, i + 2), 16))
  assert.ok(r > 2 * g && r > 2 * b, `${rouge} est un rouge`)
  const c = contraste(blanc!, rouge!)
  assert.ok(c >= 4.5, `le chiffre tient ${c.toFixed(2)}:1`)
  // Aucun thème ne le repeint.
  const dossier = new URL('../../client/src/themes/', import.meta.url)
  for (const f of readdirSync(dossier).filter(f => f.endsWith('.css'))) assert.doesNotMatch(readFileSync(new URL(f, dossier), 'utf8'), /gros-compteur/, f)
  // Il grandit avec le texte : au texte agrandi, un rond en pixels laissait déborder son chiffre.
  assert.match(compteur, /min-width:\s*[\d.]+rem/)
  assert.match(compteur, /height:\s*[\d.]+rem/)
  const taille = Number(/font-size:\s*([\d.]+)rem/.exec(compteur)?.[1])
  assert.ok(taille >= 0.6875, `son chiffre ne descend pas sous --t-label (${taille}rem)`)
})

test('la pastille des nouveautés se lit dans le rouge des messages, sur « Profil » comme dans la loge, sous tous les thèmes', () => {
  // Le souhait du propriétaire du 14 octobre 2026 : « un petit indicateur rouge un peu comme les
  // notifications de duels ». Le point d'or de la loge se perdait dans l'or de la pièce choisie.
  const rougeDe = (selecteur: string) => /background:\s*(#[0-9a-f]{6});/i.exec(regle(selecteur))?.[1]?.toLowerCase()
  const rouge = rougeDe('.gros-compteur')
  // Le même rouge jusqu'à ce qui est neuf (le retour du propriétaire du 15 octobre 2026 : plus de pastille à suivre
  // passé « M'habiller ») : la pièce, la gemme de sa rareté, sa case — la finition et la bordure gardaient l'or.
  for (const s of [
    '.menu-compteur',
    '.loge-neuf',
    '.gemme-neuf',
    // La case d'un avatar, et les vignettes des cinq autres pièces (le 17 novembre 2026) : les cases de fond, de gerbe,
    // de trophée et de thème partageaient la règle de la case d'avatar ; elles ont la leur, du même rouge.
    '.case-avatar.neuve::before',
    '.loge-vignette.neuve::before',
    // Le point de l'onglet « Mon podium » (pièce « Thème »), sur l'épaule de l'onglet.
    '.loge-theme-neuf',
    '.finition-choix.neuve .finition-teinte::before',
    '.bordure-choix.neuve .bordure-apercu::before',
  ])
    assert.equal(rougeDe(s), rouge, `${s} : le rouge des messages`)
  // Sur l'épaule de la gemme, sans pousser son nom.
  assert.match(regle('.gemme'), /position:\s*relative/)
  assert.match(regle('.gemme-neuf'), /position:\s*absolute/)
  const compteur = regle('.menu-compteur')
  assert.match(compteur, /[^-]color:\s*#ffffff;/i)
  // Posé sur l'épaule de l'icône, sans pousser son nom.
  assert.match(regle('.menu-barre a'), /position:\s*relative/)
  assert.match(compteur, /position:\s*absolute/)
  // Il grandit avec le texte, et ne descend pas sous --t-label.
  assert.match(compteur, /min-width:\s*[\d.]+rem/)
  assert.match(compteur, /height:\s*[\d.]+rem/)
  const taille = Number(/font-size:\s*([\d.]+)rem/.exec(compteur)?.[1])
  assert.ok(taille >= 0.6875, `son chiffre ne descend pas sous --t-label (${taille}rem)`)
  // Un chiffre lu seul : Cormorant l'écrirait à l'ancienne.
  assert.match(compteur, /font-variant-numeric:\s*lining-nums tabular-nums/)
  // Aucun thème ne les repeint.
  const dossier = new URL('../../client/src/themes/', import.meta.url)
  for (const f of readdirSync(dossier).filter(f => f.endsWith('.css'))) assert.doesNotMatch(readFileSync(new URL(f, dossier), 'utf8'), /menu-compteur|loge-neuf|gemme-neuf|\.neuve\b/, f)
})

// ── Au texte agrandi ──────────────────────────────────────────────────────

test('T1 · au souvenir, le détail d’une équipe a sa propre case, pas la colonne du nom', async () => {
  // Enfant du nom, le détail n'avait que sa colonne : 14 px de large au texte
  // agrandi, et « 5 / me / · / 188 / pts » tombait une lettre par ligne.
  const equipe = { id: 'r', name: 'Les Randonneurs', emoji: '🥾', position: 0, memberCount: 5, total: 1014, average: 203, bonus: 0, finalPoints: 203 }
  const html = await rendu('components/TeamBoard', 'TeamBoard', { teams: [equipe] })
  assert.match(html, /<span class="lb-name">Les Randonneurs<\/span><span class="team-sub">/)
  // Au téléphone, rien sous le nom (le propriétaire du dépôt, le 4 octobre 2026).
  assert.doesNotMatch(await rendu('components/TeamBoard', 'TeamBoard', { teams: [equipe], compact: true }), /team-sub/)
  // Étroite, la ligne passe sur trois étages ; le seuil suit la taille du texte.
  assert.match(CSS, /\.team-board \{ container-type: inline-size; \}/)
  assert.match(CSS, /@container \(max-width: [\d.]+rem\) \{\s*\.lb-row\.team-row \{[^}]*grid-template-areas:\s*'rang av nom'\s*'rang av sub'\s*'pts pts pts'/)
  // Les points ont toute la largeur de leur étage : dans la seule colonne
  // des chiffres, « 420 » devenait « 42 » à 240 px de large.
  assert.match(CSS, /@container \(max-width: [\d.]+rem\) \{[^@]*\.team-row > \.team-points \{ justify-self: end; \}/)
})

test('T2 · les avatars de l’entrée ne descendent jamais sous la largeur d’un doigt', () => {
  // Six colonnes forcées faisaient 36 px à 277 de large pour des boutons de
  // 44 : ils se chevauchaient, et toucher le koala choisissait le lion.
  assert.match(regle('.emoji-grid'), /grid-template-columns:\s*repeat\(auto-fill, minmax\(44px, 1fr\)\)/)
})

// ── S7 · Aucune classe morte ──────────────────────────────────────────────

test('S7 · chaque classe de la feuille de style est nommée quelque part', () => {
  // Une règle morte trompe qui cherche une cause : un expert a pris
  // `.player-chip .player-name`, que plus rien ne portait, pour celle de la
  // coupure des prénoms. Le repérage est celui de `css-mort.mjs` (la tablée
  // du 24 septembre) : un nom en entier, ou un préfixe construit.
  const css = CSS.replace(/\/\*[\s\S]*?\*\//g, '')
  const classes = new Set<string>()
  for (const [, sel] of css.matchAll(/([^{}]+)\{/g)) {
    if (sel.trim().startsWith('@')) continue
    for (const m of sel.matchAll(/\.(-?[_a-zA-Z][\w-]*)/g)) classes.add(m[1])
  }
  const lire = (dossier: URL): string[] =>
    (readdirSync(dossier, { recursive: true }) as string[])
      .filter(f => /\.(tsx?|html)$/.test(f))
      .map(f => readFileSync(new URL(f.replace(/\\/g, '/'), dossier), 'utf8'))
  const source = [
    ...lire(new URL('../../client/src/', import.meta.url)),
    ...lire(new URL('../../shared/', import.meta.url)),
    readFileSync(new URL('../../client/index.html', import.meta.url), 'utf8'),
  ].join('\n')
  // `av-${finition}`, `'status-' + a.status` : des noms assemblés.
  const prefixes = [...source.matchAll(/[`'" ]([a-z][\w-]*-)(?:\$\{|['"`] *\+)/g)].map(m => m[1])
  const nommee = (c: string) =>
    new RegExp(`(^|[^\\w-])${c.replace(/-/g, '\\-')}($|[^\\w-])`).test(source) || prefixes.some(p => c.startsWith(p))
  const mortes = [...classes].filter(c => !nommee(c)).sort()
  assert.deepEqual(mortes, [], 'des classes sans personne pour les porter')
  assert.ok(classes.size > 400, `la feuille est bien lue (${classes.size} classes)`)
})

test('S6 · les métaux des paliers se lisent sur les deux thèmes', () => {
  // Écrits en dur, bronze et argent ne suivaient pas le thème : l'argent
  // tombait à 1,64:1 sur la crème des fiches imprimées du bilan. L'or a son
  // jeton lui aussi : l'écusson d'or lisait l'aplat (`--accent`).
  assert.match(regle('.palier-1'), /var\(--bronze-text\)/)
  assert.match(regle('.palier-2'), /var\(--argent-text\)/)
  assert.match(regle('.palier-3'), /var\(--or-text\)/)
  assert.match(regle('.ecusson.palier-1 .ecusson-blason'), /var\(--bronze-text\)/)
  assert.match(regle('.ecusson.palier-2 .ecusson-blason'), /var\(--argent-text\)/)
  assert.match(regle('.ecusson.palier-3 .ecusson-blason'), /var\(--or-text\)/)
  for (const [nom, theme] of [['Velours', VELOURS], ['Ivoire', IVOIRE]] as const) {
    for (const metal of ['--bronze-text', '--argent-text', '--or-text']) {
      const c = contraste(teinte(theme, metal), teinte(theme, '--bg'))
      assert.ok(c >= 4.5, `${nom} : ${metal} tient ${c.toFixed(2)}:1`)
    }
  }
})

// ── D21 · Le CSS de #59 lit ses jetons ────────────────────────────────────

test('D21 · l’or du décor, les petites boîtes et le plus petit texte ont leur jeton', () => {
  // #59 écrivait l'or du Velours huit fois en dur dans les fonds de carte,
  // les rayons des petites boîtes à 10 ou 12 px, et six textes du profil
  // sous le plancher de `.label` (jusqu'à 9,9 px) : un thème qui change ne
  // les suivait pas, et le plancher ne tenait plus [design-recompenses-10].
  const sansCommentaires = CSS.replace(/\/\*[\s\S]*?\*\//g, '')
  // L'or du décor s'écrit une fois, sur le cadre ; ses règles le lisent.
  // Une image (`data:`) ne lit pas de jeton : le trait des fêlures y reste.
  const regles = [...sansCommentaires.matchAll(/([^{}]+)\{([^}]*)\}/g)].filter(([, sel]) => /carte-fond|fond-apercu/.test(sel))
  assert.ok(regles.length > 10, `les règles des fonds sont lues (${regles.length})`)
  for (const [, sel, corps] of regles) {
    const lu = corps
      .replace(/url\("data:[^"]*"\)/g, '')
      .split(';')
      .filter(d => !/^\s*--[\w-]+\s*:/.test(d))
      .join(';')
    assert.doesNotMatch(lu, /#d9b56a|217,\s*181,\s*106/i, `${sel.trim()} écrit l'or en dur`)
  }
  assert.match(regle('.carte-fond'), /--fond-or:\s*#d9b56a;/)
  assert.match(regle('.carte-fond.fond-kintsugi'), /border-color:\s*var\(--fond-or\)/)
  assert.match(regle('.carte-fond.fond-theatre'), /border-color:\s*var\(--fond-or\)/)
  // Les petites boîtes de #58 et #59.
  assert.equal(VELOURS.get('--radius-xs'), '10px')
  for (const sel of ['.fond-apercu', '.carte-beaux li', '.soiree-date', '.loge-vignette-image']) {
    assert.match(regle(sel), /border-radius:\s*var\(--radius-xs\)/, `${sel} garde son rayon en dur`)
  }
  // Le plancher du texte : 11 px à la taille ordinaire, comme `.label`.
  assert.equal(VELOURS.get('--t-label'), '0.6875rem')
  assert.match(regle('.label'), /font-size:\s*11px/)
  for (const sel of [
    '.case-niveau',
    '.detail-famille',
    '.hud-marque',
    '.atlas-orbe-nom',
    '.soiree-gain small',
    '.gemme',
    // La marque d'une tuile de la boutique — « de saison », « à l'essai », son envie — : elle a repris la pastille de
    // la saison (`.theme-saison`), partie avec les cartes de l'étagère le 10 novembre 2026.
    '.article-marque',
    '.ecusson-nom',
    '.ecusson-legende',
    '.nouveau-pastille',
  ]) {
    assert.match(regle(sel), /font-size:\s*var\(--t-label\)/, `${sel} descend sous le plancher`)
  }
})

// ── Les chiffres de Cormorant ─────────────────────────────────────────────

test('un nombre en Cormorant s’écrit en chiffres alignés : un 0 n’est pas un « O », ni un 1 un « I »', () => {
  // Cormorant écrit ses chiffres à l'ancienne, petits et descendants : à la
  // fin d'une série, « 0 bonne réponse » se lisait « O bonne réponse », et le
  // défi de la semaine « I joueur cette semaine » (vu en 360 × 640, le 11
  // octobre 2026). `font-variant-numeric` est une seule propriété : poser
  // `tabular-nums` seul efface le `lining-nums` d'une règle plus large — la
  // fin d'une série le perdait ainsi.
  const sansCommentaires = CSS.replace(/\/\*[\s\S]*?\*\//g, '')
  const lues = [...sansCommentaires.matchAll(/([^{}]+)\{([^}]*)\}/g)].filter(([, , corps]) => /var\(--serif\)/.test(corps) && /font-variant-numeric:/.test(corps))
  assert.ok(lues.length > 10, `les règles en Cormorant qui règlent leurs chiffres sont lues (${lues.length})`)
  for (const [, sel, corps] of lues) assert.match(corps, /font-variant-numeric:[^;]*lining-nums/, `${sel.trim()} écrit ses chiffres à l'ancienne`)
  // Celles qui héritent Cormorant d'ailleurs : le score de la fin, la place d'hier au quiz du jour.
  for (const sel of ['.campagne-fin .big', '.jour-ligne h2']) assert.match(regle(sel), /font-variant-numeric:[^;]*lining-nums/, sel)
})

// ── A4 · Des noms qui manquaient ──────────────────────────────────────────

test('A4 · chaque QR code a un nom, et la page un repère principal', () => {
  // `qrcode.react` pose role="img" : sans titre, un lecteur d'écran
  // annonçait « image » six fois, sans dire où elle menait.
  for (const { fichier, texte } of sourcesDuClient()) {
    for (const [balise] of texte.matchAll(/<QRCodeSVG\b[^>]*\/>/g)) {
      assert.match(balise, /title="QR code [^"]+"/, `${fichier} : ${balise}`)
    }
  }
})

test('A4 · le repère principal entoure le contenu, sans effacer l’en-tête ni la console', () => {
  // Posé sur `#root`, il enveloppait toute la page : la console de l'écran
  // commun perdait « banner » et « contentinfo », l'éditeur et le compte
  // leur « banner », et « aller au contenu » tombait sur le titre.
  const index = readFileSync(new URL('../../client/index.html', import.meta.url), 'utf8')
  assert.match(index, /<div id="root"><\/div>/)

  // À la console : le bandeau, puis la scène en `<main>`, puis la console,
  // l'un après l'autre et jamais l'un dans l'autre.
  const hote = readFileSync(new URL('../../client/src/views/HostApp.tsx', import.meta.url), 'utf8')
  const bandeau = hote.indexOf('</header>', hote.indexOf('<header className="host-band">'))
  const scene = hote.indexOf("<main className={'host-grid'")
  const finScene = hote.indexOf('</main>', scene)
  const console_ = hote.indexOf('<footer className="host-console">')
  assert.ok(bandeau > 0 && bandeau < scene && scene < finScene && finScene < console_, 'bandeau, scène, console')

  // Une page pose son repère, ou `main.tsx` l'enveloppe — jamais les deux :
  // un `<main>` dans un autre ne se lit plus comme repère.
  const racine = readFileSync(new URL('../../client/src/main.tsx', import.meta.url), 'utf8')
  const propres = /REPERE_PROPRE = new Set<unknown>\(\[([^\]]*)\]\)/.exec(racine)
  assert.ok(propres, 'la liste des pages qui posent leur repère')
  const listees = new Set(propres[1].split(',').map(n => n.trim()))
  for (const { fichier, texte } of sourcesDuClient()) {
    const vue = /^views[\\/](\w+)\.tsx$/.exec(fichier)?.[1]
    const pose = /<main\b/.test(texte)
    if (vue) assert.equal(pose, listees.has(vue), `${vue} : ${pose ? 'pose' : 'ne pose pas'} de <main>`)
    // Hors des pages, seuls l'enveloppe et le message d'erreur des pages
    // publiques en posent un : l'entrée, les formulaires, la fin de soirée
    // vivent dans l'enveloppe.
    else if (pose) assert.ok(['components/SpaceNav.tsx', 'main.tsx'].includes(fichier.replace(/\\/g, '/')), fichier)
  }

  // Une page en flux : l'en-tête et la navigation d'abord, puis le repère.
  for (const vue of ['RecapApp', 'BilanApp', 'ArchivesApp', 'AccountApp', 'AdminApp', 'EditorApp']) {
    const texte = readFileSync(new URL(`../../client/src/views/${vue}.tsx`, import.meta.url), 'utf8')
    const repere = texte.indexOf('<main className="page-corps">')
    const tete = Math.min(...[texte.indexOf('<BilanHead'), texte.indexOf('</header>')].filter(i => i > 0))
    assert.ok(repere > tete && tete > 0, `${vue} : le repère suit l'en-tête`)
    const nav = texte.indexOf('<SpaceNav')
    if (nav > 0) assert.ok(nav < repere, `${vue} : la navigation précède le repère`)
  }
  // Le message d'erreur d'une page publique : la flèche dans l'en-tête, puis le repère.
  const nav = readFileSync(new URL('../../client/src/components/SpaceNav.tsx', import.meta.url), 'utf8')
  assert.match(nav, /<RetourDeLaSoiree \/>\s*<\/header>\s*<main className="page-corps">\s*<p className=/)
})

test('A4 · dans l’éditeur, un bouton répété dit ce qu’il vise', () => {
  // Dix « Supprimer » à la suite, au lecteur d'écran, ne disaient pas quel
  // quiz ni quelle question partirait.
  // Les gestes d'un quiz ont quitté la liste pour sa fiche (`MesQuiz.tsx`) :
  // trois par ligne sous « ⋯ », il n'en reste qu'un de chaque, mais son nom
  // dit encore le quiz — la liste des cartes, elle, est relue par mes-quiz.test.ts.
  const source = ['views/EditorApp.tsx', 'components/MesQuiz.tsx']
    .map(f => readFileSync(new URL(`../../client/src/${f}`, import.meta.url), 'utf8'))
    .join('\n')
  let vus = 0
  for (const m of source.matchAll(/<button\b[\s\S]*?[^=]>(?=[ \t]*$)/gm)) {
    const fin = source.indexOf('</button>', m.index! + m[0].length)
    const texte = source.slice(m.index! + m[0].length, fin).replace(/<[^>]*>/g, '').trim()
    if (!['Supprimer', 'Modifier', 'Dupliquer', 'Aperçu', 'Supprimer ce quiz'].includes(texte)) continue
    vus++
    // Et le nom commence par le mot affiché : c'est lui qu'une commande vocale dit.
    assert.match(m[0], new RegExp(`aria-label=\\{\`${texte} `), `${texte} : ${m[0].replace(/\s+/g, ' ')}`)
  }
  // Deux dans l'éditeur des questions, « Supprimer ce quiz » dans la fiche.
  assert.ok(vus >= 3, `les boutons sont bien trouvés (${vus})`)
})

test('T7 · une ligne de classement qu’on touche a la hauteur d’un doigt', () => {
  assert.match(regle('.lb-row.lb-ouvrable'), /min-height:\s*44px/)
})

test('T12 · le mot de passe s’affiche, sous un bouton au nom fixe', async () => {
  const html = await rendu('components/MotDePasse', 'MotDePasse', { id: 'x', value: 'secret', onChange: () => {} })
  assert.match(html, /type="password"/)
  assert.match(html, /aria-label="Afficher le mot de passe" aria-pressed="false" title="Afficher le mot de passe"/)
  // Les champs du téléphone le prennent : la connexion, la création, le profil.
  // La création passe par `MotDePasseChoisi`, qui le pose avec sa règle — un
  // champ à part à l'accueil depuis la relecture du lot de la tablée du
  // 26 octobre 2026, la connexion gardant le sien : l'œil y est aussi.
  const entree = readFileSync(new URL('../../client/src/components/Entree.tsx', import.meta.url), 'utf8')
  const profil = readFileSync(new URL('../../client/src/components/ProfilForm.tsx', import.meta.url), 'utf8')
  assert.equal([...entree.matchAll(/<MotDePasse\b/g)].length, 1, 'la connexion de l’entrée')
  assert.equal([...entree.matchAll(/<MotDePasseChoisi\b/g)].length, 1, 'la création de l’entrée')
  assert.equal([...profil.matchAll(/<MotDePasse\b/g)].length, 1, 'la connexion de l’accueil')
  assert.equal([...profil.matchAll(/<MotDePasseChoisi\b/g)].length, 1, 'la création de l’accueil')
  const choisi = await rendu('components/MotDePasse', 'MotDePasseChoisi', { id: 'x', valeur: 'secret', refus: '', onChange: () => {}, regle: 'dessous' })
  assert.match(choisi, /type="password"/)
  assert.match(choisi, /aria-label="Afficher le mot de passe" aria-pressed="false" title="Afficher le mot de passe"/)
  // Et la récupération par le code de secours : un mot de passe neuf, tapé
  // une fois, sans champ pour le confirmer — là où l'œil sert le plus.
  const secours = readFileSync(new URL('../../client/src/components/Secours.tsx', import.meta.url), 'utf8')
  assert.equal([...secours.matchAll(/<MotDePasse\b/g)].length, 1)
  assert.doesNotMatch(entree + profil + secours, /type="password"/)
  // Toucher l'œil laisse le focus dans le champ : passé au bouton, il
  // fermait le clavier du téléphone au milieu de la saisie.
  const oeil = readFileSync(new URL('../../client/src/components/MotDePasse.tsx', import.meta.url), 'utf8')
  assert.match(oeil, /onMouseDown=\{e => e\.preventDefault\(\)\}/)
  // « e- / mail » : le code de secours, affiché à la création du profil au
  // téléphone, coupait le mot en bout de ligne ; un gluon le tient entier.
  // Chaque texte qui l'écrit, hors commentaires, le porte.
  for (const fichier of ['Secours', 'Entree', 'ProfilForm']) {
    const texte = readFileSync(new URL(`../../client/src/components/${fichier}.tsx`, import.meta.url), 'utf8')
    for (const ligne of texte.split('\n')) {
      if (/^\s*(\/\/|\*|\/\*)/.test(ligne) || !/adresse e-/.test(ligne)) continue
      assert.match(ligne, /e-\{\/\*[^*]*\*\/ '\\u2060'\}mail/, `${fichier} : ${ligne.trim()}`)
    }
  }
})

test('T6 · un mot trop long pour sa case se coupe à la syllabe, pas n’importe où', () => {
  assert.match(regle('.ans-text'), /hyphens:\s*auto/)
  assert.doesNotMatch(regle('.ans-text'), /overflow-wrap:\s*anywhere/)
  // La césure suit la langue de la page.
  assert.match(readFileSync(new URL('../../client/index.html', import.meta.url), 'utf8'), /<html lang="fr">/)
})

test('A4 · chaque page d’animateur a son nom d’onglet', async () => {
  // `/connexion`, `/activer`, `/compte`, `/edit` et `/admin` s'appelaient
  // toutes « FiestApp » : ni la liste des onglets ni le lecteur d'écran qui
  // annonce la page ne les distinguaient.
  const { titreDePage } = (await import(new URL('../../client/src/titres.ts', import.meta.url).href)) as {
    titreDePage: (page: string) => string
  }
  const pages = ['connexion', 'activer', 'compte', 'edit', 'admin', 'host', 'profil', 'cabinet']
  const titres = pages.map(p => titreDePage(p))
  assert.equal(new Set(titres).size, pages.length, titres.join(' / '))
  for (const t of titres) assert.notEqual(t, 'FiestApp')
  assert.equal(titreDePage('edit'), 'Mes quiz · FiestApp')
  // Et la page le pose dès son premier rendu.
  const racine = readFileSync(new URL('../../client/src/main.tsx', import.meta.url), 'utf8')
  assert.match(racine, /if \(route\.kind === 'account'\) document\.title = titreDePage\(route\.page\)/)
})

test('l’Éclat garde sa lumière dans sa carte : la bague du Diamant, à 170 pixels, ne fait pas déborder la page', () => {
  // Le retour du 3 novembre 2026 : un Éclat en réserve au quiz du jour, sous Le Ciel du jour, et la niche du compagnon
  // partait hors champ. L'avatar y paraît à 170 pixels (`.fin-apparition`), et la lumière d'une finition se mesure en `em`
  // (`.lu-dispersion`, 2,3 em : 391 pixels) : en tournant, elle faisait la page large de 370 pixels sur 360 — mesuré au
  // navigateur avant et après —, et tout ce qui est fixe au coin glissait avec elle.
  const regle = CSS.match(/\n\.fin-eclat \{[^}]*\}/)?.[0] ?? ''
  assert.match(regle, /overflow-x: clip;/, 'la carte de l’Éclat garde ce qui déborde de côté')
  assert.match(CSS, /\.fin-apparition \{ font-size: 170px;/, 'si l’avatar rapetisse, la garde peut se relire')
  assert.match(CSS, /\.lu-dispersion \{\n  --d: 2\.3em;/)
})
