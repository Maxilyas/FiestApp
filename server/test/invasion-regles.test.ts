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
import {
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
  type AppelLu,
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
  const etat = etatDeLaSaison(saison(), [], [], a(1, 9))
  assert.equal(etat.liberes, 0)
  const front = [...etat.territoires.values()].filter(e => e.auFront).map(e => e.cle).sort()
  assert.deepEqual(front, ['espagne', 'irlande', 'italie', 'pays-bas', 'royaume-uni'])
  assert.equal(emprise(etat, 'irlande'), 250)
  assert.equal(etat.vaisseauOuvert, false)
})

test('une bonne réponse retire son emprise à l’instant, à la mesure de sa marche ; une fausse ne retire rien', () => {
  const x = assaut('lea', 'irlande', a(1, 10), [['facile', true], ['facile', true], ['moyen', true], ['facile', false], ['difficile', true], ['expert', true]])
  const pendant = etatDeLaSaison(saison(), [x], [], a(1, 10, 3))
  assert.equal(emprise(pendant, 'irlande'), 250 - 1 - 1 - 2, 'la barre baisse pendant l’assaut')
  const apres = etatDeLaSaison(saison(), [x], [], a(1, 11))
  assert.equal(emprise(apres, 'irlande'), 250 - 1 - 1 - 2 - 3 - 5)
  assert.deepEqual(apres.parAssaut.get(x.id), { base: 12, bonus: 0, reussi: 0, tirGroupe: 0, enAttente: 0, tombe: 12 })
})

test('un assaut réussi rapporte de plus à sa septième bonne réponse', () => {
  const x = assaut('lea', 'irlande', a(1, 10), reussi())
  const etat = etatDeLaSaison(saison(), [x], [], a(1, 11))
  assert.equal(emprise(etat, 'irlande'), 250 - 7 - ASSAUT_REUSSI)
  assert.equal(etat.parAssaut.get(x.id)!.reussi, ASSAUT_REUSSI)
})

test('les bonus d’un front ne s’additionnent pas : la brèche d’un maître passe devant l’appel d’un Général', () => {
  const appels: AppelLu[] = [{ jour: jourDe(a(1, 0)), territoire: 'irlande', general: 'ben', pose: a(0, 20) }]
  const maitre = assaut('ines', 'irlande', a(1, 9), reussi(), { front: 'halloween', breche: true })
  const apres = assaut('malik', 'irlande', a(1, 12), justes(3), { front: 'halloween' })
  const ailleurs = assaut('malik', 'irlande', a(1, 14), justes(2), { front: 'noel-chants' })
  const etat = etatDeLaSaison(saison(), [maitre, apres, ailleurs], appels, a(1, 18))
  // L'assaut du maître, sous l'appel : 7 × 1,5, et sa réussite sans bonus.
  assert.equal(etat.parAssaut.get(maitre.id)!.tombe, 7 * 1.5 + ASSAUT_REUSSI)
  // Après lui, sur son front : la brèche (×2), pas l'appel par-dessus.
  assert.deepEqual(etat.parAssaut.get(apres.id), { base: 3, bonus: 3, reussi: 0, tirGroupe: 0, enAttente: 0, tombe: 6 })
  // Sur un autre front du même territoire : l'appel seul.
  assert.equal(etat.parAssaut.get(ailleurs.id)!.tombe, 2 * 1.5)
  assert.equal(etat.breches.length, 1, 'la brèche est ouverte le soir même')
  assert.equal(etatDeLaSaison(saison(), [maitre], appels, a(2, 10)).breches.length, 0, 'et refermée au bout d’un jour')
})

test('le tir groupé : au troisième résistant du jour, ce qui est tombé gagne un quart, et ce qui suit aussi', () => {
  const lea = assaut('lea', 'irlande', a(1, 10), justes(2))
  const nina = assaut('nina', 'irlande', a(1, 11), justes(2))
  const paul = assaut('paul', 'irlande', a(1, 12), justes(2))
  const avant = etatDeLaSaison(saison(), [lea, nina, paul], [], a(1, 11, 30))
  assert.equal(emprise(avant, 'irlande'), 246)
  const etat = etatDeLaSaison(saison(), [lea, nina, paul], [], a(1, 13))
  assert.equal(emprise(etat, 'irlande'), 250 - 2 * 1.25 * 3)
  for (const x of [lea, nina, paul]) assert.equal(etat.parAssaut.get(x.id)!.tirGroupe, 0.5, x.qui)
  // Le lendemain, deux seulement : pas de tir groupé.
  const demain = etatDeLaSaison(saison(), [lea, nina, assaut('lea', 'irlande', a(2, 10), justes(2)), assaut('nina', 'irlande', a(2, 11), justes(2))], [], a(2, 13))
  assert.equal(emprise(demain, 'irlande'), 250 - 8)
})

test('un territoire tombe à zéro : le surplus se perd, ses voisins passent au front, la suite ne compte plus', () => {
  const x = assaut('lea', 'irlande', a(1, 10), [['moyen', true], ['moyen', true], ['moyen', true]])
  const etat = etatDeLaSaison(saison({ 1: 3 }), [x], [], a(1, 11))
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
  const attente = etatDeLaSaison(s, [...ouvrir, p1, p2], [], a(2, 19))
  const russie = attente.territoires.get('russie')!
  assert.equal(russie.auFront, true)
  assert.equal(russie.emprise, 100, 'les dégâts attendent')
  assert.deepEqual(russie.escouade && { reussis: russie.escouade.reussis, enAttente: russie.escouade.enAttente }, { reussis: ['lea', 'nina'], enAttente: 24 })
  assert.equal(attente.parAssaut.get(p1.id)!.enAttente, 12)

  const tombee = etatDeLaSaison(s, [...ouvrir, p1, p2, p3], [], a(2, 21))
  assert.equal(emprise(tombee, 'russie'), 100 - 3 * (7 * 1.5 + ASSAUT_REUSSI))
  assert.equal(tombee.territoires.get('russie')!.escouade, null)
  assert.deepEqual(tombee.parAssaut.get(p1.id), { base: 7, bonus: 3.5, reussi: ASSAUT_REUSSI, tirGroupe: 0, enAttente: 0, tombe: 15.5 })
})

// Le propriétaire, le 7 décembre 2026 : « mettre en valeur justement les actions des gens qui aident à l'effort de
// guerre » — chacun sa part de ce qui est tombé, pas seulement le dernier coup.
test('la part de chacun : ce qu’il a repris, tir groupé compris, ses coups, ses brèches ; et la chronique, datée', () => {
  const appels: AppelLu[] = [{ jour: jourDe(a(1, 0)), territoire: 'espagne', general: 'ben', pose: a(0, 20) }]
  const lea = assaut('lea', 'irlande', a(1, 10), reussi())
  const nina = assaut('nina', 'irlande', a(1, 11), justes(3))
  const paul = assaut('paul', 'irlande', a(1, 12), justes(5, 'moyen'))
  const maitre = assaut('ines', 'royaume-uni', a(1, 13), reussi(), { breche: true })
  const etat = etatDeLaSaison(saison({ 1: 30 }), [lea, nina, paul, maitre], appels, a(1, 18))
  // L'Irlande, à trente : Léa 12 (sept justes et sa réussite), Nina 3, puis Paul, le troisième du jour — le tir groupé
  // ajoute un quart à leurs coups d'avant, qui reste à eux —, et son coup qui la fait tomber, le surplus perdu.
  const sur = etat.reprisSur.get('irlande')!
  assert.equal(sur.get('lea'), 12 + 3)
  assert.equal(sur.get('nina'), 3 + 0.75)
  assert.equal(sur.get('paul'), 30 - 15 - 3.75)
  assert.equal([...sur.values()].reduce((n, x) => n + x, 0), 30, 'tout ce qui est tombé est à quelqu’un, rien de plus')
  assert.deepEqual(etat.parts.get('paul'), { repris: 11.25, coups: 1, breches: 0, escouades: 0, jours: 1, assauts: 1, territoires: ['irlande'] })
  assert.equal(etat.parts.get('ines')!.breches, 1)
  assert.equal(etat.parts.get('ben'), undefined, 'un Général qui n’a pas joué n’a pas de part')
  // La chronique, dans l'ordre du temps : l'appel de la veille, le coup du jour — l'assaut fini qui a repris le plus,
  // celui de Léa (15, tir groupé compris, devant les 12 du maître), daté de sa fin —, la libération, la brèche.
  assert.deepEqual(
    etat.evenements.map(e => e.sorte),
    ['appel', 'coup-du-jour', 'liberation', 'breche'],
  )
  assert.deepEqual(etat.evenements.find(e => e.sorte === 'liberation'), { sorte: 'liberation', le: paul.reponses[4].le, territoire: 'irlande', qui: 'paul', par: 3 })
  assert.deepEqual(etat.evenements.find(e => e.sorte === 'appel'), { sorte: 'appel', le: a(0, 20), jour: jourDe(a(1, 0)), territoire: 'espagne', qui: 'ben' })
  const coup = etat.evenements.find(e => e.sorte === 'coup-du-jour')
  assert.deepEqual(coup && { qui: coup.qui, repris: coup.repris, le: coup.le }, { qui: 'lea', repris: 15, le: lea.fin })
  // Pas encore joué : rien.
  assert.deepEqual(etatDeLaSaison(saison(), [], appels, a(0, 10)).evenements, [], 'un appel posé plus tard ne se dit pas avant')
})

test('une escouade complète se dit dans la chronique, ses trois résistants nommés, et compte dans leur part', () => {
  const s = saison({ 1: 1, 2: 1000 })
  const ouvrir = [assaut('lea', 'royaume-uni', a(1, 8), justes(1)), assaut('lea', 'pays-nordiques', a(1, 8, 30), justes(1))]
  const trois = [assaut('lea', 'russie', a(1, 10), reussi()), assaut('nina', 'russie', a(2, 9), reussi()), assaut('paul', 'russie', a(2, 20), reussi())]
  const etat = etatDeLaSaison(s, [...ouvrir, ...trois], [], a(2, 22))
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
  const avant = etatDeLaSaison(s, [...ouvrir, p1, p2], [], a(3, 9))
  assert.equal(emprise(avant, 'russie'), 100)
  const echue = etatDeLaSaison(s, [...ouvrir, p1, p2], [], a(3, 11))
  assert.equal(emprise(echue, 'russie'), 76)
  assert.equal(echue.territoires.get('russie')!.escouade, null)
})

test('la riposte : un front que personne n’a touché ni la veille ni le jour même regagne 5 % à minuit ; jamais la première nuit', () => {
  const x = assaut('lea', 'irlande', a(1, 10), justes(2))
  assert.equal(emprise(etatDeLaSaison(saison(), [x], [], a(2, 12)), 'irlande'), 248, 'touchée la veille')
  assert.equal(emprise(etatDeLaSaison(saison(), [x], [], a(3, 23)), 'irlande'), 248, 'la nuit d’après le deuxième jour : touchée la veille')
  assert.equal(emprise(etatDeLaSaison(saison(), [x], [], a(4, 12)), 'irlande'), 250, 'deux jours sans personne : +12,5, jamais au-delà du plein')
  const y = assaut('lea', 'irlande', a(1, 10), justes(20).slice(0, 10).map(() => ['expert', true] as const))
  assert.equal(emprise(etatDeLaSaison(saison(), [y], [], a(4, 12)), 'irlande'), 250 - 50 - ASSAUT_REUSSI + 12.5)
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
  assert.deepEqual(vaisseauDeLaSaison(etatDeLaSaison(s, assauts, [], quand + HEURE)), { ouvertPar: null, tombePar: null }, 'dix-neuf : il ne s’ouvre pas')
  liberer(ordre[VAISSEAU_A - 1])
  const vingt = etatDeLaSaison(s, assauts, [], quand + HEURE)
  assert.equal(vingt.liberes, VAISSEAU_A)
  assert.equal(vingt.vaisseauOuvert, true)
  assert.equal(vingt.territoires.get(VAISSEAU)!.auFront, true)
  assert.deepEqual(vingt.butin.map(b => b.objet), ['fond', 'theme', 'compagnon'])
  // La plaque nomme qui l'a ouvert — le vingtième coup de grâce —, puis qui l'a abattu.
  const ouvreur = vingt.territoires.get(ordre[VAISSEAU_A - 1])!.libere!.dernier
  assert.ok(joueurs.includes(ouvreur))
  assert.deepEqual(vaisseauDeLaSaison(vingt), { ouvertPar: ouvreur, tombePar: null })
  liberer(VAISSEAU)
  const fin = etatDeLaSaison(s, assauts, [], quand + HEURE)
  assert.equal(fin.vaisseauTombe, true)
  assert.deepEqual(vaisseauDeLaSaison(fin), { ouvertPar: ouvreur, tombePar: fin.territoires.get(VAISSEAU)!.libere!.dernier })
  assert.deepEqual(fin.butin.map(b => b.objet), PALIERS_DU_BUTIN.map(p => p.objet))
  assert.deepEqual(butinDe(fin, 'lea'), ['fond', 'theme', 'compagnon', 'avatar'])
  const quatre = [1, 2, 3, 4].map(i => assaut('timide', 'irlande', a(1, 5, i), fausses(1)))
  const avecLui = etatDeLaSaison(s, [...assauts, ...quatre], [], quand + HEURE)
  assert.deepEqual(butinDe(avecLui, 'timide'), [], 'quatre assauts ne suffisent pas')
})

test('le pli ne dépend pas de l’ordre où il reçoit les assauts', () => {
  const assauts = [
    assaut('lea', 'irlande', a(1, 10), reussi()),
    assaut('nina', 'irlande', a(1, 10), justes(4, 'moyen')),
    assaut('paul', 'irlande', a(1, 11), reussi('difficile')),
    assaut('lea', 'espagne', a(2, 10), justes(3)),
  ]
  const un = etatDeLaSaison(saison({ 1: 40 }), assauts, [], a(3, 0))
  const deux = etatDeLaSaison(saison({ 1: 40 }), [...assauts].reverse(), [], a(3, 0))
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
