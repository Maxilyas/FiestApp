// L'Invasion sur un vrai serveur (`core/invasion.ts`, `server/src/invasion.ts` ;
// les règles pures : `invasion-regles.test.ts`) : une saison programmée au QG,
// jouée par ses routes, l'horloge à la main — les assauts et leurs refus, la
// bonne réponse jamais avant la sienne (invariant 1), la carte qui bouge, un
// territoire libéré, la brèche d’un assaut réussi, la
// plaque de la saison close.
import { after, test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import Database from 'better-sqlite3'
import { ProfileStore } from '../src/auth/profiles'
import { createClient } from '@libsql/client'
import { CampagneStore } from '../src/core/campagne'
import { InvasionStore } from '../src/core/invasion'
import { THEMES, themesMontres } from '../../shared/themes'
import { compteDeLaCollection } from '../../shared/collection'
import { connexionAnimateur, demarrer, ecrire, inscrireProfil, type Banc } from './banc'
import { BaseDeLaCampagne, lireQuestionDeLaBase } from '../src/core/baseCampagne'
import { SOUS_THEMES } from '../../shared/etiquettes'
import type { Categorie } from '../../shared/categories'
import { SUJETS, sujetsDe } from '../../shared/sujets'
import { jourDe } from '../../shared/jour'
import { RANG_DES_TROIS } from '../../shared/missions'
import {
  CHANCE_DE_BRECHE,
  DEGATS,
  ASSAUT_REUSSI,
  ASSAUTS_DE_RENFORT,
  ASSAUTS_PAR_JOUR,
  OBJECTIF_PAR_TETE,
  EMPRISE_PAR_ANNEAU,
  PRIX_D_UN_ASSAUT,
  CLES_DU_BUTIN,
  TERRITOIRES,
  etatDeLaSaison,
  rangementDeLInvasion,
  categorieDuFront,
  frontDeCategorie,
  frontsDuJour,
  themesDuTirage,
  type AssautLu,
  type AssautVu,
  type BatailleDeDemain,
  type ChroniqueDeLaSaison,
  type EvenementVu,
  type HerosDeLaSaison,
  type PageDeLInvasionAuQg,
  type ReponseDAssautALaCarte,
  type VueDeLInvasion,
} from '../../shared/invasion'
import type { Niveau } from '../../shared/campagne'
import type { EtatDesSentiers } from '../../shared/sentiers'
import type { ProfilDAccueil } from '../../shared/profil'

// La brèche d'un assaut réussi est un tirage : tue partout ici, sans quoi un assaut sur trois doublerait ce que le suivant
// reprend ; `brechesTirees` la fait tomber, le temps d'un geste.
const tirageDuCode = CampagneStore.tirageDeBreche
CampagneStore.tirageDeBreche = () => false
async function brechesTirees<T>(oui: boolean, geste: () => Promise<T>): Promise<T> {
  const avant = CampagneStore.tirageDeBreche
  CampagneStore.tirageDeBreche = () => oui
  try {
    return await geste()
  } finally {
    CampagneStore.tirageDeBreche = avant
  }
}

const H = 3_600_000
// Le vendredi 18 décembre 2026 à midi, heure de Paris (UTC+1 l'hiver) : la veille de la saison de Noël.
const VEILLE = Date.UTC(2026, 11, 18, 11, 0)
/** Le jour `n` de la saison (1 = le 19 décembre), à `h` heures de Paris. */
const a = (n: number, h: number) => Date.UTC(2026, 11, 18, 23, 0) + (n - 1) * 24 * H + h * H

/**
 * Quarante questions par pays d'Europe de l'Ouest — sept, de quoi atteindre le premier palier du butin —, étiquetées comme
 * la base livrée ; et trois univers pour les batailles : Astérix, Harry Potter et Disney à seize questions de chaque
 * marche — de quoi tenir la réserve d'une bataille, douze, douze, douze et six (`RESERVE_D_UNE_BATAILLE`) —, Pokémon à
 * dix moyennes seulement, Star Wars à trente faciles et trente moyennes : ce qui tenait le mélange de la bataille
 * d'avant la charge, et ne tient plus son échelle. Une difficulté de 4 ou 5 ne se mesure pas en famille : les marches
 * difficile et experte ne bougent pas sous les réponses. Les univers ont
 * chacun leur catégorie et répondent en lettres : une difficulté de 1 à 3 part de la part mesurée sur sa famille — sa
 * catégorie et sa difficulté, ou, pour une réponse à chiffres, les nombres de toutes les catégories (`formeDeReponse`).
 * À chiffres et en Géographie comme les pays, les assauts de la veille déplaçaient les marches de Disney — toutes faciles,
 * ou toutes moyennes, selon ce que le tirage avait fait répondre : « pas assez de questions » au vote, une fois sur six.
 */
function baseDeLInvasion({ surprises = false } = {}): BaseDeLaCampagne {
  type Sujet = [string, number, (i: number) => number, Categorie]
  const sujets: Sujet[] = [
    ...['irlande', 'royaume-uni', 'espagne', 'pays-bas', 'italie', 'portugal', 'allemagne'].map((pays): Sujet => [pays, 40, i => [1, 2, 3][i % 3], 'Géographie']),
    ['asterix', 64, i => [1, 3, 4, 5][i % 4], 'Arts & lettres'],
    ['harry-potter', 64, i => [1, 3, 4, 5][i % 4], 'Cinéma & séries'],
    ['disney', 64, i => [1, 3, 4, 5][i % 4], 'Musique'],
    ['pokemon', 35, i => (i < 10 ? 3 : 1), 'Jeux & pop culture'],
    ['star-wars', 60, i => (i % 2 ? 3 : 1), 'Sciences'],
    // Les thèmes du tirage du jour, soixante-douze questions chacun — vingt-quatre faciles, vingt-quatre moyennes,
    // douze difficiles, douze expertes : de quoi tenir un assaut de l'anneau 1, et une bataille tirée au sort — ;
    // seulement ceux qu'une étiquette suffit à nommer — une époque se lit à sa date —, filtrés plus bas.
    ...(surprises ? themesDuTirage(4).filter(cle => !['asterix', 'harry-potter', 'disney', 'pokemon', 'star-wars'].includes(cle)).map((cle): Sujet => [cle, 72, i => [1, 1, 3, 3, 4, 5][i % 6], 'Culture générale']) : []),
  ]
  const questions = sujets.flatMap(([pays, combien, difficulte, categorie], p) =>
    Array.from({ length: combien }, (_, i) => {
      const n = p * 100 + i
      const marque = categorie === 'Géographie' ? String(n) : [...String(n)].map(c => 'abcdefghij'[Number(c)]).join('')
      const autres = ['A', 'B', 'C', 'D', 'E', 'F'].map(l => `Autre ${l}${marque}`)
      const lu = lireQuestionDeLaBase({
        // Huit caractères, comme toute question de la base.
        id: `inv${String(n).padStart(5, '0')}`,
        texte: `Question d'essai ${n} sur ce pays : laquelle est la bonne ?`,
        reponses: [`Bonne ${marque}`, ...autres.slice(0, 3)],
        bonne: 0,
        anecdote: null,
        categorie,
        sousTheme: SOUS_THEMES[categorie][0].cle,
        etiquettes: [pays],
        difficulte: difficulte(i),
        ageMin: 10,
        date: null,
        entites: [],
        portee: 'monde',
        valeur: null,
        leurres: autres,
        dureeDeVie: 'stable',
        explication: '',
        source: null,
        confiance: 3,
        aRelire: [],
      })
      if ('refus' in lu) {
        // Un thème du tirage que son étiquette ne nomme pas (une époque, un thème de sous-thèmes) n'entre pas.
        if (categorie === 'Culture générale') return []
        throw new Error(`baseDeLInvasion : ${lu.refus}`)
      }
      return [lu.question]
    }).flat(),
  )
  return new BaseDeLaCampagne(questions.filter(q => q.meta.categorie !== 'Culture générale' || sujetsDe(q.meta).includes(q.meta.etiquettes[0])))
}

/**
 * Un thème qui n'est pas un front de ce territoire se refuse. L'identifiant d'une saison d'essai est tiré au hasard, ses
 * fronts du jour avec lui : une fois sur quatre-vingt-dix, le thème y est justement tiré, et il n'y a rien à refuser —
 * la CI a rougi ainsi le 23 décembre 2026.
 */
async function refuseLeTheme(banc: Banc, cookie: string, cle: string, theme: string): Promise<void> {
  const vue = (await lire<VueDeLInvasion>(banc, '/api/campagne/invasion', cookie)).corps
  if (territoireDe(vue, cle).duJour.includes(theme) && !(vue.bataille?.territoire === cle && vue.bataille.sujet === theme)) return
  const r = await poster<{ error: string }>(banc, '/api/campagne/invasion/assaut', { territoire: cle, front: theme }, cookie)
  assert.match(r.corps.error, /pas proposé ici aujourd’hui/, `${theme}, ${cle}`)
}

async function lire<T>(banc: Banc, chemin: string, cookie: string): Promise<{ status: number; corps: T }> {
  const r = await fetch(`${banc.url}${chemin}`, { headers: { Cookie: cookie } })
  return { status: r.status, corps: (await r.json()) as T }
}

async function poster<T>(banc: Banc, chemin: string, corps: unknown, cookie: string, methode = 'POST'): Promise<{ status: number; corps: T }> {
  const r = await ecrire(banc.url, chemin, corps, cookie, methode)
  return { status: r.status, corps: (await r.json()) as T }
}

/** Joue un assaut jusqu'au bout, juste à chaque question sauf celles de `fautes` ; rend ce qu'il a retiré au barème. */
async function jouer(banc: Banc, cookie: string, depart: AssautVu, fautes: number[] = []): Promise<{ derniere: ReponseDAssautALaCarte; base: number }> {
  let assaut = depart
  let derniere: ReponseDAssautALaCarte | null = null
  let base = 0
  while (!assaut.finie) {
    const q = assaut.question!
    // Invariant 1 : rien de la question ne dit la bonne réponse avant la sienne.
    assert.equal('bonne' in q, false)
    const juste = q.reponses.findIndex(r => r.startsWith('Bonne'))
    const choix = fautes.includes(q.index) ? (juste + 1) % q.reponses.length : juste
    const r = await poster<ReponseDAssautALaCarte>(banc, `/api/campagne/invasion/assaut/${assaut.id}/reponse`, { index: q.index, choix }, cookie)
    assert.equal(r.status, 200, JSON.stringify(r.corps))
    assert.equal(r.corps.bonne, juste)
    // Le détail de ce qu'il a repris n'arrive qu'à sa fin — et pas du tout pour un assaut sans une bonne réponse, qui
    // n'a rien repris : la fin le tait (`FinDeLAssaut`) ; le territoire, à chaque réponse.
    assert.equal(!!r.corps.detail, r.corps.assaut.finie && r.corps.assaut.justes > 0)
    assert.equal(r.corps.territoire?.cle, depart.territoire)
    if (r.corps.juste) base += DEGATS[q.niveau as Niveau]
    derniere = r.corps
    assaut = r.corps.assaut
  }
  return { derniere: derniere!, base }
}

const territoireDe = (vue: VueDeLInvasion, cle: string) => vue.territoires.find(t => t.cle === cle)!

test('une saison de l’Invasion, de sa programmation à sa plaque', async () => {
  const horloge = { t: VEILLE }
  // L'horloge avance d'une milliseconde à chaque lecture : figée, toutes les réponses tombaient au même instant, la carte
  // les départageait par l'identifiant de leur assaut, tiré au hasard — et le dernier coup sur l'Irlande allait à Léa une
  // fois sur deux.
  const banc = await demarrer({ baseDeLaCampagne: baseDeLInvasion(), horlogeDuJour: () => ++horloge.t })
  try {
    const admin = await connexionAnimateur(banc.url)
    const lea = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')
    const nina = await inscrireProfil(banc.url, 'nina', 'Nina', '🐼')
    const ben = await inscrireProfil(banc.url, 'ben', 'Ben', '🐻')

    // Sans profil, rien ; sans saison, une carte vide et pas d'assaut.
    assert.equal((await fetch(`${banc.url}/api/campagne/invasion`)).status, 401)
    const vide = await lire<VueDeLInvasion>(banc, '/api/campagne/invasion', lea)
    assert.equal(vide.status, 200)
    assert.equal(vide.corps.saison, null)
    // La vue porte l'heure du serveur : la page dit « encore 31 h » sans lire celle du téléphone (invariant 6).
    assert.ok(vide.corps.maintenant > VEILLE && vide.corps.maintenant < VEILLE + 60_000, String(vide.corps.maintenant - VEILLE))
    // Hors saison, pas d'épingle de l'Invasion sur l'accueil — ni son point d'or.
    const enVue = async (cookie: string) => (await lire<{ profile: ProfilDAccueil }>(banc, '/api/joueur/moi?accueil', cookie)).corps.profile.invasion
    const pointDe = async (cookie: string) => (await enVue(cookie))?.point
    assert.equal(await enVue(lea), undefined)
    const tropTot = await poster<{ error: string }>(banc, '/api/campagne/invasion/assaut', { territoire: 'irlande', front: 'irlande' }, lea)
    assert.equal(tropTot.status, 400)
    assert.match(tropTot.corps.error, /pas commencé/)

    // Le QG programme la saison de Noël, l'Europe à trente d'emprise ; une autre sur ces jours, ou un jour passé, se refuse.
    const page = await poster<PageDeLInvasionAuQg>(banc, '/api/admin/invasion', { jour: '2026-12-19', jours: 16, emprise: { 1: 30 } }, admin)
    assert.equal(page.status, 200, JSON.stringify(page.corps))
    assert.equal(page.corps.saisons.length, 1)
    assert.equal(page.corps.saisons[0].etat, 'a-venir')
    assert.equal(page.corps.saisons[0].emprise[1], 30)
    assert.equal((await poster(banc, '/api/admin/invasion', { jour: '2026-12-25', jours: 3 }, admin)).status, 400, 'deux saisons ne se chevauchent pas')
    assert.equal((await poster(banc, '/api/admin/invasion', { jour: '2026-12-17', jours: 3 }, admin)).status, 400, 'un jour passé')
    assert.equal((await lire(banc, '/api/admin/invasion', lea)).status, 401, 'le QG n’est pas à un joueur')

    // Programmée, elle reste une surprise jusqu'à sa première minute : rien ne la dit (`saisonEnVue`).
    const avant = await lire<VueDeLInvasion>(banc, '/api/campagne/invasion', lea)
    assert.equal(avant.corps.ouverte, false)
    assert.equal(avant.corps.saison, null)
    assert.equal(await enVue(lea), undefined)

    // Le premier jour : l'Europe proche au front.
    horloge.t = a(1, 10)
    const jour1 = (await lire<VueDeLInvasion>(banc, '/api/campagne/invasion', lea)).corps
    assert.equal(jour1.ouverte, true)
    assert.deepEqual({ jour: jour1.saison!.jour, sur: jour1.saison!.sur }, { jour: 1, sur: 16 })
    assert.deepEqual(jour1.territoires.filter(t => t.auFront).map(t => t.cle).sort(), ['espagne', 'irlande', 'italie', 'pays-bas', 'royaume-uni'])
    assert.equal(territoireDe(jour1, 'irlande').emprise, 30)
    assert.equal(await pointDe(lea), true, 'la saison tourne, ses trois assauts l’attendent')

    // Un territoire qui n'est pas au front, un front qui n'est pas le sien — un autre pays, que le tirage ne prend jamais — : refusés.
    assert.match((await poster<{ error: string }>(banc, '/api/campagne/invasion/assaut', { territoire: 'canada', front: 'canada' }, lea)).corps.error, /pas encore au front/)
    assert.match((await poster<{ error: string }>(banc, '/api/campagne/invasion/assaut', { territoire: 'royaume-uni', front: 'irlande' }, lea)).corps.error, /pas proposé ici aujourd’hui/)

    // Léa mène un assaut sur l'Irlande, une faute : la barre baisse à chaque bonne réponse.
    const depart = await poster<AssautVu>(banc, '/api/campagne/invasion/assaut', { territoire: 'irlande', front: 'irlande' }, lea)
    assert.equal(depart.status, 200, JSON.stringify(depart.corps))
    assert.equal(depart.corps.total, 10)
    const { derniere, base } = await jouer(banc, lea, depart.corps, [4])
    assert.equal(derniere.assaut.reussi, true)
    assert.equal(derniere.territoire?.emprise, Math.ceil(30 - base - ASSAUT_REUSSI))
    const apres = (await lire<VueDeLInvasion>(banc, '/api/campagne/invasion', lea)).corps
    assert.equal(apres.sesAssauts, 1)
    assert.deepEqual(apres.assautsDuJour, { faits: 1, parJour: 3, renfort: false, achetes: 0, prix: PRIX_D_UN_ASSAUT })

    // Un deuxième assaut laissé en route en refuse un autre ; repris sur son front, il se finit.
    const deux = await poster<AssautVu>(banc, '/api/campagne/invasion/assaut', { territoire: 'royaume-uni', front: 'royaume-uni' }, lea)
    assert.equal(deux.status, 200)
    assert.match((await poster<{ error: string }>(banc, '/api/campagne/invasion/assaut', { territoire: 'espagne', front: 'espagne' }, lea)).corps.error, /t’attend sur Royaume-Uni/)
    const repris = await poster<AssautVu>(banc, '/api/campagne/invasion/assaut', { territoire: 'royaume-uni', front: 'royaume-uni' }, lea)
    assert.equal(repris.corps.id, deux.corps.id)
    await jouer(banc, lea, repris.corps)
    const trois = await poster<AssautVu>(banc, '/api/campagne/invasion/assaut', { territoire: 'espagne', front: 'espagne' }, lea)
    await jouer(banc, lea, trois.corps, [0, 1, 2, 3, 5])
    // Trois par jour de Paris : le quatrième attend minuit.
    assert.match((await poster<{ error: string }>(banc, '/api/campagne/invasion/assaut', { territoire: 'italie', front: 'italie' }, lea)).corps.error, /reviennent à minuit/)
    assert.equal(await pointDe(lea), false, 'ses assauts du jour faits, le point s’éteint — l’épingle reste')
    assert.equal(await pointDe(nina), true, 'Nina, qui n’a rien joué, a les siens')

    // Nina finit l'Irlande : libre, son nom sur la carte, et l'Atlantique s'ouvre.
    const sien = await poster<AssautVu>(banc, '/api/campagne/invasion/assaut', { territoire: 'irlande', front: 'irlande' }, nina)
    await jouer(banc, nina, sien.corps)
    const liberee = (await lire<VueDeLInvasion>(banc, '/api/campagne/invasion', nina)).corps
    const irlande = territoireDe(liberee, 'irlande')
    assert.equal(irlande.emprise, 0)
    assert.equal(irlande.libere?.dernier?.prenom, 'Nina')
    // Un joueur nommé porte son avatar, comme partout (`un-seul-avatar.test.ts`).
    assert.equal(irlande.libere?.dernier?.avatar, '🐼')
    assert.equal(irlande.libere?.par, 2)
    assert.equal(territoireDe(liberee, 'canada').auFront, true)
    assert.equal(liberee.liberes, 1)
    assert.match((await poster<{ error: string }>(banc, '/api/campagne/invasion/assaut', { territoire: 'irlande', front: 'irlande' }, nina)).corps.error, /déjà libre/)

    // Son tableau d'honneur : Léa y a repris le plus — ses bonnes réponses et son assaut réussi —, Nina le reste ; « leurs
    // noms restent sur la carte » se promettait sans qu'un seul n'y reste.
    assert.deepEqual(
      irlande.honneurs.map(h => ({ qui: h.resistant.prenom, repris: h.repris, rang: h.rang })),
      [
        { qui: 'Léa', repris: base + ASSAUT_REUSSI, rang: 1 },
        { qui: 'Nina', repris: 30 - base - ASSAUT_REUSSI, rang: 2 },
      ],
    )
    assert.equal(irlande.contributeurs, 2)
    assert.equal(irlande.honneurs[0].resistant.avatar, '🦊', 'chacun y porte son avatar')
    assert.deepEqual(irlande.sienne, { repris: 30 - base - ASSAUT_REUSSI, rang: 2 }, 'sa part à lui, et son rang')
    assert.equal(liberee.moi, irlande.honneurs[1].resistant.id, 'la page allume sa ligne')
    assert.equal(territoireDe(liberee, 'canada').sienne, null, 'rien repris là-bas')

    // Masquée du classement par l'administrateur, Léa n'y prend plus de place pour les autres — Nina passe première —, et
    // s'y voit encore elle-même, comme dans toute liste de joueurs.
    const idDeLea = irlande.honneurs[0].resistant.id
    assert.equal((await poster(banc, '/api/admin/jour/masquer', { profileId: idDeLea }, admin)).status, 200)
    const sansElle = territoireDe((await lire<VueDeLInvasion>(banc, '/api/campagne/invasion', nina)).corps, 'irlande')
    assert.deepEqual(sansElle.honneurs.map(h => ({ qui: h.resistant.prenom, rang: h.rang })), [{ qui: 'Nina', rang: 1 }])
    assert.equal(sansElle.contributeurs, 2, 'elle compte encore parmi ceux qui y ont porté leurs coups')
    const pourElle = territoireDe((await lire<VueDeLInvasion>(banc, '/api/campagne/invasion', lea)).corps, 'irlande')
    assert.deepEqual(pourElle.honneurs.map(h => h.resistant.prenom), ['Léa', 'Nina'])
    assert.equal((await poster(banc, '/api/admin/jour/masquer', { profileId: idDeLea, masque: false }, admin)).status, 200)

    // Ben n'est maître de rien : depuis le 22 décembre 2026, un assaut réussi sur trois ouvre une brèche, qui que ce soit.
    // La route de l'appel du Général n'existe plus (le 13 décembre 2026).
    const base1 = new Database(banc.quizDbUrl.replace(/^file:/, ''))
    const idDeBen = String((base1.prepare('SELECT id FROM profiles WHERE login = ?').get('ben') as { id: string }).id)
    base1.close()
    assert.equal('general' in (await lire<VueDeLInvasion>(banc, '/api/campagne/invasion', ben)).corps, false)
    assert.equal((await poster(banc, '/api/campagne/invasion/appel', { territoires: ['espagne'] }, ben)).status, 404)

    // Raté, il n'ouvre rien, même au bon tirage ; réussi au mauvais, rien non plus ; réussi au bon, sa brèche, et sa fin le dit.
    const sonAssaut = await poster<AssautVu>(banc, '/api/campagne/invasion/assaut', { territoire: 'pays-bas', front: 'pays-bas' }, ben)
    const finDeBen = await brechesTirees(true, () => jouer(banc, ben, sonAssaut.corps))
    assert.equal(finDeBen.derniere.assaut.breche, true)
    const breche = territoireDe((await lire<VueDeLInvasion>(banc, '/api/campagne/invasion', ben)).corps, 'pays-bas')
    assert.deepEqual(breche.breches.map(b => ({ front: b.front, par: b.par?.prenom })), [{ front: 'pays-bas', par: 'Ben' }])

    // Le lendemain : trois assauts de nouveau.
    horloge.t = a(2, 9)
    const jour2 = (await lire<VueDeLInvasion>(banc, '/api/campagne/invasion', lea)).corps
    assert.deepEqual(jour2.assautsDuJour, { faits: 0, parJour: 3, renfort: false, achetes: 0, prix: PRIX_D_UN_ASSAUT })

    // Au QG, la saison en cours ; après sa fin, la plaque, pour tous.
    const qg = (await lire<PageDeLInvasionAuQg>(banc, '/api/admin/invasion', admin)).corps
    assert.equal(qg.saisons[0].etat, 'en-cours')
    assert.equal(qg.saisons[0].liberes, 1)
    assert.equal(qg.saisons[0].resistants, 3)
    assert.equal(qg.saisons[0].assauts, 5)
    assert.equal((await poster(banc, `/api/admin/invasion/${qg.saisons[0].id}`, undefined, admin, 'DELETE')).status, 400, 'commencée, elle va au bout')

    // Une seconde Léa sous le même renard repousse l'Espagne, où la première a joué hier : arrivée après elle dans la
    // saison, c'est elle qui porte la marque (invariant 17), et la même partout où la page la nomme.
    const autreLea = await inscrireProfil(banc.url, 'lea2', 'Léa', '🦊')
    const sonEspagne = await poster<AssautVu>(banc, '/api/campagne/invasion/assaut', { territoire: 'espagne', front: 'espagne' }, autreLea)
    // Une seule bonne réponse : l'Espagne doit tenir, la plaque d'après n'en compte qu'un de libre.
    await jouer(banc, autreLea, sonEspagne.corps, [0, 1, 2, 3, 4, 5, 6, 7, 8])
    const espagne = territoireDe((await lire<VueDeLInvasion>(banc, '/api/campagne/invasion', nina)).corps, 'espagne')
    assert.deepEqual(espagne.honneurs.map(h => h.resistant.prenom).sort(), ['Léa', 'Léa (2)'])
    assert.equal(espagne.honneurs.find(h => h.resistant.prenom === 'Léa')?.resistant.id, idDeLea, 'la première arrivée garde son prénom nu')

    // La chronique : chaque fait d'armes, ses résistants nommés, du plus récent au plus ancien.
    const chronique = (await lire<ChroniqueDeLaSaison>(banc, '/api/campagne/invasion/chronique', nina)).corps
    assert.ok(
      chronique.evenements.every((e, i, t) => i === 0 || t[i - 1].le >= e.le),
      'du plus récent au plus ancien',
    )
    const fait = <S extends EvenementVu['sorte']>(sorte: S) => chronique.evenements.find((e): e is Extract<EvenementVu, { sorte: S }> => e.sorte === sorte)
    assert.deepEqual(fait('liberation') && { ou: fait('liberation')!.territoire, qui: fait('liberation')!.qui.prenom }, { ou: 'irlande', qui: 'Nina' })
    assert.deepEqual(fait('breche') && { ou: fait('breche')!.territoire, qui: fait('breche')!.qui.prenom }, { ou: 'pays-bas', qui: 'Ben' })
    assert.ok(fait('coup-du-jour'), 'le plus gros assaut de chaque jour')
    assert.equal(chronique.moi, irlande.honneurs[1].resistant.id)

    // Les héros : sa part de l'effort de guerre, et chaque catégorie à son rang partagé.
    const heros = (await lire<HerosDeLaSaison>(banc, '/api/campagne/invasion/heros', lea)).corps
    assert.equal(heros.resistants, 4, 'Léa, Nina, Ben, et l’autre Léa')
    assert.equal(heros.aDesAmis, false)
    assert.deepEqual(heros.part && { assauts: heros.part.assauts, coups: heros.part.coups, jours: heros.part.jours }, { assauts: 3, coups: 0, jours: 1 })
    assert.ok(heros.part!.territoires.includes('irlande'))
    const categorie = (cle: string) => heros.categories.find(c => c.cle === cle)!
    assert.deepEqual(
      categorie('liberateur').tous.map(l => [l.resistant.prenom, l.valeur, l.rang]),
      [['Nina', 1, 1]],
      'un seul coup de grâce : celui de Nina',
    )
    assert.equal(categorie('liberateur').moi, null, 'rien pour Léa dans une catégorie où elle n’a rien')
    assert.deepEqual(
      categorie('eclaireur').tous.map(l => l.resistant.prenom),
      ['Ben'],
    )
    // Au Fidèle, tous ex æquo à un jour : le même rang, et la liste dans l'ordre des noms affichés.
    assert.deepEqual(
      categorie('fidele').tous.map(l => l.rang),
      [1, 1, 1, 1],
    )
    assert.equal(categorie('belier').moi?.rang, categorie('belier').tous.find(l => l.resistant.id === idDeLea)?.rang)
    // Ce que la page ne nomme pas se compte (le 10 décembre 2026 : « si par exemple il y a 20 personnes ») — la catégorie
    // entière, parmi tous et parmi ses amis, lui compris —, et lui, tel que sa ligne le montre au bout d'une catégorie.
    // `derniers` : ceux qui partagent la place du dernier montré — au Fidèle, les quatre à un jour.
    assert.deepEqual(categorie('fidele').combien, { tous: 4, amis: 1, derniers: { tous: 4, amis: 1 } })
    assert.deepEqual(categorie('liberateur').combien, { tous: 1, amis: 0, derniers: { tous: 1, amis: 0 } })
    assert.equal(heros.toi?.id, idDeLea)

    // Close, elle se montre encore trois jours : la carte figée, sa plaque. Plus un assaut.
    horloge.t = a(17, 10)
    const close = (await lire<VueDeLInvasion>(banc, '/api/campagne/invasion', nina)).corps
    assert.equal(close.ouverte, false)
    assert.equal(close.saison?.id, qg.saisons[0].id)
    assert.equal(territoireDe(close, 'irlande').libere?.dernier?.prenom, 'Nina', 'la carte figée dit encore qui a libéré quoi')
    assert.deepEqual(close.plaque && { liberes: close.plaque.liberes, dernier: close.plaque.dernier }, { liberes: 1, dernier: 'irlande' })
    // Sa plaque nomme ses héros (le propriétaire, le 7 décembre 2026) : les trois premiers de chaque catégorie, à leur rang
    // partagé, ceux du vaisseau-mère, et le merci à tous. Une catégorie où personne n'a rien — l'Escouade — n'a pas de ligne.
    const plaque = close.plaque!
    assert.equal(plaque.resistants, 4)
    assert.deepEqual(plaque.heros.map(h => h.cle), ['belier', 'liberateur', 'eclaireur', 'fidele'])
    const surLaPlaque = (cle: string) => plaque.heros.find(h => h.cle === cle)!
    assert.deepEqual(
      surLaPlaque('belier').lignes.map(l => [l.resistant.id, l.valeur, l.rang]),
      categorie('belier').tous.slice(0, 3).map(l => [l.resistant.id, l.valeur, l.rang]),
      'les trois premiers Béliers, comme à l’onglet des héros',
    )
    assert.deepEqual(surLaPlaque('liberateur').lignes.map(l => [l.resistant.prenom, l.rang]), [['Nina', 1]])
    assert.deepEqual([surLaPlaque('fidele').lignes.map(l => l.rang), surLaPlaque('fidele').exAequo], [[1, 1, 1], 1], 'quatre ex æquo : trois nommés, « et un autre »')
    assert.deepEqual([plaque.ouvertPar, plaque.tombePar], [null, null], 'le vaisseau-mère ne s’est pas ouvert')
    // Masqué, Ben n'y prend plus de place pour les autres — l'Éclaireur reste sans personne —, et s'y voit lui-même.
    assert.equal((await poster(banc, '/api/admin/jour/masquer', { profileId: idDeBen }, admin)).status, 200)
    const sansLui = (await lire<VueDeLInvasion>(banc, '/api/campagne/invasion', nina)).corps.plaque!
    assert.equal(sansLui.heros.find(h => h.cle === 'eclaireur'), undefined)
    assert.equal(sansLui.resistants, 4, 'il compte encore parmi ceux qu’elle remercie')
    const pourLui = (await lire<VueDeLInvasion>(banc, '/api/campagne/invasion', ben)).corps.plaque!
    assert.deepEqual(pourLui.heros.find(h => h.cle === 'eclaireur')?.lignes.map(l => l.resistant.prenom), ['Ben'])
    assert.equal((await poster(banc, '/api/admin/jour/masquer', { profileId: idDeBen, masque: false }, admin)).status, 200)
    assert.match((await poster<{ error: string }>(banc, '/api/campagne/invasion/assaut', { territoire: 'italie', front: 'italie' }, nina)).corps.error, /saison est finie/)
    assert.equal((await lire<PageDeLInvasionAuQg>(banc, '/api/admin/invasion', admin)).corps.saisons[0].etat, 'close')
  } finally {
    await banc.close()
  }
})

// Le propriétaire, le 6 décembre 2026 : « Est-ce que j'ai moyen de lancer depuis le QG quand je veux pour pouvoir le
// tester en preprod ? » — une saison se lance à l'instant, et s'arrête.
test('le QG lance une saison à l’instant, puis l’arrête : l’essai de la préproduction', async () => {
  // Le vendredi 18 décembre 2026 à 15 h, heure de Paris.
  const horloge = { t: Date.UTC(2026, 11, 18, 14, 0) }
  const banc = await demarrer({ baseDeLaCampagne: baseDeLInvasion(), horlogeDuJour: () => ++horloge.t })
  try {
    const admin = await connexionAnimateur(banc.url)
    const lea = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')
    // Sans « maintenant », pas aujourd'hui ; « maintenant », aujourd'hui seulement.
    assert.match((await poster<{ error: string }>(banc, '/api/admin/invasion', { jour: '2026-12-18', jours: 1 }, admin)).corps.error, /au plus tôt demain/)
    assert.match((await poster<{ error: string }>(banc, '/api/admin/invasion', { jour: '2026-12-19', jours: 1, maintenant: true }, admin)).corps.error, /commence aujourd’hui/)
    const lancee = await poster<PageDeLInvasionAuQg>(banc, '/api/admin/invasion', { jour: '2026-12-18', jours: 1, maintenant: true, emprise: { 1: 30 } }, admin)
    assert.equal(lancee.status, 200, JSON.stringify(lancee.corps))
    const saison = lancee.corps.saisons[0]
    assert.equal(saison.etat, 'en-cours')

    // Elle tourne déjà : Léa mène son assaut.
    const vue = (await lire<VueDeLInvasion>(banc, '/api/campagne/invasion', lea)).corps
    assert.equal(vue.ouverte, true)
    assert.deepEqual({ jour: vue.saison!.jour, sur: vue.saison!.sur }, { jour: 1, sur: 1 })
    const depart = await poster<AssautVu>(banc, '/api/campagne/invasion/assaut', { territoire: 'irlande', front: 'irlande' }, lea)
    assert.equal(depart.status, 200, JSON.stringify(depart.corps))
    await jouer(banc, lea, depart.corps)
    assert.ok(territoireDe((await lire<VueDeLInvasion>(banc, '/api/campagne/invasion', lea)).corps, 'irlande').emprise < 30)

    // Commencée, elle ne se retire plus ; elle s'arrête. Rien ne la rouvre.
    assert.equal((await poster(banc, `/api/admin/invasion/${saison.id}`, undefined, admin, 'DELETE')).status, 400)
    const arretee = await poster<PageDeLInvasionAuQg>(banc, `/api/admin/invasion/${saison.id}/arret`, undefined, admin)
    assert.equal(arretee.status, 200, JSON.stringify(arretee.corps))
    assert.equal(arretee.corps.saisons[0].etat, 'close')
    assert.equal(arretee.corps.saisons[0].assauts, 1)
    assert.match((await poster<{ error: string }>(banc, `/api/admin/invasion/${saison.id}/arret`, undefined, admin)).corps.error, /déjà close/)
    assert.equal((await poster(banc, '/api/admin/invasion/inconnue/arret', undefined, admin)).status, 404)
    assert.equal((await poster(banc, `/api/admin/invasion/${saison.id}/arret`, undefined, lea)).status, 401, 'le QG n’est pas à un joueur')

    // Close : plus d'assaut, sa carte et sa plaque pour tous, et la place libre pour la vraie saison, dès demain.
    const apres = (await lire<VueDeLInvasion>(banc, '/api/campagne/invasion', lea)).corps
    assert.equal(apres.saison?.id, saison.id)
    assert.equal(apres.ouverte, false)
    assert.equal(apres.plaque?.liberes, 0)
    assert.match((await poster<{ error: string }>(banc, '/api/campagne/invasion/assaut', { territoire: 'irlande', front: 'irlande' }, lea)).corps.error, /saison est finie/)
    assert.equal((await poster(banc, '/api/admin/invasion', { jour: '2026-12-19', jours: 16 }, admin)).status, 200)
    // Une saison à venir ne s'arrête pas : elle se retire.
    const avenir = (await lire<PageDeLInvasionAuQg>(banc, '/api/admin/invasion', admin)).corps.saisons.find(s => s.etat === 'a-venir')!
    assert.match((await poster<{ error: string }>(banc, `/api/admin/invasion/${avenir.id}/arret`, undefined, admin)).corps.error, /retire-la plutôt/)
  } finally {
    await banc.close()
  }
})

// Le butin atteint va à qui a aidé — cinq assauts dans la saison —, une fois, sous la saison ; jamais à qui n'en a mené
// qu'un. Une voie rangée, qui n'est pas un trophée (`CLES_DU_BUTIN`, le préfixe `invasion:`).
test('le butin atteint se range chez qui a aidé, une fois, et chez personne d’autre', async () => {
  const horloge = { t: VEILLE }
  const banc = await demarrer({ baseDeLaCampagne: baseDeLInvasion(), horlogeDuJour: () => ++horloge.t })
  try {
    const admin = await connexionAnimateur(banc.url)
    const lea = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')
    const nina = await inscrireProfil(banc.url, 'nina', 'Nina', '🐼')
    const ben = await inscrireProfil(banc.url, 'ben', 'Ben', '🐻')
    // L'Europe à cinq d'emprise : un assaut juste libère son territoire.
    assert.equal((await poster(banc, '/api/admin/invasion', { jour: '2026-12-19', jours: 16, emprise: { 1: 5 } }, admin)).status, 200)
    const mener = async (cookie: string, cle: string, rate = false) => {
      const depart = await poster<AssautVu>(banc, '/api/campagne/invasion/assaut', { territoire: cle, front: cle }, cookie)
      assert.equal(depart.status, 200, JSON.stringify(depart.corps))
      await jouer(banc, cookie, depart.corps, rate ? [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] : [])
    }
    // Le premier jour : Léa rate trois assauts, Nina en libère trois, Ben en libère un.
    horloge.t = a(1, 10)
    for (const cle of ['irlande', 'royaume-uni', 'espagne']) await mener(lea, cle, true)
    for (const cle of ['espagne', 'pays-bas', 'italie']) await mener(nina, cle)
    await mener(ben, 'irlande')
    // Le lendemain : Léa libère le Royaume-Uni, puis rate le Portugal — son cinquième, elle a aidé ; Nina libère le
    // Portugal, puis l'Allemagne, la septième : le fond tombe, à son cinquième assaut.
    horloge.t = a(2, 10)
    await mener(lea, 'royaume-uni')
    await mener(lea, 'portugal', true)
    await mener(nina, 'portugal')
    await mener(nina, 'allemagne')
    const vue = (await lire<VueDeLInvasion>(banc, '/api/campagne/invasion', lea)).corps
    assert.equal(vue.liberes, 7)
    assert.ok(vue.butin.find(b => b.objet === 'fond')?.le, 'le fond est atteint')
    assert.equal(vue.aAide, true)

    // La distribution passe en fond : on relit la base jusqu'à elle.
    const base = new Database(banc.quizDbUrl.replace(/^file:/, ''), { readonly: true })
    const idDe = (login: string) => String((base.prepare('SELECT id FROM profiles WHERE login = ?').get(login) as { id: string }).id)
    const rangees = (login: string) =>
      base.prepare('SELECT badge, soiree_id FROM profile_badges WHERE profile_id = ? AND badge LIKE ?').all(idDe(login), 'invasion:%') as { badge: string; soiree_id: string }[]
    for (let essai = 0; essai < 100 && (rangees('lea').length === 0 || rangees('nina').length === 0); essai++) await new Promise(r => setTimeout(r, 20))
    const saison = (await lire<PageDeLInvasionAuQg>(banc, '/api/admin/invasion', admin)).corps.saisons[0].id
    assert.deepEqual(rangees('lea'), [{ badge: CLES_DU_BUTIN.fond, soiree_id: rangementDeLInvasion(saison) }])
    assert.deepEqual(rangees('nina'), [{ badge: CLES_DU_BUTIN.fond, soiree_id: rangementDeLInvasion(saison) }])
    assert.deepEqual(rangees('ben'), [], 'un seul assaut : pas de butin')
    // Relu, rien ne se range deux fois ; et ce n'est pas un trophée : l'étagère ne le montre pas.
    await lire(banc, '/api/campagne/invasion', nina)
    await new Promise(r => setTimeout(r, 100))
    assert.equal(rangees('nina').length, 1)
    base.close()
    const moi = (await lire<{ profile: { hautsFaits?: { key: string }[] } }>(banc, '/api/joueur/moi', nina)).corps
    assert.ok(!(moi.profile.hautsFaits ?? []).some(h => h.key.startsWith('invasion:')), 'une voie rangée n’est pas un trophée')
  } finally {
    await banc.close()
  }
})

// Le thème du butin, au magasin des profils : tant que sa ligne n'est pas rangée chez lui, il n'existe pas — ni à
// porter, ni pour sa plaque, ni au fil des jours, ni à l'achat, ni dans le compte de sa collection ; rangée, il se
// porte et se compte.
const dossiers: string[] = []
after(() => {
  for (const d of dossiers) rmSync(d, { recursive: true, force: true })
})

test('le thème du butin n’existe pas pour qui ne l’a pas, et se porte une fois rangé', async () => {
  const d = mkdtempSync(path.join(tmpdir(), 'quizz-invasion-signal-'))
  dossiers.push(d)
  const profils = new ProfileStore(`file:${path.join(d, 'profils.db')}`)
  await profils.init()
  try {
    const { profile } = await profils.register({ login: 'lea', password: 'motdepasse1', name: 'Léa', avatar: '🦊' })
    const id = profile.id
    const jour = '2026-12-25'
    const detail = async () => {
      const p = (await profils.byId(id))!
      return { ...(await profils.toDetail(p)), boutique: await profils.boutiqueDe(p, jour) }
    }
    const compte = async () => compteDeLaCollection((await detail()) as never).familles.find(f => f.famille === 'style')!.parties.find(p => p.partie === 'themes')!

    // Sans sa ligne : ni règle ni nom dans les refus, et rien dans la collection.
    await assert.rejects(profils.update(id, { theme: 'lesignal' }), (e: Error) => e.message === 'Ce thème n’existe pas')
    await assert.rejects(profils.update(id, { plaque: 'lesignal' }), (e: Error) => e.message === 'Ce thème n’existe pas')
    await assert.rejects(profils.update(id, { rotation: { themes: ['ivoire', 'lesignal'], fetes: false } }), (e: Error) => e.message === 'Ce thème n’existe pas')
    await assert.rejects(profils.acheterTheme(id, 'lesignal', jour), (e: Error) => e.message === 'Ce thème n’existe pas')
    let dd = await detail()
    assert.ok(!dd.boutique.possedes.includes('lesignal'))
    assert.ok(!themesMontres(dd.boutique.possedes, dd.puitsMontre).some(t => t.invasion))
    const sans = (await compte()).total
    assert.equal(sans, themesMontres([], dd.puitsMontre).length)
    assert.ok(sans < THEMES.length)

    // Sa ligne rangée — ce que l'Invasion fait au deuxième palier de son butin : il est à lui, se porte et se compte.
    await profils.ranger(id, '#invasion:essai', ['invasion:signal'])
    dd = await detail()
    assert.ok(dd.boutique.possedes.includes('lesignal'))
    assert.equal((await compte()).total, sans + 1)
    await profils.update(id, { theme: 'lesignal' })
    assert.equal((await profils.byId(id))!.theme, 'lesignal')
    await profils.update(id, { plaque: 'lesignal' })
    await assert.rejects(profils.acheterTheme(id, 'lesignal', jour), /déjà à toi/)
  } finally {
    profils.close()
  }
})

// Le propriétaire, le 6 décembre 2026 : « que l'onglet "L'Invasion" ne soit pas visible pour permettre la surprise […] et
// surtout de pouvoir le faire disparaître lorsqu'il n'y a pas d'invasion », puis « Onglet qui apparaît et annonce sur
// l'accueil […] laisser même 3 jours c'est bien pour la fin d'une saison » — et un tutoriel à la première visite. Depuis le
// 7 décembre 2026, une page à elle et son épingle sur l'accueil : la page des sentiers n'en dit plus rien.
test('l’épingle de l’Invasion ne se montre que dans ses jours, et l’accueil l’annonce jusqu’au tutoriel', async () => {
  const horloge = { t: VEILLE }
  const banc = await demarrer({ baseDeLaCampagne: baseDeLInvasion(), horlogeDuJour: () => ++horloge.t })
  try {
    const admin = await connexionAnimateur(banc.url)
    const lea = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')
    const accueil = async () => (await lire<{ profile: ProfilDAccueil }>(banc, '/api/joueur/moi?accueil', lea)).corps.profile.invasion
    const sentiers = async () => (await lire<EtatDesSentiers>(banc, '/api/campagne/sentiers', lea)).corps
    const vue = async () => (await lire<VueDeLInvasion>(banc, '/api/campagne/invasion', lea)).corps
    const voir = () => poster<{ ok: true }>(banc, '/api/campagne/invasion/tutoriel', undefined, lea)

    // Sans saison, ni épingle ni annonce ; une saison programmée non plus : c'est une surprise.
    assert.equal(await accueil(), undefined)
    await poster(banc, '/api/admin/invasion', { jour: '2026-12-19', jours: 16 }, admin)
    assert.equal(await accueil(), undefined, 'la veille, l’accueil ne dit rien')
    assert.equal((await vue()).saison, null)
    // Voir le tutoriel hors de ses jours ne retient rien.
    assert.equal((await voir()).status, 200)

    // La saison ouvre : l'épingle paraît, et son point d'or — de mémoire, sans un aller-retour de plus (`pointDeMemoire`).
    horloge.t = a(1, 10)
    const premier = await accueil()
    assert.equal(premier?.ouverte, true)
    assert.equal(premier?.tutorielVu, false)
    assert.equal(premier?.point, true, 'trois assauts l’attendent')
    assert.equal((await vue()).tutorielVu, false)
    assert.equal((await accueil())?.point, true, 'la carte lue, la mémoire le dit encore')
    // La page des sentiers n'en dit plus rien : l'Invasion a la sienne.
    assert.equal('invasion' in (await sentiers()), false)

    // Le tutoriel vu : l'annonce s'efface, la carte ne le rouvre plus — sur tous ses appareils, et après un réveil.
    assert.equal((await fetch(`${banc.url}/api/campagne/invasion/tutoriel`, { method: 'POST', headers: { 'X-Requested-With': 'quizz' } })).status, 401)
    assert.equal((await voir()).status, 200)
    assert.equal((await voir()).status, 200, 'une seconde fois, rien de plus')
    assert.equal((await accueil())?.tutorielVu, true)
    assert.equal((await vue()).tutorielVu, true)
    await banc.redemarrer()
    assert.equal((await vue()).tutorielVu, true, 'retenu en base')

    // Close, l'épingle reste trois jours : la carte figée, sans point ni annonce de début.
    horloge.t = a(17, 10)
    const finie = await accueil()
    assert.equal(finie?.ouverte, false)
    assert.equal(finie?.point, false)
    assert.equal((await vue()).saison !== null, true)
    // Trois jours après sa fin — elle finit à minuit le 4 janvier —, plus rien.
    horloge.t = a(19, 23)
    assert.ok(await accueil(), 'le troisième jour, encore')
    horloge.t = a(20, 1)
    assert.equal(await accueil(), undefined)
    assert.equal((await vue()).saison, null)
    // Sa chronique et ses héros non plus : hors de ses jours, l'Invasion n'existe pas.
    assert.equal((await lire(banc, '/api/campagne/invasion/chronique', lea)).status, 404)
    assert.equal((await lire(banc, '/api/campagne/invasion/heros', lea)).status, 404)

    // La saison suivante se raconte de nouveau : le tutoriel vu l'était pour l'autre.
    await poster(banc, '/api/admin/invasion', { jour: '2027-01-10', jours: 3 }, admin)
    horloge.t = Date.UTC(2027, 0, 10, 9, 0)
    assert.equal((await accueil())?.tutorielVu, false)
    assert.equal((await vue()).tutorielVu, false)
  } finally {
    await banc.close()
  }
})

// Le renfort et l'assaut acheté (le choix du propriétaire du 12 décembre 2026, `retours/2026-12-12/`) : ses trois
// missions du jour faites, un quatrième assaut ce jour-là ; puis, plus rien de gratuit, un assaut à 200 confettis, acheté
// en le lançant — l'achat et le départ d'un même lot, sous le verrou des achats, jamais hors d'une saison ouverte.
test('le renfort des trois missions et l’assaut acheté : un de plus par jour au tampon, puis au prix, jamais sans l’autre', async () => {
  // Le vendredi 18 décembre 2026 à 15 h, heure de Paris : la saison part à l'instant, pour deux jours.
  const horloge = { t: Date.UTC(2026, 11, 18, 14, 0) }
  const banc = await demarrer({ baseDeLaCampagne: baseDeLInvasion(), horlogeDuJour: () => ++horloge.t })
  try {
    const admin = await connexionAnimateur(banc.url)
    const lea = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')
    const tom = await inscrireProfil(banc.url, 'tom', 'Tom', '🐻')
    const base = () => new Database(banc.quizDbUrl.replace(/^file:/, ''))
    const idDe = (login: string) => {
      const db = base()
      try {
        return String((db.prepare('SELECT id FROM profiles WHERE login = ?').get(login) as { id: string }).id)
      } finally {
        db.close()
      }
    }
    const [deLea, deTom] = [idDe('lea'), idDe('tom')]
    const achetes = (qui: string) => {
      const db = base()
      try {
        return db.prepare('SELECT prix, saison, created_at FROM profile_assauts WHERE profile_id = ? ORDER BY created_at').all(qui) as { prix: number; saison: string; created_at: number }[]
      } finally {
        db.close()
      }
    }
    const tamponDu = (qui: string, jour: string) => {
      const db = base()
      try {
        db.prepare("INSERT INTO profile_missions (profile_id, jour, rang, mission, tiree_le, faite_le) VALUES (?, ?, ?, '{}', ?, ?)").run(qui, jour, RANG_DES_TROIS, horloge.t, horloge.t)
      } finally {
        db.close()
      }
    }
    const vue = async (cookie: string) => (await lire<VueDeLInvasion>(banc, '/api/campagne/invasion', cookie)).corps
    const lancer = (cookie: string, territoire: string, achat?: boolean) =>
      poster<AssautVu & { error?: string }>(banc, '/api/campagne/invasion/assaut', { territoire, front: territoire, ...(achat !== undefined && { achat }) }, cookie)
    /** Un assaut lancé et joué de travers d'un bout à l'autre : aucune bonne réponse, aucun confetti — les soldes se comptent à l'unité. */
    const mener = async (cookie: string, territoire: string, achat?: boolean) => {
      const r = await lancer(cookie, territoire, achat)
      assert.equal(r.status, 200, JSON.stringify(r.corps))
      await jouer(banc, cookie, r.corps, [...Array(10).keys()])
      return r.corps
    }

    // Des confettis offerts par la vraie route : 500 à Léa, 350 à Tom — de quoi un achat, pas deux.
    assert.equal((await poster(banc, `/api/admin/profils/${deLea}/confettis`, { confettis: 500 }, admin)).status, 200)
    assert.equal((await poster(banc, `/api/admin/profils/${deTom}/confettis`, { confettis: 350 }, admin)).status, 200)

    // Hors saison, rien ne s'achète — et sans profil, rien du tout.
    assert.match((await lancer(lea, 'irlande', true)).corps.error!, /pas commencé/)
    assert.equal((await fetch(`${banc.url}/api/campagne/invasion/assaut`, { method: 'POST', headers: { 'X-Requested-With': 'quizz', 'Content-Type': 'application/json' }, body: JSON.stringify({ territoire: 'irlande', front: 'irlande', achat: true }) })).status, 401)
    assert.deepEqual(achetes(deLea), [])

    const lancee = await poster<PageDeLInvasionAuQg>(banc, '/api/admin/invasion', { jour: '2026-12-18', jours: 2, maintenant: true, emprise: { 1: 5000 } }, admin)
    assert.equal(lancee.status, 200, JSON.stringify(lancee.corps))
    const saison = lancee.corps.saisons[0]

    // Ses trois assauts du jour, sans tampon : le quatrième attend minuit.
    const ouverte = await vue(lea)
    assert.deepEqual(ouverte.assautsDuJour, { faits: 0, parJour: ASSAUTS_PAR_JOUR, renfort: false, achetes: 0, prix: PRIX_D_UN_ASSAUT })
    for (const t of ['irlande', 'royaume-uni', 'espagne']) await mener(lea, t)
    assert.match((await lancer(lea, 'italie')).corps.error!, /reviennent à minuit/)
    // Le tampon d'hier ne vaut pas aujourd'hui.
    tamponDu(deLea, '2026-12-17')
    assert.match((await lancer(lea, 'italie')).corps.error!, /reviennent à minuit/)
    const sansRenfort = await vue(lea)
    assert.equal(sansRenfort.assautsDuJour.renfort, false)
    assert.equal(sansRenfort.assautsDuJour.parJour, ASSAUTS_PAR_JOUR)
    // Plus rien de gratuit : la fiche lit son solde, pour dire ce qui manque plutôt qu'un geste éteint.
    assert.equal(typeof sansRenfort.assautsDuJour.solde, 'number')
    const enVue = async () => (await lire<{ profile: ProfilDAccueil }>(banc, '/api/joueur/moi?accueil', lea)).corps.profile.invasion
    assert.equal((await enVue())?.point, false, 'ses trois faits, sans renfort, le point s’éteint')

    // Ses trois missions d'aujourd'hui faites : le renfort, un de plus ce jour-là — et le point d'or se rallume.
    tamponDu(deLea, '2026-12-18')
    const avecRenfort = await vue(lea)
    assert.deepEqual(avecRenfort.assautsDuJour, { faits: 3, parJour: ASSAUTS_PAR_JOUR + ASSAUTS_DE_RENFORT, renfort: true, achetes: 0, prix: PRIX_D_UN_ASSAUT })
    assert.equal((await enVue())?.point, true)
    // Le renfort encore là, un achat se refuse — et ne dépense rien.
    assert.match((await lancer(lea, 'italie', true)).corps.error!, /reste un assaut du jour/)
    assert.deepEqual(achetes(deLea), [])
    await mener(lea, 'italie')
    assert.match((await lancer(lea, 'pays-bas')).corps.error!, /reviennent à minuit/, 'un seul renfort par jour')

    // La base qui tombe en écrivant l'assaut : l'achat tombe avec lui — jamais un achat sans son assaut.
    const solde = (await vue(lea)).assautsDuJour.solde!
    assert.ok(solde >= PRIX_D_UN_ASSAUT, String(solde))
    const panne = base()
    panne.exec("CREATE TRIGGER pas_d_assaut BEFORE INSERT ON campagne_series WHEN NEW.mode = 'invasion' BEGIN SELECT RAISE(ABORT, 'panne'); END")
    panne.close()
    assert.equal((await lancer(lea, 'pays-bas', true)).status, 500)
    assert.deepEqual(achetes(deLea), [])
    const remise = base()
    remise.exec('DROP TRIGGER pas_d_assaut')
    remise.close()
    assert.equal((await vue(lea)).assautsDuJour.solde, solde, 'rien n’a été dépensé')

    // L'assaut acheté : 200 confettis, sa ligne écrite avec l'assaut, à la même saison.
    const achat = await mener(lea, 'pays-bas', true)
    const lignes = achetes(deLea)
    assert.deepEqual(
      lignes.map(l => ({ prix: l.prix, saison: l.saison })),
      [{ prix: PRIX_D_UN_ASSAUT, saison: saison.id }],
    )
    assert.equal(achat.territoire, 'pays-bas')
    const apresAchat = await vue(lea)
    assert.deepEqual(
      { ...apresAchat.assautsDuJour, solde: undefined },
      { faits: 5, parJour: ASSAUTS_PAR_JOUR + ASSAUTS_DE_RENFORT + 1, renfort: true, achetes: 1, prix: PRIX_D_UN_ASSAUT, solde: undefined },
    )
    assert.equal(apresAchat.assautsDuJour.solde, solde - PRIX_D_UN_ASSAUT, 'débité de son prix, au confetti près')

    // Deux achats de front ne dépensent pas deux fois le même solde : Tom, 350 confettis, n'en paie qu'un.
    for (const t of ['irlande', 'royaume-uni', 'espagne']) await mener(tom, t)
    const [un, deux] = await Promise.all([lancer(tom, 'italie', true), lancer(tom, 'pays-bas', true)])
    assert.match((un.status === 200 ? deux : un).corps.error!, /Il te manque 50 confettis/, 'le second lit le solde que le premier a laissé')
    assert.deepEqual([un.status, deux.status].sort(), [200, 400], JSON.stringify([un.corps, deux.corps]))
    assert.equal(achetes(deTom).length, 1)
    const parti = un.status === 200 ? un.corps : deux.corps
    await jouer(banc, tom, parti, [...Array(10).keys()])
    // Ce qu'il lui reste ne paie pas un assaut : le serveur le dit en clair, et rien ne s'écrit.
    const tomApres = await vue(tom)
    assert.equal(tomApres.assautsDuJour.solde, 350 - PRIX_D_UN_ASSAUT)
    const refus = await lancer(tom, 'pays-bas', true)
    assert.equal(refus.status, 400)
    assert.equal(refus.corps.error, `Il te manque ${PRIX_D_UN_ASSAUT - 150} confettis pour un assaut de plus`)
    assert.equal(achetes(deTom).length, 1)

    // Le lendemain : trois de nouveau, le tampon d'hier ne vaut plus, les achats d'hier non plus.
    horloge.t = Date.UTC(2026, 11, 19, 9, 0)
    assert.deepEqual((await vue(lea)).assautsDuJour, { faits: 0, parJour: ASSAUTS_PAR_JOUR, renfort: false, achetes: 0, prix: PRIX_D_UN_ASSAUT })

    // La saison arrêtée : plus rien ne s'achète.
    assert.equal((await poster(banc, `/api/admin/invasion/${saison.id}/arret`, undefined, admin)).status, 200)
    assert.match((await lancer(lea, 'portugal', true)).corps.error!, /saison est finie/)
    assert.equal(achetes(deLea).length, 1)
  } finally {
    await banc.close()
  }
})

// La bataille du jour (le 13 décembre 2026) : la voix posée la veille, déplaçable jusqu'à minuit, figée une fois à la
// première lecture d'après ; sa charge ce jour-là, sur son lieu seulement (le 14 décembre 2026) ; l'ouverture choisie au
// QG ; un profil supprimé qui emporte ses voix sans rien rejouer.
test('la bataille du jour : la voix de la veille, figée à minuit, sa charge sur son lieu ce jour-là seulement', async () => {
  const horloge = { t: VEILLE }
  const banc = await demarrer({ baseDeLaCampagne: baseDeLInvasion(), horlogeDuJour: () => ++horloge.t })
  try {
    const admin = await connexionAnimateur(banc.url)
    const lea = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')
    const nina = await inscrireProfil(banc.url, 'nina', 'Nina', '🐼')
    const ben = await inscrireProfil(banc.url, 'ben', 'Ben', '🐻')
    const base = () => new Database(banc.quizDbUrl.replace(/^file:/, ''))
    const lignes = <T>(sql: string, ...args: unknown[]): T[] => {
      const db = base()
      try {
        return db.prepare(sql).all(...args) as T[]
      } finally {
        db.close()
      }
    }
    const vue = async (cookie: string) => (await lire<VueDeLInvasion>(banc, '/api/campagne/invasion', cookie)).corps
    const demain = async (cookie: string) => lire<BatailleDeDemain & { error?: string }>(banc, '/api/campagne/invasion/bataille', cookie)
    const voter = (cookie: string, sujet: string) => poster<BatailleDeDemain & { error?: string }>(banc, '/api/campagne/invasion/voix', { sujet }, cookie)
    const lancer = (cookie: string, territoire: string, front: string) => poster<AssautVu & { error?: string }>(banc, '/api/campagne/invasion/assaut', { territoire, front }, cookie)
    const charger = (cookie: string, territoire: string) => poster<AssautVu & { error?: string }>(banc, '/api/campagne/invasion/charge', { territoire }, cookie)

    // Hors saison, pas de vote.
    assert.equal((await demain(lea)).status, 404)
    assert.match((await voter(lea, 'asterix')).corps.error!, /pas commencé/)

    // L'ouverture, choisie au QG en programmant la saison : un thème que la base tient à la réserve d'une bataille, et un
    // voisin de la France s'il le veut. Star Wars tenait le mélange d'avant — vingt faciles, vingt moyennes — et pas
    // l'échelle de la charge, sans difficiles ni expertes.
    const programmer = (ouverture: unknown) => poster<PageDeLInvasionAuQg & { error?: string }>(banc, '/api/admin/invasion', { jour: '2026-12-19', jours: 16, emprise: { 1: 30 }, ouverture }, admin)
    assert.match((await programmer({ sujet: 'pokemon' })).corps.error!, /pas assez de questions/)
    assert.match((await programmer({ sujet: 'star-wars' })).corps.error!, /pas assez de questions/)
    assert.match((await programmer({ sujet: 'harry-potter', territoire: 'grece' })).corps.error!, /voisin de la France/)
    const page = await programmer({ sujet: 'harry-potter', territoire: 'italie' })
    assert.equal(page.status, 200, JSON.stringify(page.corps))
    assert.deepEqual(page.corps.saisons[0].ouverture, { sujet: 'harry-potter', territoire: 'italie' })
    assert.ok(page.corps.sujetsDeBataille.includes('asterix') && !page.corps.sujetsDeBataille.includes('pokemon') && !page.corps.sujetsDeBataille.includes('star-wars'))

    // Le premier jour : la bataille d'ouverture, en Italie, sans Général.
    horloge.t = a(1, 9)
    const jour1 = await vue(lea)
    assert.deepEqual(jour1.bataille && { ou: jour1.bataille.territoire, sujet: jour1.bataille.sujet, general: jour1.bataille.general, objectif: jour1.bataille.objectif }, { ou: 'italie', sujet: 'harry-potter', general: null, objectif: 3 * OBJECTIF_PAR_TETE[1] })
    // Son thème n'est pas un front d'assaut, ni sur l'Italie ni ailleurs : il ne se joue qu'en charge, sur l'Italie.
    await refuseLeTheme(banc, lea, 'irlande', 'harry-potter')
    await refuseLeTheme(banc, lea, 'italie', 'harry-potter')
    assert.match((await charger(lea, 'irlande')).corps.error!, /se livre ailleurs/)
    assert.deepEqual(jour1.charge, { etat: 'a-mener', justes: 0 }, 'ouverte à qui n’a mené aucun assaut')
    const depart = await charger(lea, 'italie')
    assert.equal(depart.status, 200, JSON.stringify(depart.corps))
    assert.deepEqual([depart.corps.front, depart.corps.total, depart.corps.charge, depart.corps.question?.niveau], ['harry-potter', 24, { vies: 3 }, 'facile'])
    // L'échelle, dans l'ordre — six faciles, six moyennes, six difficiles, six expertes —, et jamais la bonne réponse
    // avant la sienne (invariant 1, dans `jouer`) ; une erreur à la dixième, elle va au bout.
    const { derniere } = await jouer(banc, lea, depart.corps, [9])
    assert.deepEqual([derniere.assaut.finie, derniere.assaut.justes, derniere.assaut.charge], [true, 23, { vies: 2 }])
    assert.equal(derniere.territoire?.emprise, 30, 'ce que la charge reprend attend minuit')
    assert.ok(derniere.detail && derniere.detail.enAttente > 0 && derniere.detail.tombe === 0)
    const niveaux = lignes<{ questions: string }>("SELECT questions FROM campagne_series WHERE mode = 'invasion'")[0]
    assert.deepEqual(
      (JSON.parse(niveaux.questions) as { niveau: string }[]).map(q => q.niveau),
      ['facile', 'moyen', 'difficile', 'expert'].flatMap(n => Array<string>(6).fill(n)),
    )
    const apresSaCharge = await vue(lea)
    assert.equal(apresSaCharge.bataille?.justes, 23)
    assert.deepEqual(apresSaCharge.charge, { etat: 'menee', justes: 23 })
    // Hors du quota : ses trois assauts du jour l'attendent encore. Et une seule par jour.
    assert.equal(apresSaCharge.assautsDuJour.faits, 0)
    assert.match((await charger(lea, 'italie')).corps.error!, /Ta charge du jour est menée : reviens demain/)

    // Le vote de demain : qui n'a pas mené d'assaut n'a pas de voix — Léa, sa charge seule menée, en a une ; le thème de
    // l'ouverture est joué, Pokémon trop maigre.
    assert.equal((await demain(lea)).corps.peutVoter, true, 'une charge donne sa voix')
    const pourNina = (await demain(nina)).corps
    assert.equal(pourNina.peutVoter, false)
    assert.equal(pourNina.jour, '2026-12-20')
    assert.ok(pourNina.admis.includes('asterix') && pourNina.admis.includes('disney'))
    assert.ok(!pourNina.admis.includes('harry-potter') && !pourNina.admis.includes('pokemon'))
    assert.match((await voter(nina, 'asterix')).corps.error!, /Mène ta charge ou un assaut pour voter/)
    for (const cookie of [nina, ben]) await jouer(banc, cookie, (await lancer(cookie, 'irlande', 'irlande')).corps, [...Array(10).keys()])
    assert.match((await voter(nina, 'harry-potter')).corps.error!, /déjà eu sa bataille/)
    assert.match((await voter(nina, 'pokemon')).corps.error!, /pas assez de questions/)
    assert.match((await voter(nina, 'nimporte-quoi')).corps.error!, /n’existe pas/)

    // Léa propose Astérix, Nina le rallie, Ben propose Disney ; Léa part chez Disney, puis revient : sa voix reprend
    // l'instant de son retour, et Nina, restée, a la plus ancienne voix sur Astérix.
    assert.equal((await voter(lea, 'asterix')).status, 200)
    horloge.t += 60_000
    await voter(nina, 'asterix')
    horloge.t += 60_000
    await voter(ben, 'disney')
    horloge.t += 60_000
    const chezDisney = (await voter(lea, 'disney')).corps
    assert.deepEqual(chezDisney.propositions.map(p => [p.sujet, p.voix, p.par.prenom, p.sienne]), [['disney', 2, 'Ben', true], ['asterix', 1, 'Nina', false]])
    horloge.t += 60_000
    const revenue = (await voter(lea, 'asterix')).corps
    assert.deepEqual(revenue.propositions.map(p => [p.sujet, p.voix, p.par.prenom]), [['asterix', 2, 'Nina'], ['disney', 1, 'Ben']])
    assert.equal(revenue.sienne, 'asterix')
    assert.deepEqual((await vue(ben)).demain, { jour: '2026-12-20', propositions: 2, voix: 3, sienne: 'disney', peutVoter: true })
    assert.equal(lignes('SELECT * FROM invasion_voix').length, 3, 'une voix par profil et par jour')

    // Minuit passé : deux lectures de front figent la bataille une fois, et lisent la même — et une voix partie avec elles
    // sur le thème qui vient de l'emporter, pour le lendemain, se refuse : il a eu sa bataille.
    horloge.t = a(2, 0) + 60_000
    const [v1, v2, , revote] = await Promise.all([vue(lea), vue(ben), lire(banc, '/api/campagne/invasion/chronique', nina), voter(lea, 'asterix')])
    assert.match(revote.corps.error!, /déjà eu sa bataille/)
    assert.deepEqual(lignes<{ jour: string; sujet: string; general: string; voix: number }>("SELECT jour, sujet, general, voix FROM invasion_batailles WHERE jour = '2026-12-20'").map(b => [b.sujet, b.voix]), [['asterix', 2]])
    assert.deepEqual([v1.bataille?.sujet, v1.bataille?.general?.prenom, v1.bataille?.territoire], ['asterix', 'Nina', 'irlande'])
    assert.deepEqual(v2.bataille, v1.bataille)
    // Le vote d'après minuit vise le lendemain : la bataille du jour ne bouge plus.
    assert.match((await voter(ben, 'asterix')).corps.error!, /déjà eu sa bataille/)
    const apres = (await voter(ben, 'disney')).corps
    assert.equal(apres.jour, '2026-12-21')
    assert.ok(!apres.admis.includes('asterix'), 'joué aujourd’hui, Astérix ne se propose plus de la saison')
    assert.equal((await vue(lea)).bataille?.sujet, 'asterix')
    // La charge du jour : sur l'Irlande ce jour-là ; plus sur l'Italie, ni ailleurs — et son thème n'y est pas un front.
    await refuseLeTheme(banc, lea, 'italie', 'harry-potter')
    await refuseLeTheme(banc, lea, 'irlande', 'asterix')
    assert.match((await charger(lea, 'italie')).corps.error!, /se livre ailleurs/)
    const deLaVeille = await charger(lea, 'irlande')
    assert.equal(deLaVeille.status, 200, 'la charge d’hier menée, celle d’aujourd’hui reste à mener')
    assert.equal(deLaVeille.corps.front, 'asterix')

    // Au QG : les batailles de la saison et les propositions pour demain.
    const qg = (await lire<PageDeLInvasionAuQg>(banc, '/api/admin/invasion', admin)).corps.saisons[0]
    assert.deepEqual(qg.batailles.map(b => [b.jour, b.sujet, b.general, b.territoire, b.issue]), [
      ['2026-12-19', 'harry-potter', null, 'italie', 'tenue'],
      ['2026-12-20', 'asterix', 'Nina', 'irlande', 'en-cours'],
    ])
    assert.deepEqual(qg.demain, { jour: '2026-12-21', propositions: [{ sujet: 'disney', voix: 1 }] })

    // Nina supprimée : ses voix partent avec elle, la bataille figée reste, sans son nom.
    const idDeNina = lignes<{ id: string }>("SELECT id FROM profiles WHERE login = 'nina'")[0].id
    assert.equal((await poster(banc, `/api/admin/profils/${idDeNina}`, undefined, admin, 'DELETE')).status, 200)
    assert.equal(lignes('SELECT * FROM invasion_voix WHERE profile_id = ?', idDeNina).length, 0)
    const sansElle = await vue(lea)
    assert.deepEqual([sansElle.bataille?.sujet, sansElle.bataille?.general], ['asterix', null])
    assert.equal(lignes<{ general: string | null }>("SELECT general FROM invasion_batailles WHERE jour = '2026-12-20'")[0].general, null)

    // Le dernier jour, plus de vote : la saison finit cette nuit.
    horloge.t = a(16, 10)
    assert.equal((await demain(lea)).status, 404)
    assert.match((await voter(lea, 'disney')).corps.error!, /finit cette nuit/)
  } finally {
    await banc.close()
  }
})

// La charge (le choix du propriétaire du 14 décembre 2026) : une par jour, hors du quota dans les deux sens, l'échelle
// jusqu'à la troisième erreur ou la vingt-quatrième question ; laissée, elle se reprend jusqu'à minuit, puis elle est
// finie — ni reprise, ni « un autre en route », et une réponse d'après minuit se refuse.
test('la charge du jour : hors quota, une par jour, trois vies ou vingt-quatre questions ; laissée, elle se reprend jusqu’à minuit, puis elle est finie', async () => {
  const horloge = { t: VEILLE }
  const banc = await demarrer({ baseDeLaCampagne: baseDeLInvasion(), horlogeDuJour: () => ++horloge.t })
  try {
    const admin = await connexionAnimateur(banc.url)
    const lea = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')
    const nina = await inscrireProfil(banc.url, 'nina', 'Nina', '🐼')
    const ben = await inscrireProfil(banc.url, 'ben', 'Ben', '🐻')
    assert.equal((await poster(banc, '/api/admin/invasion', { jour: '2026-12-19', jours: 16, emprise: { 1: 300 }, ouverture: { sujet: 'asterix', territoire: 'italie' } }, admin)).status, 200)
    const vue = async (cookie: string) => (await lire<VueDeLInvasion>(banc, '/api/campagne/invasion', cookie)).corps
    const lancer = (cookie: string, territoire = 'irlande', front = 'irlande') => poster<AssautVu & { error?: string }>(banc, '/api/campagne/invasion/assaut', { territoire, front }, cookie)
    const charger = (cookie: string, territoire = 'italie') => poster<AssautVu & { error?: string }>(banc, '/api/campagne/invasion/charge', { territoire }, cookie)
    const repondre = async (cookie: string, assaut: AssautVu, juste: boolean) => {
      const q = assaut.question!
      const bonne = q.reponses.findIndex(r => r.startsWith('Bonne'))
      return poster<ReponseDAssautALaCarte & { error?: string }>(banc, `/api/campagne/invasion/assaut/${assaut.id}/reponse`, { index: q.index, choix: juste ? bonne : (bonne + 1) % q.reponses.length }, cookie)
    }
    horloge.t = a(1, 9)

    // Léa : ses trois assauts du jour faits, le quatrième refusé — la charge, elle, part, gratuite.
    for (let k = 0; k < ASSAUTS_PAR_JOUR; k++) await jouer(banc, lea, (await lancer(lea)).corps)
    assert.match((await lancer(lea)).corps.error!, /Tes assauts du jour sont faits/)
    // Le point d'or de l'accueil reste allumé : sa charge, gratuite, l'attend encore.
    const point = async (cookie: string) => {
      await vue(cookie)
      return (await lire<{ profile: ProfilDAccueil }>(banc, '/api/joueur/moi?accueil', cookie)).corps.profile.invasion?.point
    }
    assert.equal(await point(lea), true, 'ses assauts faits, la charge l’attend')
    const sienne = await charger(lea)
    assert.equal(sienne.status, 200, JSON.stringify(sienne.corps))
    // La troisième erreur la finit, où qu'elle soit : à la huitième question, cinq bonnes réponses.
    const { derniere } = await jouer(banc, lea, sienne.corps, [0, 5, 7])
    assert.deepEqual([derniere.assaut.finie, derniere.assaut.justes, derniere.assaut.fausses, derniere.assaut.charge], [true, 5, 3, { vies: 0 }])
    const deLea = await vue(lea)
    assert.deepEqual(deLea.charge, { etat: 'menee', justes: 5 })
    assert.equal(deLea.assautsDuJour.faits, ASSAUTS_PAR_JOUR, 'la charge n’a pas compté parmi ses assauts')
    assert.match((await charger(lea)).corps.error!, /Ta charge du jour est menée : reviens demain/)
    assert.equal(await point(lea), false, 'ses assauts et sa charge menés, le point s’éteint')

    // Ben : sa charge d'abord, au bon tirage, sans faute jusqu'au bout de l'échelle — vingt-quatre questions, trois vies, aucune
    // brèche —, puis ses trois assauts du jour, intacts.
    const chargeDeBen = (await charger(ben)).corps
    const deBen = await brechesTirees(true, () => jouer(banc, ben, chargeDeBen))
    assert.deepEqual([deBen.derniere.assaut.finie, deBen.derniere.assaut.justes, deBen.derniere.assaut.total, deBen.derniere.assaut.charge], [true, 24, 24, { vies: 3 }])
    const base = new Database(banc.quizDbUrl.replace(/^file:/, ''))
    try {
      assert.deepEqual(base.prepare("SELECT palier, breche, vies FROM campagne_series WHERE id = ?").get(deBen.derniere.assaut.id), { palier: 0, breche: 0, vies: 3 })
    } finally {
      base.close()
    }
    for (let k = 0; k < ASSAUTS_PAR_JOUR; k++) assert.equal((await jouer(banc, ben, (await lancer(ben)).corps)).derniere.assaut.finie, true)
    assert.match((await lancer(ben)).corps.error!, /Tes assauts du jour sont faits/)

    // Nina : sa charge laissée après deux réponses. Elle l'attend — aucun assaut ne part avant —, et se reprend telle quelle.
    let laissee = (await charger(nina)).corps
    for (const juste of [true, true]) laissee = (await repondre(nina, laissee, juste)).corps.assaut
    const enRoute = await vue(nina)
    assert.equal(enRoute.enCours?.id, laissee.id)
    assert.deepEqual(enRoute.charge, { etat: 'en-cours', justes: 2 })
    assert.match((await lancer(nina)).corps.error!, /Ta charge t’attend : finis-la d’abord/)
    const reprise = await charger(nina)
    assert.deepEqual([reprise.corps.id, reprise.corps.question?.index], [laissee.id, 2], 'reprise avant minuit, là où elle en était')
    laissee = (await repondre(nina, reprise.corps, true)).corps.assaut

    // Minuit passé : la charge d'hier est finie. Plus en cours, plus à reprendre, elle ne retient aucun assaut, et sa
    // réponse se refuse ; ses trois bonnes réponses ont compté à la bataille d'hier.
    horloge.t = a(2, 9)
    const lendemain = await vue(nina)
    assert.equal(lendemain.enCours, null)
    assert.equal(lendemain.charge?.etat, 'a-mener', 'la bataille du jour attend sa charge du jour')
    assert.match((await repondre(nina, laissee, true)).corps.error!, /Ta charge a pris fin à minuit/)
    const hier = (await lire<PageDeLInvasionAuQg>(banc, '/api/admin/invasion', admin)).corps.saisons[0].batailles.find(b => b.jour === '2026-12-19')!
    // Trois charges, trente-deux bonnes réponses pour trois têtes à cinq (`OBJECTIF_PAR_TETE`) : gagnée.
    assert.deepEqual([hier.justes, hier.resistants, hier.issue], [5 + 24 + 3, 3, 'gagnee'])
    const assaut = await lancer(nina)
    assert.equal(assaut.status, 200, JSON.stringify(assaut.corps))
    assert.equal(assaut.corps.charge, undefined)
    // Un assaut en route retient la charge du jour, comme un autre assaut ; fini, elle part, neuve.
    const lieu = lendemain.bataille!.territoire
    assert.match((await charger(nina, lieu)).corps.error!, /Un assaut t’attend/)
    await jouer(banc, nina, assaut.corps)
    const neuve = await charger(nina, lieu)
    assert.equal(neuve.status, 200, JSON.stringify(neuve.corps))
    assert.notEqual(neuve.corps.id, laissee.id)
  } finally {
    await banc.close()
  }
})

// Le lieu de la bataille libéré dans la journée (le 15 décembre 2026) : depuis la charge, les assauts ordinaires y tombent
// tout de suite, et il peut tomber avant minuit. La bataille continue : la charge reste offerte et acceptée, la jauge
// compte, et le coup tombera à minuit sur l'ennemi le plus fort du front.
test('le lieu de la bataille libéré dans la journée : la charge reste à mener, acceptée, et sa jauge compte', async () => {
  const horloge = { t: VEILLE }
  const banc = await demarrer({ baseDeLaCampagne: baseDeLInvasion(), horlogeDuJour: () => ++horloge.t })
  try {
    const admin = await connexionAnimateur(banc.url)
    const lea = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')
    const hugo = await inscrireProfil(banc.url, 'hugo', 'Hugo', '🐻')
    assert.equal((await poster(banc, '/api/admin/invasion', { jour: '2026-12-19', jours: 16, emprise: { 1: 20 }, ouverture: { sujet: 'asterix', territoire: 'italie' } }, admin)).status, 200)
    horloge.t = a(1, 9)
    const vue = async (cookie: string) => (await lire<VueDeLInvasion>(banc, '/api/campagne/invasion', cookie)).corps
    // Hugo libère l'Italie de ses assauts ordinaires.
    for (let k = 0; k < 3 && !territoireDe(await vue(hugo), 'italie').libere; k++) await jouer(banc, hugo, (await poster<AssautVu>(banc, '/api/campagne/invasion/assaut', { territoire: 'italie', front: 'italie' }, hugo)).corps)
    const apresLui = await vue(lea)
    assert.ok(territoireDe(apresLui, 'italie').libere, 'l’Italie est libre avant midi')
    assert.equal(apresLui.bataille?.territoire, 'italie', 'la bataille garde son lieu')
    assert.deepEqual(apresLui.charge, { etat: 'a-mener', justes: 0 })
    // Sa charge part quand même, et sa jauge compte.
    const depart = await poster<AssautVu & { error?: string }>(banc, '/api/campagne/invasion/charge', { territoire: 'italie' }, lea)
    assert.equal(depart.status, 200, JSON.stringify(depart.corps))
    await jouer(banc, lea, depart.corps, [0, 1, 2])
    const menee = await vue(lea)
    assert.deepEqual(menee.charge, { etat: 'menee', justes: 0 })
    const seconde = await poster<AssautVu & { error?: string }>(banc, '/api/campagne/invasion/charge', { territoire: 'italie' }, hugo)
    assert.equal(seconde.status, 200, JSON.stringify(seconde.corps))
    await jouer(banc, hugo, seconde.corps, [6, 7, 8])
    assert.equal((await vue(hugo)).bataille?.justes, 6)
  } finally {
    await banc.close()
  }
})

// La carte gardée ne traverse jamais un minuit de Paris (la relecture du 13 décembre 2026) : gardée trente secondes, la
// bataille d'hier restait en cours le lendemain sans bataille, son front accepté, son dénouement tu.
test('la carte gardée ne traverse pas minuit : la bataille d’hier se dénoue, son front se refuse aussitôt', async () => {
  const horloge = { t: VEILLE }
  const banc = await demarrer({ baseDeLaCampagne: baseDeLInvasion(), horlogeDuJour: () => ++horloge.t })
  try {
    const admin = await connexionAnimateur(banc.url)
    const lea = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')
    const programme = await poster<PageDeLInvasionAuQg & { error?: string }>(banc, '/api/admin/invasion', { jour: '2026-12-19', jours: 16, emprise: { 1: 30 }, ouverture: { sujet: 'asterix', territoire: 'italie' } }, admin)
    assert.equal(programme.status, 200, JSON.stringify(programme.corps))
    // Une ouverture en chaîne n'est pas « pas de bataille » : elle se refuse en le disant.
    assert.match((await poster<{ error: string }>(banc, '/api/admin/invasion', { id: programme.corps.saisons[0].id, jour: '2026-12-19', jours: 16, ouverture: 'asterix' }, admin)).corps.error, /se donne par son thème/)
    // Le dernier instant du premier jour : la bataille d'Italie se livre.
    horloge.t = a(2, 0) - 10_000
    assert.equal((await lire<VueDeLInvasion>(banc, '/api/campagne/invasion', lea)).corps.bataille?.territoire, 'italie')
    // Commencée, la même ouverture renvoyée avec un réglage d'emprise ne fait rien refuser.
    const reglage = await poster(banc, '/api/admin/invasion', { id: programme.corps.saisons[0].id, jour: '2026-12-19', jours: 16, emprise: { 1: 30, 5: 2000 }, ouverture: { sujet: 'asterix', territoire: 'italie' } }, admin)
    assert.equal(reglage.status, 200, JSON.stringify(reglage.corps))
    // Vingt secondes plus tard, minuit passé, sans voix pour le lendemain : la bataille d'hier n'est plus celle du jour
    // — une autre, tirée au sort —, son front refusé, son dénouement dit.
    horloge.t = a(2, 0) + 10_000
    const apresMinuit = (await lire<VueDeLInvasion>(banc, '/api/campagne/invasion', lea)).corps.bataille
    assert.deepEqual(apresMinuit && { jour: apresMinuit.jour, tiree: apresMinuit.tiree }, { jour: '2026-12-20', tiree: true })
    assert.notEqual(apresMinuit!.sujet, 'asterix')
    await refuseLeTheme(banc, lea, 'italie', 'asterix')
    const chronique = (await lire<ChroniqueDeLaSaison>(banc, '/api/campagne/invasion/chronique', lea)).corps
    assert.ok(chronique.evenements.some(e => e.sorte === 'bataille-tenue' && e.territoire === 'italie'))
  } finally {
    await banc.close()
  }
})

// Les homonymes : le Général du jour et qui propose un thème portent la marque de la carte (invariant 17).
test('deux « Camille » sous le même renard : le Général du jour et qui propose portent la marque de la carte', async () => {
  const horloge = { t: VEILLE }
  const banc = await demarrer({ baseDeLaCampagne: baseDeLInvasion(), horlogeDuJour: () => ++horloge.t })
  try {
    const admin = await connexionAnimateur(banc.url)
    const lea = await inscrireProfil(banc.url, 'lea', 'Léa', '🐼')
    const premiere = await inscrireProfil(banc.url, 'camille1', 'Camille', '🦊')
    const seconde = await inscrireProfil(banc.url, 'camille2', 'Camille', '🦊')
    assert.equal((await poster(banc, '/api/admin/invasion', { jour: '2026-12-19', jours: 16, emprise: { 1: 300 } }, admin)).status, 200)
    horloge.t = a(1, 9)
    // La première arrive d'abord dans la saison, la seconde ensuite : c'est elle qui porte la marque.
    for (const cookie of [premiere, seconde]) await jouer(banc, cookie, (await poster<AssautVu>(banc, '/api/campagne/invasion/assaut', { territoire: 'irlande', front: 'irlande' }, cookie)).corps)
    assert.equal((await poster(banc, '/api/campagne/invasion/voix', { sujet: 'asterix' }, seconde)).status, 200)
    const feuille = (await lire<BatailleDeDemain>(banc, '/api/campagne/invasion/bataille', lea)).corps
    assert.deepEqual(feuille.propositions.map(p => p.par.prenom), ['Camille (2)'])
    horloge.t = a(2, 9)
    const vue = (await lire<VueDeLInvasion>(banc, '/api/campagne/invasion', lea)).corps
    assert.deepEqual(territoireDe(vue, 'irlande').honneurs.map(h => h.resistant.prenom).sort(), ['Camille', 'Camille (2)'])
    assert.equal(vue.bataille?.general?.prenom, 'Camille (2)', 'la même marque que le tableau d’honneur')
    // Votée, son lieu n'est écrit nulle part : l'accueil le tient de la carte que Léa vient de lire.
    const accueil = (await lire<{ profile: ProfilDAccueil }>(banc, '/api/joueur/moi?accueil', lea)).corps.profile.invasion
    assert.equal(vue.bataille?.territoire, 'royaume-uni')
    assert.deepEqual(accueil?.bataille, { lieu: 'le Royaume-Uni', theme: 'Astérix', tombe: 'en double' })
    const qg = (await lire<PageDeLInvasionAuQg>(banc, '/api/admin/invasion', admin)).corps
    assert.equal(qg.saisons[0].batailles.find(b => b.jour === '2026-12-20')?.general, 'Camille (2)')
  } finally {
    await banc.close()
  }
})

test('le lendemain d’une bataille, la carte raconte son dénouement : gagnée, le coup tombé, qui y était, aux marques de la carte', async () => {
  const horloge = { t: VEILLE }
  const banc = await demarrer({ baseDeLaCampagne: baseDeLInvasion(), horlogeDuJour: () => ++horloge.t })
  try {
    const admin = await connexionAnimateur(banc.url)
    const premiere = await inscrireProfil(banc.url, 'camille1', 'Camille', '🦊')
    const seconde = await inscrireProfil(banc.url, 'camille2', 'Camille', '🦊')
    const lea = await inscrireProfil(banc.url, 'lea', 'Léa', '🐼')
    const hugo = await inscrireProfil(banc.url, 'hugo', 'Hugo', '🐻')
    assert.equal((await poster(banc, '/api/admin/invasion', { jour: '2026-12-19', jours: 16, emprise: { 1: 600 }, ouverture: { sujet: 'asterix', territoire: 'italie' } }, admin)).status, 200)
    horloge.t = a(1, 9)
    // Hugo mène un assaut ordinaire sur l'Italie : il tombe tout de suite, ne compte pas à la jauge, et ne fait pas de lui
    // l'un de ceux qui y étaient (le 14 décembre 2026 : seules les charges font la bataille).
    const avantHugo = territoireDe((await lire<VueDeLInvasion>(banc, '/api/campagne/invasion', hugo)).corps, 'italie').emprise
    const { derniere: deHugo } = await jouer(banc, hugo, (await poster<AssautVu>(banc, '/api/campagne/invasion/assaut', { territoire: 'italie', front: 'italie' }, hugo)).corps)
    assert.ok(deHugo.territoire!.emprise < avantHugo, 'l’assaut ordinaire est tombé tout de suite')
    assert.equal(deHugo.detail?.enAttente, 0)
    // Trois charges sans faute : soixante-douze bonnes réponses, la jauge de trois têtes pleine.
    for (const cookie of [premiere, seconde, lea]) await jouer(banc, cookie, (await poster<AssautVu>(banc, '/api/campagne/invasion/charge', { territoire: 'italie' }, cookie)).corps)
    const pendant = (await lire<VueDeLInvasion>(banc, '/api/campagne/invasion', lea)).corps
    assert.equal(pendant.hier, null, 'le jour même, rien à raconter')
    assert.deepEqual([pendant.bataille?.justes, pendant.bataille?.resistants], [72, 3])
    const empriseAvant = territoireDe(pendant, 'italie').emprise
    horloge.t = a(2, 9)
    const vue = (await lire<VueDeLInvasion>(banc, '/api/campagne/invasion', lea)).corps
    const hier = vue.hier!
    assert.ok(hier, 'le lendemain, la bataille d’hier se raconte')
    assert.deepEqual({ jour: hier.jour, territoire: hier.territoire, sujet: hier.sujet, issue: hier.issue, bonus: hier.bonus, justes: hier.justes, objectif: hier.objectif, general: hier.general, autres: hier.autres }, {
      jour: '2026-12-19',
      territoire: 'italie',
      sujet: 'asterix',
      issue: 'gagnee',
      bonus: 2,
      justes: 72,
      objectif: 3 * OBJECTIF_PAR_TETE[1],
      general: null,
      autres: 0,
    })
    // Le coup tombé à minuit : l'emprise de la veille, moins celle du lendemain (la carte les arrondit à l'unité).
    assert.ok(Math.abs(hier.tombe - (empriseAvant - territoireDe(vue, 'italie').emprise)) < 1, `${hier.tombe}`)
    assert.ok(hier.tombe > 0)
    // Ceux qui y étaient — ceux qui ont chargé, pas Hugo —, dans leur ordre d'arrivée, à la marque que la carte leur donne
    // (invariant 17).
    assert.deepEqual(hier.presents.map(r => r.prenom), ['Camille', 'Camille (2)', 'Léa'])
    assert.deepEqual([...hier.presents.map(r => r.prenom), 'Hugo'].sort(), territoireDe(vue, 'italie').honneurs.map(h => h.resistant.prenom).sort())
    // Le surlendemain : sans voix, le 20 a eu sa bataille tirée au sort, et personne n'y est venu — tenue, sans Général.
    horloge.t = a(3, 9)
    const surlendemain = (await lire<VueDeLInvasion>(banc, '/api/campagne/invasion', lea)).corps.hier!
    assert.deepEqual({ jour: surlendemain.jour, issue: surlendemain.issue, tiree: surlendemain.tiree, general: surlendemain.general }, { jour: '2026-12-20', issue: 'tenue', tiree: true, general: null })
    // Arrêtée au QG, la plaque compte ses batailles livrées et gagnées : une sur trois — le 20 et le 21, tirées au sort,
    // tenues.
    const saison = (await lire<PageDeLInvasionAuQg>(banc, '/api/admin/invasion', admin)).corps.saisons[0]
    assert.equal((await poster(banc, `/api/admin/invasion/${saison.id}/arret`, undefined, admin)).status, 200)
    horloge.t += 60_000
    assert.deepEqual((await lire<VueDeLInvasion>(banc, '/api/campagne/invasion', lea)).corps.plaque?.batailles, { gagnees: 1, livrees: 3 })
  } finally {
    await banc.close()
  }
})

test('l’accueil annonce la bataille du jour de mémoire : son lieu tel que la carte l’a lu ce jour-là, son thème, son bonus', async () => {
  const horloge = { t: VEILLE }
  const banc = await demarrer({ baseDeLaCampagne: baseDeLInvasion(), horlogeDuJour: () => ++horloge.t })
  try {
    const admin = await connexionAnimateur(banc.url)
    const lea = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')
    const enVue = async () => (await lire<{ profile: ProfilDAccueil }>(banc, '/api/joueur/moi?accueil', lea)).corps.profile.invasion
    assert.equal((await poster(banc, '/api/admin/invasion', { jour: '2026-12-19', jours: 16, emprise: { 1: 300 }, ouverture: { sujet: 'asterix', territoire: 'italie' } }, admin)).status, 200)
    // La veille, rien : la saison n'est pas ouverte.
    assert.equal((await enVue())?.bataille, undefined)
    horloge.t = a(1, 9)
    // L'ouverture : son lieu est écrit, l'accueil le dit sans qu'aucune carte ne l'ait lu.
    assert.deepEqual((await enVue())?.bataille, { lieu: 'l’Italie', theme: 'Astérix', tombe: 'en double' })
    // Le lendemain, sans voix, pas de bataille : rien — jamais celle d'hier.
    await lire<VueDeLInvasion>(banc, '/api/campagne/invasion', lea)
    horloge.t = a(2, 9)
    assert.equal((await enVue())?.bataille, undefined)
  } finally {
    await banc.close()
  }
})

test('une brèche s’ouvre un assaut réussi sur trois, au hasard : personne n’a besoin d’être maître', () => {
  // Le vrai tirage, son hasard donné : sous un tiers, elle s'ouvre.
  const tirage = tirageDuCode
  assert.equal(CHANCE_DE_BRECHE, 1 / 3)
  assert.deepEqual([0, 0.2, 0.33, 0.34, 0.9].map(x => tirage(() => x)), [true, true, true, false, false])
})

test('un assaut raté n’ouvre pas de brèche, même au bon tirage ; réussi au mauvais, pas plus', async () => {
  const horloge = { t: VEILLE }
  const banc = await demarrer({ baseDeLaCampagne: baseDeLInvasion(), horlogeDuJour: () => ++horloge.t })
  try {
    const admin = await connexionAnimateur(banc.url)
    const ben = await inscrireProfil(banc.url, 'ben', 'Ben', '🐻')
    await poster(banc, '/api/admin/invasion', { jour: '2026-12-19', jours: 16, emprise: { 1: 300 } }, admin)
    horloge.t = a(1, 10)
    const breches = async () => territoireDe((await lire<VueDeLInvasion>(banc, '/api/campagne/invasion', ben)).corps, 'irlande').breches.length
    const lancer = async () => (await poster<AssautVu>(banc, '/api/campagne/invasion/assaut', { territoire: 'irlande', front: 'irlande' }, ben)).corps
    const rate = await lancer()
    assert.equal((await brechesTirees(true, () => jouer(banc, ben, rate, [0, 1, 2, 3]))).derniere.assaut.breche, undefined)
    assert.equal(await breches(), 0)
    const reussi = await lancer()
    assert.equal((await brechesTirees(false, () => jouer(banc, ben, reussi))).derniere.assaut.breche, undefined)
    assert.equal(await breches(), 0)
    const bon = await lancer()
    assert.equal((await brechesTirees(true, () => jouer(banc, ben, bon))).derniere.assaut.breche, true)
    assert.equal(await breches(), 1)
  } finally {
    await banc.close()
  }
})

test('la brèche d’un front parti ne se dit plus : la fiche n’en choisit jamais un qu’elle n’offre pas', async () => {
  const base = baseDeLInvasion({ surprises: true })
  const tenus = new Set(base.questions.filter(q => q.meta.categorie === 'Culture générale').map(q => q.meta.etiquettes[0]))
  const horloge = { t: VEILLE }
  const banc = await demarrer({ baseDeLaCampagne: base, horlogeDuJour: () => ++horloge.t })
  try {
    const admin = await connexionAnimateur(banc.url)
    const ben = await inscrireProfil(banc.url, 'ben', 'Ben', '🐻')
    const saison = (await poster<PageDeLInvasionAuQg>(banc, '/api/admin/invasion', { jour: '2026-12-19', jours: 16, emprise: { 1: 300 } }, admin)).corps.saisons[0]
    // Le front qui part : le thème du jour des Pays-Bas, que minuit change. Depuis la charge (le 14 décembre 2026),
    // le thème de la bataille n'est plus un front d'assaut, et ne voit plus de brèche s'ouvrir.
    const theme = (n: number) => frontsDuJour({ id: saison.id, debut: a(1, 0) }, jourDe(a(n, 12)), 'pays-bas')[1]
    const n = Array.from({ length: 15 }, (_, i) => i + 1).find(j => tenus.has(theme(j)))!
    const front = theme(n)
    // Le soir de ce jour-là, Ben y réussit son assaut, au bon tirage : une brèche de vingt-quatre heures sur ce front.
    horloge.t = a(n, 20)
    const assautDeBen = await poster<AssautVu>(banc, '/api/campagne/invasion/assaut', { territoire: 'pays-bas', front }, ben)
    await brechesTirees(true, () => jouer(banc, ben, assautDeBen.corps))
    const paysBas = async () => territoireDe((await lire<VueDeLInvasion>(banc, '/api/campagne/invasion', ben)).corps, 'pays-bas')
    assert.deepEqual((await paysBas()).breches.map(b => [b.front, b.jusqua]), [[front, a(n + 1, 0)]], 'le jour même, sur un front du jour : elle se dit jusqu’à minuit, pas vingt-quatre heures')
    // Le lendemain matin, la brèche court encore au pli, mais le thème du jour a changé : la vue ne la taisait pas, et
    // la fiche la choisissait d'office — « Lancer l'assaut » répondait « Ce front n'est pas sur ce territoire ».
    horloge.t = a(n + 1, 9)
    assert.deepEqual((await paysBas()).breches, [])
    assert.match((await poster<{ error: string }>(banc, '/api/campagne/invasion/assaut', { territoire: 'pays-bas', front }, ben)).corps.error, /pas proposé ici aujourd’hui/)
  } finally {
    await banc.close()
  }
})

test('les fronts du jour : la vue les porte, un assaut s’y lance, sur la catégorie comme sur le thème, et paie, passé minuit il se refuse — l’assaut laissé se reprend', async () => {
  const base = baseDeLInvasion({ surprises: true })
  const tenus = new Set(base.questions.filter(q => q.meta.categorie === 'Culture générale').map(q => q.meta.etiquettes[0]))
  const horloge = { t: VEILLE }
  const banc = await demarrer({ baseDeLaCampagne: base, horlogeDuJour: () => ++horloge.t })
  try {
    const admin = await connexionAnimateur(banc.url)
    const lea = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')
    const programme = await poster<PageDeLInvasionAuQg>(banc, '/api/admin/invasion', { jour: '2026-12-19', jours: 16, emprise: { 1: 300 } }, admin)
    const saison = programme.corps.saisons[0]
    // Le premier jour où le thème des Pays-Bas en est un que la base d'essai tient, et le lendemain.
    const theme = (n: number) => frontsDuJour({ id: saison.id, debut: a(1, 0) }, jourDe(a(n, 12)), 'pays-bas')[1]
    const n = Array.from({ length: 15 }, (_, i) => i + 1).find(j => tenus.has(theme(j)))!
    assert.ok(n, 'un jour à thème jouable dans la saison d’essai')
    const front = theme(n)
    horloge.t = a(n, 9)
    const vue = (await lire<VueDeLInvasion>(banc, '/api/campagne/invasion', lea)).corps
    const duJour = (cle: string) => frontsDuJour({ id: saison.id, debut: a(1, 0) }, jourDe(a(n, 12)), cle)
    for (const x of vue.territoires) assert.deepEqual(x.duJour, duJour(x.cle), `${x.cle} : ses fronts, tirés à l’horloge du serveur`)
    assert.ok(categorieDuFront(territoireDe(vue, 'pays-bas').duJour[0]))
    // Un assaut s'y lance, à la règle de l'anneau, et paie comme un autre front.
    const depart = await poster<AssautVu>(banc, '/api/campagne/invasion/assaut', { territoire: 'pays-bas', front }, lea)
    assert.equal(depart.status, 200, JSON.stringify(depart.corps))
    const { derniere } = await jouer(banc, lea, depart.corps)
    assert.ok(derniere.territoire!.emprise < derniere.territoire!.max, 'l’emprise a baissé')
    // Un second, laissé après sa première réponse.
    const laisse = (await poster<AssautVu>(banc, '/api/campagne/invasion/assaut', { territoire: 'pays-bas', front }, lea)).corps
    const q = laisse.question!
    await poster(banc, `/api/campagne/invasion/assaut/${laisse.id}/reponse`, { index: q.index, choix: q.reponses.findIndex(r => r.startsWith('Bonne')) }, lea)
    // Passé minuit, le thème d'hier n'est plus un front : l'assaut laissé dessus se reprend, un neuf se refuse.
    horloge.t = a(n + 1, 9)
    assert.notEqual(theme(n + 1), front)
    assert.equal(territoireDe((await lire<VueDeLInvasion>(banc, '/api/campagne/invasion', lea)).corps, 'pays-bas').duJour[1], theme(n + 1))
    const repris = await poster<AssautVu>(banc, '/api/campagne/invasion/assaut', { territoire: 'pays-bas', front }, lea)
    assert.equal(repris.status, 200, JSON.stringify(repris.corps))
    assert.equal(repris.corps.id, laisse.id, 'l’assaut laissé se reprend')
    await jouer(banc, lea, repris.corps)
    assert.match((await poster<{ error: string }>(banc, '/api/campagne/invasion/assaut', { territoire: 'pays-bas', front }, lea)).corps.error, /pas proposé ici aujourd’hui/)
  } finally {
    await banc.close()
  }
})

test('un assaut sur la catégorie du jour ne pose que ses questions, et ouvre une brèche jusqu’à minuit', async () => {
  const horloge = { t: VEILLE }
  const banc = await demarrer({ baseDeLaCampagne: baseDeLInvasion(), horlogeDuJour: () => ++horloge.t })
  try {
    const admin = await connexionAnimateur(banc.url)
    const lea = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')
    const saison = (await poster<PageDeLInvasionAuQg>(banc, '/api/admin/invasion', { jour: '2026-12-19', jours: 16, emprise: { 1: 300 } }, admin)).corps.saisons[0]
    // La base d'essai tient la Géographie : le jour où elle tombe à l'Irlande — chaque pays voit les douze catégories.
    const front = frontDeCategorie('Géographie')
    const n = Array.from({ length: 12 }, (_, i) => i + 1).find(j => frontsDuJour({ id: saison.id, debut: a(1, 0) }, jourDe(a(j, 12)), 'irlande')[0] === front)!
    horloge.t = a(n, 9)
    const depart = await poster<AssautVu>(banc, '/api/campagne/invasion/assaut', { territoire: 'irlande', front }, lea)
    assert.equal(depart.status, 200, JSON.stringify(depart.corps))
    assert.equal(depart.corps.front, front)
    const base = new Database(banc.quizDbUrl.replace(/^file:/, ''))
    const questions = JSON.parse(String((base.prepare('SELECT questions FROM campagne_series WHERE id = ?').get(depart.corps.id) as { questions: string }).questions)) as { categorie: string }[]
    base.close()
    assert.equal(questions.length, 10)
    assert.ok(questions.every(q => q.categorie === 'Géographie'), 'la catégorie, rien d’autre')
    const { derniere } = await brechesTirees(true, () => jouer(banc, lea, depart.corps))
    assert.equal(derniere.assaut.breche, true)
    assert.deepEqual(derniere.territoire!.breches.map(b => [b.front, b.jusqua]), [[front, a(n + 1, 0)]])
    // Une catégorie qui n'est pas celle du jour se refuse.
    const autre = frontDeCategorie('Sport')
    assert.match((await poster<{ error: string }>(banc, '/api/campagne/invasion/assaut', { territoire: 'irlande', front: autre }, lea)).corps.error, /pas proposé ici aujourd’hui/)
  } finally {
    await banc.close()
  }
})

test('sans une voix, la bataille du lendemain est tirée au sort, sans Général : figée, la même après un redémarrage', async () => {
  const horloge = { t: VEILLE }
  const banc = await demarrer({ baseDeLaCampagne: baseDeLInvasion({ surprises: true }), horlogeDuJour: () => ++horloge.t })
  try {
    const admin = await connexionAnimateur(banc.url)
    const lea = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')
    assert.equal((await poster(banc, '/api/admin/invasion', { jour: '2026-12-19', jours: 16, emprise: { 1: 300 }, ouverture: { sujet: 'asterix', territoire: 'italie' } }, admin)).status, 200)
    const vue = async () => (await lire<VueDeLInvasion>(banc, '/api/campagne/invasion', lea)).corps
    const qg = async () => (await lire<PageDeLInvasionAuQg>(banc, '/api/admin/invasion', admin)).corps.saisons[0].batailles
    const pays = new Set(SUJETS.filter(x => x.famille === 'pays').map(x => x.cle))
    // Le premier jour, l'ouverture choisie au QG : jamais « tirée au sort ».
    horloge.t = a(1, 9)
    assert.equal((await vue()).bataille?.tiree, false)
    await jouer(banc, lea, (await poster<AssautVu>(banc, '/api/campagne/invasion/assaut', { territoire: 'irlande', front: 'irlande' }, lea)).corps)
    // Le lendemain, personne n'a voté : un thème tiré au sort, ni l'ouverture, ni un pays, sans Général ni voix.
    horloge.t = a(2, 9)
    const deux = (await vue()).bataille!
    assert.ok(deux, 'sans voix, une bataille quand même')
    assert.deepEqual({ jour: deux.jour, general: deux.general, voix: deux.voix, tiree: deux.tiree }, { jour: '2026-12-20', general: null, voix: 0, tiree: true })
    assert.ok(deux.sujet !== 'asterix' && !pays.has(deux.sujet), deux.sujet)
    const admis = (await lire<BatailleDeDemain>(banc, '/api/campagne/invasion/bataille', lea)).corps.admis
    assert.ok(!admis.includes(deux.sujet), 'le vote du lendemain n’offre plus le sujet tiré')
    const chronique = (await lire<ChroniqueDeLaSaison>(banc, '/api/campagne/invasion/chronique', lea)).corps.evenements
    assert.deepEqual(chronique.filter(e => e.sorte === 'bataille').map(e => [e.jour, 'tiree' in e && e.tiree === true]), [['2026-12-20', true], ['2026-12-19', false]])
    assert.deepEqual((await qg()).map(b => [b.jour, b.tiree]).sort(), [['2026-12-19', false], ['2026-12-20', true]])
    // Figée : un redémarrage la relit telle quelle.
    await banc.redemarrer()
    assert.equal((await vue()).bataille?.sujet, deux.sujet)
    // Un jour voté ne change pas : Léa vote pour le 21.
    const vote = admis.find(x => !pays.has(x))!
    assert.equal((await poster(banc, '/api/campagne/invasion/voix', { sujet: vote }, lea)).status, 200)
    // Puis plus personne : à la première lecture du 24, le 22, le 23 et le 24 ont chacun la leur — trois sujets neufs,
    // tenues pour celles d'hier et d'avant-hier, personne n'y étant venu.
    horloge.t = a(6, 9)
    const toutes = await qg()
    const parJour = new Map(toutes.map(b => [b.jour, b]))
    assert.deepEqual([parJour.get('2026-12-21')?.sujet, parJour.get('2026-12-21')?.tiree], [vote, false])
    const tirees = ['2026-12-22', '2026-12-23', '2026-12-24'].map(j => parJour.get(j)!)
    assert.ok(tirees.every(b => b && b.tiree && b.general === null), JSON.stringify(tirees))
    assert.equal(new Set([deux.sujet, vote, 'asterix', ...tirees.map(b => b.sujet)]).size, 6, 'jamais deux fois le même sujet')
    assert.deepEqual(tirees.slice(0, 2).map(b => b.issue), ['tenue', 'tenue'])
    // Le dernier jour aussi.
    horloge.t = a(16, 9)
    assert.equal((await vue()).bataille?.jour, '2027-01-03')
    assert.equal((await vue()).bataille?.tiree, true)
  } finally {
    await banc.close()
  }
})

test('le QG lit la saison en cours et propose son réglage : rien avant le troisième jour, rien d’une saison à venir', async () => {
  const horloge = { t: VEILLE }
  const banc = await demarrer({ baseDeLaCampagne: baseDeLInvasion(), horlogeDuJour: () => ++horloge.t })
  try {
    const admin = await connexionAnimateur(banc.url)
    const lea = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')
    assert.equal((await poster(banc, '/api/admin/invasion', { jour: '2026-12-19', jours: 16 }, admin)).status, 200)
    const saison = async () => (await lire<PageDeLInvasionAuQg>(banc, '/api/admin/invasion', admin)).corps.saisons[0]
    assert.equal((await saison()).lecture, null, 'à venir : rien à lire')
    horloge.t = a(1, 9)
    await jouer(banc, lea, (await poster<AssautVu>(banc, '/api/campagne/invasion/assaut', { territoire: 'irlande', front: 'irlande' }, lea)).corps)
    const premier = (await saison()).lecture!
    assert.deepEqual([premier.jour, premier.sur, premier.pourquoi, premier.proposition], [1, 16, 'trop-tot', null])
    assert.ok(premier.reprise > 0 && premier.parJour > 0, JSON.stringify(premier))
    assert.deepEqual(premier.paliers.map(p => p.objet), ['fond', 'theme', 'compagnon', 'avatar'])
    // Au troisième jour, une seule joueuse sur toute la saison : la carte traîne, le QG propose d'alléger ce que le
    // front n'a pas atteint — rien ne change tant que l'administrateur ne confirme pas.
    horloge.t = a(3, 9)
    const troisieme = (await saison()).lecture!
    assert.equal(troisieme.proposition?.facteur, 0.5)
    assert.ok(!troisieme.proposition!.anneaux.includes(1), 'l’anneau 1, atteint, ne se règle plus')
    assert.equal((await saison()).emprise[3], EMPRISE_PAR_ANNEAU[3], 'proposé, pas appliqué')
    // Confirmé par « Régler » : l'emprise proposée est celle de la saison, et le QG ne la propose plus — il proposait
    // de nouveau la moitié tant que le front n'avait pas atteint l'anneau.
    const s = await saison()
    assert.equal((await poster(banc, '/api/admin/invasion', { id: s.id, jour: '2026-12-19', jours: 16, emprise: troisieme.proposition!.emprise }, admin)).status, 200)
    const reglee = await saison()
    assert.deepEqual(reglee.emprise, troisieme.proposition!.emprise)
    assert.deepEqual([reglee.lecture!.proposition, reglee.lecture!.pourquoi], [null, 'deja-regle'])
  } finally {
    await banc.close()
  }
})

// Le vote sous verrou, l'heure relue juste avant d'écrire (la relecture du 13 décembre 2026) : un magasin monté à la main,
// dont la campagne fait passer minuit au milieu d'un vote — là où la route relisait l'heure après coup et rendait
// `null` la dernière nuit, ou écrivait une voix pour un jour déjà figé.
test('le vote : un à la fois, l’heure relue avant d’écrire — passé minuit, « Trop tard », rien d’écrit', async () => {
  const dossier = mkdtempSync(path.join(tmpdir(), 'invasion-vote-'))
  const client = createClient({ url: `file:${path.join(dossier, 'base.db')}` })
  const horloge = { t: VEILLE, apresLesSujets: null as number | null }
  const pleine = { facile: 40, moyen: 40, difficile: 40, expert: 40 }
  const store = new InvasionStore({
    porte: { client, maintenant: () => ++horloge.t, lireAvecLeJournal: async () => ({ lus: [], journal: { versionDesAssauts: 0, assautsDeLaSaison: () => [] } }) } as never,
    campagne: {
      sesAssauts: async () => ({ enCours: null, duJour: 1 }),
      // Lus au milieu du vote, avant le verrou : la campagne peut y faire passer minuit.
      marchesDesSujets: async () => {
        if (horloge.apresLesSujets !== null) {
          horloge.t = horloge.apresLesSujets
          horloge.apresLesSujets = null
        }
        return new Map([['asterix', pleine], ['disney', pleine], ['harry-potter', pleine]])
      },
    } as never,
    resistants: async ids => new Map(ids.map(id => [id, { prenom: id, avatar: '🦊' }])),
  })
  try {
    await store.init()
    await store.programmer({ jour: '2026-12-19', jours: 2 })
    const voix = async (jour: string) => (await client.execute({ sql: 'SELECT profile_id, sujet FROM invasion_voix WHERE jour = ?', args: [jour] })).rows.map(r => `${r.profile_id}:${r.sujet}`)
    // Deux voix de front du même profil : une seule, en base comme en mémoire.
    horloge.t = a(1, 20)
    await Promise.all([store.voter('lea', 'asterix'), store.voter('lea', 'disney')])
    assert.equal((await voix('2026-12-20')).length, 1)
    const feuille = (await store.batailleDeDemain('lea'))!
    assert.equal(feuille.propositions.reduce((n, p) => n + p.voix, 0), 1, 'une voix en mémoire, pas deux')
    // Minuit passe pendant un vote — la dernière nuit d'une saison de deux jours : la bataille du lendemain vient de se
    // décider. Refusé en le disant, rien d'écrit — la route répondait `200 null`, la voix écrite pour un jour figé.
    horloge.t = a(2, 0) - 50
    horloge.apresLesSujets = a(2, 0) + 50
    await assert.rejects(store.voter('nina', 'harry-potter'), /Trop tard : la bataille de demain vient de se décider/)
    assert.equal((await voix('2026-12-20')).length, 1)
    assert.ok(!(await voix('2026-12-20')).some(v => v.startsWith('nina')))
  } finally {
    client.close()
    rmSync(dossier, { recursive: true, force: true })
  }
})

// Un profil supprimé ne fait pas reculer la carte (le 17 décembre 2026) : ses assauts partaient avec sa campagne, et le
// pli rejouait la saison sans eux — un territoire qu'il avait achevé redevenait envahi, et les coups des autres portés
// au-delà, sur un front qui n'existait plus, ne comptaient plus. Une saison simulée à six joueurs passait de neuf
// territoires libérés à aucun quand le plus assidu s'en allait. Ses coups restent, sans son nom : « Un résistant ».
test('un profil supprimé ne fait pas reculer la carte : ses coups restent, sans son nom, même après un redémarrage', async () => {
  const horloge = { t: VEILLE }
  const banc = await demarrer({ baseDeLaCampagne: baseDeLInvasion(), horlogeDuJour: () => ++horloge.t })
  try {
    const admin = await connexionAnimateur(banc.url)
    const lea = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')
    const nina = await inscrireProfil(banc.url, 'nina', 'Nina', '🐼')
    const vue = async (cookie: string) => (await lire<VueDeLInvasion>(banc, '/api/campagne/invasion', cookie)).corps
    assert.equal((await poster(banc, '/api/admin/invasion', { jour: '2026-12-19', jours: 16, emprise: { 1: 30 } }, admin)).status, 200)
    horloge.t = a(1, 10)

    // Léa entame l'Irlande, Nina l'achève.
    const sien = await poster<AssautVu>(banc, '/api/campagne/invasion/assaut', { territoire: 'irlande', front: 'irlande' }, lea)
    const { base } = await jouer(banc, lea, sien.corps, [4])
    const celui = await poster<AssautVu>(banc, '/api/campagne/invasion/assaut', { territoire: 'irlande', front: 'irlande' }, nina)
    await jouer(banc, nina, celui.corps)
    const avant = await vue(lea)
    const irlande = territoireDe(avant, 'irlande')
    assert.equal(irlande.libere?.dernier?.prenom, 'Nina')
    const idDeNina = irlande.libere!.dernier!.id
    assert.equal(avant.liberes, 1)
    assert.equal(territoireDe(avant, 'canada').auFront, true)

    // Nina supprimée : l'Irlande reste libre, le Canada au front, et sa part reste au tableau d'honneur, sans son nom.
    assert.equal((await poster(banc, `/api/admin/profils/${idDeNina}`, undefined, admin, 'DELETE')).status, 200)
    const verifier = async (quand: string) => {
      const apres = await vue(lea)
      const libre = territoireDe(apres, 'irlande')
      assert.equal(libre.emprise, 0, quand)
      assert.equal(apres.liberes, 1, quand)
      assert.equal(territoireDe(apres, 'canada').auFront, true, quand)
      assert.equal(libre.libere?.dernier?.prenom, 'Un résistant', quand)
      assert.equal(libre.libere?.par, 2, quand)
      // Comme un masqué : il ne prend la place de personne au tableau d'honneur, et compte parmi ceux qui y ont aidé.
      assert.deepEqual(
        libre.honneurs.map(h => ({ qui: h.resistant.prenom, repris: h.repris, rang: h.rang })),
        [{ qui: 'Léa', repris: base + ASSAUT_REUSSI, rang: 1 }],
        quand,
      )
      assert.equal(libre.contributeurs, 2, quand)
      assert.equal(apres.sesAssauts, 1, quand)
      // Aux héros de même : le Libérateur sans lui, le Bélier à Léa seule.
      const heros = (await lire<HerosDeLaSaison>(banc, '/api/campagne/invasion/heros', lea)).corps
      assert.deepEqual(heros.categories.find(c => c.cle === 'liberateur')!.tous, [], quand)
      assert.deepEqual(heros.categories.find(c => c.cle === 'belier')!.tous.map(l => l.resistant.prenom), ['Léa'], quand)
      assert.equal(heros.resistants, 2, quand)
    }
    await verifier('juste après la suppression')
    // Rien de Nina ne reste en base : ses coups sont gardés sous un nom tiré au hasard, sans son identifiant.
    const db = new Database(banc.quizDbUrl.replace(/^file:/, ''))
    try {
      const gardes = db.prepare('SELECT * FROM invasion_partis').all() as Record<string, unknown>[]
      assert.equal(gardes.length, 1, 'son assaut, gardé')
      assert.ok(!JSON.stringify(gardes).includes(idDeNina), 'sans son identifiant')
      assert.equal((db.prepare("SELECT COUNT(*) AS n FROM campagne_series WHERE profile_id = ?").get(idDeNina) as { n: number }).n, 0, 'sa campagne est partie')
    } finally {
      db.close()
    }
    // Un redémarrage relit ce qui est gardé : la carte ne recule pas davantage.
    await banc.redemarrer()
    await verifier('après un redémarrage')
  } finally {
    await banc.close()
  }
})

// Le butin à la clôture (le 17 décembre 2026) : la saison close, il ne se donnait plus qu'une fois — à la plaque, à la
// première lecture d'après sa fin. Une distribution déjà en route à cet instant, ou un rangement tombé, et rien ne le
// redonnait : qui avait mené son cinquième assaut dans les dernières minutes pouvait ne jamais le recevoir. Il se
// redonne à chaque lecture de la carte tant que la saison se montre, comme pendant qu'elle tourne.
test('le butin se donne encore la saison close : un rangement tombé à la plaque se reprend à la lecture suivante', async () => {
  const dossier = mkdtempSync(path.join(tmpdir(), 'invasion-butin-'))
  const client = createClient({ url: `file:${path.join(dossier, 'base.db')}` })
  const horloge = { t: VEILLE }
  const assauts: AssautLu[] = []
  const journal = { versionDesAssauts: 0, assautsDeLaSaison: () => assauts }
  const ranges: string[] = []
  let panne = true
  const store = new InvasionStore({
    porte: { client, maintenant: () => ++horloge.t, lireAvecLeJournal: async () => ({ lus: [], journal }) } as never,
    campagne: { sesAssauts: async () => ({ enCours: null, duJour: 0, charge: null }), marchesDesSujets: async () => new Map() } as never,
    resistants: async ids => new Map(ids.map(id => [id, { prenom: id, avatar: '🦊' }])),
    butin: {
      ranger: async (qui, _sous, cles) => {
        if (panne) throw new Error('la base se tait')
        ranges.push(...cles.map(c => `${qui}|${c}`))
        return [...cles]
      },
      deja: (qui, cle) => ranges.includes(`${qui}|${cle}`),
    },
  })
  try {
    await store.init()
    // Un jour, l'emprise à un partout : chaque bonne réponse libère un territoire.
    await store.programmer({ jour: '2026-12-19', jours: 1, emprise: { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1 } })
    const saison = (await store.pageDuQg()).saisons[0]
    // Léa en libère sept, un assaut chacun : elle a aidé, et le premier palier du butin tombe.
    for (let i = 0; i < 7; i++) {
      const le = a(1, 10) + i * 60_000
      const etat = etatDeLaSaison({ debut: saison.debut, fin: saison.fin, emprise: saison.emprise }, assauts, le)
      const x = TERRITOIRES.find(t => !t.bastion && etat.territoires.get(t.cle)!.auFront)!
      assauts.push({ id: `a${i}`, qui: 'lea', territoire: x.cle, front: x.fronts[0], debut: le, reponses: [{ le: le + 1000, juste: true, niveau: 'facile' }], breche: false, fin: le + 1000 })
      journal.versionDesAssauts++
    }
    // Personne n'a lu la carte pendant la saison. Close, sa première lecture écrit la plaque et donne le butin — la base
    // se tait : rien n'est rangé.
    horloge.t = a(2, 9)
    const close = await store.vueDuJoueur('lea')
    assert.equal(close.ouverte, false)
    assert.notEqual(close.butin.find(b => b.objet === 'fond')?.le ?? null, null, 'le palier est tombé')
    await store.butinRange()
    assert.deepEqual(ranges, [])
    // La base revenue, la lecture suivante le donne, une fois.
    panne = false
    await store.vueDuJoueur('lea')
    await store.butinRange()
    assert.deepEqual(ranges, [`lea|${CLES_DU_BUTIN.fond}`])
    await store.vueDuJoueur('lea')
    await store.butinRange()
    assert.deepEqual(ranges, [`lea|${CLES_DU_BUTIN.fond}`], 'pas deux fois')
  } finally {
    client.close()
    rmSync(dossier, { recursive: true, force: true })
  }
})

// Un assaut en route à la fin de la saison (le 17 décembre 2026) : ses réponses passaient encore, payées et dites
// « −3 d'emprise », quand la carte, figée à la fin, n'en comptait plus une. Passé la fin, il s'arrête là, comme une
// charge à minuit : ce qu'il a repris reste, la réponse se refuse en le disant, et rien ne s'écrit.
test('un assaut en route à la fin de la saison s’arrête là : sa réponse d’après se refuse, ce qu’il a repris reste', async () => {
  const horloge = { t: VEILLE }
  const banc = await demarrer({ baseDeLaCampagne: baseDeLInvasion(), horlogeDuJour: () => ++horloge.t })
  try {
    const admin = await connexionAnimateur(banc.url)
    const lea = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')
    const vue = async () => (await lire<VueDeLInvasion>(banc, '/api/campagne/invasion', lea)).corps
    assert.equal((await poster(banc, '/api/admin/invasion', { jour: '2026-12-19', jours: 16, emprise: { 1: 30 } }, admin)).status, 200)
    // Le dernier soir, à 23 h 58 : deux réponses justes.
    horloge.t = a(16, 23) + 58 * 60_000
    const depart = await poster<AssautVu>(banc, '/api/campagne/invasion/assaut', { territoire: 'irlande', front: 'irlande' }, lea)
    assert.equal(depart.status, 200, JSON.stringify(depart.corps))
    let assaut = depart.corps
    const repondre = (q: NonNullable<AssautVu['question']>) =>
      poster<ReponseDAssautALaCarte & { error?: string }>(banc, `/api/campagne/invasion/assaut/${assaut.id}/reponse`, { index: q.index, choix: q.reponses.findIndex(r => r.startsWith('Bonne')) }, lea)
    for (let i = 0; i < 2; i++) {
      const r = await repondre(assaut.question!)
      assert.equal(r.status, 200, JSON.stringify(r.corps))
      assaut = r.corps.assaut
    }
    const avant = territoireDe(await vue(), 'irlande').emprise
    assert.ok(avant < 30, 'ses deux réponses ont repris')
    // Minuit passe : la saison est finie, sa réponse d'après se refuse, et l'assaut s'arrête là.
    horloge.t = a(17, 0) + 60_000
    const apres = await repondre(assaut.question!)
    assert.equal(apres.status, 400)
    assert.match(apres.corps.error!, /saison est finie/)
    const db = new Database(banc.quizDbUrl.replace(/^file:/, ''))
    try {
      const serie = db.prepare('SELECT position, finie_le FROM campagne_series WHERE id = ?').get(assaut.id) as { position: number; finie_le: number | null }
      assert.equal(serie.position, 2, 'rien d’écrit')
      assert.notEqual(serie.finie_le, null, 'il s’arrête là')
      assert.equal((db.prepare('SELECT COUNT(*) AS n FROM campagne_reponses WHERE serie_id = ?').get(assaut.id) as { n: number }).n, 2)
    } finally {
      db.close()
    }
    const close = await vue()
    assert.equal(close.ouverte, false)
    assert.equal(close.enCours, null)
    assert.equal(territoireDe(close, 'irlande').emprise, avant, 'ce qu’il a repris reste')
  } finally {
    await banc.close()
  }
})
