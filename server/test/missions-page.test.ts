// Ce que la page sait de ses missions (`client/src/missions.ts`) : la ligne
// de l'accueil, leur feuille et la fin de chaque partie les lisent dans un
// même magasin — une lecture par page, partagée, puis celles qu'un geste
// demande. Un morceau de page qui s'y abonne après la réponse — entre son
// rendu et son effet — l'apprend quand même : sans ça, la ligne de l'accueil
// restait en chemin pour de bon, une fois sur trois au rendu, quand le code
// de l'accueil et la réponse arrivaient ensemble.
//
// Et la carte de la semaine (`CarteDesTampons`) cercle le bon jour : le 1er
// décembre 2026, un mardi, elle cerclait le mercredi.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import React from 'react'
import { jourAvant } from '../../shared/jour'
import { lundiDe, type MissionsDuJour } from '../../shared/missions'

// Le client compile son JSX pour un `React` global : posé avant tout import d'un composant.
Object.assign(globalThis, { React })

const VUE: MissionsDuJour = {
  jour: '2026-10-15',
  missions: [],
  trois: false,
  nouvelles: [],
  semaine: { lundi: '2026-10-12', tampons: [true, true, true, false, false, false, false] },
  coffres: [],
  minutesAvantMinuit: 600,
}

test('arrivées avant qu’un morceau de page s’y abonne, ses missions lui parviennent quand même — et une lecture ratée aussi', async () => {
  const fetchAvant = globalThis.fetch
  let reponse = (): Response => new Response(JSON.stringify({ error: 'Erreur serveur — réessaie dans un instant' }), { status: 500 })
  let demandes = 0
  globalThis.fetch = (async () => {
    demandes++
    return reponse()
  }) as typeof fetch
  try {
    const { abonnerAuxMissions, relireLesMissions } = await import(new URL('../../client/src/missions.ts', import.meta.url).href)
    // La première lecture échoue avant tout abonnement : qui s'abonne ensuite l'apprend, la ligne se retire au lieu d'attendre.
    await assert.rejects(relireLesMissions())
    const vues: unknown[] = []
    const desabonner = abonnerAuxMissions((m: unknown) => vues.push(m))
    assert.deepEqual(vues, ['perdu'])

    // La suivante réussit : l'abonné l'apprend, et qui s'abonne après aussi, sans rien redemander.
    reponse = () => new Response(JSON.stringify(VUE), { status: 200, headers: { 'Content-Type': 'application/json' } })
    await relireLesMissions()
    assert.deepEqual(vues, ['perdu', VUE])
    const tard: unknown[] = []
    const desabonnerTard = abonnerAuxMissions((m: unknown) => tard.push(m))
    assert.deepEqual(tard, [VUE], 'celles déjà lues lui arrivent à l’abonnement')
    assert.equal(demandes, 2)

    // Une relecture ratée ne retire pas ce qui se montrait ; désabonné, plus rien.
    reponse = () => new Response('{}', { status: 500 })
    await assert.rejects(relireLesMissions())
    assert.deepEqual(vues, ['perdu', VUE])
    desabonner()
    desabonnerTard()
    reponse = () => new Response(JSON.stringify(VUE), { status: 200 })
    await relireLesMissions()
    assert.deepEqual(vues, ['perdu', VUE])
    assert.deepEqual(tard, [VUE])

    // Deux morceaux qui demandent ensemble ne font qu'une lecture.
    const avant = demandes
    await Promise.all([relireLesMissions(), relireLesMissions()])
    assert.equal(demandes, avant + 1)
  } finally {
    globalThis.fetch = fetchAvant
  }
})

test('l’accueil d’un invité les demande avec la page et reçoit un refus ; connecté, sa ligne attend la relecture à sa place', async () => {
  // L'accueil demande ses missions à son ouverture, quel que soit le
  // visiteur (`DEPART.missions`). Le refus de l'invité ne doit pas retirer
  // la ligne qui paraît une fois connecté, pendant que la relecture vole :
  // elle se montrerait à sa réponse, et pousserait les gros boutons.
  const fetchAvant = globalThis.fetch
  let reponse = (): Response | Promise<Response> => new Response(JSON.stringify({ error: 'Connecte-toi à ton profil pour tes missions du jour' }), { status: 401 })
  globalThis.fetch = (async () => reponse()) as typeof fetch
  try {
    // Un magasin neuf : celui de l'épreuve d'avant a déjà lu les siennes.
    const { abonnerAuxMissions, relireLesMissions } = await import(new URL('../../client/src/missions.ts?invite', import.meta.url).href)
    await assert.rejects(relireLesMissions(), 'l’invité : un refus')
    // Connecté : la relecture part, et la ligne qui s'abonne pendant qu'elle vole attend, en chemin.
    let repondre!: (r: Response) => void
    reponse = () => new Promise<Response>(r => (repondre = r))
    const relecture = relireLesMissions()
    const vues: unknown[] = []
    const desabonner = abonnerAuxMissions((m: unknown) => vues.push(m))
    assert.deepEqual(vues, [], 'ni retirée ni remplie : en chemin')
    repondre(new Response(JSON.stringify(VUE), { status: 200 }))
    await relecture
    assert.deepEqual(vues, [VUE])
    desabonner()
  } finally {
    globalThis.fetch = fetchAvant
  }
})

test('la carte de la semaine cercle aujourd’hui, même quand sa semaine change de mois', async () => {
  // Le jour se plaçait par `Date.UTC` sur le texte des dates, sans retirer un
  // au mois : chacune lue un mois trop tard, l'écart se faussait de la
  // différence entre les longueurs de deux mois dès que la semaine en
  // enjambait deux — un jour d'avance de novembre à décembre, trois de
  // retard de janvier à février, et le dimanche plus rien de cerclé.
  const { CarteDesTampons } = await import(new URL('../../client/src/components/Missions.tsx', import.meta.url).href)
  const { renderToStaticMarkup } = await import('react-dom/server')
  const faux: string[] = []
  // Deux années entières : chaque passage d'un mois à l'autre, février bissextile ou non compris.
  for (let jour = '2027-12-31'; jour >= '2026-01-01'; jour = jourAvant(jour)) {
    const [a, m, j] = jour.split('-').map(Number)
    const attendu = (new Date(Date.UTC(a, m - 1, j)).getUTCDay() + 6) % 7
    const vue: MissionsDuJour = { ...VUE, jour, semaine: { lundi: lundiDe(jour), tampons: Array(7).fill(false) } }
    const html = renderToStaticMarkup(React.createElement(CarteDesTampons, { missions: vue, compacte: true }))
    const classes = [...html.matchAll(/<li class="([^"]*)"/g)].map(c => c[1].split(' '))
    assert.equal(classes.length, 7, 'un tampon par jour')
    const cercles = classes.flatMap((c, i) => (c.includes('tampon-aujourdhui') ? [i] : []))
    const aVenir = classes.flatMap((c, i) => (c.includes('tampon-a-venir') ? [i] : []))
    const aVenirAttendus = Array.from({ length: 6 - attendu }, (_, k) => attendu + 1 + k)
    if (cercles.join() !== String(attendu) || aVenir.join() !== aVenirAttendus.join()) faux.push(`${jour} : cerclé ${cercles.join() || 'aucun'} au lieu de ${attendu}`)
  }
  assert.deepEqual(faux, [])
})
