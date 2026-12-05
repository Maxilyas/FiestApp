// Les calques et les tenues de la loge (le 26 novembre 2026, la maquette
// `retours/2026-11-26/la-piece-avatar/` : « calques + tenues c'est le top »,
// puis « Je valide », le propriétaire). La pièce « Avatar » empilait une
// rangée de pastilles par réglage — chez une collectionneuse, ses avatars
// passaient 192 px sous le menu — : un rail de calques la remplace, une
// grille à la fois. Et ce qu'on règle calque par calque se garde : une tenue,
// c'est le look de sa carte — l'avatar et ses calques, le fond —, pas le
// palmarès — le titre et la vitrine le suivent. Les tenues sont des cartes :
// on glisse la carte de la loge, le cintre ouvre la liste.
//
// Le 5 décembre 2026, le retour du propriétaire : « le sceau ça garde le
// légendaire précédent […] par défaut il faudrait que ça sauvegarde
// automatiquement sur la tenue que l'on a de base. Si vraiment on veut
// sauvegarder avec une nouvelle tenue il faudrait cliquer […] là c'est pas du
// tout intuitif ce truc de tenue ». Une tenue était une photo : porter autre
// chose la quittait. Elle suit maintenant ce qu'il porte, « Nouvelle tenue »
// en garde une à part — et le calque « Sceau » se pose sur l'avatar de la
// carte, jamais sur le premier de ses scellés.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import React from 'react'
import { demarrer, ecrire, inscrireProfil, type Banc } from './banc'
import { AVATARS } from '../../shared/avatars'
import { meilleureFinition } from '../../shared/profil'
import { NOM_D_UNE_TENUE_MAX, TENUES_MAX, laTenuePortee, lireLesTenues, lireUnLook, memeLook, type LookDUneTenue, type TenueGardee } from '../../shared/tenues'
import { calqueDOuverture, calqueDeLEssai, calquesDe, calquesNeufs, essaiDeLaTenue, lookPorte, nomDUneTenue, sceauARegler, tenuesQuiSuivent } from '../../shared/loge'

Object.assign(globalThis, {
  React,
  window: { location: { pathname: '/profil', search: '', hash: '#avatar', origin: 'http://banc' } },
  location: { pathname: '/profil', search: '', hash: '#avatar', origin: 'http://banc' },
})

const source = (fichier: string) => readFileSync(new URL(`../../client/src/${fichier}`, import.meta.url), 'utf8')
async function rendu(fichier: string, composant: string, props: object): Promise<string> {
  const module = await import(new URL(`../../client/src/${fichier}.tsx`, import.meta.url).href)
  const { renderToStaticMarkup } = await import('react-dom/server')
  return renderToStaticMarkup(React.createElement(module[composant], props))
}

/** Ce que Léa porte : le Phénix éclaté, en Or, sa bordure d'or, son fond Nuit étoilée. */
const LEA = {
  id: 'p-lea',
  name: 'Léa',
  avatar: '🦊',
  legendaire: 'lg:phenix',
  finition: 'or',
  finitionChoisie: 'or',
  bordureChoisie: 'auto',
  motifChoisi: null,
  sceauMasque: false,
  fond: 'nuit',
  titre: null,
  vitrine: [],
  vitrineChoisie: null,
  theme: null,
  gerbe: null,
  niveau: 14,
  acquis: 10,
  requis: 100,
  ouvertes: ['mat', 'argent', 'or', 'holo'],
  legendaires: ['lg:phenix', 'lg:dragon'],
  divins: [],
  sentiers: {},
  hautsFaits: [],
  titresDates: [],
  eclats: ['lg:phenix'],
  eclatsEteints: [],
  matieres: { 'lg:phenix': ['jade'] },
  matieresPortees: {},
  scelles: ['lg:phenix'],
  bordures: [{ ligue: 'or', crans: 12 }],
  motifs: ['feuilles', 'jonc', 'nu', 'vagues'],
  fonds: ['nuit'],
  gerbes: ['confettis'],
  boutique: { confettis: { gagnes: 0, depenses: 0, solde: 0 }, possedes: ['velours', 'ivoire'], porte: null, jour: '2026-11-26' },
} as any

const LOOK: LookDUneTenue = { avatar: '🦊', legendaire: 'lg:phenix', finition: 'or', bordure: 'auto', motif: null, sceau: true, fond: 'nuit', eclat: { cle: 'lg:phenix', brille: true, matiere: null } }

test('les calques : chacun pour qui a de quoi le régler, et la loge s’ouvre sur celui qu’on demande, puis sur le neuf', () => {
  // L'avatar, la finition, la bordure pour tous ; la version dès un Éclat, le sceau dès un légendaire scellé.
  assert.deepEqual(calquesDe(LEA), ['avatar', 'version', 'finition', 'bordure', 'sceau'])
  assert.deepEqual(calquesDe({ eclats: [], scelles: [] }), ['avatar', 'finition', 'bordure'])
  // Le calque d'une pièce de l'essai : un motif se règle avec la bordure.
  assert.equal(calqueDeLEssai({ motif: 'vagues' }), 'bordure')
  assert.equal(calqueDeLEssai({ eclat: { cle: 'lg:phenix', brille: false } }), 'version')
  assert.equal(calqueDeLEssai({ finition: 'holo' }), 'finition')
  assert.equal(calqueDeLEssai({ sceau: false }), 'sceau')
  assert.equal(calqueDeLEssai({ legendaire: 'lg:dragon' }), 'avatar')
  assert.equal(calqueDeLEssai({ titre: 'hf:oracle' }), null)
  // Le neuf : une finition, une bordure — le reste se trouve dans la grille des avatars.
  assert.deepEqual([...calquesNeufs(['finition:holo', 'bordure:or:sertie', 'eclat:🦊', 'lg:dragon'])], ['finition', 'bordure', 'avatar'])
  // L'ouverture : le lien « Essayer » d'abord (un motif de la boutique ouvre « Bordure »), puis le premier calque neuf,
  // puis « Avatar » — on vient surtout changer d'avatar.
  assert.equal(calqueDOuverture({ motif: 'vagues' }, ['finition:holo'], calquesDe(LEA)), 'bordure')
  assert.equal(calqueDOuverture({}, ['bordure:or:sertie'], calquesDe(LEA)), 'bordure')
  assert.equal(calqueDOuverture({}, ['finition:holo', 'lg:dragon'], calquesDe(LEA)), 'avatar')
  assert.equal(calqueDOuverture({}, [], calquesDe(LEA)), 'avatar')
  // Une version demandée sans Éclat n'ouvre pas un calque qu'il n'a pas.
  assert.equal(calqueDOuverture({ eclat: { cle: '🦊', brille: false } }, [], ['avatar', 'finition', 'bordure']), 'avatar')
})

test('une tenue garde le look, pas le palmarès — et se lit de la base sans jamais casser', () => {
  // Ce qu'il porte : l'avatar et ses calques, le fond ; sa version du Phénix éclaté, rare.
  assert.deepEqual(lookPorte(LEA), LOOK)
  // En jade, la matière y est ; d'origine, la version aussi ; sans Éclat, rien.
  assert.deepEqual(lookPorte({ ...LEA, matieresPortees: { 'lg:phenix': 'jade' } }).eclat, { cle: 'lg:phenix', brille: true, matiere: 'jade' })
  assert.deepEqual(lookPorte({ ...LEA, eclatsEteints: ['lg:phenix'] }).eclat, { cle: 'lg:phenix', brille: false, matiere: null })
  assert.equal(lookPorte({ ...LEA, legendaire: 'lg:dragon' }).eclat, null)
  // Ni titre ni vitrine : ils le suivent d'une tenue à l'autre (« tu penses qu'il faut tout ou juste l'avatar qui change ? »).
  assert.deepEqual(Object.keys(LOOK).sort(), ['avatar', 'bordure', 'eclat', 'finition', 'fond', 'legendaire', 'motif', 'sceau'])
  // Son nom d'office : celui de son avatar.
  assert.equal(nomDUneTenue(LOOK), 'Le Phénix')
  assert.equal(nomDUneTenue({ ...LOOK, legendaire: null }), 'Ma tenue')
  assert.equal(nomDUneTenue({ ...LOOK, legendaire: 'cp:loup-louveteau' }), 'Le Loup')

  // Deux looks qui habillent la carte de même : sous un légendaire, l'emoji d'en dessous ne compte pas.
  assert.ok(memeLook(LOOK, { ...LOOK, avatar: '🐸' }))
  assert.ok(!memeLook(LOOK, { ...LOOK, fond: null }))
  assert.ok(!memeLook(LOOK, { ...LOOK, eclat: { cle: 'lg:phenix', brille: true, matiere: 'jade' } }))
  assert.ok(!memeLook({ ...LOOK, legendaire: null }, { ...LOOK, legendaire: null, avatar: '🐸' }))

  // La colonne `tenues` : du JSON. Illisible, rien ; une tenue sans sa forme se tait, la suivante se lit ; six au plus.
  const t = (i: number): TenueGardee => ({ id: `t${i}`, nom: `Tenue ${i}`, look: LOOK })
  assert.deepEqual(lireLesTenues(null), [])
  assert.deepEqual(lireLesTenues('pas du json'), [])
  assert.deepEqual(lireLesTenues(JSON.stringify({ id: 't1' })), [])
  assert.deepEqual(lireLesTenues(JSON.stringify([{ id: 't0', nom: 'Sans look' }, t(1)])), [t(1)])
  assert.equal(lireLesTenues(JSON.stringify(Array.from({ length: TENUES_MAX + 3 }, (_, i) => t(i)))).length, TENUES_MAX)
  assert.equal(lireLesTenues(JSON.stringify([{ ...t(1), nom: 'x'.repeat(40) }]))[0].nom.length, NOM_D_UNE_TENUE_MAX)
  // Un look à moitié écrit se complète d'office ; sans avatar, il n'y a pas de look.
  assert.deepEqual(lireUnLook({ avatar: '🦊' }), { avatar: '🦊', legendaire: null, finition: 'auto', bordure: 'auto', motif: null, sceau: true, fond: null, eclat: null })
  assert.equal(lireUnLook({ legendaire: 'lg:phenix' }), null)
})

test('la tenue qu’il porte se reconnaît — sa version d’un Éclat comprise — sans lire la cible de l’Éclat', () => {
  const tenues: TenueGardee[] = [
    { id: 'a', nom: 'Dragon', look: { ...LOOK, legendaire: 'lg:dragon', eclat: null } },
    { id: 'b', nom: 'Soirée', look: LOOK },
  ]
  assert.equal(laTenuePortee(tenues, LEA), 1)
  // Une pièce qui diffère : aucune — ni le fond, ni la version de l'Éclat, ni un calque.
  assert.equal(laTenuePortee(tenues, { ...LEA, fond: null }), -1)
  assert.equal(laTenuePortee(tenues, { ...LEA, eclatsEteints: ['lg:phenix'] }), -1)
  assert.equal(laTenuePortee(tenues, { ...LEA, motifChoisi: 'vagues' }), -1)
  assert.equal(laTenuePortee(tenues, { ...LEA, sceauMasque: true }), -1)
  assert.equal(laTenuePortee(tenues, { ...LEA, legendaire: 'lg:dragon' }), 0)
  // Taillé en jade et porté en jade : sa tenue en jade, pas celle en version rare.
  const jade = { ...LEA, matieresPortees: { 'lg:phenix': 'jade' } }
  assert.equal(laTenuePortee(tenues, jade), -1)
  assert.equal(laTenuePortee([...tenues, { id: 'c', nom: 'Jade', look: { ...LOOK, eclat: { cle: 'lg:phenix', brille: true, matiere: 'jade' } } }], jade), 2)
  // Deux tenues au même look : la dernière. Une nouvelle tenue naît de ce qu'il porte, et c'est elle qu'il porte alors —
  // la première ferait suivre celle qu'il voulait justement garder.
  assert.equal(laTenuePortee([...tenues, { id: 'c', nom: 'Copie', look: LOOK }], LEA), 2)
  assert.equal(laTenuePortee([{ id: 'c', nom: 'Copie', look: LOOK }, ...tenues], LEA), 2)
})

test('la tenue suit ce qu’il porte : son look, son nom d’office avec son avatar — jamais quand il porte déjà l’une des siennes', () => {
  const tenues: TenueGardee[] = [
    { id: 'a', nom: 'Le Phénix', look: LOOK },
    { id: 'b', nom: 'Soirée', look: { ...LOOK, fond: null } },
  ]
  const avant = JSON.stringify(tenues)
  // Il portait la première et passe au Dragon : elle prend ce qu'il porte, et son nom d'office suit son avatar — « Le
  // Phénix » sur un Dragon mentirait. L'autre ne bouge pas.
  const dragon = { ...LEA, legendaire: 'lg:dragon' }
  const suivies = tenuesQuiSuivent(tenues, 'a', dragon)
  assert.ok(suivies)
  assert.deepEqual(suivies[0], { id: 'a', nom: nomDUneTenue(lookPorte(dragon)), look: lookPorte(dragon) })
  assert.notEqual(suivies[0].nom, 'Le Phénix')
  assert.equal(suivies[1], tenues[1])
  assert.equal(laTenuePortee(suivies, dragon), 0, 'c’est elle qu’il porte, maintenant')
  // Un nom qu'il lui a donné reste : seul son look suit.
  const nommee = tenuesQuiSuivent(tenues, 'b', dragon)
  assert.deepEqual(nommee?.[1], { id: 'b', nom: 'Soirée', look: lookPorte(dragon) })
  assert.equal(nommee?.[0], tenues[0])
  // Un calque seul — la version d'origine de son Phénix — : la tenue le garde, son nom n'a pas à changer.
  const origine = { ...LEA, eclatsEteints: ['lg:phenix'] }
  assert.deepEqual(tenuesQuiSuivent(tenues, 'a', origine)?.[0], { id: 'a', nom: 'Le Phénix', look: { ...LOOK, eclat: { cle: 'lg:phenix', brille: false, matiere: null } } })
  // Ce qu'il porte est déjà l'une de ses tenues — celle-là, ou une autre qu'il vient de remettre — : rien à écrire, et
  // jamais deux fois la même par mégarde.
  assert.equal(tenuesQuiSuivent(tenues, 'a', LEA), null)
  assert.equal(tenuesQuiSuivent(tenues, 'b', LEA), null)
  assert.equal(tenuesQuiSuivent(tenues, 'a', { ...LEA, fond: null }), null)
  // Une tenue qui n'est plus à lui — retirée dans un autre onglet —, ou aucune : rien ne suit.
  assert.equal(tenuesQuiSuivent(tenues, 'partie', dragon), null)
  assert.equal(tenuesQuiSuivent([], 'a', dragon), null)
  // Rien n'est modifié sur place : le serveur écrit ce qui lui est rendu, ou rien.
  assert.equal(JSON.stringify(tenues), avant)
})

test('une tenue s’essaie pièce par pièce, et ce qui n’est plus à lui se tait : elle se porte sans', () => {
  // Le Dragon en Holo, sa bordure sans motif, le Fil nu, le sceau masqué, aucun fond.
  const dragon: LookDUneTenue = { avatar: '🦊', legendaire: 'lg:dragon', finition: 'holo', bordure: 'aucune', motif: 'nu', sceau: false, fond: null, eclat: null }
  assert.deepEqual(essaiDeLaTenue(dragon, LEA), { legendaire: 'lg:dragon', finition: 'holo', bordure: 'aucune', motif: 'nu', sceau: false, fond: null })
  // Ce qu'il porte déjà sort de l'essai : sa tenue d'aujourd'hui n'a rien à essayer.
  assert.deepEqual(essaiDeLaTenue(LOOK, LEA), {})
  // Un emoji ôte le légendaire ; l'Éclat se règle sur l'avatar montré.
  assert.deepEqual(essaiDeLaTenue({ ...LOOK, legendaire: null, avatar: '🐸', eclat: null }, LEA), { avatar: '🐸' })
  assert.deepEqual(essaiDeLaTenue({ ...LOOK, eclat: { cle: 'lg:phenix', brille: false, matiere: null } }, LEA), { eclat: { cle: 'lg:phenix', brille: false, matiere: null } })
  assert.deepEqual(essaiDeLaTenue({ ...LOOK, eclat: { cle: 'lg:phenix', brille: true, matiere: 'jade' } }, LEA), { eclat: { cle: 'lg:phenix', brille: true, matiere: 'jade' } })
  // Ce qu'il n'a plus : un légendaire repris, une finition au-dessus de son niveau, une ligue, un motif, un fond, une
  // matière jamais taillée — chacun se tait, le reste de la tenue se porte.
  const perdue: LookDUneTenue = { avatar: '🦊', legendaire: 'lg:kraken', finition: 'singularite', bordure: 'diamant', motif: 'cometes', sceau: true, fond: 'abysses', eclat: { cle: 'lg:phenix', brille: true, matiere: 'opale' } }
  assert.deepEqual(essaiDeLaTenue(perdue, LEA), {})
  assert.deepEqual(essaiDeLaTenue({ ...perdue, finition: 'argent' }, LEA), { finition: 'argent' })
})

test('les tenues au serveur : une de plus, de ce qu’il porte, la renommer, la retirer — six au plus, revues après un réveil', async () => {
  const banc: Banc = await demarrer()
  try {
    const lea = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')
    const tenues = (r: Response) => r.json().then((j: any) => ({ status: r.status, tenues: j.tenues as TenueGardee[], erreur: j.error as string | undefined }))
    const garder = (corps: object = {}) => ecrire(banc.url, '/api/joueur/tenues', corps, lea).then(tenues)
    const porter = (patch: object) => ecrire(banc.url, '/api/joueur/moi', patch, lea, 'PUT').then(r => assert.equal(r.status, 200))
    const moi = async () => ((await (await fetch(`${banc.url}/api/joueur/moi`, { headers: { Cookie: lea } })).json()) as any).profile

    // Sans profil : rien.
    assert.equal((await ecrire(banc.url, '/api/joueur/tenues', {})).status, 401)
    // Rien de gardé : la page le dit, une liste vide.
    assert.deepEqual((await moi()).tenues, [])

    // Ce qu'il porte, gardé sous le nom de son avatar — ce que la page envoie d'autre ne compte pas.
    const premiere = await garder({ look: { legendaire: 'lg:kraken' } })
    assert.equal(premiere.status, 200)
    assert.equal(premiere.tenues.length, 1)
    assert.deepEqual(premiere.tenues[0].look, { avatar: '🦊', legendaire: null, finition: 'auto', bordure: 'auto', motif: null, sceau: true, fond: null, eclat: null })
    assert.equal(premiere.tenues[0].nom, 'Ma tenue')
    // La même encore : une tenue de plus, sa copie — « Tu la gardes déjà » la refusait jusqu'au 5 décembre 2026, et
    // « Nouvelle tenue » n'avait rien à faire tant qu'on portait une tenue gardée. Sous son nom, ses espaces resserrés ;
    // c'est elle qu'il porte, la dernière au même look.
    const copie = await garder({ nom: '  La   grenouille  ' })
    assert.equal(copie.status, 200)
    assert.deepEqual(copie.tenues.map(t => t.nom), ['Ma tenue', 'La grenouille'])
    assert.deepEqual(copie.tenues[1].look, premiere.tenues[0].look)
    assert.notEqual(copie.tenues[1].id, premiere.tenues[0].id)
    const copiee = await moi()
    assert.equal(laTenuePortee(copiee.tenues, copiee), 1)

    // Ce qu'il change ensuite s'y garde, celle d'avant reste. Un nouveau venu n'a que le Mat : il l'épingle.
    await porter({ avatar: '🐸', finition: 'mat', tenue: true })
    // Il les voit avec son profil, et la tenue qu'il porte se reconnaît.
    const profil = await moi()
    const deux = { tenues: profil.tenues as TenueGardee[] }
    assert.deepEqual(deux.tenues.map(t => t.nom), ['Ma tenue', 'La grenouille'])
    assert.deepEqual(deux.tenues[0], premiere.tenues[0])
    assert.equal(deux.tenues[1].look.avatar, '🐸')
    assert.equal(deux.tenues[1].look.finition, 'mat')
    assert.equal(laTenuePortee(profil.tenues, profil), 1)

    // Renommer : un nom vide se refuse, une tenue partie aussi.
    const id = deux.tenues[0].id
    const renommer = (cle: string, nom: unknown) => ecrire(banc.url, `/api/joueur/tenues/${cle}`, { nom }, lea, 'PUT').then(tenues)
    assert.equal((await renommer(id, '   ')).erreur, 'Il faut un nom à ta tenue')
    assert.equal((await renommer('inconnue', 'Soirée')).erreur, 'Cette tenue n’existe plus')
    assert.deepEqual((await renommer(id, 'Soirée')).tenues.map(t => t.nom), ['Soirée', 'La grenouille'])

    // Six au plus : la septième se refuse. Porté sans dire de tenue — une page d'avant —, rien ne suit : chaque avatar
    // fait sa tenue.
    const autres = AVATARS.filter(a => a !== '🦊' && a !== '🐸')
    for (let i = 3; i <= TENUES_MAX; i++) {
      await porter({ avatar: autres[i] })
      assert.equal((await garder({ nom: `Tenue ${i}` })).status, 200)
    }
    assert.equal((await moi()).tenues.length, TENUES_MAX)
    await porter({ avatar: autres[0] })
    assert.equal((await garder()).erreur, `${TENUES_MAX} tenues au plus : retires-en une d’abord`)

    // Retirer : ce qu'il porte ne bouge pas ; une tenue partie se refuse.
    const retirer = (cle: string) => fetch(`${banc.url}/api/joueur/tenues/${cle}`, { method: 'DELETE', headers: { Cookie: lea, 'X-Requested-With': 'quizz' } }).then(tenues)
    const apres = await retirer(id)
    assert.equal(apres.tenues.length, TENUES_MAX - 1)
    assert.ok(!apres.tenues.some(t => t.id === id))
    assert.equal((await retirer(id)).erreur, 'Cette tenue n’existe plus')
    assert.equal((await moi()).avatar, autres[0])

    // Un réveil les relit de la base, telles quelles.
    await banc.redemarrer()
    assert.deepEqual((await moi()).tenues, apres.tenues)
  } finally {
    await banc.close()
  }
})

test('« Porter » fait suivre la tenue qu’il réglait — celle qu’il portait, ou celle que la loge montrait —, et aucune sans qu’on le dise', async () => {
  const banc: Banc = await demarrer()
  try {
    const lea = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')
    const garder = async (corps: object = {}) => ((await (await ecrire(banc.url, '/api/joueur/tenues', corps, lea)).json()) as { tenues: TenueGardee[] }).tenues
    // La réponse de « Porter » rend ses tenues avec son profil : la page les fond dans celui qu'elle tient.
    const porter = async (patch: object) => {
      const r = await ecrire(banc.url, '/api/joueur/moi', patch, lea, 'PUT')
      assert.equal(r.status, 200)
      return (await r.json()) as { profile: { avatar: string }; tenues: TenueGardee[] }
    }
    const moi = async () => ((await (await fetch(`${banc.url}/api/joueur/moi`, { headers: { Cookie: lea } })).json()) as any).profile
    const looks = (tenues: TenueGardee[]) => tenues.map(t => `${t.look.avatar} ${t.look.finition}`)
    const [singe, panda] = AVATARS.filter(a => a !== '🦊' && a !== '🐸')

    // Sans tenue, rien à faire suivre : porter autre chose n'en invente pas.
    assert.deepEqual((await porter({ avatar: '🐸', tenue: true })).tenues, [])
    await porter({ avatar: '🦊', tenue: true })

    // Sa tenue de base, puis il change d'avatar, d'où que ce soit (`true` : celle qu'il portait) : elle suit — « par
    // défaut il faudrait que ça sauvegarde automatiquement sur la tenue que l'on a de base » —, et c'est toujours elle
    // qu'il porte.
    const [base] = await garder()
    let r = await porter({ avatar: '🐸', tenue: true })
    assert.equal(r.profile.avatar, '🐸')
    assert.deepEqual(looks(r.tenues), ['🐸 auto'])
    assert.equal(r.tenues[0].id, base.id)
    let profil = await moi()
    assert.deepEqual(profil.tenues, r.tenues)
    assert.equal(laTenuePortee(profil.tenues, profil), 0)
    // Ce qui n'est pas du look — un thème — ne réécrit rien : la tenue qu'il porte reste la sienne.
    assert.deepEqual((await porter({ theme: 'ivoire', tenue: true })).tenues, r.tenues)

    // « Nouvelle tenue » : sa copie, qu'il porte ; ce qu'il change ensuite s'y garde, celle d'avant reste.
    const neuve = (await garder())[1]
    r = await porter({ finition: 'mat', tenue: true })
    assert.deepEqual(looks(r.tenues), ['🐸 auto', '🐸 mat'])

    // La loge montrait la première — glissée sur la carte — et il y change l'avatar : c'est elle qui suit, par son
    // identifiant, pas celle qu'il portait.
    r = await porter({ avatar: '🦊', finition: 'auto', tenue: base.id })
    assert.deepEqual(looks(r.tenues), ['🦊 auto', '🐸 mat'])
    assert.deepEqual(r.tenues.map(t => t.id), [base.id, neuve.id])
    // Remettre une tenue telle quelle ne réécrit rien ; se retrouver à porter une autre des siennes non plus, quelle que
    // soit celle qu'on nomme : pas deux fois la même par mégarde.
    assert.deepEqual(looks((await porter({ avatar: '🐸', finition: 'mat', tenue: neuve.id })).tenues), ['🦊 auto', '🐸 mat'])
    assert.deepEqual(looks((await porter({ avatar: '🦊', finition: 'auto', tenue: neuve.id })).tenues), ['🦊 auto', '🐸 mat'])
    profil = await moi()
    assert.equal(laTenuePortee(profil.tenues, profil), 0)

    // Aucune (`null` : une nouvelle tenue va naître, à part), une page d'avant (pas de champ), une tenue partie, n'importe
    // quoi : ce qu'il porte passe, ses tenues ne bougent pas.
    for (const tenue of [null, undefined, 'partie', 12, {}, false]) {
      r = await porter({ avatar: singe, ...(tenue !== undefined && { tenue }) })
      assert.equal(r.profile.avatar, singe)
      assert.deepEqual(looks(r.tenues), ['🦊 auto', '🐸 mat'], JSON.stringify(tenue))
      await porter({ avatar: '🦊' })
    }
    // Il ne porte plus aucune des siennes : `true` n'a rien à faire suivre, et n'en écrase aucune.
    await porter({ avatar: singe })
    assert.deepEqual(looks((await porter({ avatar: panda, tenue: true })).tenues), ['🦊 auto', '🐸 mat'])

    // Un refus n'écrit rien, tenue comprise : tout passe ou rien.
    const refus = await ecrire(banc.url, '/api/joueur/moi', { legendaire: 'lg:kraken', finition: 'mat', tenue: base.id }, lea, 'PUT')
    assert.equal(refus.status, 400)
    assert.deepEqual(looks((await moi()).tenues), ['🦊 auto', '🐸 mat'])

    // Un nom qu'il lui a donné reste quand elle suit ; relue après un réveil.
    await ecrire(banc.url, `/api/joueur/tenues/${base.id}`, { nom: 'Soirée' }, lea, 'PUT')
    await porter({ avatar: '🦊' })
    r = await porter({ avatar: panda, tenue: true })
    assert.deepEqual(r.tenues[0], { id: base.id, nom: 'Soirée', look: { ...base.look, avatar: panda } })
    await banc.redemarrer()
    assert.deepEqual((await moi()).tenues, r.tenues)
  } finally {
    await banc.close()
  }
})

test('sur la carte de la loge : la tranche des autres tenues, le cintre et un point chacune — et la loge les tient', async () => {
  const tenues: TenueGardee[] = [
    { id: 'a', nom: 'Soirée', look: LOOK },
    { id: 'b', nom: 'Dragon', look: { ...LOOK, legendaire: 'lg:dragon', eclat: null } },
    { id: 'c', nom: 'Renard', look: { ...LOOK, legendaire: null, eclat: null, fond: null } },
  ]
  // La tête légère (avant les panneaux) : la tranche derrière la carte, la portée en or et cerclée.
  const tete = await rendu('components/LogeTete', 'LogeEnChemin', { profil: { ...LEA, tenues }, piece: 'avatar', onPiece: () => {}, attente: null })
  assert.match(tete, /<div class="loge-collante loge-paquet"><div class="loge-carte carte-fond fond-nuit">/)
  assert.match(
    tete,
    /<button type="button" class="loge-tenues" aria-haspopup="dialog" aria-label="Mes tenues, 3 gardées"><span class="loge-tenues-pilule" aria-hidden="true"><svg[^>]*>.*?<\/svg><i class="loge-point montree portee"><\/i><i class="loge-point"><\/i><i class="loge-point"><\/i><\/span><\/button>/,
  )
  // Sans tenue : le cintre et son nom, sans tranche derrière la carte — seul dans son rond, il ne disait pas à quoi il
  // sert (le 26 novembre 2026). Une tenue gardée, ses points prennent la place du mot.
  const seul = await rendu('components/LogeTete', 'LogeEnChemin', { profil: { ...LEA, tenues: [] }, piece: 'avatar', onPiece: () => {}, attente: null })
  assert.match(seul, /<div class="loge-collante"><div class="loge-carte/)
  assert.match(seul, /aria-label="Mes tenues"><span class="loge-tenues-pilule" aria-hidden="true"><svg[^>]*>.*?<\/svg><span class="loge-tenues-mot">Tenues<\/span><\/span><\/button>/)
  assert.doesNotMatch(tete, /loge-tenues-mot/)
  // « Version rare » n'est plus sur la carte : son calque l'a reprise.
  assert.doesNotMatch(tete, /loge-version|Version rare/)

  // Une tenue gardée montrée : son nom à la place d'« Aperçu ».
  const carte = await rendu('components/LogeTete', 'CarteDeLaLoge', { vu: LEA, vitrine: [], apercu: true, tenueMontree: 'Dragon', paquet: { noms: ['Soirée', 'Dragon'], portee: 0, montree: 1 } })
  assert.match(carte, /<span class="loge-apercu loge-apercu-tenue"><svg[^>]*>.*?<\/svg>Dragon<\/span>/)
  assert.match(carte, /<i class="loge-point portee"><\/i><i class="loge-point montree"><\/i>/)

  // La loge : le doigt glisse la carte d'une tenue à l'autre, le cintre ouvre la liste ; une tenue montrée remplace le
  // look de l'essai et garde le reste (un titre, un thème).
  const LOGE = source('components/Loge.tsx')
  assert.match(LOGE, /paquet=\{\{ noms: tenues\.map\(t => t\.nom\), portee, montree, onCintre: \(\) => setListeOuverte\(true\), onGlisser: glisser \}\}/)
  assert.match(LOGE, /setEssai\(e => \(\{ \.\.\.sansLeLook\(e\), \.\.\.essaiDeLaTenue\(t\.look, profil\) \}\)\)/)
  // Toucher un calque ne la quitte plus (le 5 décembre 2026) : c'est elle qu'il règle. La carte montre la tenue glissée,
  // sinon celle qu'il porte, et « Porter » la fait suivre — retenue par son identifiant : un rang glisserait sur la
  // voisine quand une tenue s'en va, et c'est une autre que « Porter » réécrirait.
  const essayer = LOGE.slice(LOGE.indexOf('const essayer = (morceau: Essai) => {'), LOGE.indexOf('// ── Ses tenues ──'))
  assert.ok(essayer.length > 0)
  assert.doesNotMatch(essayer, /setTenueMontree/)
  assert.match(LOGE, /const \[tenueMontree, setTenueMontree\] = useState<string \| null>\(null\)/)
  assert.match(LOGE, /const glissee = tenueMontree === null \? -1 : tenues\.findIndex\(t => t\.id === tenueMontree\)\s*const montree = glissee >= 0 \? glissee : portee/)
  assert.match(LOGE, /setTenueMontree\(t\.id\)/)
  assert.match(LOGE, /const porter = \(\): Promise<boolean> => porterAvec\(tenues\[montree\]\?\.id \?\? null\)/)
  // D'où qu'il change ce qu'il porte — une fin de partie, la boutique —, sa tenue suit : la page le demande d'office
  // (`true`, celle qu'il portait), sauf si la loge nomme la sienne, ou aucune.
  assert.match(source('api.ts'), /JSON\.stringify\(\{ \.\.\.patch, tenue: patch\.tenue === undefined \? true : patch\.tenue \}\)/)
  // Ses tenues reviennent avec le profil : la page les fond dans celui qu'elle tient, sans rien redemander.
  assert.match(source('views/ProfilApp.tsx'), /const \{ profile, tenues \} = await api\.joueur\.enregistrer\(patch\)/)
  assert.match(source('views/ProfilApp.tsx'), /\.\.\.\(tenues && \{ tenues \}\)/)
  // « Nouvelle tenue » : l'essai en cours se porte d'abord, sans toucher à aucune de ses tenues (`null`) — c'est le geste
  // de qui veut garder celle d'avant —, puis la nouvelle naît de ce qu'il porte. Un second toucher parti pendant
  // l'aller-retour n'en fait pas deux : le serveur ne refuse plus un doublon.
  assert.match(
    LOGE,
    /const nouvelleTenue = async \(\) => \{\s*if \(busy \|\| enCreation\.current\) return\s*enCreation\.current = true\s*try \{\s*if \(await porterAvec\(null\)\) await tenir\(\(\) => api\.joueur\.garderUneTenue\(\)\)\s*\} finally \{\s*enCreation\.current = false\s*\}\s*\}/,
  )
  assert.match(LOGE, /<Icon name="plus" \/>\s*Nouvelle tenue\s*<\/button>/)
  assert.doesNotMatch(LOGE.replace(/\/\/.*|\/\*[\s\S]*?\*\//g, ''), /Garder ce que je porte/)
  // Le glissé : jamais à la souris, jamais hors de l'écran, et le clic qui le suit ne l'ouvre pas en grand.
  const TETE = source('components/LogeTete.tsx')
  assert.match(TETE, /e\.isPrimary && e\.pointerType !== 'mouse'/)
  assert.match(TETE, /Math\.max\(-SUIT_LE_DOIGT, Math\.min\(SUIT_LE_DOIGT, dx \* 0\.4\)\)/)
  assert.match(TETE, /if \(Date\.now\(\) - glisseLe\.current > CLIC_APRES_UN_GLISSE_MS\) return/)
  const CSS = source('styles.css')
  assert.match(CSS, /\.loge-carte \{ touch-action: pan-y pinch-zoom; \}/)
  assert.match(CSS, /@media \(prefers-reduced-motion: reduce\) \{\s*\.loge-carte-tenue \{ transform: none; \}/)
})

test('le rail dit ce que la carte porte : l’avatar dans sa version, la gemme pour la version, une pastille à la fois — et chaque finition sa teinte', async () => {
  // Le retour sur l'écran fini (le 26 novembre 2026) : « Avatar » et « Sceau » montraient le Phénix d'origine, orange,
  // sous le Phénix de glace de la carte — on croyait voir un autre avatar.
  const rail = (profil: object = {}, essai: object = {}, neufs: string[] = []) =>
    rendu('components/Apparence', 'RailDesCalques', { profil: { ...LEA, ...profil }, essai, calques: calquesDe({ ...LEA, ...profil }), actif: 'avatar', neufs: new Set(neufs), onChoisir: () => {} })
  const calque = (html: string, c: string) => html.split(`id="calque-${c}"`)[1].split('</button>')[0]
  const html = await rail()
  assert.match(calque(html, 'avatar'), /av-eclat/, 'l’avatar dans sa version rare, comme la carte')
  assert.match(calque(html, 'sceau'), /av-eclat/, 'le sceau sur le Phénix qu’il montre')
  // « Version » : la gemme de l'Éclat — l'avatar est déjà à côté. Rare, ses couleurs ; d'origine, grise ; taillée, sa matière.
  assert.match(calque(html, 'version'), /<i class="loge-gemme-eclat"><\/i>/)
  assert.match(calque(await rail({ eclatsEteints: ['lg:phenix'] }), 'version'), /<i class="loge-gemme-eclat d-origine"><\/i>/)
  assert.match(calque(await rail({ matieresPortees: { 'lg:phenix': 'jade' } }), 'version'), /<i class="loge-gemme-eclat av-matiere-jade"><\/i>/)
  // L'essai d'origine : l'avatar, le sceau et la gemme le suivent.
  const origine = await rail({}, { eclat: { cle: 'lg:phenix', brille: false, matiere: null } })
  assert.doesNotMatch(calque(origine, 'avatar'), /av-eclat/)
  assert.doesNotMatch(calque(origine, 'sceau'), /av-eclat/)
  assert.match(calque(origine, 'version'), /d-origine/)

  // Une pastille à la fois au coin d'un calque : le neuf d'abord, l'étincelle d'« Auto » une fois vu.
  assert.match(calque(html, 'bordure'), /class="calque-auto"/)
  const neuve = calque(await rail({}, {}, ['bordure']), 'bordure')
  assert.match(neuve, /class="loge-neuf"/)
  assert.doesNotMatch(neuve, /calque-auto/)

  // La grille du sceau : le Phénix dans sa version, comme le rail.
  const sceau = await rendu('components/Apparence', 'MonSceau', { profil: LEA, essai: {}, essayer: () => {}, busy: false })
  assert.equal([...sceau.matchAll(/av-eclat/g)].length, 2, 'Montré et Masqué, le Phénix rare')

  // Chaque finition sa teinte devant son nom : sur un avatar peint, Mat, Argent et Or se ressemblaient. « Auto », celle
  // de la plus belle.
  const finitions = await rendu('components/Apparence', 'MesFinitions', { profil: LEA, essai: {}, essayer: () => {}, busy: false })
  const noms = [...finitions.matchAll(/<span class="calque-nom" aria-hidden="true">(?:<i class="finition-teinte teinte-(\w+)"><\/i>)?([^<]+)<\/span>/g)].map(m => [m[1], m[2]])
  assert.deepEqual(noms, [
    [meilleureFinition(LEA.niveau), 'Auto'],
    ['mat', 'Mat'],
    ['argent', 'Argent'],
    ['or', 'Or'],
    ['holo', 'Holo'],
    [undefined, 'à gagner'],
  ])
  assert.match(source('styles.css'), /\.calque-nom \.finition-teinte \{ display: inline-block;/)
})

test('le calque « Sceau » se pose sur l’avatar de la carte, jamais sur un autre — éteint sur un avatar sans sceau', async () => {
  // Le retour du propriétaire du 5 décembre 2026 : « le sceau ça garde le légendaire précédent ». Le Phénix scellé, puis
  // le Dragon — porté, essayé, ou venu d'une tenue glissée —, qui n'a pas son sceau : le calque et sa grille montraient
  // encore le Phénix, le premier de ses scellés, à côté du Dragon de la carte.
  const rail = (profil: object = {}, essai: object = {}, actif = 'avatar') =>
    rendu('components/Apparence', 'RailDesCalques', { profil: { ...LEA, ...profil }, essai, calques: calquesDe({ ...LEA, ...profil }), actif, neufs: new Set(), onChoisir: () => {} })
  const calque = (html: string, c: string) => html.split(`id="calque-${c}"`)[1].split('</button>')[0]
  const grille = (profil: object = {}, essai: object = {}) => rendu('components/Apparence', 'MonSceau', { profil: { ...LEA, ...profil }, essai, essayer: () => {}, busy: false })

  // La règle : un sceau à régler, c'est un légendaire scellé sur la carte — rien d'autre.
  assert.ok(sceauARegler(LEA))
  assert.ok(!sceauARegler({ ...LEA, legendaire: 'lg:dragon' }))
  assert.ok(!sceauARegler({ ...LEA, legendaire: null }))
  assert.ok(!sceauARegler({ legendaire: 'lg:phenix' }), 'un serveur d’avant ne dit pas ses scellés')

  // Le Phénix scellé qu'il porte : le calque allumé, son étoile — masquée, le Phénix sans elle.
  const phenix = calque(await rail(), 'sceau')
  assert.match(phenix, /lg-phenix/)
  assert.match(phenix, /av-scelle/)
  assert.doesNotMatch(phenix, /eteint|aria-disabled/)
  const masque = calque(await rail({ sceauMasque: true }), 'sceau')
  assert.match(masque, /lg-phenix/)
  assert.doesNotMatch(masque, /av-scelle|eteint/)

  // Le Dragon sans sceau, porté ou seulement essayé : le calque montre le Dragon de la carte, éteint — plus de Phénix,
  // plus d'étoile. Il ne disparaît pas : le rail ne saute pas sous le doigt.
  for (const [profil, essai] of [
    [{ legendaire: 'lg:dragon' }, {}],
    [{}, { legendaire: 'lg:dragon' }],
  ] as const) {
    const dragon = calque(await rail(profil, essai), 'sceau')
    assert.match(dragon, /^[^>]*aria-disabled="true"[^>]*class="loge-calque[^"]* eteint"/)
    assert.match(dragon, /lg-dragon/)
    assert.doesNotMatch(dragon, /lg-phenix|av-scelle/)
    // Sa grille n'a rien à régler.
    assert.equal(await grille(profil, essai), '')
  }
  // Son emoji : pas de légendaire du tout dans le calque.
  const emoji = calque(await rail({}, { avatar: '🐸' }), 'sceau')
  assert.match(emoji, /eteint/)
  assert.match(emoji, /<span class="av-emoji">🐸<\/span>/)
  assert.doesNotMatch(emoji, /lg-|av-scelle/)
  assert.equal(await grille({}, { avatar: '🐸' }), '')
  // Le Phénix revenu à l'essai sur un Dragon porté : le calque se rallume, sa grille revient — sur le Phénix.
  assert.doesNotMatch(calque(await rail({ legendaire: 'lg:dragon' }, { legendaire: 'lg:phenix' }), 'sceau'), /eteint/)
  const revenue = await grille({ legendaire: 'lg:dragon' }, { legendaire: 'lg:phenix' })
  assert.equal([...revenue.matchAll(/lg-phenix /g)].length, 2, 'Montré et Masqué, le Phénix')
  assert.doesNotMatch(revenue, /lg-dragon/)

  // Le calque « Sceau » ouvert, puis un avatar sans sceau sur la carte : la pièce rend la grille des avatars, pas un
  // panneau vide sous un onglet éteint.
  const piece = (essai: object) =>
    rendu('components/Apparence', 'PieceDeLAvatar', { profil: LEA, essai, essayer: () => {}, busy: false, calque: 'sceau', onCalque: () => {} })
  const ouverte = await piece({})
  assert.match(calque(ouverte, 'sceau'), /^[^>]*aria-selected="true"/)
  assert.match(ouverte, /aria-label="Mon sceau"/)
  const sansSceau = await piece({ legendaire: 'lg:dragon' })
  assert.match(calque(sansSceau, 'avatar'), /^[^>]*aria-selected="true"/)
  assert.match(calque(sansSceau, 'sceau'), /^[^>]*aria-selected="false"/)
  assert.doesNotMatch(sansSceau, /aria-label="Mon sceau"/)
})
