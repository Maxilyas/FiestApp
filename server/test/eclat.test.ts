// Ce qu'on porte, et ce qui éclate.
//
// Trois choses ne tenaient pas ensemble. Le halo d'une finition s'empilait
// autour du médaillon d'un légendaire, qui avait déjà son cercle d'or : deux
// ou trois anneaux, une cible. L'Éclat, lui, tombait sur l'emoji caché sous
// le légendaire — une chance sur quarante que personne ne voyait. Et il
// tombait en silence, légendaire ou pas.
//
// Maintenant la finition devient le cercle du légendaire, l'Éclat tombe sur
// le légendaire porté — il prend sa version rare, dessinée —, et la fin de
// soirée le dit, au téléphone comme à la salle. Chaque test échouait avant.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import {
  ADMIN,
  attendre,
  connexionAnimateur,
  creerQuiz,
  demarrer,
  ecranCommun,
  ecrire,
  emitAck,
  inscrireProfil,
  instantane,
  invite,
  lancerQuiz,
  patienter,
  qcm,
  type Banc,
  type Invite,
  type Socket,
} from './banc'
import { ProfileStore } from '../src/auth/profiles'
import { cibleEclat } from '../../shared/legendaires'

// Le hasard ne décide de rien ici : les tests qui veulent un Éclat le forcent.
ProfileStore.tirageEclat = () => false

// ── Le rendu des pages ────────────────────────────────────────────────────

/** Un composant du client, rendu en HTML — la même recette que `finitions.test.ts`. */
async function rendu(fichier: string, composant: string, props: object): Promise<string> {
  Object.assign(globalThis, { React: (await import('react')).default })
  const module = await import(new URL(`../../client/src/${fichier}.tsx`, import.meta.url).href)
  const { renderToStaticMarkup } = await import('react-dom/server')
  const React = (await import('react')).default
  return renderToStaticMarkup(React.createElement(module[composant], props))
}

/**
 * Un avatar, ses dessins chargés : ils arrivent à la demande (`medaillons.ts`),
 * et la page les fait venir avant d'en afficher un. Sans eux, `Avatar` rend
 * l'emoji qui tient la place.
 */
async function avatar(props: object): Promise<string> {
  await import(new URL('../../client/src/components/Legendaire.tsx', import.meta.url).href)
  await import(new URL('../../client/src/components/Divin.tsx', import.meta.url).href)
  return rendu('components/Avatar', 'Avatar', { avatar: '🦊', ...props })
}

// ── 1. La finition devient le cercle ──────────────────────────────────────

test('porté, un légendaire prend sa finition pour cercle — plus de halo autour du sien', async () => {
  for (const finition of ['argent', 'or', 'holo', 'prisme', 'aurore', 'constellation']) {
    const html = await avatar({ legendaire: 'lg:phenix', finition })
    assert.ok(!html.includes(`av-${finition}`), `${finition} : pas de halo empilé autour du médaillon`)
    assert.ok(html.includes(`lg-cercle-${finition}`), `${finition} : le cercle du médaillon est dans sa matière`)
  }
  // Mat est un bronze : chaque niveau change le cercle, même le premier.
  assert.ok((await avatar({ legendaire: 'lg:phenix', finition: 'mat' })).includes('lg-cercle-mat'))
  // Sur un emoji, rien ne change : la finition reste un halo.
  assert.ok((await avatar({ finition: 'holo' })).includes('av-holo'))
  // Hors d'un porteur — une galerie —, le médaillon garde son cercle d'origine.
  assert.ok(!(await rendu('components/Legendaire', 'Legendaire', { cle: 'lg:phenix' })).includes('lg-cercle'))
})

test('un légendaire de l’ombre garde son filet violet sous le cercle de la finition', async () => {
  const kraken = await avatar({ legendaire: 'lg:kraken', finition: 'or' })
  assert.ok(kraken.includes('stroke="#b48cff"'), 'on voit encore qu’il s’est gagné en jouant mal')
  assert.ok(!(await avatar({ legendaire: 'lg:phenix', finition: 'or' })).includes('stroke="#b48cff"'))
})

// ── 2. La version rare ────────────────────────────────────────────────────

test('un légendaire éclaté porte sa version rare, dessinée : c’est elle qui dit l’Éclat', async () => {
  const normal = await avatar({ legendaire: 'lg:phenix', finition: 'or' })
  const eclate = await avatar({ legendaire: 'lg:phenix', finition: 'or', eclat: true })
  assert.ok(eclate.includes('lg-eclate') && eclate.includes('av-eclat'))
  assert.ok(eclate.includes('#c4f4ff') && !eclate.includes('#ffcf6e'), 'le Phénix de glace, pas le Phénix de feu')
  assert.ok(normal.includes('#ffcf6e') && !normal.includes('lg-eclate'))
  // Un Divin n'éclate pas ; et un métal ne lui pose ni halo ni cercle — il teinte sa lumière (`lumieres.test.ts`).
  const divin = await avatar({ legendaire: 'dv:helios', finition: 'holo', eclat: true })
  assert.ok(!divin.includes('av-eclat') && !divin.includes('av-holo') && !divin.includes('lg-cercle'))
})

test('aucun avatar éclaté ne porte de gemme, même dans une liste : son dessin dit l’Éclat — un emoji son halo, un médaillon sa peinture rare, un compagnon son ciel', async () => {
  // Collés au cercle d'un légendaire, les quatre points n'y faisaient plus que
  // des poussières ; la gemme qui les a remplacés, sur un emoji et un
  // compagnon, n'était « pas très jolie » (le propriétaire, le 3 novembre
  // 2026). Elle était restée au coin des médaillons peints des listes, où leur
  // peinture rare ne se lit plus — jusqu'au podium du quiz du jour, qui montre
  // ses avatars comme une ligne : « Je pensais que l'on avait retiré cela ? »,
  // puis « Retirer partout » (le propriétaire, le 15 décembre 2026). Partout,
  // le dessin dit l'Éclat : la peinture rare d'un légendaire, le ciel rare d'un
  // portrait ou d'un compagnon, les couleurs et le halo d'un emoji.
  const dossier = new URL('../../client/src/', import.meta.url)
  const feuilles = ['styles.css', ...readdirSync(new URL('themes/', dossier)).filter(f => f.endsWith('.css')).map(f => `themes/${f}`)]
  const lues = feuilles.flatMap(f =>
    [...readFileSync(new URL(f, dossier), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]*)\{([^{}]*)\}/g)].map(m => ({
      feuille: f,
      selecteurs: m[1].split(',').map(s => s.trim()),
      corps: m[2],
    })),
  )
  // Rien ne pose quoi que ce soit au coin d'un avatar éclaté : ni gemme, ni point, ni étoile — dans aucune feuille.
  for (const r of lues) {
    for (const s of r.selecteurs) assert.doesNotMatch(s, /\.av-eclat[^\s]*::(after|before)/, `${r.feuille} : ${s} poserait quelque chose au coin d'un avatar éclaté`)
  }
  // Son dessin reste là où l'Éclat est l'objet montré : le barème des collectionneurs, le calque « Version » de la loge.
  const regles = (selecteur: string) => lues.filter(r => r.selecteurs.includes(selecteur)).map(r => r.corps).join('\n')
  for (const objet of ['.cl-gemme-eclat', '.loge-gemme-eclat']) {
    const gemme = regles(objet)
    assert.match(gemme, /mask:\s*url\("data:image\/svg\+xml,/, objet)
    assert.match(gemme, /var\(--gemme-1/, objet)
    assert.doesNotMatch(gemme, /radial-gradient|animation/, `${objet} : ni points, ni scintillement`)
  }
  // Un emoji : ses couleurs basculent, et un halo d'or net — en `em`, d'une liste à la carte —, que seul garde un
  // emoji presque sans couleur, le 🐼 ou le ⚽, dont les teintes ne tournent pas.
  const emoji = regles('.av-eclat .av-emoji')
  assert.match(emoji, /hue-rotate\(150deg\)/)
  assert.equal([...emoji.matchAll(/drop-shadow\(0 0 [\d.]+em rgba\(var\(--accent-rgb\)/g)].length, 2, 'deux ombres d’or, en em')
  const html = await avatar({ eclat: true })
  assert.match(html, /^<span class="av av-eclat"><span class="av-emoji">🦊<\/span><\/span>$/)
  // Un compagnon, comme un portrait : `.av-portrait`, et son ciel rare dans son dessin (`compagnons-peints.test.ts`).
  await import(new URL('../../client/src/components/compagnons-peints.ts', import.meta.url).href)
  await import(new URL('../../client/src/components/portraits/foret.ts', import.meta.url).href)
  const compagnon = await avatar({ legendaire: 'cp:loup-ultime', finition: 'mat', eclat: true })
  const portrait = await avatar({ legendaire: 'br:cerf', finition: 'or', eclat: true })
  assert.match(compagnon, /^<span class="av av-portrait av-eclat"><span class="av-emoji"><svg class="pt cp /)
  assert.match(compagnon, /filter="url\(#[^"]*_rare\)"/, 'son décor sous son ciel rare')
  assert.match(portrait, /^<span class="av av-portrait av-eclat">/)
  const liste = await avatar({ legendaire: 'lg:phenix', finition: 'argent', eclat: true, className: 'lb-avatar' })
  assert.match(liste, /<span class="av lb-avatar av-legendaire av-eclat">/)
})

test('ce qui éclate, c’est ce qu’on porte : le légendaire, l’emoji sinon — jamais un Divin', () => {
  assert.equal(cibleEclat('lg:phenix', '🦊'), 'lg:phenix')
  assert.equal(cibleEclat(null, '🦊'), '🦊')
  // Sous un Divin, l'écran regarde l'emoji ; le tirage, lui, part en réserve (`eclat-reserve.test.ts`).
  assert.equal(cibleEclat('dv:seraphin', '🦊'), '🦊', 'sous un Divin, l’écran regarde l’emoji')
})

// ── 3. Sur un vrai serveur ────────────────────────────────────────────────

async function avecBanc(scenario: (banc: Banc) => Promise<void>) {
  const banc = await demarrer()
  const tirage = ProfileStore.tirageEclat
  try {
    await scenario(banc)
  } finally {
    ProfileStore.tirageEclat = tirage
    await banc.close()
  }
}

/** Joue un quiz de bout en bout depuis l'écran commun, puis le referme. */
async function jouerQuiz(host: Socket, quizId: string, questions: [Invite, number][][]) {
  const vue = (sessionId: string, pred: (v: any) => boolean, label: string) =>
    attendre<any>(host, 'session:view', p => p.sessionId === sessionId && pred(p.view), label, 15_000)
  const sessionId = await lancerQuiz(host, quizId)
  let suivante = vue(sessionId, v => v.phase === 'question' && v.qIndex === 0, 'la première question')
  for (let q = 0; q < questions.length; q++) {
    await suivante
    const revelee = vue(sessionId, v => v.phase === 'reveal' && v.qIndex === q, `la révélation ${q + 1}`)
    for (const [qui, choice] of questions[q]) {
      const ack = await emitAck<any>(qui.socket, 'player:action', { sessionId, action: { type: 'answer', choice } })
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

async function rangee(banc: Banc): Promise<void> {
  for (const limite = Date.now() + 8000; ; await patienter(100)) {
    const { current } = (await (await fetch(`${banc.url}/s/${ADMIN.slug}/soirees.json`)).json()) as any
    if (current?.id) return
    if (Date.now() > limite) assert.fail('la soirée aurait dû se ranger toute seule après son quiz')
  }
}

async function clore(host: Socket) {
  const toast = attendre<any>(host, 'toast', () => true, 'la soirée close', 15_000)
  ;(host as any).emit('host:closeParty', {})
  const t = await toast
  assert.equal(t.kind, 'info', `la clôture a échoué : ${t.message}`)
}

const moi = async (banc: Banc, cookie: string) =>
  ((await (await fetch(`${banc.url}/api/joueur/moi`, { headers: { Cookie: cookie } })).json()) as any).profile

test('l’Éclat se dit à la fin de la soirée : au téléphone de celui qui l’a, et à toute la salle', () =>
  avecBanc(async banc => {
    const cookie = await connexionAnimateur(banc.url)
    const quiz = await creerQuiz(banc.url, cookie, [qcm('On y est ?')])
    const aliceCookie = await inscrireProfil(banc.url, 'alice', 'Alice', '🦊')
    const host = await ecranCommun(banc.url, cookie)
    const alice = await invite(banc.url, 'Alice', '🦊', { cookie: aliceCookie })
    const bob = await invite(banc.url, 'Bob', '🐻')
    ProfileStore.tirageEclat = () => true
    // Une question posée à deux : la soirée compte, le tirage a lieu.
    await jouerQuiz(host, quiz, [[[alice, 0], [bob, 1]]])
    await rangee(banc)

    const finAlice = attendre<any>(alice.socket, 'soiree:fin', () => true, 'la fin de soirée d’Alice', 15_000)
    const finBob = attendre<any>(bob.socket, 'soiree:fin', () => true, 'la fin de soirée de Bob', 15_000)
    const cloture = attendre<any>(host, 'soiree:cloture', () => true, 'la clôture sur l’écran commun', 15_000)
    await clore(host)
    assert.equal((await finAlice).profil?.eclat, '🦊', 'son téléphone le lui dit')
    assert.equal((await finBob).profil, undefined, 'un anonyme n’a rien qui éclate')
    assert.deepEqual(
      (await cloture).eclats.map((e: any) => [e.nom, e.eclate]),
      [['Alice', '🦊']],
      'la salle le voit',
    )
    assert.deepEqual((await moi(banc, aliceCookie)).eclats, ['🦊'])
  }))

test('sous un légendaire, c’est le légendaire qui éclate — sa version rare, que toute la salle voit', () =>
  avecBanc(async banc => {
    const cookie = await connexionAnimateur(banc.url)
    const huit = await creerQuiz(banc.url, cookie, Array.from({ length: 8 }, (_, i) => qcm(`Question ${i + 1} ?`)), 'Huit')
    const une = await creerQuiz(banc.url, cookie, [qcm('Encore ?')], 'Une')
    const aliceCookie = await inscrireProfil(banc.url, 'alice', 'Alice', '🦊')
    const host = await ecranCommun(banc.url, cookie)

    // Première soirée : un Grand Chelem dans une salle de quatre — la Chouette.
    const alice = await invite(banc.url, 'Alice', '🦊', { cookie: aliceCookie })
    const salle: Invite[] = []
    for (const [nom, emoji] of [
      ['Bob', '🐻'],
      ['Dora', '🐙'],
      ['Eve', '🐝'],
    ]) {
      salle.push(await invite(banc.url, nom, emoji))
    }
    await jouerQuiz(host, huit, Array.from({ length: 8 }, () => [[alice, 0], ...salle.map((i): [Invite, number] => [i, 1])]))
    await rangee(banc)
    await clore(host)
    const porte = await ecrire(banc.url, '/api/joueur/moi', { legendaire: 'lg:chouette' }, aliceCookie, 'PUT')
    assert.equal(porte.status, 200)

    // Seconde soirée, la Chouette au cou : l'Éclat tombe sur elle.
    ProfileStore.tirageEclat = () => true
    const retour = await invite(banc.url, 'Alice', '🦊', { cookie: aliceCookie })
    const bob = await invite(banc.url, 'Bob', '🐻')
    await jouerQuiz(host, une, [[[retour, 0], [bob, 1]]])
    await rangee(banc)
    const fin = attendre<any>(retour.socket, 'soiree:fin', () => true, 'la fin de soirée d’Alice', 15_000)
    await clore(host)
    assert.equal((await fin).profil?.eclat, 'lg:chouette')
    const profil = await moi(banc, aliceCookie)
    assert.deepEqual(profil.eclats, ['lg:chouette'], 'l’emoji caché dessous n’a rien reçu')

    // À la soirée suivante, la salle voit la Chouette éclatée.
    const encore = await invite(banc.url, 'Alice', '🦊', { cookie: aliceCookie })
    const snap = await instantane<any>(host, s => s.players.some((p: any) => p.id === encore.playerId), 'Alice dans la salle')
    const vue = snap.players.find((p: any) => p.id === encore.playerId)
    assert.equal(vue?.legendaire, 'lg:chouette')
    assert.equal(vue?.eclat, true)
  }))

// ── 4. Sa version rare, ou celle d'origine ────────────────────────────────

test('un avatar éclaté se porte dans sa version rare ou d’origine, au choix — l’Éclat reste à lui', () =>
  avecBanc(async banc => {
    const cookie = await connexionAnimateur(banc.url)
    const quiz = await creerQuiz(banc.url, cookie, [qcm('On y est ?')])
    const aliceCookie = await inscrireProfil(banc.url, 'alice', 'Alice', '🦊')
    const host = await ecranCommun(banc.url, cookie)
    const alice = await invite(banc.url, 'Alice', '🦊', { cookie: aliceCookie })
    const bob = await invite(banc.url, 'Bob', '🐻')
    ProfileStore.tirageEclat = () => true
    await jouerQuiz(host, quiz, [[[alice, 0], [bob, 1]]])
    await rangee(banc)
    await clore(host)
    assert.deepEqual((await moi(banc, aliceCookie)).eclats, ['🦊'])

    // Seulement ce qui a éclaté pour lui, et un choix clair.
    const autre = await ecrire(banc.url, '/api/joueur/moi', { eclat: { cle: '🐻', brille: false } }, aliceCookie, 'PUT')
    assert.equal(autre.status, 400)
    assert.match(((await autre.json()) as any).error, /n’a pas éclaté pour toi/)
    const flou = await ecrire(banc.url, '/api/joueur/moi', { eclat: { cle: '🦊', brille: 'non' } }, aliceCookie, 'PUT')
    assert.equal(flou.status, 400)

    // Éteint : il garde l'Éclat — sa collection, sa carrière le comptent —, et porte la version d'origine.
    const eteint = await ecrire(banc.url, '/api/joueur/moi', { eclat: { cle: '🦊', brille: false } }, aliceCookie, 'PUT')
    assert.equal(eteint.status, 200)
    const { profile } = (await eteint.json()) as any
    assert.deepEqual(profile.eclats, ['🦊'], 'l’Éclat reste à lui')
    assert.deepEqual(profile.eclatsEteints, ['🦊'])

    // La salle voit la version d'origine…
    const revenue = await invite(banc.url, 'Alice', '🦊', { cookie: aliceCookie })
    const vue = async (eclat: boolean, label: string) => {
      const snap = await instantane<any>(host, s => s.players.some((p: any) => p.id === revenue.playerId && !!p.eclat === eclat), label)
      return snap.players.find((p: any) => p.id === revenue.playerId)
    }
    assert.ok(!(await vue(false, 'Alice sans son Éclat')).eclat)
    // … et la revoit briller dès qu'il le rallume, sans attendre la veille de quelqu'un.
    const rallume = await ecrire(banc.url, '/api/joueur/moi', { eclat: { cle: '🦊', brille: true } }, aliceCookie, 'PUT')
    assert.equal(rallume.status, 200)
    assert.deepEqual(((await rallume.json()) as any).profile.eclatsEteints, [])
    assert.equal((await vue(true, 'Alice et son Éclat')).eclat, true)

    // Le choix est en base, pas seulement en mémoire : il tient au redémarrage.
    assert.equal((await ecrire(banc.url, '/api/joueur/moi', { eclat: { cle: '🦊', brille: false } }, aliceCookie, 'PUT')).status, 200)
    await banc.redemarrer()
    const apres = await moi(banc, aliceCookie)
    assert.deepEqual(apres.eclats, ['🦊'])
    assert.deepEqual(apres.eclatsEteints, ['🦊'])
  }))
