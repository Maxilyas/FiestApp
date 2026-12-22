// Les règles pures de l'Invasion (`shared/invasion.ts`, le choix du
// propriétaire du 6 décembre 2026 ; la maquette et le plan :
// `retours/2026-12-06/l-invasion/`) : la carte, puis le pli qui fait la
// saison — une règle à la fois, l'horloge à la main. Rien ne se compte à
// côté : ce que la carte devient se relit des assauts et de leurs réponses.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { lireLaBase } from '../src/core/baseCampagne'
import { niveauDeQuestion, type Niveau } from '../../shared/campagne'
import { SUJETS, sujetsDe } from '../../shared/sujets'
import { jourDe } from '../../shared/jour'
import { COMPAGNONS_DE_LA_BOUTIQUE, COMPAGNON_DE_L_INVASION, compagnon, compagnonMontre, pourLAvoir } from '../../shared/compagnons'
import { avatarDeLAlbum, pagesDeLAlbum } from '../../shared/album'
import { CLE_DE_LA_TERRE, FONDS, fondsMontres, fondsOuverts } from '../../shared/fonds'
import { CLE_DE_LA_MEMOIRE, LEGENDAIRE_DE_L_INVASION, PRIX_DES_GRANDS_PRIX, estUneVoieRangee, legendaire, legendairesVisibles } from '../../shared/legendaires'
import { CLE_DU_SIGNAL, THEMES, enBoutique, themeGagne, themesMontres } from '../../shared/themes'
import { etapesDeLaPiste } from '../../shared/pistes'
import { HAUTS_FAITS_DE_CARRIERE } from '../../shared/hautsfaits'
import { pliDAvantLesBatailles } from './pliDAvantLesBatailles'
import { readFileSync } from 'node:fs'
import {
  minuitApres,
  recalageDeLAssaut,
  vueApresLaFin,
  type AssautVu,
  type EtatDeLaSaison,
  BATAILLE,
  ECHELLE_DE_LA_CHARGE,
  QUESTIONS_D_UNE_CHARGE,
  VIES_D_UNE_CHARGE,
  RESERVE_D_UNE_BATAILLE,
  etatDeLaCharge,
  OBJECTIF_PAR_TETE,
  bonusDit,
  ceQuiManqueALaBataille,
  frontsDeLaFiche,
  frontsOfferts,
  surpriseDuJour,
  lectureDeLaSaison,
  REPRISE_DE_REFERENCE_PAR_JOUR,
  BORNES_DU_REGLAGE,
  PAS_DU_REGLAGE,
  EMPRISE_PAR_ANNEAU,
  ANNEAUX,
  type Anneau,
  sujetTireAuSort,
  resteAVoter,
  voteASignaler,
  voteVuApresLaFeuille,
  cleDuVote,
  candidatsAuTirage,
  HORS_DU_TIRAGE,
  estTireeAuSort,
  CANDIDATS_DE_LA_SURPRISE,
  ECARTES_DE_LA_SURPRISE,
  JOURS_D_UNE_SURPRISE,
  TERRITOIRES_A_SURPRISE,
  tombeAuBonus,
  issueDuVote,
  tientUneBataille,
  type BatailleLue,
  ASSAUT_REUSSI,
  BASE,
  CLES_DU_BUTIN,
  HEROS_MONTRES,
  aLaPlaceDuDernier,
  tableauDHonneur,
  NOMS_DU_BUTIN,
  PALIERS_DU_BUTIN,
  ROUTES_DE_LA_CARTE,
  TERRITOIRES,
  VAISSEAU,
  VAISSEAU_A,
  assautsDuJour,
  butinDe,
  etatDeLaSaison,
  jourDeLaSaison,
  regleDeLAnneau,
  territoire,
  vaisseauDeLaSaison,
  voisinsDe,
  type AssautLu,
  type EmpriseDesAnneaux,
  type SaisonLue,
} from '../../shared/invasion'

const MINUTE = 60_000
const HEURE = 60 * MINUTE
const JOUR = 24 * HEURE
// La saison des vacances de Noël : du samedi 19 décembre 2026 à minuit
// (Paris, UTC+1 l'hiver) au lundi 4 janvier 2027 à minuit.
const DEBUT = Date.UTC(2026, 11, 18, 23, 0)
const FIN = Date.UTC(2027, 0, 3, 23, 0)
/** Le jour `n` de la saison (1 = le 19 décembre), à `h` heures de Paris. */
const a = (n: number, h: number, m = 0) => DEBUT + (n - 1) * JOUR + h * HEURE + m * MINUTE

// L'Europe à 250 : les comptes des épreuves sont écrits pour elle, quel que soit l'office que le calibrage règle
// (`EMPRISE_PAR_ANNEAU`, 200 depuis le 6 décembre 2026, 220 depuis le renfort du 12 décembre).
const saison = (emprise?: EmpriseDesAnneaux): SaisonLue => ({ debut: DEBUT, fin: FIN, emprise: { 1: 250, ...emprise } })

let numero = 0
/** Un assaut : ses réponses une minute l'une après l'autre, fini à sa dixième. */
function assaut(qui: string, cle: string, debut: number, reponses: readonly (readonly [Niveau, boolean])[], options: { front?: string; breche?: boolean } = {}): AssautLu {
  numero += 1
  const x = territoire(cle)!
  const rep = reponses.map(([niveau, juste], i) => ({ le: debut + (i + 1) * MINUTE, juste, niveau }))
  return {
    id: `a${String(numero).padStart(4, '0')}`,
    qui,
    territoire: cle,
    front: options.front ?? x.fronts[0],
    debut,
    reponses: rep,
    breche: options.breche ?? false,
    fin: rep.length === 10 ? rep[rep.length - 1].le : null,
  }
}
const justes = (n: number, niveau: Niveau = 'facile') => Array.from({ length: n }, () => [niveau, true] as const)
const fausses = (n: number) => Array.from({ length: n }, () => ['facile', false] as const)
const reussi = (niveau: Niveau = 'facile') => [...justes(7, niveau), ...fausses(3)]
/**
 * Une charge (le 14 décembre 2026) : sur le thème de la bataille, ses réponses une minute l'une après l'autre, finie à
 * sa troisième erreur ou au bout de l'échelle (`etatDeLaCharge`).
 */
function charge(qui: string, cle: string, debut: number, reponses: readonly (readonly [Niveau, boolean])[], front = 'asterix'): AssautLu {
  const a = assaut(qui, cle, debut, reponses, { front })
  return { ...a, charge: true, fin: etatDeLaCharge(reponses.map(([, j]) => j)).finie ? a.reponses[a.reponses.length - 1].le : null }
}

const emprise = (etat: ReturnType<typeof etatDeLaSaison>, cle: string) => etat.territoires.get(cle)!.emprise

// ── La carte ──────────────────────────────────────────────────────────────

test('la carte : vingt-cinq pays et le vaisseau, chaque route entre deux lieux connus, tout pays atteignable depuis la France', () => {
  assert.equal(TERRITOIRES.length, 26)
  assert.equal(TERRITOIRES.filter(x => x.cle !== VAISSEAU).length, 25)
  const lieux = new Set([BASE.cle, ...TERRITOIRES.map(x => x.cle)])
  for (const [p, q] of ROUTES_DE_LA_CARTE) {
    assert.ok(lieux.has(p) && lieux.has(q), `${p} — ${q}`)
    assert.ok(voisinsDe(p).includes(q) && voisinsDe(q).includes(p), `${p} — ${q} dans les deux sens`)
  }
  assert.deepEqual(voisinsDe(VAISSEAU), [], 'le vaisseau s’ouvre au nombre, pas par une route')
  const vus = new Set<string>([BASE.cle])
  const file: string[] = [BASE.cle]
  while (file.length) for (const v of voisinsDe(file.shift()!)) if (!vus.has(v)) vus.add(v), file.push(v)
  for (const x of TERRITOIRES) if (x.cle !== VAISSEAU) assert.ok(vus.has(x.cle), `${x.cle} atteignable`)
})

// Les trois places d'un territoire (le 13 décembre 2026) : son pays, son thème natif quand le lien se comprend en une
// seconde, son front de la saison. « Aucun sujet ne sert deux fois » valait jusque-là ; le propriétaire l'a levé par
// décision de produit (« j'aimerais que les thèmes soient bien en rapport avec le pays », « Comme c'est un event de
// Noël, j'aimerais avoir tous les thèmes de Noël ») : un même thème sert désormais plusieurs territoires. Ce n'est pas
// une assertion affaiblie pour passer — ce qu'elle gardait, qu'un front ait de quoi tirer, l'épreuve d'après le garde
// pour la somme de ses territoires.
test('la carte : le pays d’abord, deux ou trois fronts du catalogue, jamais deux fois le même sur un territoire', () => {
  const sujets = new Map(SUJETS.map(s => [s.cle, s]))
  for (const x of TERRITOIRES) {
    if (x.cle !== VAISSEAU) {
      assert.equal(x.fronts[0], x.cle, `${x.cle} : son pays d’abord`)
      assert.equal(sujets.get(x.cle)?.famille, 'pays', `${x.cle} est un sujet de pays`)
      assert.ok(x.fronts.slice(1).every(f => sujets.get(f)?.famille !== 'pays'), `${x.cle} : un seul pays, le sien`)
    } else {
      assert.ok(x.fronts.every(f => sujets.get(f)?.famille !== 'pays'), 'le vaisseau-mère n’a pas de pays')
    }
    assert.ok(x.fronts.length === 2 || x.fronts.length === 3, `${x.cle} : deux ou trois fronts`)
    assert.equal(new Set(x.fronts).size, x.fronts.length, `${x.cle} : pas deux fois le même sujet`)
    for (const f of x.fronts) assert.ok(sujets.has(f), `${x.cle} : le sujet ${f} existe`)
    assert.ok(x.x > 0 && x.x < 100 && x.y > 0 && x.y < 100, `${x.cle} sur la carte`)
  }
})

test('la base livrée : chaque front tient le mélange de chacun de ses territoires, deux fois chacun', () => {
  const parSujet = new Map<string, Map<Niveau, number>>()
  for (const q of lireLaBase().questions) {
    const niveau = niveauDeQuestion(q.meta.difficulte)
    for (const s of sujetsDe(q.meta)) {
      const n = parSujet.get(s) ?? new Map<Niveau, number>()
      n.set(niveau, (n.get(niveau) ?? 0) + 1)
      parSujet.set(s, n)
    }
  }
  // Ce qu'un front partagé doit tenir, marche par marche : la somme, sur ses territoires, de deux fois le mélange de
  // leur anneau — deux territoires joués le même jour ne se prennent pas leurs questions.
  const besoin = new Map<string, { territoires: string[]; parNiveau: Map<Niveau, number> }>()
  for (const x of TERRITOIRES) {
    for (const f of x.fronts) {
      const b = besoin.get(f) ?? { territoires: [], parNiveau: new Map<Niveau, number>() }
      b.territoires.push(x.cle)
      for (const [niveau, k] of Object.entries(regleDeLAnneau(x.anneau).melange) as [Niveau, number][]) b.parNiveau.set(niveau, (b.parNiveau.get(niveau) ?? 0) + 2 * k)
      besoin.set(f, b)
    }
  }
  for (const [f, { territoires, parNiveau }] of besoin) {
    for (const [niveau, il] of parNiveau) {
      const tenues = parSujet.get(f)?.get(niveau) ?? 0
      assert.ok(tenues >= il, `${f} (${territoires.join(', ')}) : ${tenues} questions ${niveau}, il en faut ${il}`)
    }
  }
})

test('les anneaux : dix questions, sept pour réussir, plus dur à mesure qu’on s’éloigne', () => {
  let avant = 0
  for (const anneau of [1, 2, 3, 4, 5] as const) {
    const regle = regleDeLAnneau(anneau)
    const total = Object.values(regle.melange).reduce((n, k) => n + (k ?? 0), 0)
    assert.equal(total, 10)
    assert.equal(regle.seuil, 7)
    const poids = (regle.melange.facile ?? 0) * 1 + (regle.melange.moyen ?? 0) * 2 + (regle.melange.difficile ?? 0) * 3 + (regle.melange.expert ?? 0) * 4
    assert.ok(poids > avant, `l’anneau ${anneau} est plus dur que le précédent`)
    avant = poids
  }
  assert.equal(regleDeLAnneau(1).sansVraiFaux, false)
  assert.equal(regleDeLAnneau(2).sansVraiFaux, true)
})

// ── Le pli ────────────────────────────────────────────────────────────────

test('avant le premier assaut : tout est envahi, le front touche la France', () => {
  const etat = etatDeLaSaison(saison(), [], a(1, 9))
  assert.equal(etat.liberes, 0)
  const front = [...etat.territoires.values()].filter(e => e.auFront).map(e => e.cle).sort()
  assert.deepEqual(front, ['espagne', 'irlande', 'italie', 'pays-bas', 'royaume-uni'])
  assert.equal(emprise(etat, 'irlande'), 250)
  assert.equal(etat.vaisseauOuvert, false)
})

test('une bonne réponse retire son emprise à l’instant, à la mesure de sa marche ; une fausse ne retire rien', () => {
  const x = assaut('lea', 'irlande', a(1, 10), [['facile', true], ['facile', true], ['moyen', true], ['facile', false], ['difficile', true], ['expert', true]])
  const pendant = etatDeLaSaison(saison(), [x], a(1, 10, 3))
  assert.equal(emprise(pendant, 'irlande'), 250 - 1 - 1 - 2, 'la barre baisse pendant l’assaut')
  const apres = etatDeLaSaison(saison(), [x], a(1, 11))
  assert.equal(emprise(apres, 'irlande'), 250 - 1 - 1 - 2 - 3 - 5)
  assert.deepEqual(apres.parAssaut.get(x.id), { base: 12, bonus: 0, reussi: 0, tirGroupe: 0, enAttente: 0, tombe: 12 })
})

test('un assaut réussi rapporte de plus à sa septième bonne réponse', () => {
  const x = assaut('lea', 'irlande', a(1, 10), reussi())
  const etat = etatDeLaSaison(saison(), [x], a(1, 11))
  assert.equal(emprise(etat, 'irlande'), 250 - 7 - ASSAUT_REUSSI)
  assert.equal(etat.parAssaut.get(x.id)!.reussi, ASSAUT_REUSSI)
})

test('la brèche d’un assaut réussi : ×2 sur son front, un jour, à partir de la fin de son assaut — rien sur les autres fronts', () => {
  const maitre = assaut('ines', 'irlande', a(1, 9), reussi(), { front: 'halloween', breche: true })
  const apres = assaut('malik', 'irlande', a(1, 12), justes(3), { front: 'halloween' })
  const ailleurs = assaut('malik', 'irlande', a(1, 14), justes(2), { front: 'noel-chants' })
  const etat = etatDeLaSaison(saison(), [maitre, apres, ailleurs], a(1, 18))
  // L'assaut qui l'ouvre lui-même : sa brèche s'ouvre à sa fin, il n'en profite pas.
  assert.equal(etat.parAssaut.get(maitre.id)!.tombe, 7 + ASSAUT_REUSSI)
  // Après lui, sur son front : la brèche (×2).
  assert.deepEqual(etat.parAssaut.get(apres.id), { base: 3, bonus: 3, reussi: 0, tirGroupe: 0, enAttente: 0, tombe: 6 })
  // Sur un autre front du même territoire : rien.
  assert.equal(etat.parAssaut.get(ailleurs.id)!.tombe, 2)
  assert.equal(etat.breches.length, 1, 'la brèche est ouverte le soir même')
  assert.equal(etatDeLaSaison(saison(), [maitre], a(2, 10)).breches.length, 0, 'et refermée au bout d’un jour')
})

test('le tir groupé : au troisième résistant du jour, ce qui est tombé gagne un quart, et ce qui suit aussi', () => {
  const lea = assaut('lea', 'irlande', a(1, 10), justes(2))
  const nina = assaut('nina', 'irlande', a(1, 11), justes(2))
  const paul = assaut('paul', 'irlande', a(1, 12), justes(2))
  const avant = etatDeLaSaison(saison(), [lea, nina, paul], a(1, 11, 30))
  assert.equal(emprise(avant, 'irlande'), 246)
  const etat = etatDeLaSaison(saison(), [lea, nina, paul], a(1, 13))
  assert.equal(emprise(etat, 'irlande'), 250 - 2 * 1.25 * 3)
  for (const x of [lea, nina, paul]) assert.equal(etat.parAssaut.get(x.id)!.tirGroupe, 0.5, x.qui)
  // Le lendemain, deux seulement : pas de tir groupé.
  const demain = etatDeLaSaison(saison(), [lea, nina, assaut('lea', 'irlande', a(2, 10), justes(2)), assaut('nina', 'irlande', a(2, 11), justes(2))], a(2, 13))
  assert.equal(emprise(demain, 'irlande'), 250 - 8)
})

test('un territoire tombe à zéro : le surplus se perd, ses voisins passent au front, la suite ne compte plus', () => {
  const x = assaut('lea', 'irlande', a(1, 10), [['moyen', true], ['moyen', true], ['moyen', true]])
  const etat = etatDeLaSaison(saison({ 1: 3 }), [x], a(1, 11))
  const irlande = etat.territoires.get('irlande')!
  assert.equal(irlande.emprise, 0)
  assert.deepEqual(irlande.libere, { le: a(1, 10, 2), dernier: 'lea', par: ['lea'] })
  assert.equal(etat.parAssaut.get(x.id)!.tombe, 3, 'le surplus s’est perdu')
  assert.equal(etat.liberes, 1)
  assert.equal(etat.territoires.get('canada')!.auFront, true, 'l’Atlantique s’ouvre')
  assert.equal(irlande.auFront, false)
})

test('un bastion ne cède qu’à une escouade : trois assauts réussis en quarante-huit heures font tout tomber d’un coup, à son bonus', () => {
  const s = saison({ 1: 1, 2: 100 })
  const ouvrir = [assaut('lea', 'royaume-uni', a(1, 8), justes(1)), assaut('lea', 'pays-nordiques', a(1, 8, 30), justes(1))]
  const p1 = assaut('lea', 'russie', a(1, 10), reussi())
  const p2 = assaut('nina', 'russie', a(2, 9), reussi())
  const p3 = assaut('paul', 'russie', a(2, 20), reussi())
  const attente = etatDeLaSaison(s, [...ouvrir, p1, p2], a(2, 19))
  const russie = attente.territoires.get('russie')!
  assert.equal(russie.auFront, true)
  assert.equal(russie.emprise, 100, 'les dégâts attendent')
  assert.deepEqual(russie.escouade && { reussis: russie.escouade.reussis, enAttente: russie.escouade.enAttente }, { reussis: ['lea', 'nina'], enAttente: 24 })
  assert.equal(attente.parAssaut.get(p1.id)!.enAttente, 12)

  const tombee = etatDeLaSaison(s, [...ouvrir, p1, p2, p3], a(2, 21))
  assert.equal(emprise(tombee, 'russie'), 100 - 3 * (7 * 1.5 + ASSAUT_REUSSI))
  assert.equal(tombee.territoires.get('russie')!.escouade, null)
  assert.deepEqual(tombee.parAssaut.get(p1.id), { base: 7, bonus: 3.5, reussi: ASSAUT_REUSSI, tirGroupe: 0, enAttente: 0, tombe: 15.5 })
})

// Le propriétaire, le 7 décembre 2026 : « mettre en valeur justement les actions des gens qui aident à l'effort de
// guerre » — chacun sa part de ce qui est tombé, pas seulement le dernier coup.
test('la part de chacun : ce qu’il a repris, tir groupé compris, ses coups, ses brèches ; et la chronique, datée', () => {
  const lea = assaut('lea', 'irlande', a(1, 10), reussi())
  const nina = assaut('nina', 'irlande', a(1, 11), justes(3))
  const paul = assaut('paul', 'irlande', a(1, 12), justes(5, 'moyen'))
  const maitre = assaut('ines', 'royaume-uni', a(1, 13), reussi(), { breche: true })
  const etat = etatDeLaSaison(saison({ 1: 30 }), [lea, nina, paul, maitre], a(1, 18))
  // L'Irlande, à trente : Léa 12 (sept justes et sa réussite), Nina 3, puis Paul, le troisième du jour — le tir groupé
  // ajoute un quart à leurs coups d'avant, qui reste à eux —, et son coup qui la fait tomber, le surplus perdu.
  const sur = etat.reprisSur.get('irlande')!
  assert.equal(sur.get('lea'), 12 + 3)
  assert.equal(sur.get('nina'), 3 + 0.75)
  assert.equal(sur.get('paul'), 30 - 15 - 3.75)
  assert.equal([...sur.values()].reduce((n, x) => n + x, 0), 30, 'tout ce qui est tombé est à quelqu’un, rien de plus')
  assert.deepEqual(etat.parts.get('paul'), { repris: 11.25, coups: 1, breches: 0, escouades: 0, jours: 1, assauts: 1, territoires: ['irlande'] })
  assert.equal(etat.parts.get('ines')!.breches, 1)
  assert.equal(etat.parts.get('ben'), undefined, 'qui n’a pas joué n’a pas de part')
  // La chronique, dans l'ordre du temps : le coup du jour — l'assaut fini qui a repris le plus, celui de Léa (15, tir
  // groupé compris, devant les 12 d'Inès), daté de sa fin —, la libération, la brèche.
  assert.deepEqual(
    etat.evenements.map(e => e.sorte),
    ['coup-du-jour', 'liberation', 'breche'],
  )
  assert.deepEqual(etat.evenements.find(e => e.sorte === 'liberation'), { sorte: 'liberation', le: paul.reponses[4].le, territoire: 'irlande', qui: 'paul', par: 3 })
  const coup = etat.evenements.find(e => e.sorte === 'coup-du-jour')
  assert.deepEqual(coup && { qui: coup.qui, repris: coup.repris, le: coup.le }, { qui: 'lea', repris: 15, le: lea.fin })
  // Pas encore joué : rien.
  assert.deepEqual(etatDeLaSaison(saison(), [], a(0, 10)).evenements, [])
})

test('une escouade complète se dit dans la chronique, ses trois résistants nommés, et compte dans leur part', () => {
  const s = saison({ 1: 1, 2: 1000 })
  const ouvrir = [assaut('lea', 'royaume-uni', a(1, 8), justes(1)), assaut('lea', 'pays-nordiques', a(1, 8, 30), justes(1))]
  const trois = [assaut('lea', 'russie', a(1, 10), reussi()), assaut('nina', 'russie', a(2, 9), reussi()), assaut('paul', 'russie', a(2, 20), reussi())]
  const etat = etatDeLaSaison(s, [...ouvrir, ...trois], a(2, 22))
  const escouade = etat.evenements.find(e => e.sorte === 'escouade')
  assert.deepEqual(escouade && { territoire: escouade.territoire, quis: escouade.quis }, { territoire: 'russie', quis: ['lea', 'nina', 'paul'] })
  for (const qui of ['lea', 'nina', 'paul']) assert.equal(etat.parts.get(qui)!.escouades, 1, qui)
  assert.equal(etat.parts.get('lea')!.jours, 1)
})

test('une escouade échue fait tomber ses dégâts sans son bonus : une bonne réponse compte toujours', () => {
  const s = saison({ 1: 1, 2: 100 })
  const ouvrir = [assaut('lea', 'royaume-uni', a(1, 8), justes(1)), assaut('lea', 'pays-nordiques', a(1, 8, 30), justes(1))]
  const p1 = assaut('lea', 'russie', a(1, 10), reussi())
  const p2 = assaut('nina', 'russie', a(2, 9), reussi())
  const avant = etatDeLaSaison(s, [...ouvrir, p1, p2], a(3, 9))
  assert.equal(emprise(avant, 'russie'), 100)
  const echue = etatDeLaSaison(s, [...ouvrir, p1, p2], a(3, 11))
  assert.equal(emprise(echue, 'russie'), 76)
  assert.equal(echue.territoires.get('russie')!.escouade, null)
})

// Le 22 décembre 2026 : à la vraie carte de la saison de Noël, qui complétait l'escouade d'un 10 sur 10 lisait « −0
// d'emprise reprise » — les coups gardés tombaient dans l'ordre, les premiers prenaient toute l'emprise —, et la
// chronique donnait la libération à qui avait raté son assaut avant lui.
test('une escouade qui libère : chacun sa part de ce qu’elle gardait, et le dernier coup à qui l’a complétée', () => {
  const s = saison({ 1: 1, 2: 31 })
  const ouvrir = [assaut('lea', 'royaume-uni', a(1, 8), justes(1)), assaut('lea', 'pays-nordiques', a(1, 8, 30), justes(1))]
  // Léa et Nina réussissent, Hugo rate (4 sur 10), puis Paul complète : 15,5 + 15,5 + 6 + 15,5 pour 31 d'emprise.
  const p1 = assaut('lea', 'russie', a(1, 10), reussi())
  const p2 = assaut('nina', 'russie', a(1, 12), reussi())
  const rate = assaut('hugo', 'russie', a(2, 9), justes(4))
  const p3 = assaut('paul', 'russie', a(2, 20), reussi())
  const etat = etatDeLaSaison(s, [...ouvrir, p1, p2, rate, p3], a(2, 21))
  const russie = etat.territoires.get('russie')!
  assert.equal(russie.emprise, 0)
  assert.equal(russie.libere?.dernier, 'paul', 'le dernier coup est à qui l’a complétée')
  assert.deepEqual(russie.libere?.par, ['lea', 'nina', 'hugo', 'paul'])
  const part = 31 / (3 * 15.5 + 6)
  const sur = etat.reprisSur.get('russie')!
  for (const [qui, garde] of [['lea', 15.5], ['nina', 15.5], ['hugo', 6], ['paul', 15.5]] as const) assert.ok(Math.abs(sur.get(qui)! - garde * part) < 1e-9, `${qui} : ${sur.get(qui)}`)
  assert.ok(Math.abs([...sur.values()].reduce((n, x) => n + x, 0) - 31) < 1e-9, 'tout ce qui est tombé est à quelqu’un, rien de plus')
  assert.ok(etat.parAssaut.get(p3.id)!.tombe > 9)
  assert.equal(etat.parts.get('paul')!.coups, 1)
  assert.equal(etat.parts.get('hugo')!.coups, 0)
})

// Le 22 décembre 2026 aussi : le vaisseau-mère est un bastion, et ses derniers assauts attendaient une échéance que la
// fin de la saison ne laissait pas venir.
test('la saison finie, ce qu’une escouade ouverte gardait tombe, sans son bonus : rien ne se perd', () => {
  const s = saison({ 1: 1, 2: 100 })
  const ouvrir = [assaut('lea', 'royaume-uni', a(1, 8), justes(1)), assaut('lea', 'pays-nordiques', a(1, 8, 30), justes(1))]
  const derniers = [assaut('lea', 'russie', FIN - 20 * HEURE, reussi()), assaut('nina', 'russie', FIN - 10 * HEURE, justes(4))]
  const avant = etatDeLaSaison(s, [...ouvrir, ...derniers], FIN - 1000)
  assert.equal(avant.territoires.get('russie')!.escouade?.enAttente, 16)
  for (const batailles of [[], [bataille(16)]]) {
    const close = etatDeLaSaison(s, [...ouvrir, ...derniers], FIN, batailles)
    assert.equal(close.territoires.get('russie')!.escouade, null)
    assert.equal(emprise(close, 'russie'), emprise(avant, 'russie') - 16)
    assert.equal(close.parAssaut.get(derniers[0].id)!.enAttente, 0)
  }
  // Assez pour l'abattre : elle est libre, et la plaque le dira.
  const juste = etatDeLaSaison(saison({ 1: 1, 2: 16 }), [...ouvrir, ...derniers], FIN)
  assert.equal(juste.territoires.get('russie')!.libere?.le, FIN)
})

test('la riposte : un front que personne n’a touché ni la veille ni le jour même regagne 5 % à minuit ; jamais la première nuit', () => {
  const x = assaut('lea', 'irlande', a(1, 10), justes(2))
  assert.equal(emprise(etatDeLaSaison(saison(), [x], a(2, 12)), 'irlande'), 248, 'touchée la veille')
  assert.equal(emprise(etatDeLaSaison(saison(), [x], a(3, 23)), 'irlande'), 248, 'la nuit d’après le deuxième jour : touchée la veille')
  assert.equal(emprise(etatDeLaSaison(saison(), [x], a(4, 12)), 'irlande'), 250, 'deux jours sans personne : +12,5, jamais au-delà du plein')
  const y = assaut('lea', 'irlande', a(1, 10), justes(20).slice(0, 10).map(() => ['expert', true] as const))
  assert.equal(emprise(etatDeLaSaison(saison(), [y], a(4, 12)), 'irlande'), 250 - 50 - ASSAUT_REUSSI + 12.5)
})

test('le vaisseau s’ouvre à vingt territoires ; le butin tombe à 7, 13 et 19, l’avatar au vaisseau abattu — à qui a aidé', () => {
  const s = saison({ 1: 1, 2: 1, 3: 1, 4: 1, 5: 1 })
  const ordre: string[] = []
  const vus = new Set<string>([BASE.cle])
  const file: string[] = [BASE.cle]
  while (file.length) for (const v of voisinsDe(file.shift()!)) if (!vus.has(v)) vus.add(v), file.push(v), ordre.push(v)
  const joueurs = ['lea', 'nina', 'paul']
  const assauts: AssautLu[] = []
  let quand = a(1, 6)
  const liberer = (cle: string) => {
    const x = territoire(cle)!
    if (!x.bastion) assauts.push(assaut(joueurs[assauts.length % 3], cle, (quand += 15 * MINUTE), justes(1)))
    else for (const qui of joueurs) assauts.push(assaut(qui, cle, (quand += 15 * MINUTE), reussi()))
  }
  for (const cle of ordre.slice(0, VAISSEAU_A - 1)) liberer(cle)
  assert.deepEqual(vaisseauDeLaSaison(etatDeLaSaison(s, assauts, quand + HEURE)), { ouvertPar: null, tombePar: null }, 'dix-neuf : il ne s’ouvre pas')
  liberer(ordre[VAISSEAU_A - 1])
  const vingt = etatDeLaSaison(s, assauts, quand + HEURE)
  assert.equal(vingt.liberes, VAISSEAU_A)
  assert.equal(vingt.vaisseauOuvert, true)
  assert.equal(vingt.territoires.get(VAISSEAU)!.auFront, true)
  assert.deepEqual(vingt.butin.map(b => b.objet), ['fond', 'theme', 'compagnon'])
  // La plaque nomme qui l'a ouvert — le vingtième coup de grâce —, puis qui l'a abattu.
  const ouvreur = vingt.territoires.get(ordre[VAISSEAU_A - 1])!.libere!.dernier
  assert.ok(joueurs.includes(ouvreur))
  assert.deepEqual(vaisseauDeLaSaison(vingt), { ouvertPar: ouvreur, tombePar: null })
  liberer(VAISSEAU)
  const fin = etatDeLaSaison(s, assauts, quand + HEURE)
  assert.equal(fin.vaisseauTombe, true)
  assert.deepEqual(vaisseauDeLaSaison(fin), { ouvertPar: ouvreur, tombePar: fin.territoires.get(VAISSEAU)!.libere!.dernier })
  assert.deepEqual(fin.butin.map(b => b.objet), PALIERS_DU_BUTIN.map(p => p.objet))
  assert.deepEqual(butinDe(fin, 'lea'), ['fond', 'theme', 'compagnon', 'avatar'])
  const quatre = [1, 2, 3, 4].map(i => assaut('timide', 'irlande', a(1, 5, i), fausses(1)))
  const avecLui = etatDeLaSaison(s, [...assauts, ...quatre], quand + HEURE)
  assert.deepEqual(butinDe(avecLui, 'timide'), [], 'quatre assauts ne suffisent pas')
})

test('le pli ne dépend pas de l’ordre où il reçoit les assauts', () => {
  const assauts = [
    assaut('lea', 'irlande', a(1, 10), reussi()),
    assaut('nina', 'irlande', a(1, 10), justes(4, 'moyen')),
    assaut('paul', 'irlande', a(1, 11), reussi('difficile')),
    assaut('lea', 'espagne', a(2, 10), justes(3)),
  ]
  const un = etatDeLaSaison(saison({ 1: 40 }), assauts, a(3, 0))
  const deux = etatDeLaSaison(saison({ 1: 40 }), [...assauts].reverse(), a(3, 0))
  assert.deepEqual([...deux.territoires.entries()], [...un.territoires.entries()])
  assert.deepEqual([...deux.parAssaut.entries()].sort(), [...un.parAssaut.entries()].sort())
})

test('les jours de Paris : trois assauts par jour comptés à minuit de Paris, seize jours de saison', () => {
  const tard = assaut('lea', 'irlande', a(1, 23, 30), fausses(1))
  const minuitPasse = assaut('lea', 'irlande', a(2, 0, 30), fausses(1))
  assert.equal(assautsDuJour([tard, minuitPasse], 'lea', '2026-12-19'), 1)
  assert.equal(assautsDuJour([tard, minuitPasse], 'lea', '2026-12-20'), 1)
  assert.deepEqual(jourDeLaSaison(saison(), a(1, 0, 1)), { jour: 1, sur: 16 })
  assert.deepEqual(jourDeLaSaison(saison(), a(8, 12)), { jour: 8, sur: 16 })
  assert.deepEqual(jourDeLaSaison(saison(), a(16, 23)), { jour: 16, sur: 16 })
})

// L'avatar du butin (le lot 4) : sa clé est celle que l'Invasion range, écrite deux fois — `shared/legendaires.ts` ne
// charge pas toute la carte — ; secret, il ne se montre qu'à qui l'a, et jamais un Grand Prix ne le met en jeu.
test('l’avatar du butin : la Mémoire du monde, secrète, sa seule voie la chute du vaisseau-mère', () => {
  assert.equal(CLE_DE_LA_MEMOIRE, CLES_DU_BUTIN.avatar)
  const l = legendaire(LEGENDAIRE_DE_L_INVASION)!
  assert.equal(l.nom, NOMS_DU_BUTIN.avatar)
  assert.ok(l.secret && l.invasion)
  assert.ok(!PRIX_DES_GRANDS_PRIX.includes(LEGENDAIRE_DE_L_INVASION), 'jamais mis en jeu par un Grand Prix')
  assert.ok(!legendairesVisibles([]).some(x => x.key === LEGENDAIRE_DE_L_INVASION), 'tu à qui ne l’a pas')
  assert.ok(legendairesVisibles([LEGENDAIRE_DE_L_INVASION]).some(x => x.key === LEGENDAIRE_DE_L_INVASION), 'montré à qui l’a')
  assert.ok(estUneVoieRangee(CLES_DU_BUTIN.avatar), 'une voie rangée, pas un trophée')
})

// Le fond du butin : sa ligne rangée l'ouvre, et seule elle ; tu à qui ne l'a pas — la collection, la loge et
// l'album du style passent par `fondsMontres`.
test('le fond du butin : la Terre rallumée, ouverte par sa ligne rangée, tue à qui ne l’a pas', () => {
  assert.equal(CLE_DE_LA_TERRE, CLES_DU_BUTIN.fond)
  const f = FONDS.find(x => x.invasion)!
  assert.equal(f.key, 'terre-rallumee')
  assert.equal(f.nom, NOMS_DU_BUTIN.fond)
  const rien = { niveau: 100, jour: { joues: 999, victoires: 999 }, recompenses: new Map<string, number>(), maitres: 12, puits: 999 }
  assert.ok(!fondsOuverts(rien).includes('terre-rallumee'), 'rien d’autre ne l’ouvre')
  assert.ok(fondsOuverts({ ...rien, recompenses: new Map([[CLES_DU_BUTIN.fond, 1]]) }).includes('terre-rallumee'))
  for (const puits of [false, true]) {
    assert.ok(!fondsMontres([], puits).some(x => x.invasion), `tu, le puits ${puits ? 'ouvert' : 'scellé'}`)
    assert.ok(fondsMontres(['terre-rallumee'], puits).some(x => x.invasion), `montré à qui l’a, le puits ${puits ? 'ouvert' : 'scellé'}`)
  }
})

// Le compagnon du butin : hors de la boutique (et donc du coffre et d'« À la une »), refusé à l'achat comme s'il
// n'existait pas, et tu à qui ne l'a pas — la galerie, « Tes compagnons », l'album.
test('le compagnon du butin : le Transfuge, hors de la boutique, tu à qui ne l’a pas', () => {
  const t = compagnon(COMPAGNON_DE_L_INVASION)!
  assert.equal(t.nom, NOMS_DU_BUTIN.compagnon)
  assert.ok(t.invasion)
  assert.ok(!COMPAGNONS_DE_LA_BOUTIQUE.includes(t), 'jamais en boutique')
  assert.equal(pourLAvoir(t), 'Ce compagnon n’existe pas')
  assert.ok(!compagnonMontre(t, []) && compagnonMontre(t, ['transfuge']))
  assert.ok(COMPAGNONS_DE_LA_BOUTIQUE.every(c => compagnonMontre(c, [])), 'les autres se montrent à tous')
  const sans = { legendaires: [], niveau: 1, compagnons: [] } as never
  const avec = { legendaires: [], niveau: 1, compagnons: [{ compagnon: 'transfuge', rang: 0 }] } as never
  const dans = (p: never) => pagesDeLAlbum(p).flatMap(page => page.avatars.map(a => a.avatar.cle))
  assert.ok(!dans(sans).some(c => c.startsWith('cp:transfuge-')), 'aucune de ses formes à qui ne l’a pas')
  assert.deepEqual(dans(avec).filter(c => c.startsWith('cp:transfuge-')).sort(), [...t.formes, t.lumiere!].map(f => f.key).sort(), 'ses quatre formes et sa métamorphose à qui l’a')
  assert.deepEqual(avatarDeLAlbum(t.formes[0].key)!.lieux, ['invasion'])
})

// Les paliers du butin, que les textes du fond, du thème et du compagnon disent en toutes lettres : « sept », « treize »,
// « dix-neuf territoires repris ». Un calibrage qui les bouge réécrit ces phrases (`shared/style.ts`, `shared/album.ts`).
test('les paliers du butin, tels que les phrases les disent', () => {
  assert.deepEqual(PALIERS_DU_BUTIN.map(p => [p.objet, p.liberes]), [['fond', 7], ['theme', 13], ['compagnon', 19], ['avatar', null]])
})

// Le thème du butin : sa ligne rangée l'ouvre, et seule elle ; tu à qui ne l'a pas — la collection, la loge et leurs
// comptes passent par `themesMontres` — ; jamais en boutique, jamais sur une piste, qui le nommerait.
test('le thème du butin : le Signal, ouvert par sa ligne rangée, tu à qui ne l’a pas', () => {
  assert.equal(CLE_DU_SIGNAL, CLES_DU_BUTIN.theme)
  const deLInvasion = THEMES.filter(x => x.invasion)
  assert.equal(deLInvasion.length, 1)
  const t = deLInvasion[0]
  assert.equal(t.key, 'lesignal')
  assert.equal(t.nom, NOMS_DU_BUTIN.theme)
  assert.equal(t.rarete, 'legendaire')
  assert.deepEqual(t.gagne?.par, { cle: CLES_DU_BUTIN.theme })
  // Rien d'autre ne l'ouvre : ni les maîtres, ni les trophées, ni la profondeur, ni les autres lignes du butin.
  const tout = new Map<string, number>([['hf:laurier', 999], ['hf:alpiniste:3', 1], ['hf:infatigable:2', 1], [CLES_DU_BUTIN.fond, 1], [CLES_DU_BUTIN.avatar, 1], [CLES_DU_BUTIN.compagnon, 1]])
  assert.ok(!themeGagne(t, { maitres: 12, recompenses: tout, puits: 9999 }), 'rien d’autre ne l’ouvre')
  assert.ok(themeGagne(t, { maitres: 0, recompenses: new Map([[CLES_DU_BUTIN.theme, 1]]) }), 'sa ligne rangée l’ouvre')
  assert.ok(estUneVoieRangee(CLES_DU_BUTIN.theme), 'une voie rangée, pas un trophée')
  for (const puits of [false, true]) {
    assert.ok(!themesMontres([], puits).some(x => x.invasion), `tu, le puits ${puits ? 'ouvert' : 'scellé'}`)
    assert.ok(!themesMontres(undefined, puits).some(x => x.invasion), `tu sans liste, le puits ${puits ? 'ouvert' : 'scellé'}`)
    assert.ok(themesMontres(['velours', 'lesignal'], puits).some(x => x.invasion), `montré à qui l’a, le puits ${puits ? 'ouvert' : 'scellé'}`)
  }
  // Jamais en boutique, en aucune saison.
  for (const jour of ['2026-03-15', '2026-12-25', '2027-07-14']) assert.equal(enBoutique(t, jour), false, jour)
  // Aucune étape d'aucune piste ne le donne : elle le nommerait à qui ne l'a pas.
  const surUnePiste = [...HAUTS_FAITS_DE_CARRIERE.map(h => h.key), 'maitres', 'pages'].flatMap(p => etapesDeLaPiste(p)).filter(e => e.recompenses.some(r => r.cle === t.key))
  assert.equal(surUnePiste.length, 0)
})

test('les héros : la place du dernier montré se compte entière, ses ex æquo cachés compris', () => {
  // Au début d'une saison, au Fidèle : vingt à un jour, deux à deux jours. La liste en reçoit dix — les deux premiers et
  // huit ex æquo —, et la ligne des ex æquo doit en dire vingt (le propriétaire, le 10 décembre 2026 : « si par exemple
  // il y a 20 personnes »).
  const jours = new Map<string, number>([['a', 2], ['b', 2], ...Array.from({ length: 20 }, (_, i) => [`r${i}`, 1] as [string, number])])
  const tout = tableauDHonneur(jours, id => id, () => false, Infinity)
  assert.equal(tableauDHonneur(jours, id => id, () => false, HEROS_MONTRES).length, HEROS_MONTRES)
  assert.equal(aLaPlaceDuDernier(tout, HEROS_MONTRES), 20)
  // Moins de dix : le dernier est le dernier de tous.
  const peu = tableauDHonneur(new Map([['a', 5], ['b', 3], ['c', 3]]), id => id, () => false, Infinity)
  assert.equal(aLaPlaceDuDernier(peu, HEROS_MONTRES), 2)
  // Le dixième seul à sa place : lui seul.
  const distincts = tableauDHonneur(new Map(Array.from({ length: 14 }, (_, i) => [`d${i}`, 100 - i] as [string, number])), id => id, () => false, Infinity)
  assert.equal(aLaPlaceDuDernier(distincts, HEROS_MONTRES), 1)
  // Personne : rien.
  assert.equal(aLaPlaceDuDernier([], HEROS_MONTRES), 0)
})

// ── La bataille du jour (le 13 décembre 2026) ────────────────────────────
//
// Le thème voté la veille, le lieu fixé seul à minuit, tout ce qui tombe ce jour-là sur son territoire attend minuit :
// la jauge pleine et trois résistants, +50 % ; sinon tel quel. Les règles du propriétaire : « je veux mettre en jeu une
// sorte de bataille […] où on peut choisir un thème de notre choix », « un truc un peu épique où tout le monde peut
// rejoindre ».

/** Une bataille figée pour le jour `n` de la saison : son thème, son Général, et l'objectif par tête de son jour. */
const bataille = (n: number, objectif: BatailleLue['objectif'] = { ...OBJECTIF_PAR_TETE }, plus: Partial<BatailleLue> = {}): BatailleLue => ({
  jour: jourDe(a(n, 12)),
  sujet: 'asterix',
  general: 'lea',
  voix: 3,
  objectif,
  bonus: BATAILLE,
  territoire: null,
  ...plus,
})

/** Un hasard qui se rejoue, comme celui du calibrage. */
function hasard(graine: number) {
  let x = graine >>> 0
  return () => {
    x = (x + 0x6d2b79f5) >>> 0
    let t = Math.imul(x ^ (x >>> 15), 1 | x)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** La carte d'un pli, sans dire qui a repris quoi sur les bastions : ce que le partage d'une escouade ne touche pas. */
function sansLesParts(etat: Pick<EtatDeLaSaison, 'territoires' | 'liberes' | 'vaisseauOuvert' | 'vaisseauTombe' | 'breches' | 'butin' | 'assautsDe' | 'evenements' | 'reprisSur'>) {
  const bastion = (cle: string) => territoire(cle)!.bastion
  return {
    territoires: [...etat.territoires.values()].map(e => (bastion(e.cle) ? { ...e, libere: e.libere?.le ?? null } : e)),
    liberes: etat.liberes,
    vaisseau: [etat.vaisseauOuvert, etat.vaisseauTombe],
    breches: etat.breches,
    butin: etat.butin,
    assautsDe: etat.assautsDe,
    evenements: etat.evenements.filter(e => e.sorte !== 'coup-du-jour').map(e => (e.sorte === 'liberation' && bastion(e.territoire) ? { sorte: e.sorte, le: e.le, territoire: e.territoire } : e)),
    // Sur un bastion, le total repris ; ailleurs, la part de chacun.
    reprisSur: new Map([...etat.reprisSur].map(([cle, sur]) => [cle, bastion(cle) ? Math.round([...sur.values()].reduce((n, x) => n + x, 0) * 1e6) / 1e6 : sur])),
  }
}

test('une saison sans bataille se replie à l’identique du pli d’avant les batailles', () => {
  // Des saisons au hasard, assez serrées pour tout traverser : des libérations, des bastions et leurs escouades — complètes
  // ou échues —, des brèches, des ripostes, le vaisseau ; comparées au pli d'avant, gardé mot pour mot dans le dépôt.
  const NIVEAUX: Niveau[] = ['facile', 'moyen', 'difficile', 'expert']
  let entieres = 0
  for (const graine of [1, 2, 3, 4, 5, 6]) {
    const r = hasard(graine)
    const s = saison({ 1: 12, 2: 18, 3: 20, 4: 20, 5: 30 })
    const assauts: AssautLu[] = []
    for (let jour = 1; jour <= 9; jour++) {
      for (let k = 0; k < 14; k++) {
        const t = a(jour, 7) + Math.floor(r() * 16 * HEURE)
        const etat = etatDeLaSaison(s, assauts, t)
        const fronts = [...etat.territoires.values()].filter(e => e.auFront)
        if (fronts.length === 0) break
        const cible = fronts[Math.floor(r() * fronts.length)].cle
        const x = territoire(cible)!
        const reponses = Array.from({ length: 10 }, () => [NIVEAUX[Math.floor(r() * 4)], r() < 0.7] as [Niveau, boolean])
        assauts.push(assaut(`p${Math.floor(r() * 8)}`, cible, t, reponses, { front: x.fronts[Math.floor(r() * x.fronts.length)], breche: r() < 0.15 }))
      }
    }
    for (const instant of [a(1, 23), a(2, 20), a(3, 12), a(6, 2), a(9, 23), FIN + JOUR]) {
      const neuf = etatDeLaSaison(s, assauts, instant)
      const avant = pliDAvantLesBatailles(s, assauts, instant)
      const { batailles, bataille: duJour, ...reste } = neuf
      const quand = `graine ${graine}, à ${new Date(instant).toISOString()}`
      // Une escouade qui libère son bastion partage autrement ce qui tombe depuis le 22 décembre 2026 — chacun à
      // proportion, le dernier coup à qui l'a complétée. Les parts seules : la carte, elle, reste la même au bit près, et
      // tant qu'aucun bastion n'est tombé, tout l'est.
      if (![...neuf.territoires.values()].some(e => e.libere && territoire(e.cle)!.bastion)) {
        entieres += 1
        assert.deepEqual(reste, avant, quand)
      }
      assert.deepEqual(sansLesParts(neuf), sansLesParts(avant as unknown as EtatDeLaSaison), quand)
      assert.deepEqual(batailles, [])
      assert.equal(duJour, null)
    }
    assert.ok(etatDeLaSaison(s, assauts, FIN).liberes > 3, `graine ${graine} : la saison a bougé`)
  }
  assert.ok(entieres > 0, 'des saisons comparées en entier')
})

test('la bataille : son lieu se fixe à minuit — l’ennemi le plus fort du front, l’ordre de la carte à égalité', () => {
  // Au premier jour, tout l'anneau 1 à 250 : l'Irlande, la première de la carte.
  assert.equal(etatDeLaSaison(saison(), [], a(1, 9), [bataille(1)]).bataille?.territoire, 'irlande')
  // L'Irlande entamée la veille : le Royaume-Uni, le premier de ceux qui tiennent encore tout.
  const entamee = [assaut('lea', 'irlande', a(1, 10), justes(3))]
  assert.equal(etatDeLaSaison(saison(), entamee, a(2, 9), [bataille(2)]).bataille?.territoire, 'royaume-uni')
  // Le lieu ne se vote pas : l'ouverture, seule, peut le prendre — un voisin de la France.
  assert.equal(etatDeLaSaison(saison(), [], a(1, 9), [bataille(1, undefined, { territoire: 'italie' })]).bataille?.territoire, 'italie')
})

test('la bataille : un bastion du front d’abord, le plus tenu, et l’ordre de la carte entre deux bastions égaux', () => {
  const ouvrir = (qui: string) => [
    assaut(qui, 'royaume-uni', a(1, 8), justes(5)),
    assaut(qui, 'pays-nordiques', a(1, 8, 30), justes(5)),
    assaut(qui, 'irlande', a(1, 9), justes(5)),
    assaut(qui, 'canada', a(1, 9, 30), justes(4)),
  ]
  // La Russie, un bastion à 3, passe devant l'Allemagne et ses 5 : un bastion du front d'abord.
  const sansAmerique = ouvrir('lea').slice(0, 2)
  assert.equal(etatDeLaSaison(saison({ 1: 5, 2: 3, 3: 4 }), sansAmerique, a(2, 9), [bataille(2)]).bataille?.territoire, 'russie')
  // Les États-Unis à 4, la Russie à 3 : le bastion le plus tenu.
  assert.equal(etatDeLaSaison(saison({ 1: 5, 2: 3, 3: 4 }), ouvrir('lea'), a(2, 9), [bataille(2)]).bataille?.territoire, 'etats-unis')
  // Tous deux à 4 : la Russie, la première de la carte.
  assert.equal(etatDeLaSaison(saison({ 1: 5, 2: 4, 3: 4 }), ouvrir('lea'), a(2, 9), [bataille(2)]).bataille?.territoire, 'russie')
})

test('la bataille : seules les charges la font — elles attendent minuit, l’assaut ordinaire sur son lieu tombe tout de suite ; gagnée, en double d’un coup, le tir groupé par-dessus', () => {
  // La veille, trois résistants viennent : l'objectif, trois têtes à trois bonnes réponses.
  const veille = ['lea', 'nina', 'paul'].map((qui, i) => assaut(qui, 'espagne', a(1, 10 + i), fausses(1)))
  const charges = ['lea', 'nina', 'paul'].map((qui, i) => charge(qui, 'irlande', a(2, 10 + i), justes(3)))
  // Hugo mène un assaut ordinaire sur l'Irlande, après eux : il tombe tout de suite, ne compte pas à la jauge, et ne fait
  // pas de lui un résistant de la bataille.
  const hugo = assaut('hugo', 'irlande', a(2, 15), justes(3), { front: 'irlande' })
  const b = [bataille(2, { 1: 3 })]
  const tous = [...veille, ...charges, hugo]
  const pendant = etatDeLaSaison(saison(), tous, a(2, 23), b)
  assert.equal(emprise(pendant, 'irlande'), 250 - 3 * 1.25, 'l’assaut ordinaire est tombé, au tir groupé du jour ; les charges attendent')
  assert.deepEqual(pendant.bataille && { ou: pendant.bataille.territoire, justes: pendant.bataille.justes, objectif: pendant.bataille.objectif, resistants: pendant.bataille.resistants, issue: pendant.bataille.issue }, {
    ou: 'irlande',
    justes: 9,
    objectif: 9,
    resistants: ['lea', 'nina', 'paul'],
    issue: 'en-cours',
  })
  assert.equal(pendant.parAssaut.get(charges[0].id)!.enAttente, 3)
  assert.equal(pendant.parAssaut.get(hugo.id)!.enAttente, 0)
  assert.equal(pendant.bataille!.enAttente, 9)
  const apres = etatDeLaSaison(saison(), tous, a(3, 1), b)
  // Chaque charge : 3 au barème, en double (×2, le choix du propriétaire du 13 décembre 2026), puis le tir groupé du jour
  // (+25 %). L'assaut d'Hugo, lui, ne prend pas le ×2.
  assert.equal(BATAILLE, 2)
  assert.equal(emprise(apres, 'irlande'), 250 - 3 * 1.25 - 3 * (3 * 2 * 1.25))
  assert.deepEqual(apres.parAssaut.get(charges[0].id), { base: 3, bonus: 3, reussi: 0, tirGroupe: 1.5, enAttente: 0, tombe: 7.5 })
  assert.deepEqual(apres.parAssaut.get(hugo.id), { base: 3, bonus: 0, reussi: 0, tirGroupe: 0.75, enAttente: 0, tombe: 3.75 })
  assert.equal(apres.bataille, null)
  assert.deepEqual(apres.batailles.map(x => x.issue), ['gagnee'])
  // Le coup tombé à minuit, que la carte du lendemain raconte : ce que les charges y ont fait tomber d'un coup.
  assert.equal(apres.batailles[0].tombe, 3 * 7.5)
  assert.equal(pendant.bataille!.tombe, 0, 'rien avant minuit')
  // La chronique : la bataille du jour, son Général et son thème, à minuit ; gagnée, ceux qui ont chargé, au minuit suivant.
  const faits = apres.evenements.filter(e => e.sorte === 'bataille' || e.sorte === 'bataille-gagnee')
  assert.deepEqual(faits.map(e => e.sorte), ['bataille', 'bataille-gagnee'])
  assert.deepEqual(faits[0], { sorte: 'bataille', le: DEBUT + JOUR, jour: jourDe(a(2, 12)), territoire: 'irlande', sujet: 'asterix', general: 'lea' })
  assert.deepEqual(faits[1].sorte === 'bataille-gagnee' && { le: faits[1].le, quis: faits[1].quis }, { le: DEBUT + 2 * JOUR, quis: ['lea', 'nina', 'paul'] })
  // Une charge reste un assaut pour le reste : ceux qui l'ont menée sont des résistants du territoire, ce jour-là.
  assert.deepEqual(pendant.territoires.get('irlande')!.resistantsDuJour, ['lea', 'nina', 'paul', 'hugo'])
})

test('la bataille perdue : la jauge pas pleine, ou moins de trois charges — tout tombe tel quel, rien ne se perd', () => {
  const veille = ['lea', 'nina', 'paul'].map((qui, i) => assaut(qui, 'espagne', a(1, 10 + i), fausses(1)))
  const b = [bataille(2, { 1: 3 })]
  // Huit sur neuf : tenue. Le tir groupé reste — trois y sont venus.
  const huit = [charge('lea', 'irlande', a(2, 10), justes(3)), charge('nina', 'irlande', a(2, 11), justes(3)), charge('paul', 'irlande', a(2, 12), justes(2))]
  const tenue = etatDeLaSaison(saison(), [...veille, ...huit], a(3, 1), b)
  assert.equal(emprise(tenue, 'irlande'), 250 - 8 * 1.25)
  assert.deepEqual(tenue.batailles.map(x => x.issue), ['tenue'])
  assert.equal(tenue.batailles[0].tombe, 8 * 1.25, 'tenue, le coup tombe tel quel')
  assert.deepEqual(tenue.evenements.find(e => e.sorte === 'bataille-tenue'), { sorte: 'bataille-tenue', le: DEBUT + 2 * JOUR, jour: jourDe(a(2, 12)), territoire: 'irlande', sujet: 'asterix' })
  // Dix bonnes réponses, la jauge pleine — mais deux charges : un joueur seul, ou deux, ne la gagnent pas.
  const deux = [charge('lea', 'irlande', a(2, 10), justes(5)), charge('nina', 'irlande', a(2, 11), justes(5))]
  const aDeux = etatDeLaSaison(saison(), [...veille, ...deux], a(3, 1), b)
  assert.equal(aDeux.batailles[0].justes, 10)
  assert.equal(aDeux.batailles[0].issue, 'tenue')
  assert.equal(emprise(aDeux, 'irlande'), 240)
  // Trois résistants sur le territoire, mais deux charges : Paul, venu en assaut ordinaire, n'en est pas. Tenue — et le
  // tir groupé, lui, compte les trois.
  const paul = assaut('paul', 'irlande', a(2, 12), justes(1), { front: 'irlande' })
  const sansLui = etatDeLaSaison(saison(), [...veille, ...deux, paul], a(3, 1), b)
  assert.deepEqual(sansLui.batailles[0].resistants, ['lea', 'nina'])
  assert.equal(sansLui.batailles[0].issue, 'tenue')
  assert.equal(emprise(sansLui, 'irlande'), 250 - 11 * 1.25)
  // Trois résistants, ce sont trois charges menées — même sans une bonne réponse : la troisième la gagne.
  const zero = charge('paul', 'irlande', a(2, 12), fausses(3))
  const avecLui = etatDeLaSaison(saison(), [...veille, ...deux, zero], a(3, 1), b)
  assert.deepEqual(avecLui.batailles[0].resistants, ['lea', 'nina', 'paul'])
  assert.equal(avecLui.batailles[0].issue, 'gagnee')
  assert.equal(emprise(avecLui, 'irlande'), 250 - 10 * 2 * 1.25)
})

test('la bataille : l’objectif compte les venus de la veille, charges comprises, trois têtes au moins, à la règle figée avec elle', () => {
  const cinq = ['a', 'b', 'c', 'd', 'e'].map((qui, i) => assaut(qui, 'espagne', a(1, 8 + i), fausses(1)))
  // Cinq venus la veille, à treize par tête — la règle d'office — : 65.
  assert.equal(etatDeLaSaison(saison(), cinq, a(2, 9), [bataille(2)]).bataille?.objectif, 5 * OBJECTIF_PAR_TETE[1])
  // À la règle figée avec la bataille, pas à celle du code : 5 × 2.
  assert.equal(etatDeLaSaison(saison(), cinq, a(2, 9), [bataille(2, { 1: 2 })]).bataille?.objectif, 10)
  // Un sixième, venu la veille seulement pour sa charge : il compte.
  const six = [...cinq, charge('f', 'irlande', a(1, 14), justes(2))]
  assert.equal(etatDeLaSaison(saison(), six, a(2, 9), [bataille(1, { 1: 2 }), bataille(2, { 1: 2 })]).bataille?.objectif, 12)
  // Un seul venu : trois têtes.
  assert.equal(etatDeLaSaison(saison(), cinq.slice(0, 1), a(2, 9), [bataille(2, { 1: 2 })]).bataille?.objectif, 6)
  // Le premier jour, personne la veille : trois têtes.
  assert.equal(etatDeLaSaison(saison(), [], a(1, 9), [bataille(1, { 1: 2 })]).bataille?.objectif, 6)
})

test('la charge ne prend ni brèche ni prime de réussite ; l’assaut sous une brèche, sur le lieu de la bataille, tombe tout de suite à ×2', () => {
  // La veille au soir, un assaut ouvre une brèche sur Halloween, en Irlande — sans rien y reprendre : elle reste à 250, et
  // la bataille s'y livre.
  const veille = [assaut('nina', 'espagne', a(1, 10), fausses(1)), assaut('paul', 'espagne', a(1, 11), fausses(1))]
  const maitre = assaut('ines', 'irlande', a(1, 20), fausses(10), { front: 'halloween', breche: true })
  const sousLaBreche = assaut('lea', 'irlande', a(2, 8), justes(4), { front: 'halloween' })
  const charges = [charge('lea', 'irlande', a(2, 9), justes(8)), charge('nina', 'irlande', a(2, 10), justes(4)), charge('paul', 'irlande', a(2, 11), justes(4))]
  const b = [bataille(2, { 1: 3 })]
  const tous = [...veille, maitre, sousLaBreche, ...charges]
  const pendant = etatDeLaSaison(saison(), tous, a(2, 23), b)
  // L'assaut sous la brèche est tombé à ×2, sans attendre minuit, et le tir groupé l'a rejoint au troisième venu.
  assert.equal(pendant.parAssaut.get(sousLaBreche.id)!.tombe, 4 * 2 * 1.25)
  assert.equal(emprise(pendant, 'irlande'), 250 - 4 * 2 * 1.25)
  const etat = etatDeLaSaison(saison(), tous, a(3, 1), b)
  assert.equal(etat.batailles[0].territoire, 'irlande')
  assert.equal(etat.batailles[0].issue, 'gagnee')
  assert.equal(etat.batailles[0].justes, 16)
  // La charge de Léa : huit bonnes réponses, en double, sans la prime de sa septième, sans la brèche ouverte sur l'Irlande.
  assert.deepEqual(etat.parAssaut.get(charges[0].id), { base: 8, bonus: 8, reussi: 0, tirGroupe: 4, enAttente: 0, tombe: 20 })
  assert.equal(etat.parAssaut.get(charges[1].id)!.tombe, 4 * 2 * 1.25)
  assert.equal(emprise(etat, 'irlande'), 250 - 10 - 16 * 2 * 1.25)
})

test('la bataille sur un bastion : son escouade s’ouvre et se complète comme un autre jour, les charges attendent minuit à part', () => {
  const s = saison({ 1: 1, 2: 100 })
  const ouvrir = [assaut('lea', 'royaume-uni', a(1, 8), justes(1)), assaut('lea', 'pays-nordiques', a(1, 8, 30), justes(1))]
  const p1 = assaut('lea', 'russie', a(1, 10), reussi())
  const jour = ['lea', 'nina', 'paul'].map((qui, i) => assaut(qui, 'russie', a(2, 9 + i), reussi()))
  const charges = ['hugo', 'ines', 'camille'].map((qui, i) => charge(qui, 'russie', a(2, 14 + i), justes(3)))
  const b = [bataille(2, { 2: 3 })]
  const tous = [...ouvrir, p1, ...jour, ...charges]
  const avant = etatDeLaSaison(s, tous, a(2, 20), b)
  const russie = avant.territoires.get('russie')!
  assert.equal(avant.bataille?.territoire, 'russie')
  // L'escouade d'hier s'est complétée sous la bataille, au troisième assaut réussi : tout ce qu'elle gardait est tombé
  // à ×1,5, le tir groupé pour ceux du jour.
  assert.deepEqual(avant.evenements.filter(e => e.sorte === 'escouade').map(e => e.sorte === 'escouade' && e.quis), [['lea', 'nina', 'paul']])
  assert.equal(russie.escouade, null)
  const escouade = 7 * 1.5 + ASSAUT_REUSSI
  assert.equal(russie.emprise, 100 - escouade - 3 * escouade * 1.25)
  assert.equal(avant.bataille?.enAttente, 9, 'les charges seules attendent minuit')
  assert.deepEqual(avant.bataille?.resistants, ['hugo', 'ines', 'camille'])
  // À minuit, gagnée (9 sur 9, trois charges) : les charges tombent en double, au tir groupé du jour.
  const apres = etatDeLaSaison(s, tous, a(3, 9), b)
  assert.equal(apres.batailles[0].issue, 'gagnee')
  assert.equal(emprise(apres, 'russie'), 100 - escouade - 3 * escouade * 1.25 - 3 * (3 * 2 * 1.25))
  // Le lendemain, un coup sur la Russie rouvre une escouade, comme avant.
  const lendemain = etatDeLaSaison(s, [...tous, assaut('nina', 'russie', a(3, 10), justes(1))], a(3, 12), b)
  assert.ok(lendemain.territoires.get('russie')!.escouade)
})

test('la bataille du dernier jour se dénoue à la fin de la saison', () => {
  const veille = ['lea', 'nina', 'paul'].map((qui, i) => assaut(qui, 'espagne', a(15, 10 + i), fausses(1)))
  const jour = ['lea', 'nina', 'paul'].map((qui, i) => charge(qui, 'irlande', a(16, 10 + i), justes(1)))
  const b = [bataille(16, { 1: 1 })]
  const pendant = etatDeLaSaison(saison(), [...veille, ...jour], a(16, 23), b)
  assert.equal(emprise(pendant, 'irlande'), 250)
  const finie = etatDeLaSaison(saison(), [...veille, ...jour], FIN + JOUR, b)
  assert.equal(emprise(finie, 'irlande'), 250 - 3 * 2 * 1.25)
  assert.equal(finie.evenements.find(e => e.sorte === 'bataille-gagnee')?.le, FIN)
  // Arrêtée au QG en plein jour : elle se dénoue à l'instant de l'arrêt.
  const arretee = etatDeLaSaison({ ...saison(), fin: a(16, 22) }, [...veille, ...jour], a(16, 23), b)
  assert.equal(arretee.batailles[0].issue, 'gagnee')
  assert.equal(emprise(arretee, 'irlande'), 250 - 3 * 2 * 1.25)
})

test('le lieu libéré dans la journée : la bataille continue, et à minuit le coup tombe sur l’ennemi le plus fort du front', () => {
  // La veille, trois résistants : l'objectif, trois têtes à trois bonnes réponses.
  const veille = ['lea', 'nina', 'paul'].map((qui, i) => assaut(qui, 'espagne', a(1, 10 + i), fausses(1)))
  // Le matin, cinq assauts ordinaires d'expertes libèrent l'Irlande, le lieu de la bataille, avant midi.
  const matin = ['hugo', 'ines', 'theo', 'zoe', 'max'].map((qui, i) => assaut(qui, 'irlande', a(2, 8 + i), justes(10, 'expert'), { front: 'irlande' }))
  const b = [bataille(2, { 1: 3 })]
  const libere = etatDeLaSaison(saison(), [...veille, ...matin], a(2, 13), b)
  assert.equal(libere.bataille?.territoire, 'irlande')
  assert.ok(libere.territoires.get('irlande')!.libere, 'le lieu de la bataille est tombé à midi')
  // L'après-midi, les charges comptent encore : la jauge, et ce qu'elles reprennent attend minuit.
  const gagnante = ['lea', 'nina', 'paul'].map((qui, i) => charge(qui, 'irlande', a(2, 14 + i), justes(3)))
  const pendant = etatDeLaSaison(saison(), [...veille, ...matin, ...gagnante], a(2, 23), b)
  assert.deepEqual([pendant.bataille?.justes, pendant.bataille?.resistants], [9, ['lea', 'nina', 'paul']])
  assert.equal(pendant.parAssaut.get(gagnante[0].id)!.enAttente, 3)
  // À minuit, gagnée : le coup tombe en double, le tir groupé du jour par-dessus, sur l'ennemi le plus fort du front —
  // la règle même du lieu, sans ouverture —, et les parts de chacun vont là-bas.
  const apres = etatDeLaSaison(saison(), [...veille, ...matin, ...gagnante], a(3, 1), b)
  const menee = apres.batailles[0]
  assert.equal(menee.issue, 'gagnee')
  assert.equal(menee.territoire, 'irlande', 'la bataille garde son lieu')
  const cible = menee.tombeSur!
  assert.ok(cible && cible !== 'irlande', `le coup est tombé sur ${cible}`)
  const avant = pendant.territoires.get(cible)!
  assert.ok([...pendant.territoires.values()].filter(e => e.auFront && !e.libere).every(e => e.emprise <= avant.emprise), 'l’ennemi le plus fort du front')
  assert.equal(menee.tombe, 3 * (3 * 2 * 1.25))
  assert.deepEqual(apres.parAssaut.get(gagnante[0].id), { base: 3, bonus: 3, reussi: 0, tirGroupe: 1.5, enAttente: 0, tombe: 7.5 })
  assert.equal(apres.reprisSur.get(cible)?.get('lea'), 7.5)
  const fait = apres.evenements.find(e => e.sorte === 'bataille-gagnee')
  assert.deepEqual(fait && fait.sorte === 'bataille-gagnee' && [fait.territoire, fait.tombeSur], ['irlande', cible])
  // Tenue, deux charges seulement : tout tombe tel quel, sur la même cible.
  const tenue = etatDeLaSaison(saison(), [...veille, ...matin, ...gagnante.slice(0, 2)], a(3, 1), b)
  assert.deepEqual([tenue.batailles[0].issue, tenue.batailles[0].tombeSur, tenue.batailles[0].tombe], ['tenue', cible, 2 * 3 * 1.25])
  // Une bataille dont le lieu tient le soir : rien de neuf, pas de `tombeSur`.
  const ordinaire = etatDeLaSaison(saison(), [...veille, ...gagnante], a(3, 1), b)
  assert.equal('tombeSur' in ordinaire.batailles[0], false)
})

test('le lieu libéré et plus aucun front : le coup de la bataille se perd, sans rien casser', () => {
  // Toute la carte à une d'emprise : le jour de la bataille, on libère tout ce qui est au front, jusqu'au vaisseau.
  const s = saison({ 1: 1, 2: 1, 3: 1, 4: 1, 5: 1 })
  const b = [bataille(2, { 1: 3 })]
  const assauts: AssautLu[] = []
  let t = a(2, 8)
  for (let tour = 0; tour < 40; tour++) {
    const fronts = [...etatDeLaSaison(s, assauts, t, b).territoires.values()].filter(e => e.auFront && !e.libere)
    if (fronts.length === 0) break
    // Un bastion ne cède qu'à son escouade : trois résistants qui y réussissent leur assaut.
    for (const e of fronts) for (const qui of territoire(e.cle)!.bastion ? ['hugo', 'ines', 'theo'] : ['hugo']) assauts.push(assaut(qui, e.cle, (t += MINUTE * 12), reussi(), { front: territoire(e.cle)!.fronts[0] }))
  }
  const libre = etatDeLaSaison(s, assauts, t + HEURE, b)
  assert.equal([...libre.territoires.values()].filter(e => !e.libere).length, 0, 'plus aucun front')
  const charges = ['lea', 'nina', 'paul'].map((qui, i) => charge(qui, 'irlande', t + (i + 1) * HEURE, justes(3)))
  const apres = etatDeLaSaison(s, [...assauts, ...charges], a(3, 1), b)
  const menee = apres.batailles[0]
  assert.deepEqual([menee.territoire, menee.justes, menee.issue, menee.tombeSur, menee.tombe], ['irlande', 9, 'gagnee', null, 0])
  assert.equal(apres.parAssaut.get(charges[0].id)!.enAttente, 0)
  assert.equal(apres.parAssaut.get(charges[0].id)!.tombe, 0)
})

test('la charge d’hier ne fait pas la bataille d’aujourd’hui, ni une charge sur un autre thème ou un autre lieu', () => {
  const veille = ['lea', 'nina', 'paul'].map((qui, i) => assaut(qui, 'espagne', a(1, 10 + i), fausses(1)))
  const b = [bataille(2, { 1: 3 }), bataille(3, { 1: 3 })]
  // Laissée hier à 23 h 50, sa dernière réponse passé minuit : le serveur la tient pour finie ; le pli, lui, fait tomber
  // tel quel ce qu'il lirait, sans la jauge d'aujourd'hui.
  const hier = charge('lea', 'irlande', a(2, 23, 50), justes(12))
  // L'Irlande entamée par la bataille d'hier, celle d'aujourd'hui se livre au Royaume-Uni.
  const lieu = etatDeLaSaison(saison(), [...veille, hier], a(3, 9), b).bataille?.territoire
  assert.equal(lieu, 'royaume-uni')
  const ailleurs = charge('nina', 'irlande', a(3, 10), justes(3))
  const autreTheme = charge('paul', 'royaume-uni', a(3, 11), justes(3), 'disney')
  const etat = etatDeLaSaison(saison(), [...veille, hier, ailleurs, autreTheme], a(3, 20), b)
  assert.equal(etat.bataille?.territoire, 'royaume-uni')
  assert.equal(etat.bataille?.justes, 0)
  assert.deepEqual(etat.bataille?.resistants, [])
  assert.equal(etat.batailles[0].justes, 9, 'hier, ses neuf premières réponses avant minuit')
})

test('le vote : le plus rallié l’emporte, puis la plus ancienne voix ; elle fait le Général du jour', () => {
  assert.equal(issueDuVote([]), null, 'sans voix, pas de bataille')
  assert.deepEqual(issueDuVote([{ qui: 'lea', sujet: 'asterix', pose: 5 }]), { sujet: 'asterix', general: 'lea', voix: 1 })
  // Deux contre un : Harry Potter, et Hugo, qui l'a proposé le premier.
  const deux = [
    { qui: 'lea', sujet: 'asterix', pose: 1 },
    { qui: 'hugo', sujet: 'harry-potter', pose: 2 },
    { qui: 'camille', sujet: 'harry-potter', pose: 3 },
  ]
  assert.deepEqual(issueDuVote(deux), { sujet: 'harry-potter', general: 'hugo', voix: 2 })
  // À égalité, la plus ancienne voix encore posée : Astérix, à Léa.
  assert.deepEqual(issueDuVote([...deux, { qui: 'nina', sujet: 'asterix', pose: 9 }]), { sujet: 'asterix', general: 'lea', voix: 2 })
  // Hugo parti ailleurs : Camille, restée, est la plus ancienne voix sur Harry Potter.
  assert.deepEqual(issueDuVote([deux[0], { qui: 'hugo', sujet: 'pokemon', pose: 10 }, deux[2], { qui: 'nina', sujet: 'harry-potter', pose: 11 }]), { sujet: 'harry-potter', general: 'camille', voix: 2 })
})

test('la charge : six faciles, six moyennes, six difficiles, six expertes, trois vies ; un sujet n’est admis qu’à 12, 12, 12 et 6', () => {
  assert.deepEqual(ECHELLE_DE_LA_CHARGE.map(m => [m.niveau, m.questions]), [['facile', 6], ['moyen', 6], ['difficile', 6], ['expert', 6]])
  assert.equal(QUESTIONS_D_UNE_CHARGE, 24)
  assert.equal(VIES_D_UNE_CHARGE, 3)
  const vrai = (n: number) => Array<boolean>(n).fill(true)
  assert.deepEqual(etatDeLaCharge([]), { vies: 3, finie: false, prochaine: 'facile' })
  // L'échelle, dans l'ordre : la septième question est moyenne, la treizième difficile, la dix-neuvième experte.
  assert.equal(etatDeLaCharge(vrai(5)).prochaine, 'facile')
  assert.equal(etatDeLaCharge(vrai(6)).prochaine, 'moyen')
  assert.equal(etatDeLaCharge(vrai(12)).prochaine, 'difficile')
  assert.equal(etatDeLaCharge(vrai(18)).prochaine, 'expert')
  assert.equal(etatDeLaCharge(vrai(23)).prochaine, 'expert')
  // Au bout de l'échelle, finie, ses vies intactes.
  assert.deepEqual(etatDeLaCharge(vrai(24)), { vies: 3, finie: true, prochaine: null })
  // Une erreur ne fait pas reculer l'échelle : la question suivante est la suivante.
  assert.deepEqual(etatDeLaCharge([true, false, true, false, true, true]), { vies: 1, finie: false, prochaine: 'moyen' })
  // La troisième erreur la finit, où qu'elle soit.
  assert.deepEqual(etatDeLaCharge([false, true, false, false]), { vies: 0, finie: true, prochaine: null })
  assert.deepEqual(RESERVE_D_UNE_BATAILLE, { facile: 12, moyen: 12, difficile: 12, expert: 6 })
  assert.equal(tientUneBataille({ facile: 12, moyen: 12, difficile: 12, expert: 6 }), true)
  assert.equal(tientUneBataille({ facile: 11, moyen: 200, difficile: 200, expert: 200 }), false)
  assert.equal(tientUneBataille({ facile: 200, moyen: 200, difficile: 200, expert: 5 }), false)
  assert.equal(tientUneBataille({ facile: 20, moyen: 20 }), false, 'sans difficiles ni expertes, l’échelle ne monte pas')
  // Sur la base livrée, la plupart des sujets la tiennent : le vote n'est pas un catalogue vide (114 sur 115 le
  // 14 décembre 2026, la même liste qu'à vingt faciles et vingt moyennes).
  const parSujet = new Map<string, Partial<Record<Niveau, number>>>()
  for (const q of lireLaBase().questions) {
    const niveau = niveauDeQuestion(q.meta.difficulte)
    for (const x of sujetsDe(q.meta)) {
      const n = parSujet.get(x) ?? {}
      n[niveau] = (n[niveau] ?? 0) + 1
      parSujet.set(x, n)
    }
  }
  const admis = SUJETS.filter(x => tientUneBataille(parSujet.get(x.cle) ?? {}))
  assert.ok(admis.length >= SUJETS.length * 0.8, `${admis.length} sujets admis sur ${SUJETS.length}`)
})

test('la fiche reprend l’assaut laissé sur le front de la bataille d’hier : ce front en grand, les autres serrés', () => {
  const grece = ['grece', 'mythologie', 'noel-monde']
  // Sans bataille ni reprise : les fronts du territoire, tous à la même taille.
  assert.deepEqual(frontsDeLaFiche(grece, null, null), { tete: null, autres: grece })
  // Un assaut laissé sur un front du territoire : rien ne change.
  assert.deepEqual(frontsDeLaFiche(grece, null, 'mythologie'), { tete: null, autres: grece })
  // La bataille du jour ici : sa charge en grand, même si son thème est aussi un front du territoire — il n'y paraît
  // qu'une fois, en charge.
  assert.deepEqual(frontsDeLaFiche(grece, 'asterix', null), { tete: 'asterix', autres: grece })
  assert.deepEqual(frontsDeLaFiche(grece, 'mythologie', 'mythologie'), { tete: 'mythologie', autres: ['grece', 'noel-monde'] })
  // L'assaut laissé sur un front parti — qui n'est plus d'aucun front ici — se montre, en grand, et se coche.
  assert.deepEqual(frontsDeLaFiche(grece, null, 'asterix'), { tete: 'asterix', autres: grece })
  // Et si une bataille se livre ici ce jour-là, sa charge se serre devant les fronts du territoire.
  assert.deepEqual(frontsDeLaFiche(grece, 'harry-potter', 'asterix'), { tete: 'asterix', autres: ['harry-potter', ...grece] })
})

test('le bonus d’une bataille se dit d’un seul endroit : « ×2 », « en double », et ce qui manque encore', () => {
  // Une seule fonction pour toutes les phrases : « +50 % » codé en dur restait sur six écrans le jour où le bonus changeait.
  assert.equal(bonusDit(1.5), '+50 %')
  assert.equal(bonusDit(1.25), '+25 %')
  assert.equal(bonusDit(2), '×2')
  assert.equal(bonusDit(2.5), '×2,5')
  assert.equal(bonusDit(BATAILLE), '×2')
  assert.equal(tombeAuBonus(2), 'en double')
  assert.equal(tombeAuBonus(1.5), 'à +50 %')
  assert.equal(tombeAuBonus(2.5), 'à ×2,5')
  // La jauge pleine à deux résistants n'est pas gagnée : la page dit ce qui manque, et ne passe pas en or.
  assert.equal(ceQuiManqueALaBataille({ justes: 30, objectif: 28, resistants: 2 }), 'encore un résistant')
  assert.equal(ceQuiManqueALaBataille({ justes: 27, objectif: 28, resistants: 1 }), 'encore 1 bonne réponse et 2 résistants')
  assert.equal(ceQuiManqueALaBataille({ justes: 20, objectif: 28, resistants: 3 }), 'encore 8 bonnes réponses')
  assert.equal(ceQuiManqueALaBataille({ justes: 28, objectif: 28, resistants: 3 }), null)
})

test('les fronts offerts aux assauts un jour : ceux du territoire et la surprise — le thème de la bataille, sur son lieu, n’est qu’une charge', () => {
  const irlande = territoire('irlande')!.fronts
  assert.deepEqual(frontsOfferts('irlande', null), [...irlande])
  assert.deepEqual(frontsOfferts('irlande', { territoire: 'espagne', sujet: 'asterix' }), [...irlande], 'la bataille d’ailleurs n’y est pas')
  assert.deepEqual(frontsOfferts('irlande', { territoire: 'irlande', sujet: 'asterix' }), [...irlande], 'son thème ne se joue qu’en charge')
  assert.deepEqual(frontsOfferts('irlande', { territoire: 'irlande', sujet: irlande[0] }), irlande.slice(1), 'un front du territoire, ce jour-là, n’est plus qu’une charge')
  assert.deepEqual(frontsOfferts('espagne', { territoire: 'irlande', sujet: territoire('espagne')!.fronts[0] }), [...territoire('espagne')!.fronts], 'ailleurs, le même thème reste un front')
  // La surprise du jour en troisième ; le jour d'une bataille sur le même thème, elle n'est qu'une charge.
  const paysBas = territoire('pays-bas')!.fronts
  assert.deepEqual(frontsOfferts('pays-bas', null, 'dinosaures'), [...paysBas, 'dinosaures'])
  assert.deepEqual(frontsOfferts('pays-bas', { territoire: 'pays-bas', sujet: 'dinosaures' }, 'dinosaures'), [...paysBas])
  assert.deepEqual(frontsOfferts('pays-bas', { territoire: 'pays-bas', sujet: 'asterix' }, 'dinosaures'), [...paysBas, 'dinosaures'])
})

test('le thème surprise du jour : tiré au sort, le même pour tous, trois différents chaque jour, jamais deux fois la saison', () => {
  const s = { id: 'noel-2026', debut: DEBUT }
  const jours = Array.from({ length: 16 }, (_, i) => jourDe(a(i + 1, 12)))
  assert.deepEqual(TERRITOIRES_A_SURPRISE, ['pays-bas', 'amerique-du-sud', 'inde'], 'les trois territoires sans thème natif')
  // Déterministe : la même saison, le même jour, le même territoire donnent le même thème.
  assert.equal(surpriseDuJour(s, jours[3], 'inde'), surpriseDuJour({ ...s }, jours[3], 'inde'))
  const tires = jours.flatMap(j => TERRITOIRES_A_SURPRISE.map(cle => surpriseDuJour(s, j, cle)!))
  for (let i = 0; i < 16; i++) assert.equal(new Set(tires.slice(3 * i, 3 * i + 3)).size, 3, `jour ${i + 1} : trois thèmes différents`)
  assert.ok(CANDIDATS_DE_LA_SURPRISE.length >= 48, `${CANDIDATS_DE_LA_SURPRISE.length} candidats : de quoi ne rien redire en seize jours`)
  assert.equal(new Set(tires).size, 48, 'aucun thème deux fois dans une saison de seize jours')
  // Jamais un pays, une fête, un front fixe de la carte, ni un écarté.
  const fixes = new Set(TERRITOIRES.flatMap(x => x.fronts))
  const famille = new Map(SUJETS.map(x => [x.cle, x.famille]))
  for (const t of tires) {
    assert.ok(!['pays', 'fete', 'rubrique'].includes(famille.get(t)!), `${t} : ni pays ni fête`)
    assert.ok(!fixes.has(t), `${t} : pas un front fixe`)
    assert.ok(!(t in ECARTES_DE_LA_SURPRISE), `${t} : pas un écarté`)
  }
  // Une autre saison tire autrement.
  assert.notDeepEqual(jours.map(j => surpriseDuJour({ id: 'paques-2027', debut: DEBUT }, j, 'inde')), jours.map(j => surpriseDuJour(s, j, 'inde')))
  // Null pour un territoire à trois fronts, pour le vaisseau, et la veille de la saison.
  assert.equal(surpriseDuJour(s, jours[0], 'irlande'), null)
  assert.equal(surpriseDuJour(s, jours[0], VAISSEAU), null)
  assert.equal(surpriseDuJour(s, jourDe(a(0, 12)), 'inde'), null)
  // Une période de seize jours : le même thème toute la saison — la seule constante à changer pour le fixer.
  assert.equal(new Set(jours.map(j => surpriseDuJour(s, j, 'inde', CANDIDATS_DE_LA_SURPRISE, 16))).size, 1)
  assert.equal(JOURS_D_UNE_SURPRISE, 1)
})

test('la base livrée : chaque candidat de la surprise tient quatre fois le mélange de chacun de ses anneaux', () => {
  const parSujet = new Map<string, Map<Niveau, number>>()
  for (const q of lireLaBase().questions) {
    const niveau = niveauDeQuestion(q.meta.difficulte)
    for (const x of sujetsDe(q.meta)) {
      const n = parSujet.get(x) ?? new Map<Niveau, number>()
      n.set(niveau, (n.get(niveau) ?? 0) + 1)
      parSujet.set(x, n)
    }
  }
  const anneaux = [...new Set(TERRITOIRES_A_SURPRISE.map(cle => territoire(cle)!.anneau))]
  assert.deepEqual(anneaux.sort(), [1, 3, 4])
  for (const c of CANDIDATS_DE_LA_SURPRISE) {
    for (const anneau of anneaux) {
      for (const [niveau, k] of Object.entries(regleDeLAnneau(anneau).melange) as [Niveau, number][]) {
        const tenues = parSujet.get(c)?.get(niveau) ?? 0
        assert.ok(tenues >= 4 * k, `${c} : ${tenues} questions ${niveau}, il en faut ${4 * k} à l’anneau ${anneau} — à écarter, avec sa raison`)
      }
    }
  }
  // Les écartés ne le tiennent pas : sinon, qu'ils reviennent.
  for (const e of Object.keys(ECARTES_DE_LA_SURPRISE)) {
    const tient = anneaux.every(anneau => (Object.entries(regleDeLAnneau(anneau).melange) as [Niveau, number][]).every(([niveau, k]) => (parSujet.get(e)?.get(niveau) ?? 0) >= 4 * k))
    assert.ok(!tient, `${e} tient la surprise : il n'a plus à être écarté`)
  }
})

test('la fiche range la surprise du jour : en troisième, une fois le jour d’une bataille sur elle, celle d’hier en grand si l’assaut y est laissé', () => {
  const paysBas = ['pays-bas', 'cadeaux']
  // Trois fronts à la même taille, la surprise en troisième.
  assert.deepEqual(frontsDeLaFiche(paysBas, null, null, 'dinosaures'), { tete: null, autres: ['pays-bas', 'cadeaux', 'dinosaures'] })
  // Le jour d'une bataille chez lui : sa charge en grand, les trois autres serrés.
  assert.deepEqual(frontsDeLaFiche(paysBas, 'asterix', null, 'dinosaures'), { tete: 'asterix', autres: ['pays-bas', 'cadeaux', 'dinosaures'] })
  // La bataille sur le thème même de la surprise : il n'y paraît qu'une fois, en charge.
  assert.deepEqual(frontsDeLaFiche(paysBas, 'dinosaures', null, 'dinosaures'), { tete: 'dinosaures', autres: ['pays-bas', 'cadeaux'] })
  // L'assaut laissé sur la surprise d'hier : elle en grand, la surprise du jour à côté.
  assert.deepEqual(frontsDeLaFiche(paysBas, null, 'aviation', 'dinosaures'), { tete: 'aviation', autres: ['pays-bas', 'cadeaux', 'dinosaures'] })
  // Laissé sur la surprise du jour : rien ne change.
  assert.deepEqual(frontsDeLaFiche(paysBas, null, 'dinosaures', 'dinosaures'), { tete: null, autres: ['pays-bas', 'cadeaux', 'dinosaures'] })
})

test('la bataille tirée au sort : semée par la saison et le jour, reconnue sans colonne, jamais l’ouverture', () => {
  const candidats = ['asterix', 'disney', 'harry-potter', 'dinosaures']
  // Le même hasard semé : la même saison, le même jour, le même sujet ; rien sans candidat.
  assert.equal(sujetTireAuSort('noel-2026', '2026-12-21', candidats), sujetTireAuSort('noel-2026', '2026-12-21', [...candidats]))
  assert.ok(candidats.includes(sujetTireAuSort('noel-2026', '2026-12-21', candidats)!))
  assert.equal(sujetTireAuSort('noel-2026', '2026-12-21', []), null)
  const jours = Array.from({ length: 15 }, (_, i) => jourDe(a(i + 2, 12)))
  assert.ok(new Set(jours.map(j => sujetTireAuSort('noel-2026', j, candidats))).size > 1, 'les jours ne tirent pas tous le même')
  // Ses candidats : les admis, moins les déjà joués, les pays et les thèmes de passionné — personne ne l'a choisie, tout
  // le serveur la joue. La liste se compare en entier : une spécialité de plus au catalogue s'y lit avant de partir.
  const tous = SUJETS.map(s => s.cle)
  const offerts = candidatsAuTirage(tous, new Set(['disney']))
  assert.ok(!offerts.includes('disney'), 'un thème déjà joué ne se tire pas')
  assert.ok(offerts.every(c => SUJETS.find(s => s.cle === c)!.famille !== 'pays'), 'aucun pays')
  assert.deepEqual(
    [...HORS_DU_TIRAGE].filter(c => SUJETS.find(s => s.cle === c)!.famille !== 'pays').sort(),
    ['anglais', 'danse', 'equitation', 'espagnol', 'plongee', 'salsa', 'sante'],
    'les thèmes de passionné que le tirage écarte',
  )
  for (const c of ['astronomie', 'harry-potter', 'annees-80', 'francais', 'monuments', 'noel']) assert.ok(offerts.includes(c), `${c} se tire`)
  // Sans Général ni voix, un autre jour que le premier : tirée au sort. L'ouverture, le premier jour : jamais. Une
  // bataille votée dont le Général est parti garde ses voix : jamais.
  assert.equal(estTireeAuSort({ jour: jourDe(a(3, 12)), general: null, voix: 0 }, DEBUT), true)
  assert.equal(estTireeAuSort({ jour: jourDe(a(1, 12)), general: null, voix: 0 }, DEBUT), false)
  assert.equal(estTireeAuSort({ jour: jourDe(a(3, 12)), general: null, voix: 2 }, DEBUT), false)
  // Le pli le porte sur la bataille et sa chronique.
  const etat = etatDeLaSaison(saison(), [], a(3, 9), [bataille(1, undefined, { general: null, voix: 0 }), bataille(3, undefined, { general: null, voix: 0, sujet: 'disney' })])
  assert.deepEqual(etat.batailles.map(b => [b.jour, b.tiree]), [[jourDe(a(1, 12)), false], [jourDe(a(3, 12)), true]])
  assert.deepEqual(etat.evenements.filter(e => e.sorte === 'bataille').map(e => e.sorte === 'bataille' && e.tiree === true), [false, true])
})

test('le vote de demain se signale à qui peut voter et ne l’a pas fait, jusqu’à sa feuille ouverte — jamais à qui n’a pas de voix', () => {
  const saison = 'noel-2026'
  const demain = { jour: '2026-12-21', propositions: 2, voix: 3, sienne: null as string | null, peutVoter: true }
  // Il a une voix, ne l'a pas posée : le bouton dit « Voter », et la pastille d'or s'allume.
  assert.equal(resteAVoter(demain), true)
  assert.equal(voteASignaler(demain, saison, null), true)
  // Sa feuille ouverte une fois — voté ou non —, le signal se tait pour ce vote-là : personne n'est relancé toute la
  // journée. Il lui reste à voter, le bouton le dit toujours.
  assert.equal(voteASignaler(demain, saison, cleDuVote(saison, '2026-12-21')), false)
  assert.equal(resteAVoter(demain), true)
  // Le lendemain, un autre vote : le signal revient. Une autre saison, de même.
  assert.equal(voteASignaler({ ...demain, jour: '2026-12-22' }, saison, cleDuVote(saison, '2026-12-21')), true)
  assert.equal(voteASignaler(demain, 'ete-2027', cleDuVote(saison, '2026-12-21')), true)
  // Sa voix posée : plus rien à signaler, le bouton redevient « Demain ».
  assert.equal(resteAVoter({ ...demain, sienne: 'disney' }), false)
  assert.equal(voteASignaler({ ...demain, sienne: 'disney' }, saison, null), false)
  // Sans voix — aucun assaut mené dans la saison —, rien ne s'allume : jamais un geste qu'il n'a pas (invariant 8).
  assert.equal(resteAVoter({ ...demain, peutVoter: false }), false)
  assert.equal(voteASignaler({ ...demain, peutVoter: false }, saison, null), false)
  // Plus de vote — la dernière nuit, la saison close : rien.
  assert.equal(resteAVoter(null), false)
  assert.equal(voteASignaler(null, saison, null), false)
  // Ce que le téléphone retient à l'ouverture de la feuille : ce vote-là, s'il avait une voix à y poser.
  assert.equal(voteVuApresLaFeuille(demain, saison, null), cleDuVote(saison, '2026-12-21'))
  // Ouverte sans voix, par curiosité, avant son premier assaut : rien n'est retenu — cet assaut mené, le signal
  // s'allume, et sa fin lui propose le thème de demain. Retenue, la feuille du matin l'en privait.
  const sansVoix = voteVuApresLaFeuille({ ...demain, peutVoter: false }, saison, null)
  assert.equal(sansVoix, null)
  assert.equal(voteASignaler(demain, saison, sansVoix), true)
  // Déjà votée, ou plus de vote : ce qui était retenu le reste.
  assert.equal(voteVuApresLaFeuille({ ...demain, sienne: 'disney' }, saison, 'noel-2026|2026-12-20'), 'noel-2026|2026-12-20')
  assert.equal(voteVuApresLaFeuille(null, saison, 'noel-2026|2026-12-20'), 'noel-2026|2026-12-20')
})

test('le réglage du troisième jour : trop tôt, dans la marge, alléger quand la carte traîne, alourdir quand elle file, rien quand plus rien ne se règle', () => {
  const s = { debut: DEBUT, fin: FIN, emprise: { ...EMPRISE_PAR_ANNEAU } }
  // Un état du pli, sa reprise posée à la main : `parJour` est l'emprise reprise par jour écoulé.
  const avecReprise = (reprise: number, maintenant: number, atteints: readonly Anneau[] = [1, 2]) => {
    const etat = etatDeLaSaison(s, [], maintenant)
    let reste = reprise
    const territoires = new Map(
      [...etat.territoires].map(([cle, e]) => {
        const x = territoire(cle)!
        const pris = x.anneau === 1 ? Math.min(reste, e.max - 1) : 0
        reste -= pris
        return [cle, { ...e, emprise: e.max - pris, auFront: atteints.includes(x.anneau) }]
      }),
    )
    return { ...etat, territoires }
  }
  const matin = (n: number) => a(n, 7)
  const ecoules = (n: number) => (matin(n) - DEBUT) / JOUR
  // Le deuxième jour : la lecture, pas le réglage.
  const tot = lectureDeLaSaison(s, avecReprise(REPRISE_DE_REFERENCE_PAR_JOUR * ecoules(2) * 0.4, matin(2)), matin(2))
  assert.deepEqual([tot.jour, tot.proposition, tot.pourquoi], [2, null, 'trop-tot'])
  // Au rythme de référence, ou à moins de 25 % de lui : rien à proposer.
  for (const k of [1, 0.8, 1.2]) {
    const l = lectureDeLaSaison(s, avecReprise(REPRISE_DE_REFERENCE_PAR_JOUR * ecoules(4) * k, matin(4)), matin(4))
    assert.deepEqual([l.proposition, l.pourquoi], [null, 'dans-la-marge'], `rythme × ${k}`)
  }
  // À moitié du rythme : alléger les anneaux pas encore atteints — l'anneau 3 et au-delà —, borné, arrondi au pas.
  const lente = lectureDeLaSaison(s, avecReprise(REPRISE_DE_REFERENCE_PAR_JOUR * ecoules(4) * 0.5, matin(4)), matin(4))
  assert.ok(lente.proposition, JSON.stringify(lente))
  assert.equal(lente.proposition!.facteur, BORNES_DU_REGLAGE.min, 'à moitié du rythme, la borne basse')
  assert.deepEqual(lente.proposition!.anneaux, [3, 4, 5])
  assert.deepEqual([lente.proposition!.emprise[1], lente.proposition!.emprise[2]], [EMPRISE_PAR_ANNEAU[1], EMPRISE_PAR_ANNEAU[2]], 'les anneaux atteints ne bougent pas')
  assert.equal(lente.proposition!.emprise[3], Math.round((EMPRISE_PAR_ANNEAU[3] * 0.5) / 10) * 10)
  // Le compagnon, à ce rythme, après la fin : la lecture le dit.
  assert.equal(lente.paliers.find(p => p.objet === 'compagnon')!.jour, null)
  // Un peu lente, l'anneau 2 pas encore atteint : un facteur entre les bornes, au pas de 0,05. L'anneau 2 atteint, seul
  // l'anneau 3 porte le réglage, et tout écart hors de la marge touche une borne — le levier est court.
  const unPeu = lectureDeLaSaison(s, avecReprise(REPRISE_DE_REFERENCE_PAR_JOUR * ecoules(4) * 0.74, matin(4), [1]), matin(4)).proposition!
  assert.ok(unPeu.facteur > BORNES_DU_REGLAGE.min && unPeu.facteur < 1, `${unPeu.facteur}`)
  assert.ok(Math.abs(unPeu.facteur / PAS_DU_REGLAGE - Math.round(unPeu.facteur / PAS_DU_REGLAGE)) < 1e-9)
  // Qui file : alourdir, jamais au-delà de la borne haute.
  const vite = lectureDeLaSaison(s, avecReprise(REPRISE_DE_REFERENCE_PAR_JOUR * ecoules(4) * 2, matin(4)), matin(4)).proposition!
  assert.equal(vite.facteur, BORNES_DU_REGLAGE.max)
  // Les anneaux du compagnon tous atteints : plus rien ne se règle pour lui.
  const atteints = lectureDeLaSaison(s, avecReprise(REPRISE_DE_REFERENCE_PAR_JOUR * ecoules(4) * 0.5, matin(4), [1, 2, 3]), matin(4))
  assert.deepEqual([atteints.proposition, atteints.pourquoi], [null, 'rien-a-regler'])
})

test('le réglage du troisième jour vise une emprise : appliqué, il ne se propose plus, et il ne va jamais à rebours', () => {
  // Le même état, lu sous une autre emprise de saison : la reprise posée à la main ne dépend que de l'anneau 1.
  const lire = (emprise: Record<Anneau, number>, k: number, atteints: readonly Anneau[] = [1, 2]) => {
    const s = { debut: DEBUT, fin: FIN, emprise }
    const maintenant = a(4, 7)
    const etat = etatDeLaSaison(s, [], maintenant)
    let reste = REPRISE_DE_REFERENCE_PAR_JOUR * ((maintenant - DEBUT) / JOUR) * k
    const territoires = new Map(
      [...etat.territoires].map(([cle, e]) => {
        const x = territoire(cle)!
        const pris = x.anneau === 1 ? Math.min(reste, e.max - 1) : 0
        reste -= pris
        return [cle, { ...e, emprise: e.max - pris, auFront: atteints.includes(x.anneau) }]
      }),
    )
    return lectureDeLaSaison(s, { ...etat, territoires }, maintenant)
  }
  // Une carte qui traîne : la moitié de l'emprise d'office sur ce que le front n'a pas atteint.
  const premiere = lire({ ...EMPRISE_PAR_ANNEAU }, 0.5)
  assert.deepEqual([premiere.proposition!.sens, premiere.proposition!.anneaux], ['alleger', [3, 4, 5]])
  // Appliquée, la lecture suivante vise la même emprise : rien de plus. Calculée de l'emprise du jour, elle proposait
  // la moitié de la moitié — 440, 220, 110 en trois visites au QG, tant que le front n'avait pas atteint l'anneau.
  const reglee = premiere.proposition!.emprise
  assert.equal(reglee[3], EMPRISE_PAR_ANNEAU[3] * BORNES_DU_REGLAGE.min)
  const seconde = lire(reglee, 0.5)
  assert.deepEqual([seconde.proposition, seconde.pourquoi], [null, 'deja-regle'])
  // Un seul anneau s'en écarte encore : lui seul est proposé, les autres gardent leur emprise.
  const presque = lire({ ...reglee, 4: EMPRISE_PAR_ANNEAU[4] }, 0.5).proposition!
  assert.deepEqual(presque.anneaux, [4])
  assert.deepEqual(presque.emprise, reglee)
  // Jamais à rebours : une saison programmée plus légère que la visée — allégée d'avance pour un petit serveur, ou
  // réglée plus bas à la main — et qui traîne encore n'est pas ramenée vers l'emprise d'office.
  const legere = Object.fromEntries(ANNEAUX.map(n => [n, Math.round(EMPRISE_PAR_ANNEAU[n] * 0.4)])) as Record<Anneau, number>
  assert.deepEqual([lire(legere, 0.3).proposition, lire(legere, 0.3).pourquoi], [null, 'deja-regle'])
  // Et une saison programmée plus lourde pour un grand serveur, qui file : rien ne l'allège vers la borne haute.
  const lourde = Object.fromEntries(ANNEAUX.map(n => [n, Math.round(EMPRISE_PAR_ANNEAU[n] * 2.3)])) as Record<Anneau, number>
  assert.deepEqual([lire(lourde, 2.3).proposition, lire(lourde, 2.3).pourquoi], [null, 'deja-regle'])
  // Les bornes se comptent de l'emprise d'office : quoi qu'on applique, à la suite, un anneau n'en sort pas.
  let emprise: Record<Anneau, number> = { ...EMPRISE_PAR_ANNEAU }
  for (let visite = 0; visite < 5; visite++) emprise = lire(emprise, 0.2).proposition?.emprise ?? emprise
  for (const n of [3, 4, 5] as const) assert.equal(emprise[n], Math.round((EMPRISE_PAR_ANNEAU[n] * BORNES_DU_REGLAGE.min) / 10) * 10, `l’anneau ${n} après cinq visites`)
})

// La page restée ouverte (le 17 décembre 2026) : elle ne se relisait qu'à l'ouverture et après un geste, et montrait au
// matin la bataille d'hier à mener et ses assauts faits. Elle se relit au minuit de Paris qui suit l'heure que le
// serveur lui a dite — jamais celle du téléphone —, et au retour sur elle.
test('la page se relit au minuit de Paris qui suit l’heure du serveur — le Nouvel An compris —, et au retour sur elle', () => {
  assert.equal(minuitApres(a(1, 10)), a(2, 0))
  assert.equal(minuitApres(a(2, 0)), a(3, 0), 'à minuit pile, le suivant')
  assert.equal(minuitApres(a(2, 0) - 1), a(2, 0), 'une milliseconde avant, celui-là')
  // Le réveillon : le 31 décembre est le jour 13 de la saison, le 1er janvier le 14.
  assert.equal(jourDe(a(13, 23, 59)), '2026-12-31')
  assert.equal(minuitApres(a(13, 23, 59)), a(14, 0))
  assert.equal(jourDe(minuitApres(a(13, 23, 59))), '2027-01-01')
  const page = readFileSync(new URL('../../client/src/views/Invasion.tsx', import.meta.url), 'utf8')
  for (const lu of ['visibilitychange', 'pageshow', 'minuitApres(maintenantLu)']) assert.ok(page.includes(lu), `la page lit ${lu}`)
  assert.ok(!/minuitApres\(Date\.now\(\)\)/.test(page), 'jamais à l’heure du téléphone (invariant 6)')
})

// Une réponse refusée ou perdue en route (le 17 décembre 2026) : écrite au serveur sans que son accusé revienne, chaque
// nouveau toucher recevait « Cette question est passée », sans autre sortie que « ← Partir ». La carte relue dit où en
// est l'assaut à l'écran.
test('une réponse perdue en route : la carte relue dit la question d’après, la même, ou qu’il n’y a plus rien à jouer', () => {
  const vu = (id: string, index: number | null, finie = false): AssautVu =>
    ({ id, saison: 's', territoire: 'irlande', front: 'irlande', anneau: 1, seuil: 7, justes: 0, fausses: 0, total: 10, reussi: false, finie, ...(index !== null && { question: { index } }) }) as AssautVu
  assert.deepEqual(recalageDeLAssaut('a1', 3, vu('a1', 4)), { e: 'suivante', assaut: vu('a1', 4) }, 'la réponse était partie : la suivante')
  assert.deepEqual(recalageDeLAssaut('a1', 3, vu('a1', 3)), { e: 'meme' }, 'elle n’était pas partie : on la redonne')
  assert.deepEqual(recalageDeLAssaut('a1', 9, null), { e: 'fini' }, 'la dernière était partie : plus rien en route')
  assert.deepEqual(recalageDeLAssaut('a1', 5, vu('a2', 0)), { e: 'fini' }, 'un autre en route : celui-ci n’y est plus')
  assert.deepEqual(recalageDeLAssaut('a1', 5, vu('a1', null, true)), { e: 'fini' }, 'fini')
  const page = readFileSync(new URL('../../client/src/views/Invasion.tsx', import.meta.url), 'utf8')
  assert.ok(page.includes('recalageDeLAssaut(id, ecran.question.index, v.enCours)'), 'la page s’en sert quand une réponse tombe')
})

// Deux boutons qui changeaient de rôle sous le doigt (le 17 décembre 2026). La fin d'un assaut disait « Retour à la
// carte » sous le pouce tant que la carte relue ne revenait pas — elle le croyait encore en route —, puis « Relancer
// l'assaut » à son arrivée : un toucher à cet instant prenait un assaut du jour. Et « Confirmer · 🎊 200 » paraissait
// sous le doigt qui venait de toucher « Un assaut de plus » : un double toucher achetait sans confirmation.
test('un assaut fini n’est plus en route sur la carte qu’on tient ; relancer et confirmer un achat ignorent la demi-seconde', () => {
  const vu = (id: string, charge = false): AssautVu =>
    ({ id, saison: 's', territoire: 'irlande', front: 'irlande', anneau: 1, seuil: 7, justes: 9, fausses: 1, total: 10, reussi: true, finie: true, ...(charge && { charge: { vies: 0 } }) }) as AssautVu
  const fini = vu('a1')
  assert.deepEqual(vueApresLaFin({ enCours: { ...fini, finie: false }, charge: null }, fini), { enCours: null, charge: null })
  // Une charge finie est menée, ses bonnes réponses dites.
  const menee = vu('c1', true)
  assert.deepEqual(vueApresLaFin({ enCours: { ...menee, finie: false }, charge: { etat: 'en-cours' as const, justes: 4 } }, menee), { enCours: null, charge: { etat: 'menee', justes: 9 } })
  // Un autre en route, la carte reste telle quelle.
  const autre = { enCours: vu('a2'), charge: null }
  assert.equal(vueApresLaFin(autre, fini), autre)
  const page = readFileSync(new URL('../../client/src/views/Invasion.tsx', import.meta.url), 'utf8')
  assert.ok(page.includes('setVueBrute(vueApresLaFin(vue, r.assaut))'), 'la fin d’un assaut le retire de la carte qu’on tient')
  assert.ok(page.includes('gesteAccepte(relancerDepuis.current, performance.now())'), 'relancer ignore la demi-seconde')
  const achat = page.slice(page.indexOf('<div className="inv-achat">'), page.indexOf('{`Confirmer · '))
  assert.equal(achat.match(/confirmationTouchee\(\)/g)?.length, 2, '« Annuler » et « Confirmer » ignorent la demi-seconde')
})
