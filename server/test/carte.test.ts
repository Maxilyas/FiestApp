// La carte d'un joueur : ce qu'on voit en touchant son nom.
//
// Les avatars, les finitions et les badges ne se voyaient que de leur
// porteur : personne ne pouvait regarder le profil de quelqu'un d'autre. La
// carte les montre à la salle, à côté de ce que l'invité fait ce soir — et
// seulement dans l'espace où il joue.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import Database from 'better-sqlite3'
import {
  ADMIN,
  attendre,
  connexionAnimateur,
  creerQuiz,
  demarrer,
  ecrire,
  ecranCommun,
  emitAck,
  inscrireProfil,
  instantane,
  invite,
  lancerQuiz,
  patienter,
  qcm,
  type Banc,
  type Invite,
} from './banc'
import { CATALOGUE_DES_PRIX, PRIX_INDIVIDUELS } from '../src/core/stats'

async function avecBanc(scenario: (banc: Banc) => Promise<void>) {
  const banc = await demarrer()
  try {
    await scenario(banc)
  } finally {
    await banc.close()
  }
}

const carte = (banc: Banc, id: string, slug = ADMIN.slug) => fetch(`${banc.url}/s/${slug}/joueurs/${id}.json`)

/** Écrit dans la base permanente (le fichier `file:` qui tient le rôle de Turso). */
function ecrireEnBase(banc: Banc, fn: (db: Database.Database) => void) {
  const db = new Database(banc.quizDbUrl.replace(/^file:/, ''))
  try {
    fn(db)
  } finally {
    db.close()
  }
}

test('la carte d’un invité dit sa soirée ; celle d’un profil, son niveau et ce qu’il a gagné — sous son surnom', () =>
  avecBanc(async banc => {
    const cookie = await connexionAnimateur(banc.url)
    const quiz = await creerQuiz(banc.url, cookie, [qcm('On y est ?')])
    const aliceCookie = await inscrireProfil(banc.url, 'alice', 'Alice', '🦊')
    const host = await ecranCommun(banc.url, cookie)
    const alice = await invite(banc.url, 'Alice', '🦊', { cookie: aliceCookie })
    const bob = await invite(banc.url, 'Bob', '🐻')
    const dora = await invite(banc.url, 'Dora', '🐙')

    // Une question : Alice trouve, les autres non.
    const sessionId = await lancerQuiz(host, quiz)
    await attendre(alice.socket, 'session:view', (p: any) => p.view.phase === 'question', 'la question')
    const revelee = attendre<any>(host, 'session:view', p => p.view.phase === 'reveal', 'la révélation')
    for (const [qui, choice] of [
      [alice, 0],
      [bob, 1],
      [dora, 1],
    ] as [Invite, number][]) {
      assert.equal((await emitAck<any>(qui.socket, 'player:action', { sessionId, action: { type: 'answer', choice } })).ok, true)
    }
    await revelee
    // Le podium crédite la soirée au profil d'Alice.
    const creditee = attendre<any>(alice.socket, 'player:profil', p => p.xp > 0, 'le crédit du podium', 15_000)
    ;(host as any).emit('host:command', { sessionId, command: { type: 'next' } })
    await creditee

    // Bob est anonyme : sa soirée, et rien qui dise ce qui lui manque.
    const deBob = (await (await carte(banc, bob.playerId)).json()) as any
    assert.equal(deBob.nom, 'Bob')
    assert.deepEqual(deBob.ceSoir, {
      points: 0,
      rang: 0,
      joueurs: 3,
      reponses: 1,
      qcm: 1,
      justes: 0,
      estimations: 0,
      coupDOeil: null,
    })
    assert.equal(deBob.profil, undefined)
    assert.equal(deBob.niveau, undefined, 'ni niveau, ni pastille : l’absence, pas l’infériorité')

    // L'animateur donne un surnom à Alice pour la soirée : il ne touche pas
    // à son profil, et la carte dit les deux.
    ;(host as any).emit('host:renamePlayer', { playerId: alice.playerId, name: 'La Renarde' })
    await instantane<any>(host, s => s.players.some((p: any) => p.name === 'La Renarde'), 'le surnom')
    const dAlice = (await (await carte(banc, alice.playerId)).json()) as any
    assert.equal(dAlice.nom, 'La Renarde')
    assert.equal(dAlice.ceSoir.rang, 1)
    assert.equal(dAlice.ceSoir.justes, 1)
    assert.equal(dAlice.profil?.prenom, 'Alice', 'le profil garde son prénom')
    assert.equal(typeof dAlice.profil?.niveau, 'number')
    assert.deepEqual(dAlice.profil?.legendaires, [])
    assert.equal(dAlice.profil?.fiche.soirees, 1, 'la soirée en cours compte déjà dans sa fiche')
    const moi = (await (await fetch(`${banc.url}/api/joueur/moi`, { headers: { Cookie: aliceCookie } })).json()) as any
    assert.equal(moi.profile.name, 'Alice', 'le surnom du soir ne renomme pas le profil')
  }))

test('une carte ne se lit que dans l’espace où l’invité joue', () =>
  avecBanc(async banc => {
    const cookie = await connexionAnimateur(banc.url)
    // Un second espace, et son invitée.
    const cree = await ecrire(banc.url, '/api/admin/accounts', { login: 'marc', name: 'Marc', slug: 'chez-marc' }, cookie)
    assert.equal(cree.status, 201)
    const marcel = await invite(banc.url, 'Marcel', '🐢', { slug: 'chez-marc' })
    await invite(banc.url, 'Alice', '🦊')
    await patienter(100)

    assert.equal((await carte(banc, marcel.playerId, 'chez-marc')).status, 200)
    assert.equal((await carte(banc, marcel.playerId)).status, 404, 'l’invité du voisin vaut « introuvable »')
    assert.equal((await carte(banc, 'personne')).status, 404)
  }))

// La carte montrait « ses récompenses les plus rares », six : sous dix
// profils, la rareté se tait, et c'étaient les prix les plus souvent gagnés
// — six fois L'Éclair, que la salle voit remettre à chaque soirée.

test('la carte montre ses trois plus beaux hauts faits, et le nombre de ses prix — pas six fois L’Éclair', () =>
  avecBanc(async banc => {
    const aliceCookie = await inscrireProfil(banc.url, 'alice', 'Alice', '🦊')
    // Son étagère, écrite en base : une ligne par récompense et par soirée.
    ecrireEnBase(banc, db => {
      const espace = (db.prepare('SELECT id FROM accounts WHERE slug = ?').get(ADMIN.slug) as { id: string }).id
      const profil = (db.prepare('SELECT id FROM profiles WHERE login = ?').get('alice') as { id: string }).id
      const ranger = db.prepare(
        `INSERT INTO profile_badges (profile_id, badge, soiree_id, space_id, emoji, title, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      )
      const etagere: [string, string, string, number][] = [
        ['eclair', '⚡', 'L’Éclair', 6],
        ['sauveur', '🦸', 'Le Sauveur', 1],
        ['hf:foudre', '⚡', 'La Foudre', 3],
        ['hf:increvable', '🛡️', 'L’Increvable', 2],
        ['hf:grand-chelem', '🎯', 'Grand Chelem', 1],
        ['hf:zero-pointe', '🥚', 'Le Zéro Pointé', 1],
        ['hf:bavard:1', '💬', 'Le Bavard · Bronze', 1],
        ['hf:bavard:2', '💬', 'Le Bavard · Argent', 1],
      ]
      for (const [badge, emoji, title, fois] of etagere) {
        for (let i = 0; i < fois; i++) ranger.run(profil, badge, `soiree-${i}`, espace, emoji, title, 1000 + i)
      }
    })
    // Le serveur relit l'étagère d'un profil quand il le charge : au démarrage suivant.
    await banc.redemarrer()
    const alice = await invite(banc.url, 'Alice', '🦊', { cookie: aliceCookie })

    const p = ((await (await carte(banc, alice.playerId)).json()) as any).profil
    // Le Grand Chelem, que peu décrochent, avant L'Increvable et La Foudre ;
    // Le Bavard à son plus haut palier seulement ; ni l'ombre, ni les prix.
    assert.deepEqual(
      p.vitrine.map((b: any) => b.key),
      ['hf:grand-chelem', 'hf:increvable', 'hf:bavard:2'],
    )
    assert.equal(p.vitrine[1].fois, 2, 'le nombre de fois part avec lui')
    assert.deepEqual(p.prix, { eus: 2, total: 20 }, 'deux prix différents sur vingt — L’Éclair compte une fois')
    assert.equal(p.hautsFaits, 5, 'un palier compte pour son haut fait')

    // Sa propre page montre toute la collection, dans l'ordre du catalogue :
    // les deux qu'il a, et les dix-huit qui l'attendent.
    const collection = ((await (await fetch(`${banc.url}/api/joueur/moi`, { headers: { Cookie: aliceCookie } })).json()) as any).profile.prix
    assert.deepEqual(
      collection.map((x: any) => x.key),
      [...PRIX_INDIVIDUELS],
    )
    assert.deepEqual(
      collection.filter((x: any) => x.fois > 0).map((x: any) => [x.key, x.fois]),
      [
        ['eclair', 6],
        ['sauveur', 1],
      ],
    )
    for (const x of collection) assert.ok(x.emoji && x.title && x.rule, `${x.key} se montre même avant d’être gagné`)
    assert.deepEqual(
      CATALOGUE_DES_PRIX.find(x => x.key === 'lynx'),
      { key: 'lynx', emoji: '👁️', title: "L'Œil de Lynx", rule: 'La meilleure mémoire sur les questions à photo' },
    )
  }))

test('son titre et sa vitrine : seulement ce qu’il a gagné ; la carte les montre, avec son quiz du jour', () =>
  avecBanc(async banc => {
    const aliceCookie = await inscrireProfil(banc.url, 'alice', 'Alice', '🦊')
    const etagere: [string, string, string, number][] = [
      ['hf:oracle', '🔮', 'L’Oracle', 2],
      ['hf:lanterne-rouge', '🏮', 'La Lanterne Rouge', 1],
      ['hf:grand-chelem', '🎯', 'Grand Chelem', 1],
      ['hf:bavard:1', '💬', 'Le Bavard · Bronze', 1],
      ['hf:bavard:2', '💬', 'Le Bavard · Argent', 1],
    ]
    const ranger = (lignes: typeof etagere) =>
      ecrireEnBase(banc, db => {
        const espace = (db.prepare('SELECT id FROM accounts WHERE slug = ?').get(ADMIN.slug) as { id: string }).id
        const profil = (db.prepare('SELECT id FROM profiles WHERE login = ?').get('alice') as { id: string }).id
        const insert = db.prepare(
          `INSERT INTO profile_badges (profile_id, badge, soiree_id, space_id, emoji, title, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)`,
        )
        for (const [badge, emoji, title, fois] of lignes) {
          for (let i = 0; i < fois; i++) insert.run(profil, badge, `soiree-${i}`, espace, emoji, title, 1000 + i)
        }
      })
    ranger(etagere)
    await banc.redemarrer()
    const changer = (corps: object) =>
      ecrire(banc.url, '/api/joueur/moi', corps, aliceCookie, 'PUT').then(async r => ({ status: r.status, corps: (await r.json()) as any }))

    // Un titre : le nom d'un haut fait qu'il a gagné, et rien d'autre.
    assert.equal((await changer({ titre: 'hf:oracle' })).corps.profile.titre, 'hf:oracle')
    const refuse = await changer({ titre: 'hf:phenix' })
    assert.equal(refuse.status, 400)
    assert.match(refuse.corps.error, /titre se gagne d’abord/)

    // Une vitrine : un à trois hauts faits gagnés, coups du sort compris — c'est lui qui choisit.
    assert.deepEqual((await changer({ vitrine: ['hf:lanterne-rouge', 'hf:bavard'] })).corps.profile.vitrineChoisie, [
      'hf:lanterne-rouge',
      'hf:bavard',
    ])
    for (const vitrine of [['hf:phenix'], [], ['hf:oracle', 'hf:grand-chelem', 'hf:bavard', 'hf:lanterne-rouge'], 'hf:oracle']) {
      assert.equal((await changer({ vitrine })).status, 400, JSON.stringify(vitrine))
    }

    // Un quiz du jour commencé : la carte le dit en une ligne.
    assert.equal((await ecrire(banc.url, '/api/jour/commencer', {}, aliceCookie)).status, 200)
    const alice = await invite(banc.url, 'Alice', '🦊', { cookie: aliceCookie })
    const p = ((await (await carte(banc, alice.playerId)).json()) as any).profil
    assert.equal(p.titre, 'hf:oracle')
    assert.deepEqual(
      p.vitrine.map((b: any) => b.key),
      ['hf:lanterne-rouge', 'hf:bavard:2'],
      'dans son ordre, et Le Bavard à son plus haut palier',
    )
    assert.deepEqual(p.jour, { joues: 1, victoires: 0 })

    // Rendue à la carte : les plus durs, d'office — ni l'ombre, ni les prix.
    await changer({ vitrine: null })
    const auto = ((await (await carte(banc, alice.playerId)).json()) as any).profil
    assert.ok(!auto.vitrine.some((b: any) => b.key === 'hf:lanterne-rouge'))
    alice.socket.close()

    // Une soirée retirée emporte son haut fait : le titre tombe avec, sans rien réécrire.
    ecrireEnBase(banc, db => db.prepare(`DELETE FROM profile_badges WHERE badge = 'hf:oracle'`).run())
    await banc.redemarrer()
    const moi = ((await (await fetch(`${banc.url}/api/joueur/moi`, { headers: { Cookie: aliceCookie } })).json()) as any).profile
    assert.equal(moi.titre, null)
  }))

test('la carte dit par où il a eu chacun de ses légendaires — et rien du chemin d’un Divin', () =>
  avecBanc(async banc => {
    const aliceCookie = await inscrireProfil(banc.url, 'alice', 'Alice', '🦊')
    ecrireEnBase(banc, db => {
      const profil = (db.prepare('SELECT id FROM profiles WHERE login = ?').get('alice') as { id: string }).id
      const ranger = db.prepare(`INSERT INTO profile_badges (profile_id, badge, soiree_id, space_id, emoji, title, created_at) VALUES (?, ?, ?, '', '🎯', 'x', 1)`)
      for (const [badge, soiree] of [
        ['hf:phenix-du-jour', '#jour:2026-12-01'],
        ['cabinet:kraken', '#cabinet'],
        ['hf:lanterne-rouge', 'soiree-1'],
        ['cadeau:jormungandr', '#cadeau:1'],
        ['dv:seraphin', '#jour:2026-12-02'],
      ])
        ranger.run(profil, badge, soiree)
    })
    await banc.redemarrer()
    const attendues = { 'lg:phenix': ['hf:phenix-du-jour'], 'lg:kraken': ['cabinet:kraken'], 'lg:jormungandr': ['cadeau:jormungandr'] }
    const alice = await invite(banc.url, 'Alice', '🦊', { cookie: aliceCookie })
    const enSalle = ((await (await carte(banc, alice.playerId)).json()) as any).profil
    assert.deepEqual(enSalle.divins, ['dv:seraphin'])
    assert.deepEqual(enSalle.voies, attendues)
    assert.deepEqual(Object.keys(enSalle.voies).sort(), [...enSalle.legendaires].sort())
    // La même hors d'une soirée : sa propre carte.
    const sienne = ((await (await fetch(`${banc.url}/api/joueur/carte`, { headers: { Cookie: aliceCookie } })).json()) as any).profil
    assert.deepEqual(sienne.voies, attendues)
    alice.socket.close()
  }))
