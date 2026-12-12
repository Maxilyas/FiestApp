// Le Sphinx de l'accueil, en dérivations pures (le plan du 24 novembre 2026,
// `retours/2026-11-24/le-sphinx/plan.md`) : comment il lit une réponse, qui
// est un habitué, quand il passe, quelle énigme il pose, ce qu'il laisse voir
// de la phrase d'un Divin, le mot qu'il souffle, et le Divin du moment. Sur
// un serveur jetable : `sphinx-accueil.test.ts`.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import {
  CHANCE_D_UNE_VISITE,
  ENIGMES_DEJA_VUES_DU_PROPRIETAIRE,
  JOURS_DU_RYTHME,
  MOTS_NEUFS_PAR_JOUR,
  MOTS_NEUFS_PAR_JOUR_MAX,
  chanceDuMotNeuf,
  divinDuSouffle,
  ORDRE_DU_SPHINX,
  PART_DES_PROBLEMES,
  POIDS_DES_PROBLEMES,
  VISITES_FACILES,
  appliquerLeGeste,
  choisirLEnigme,
  choisirLeMot,
  divinDuMoment,
  enigmesDuSphinx,
  estUnNombre,
  jugerLaReponse,
  joursJoues,
  laSuivanteSurgit,
  lireLaReponse,
  lireUnProbleme,
  motsDeLaLegende,
  nombreTape,
  motsEgaux,
  normaliser,
  phraseVue,
  phrasesDevoilees,
  phrasesReconstituees,
  quiADesMotsPour,
  tirageDeLaVisite,
  visiteEnCours,
  type Enigme,
} from '../src/core/sphinx'
import type { LigneDuSphinx } from '../src/auth/profiles'
import { legendeDe } from '../src/core/divins'
import { DIVINS } from '../../shared/divins'
import { AUCUNE_ACTIVITE, type ActiviteDuJour } from '../../shared/missions'
import { ESSAIS_DU_SPHINX, JOURS_DE_L_HABITUE, VISAGES_DE_L_APERCU, apercuDe, essaisDe, pourToiDAbord, visagesDe } from '../../shared/sphinx'
import { PASSEUR, PASSEUR_A_CHOISIR } from './passeur'
import {
  POIDS_EN_COMMUN,
  choisirLaCommune,
  dejaTentee,
  enMorceaux,
  estOuverte,
  finDe,
  lignesDe,
  lireLesMorceaux,
  lireLesTentatives,
  morceauADonner,
  morceauxDe,
  motDeLaCommune,
  repriseDue,
  repriseLe,
  uneNeuvePeutSOuvrir,
  type CommuneLue,
  type PartDUnHabitue,
  type TentativeLue,
} from '../src/core/enigmeDechiree'
import { jourAvant } from '../../shared/jour'
import { hasardDe } from '../../shared/missions'

/** Les Divins qui ont leur légende : tous ceux du catalogue (`divins.test.ts` y veille). */
const RECITS_CONNUS = DIVINS.map(d => d.key).filter(cle => legendeDe(cle) !== null)

// ── La réponse ────────────────────────────────────────────────────────────

test('une réponse se lit sans casse, sans accents, sans ponctuation, sans article ni « c’est »', () => {
  for (const r of ['L’éclair', "c'est l'éclair", 'un éclair', 'Un ÉCLAIR !', '  l\'Éclair. ', "C’est un éclair", 'de l’éclair']) assert.equal(normaliser(r), 'eclair', r)
  assert.equal(normaliser('les yeux'), 'yeux')
  assert.equal(normaliser('la lettre U'), 'lettre u')
  assert.equal(normaliser('Fer à cheval'), 'fer a cheval')
  assert.equal(normaliser('Un œil'), 'oeil', 'la ligature se déplie')
  assert.equal(normaliser('Couvre-chef'), 'couvre chef', 'le trait d’union est une ponctuation')
  assert.equal(normaliser('0'), '0', 'un chiffre reste : « zéro » s’écrit aussi « 0 »')
  assert.equal(normaliser('la'), 'la', 'un article seul n’est pas un article de tête')
})

/** Une énigme de la réserve, par son numéro. */
const enigme = (numero: string): Enigme => {
  const e = enigmesDuSphinx().find(x => x.numero === numero)
  assert.ok(e, `l’énigme n° ${numero}`)
  return e
}

test('le Sphinx juge sur les réponses acceptées, et une réponse proche brûle', () => {
  const eclair = enigme('32')
  assert.equal(jugerLaReponse(eclair, 'L’éclair'), 'juste')
  assert.equal(jugerLaReponse(eclair, 'des éclairs'), 'juste')
  assert.equal(jugerLaReponse(eclair, 'le tonnerre'), 'brulant')
  assert.equal(jugerLaReponse(eclair, 'la pluie'), 'faux')
  assert.equal(jugerLaReponse(eclair, ''), 'faux')
  // Une acceptée écrite avec son article ou son trait d'union se lit comme la réponse du joueur.
  assert.equal(jugerLaReponse(enigme('8'), 'Les yeux'), 'juste')
  assert.equal(jugerLaReponse(enigme('8'), 'œil'), 'juste')
  // Sans espaces : « pente-côte », « pentecôte » et « pente côte » sont la même réponse.
  const charade = enigmesDuSphinx().find(e => e.acceptees.some(a => a.includes('-')))
  if (charade) {
    const avec = charade.acceptees.find(a => a.includes('-'))!
    assert.equal(jugerLaReponse(charade, avec.replace(/-/g, '')), 'juste', avec)
  }
})

test('la réserve : quatre-vingt-six pièces en vers, sans les traces du test à l’aveugle, chacune sa source', () => {
  const toutes = enigmesDuSphinx().filter(e => e.sorte !== 'probleme')
  assert.equal(toutes.length, 86)
  assert.equal(new Set(toutes.map(e => e.numero)).size, 86, 'un numéro chacune')
  assert.deepEqual(
    { enigme: toutes.filter(e => e.sorte === 'enigme').length, charade: toutes.filter(e => e.sorte === 'charade').length },
    { enigme: 55, charade: 31 },
  )
  for (const e of toutes) {
    assert.ok(e.vers.length > 0 && e.solution && e.acceptees.length > 0, e.numero)
    assert.ok(['facile', 'moyenne', 'difficile'].includes(e.difficulte), e.numero)
    assert.match(e.facSimile, /^https:\/\/fr\.wikisource\.org\/wiki\/Page:.*\.djvu\/\d+$/, e.numero)
    assert.ok(e.page, e.numero)
    // La solution du livre est toujours une réponse juste.
    assert.equal(jugerLaReponse(e, e.solution), 'juste', `n° ${e.numero} : « ${e.solution} »`)
    // Une réponse qui brûle ne coûte pas d'essai ; acceptée aussi (« jour », au n° 286), elle est juste : la relecture
    // l'a jugée bonne, le doute profite au joueur.
    for (const p of e.presque) assert.equal(jugerLaReponse(e, p), e.acceptees.includes(p) ? 'juste' : 'brulant', `n° ${e.numero} : « ${p} »`)
  }
  for (const n of ENIGMES_DEJA_VUES_DU_PROPRIETAIRE) assert.ok(toutes.some(e => e.numero === n), `n° ${n}`)
  // Le test à l'aveugle reste dans `retours/` : ni les réponses des joueurs simulés, ni le verdict de la relecture.
  const brut = readFileSync(fileURLToPath(new URL('../content/sphinx/enigmes.json', import.meta.url)), 'utf8')
  assert.doesNotMatch(brut, /"(aveugle|raison|retenue|lot)"\s*:/)
})

test('la réserve des problèmes : soixante-deux, chacun lu par le serveur, sa réponse juste, sa solution pas à pas, sans les traces du test à l’aveugle', () => {
  const brut = readFileSync(fileURLToPath(new URL('../content/sphinx/problemes.json', import.meta.url)), 'utf8')
  const fichier = (JSON.parse(brut) as { problemes: { numero: string; reponse: { sorte: string; valeur?: number; bonne?: number } }[] }).problemes
  const problemes = enigmesDuSphinx().filter(e => e.sorte === 'probleme')
  // Un problème mal formé se tairait sans un mot (`lesProblemes`) : chacun du fichier doit être dans la réserve.
  assert.equal(fichier.length, 62)
  // Les trente-six du 25 novembre 2026, puis vingt-six redoutables le lendemain (« des riddles durs ») : un tiers de la
  // réserve est difficile, que `POIDS_DES_PROBLEMES` fait venir un problème sur trois.
  const parDifficulte = problemes.reduce<Record<string, number>>((m, e) => ((m[e.difficulte] = (m[e.difficulte] ?? 0) + 1), m), {})
  assert.deepEqual(parDifficulte, { facile: 26, moyenne: 15, difficile: 21 })
  assert.equal(problemes.length, fichier.length, 'chacun se lit')
  assert.equal(new Set([...problemes.map(e => e.numero), ...enigmesDuSphinx().map(e => e.numero)]).size, enigmesDuSphinx().length, 'un numéro chacun, à part des énigmes')
  const sortes = { nombre: 0, choix: 0 }
  for (const e of problemes) {
    const p = e.probleme!
    assert.match(e.numero, /^p\d+$/, e.numero)
    assert.ok(['facile', 'moyenne', 'difficile'].includes(e.difficulte), e.numero)
    assert.match(p.titre, /^(Le |La |Les |L[’'])/, `n° ${e.numero} : son titre a son article, que « Le problème du… » reprend`)
    assert.ok(e.solution && p.explication.length > 0 && p.source.texte, e.numero)
    sortes[p.reponse.sorte]++
    // Sa réponse, telle que le joueur la donne — le nombre au clavier, la place de la carte —, est juste.
    const r = fichier.find(x => x.numero === e.numero)!.reponse
    const lue = lireLaReponse(e, String(r.sorte === 'nombre' ? r.valeur : r.bonne))
    assert.ok('lue' in lue && jugerLaReponse(e, lue.lue) === 'juste', `n° ${e.numero}`)
  }
  // Les deux formes de réponse, chaque problème la sienne (le choix du propriétaire du 25 novembre 2026).
  assert.ok(sortes.nombre > 0 && sortes.choix > 0, JSON.stringify(sortes))
  // Le passage à l'aveugle reste dans `retours/` ; et le passeur, que tout le monde connaît, n'est qu'au banc.
  assert.doesNotMatch(brut, /"(aveugle|raison|retenu|difficulte_estimee)"\s*:/)
  assert.ok(!problemes.some(e => e.numero === PASSEUR.numero || e.numero === PASSEUR_A_CHOISIR.numero))
})

// ── L'habitué ─────────────────────────────────────────────────────────────

const AUJOURDHUI = '2026-11-24'
const joue: ActiviteDuJour = { ...AUCUNE_ACTIVITE, joue: true }
const activites = (...ilYa: number[]) => new Map(ilYa.map(n => [jourAvant(AUJOURDHUI, n), joue]))

test('un habitué a joué quatre jours sur les sept derniers, aujourd’hui compris', () => {
  assert.equal(JOURS_DE_L_HABITUE, 4)
  assert.equal(joursJoues(activites(0, 1, 2, 3), AUJOURDHUI), 4)
  assert.equal(joursJoues(activites(0, 2, 4, 6), AUJOURDHUI), 4)
  assert.equal(joursJoues(activites(1, 2, 3, 7), AUJOURDHUI), 3, 'il y a sept jours, c’est hors de la fenêtre')
  // Un jour où il n'a joué qu'une soirée seul : présent dans ses journaux, pas joué.
  const seul = activites(0, 1, 2)
  seul.set(jourAvant(AUJOURDHUI, 3), { ...AUCUNE_ACTIVITE, joue: false })
  assert.equal(joursJoues(seul, AUJOURDHUI), 3)
  // Demain, ce n'est pas encore aujourd'hui.
  const demain = activites(1, 2, 3)
  demain.set(jourAvant(AUJOURDHUI, -1), joue)
  assert.equal(joursJoues(demain, AUJOURDHUI), 3)
})

// ── La visite ─────────────────────────────────────────────────────────────

test('la visite se tire de la graine du profil et du jour : stable, une chance sur trois en moyenne', () => {
  assert.equal(CHANCE_D_UNE_VISITE, 1 / 3)
  assert.equal(tirageDeLaVisite('p1|2026-11-24'), tirageDeLaVisite('p1|2026-11-24'), 'la même graine, le même tirage')
  let visites = 0
  const essais = 6000
  for (let i = 0; i < essais; i++) if (tirageDeLaVisite(`profil-${i}|2026-11-${String((i % 28) + 1).padStart(2, '0')}`) < CHANCE_D_UNE_VISITE) visites++
  const part = visites / essais
  assert.ok(part > 0.3 && part < 0.37, `${Math.round(part * 100)} % des jours`)
})

/** Une réserve inventée : six faciles, six moyennes, six difficiles. */
const reserve: Enigme[] = (['facile', 'moyenne', 'difficile'] as const).flatMap(difficulte =>
  Array.from({ length: 6 }, (_, i) => ({ ...enigme('32'), numero: `${difficulte}-${i}`, difficulte })),
)

test('l’énigme : jamais une déjà vue, des faciles pour ses trois premières visites, puis mêlées — les difficiles moins souvent', () => {
  assert.equal(VISITES_FACILES, 3)
  for (let v = 0; v < VISITES_FACILES; v++) {
    for (let g = 0; g < 50; g++) assert.equal(choisirLEnigme(reserve, new Set(), v, hasardDe(`g${g}`))?.difficulte, 'facile')
  }
  // Ensuite, mêlées : sur mille tirages, chaque difficulté sort, les difficiles moins que les autres.
  const sorties = { facile: 0, moyenne: 0, difficile: 0 }
  for (let g = 0; g < 1000; g++) sorties[choisirLEnigme(reserve, new Set(), VISITES_FACILES, hasardDe(`m${g}`))!.difficulte]++
  assert.ok(sorties.difficile > 100 && sorties.difficile < sorties.facile && sorties.difficile < sorties.moyenne, JSON.stringify(sorties))
  // Jamais une vue ; plus de faciles, les premières visites prennent ce qui reste.
  const vues = new Set(reserve.filter(e => e.difficulte === 'facile').map(e => e.numero))
  for (let g = 0; g < 50; g++) assert.notEqual(choisirLEnigme(reserve, vues, 0, hasardDe(`v${g}`))?.difficulte, 'facile')
  // Toutes vues : plus d'énigme, donc pas de visite.
  assert.equal(choisirLEnigme(reserve, new Set(reserve.map(e => e.numero)), 9, hasardDe('x')), null)
})

// ── La phrase d'un Divin ──────────────────────────────────────────────────

test('la forme d’une phrase : un trait par lettre, l’apostrophe et le trait d’union montrés, les petits mots offerts — sauf un nombre', () => {
  const mots = motsDeLaLegende('Dix réponses, pas une faute : il n’a pas tremblé — vingt-cinq fois, 12 jours.')
  assert.deepEqual(
    mots.map(m => [m.texte, m.cache, m.forme]),
    [
      ['Dix', true, '___'],
      ['réponses', true, '________'],
      ['pas', false, '___'],
      ['une', true, '___'],
      ['faute', true, '_____'],
      ['il', false, '__'],
      ['n’a', false, '_’_'],
      ['pas', false, '___'],
      ['tremblé', true, '_______'],
      ['vingt-cinq', true, '_____-____'],
      ['fois', true, '____'],
      ['12', true, '__'],
      ['jours', true, '_____'],
    ],
  )
  for (const n of ['six', 'Dix', 'un', 'une', 'cent', 'mille', 'onze', 'dix-huit', '3', 'Vingt-cinq']) assert.ok(estUnNombre(n), n)
  for (const n of ['il', 'pas', 'les', 'sur', 'fil', 'lui']) assert.ok(!estUnNombre(n), n)
  // Aucune légende n'offre un nombre, ni un mot de plus de trois lettres.
  for (const cle of RECITS_CONNUS) {
    for (const m of motsDeLaLegende(legendeDe(cle)!)) {
      if (m.cache) continue
      assert.ok(!estUnNombre(m.texte) && m.texte.replace(/[’'-]/g, '').length <= 3, `${cle} offre « ${m.texte} »`)
    }
  }
})

test('ce qu’un profil voit d’une phrase : ses mots, les petits mots, la forme du reste — et combien tous en ont trouvé, jamais lesquels', () => {
  const legende = 'Dix réponses, pas une faute : il n’a pas tremblé.'
  const divin = { key: 'dv:essai', nom: 'L’Essai' }
  const vue = phraseVue(divin, legende, { siens: new Set([1]), deTous: new Set([1, 4, 8]) })
  assert.deepEqual(vue.mots[0], { forme: '___' }, 'un nombre, caché')
  assert.deepEqual(vue.mots[1], { forme: '________', texte: 'réponses', sien: true })
  assert.deepEqual(vue.mots[2], { forme: '___', texte: 'pas', offert: true })
  assert.deepEqual(vue.mots[4], { forme: '_____' }, 'trouvé par un autre : il ne le voit pas')
  assert.deepEqual([vue.aTrouver, vue.siens, vue.parTous, vue.reconstituee], [5, 1, 3, false])
  assert.ok(!JSON.stringify(vue).includes('faute') && !JSON.stringify(vue).includes('tremblé'))
  // Tous les mots trouvés, par tous : retrouvée — elle ne s'impose plus (la décision du 24 novembre 2026). Rien de plus
  // que ses mots ne part, et elle dit qu'elle se dévoile à sa demande.
  const retrouvee = phraseVue(divin, legende, { siens: new Set([1]), deTous: new Set([0, 1, 3, 4, 8]) })
  assert.deepEqual([retrouvee.reconstituee, retrouvee.aDevoiler, retrouvee.legende], [true, true, undefined])
  assert.deepEqual(retrouvee.mots.map(m => m.texte), [undefined, 'réponses', 'pas', undefined, undefined, 'il', 'n’a', 'pas', undefined])
  assert.ok(!JSON.stringify(retrouvee).includes('faute') && !JSON.stringify(retrouvee).includes('tremblé'))
  // Choisie (`lue`), elle se montre entière, sa ponctuation comprise.
  const entiere = phraseVue(divin, legende, { siens: new Set(), deTous: new Set([0, 1, 3, 4, 8]), lue: true })
  assert.equal(entiere.reconstituee, true)
  assert.equal(entiere.aDevoiler, undefined)
  assert.deepEqual(entiere.mots.map(m => m.texte), ['Dix', 'réponses', 'pas', 'une', 'faute', 'il', 'n’a', 'pas', 'tremblé'])
  assert.equal(entiere.legende, legende)
  // Lue avant d'être retrouvée — une ligne d'un serveur d'avant : rien de plus.
  assert.equal(phraseVue(divin, legende, { siens: new Set([1]), deTous: new Set([1, 4, 8]), lue: true }).legende, undefined)
  // Qui a trouvé chaque mot caché lui-même la voit entière, sans geste.
  const sienne = phraseVue(divin, legende, { siens: new Set([0, 1, 3, 4, 8]), deTous: new Set([0, 1, 3, 4, 8]) })
  assert.deepEqual([sienne.aDevoiler, sienne.legende], [undefined, legende])
  // Son porteur en connaît la légende : elle se montre entière à lui.
  const porteur = phraseVue(divin, legende, { siens: new Set(), deTous: new Set(), porteur: true })
  assert.equal(porteur.porteur, true)
  assert.equal(porteur.mots.every(m => m.texte), true)
  assert.equal(porteur.legende, legende)
  // Retrouvée par tous, son porteur n'a rien à dévoiler.
  assert.equal(phraseVue(divin, legende, { siens: new Set(), deTous: new Set([0, 1, 3, 4, 8]), porteur: true }).aDevoiler, undefined)
})

// Le premier retour de la production, le 24 novembre 2026 : « Je vois nulle
// part où rentrer le mot des autres. » Un mot qu'un autre lui a dit s'inscrit
// sur son trait (`Sphinx.inscrire`) : appris, il se montre à lui comme les
// siens, en argent — et compte pour la lire entière, qu'il a gagnée en
// coopérant.
test('un mot appris se montre à qui l’a inscrit, à part des siens, et compte pour lire la phrase entière', () => {
  const legende = 'Dix réponses, pas une faute : il n’a pas tremblé.'
  const divin = { key: 'dv:essai', nom: 'L’Essai' }
  const vue = phraseVue(divin, legende, { siens: new Set([1]), appris: new Set([4]), deTous: new Set([1, 4, 8]) })
  assert.deepEqual(vue.mots[4], { forme: '_____', texte: 'faute', appris: true })
  assert.deepEqual(vue.mots[8], { forme: '_______' }, 'trouvé par un autre, pas inscrit : il ne le voit pas')
  assert.deepEqual([vue.siens, vue.appris, vue.parTous], [1, 1, 3])
  assert.ok(!JSON.stringify(vue).includes('tremblé'))
  // Trouvés ou appris, tous ses mots cachés : la phrase est à lui, entière — sans attendre qu'elle soit retrouvée par tous.
  const entiere = phraseVue(divin, legende, { siens: new Set([1, 3]), appris: new Set([0, 4, 8]), deTous: new Set([1, 3, 4, 8]) })
  assert.deepEqual([entiere.legende, entiere.aDevoiler], [legende, undefined])
  // Un mot qu'il a aussi trouvé reste le sien, en or.
  assert.deepEqual(phraseVue(divin, legende, { siens: new Set([4]), appris: new Set([4]), deTous: new Set([4]) }).mots[4], { forme: '_____', texte: 'faute', sien: true })
})

test('un mot inscrit se lit comme on le tape : sans casse, sans accents, l’élision et le trait d’union permis', () => {
  // Les mots de la phrase inventée de la maquette, jamais ceux d'une légende.
  for (const [tape, texte] of [
    ['DEFIE', 'défie'],
    ['  défie ', 'défie'],
    ["l'heure", 'l’heure'],
    ['heure', 'l’heure'],
    ['rendez vous', 'rendez-vous'],
    ['rendezvous', 'rendez-vous'],
  ] as const) {
    assert.ok(motsEgaux(tape, texte), `« ${tape} » pour « ${texte} »`)
  }
  for (const [tape, texte] of [
    ['defi', 'défie'],
    ['l', 'l’heure'],
    ['', 'défie'],
    ['temps', 'défie'],
  ] as const) {
    assert.ok(!motsEgaux(tape, texte), `« ${tape} » n’est pas « ${texte} »`)
  }
})

test('à qui demander : tous ceux qui ont des mots, ses amis d’abord puis les plus riches — jamais lui, ni un masqué', () => {
  const t = (id: string, name: string, places: number[], le: number) => ({ id, name, avatar: '🦊', legendaire: null, le, places })
  const trouveurs = [t('lea', 'Léa', [1, 4, 9], 1), t('tom', 'Tom', [6], 2), t('moi', 'Moi', [1, 6], 3), t('zoe', 'Zoé', [4, 13], 4), t('cache', 'Caché', [1, 4, 6, 9, 13], 5)]
  // Il lit les places 1 et 6 (trouvées) et 8 (apprise) : ce qui lui manque de chacun se compte sur les autres.
  const liste = quiADesMotsPour(trouveurs, 'moi', new Set(['tom']), id => id === 'cache', new Set([1, 6, 8]))
  assert.deepEqual(
    liste.map(q => [q.name, q.mots, q.pourToi, q.ami ?? false]),
    [
      ['Tom', 1, 0, true],
      ['Léa', 3, 2, false],
      ['Zoé', 2, 2, false],
    ],
  )
  // Ses places ne sortent pas d'ici : des nombres seulement (invariant 21).
  for (const q of liste) assert.ok(!('places' in q), `${q.name} : pas de places`)
  // Tous, sans « et N autres » (le 6 décembre 2026) : la fenêtre les montre tous.
  const nombreux = Array.from({ length: 23 }, (_, i) => t(`p${i}`, `P${i}`, [i % 14], i))
  assert.equal(quiADesMotsPour(nombreux, 'moi', new Set(), () => false, new Set()).length, 23)
})

test('« pour toi » : ceux qui ont des mots qu’il n’a pas, ses amis d’abord, puis qui en a le plus ; trois visages', () => {
  const q = (id: string, pourToi: number, ami = false) => ({ id, avatar: '🦊', pourToi, ...(ami && { ami: true as const }) })
  // Dans l'ordre de « Tous » : Tom (ami, rien pour lui), Hugo, Léa, Zoé, Inès.
  const tous = [q('tom', 0, true), q('hugo', 3), q('lea', 2, true), q('zoe', 0), q('ines', 2)]
  assert.deepEqual(
    pourToiDAbord(tous).map(x => x.id),
    ['lea', 'hugo', 'ines'],
  )
  // L'aperçu : combien en ont, combien en ont pour lui, et ses trois visages — ceux qui en ont pour lui d'abord.
  const apercu = apercuDe(tous)
  assert.deepEqual([apercu.combien, apercu.pourToi, apercu.visages.map(v => v.id)], [5, 3, ['lea', 'hugo', 'ines']])
  // Rien de neuf pour lui chez personne : les visages de tous, dans l'ordre de « Tous ».
  assert.deepEqual(
    visagesDe(tous.map(x => ({ ...x, pourToi: 0 }))).map(x => x.id),
    ['tom', 'hugo', 'lea'],
  )
  assert.equal(VISAGES_DE_L_APERCU, 3)
})

test('le mot soufflé : d’abord un que personne n’a encore, sinon un qu’il n’a pas, au hasard de sa graine', () => {
  const caches = [0, 1, 3, 4, 8]
  for (let g = 0; g < 50; g++) assert.equal(choisirLeMot(caches, new Set([0]), new Set([0, 1, 3, 4]), hasardDe(`a${g}`)), 8)
  const pris = new Set<number>()
  for (let g = 0; g < 200; g++) pris.add(choisirLeMot(caches, new Set([0, 1]), new Set(caches), hasardDe(`b${g}`))!)
  assert.deepEqual([...pris].sort((a, b) => a - b), [3, 4, 8], 'tous trouvés par d’autres : un des siens qui manque, n’importe lequel')
  assert.equal(choisirLeMot(caches, new Set(caches), new Set(caches), hasardDe('c')), null, 'il les a tous')
  assert.equal(choisirLeMot(caches, new Set(), new Set(), hasardDe('d')), choisirLeMot(caches, new Set(), new Set(), hasardDe('d')), 'la même graine, le même mot')
})

// Le choix du propriétaire du 25 novembre 2026, « un mot neuf par jour » : à quinze habitués, la première phrase tombait
// en trois jours. Pas de mot neuf pour lui cette fois, le Sphinx souffle un mot que d'autres ont déjà trouvé et qu'il n'a pas.
test('pas de mot neuf cette fois, un mot déjà trouvé qu’il n’a pas ; s’il les a tous, un neuf quand même', () => {
  const caches = [0, 1, 3, 4, 8]
  const pris = new Set<number>()
  for (let g = 0; g < 200; g++) pris.add(choisirLeMot(caches, new Set([0]), new Set([0, 1, 3]), hasardDe(`e${g}`), { neufPermis: false })!)
  assert.deepEqual([...pris].sort((a, b) => a - b), [1, 3], 'trouvés par d’autres, qu’il n’a pas — jamais 4 ni 8')
  // Il a tous ceux qu'on a trouvés : le plus assidu ne repart pas les mains vides, un neuf quand même.
  assert.equal(choisirLeMot(caches, new Set([0, 1, 3]), new Set([0, 1, 3]), hasardDe('f'), { neufPermis: false }) !== null, true)
  assert.ok([4, 8].includes(choisirLeMot(caches, new Set([0, 1, 3]), new Set([0, 1, 3]), hasardDe('f'), { neufPermis: false })!))
  // Permis, rien ne change : d'abord un que personne n'a.
  assert.equal(choisirLeMot(caches, new Set([0]), new Set([0, 1, 3, 4]), hasardDe('g'), { neufPermis: true }), 8)
  assert.equal(MOTS_NEUFS_PAR_JOUR, 1)
})

// Le choix du propriétaire du 26 novembre 2026 : le premier résolu du jour emportait le mot neuf — « ça tombe toujours sur
// celui qui se lève le plus tôt ». La même chance pour chaque énigme résolue, réglée sur leur rythme.
test('la chance du mot neuf : un par jour en moyenne, sur le rythme des derniers jours — la même à toute heure', () => {
  const H = 3_600_000
  const J = 24 * H
  assert.deepEqual([MOTS_NEUFS_PAR_JOUR_MAX, JOURS_DU_RYTHME], [2, 7])
  // Rien encore de soufflé : toute la chance.
  assert.equal(chanceDuMotNeuf([], null, 100 * J), 1)
  // Cinq énigmes résolues par jour sur sept jours : une chance sur cinq ; une par jour, ou moins : toute la chance.
  const parJour = (n: number, jours: number, fin: number) => Array.from({ length: n * jours }, (_, i) => fin - Math.floor(i / n) * J - (i % n) * H - H)
  assert.equal(chanceDuMotNeuf(parJour(5, 7, 100 * J), 0, 100 * J), 1 / 5)
  assert.equal(chanceDuMotNeuf(parJour(1, 7, 100 * J), 0, 100 * J), 1)
  // Ce qui a plus de sept jours ne compte plus.
  assert.equal(chanceDuMotNeuf([...parJour(5, 7, 100 * J), ...parJour(20, 7, 93 * J)], 0, 100 * J), 1 / 5)
  // Un serveur de deux jours mesure son rythme sur deux jours : six énigmes, trois par jour.
  assert.equal(chanceDuMotNeuf(parJour(3, 2, 100 * J), 98 * J, 100 * J), 1 / 3)

  // Cinq habitués résolvent chaque jour, de 7 h à 22 h, deux mille jours durant — sur cent, le hasard seul écartait les
  // parts du simple au triple —, sous la règle du serveur (`Sphinx.geste`) : la chance du moment, deux mots neufs par jour
  // au plus, le tirage sur la graine de la visite, les huit derniers jours gardés.
  const heures = [7, 10, 13, 18, 22]
  let resolues: number[] = []
  let debut: number | null = null
  const parRang = heures.map(() => 0)
  let neufs = 0
  const DUREE = 2000
  for (let jour = 0; jour < DUREE; jour++) {
    let duJour = 0
    resolues = resolues.filter(t => t > jour * J - (JOURS_DU_RYTHME + 1) * J)
    heures.forEach((h, rang) => {
      const t = jour * J + h * H
      const permis = duJour < MOTS_NEUFS_PAR_JOUR_MAX && hasardDe(`joueur${rang}|${jour}|neuf`)() < chanceDuMotNeuf(resolues, debut, t)
      if (permis) {
        duJour++
        if (jour >= JOURS_DU_RYTHME) {
          parRang[rang]++
          neufs++
        }
        debut ??= t
      }
      resolues.push(t)
    })
  }
  const jours = DUREE - JOURS_DU_RYTHME
  assert.ok(neufs / jours > 0.85 && neufs / jours < 1.15, `un mot neuf par jour, à peu près : ${(neufs / jours).toFixed(2)}`)
  // Celui de 7 h n'en a plus tous les jours — avant, il les avait tous : chacun en reçoit sa part. Le plafond seul en ôte
  // un peu aux derniers du jour (deux déjà tombés, le troisième n'a plus sa chance) : cinq sur six de la part du premier.
  assert.ok(parRang[0] / neufs < 0.3, `la part du premier levé : ${parRang.join(', ')}`)
  assert.ok(Math.min(...parRang) / Math.max(...parRang) > 0.7, `la part de chacun, de 7 h à 22 h : ${parRang.join(', ')}`)
})

test('le souffle : la phrase dévoilée qu’il a choisi de finir, sinon le Divin du moment — jamais une phrase dévoilée de lui-même', () => {
  const rien = () => false
  // D'office, le Divin du moment.
  assert.deepEqual(divinDuSouffle({ moment: 'm', devoilees: ['a', 'b'], fil: null, connait: rien }), { divin: 'm', pourquoi: 'moment' })
  // Il a choisi de finir une phrase dévoilée : elle passe devant.
  assert.deepEqual(divinDuSouffle({ moment: 'm', devoilees: ['a', 'b'], fil: 'b', connait: rien }), { divin: 'b', pourquoi: 'choisie' })
  // Finie — ou lue, ou son Divin porté (`connait`) — : le Sphinx revient de lui-même au Divin du moment.
  assert.deepEqual(divinDuSouffle({ moment: 'm', devoilees: ['a', 'b'], fil: 'b', connait: c => c === 'b' }), { divin: 'm', pourquoi: 'moment' })
  // Un fil vers une phrase pas encore dévoilée — le Divin du moment, ou un suivant — ne vaut rien.
  assert.deepEqual(divinDuSouffle({ moment: 'm', devoilees: ['a'], fil: 'z', connait: rien }), { divin: 'm', pourquoi: 'moment' })
  // Rien à lui souffler du Divin du moment : plus de repli sur la plus ancienne des dévoilées (le 6 décembre 2026 : « il
  // ne faut pas avoir une énigme sur un divin déjà dévoilé », le propriétaire) — pas de visite.
  assert.equal(divinDuSouffle({ moment: 'm', devoilees: ['a', 'b'], fil: null, connait: c => c === 'm' || c === 'a' }), null)
  // Toutes dévoilées : de même, sauf celle qu'il a choisi de finir.
  assert.equal(divinDuSouffle({ moment: null, devoilees: ['a', 'b'], fil: null, connait: rien }), null)
  assert.deepEqual(divinDuSouffle({ moment: null, devoilees: ['a', 'b'], fil: 'a', connait: rien }), { divin: 'a', pourquoi: 'choisie' })
  // Il les connaît toutes : plus rien à lui souffler.
  assert.equal(divinDuSouffle({ moment: null, devoilees: ['a', 'b'], fil: 'a', connait: () => true }), null)
})

test('le Divin du moment : le premier de l’ordre dont tous n’ont pas trouvé chaque mot caché ; reconstituée, sa phrase passe au suivant', () => {
  // L'ordre nomme chacun des Divins une fois, ceux qui ont un récit.
  assert.deepEqual([...ORDRE_DU_SPHINX].sort(), [...RECITS_CONNUS].sort())
  const catalogue = new Set(DIVINS.map(d => d.key))
  const [premier, second, troisieme] = ORDRE_DU_SPHINX
  assert.equal(divinDuMoment(new Map(), catalogue), premier)
  const tous = (cle: string) => new Set(motsDeLaLegende(legendeDe(cle)!).flatMap((m, i) => (m.cache ? [i] : [])))
  // Tous les mots du premier, sauf un : il reste le Divin du moment.
  const presque = tous(premier)
  presque.delete([...presque][0])
  assert.equal(divinDuMoment(new Map([[premier, presque]]), catalogue), premier)
  // Tous : le suivant prend sa place, et la phrase du premier se montre entière.
  const mots = new Map([[premier, tous(premier)]])
  assert.equal(divinDuMoment(mots, catalogue), second)
  assert.deepEqual(phrasesReconstituees(mots, catalogue).map(p => [p.divin.key, p.legende]), [[premier, legendeDe(premier)]])
  // Un Divin pas encore au catalogue ne se tire pas : le Sphinx passe au suivant.
  assert.equal(divinDuMoment(mots, new Set([...catalogue].filter(c => c !== second))), troisieme)
  // Tous reconstitués : plus de Divin du moment.
  assert.equal(divinDuMoment(new Map(ORDRE_DU_SPHINX.map(c => [c, tous(c)])), catalogue), null)
})

test('un Divin descendu est dévoilé : le Sphinx ne le cherche plus, et sa phrase se lit à la demande, comme une reconstituée', () => {
  const catalogue = new Set(DIVINS.map(d => d.key))
  const [premier, second, troisieme] = ORDRE_DU_SPHINX
  // Le Divin du moment descend sur quelqu'un, quelques mots trouvés : le suivant prend sa place.
  const quelques = new Map([[premier, new Set([0])]])
  assert.equal(divinDuMoment(quelques, catalogue, legendeDe, new Set([premier])), second)
  // Un Divin plus loin dans l'ordre aussi : le Sphinx le saute le moment venu.
  assert.equal(divinDuMoment(quelques, catalogue, legendeDe, new Set([premier, second])), troisieme)
  // Ses phrases dévoilées : la descendue, marquée, sans être reconstituée — ni annoncée comme telle.
  assert.deepEqual(
    phrasesDevoilees(quelques, catalogue, legendeDe, new Set([premier])).map(p => [p.divin.key, p.descendu]),
    [[premier, true]],
  )
  assert.deepEqual(phrasesReconstituees(quelques, catalogue), [])
  // Vue par un profil qui n'a rien trouvé : la forme, à dévoiler à sa demande — rien de plus avant qu'il la lise.
  const legende = legendeDe(premier)!
  const voilee = phraseVue({ key: premier, nom: 'P' }, legende, { siens: new Set(), deTous: new Set([0]), descendu: true })
  assert.equal(voilee.descendu, true)
  assert.equal(voilee.reconstituee, false)
  assert.equal(voilee.aDevoiler, true)
  assert.equal(voilee.legende, undefined)
  assert.ok(voilee.mots.every(m => m.offert || m.texte === undefined || m.sien), 'aucun mot caché ne part avant qu’il la lise')
  // Lue : entière.
  const lue = phraseVue({ key: premier, nom: 'P' }, legende, { siens: new Set(), deTous: new Set([0]), descendu: true, lue: true })
  assert.equal(lue.legende, legende)
  assert.equal(lue.aDevoiler, undefined)
  // Pas descendu, la même ligne `lue` ne dévoile rien d'une phrase que tous n'ont pas retrouvée.
  assert.equal(phraseVue({ key: premier, nom: 'P' }, legende, { siens: new Set(), deTous: new Set([0]), lue: true }).legende, undefined)
})

// ── Le verdict ────────────────────────────────────────────────────────────

test('trois essais ; une réponse qui brûle n’en coûte pas, la même réponse fausse non plus ; le chat clôt', () => {
  assert.equal(ESSAIS_DU_SPHINX, 3)
  const e = enigme('32')
  let ligne = { etat: 'proposee' as const, essais: 0, reponses: [] as string[] }
  const geste = (g: Parameters<typeof appliquerLeGeste>[1], reponse?: string): any => {
    const r = appliquerLeGeste(ligne, g, reponse, e)
    if ('refus' in r) return r
    ligne = { ...ligne, ...r.apres } as typeof ligne
    return r
  }
  assert.deepEqual(geste('plus-tard'), { apres: { etat: 'plus-tard', essais: 0, reponses: [] } })
  assert.equal(ligne.etat, 'plus-tard')
  assert.equal(geste('ecouter').apres?.etat, 'proposee')
  assert.equal((geste('repondre', 'le tonnerre') as any).verdict, 'brulant')
  assert.equal(ligne.essais, 0, 'brûlant : pas un essai de moins')
  assert.equal((geste('repondre', 'la pluie') as any).verdict, 'faux')
  const redite = geste('repondre', 'La pluie !') as any
  assert.deepEqual([redite.verdict, redite.dejaDite, ligne.essais], ['faux', true, 1], 'la même, redite : pas un second essai')
  assert.equal((geste('repondre', 'le vent') as any).verdict, 'faux')
  assert.equal((geste('repondre', 'la neige') as any).verdict, 'perdu')
  assert.deepEqual([ligne.etat, ligne.essais], ['perdue', 3])
  assert.ok('refus' in geste('repondre', 'éclair'), 'close : plus rien ne se joue')
  // Juste au premier essai ; le chat, à tout moment avant la fin.
  ligne = { etat: 'proposee', essais: 0, reponses: [] }
  assert.deepEqual([(geste('repondre', 'éclair') as any).verdict, ligne.etat], ['juste', 'resolue'])
  ligne = { etat: 'plus-tard' as any, essais: 1, reponses: ['pluie'] }
  assert.deepEqual([(geste('chat') as any).verdict, ligne.etat], ['abandon', 'abandonnee'])
  // Une réponse vide ne coûte rien : elle se refuse.
  ligne = { etat: 'proposee', essais: 0, reponses: [] }
  assert.ok('refus' in geste('repondre', '  ! '))
})

// Le retour du propriétaire du 24 novembre 2026 : « il devrait interpeller
// une seule fois, puis c'est à l'utilisateur d'ouvrir l'énigme quand il le
// souhaite ». Son arrivée sur l'accueil se dit au serveur (`surgir`) : elle
// ne change rien à la visite, ni son état, ni ses essais, ni ses réponses.
test('surgir ne change rien à la visite : ni son état, ni ses essais, ni ses réponses', () => {
  const e = enigme('32')
  for (const avant of [
    { etat: 'proposee' as const, essais: 0, reponses: [] as string[] },
    { etat: 'plus-tard' as const, essais: 1, reponses: ['pluie'] },
  ]) {
    assert.deepEqual(appliquerLeGeste(avant, 'surgir', undefined, e), { apres: avant })
  }
  assert.ok('refus' in appliquerLeGeste({ etat: 'resolue', essais: 1, reponses: [] }, 'surgir', undefined, e), 'close : rien à surgir')
})

// ── L'énigme qui attend ───────────────────────────────────────────────────

// Le choix du propriétaire du 25 novembre 2026 : « garder l'énigme pas
// uniquement la journée mais jusqu'à la résolution », et ne pas interpeller
// tous les trois jours qui « s'en fout ». Elle mourait à minuit ; elle attend
// maintenant sa fin, et la suivante ne surgit que s'il a joué celle d'avant.
const midiDu = (jour: number) => Date.UTC(2026, 8, jour, 10, 0)
const uneVisite = (jour: string, etat: LigneDuSphinx['etat'], plus: Partial<LigneDuSphinx> = {}): LigneDuSphinx => ({
  jour,
  enigme: `e-${jour}`,
  divin: ORDRE_DU_SPHINX[0],
  etat,
  essais: 0,
  reponses: [],
  mot: null,
  proposeeLe: 1,
  ecouteeLe: null,
  closeLe: null,
  ...plus,
})

test('la visite en cours : sa dernière tant qu’elle n’est pas close, de quelque jour qu’elle date, ou finie aujourd’hui', () => {
  const aujourdhui = '2026-09-26'
  const finie = uneVisite('2026-09-20', 'resolue', { essais: 1, closeLe: midiDu(20) })
  // Posée il y a trois jours, remise à plus tard : elle attend encore.
  assert.equal(visiteEnCours([finie, uneVisite('2026-09-23', 'plus-tard')], aujourdhui)?.jour, '2026-09-23')
  assert.equal(visiteEnCours([finie, uneVisite('2026-09-23', 'proposee', { essais: 2 })], aujourdhui)?.essais, 2, 'ses essais la suivent')
  // Finie aujourd'hui, même posée avant : c'est la sienne du jour, et aucune autre ne vient ce jour-là.
  const finieAujourdhui = uneVisite('2026-09-23', 'resolue', { essais: 1, closeLe: midiDu(26) })
  assert.equal(visiteEnCours([finie, finieAujourdhui], aujourdhui), finieAujourdhui)
  // Finie un autre jour : plus rien en cours.
  assert.equal(visiteEnCours([finie, uneVisite('2026-09-23', 'perdue', { essais: 3, closeLe: midiDu(24) })], aujourdhui), undefined)
  // Une visite d'avant, restée ouverte sous la règle de minuit et qu'une autre a suivie, ne revient pas : seule la
  // dernière peut attendre.
  assert.equal(visiteEnCours([uneVisite('2026-09-20', 'proposee'), uneVisite('2026-09-22', 'abandonnee', { closeLe: midiDu(22) })], aujourdhui), undefined)
  // Les lignes à part ne sont pas des visites, même rangées après elles.
  assert.equal(visiteEnCours([finie, uneVisite('vue:32', 'vue'), uneVisite('appris:dv:x:3', 'appris'), uneVisite('inscrits:2026-09-26', 'inscrits')], aujourdhui), undefined)
  assert.equal(visiteEnCours([], aujourdhui), undefined)
})

test('la suivante ne surgit que s’il a joué celle d’avant — une réponse au moins — ; sa toute première surgit toujours', () => {
  assert.equal(laSuivanteSurgit(undefined), true, 'sa première visite')
  assert.equal(laSuivanteSurgit(uneVisite('2026-09-20', 'abandonnee')), false, 'la langue au chat, sans un essai')
  assert.equal(laSuivanteSurgit(uneVisite('2026-09-20', 'abandonnee', { essais: 1 })), true, 'un essai, puis le chat')
  assert.equal(laSuivanteSurgit(uneVisite('2026-09-20', 'resolue', { essais: 1 })), true)
  assert.equal(laSuivanteSurgit(uneVisite('2026-09-20', 'perdue', { essais: 3 })), true)
  // Une visite d'avant laissée sans une réponse jusqu'à minuit, sous la règle d'avant : il ne l'a pas jouée.
  assert.equal(laSuivanteSurgit(uneVisite('2026-09-20', 'proposee')), false)
})

// ── Les problèmes ─────────────────────────────────────────────────────────

// Le souhait du propriétaire du 25 novembre 2026, sur les « Can you solve this
// riddle? » de TED-Ed : une visite sur cinq, un problème — une petite histoire,
// une réponse fermée, un nombre ou un choix, sans indice —, puis sa solution
// pas à pas. Le banc pose celui de la maquette, le passeur (`passeur.ts`).

test('un problème se lit champ par champ : une réponse lisible, une bonne proposition dans la liste, une solution pas à pas', () => {
  const bon = {
    titre: 'Le passeur',
    recit: ['Un paragraphe.'],
    question: 'Combien ?',
    reponse: { sorte: 'nombre', valeur: 7 },
    explication: [{ dit: 'D’abord ceci.', etat: '🐐 | 🐺' }],
    source: { texte: 'Problème traditionnel' },
  }
  assert.deepEqual(lireUnProbleme(bon)?.reponse, { sorte: 'nombre', valeur: 7 })
  const choix = { ...bon, reponse: { sorte: 'choix', propositions: [{ texte: 'A' }, { texte: 'B', emoji: '🐐' }], bonne: 1 } }
  assert.deepEqual(lireUnProbleme(choix)?.reponse, { sorte: 'choix', propositions: [{ texte: 'A' }, { texte: 'B', emoji: '🐐' }], bonne: 1 })
  // Ce qui ne se pose pas : une bonne proposition hors de la liste, une seule proposition, une réponse illisible, rien à expliquer, sans source.
  for (const casse of [
    { ...choix, reponse: { ...choix.reponse, bonne: 2 } },
    { ...choix, reponse: { ...choix.reponse, propositions: [{ texte: 'A' }], bonne: 0 } },
    { ...bon, reponse: { sorte: 'nombre', valeur: 'sept' } },
    { ...bon, explication: [] },
    { ...bon, recit: [] },
    { ...bon, source: {} },
  ]) {
    assert.equal(lireUnProbleme(casse), null)
  }
})

test('la réponse d’un problème : un nombre en chiffres ou en lettres, ou la place d’une proposition ; illisible, redemandée sans coûter d’essai', () => {
  assert.deepEqual([nombreTape('7'), nombreTape(' 7 '), nombreTape('sept'), nombreTape('Sept !'), nombreTape('1 000'), nombreTape('dix-sept'), nombreTape('une')], [7, 7, 7, 7, 1000, 17, 1])
  assert.equal(nombreTape('beaucoup'), null)
  assert.deepEqual(lireLaReponse(PASSEUR, 'sept'), { lue: '7' })
  assert.ok('refus' in lireLaReponse(PASSEUR, 'la chèvre'))
  assert.deepEqual(lireLaReponse(PASSEUR_A_CHOISIR, '1'), { lue: '1' })
  for (const hors of ['3', '-1', 'la chèvre', '']) assert.ok('refus' in lireLaReponse(PASSEUR_A_CHOISIR, hors), `« ${hors} »`)
  assert.deepEqual([jugerLaReponse(PASSEUR, '7'), jugerLaReponse(PASSEUR, '6'), jugerLaReponse(PASSEUR_A_CHOISIR, '1'), jugerLaReponse(PASSEUR_A_CHOISIR, '0')], ['juste', 'faux', 'juste', 'faux'])
})

test('un problème à nombre se joue en trois essais, un problème à choisir d’un seul toucher ; rien n’y brûle', () => {
  assert.deepEqual([essaisDe(PASSEUR), essaisDe(PASSEUR_A_CHOISIR), essaisDe(enigme('32'))], [ESSAIS_DU_SPHINX, 1, ESSAIS_DU_SPHINX])
  let ligne = { etat: 'proposee' as const, essais: 0, reponses: [] as string[] }
  const geste = (e: Enigme, reponse: string): any => {
    const r = appliquerLeGeste(ligne, 'repondre', reponse, e)
    if (!('refus' in r)) ligne = { ...ligne, ...r.apres } as typeof ligne
    return r
  }
  assert.equal(geste(PASSEUR, 'beaucoup').statut, 400, 'illisible : pas un essai de moins')
  assert.equal(ligne.essais, 0)
  assert.equal(geste(PASSEUR, '5').verdict, 'faux')
  const redite = geste(PASSEUR, 'cinq')
  assert.deepEqual([redite.verdict, redite.dejaDite, ligne.essais], ['faux', true, 1], 'le même nombre, en lettres : pas un second essai')
  assert.equal(geste(PASSEUR, '6').verdict, 'faux')
  assert.deepEqual([geste(PASSEUR, '7').verdict, ligne.etat], ['juste', 'resolue'])
  // À choisir : une mauvaise proposition, et c'est fini.
  ligne = { etat: 'proposee', essais: 0, reponses: [] }
  assert.deepEqual([geste(PASSEUR_A_CHOISIR, '0').verdict, ligne.etat, ligne.essais], ['perdu', 'perdue', 1])
  ligne = { etat: 'proposee', essais: 0, reponses: [] }
  assert.deepEqual([geste(PASSEUR_A_CHOISIR, '1').verdict, ligne.etat], ['juste', 'resolue'])
})

test('une visite sur cinq pose un problème, tant qu’il en reste ; une réserve sans problème garde ses tirages d’avant', () => {
  assert.equal(PART_DES_PROBLEMES, 1 / 5)
  const enVers = enigmesDuSphinx().slice(0, 40)
  const problemes = Array.from({ length: 20 }, (_, i): Enigme => ({ ...PASSEUR, numero: `p${i}`, difficulte: (['facile', 'moyenne', 'difficile'] as const)[i % 3] }))
  let tires = 0
  const n = 4000
  for (let i = 0; i < n; i++) if (choisirLEnigme([...enVers, ...problemes], new Set(), VISITES_FACILES, hasardDe(`p|${i}`))?.sorte === 'probleme') tires++
  assert.ok(tires / n > 0.17 && tires / n < 0.23, `${tires} problèmes sur ${n} visites`)
  // Plus d'énigme à voir : un problème toujours ; plus de problème : une énigme toujours.
  assert.equal(choisirLEnigme([...enVers, ...problemes], new Set(enVers.map(e => e.numero)), 5, hasardDe('x'))?.sorte, 'probleme')
  assert.notEqual(choisirLEnigme([...enVers, ...problemes], new Set(problemes.map(e => e.numero)), 5, hasardDe('x'))?.sorte, 'probleme')
  // Une réserve dont tous les problèmes sont vus tire exactement comme une réserve sans problème : le hasard ne sert qu'à choisir.
  for (let i = 0; i < 50; i++) {
    const avant = choisirLEnigme(enVers, new Set(), i % 6, hasardDe(`q|${i}`))
    const apres = choisirLEnigme([...enVers, ...problemes], new Set(problemes.map(e => e.numero)), i % 6, hasardDe(`q|${i}`))
    assert.equal(apres?.numero, avant?.numero)
  }
})

// Le choix du propriétaire du 26 novembre 2026, « des riddles durs », et qu'ils viennent assez souvent : les problèmes ont
// leurs poids — un tiers de chaque difficulté —, les énigmes en vers gardent les leurs, une difficile sur cinq.
test('un problème sur trois est redoutable, passé ses premières visites ; les énigmes en vers gardent une difficile sur cinq', () => {
  assert.deepEqual(POIDS_DES_PROBLEMES, { facile: 1, moyenne: 1, difficile: 1 })
  const trois = (sorte: 'probleme' | 'enigme') =>
    Array.from({ length: 30 }, (_, i): Enigme => ({
      ...(sorte === 'probleme' ? PASSEUR : enigme('32')),
      numero: `${sorte}${i}`,
      difficulte: (['facile', 'moyenne', 'difficile'] as const)[i % 3],
    }))
  const partDesDifficiles = (reserve: Enigme[]) => {
    let dures = 0
    const n = 3000
    for (let i = 0; i < n; i++) if (choisirLEnigme(reserve, new Set(), VISITES_FACILES, hasardDe(`d|${i}`))?.difficulte === 'difficile') dures++
    return dures / n
  }
  const problemes = partDesDifficiles(trois('probleme'))
  assert.ok(problemes > 0.3 && problemes < 0.37, `problèmes : ${problemes.toFixed(3)} de redoutables`)
  const enVers = partDesDifficiles(trois('enigme'))
  assert.ok(enVers > 0.17 && enVers < 0.23, `énigmes en vers : ${enVers.toFixed(3)} de difficiles`)
  // Ses premières visites, un problème facile quand même.
  for (let i = 0; i < 50; i++) assert.equal(choisirLEnigme(trois('probleme'), new Set(), VISITES_FACILES - 1, hasardDe(`f|${i}`))?.difficulte, 'facile')
})

// ── L'énigme déchirée : ses morceaux ────────────────────────────────────────
//
// Le plan du 9 décembre 2026 (`retours/2026-12-09/l-enigme-dechiree/`) : une
// seule énigme pour tous, déchirée — trois morceaux pour une charade et un
// problème, trois ou quatre pour une énigme en vers. Aucune réponse ici : des
// places de lignes.

test('une pièce se déchire en morceaux d’un seul tenant, les plus longs d’abord, chaque ligne une fois', () => {
  assert.deepEqual(enMorceaux(4, 4), [[0], [1], [2], [3]])
  assert.deepEqual(enMorceaux(5, 3), [[0, 1], [2, 3], [4]])
  assert.deepEqual(enMorceaux(6, 3), [[0, 1], [2, 3], [4, 5]])
  assert.deepEqual(enMorceaux(7, 4), [[0, 1], [2, 3], [4, 5], [6]])
  assert.deepEqual(enMorceaux(3, 2), [[0, 1], [2]])
  const vers = (n: number, sorte: Enigme['sorte'] = 'enigme'): Enigme => ({ ...enigme('32'), sorte, vers: Array.from({ length: n }, (_, i) => `Vers ${i}`) })
  // Une énigme : quatre vers, quatre morceaux ; cinq ou six, trois ; sept ou huit, quatre — un couplet au plus chacun.
  assert.deepEqual([1, 2, 3, 4, 5, 6, 7, 8].map(n => morceauxDe(vers(n))?.length ?? 0), [0, 0, 0, 4, 3, 3, 4, 4])
  assert.ok([4, 5, 6, 7, 8].every(n => morceauxDe(vers(n))!.every(m => m.length <= 2)))
  // Une charade : trois morceaux dès trois vers.
  assert.deepEqual([2, 3, 4, 6].map(n => morceauxDe(vers(n, 'charade'))?.length ?? 0), [0, 3, 3, 3])
  // Un problème à nombre : ses paragraphes en deux, sa question à part ; à choisir, jamais en commun.
  assert.deepEqual(lignesDe(PASSEUR), [...PASSEUR.probleme!.recit, PASSEUR.probleme!.question])
  assert.deepEqual(morceauxDe(PASSEUR), [[0, 1], [2], [3]])
  assert.equal(morceauxDe(PASSEUR_A_CHOISIR), null, 'trois essais chacun essaieraient toutes ses propositions')
  // Jugée à l'aveugle, elle ne se déchire pas ; un découpage écrit à la main passe devant la règle.
  assert.equal(morceauxDe({ ...vers(6), commune: false }), null)
  assert.deepEqual(morceauxDe({ ...vers(6), morceaux: [[0], [1, 2, 3], [4, 5]] }), [[0], [1, 2, 3], [4, 5]])
})

test('un découpage écrit à la main se vérifie : chaque ligne une fois, dans l’ordre, deux morceaux au moins', () => {
  assert.deepEqual(lireLesMorceaux([[0, 1], [2], [3]], 4), [[0, 1], [2], [3]])
  for (const faux of [[[0, 1, 2, 3]], [[0, 1], [1, 2, 3]], [[0], [2, 3]], [[0, 1], [3, 2]], [[0, 1], []], 'tout', null, [[0, 1], ['2', 3]]]) {
    assert.equal(lireLesMorceaux(faux, 4), undefined, JSON.stringify(faux))
  }
})

test('la réserve livrée : chaque pièce en commun se déchire sur toutes ses lignes, et assez restent pour plusieurs semaines', () => {
  const communes = enigmesDuSphinx().filter(e => morceauxDe(e))
  for (const e of communes) {
    const m = morceauxDe(e)!
    assert.ok(m.length >= 3 && m.length <= 4, `pièce ${e.numero} : ${m.length} morceaux`)
    assert.deepEqual(m.flat(), lignesDe(e).map((_, i) => i), `pièce ${e.numero} : chaque ligne une fois`)
  }
  // Le test à l'aveugle du 9 décembre 2026 en a écarté trente-huit : un morceau seul les résolvait.
  assert.ok(communes.length >= 60, `${communes.length} pièces en commun`)
  assert.ok(enigmesDuSphinx().filter(e => e.commune === false).length >= 30)
})

// ── L'énigme déchirée : l'énigme du moment ──────────────────────────────────

/** Une énigme du moment, ouverte le 26 septembre 2026 à midi (Paris). */
const commune = (c: Partial<CommuneLue> = {}): CommuneLue => ({
  rang: 1,
  enigme: '32',
  ouverte: '2026-09-26',
  ouverteLe: Date.UTC(2026, 8, 26, 10),
  closeLe: null,
  issue: null,
  par: null,
  divin: null,
  mot: null,
  ...c,
})
const aMidi = (jour: number) => Date.UTC(2026, 8, jour, 10)

test('l’énigme du moment : reprise sept jours après son ouverture, à minuit ; la suivante le lendemain d’une réponse, le jour même d’une reprise', () => {
  const c = commune()
  // Sept jours : ouverte le 26, reprise au premier instant du 3 octobre (Paris, UTC+2).
  assert.equal(repriseLe(c), Date.UTC(2026, 9, 2, 22))
  assert.deepEqual([estOuverte(c, aMidi(32)), repriseDue(c, aMidi(32))], [true, false])
  assert.deepEqual([estOuverte(c, aMidi(33)), repriseDue(c, aMidi(33))], [false, true])
  assert.equal(finDe(c, aMidi(30)), null)
  assert.equal(finDe(c, aMidi(33)), repriseLe(c), 'passée, sa fin est sa reprise, même pas encore écrite')
  // Aucune encore : la première s'ouvre ; ouverte, pas d'autre.
  assert.equal(uneNeuvePeutSOuvrir(null, '2026-09-26', aMidi(26)), true)
  assert.equal(uneNeuvePeutSOuvrir(c, '2026-09-27', aMidi(27)), false)
  // Résolue le 27 : rien le 27, la suivante le 28 — une énigme par jour au plus.
  const resolue = commune({ closeLe: aMidi(27), issue: 'resolue', par: 'lea' })
  assert.equal(finDe(resolue, aMidi(40)), aMidi(27))
  assert.deepEqual([uneNeuvePeutSOuvrir(resolue, '2026-09-27', aMidi(27)), uneNeuvePeutSOuvrir(resolue, '2026-09-28', aMidi(28))], [false, true])
  // Reprise : la suivante le jour même, qu'elle soit écrite ou seulement due.
  assert.equal(uneNeuvePeutSOuvrir(c, '2026-10-03', aMidi(33)), true)
  assert.equal(uneNeuvePeutSOuvrir(commune({ closeLe: repriseLe(c), issue: 'reprise' }), '2026-10-03', aMidi(33)), true)
})

test('l’énigme du moment : une pièce jamais vue de personne, tirée à ses poids — les difficiles deux fois plus que les faciles', () => {
  const reserve = enigmesDuSphinx().filter(e => morceauxDe(e))
  const toutes = new Set(reserve.map(e => e.numero))
  assert.equal(choisirLaCommune(reserve, toutes, hasardDe('x')), null, 'toutes vues : plus rien')
  const vues = new Set(reserve.slice(1).map(e => e.numero))
  assert.equal(choisirLaCommune(reserve, vues, hasardDe('x'))?.numero, reserve[0].numero, 'la seule que personne n’a vue')
  // Deux serveurs, la même graine : la même pièce.
  assert.equal(choisirLaCommune(reserve, new Set(), hasardDe('commune|3'))?.numero, choisirLaCommune(reserve, new Set(), hasardDe('commune|3'))?.numero)
  assert.deepEqual(POIDS_EN_COMMUN, { facile: 1, moyenne: 2, difficile: 2 })
  const deux = [
    { ...enigme('32'), numero: 'f', difficulte: 'facile' as const },
    { ...enigme('32'), numero: 'd', difficulte: 'difficile' as const },
  ]
  let difficiles = 0
  for (let i = 0; i < 3000; i++) if (choisirLaCommune(deux, new Set(), hasardDe(`p|${i}`))?.numero === 'd') difficiles++
  assert.ok(difficiles / 3000 > 0.63 && difficiles / 3000 < 0.7, `${difficiles} difficiles sur 3000`)
  // Un problème à choisir, une pièce jugée trop facile : jamais.
  assert.equal(choisirLaCommune([PASSEUR_A_CHOISIR, { ...enigme('32'), commune: false }], new Set(), hasardDe('y')), null)
})

test('l’énigme du moment : son premier morceau, le moins tenu ; puis un de plus chaque jour où il passe, tant qu’il en reste', () => {
  const part = (id: string, ks: number[], jour = 26): PartDUnHabitue => ({
    profileId: id,
    morceaux: ks.map(k => ({ k, le: aMidi(jour), vuLe: null })),
    essais: 0,
    tentatives: [],
    ecouteeLe: null,
    mot: null,
  })
  const parts = new Map([
    ['lea', part('lea', [0])],
    ['tom', part('tom', [1])],
    ['ines', part('ines', [0])],
  ])
  // Zoé arrive : le morceau 2 ou 3, que personne ne tient — jamais le 0, tenu deux fois.
  for (let i = 0; i < 20; i++) assert.ok([2, 3].includes(morceauADonner(4, parts, 'zoe', '2026-09-26', hasardDe(`z|${i}`))!))
  // Léa a reçu le sien aujourd'hui : rien de plus. Demain, un de plus, le moins tenu de ceux qu'elle n'a pas.
  assert.equal(morceauADonner(4, parts, 'lea', '2026-09-26', hasardDe('l')), null)
  for (let i = 0; i < 20; i++) assert.ok([2, 3].includes(morceauADonner(4, parts, 'lea', '2026-09-27', hasardDe(`l|${i}`))!))
  // Elle les a tous : plus rien.
  assert.equal(morceauADonner(4, new Map([['lea', part('lea', [0, 1, 2, 3], 20)]]), 'lea', '2026-09-27', hasardDe('l')), null)
})

test('l’énigme du moment : le mot de tous, un que personne n’a ; une réponse déjà tentée se retrouve ; les tentatives se lisent avec méfiance', () => {
  assert.equal(motDeLaCommune([1, 4, 6], new Set([1, 6]), hasardDe('m')), 4)
  assert.equal(motDeLaCommune([1, 4], new Set([1, 4]), hasardDe('m')), null, 'tous trouvés : la phrase est retrouvée')
  const tentative: TentativeLue = { texte: 'La lune', lue: 'lune', verdict: 'faux', le: 1 }
  const parts = new Map([['tom', { profileId: 'tom', morceaux: [], essais: 1, tentatives: [tentative], ecouteeLe: null, mot: null }]])
  assert.deepEqual(dejaTentee(parts, 'lune'), tentative)
  assert.equal(dejaTentee(parts, 'soleil'), undefined)
  assert.deepEqual(lireLesTentatives([tentative, { texte: 'x' }, 'lune', null, { ...tentative, verdict: 'juste' }]), [tentative])
  assert.deepEqual(lireLesTentatives('{}'), [])
})
