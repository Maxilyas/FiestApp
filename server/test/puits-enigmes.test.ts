// Le puits du Sphinx, énigme par énigme : chaque fiche écrite est résolue par
// le programme avant d'entrer, sa solution rejouée par le chemin même du
// joueur (`rejouer`), et chaque moule qui en tire est essayé sur vingt-cinq
// graines. C'est le relecteur que les énigmes à lire n'ont pas : il ne dit pas
// si une énigme est belle, il dit qu'elle est juste.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { FICHES_OUVERTES, MOULES_OUVERTS, ficheOuverte } from '../../shared/puits/catalogue'
import { VISITES_POUR_UN_INDICE, alea, chuteDe, etoilesDe, indiceDe, niveauDuPalier, niveauxDuPalier, parmi, peutAnnuler, peutSouffler, rejouer, verifier, type Fiche, type Geste, type MouleQuelconque, type Niveau } from '../../shared/puits/socle'
import { faconsDeFinirLEchiquier, type FicheDEchiquier } from '../../shared/puits/moules/echiquier'
import { grillesFiniesDuCarre, type FicheDeCarre } from '../../shared/puits/moules/carre'
import { bilanDe, compteurDe } from '../../shared/puits/dire'
import { cordeDuSphinx, cordesDuPalier, ficheDe } from '../src/core/puits'
import { FICHES_A_SECRET, MOULES_A_SECRET } from '../src/core/secretsDuPuits'
import { suivre } from '../src/core/secretsDuPuits/rayons'

const mouleDe = (f: Fiche) => MOULES_OUVERTS[f.moule]!
const NIVEAUX: readonly Niveau[] = [1, 2, 3, 4, 5]

test('chaque énigme écrite porte un nom qui n’est qu’à elle, un moule connu, sa source et son récit', () => {
  const vus = new Set<string>()
  for (const f of FICHES_OUVERTES) {
    assert.ok(!vus.has(f.id), `deux fiches portent le nom ${f.id}`)
    vus.add(f.id)
    assert.ok(MOULES_OUVERTS[f.moule], `${f.id} nomme un moule inconnu : ${f.moule}`)
    assert.ok(f.source.length > 8, `${f.id} ne dit pas d’où elle vient`)
    assert.ok(f.recit.length >= 2 && f.regle, `${f.id} n’a pas son récit ou sa règle`)
    assert.ok(f.niveau >= 1 && f.niveau <= 5, `${f.id} : niveau ${f.niveau}`)
    assert.equal(ficheOuverte({ id: f.id }), f)
  }
})

test('chaque énigme écrite se résout, et sa solution rejouée coup par coup mène au but', () => {
  for (const f of FICHES_OUVERTES) {
    const m = mouleDe(f)
    const v = verifier(m, f)
    assert.ok(v.ok, `${f.id} : ${v.note}`)
    // Une énigme sans solution se gagne en le disant : c'est un vrai coup, que le serveur rejoue comme les autres — et le seul.
    if (f.impossible) assert.deepEqual(v.solution, [{ impossible: true }], `${f.id} est impossible, et se résout autrement qu’en le disant`)
    if (!v.solution) continue
    const r = rejouer(m, f, 1, v.solution.map(coup => ({ coup })))
    assert.equal(r.refus, undefined, `${f.id} : un coup de sa solution est refusé`)
    assert.deepEqual(r.fin, { gagne: true }, `${f.id} : sa solution ne mène pas au but`)
    assert.equal(etoilesDe(m, f, v, r), 3, `${f.id} : la meilleure solution ne vaut pas trois étoiles`)
  }
})

test('le programme retrouve les nombres des auteurs', () => {
  const coups = (id: string) => { const f = ficheOuverte({ id })!; return verifier(mouleDe(f), f).coups }
  // Dudeney, Amusements in Mathematics : onze traversées au n° 375, onze transvasements au n° 365.
  assert.equal(coups('dudeney-375'), 11)
  assert.equal(coups('dudeney-365'), 11)
  // Alcuin : sept traversées pour le loup, la chèvre et le chou ; Bachet : onze pour les trois maris jaloux.
  assert.equal(coups('loup-chevre-chou'), 7)
  assert.equal(coups('couples-jaloux'), 11)
})

test('une énigme tirée se retire à l’identique, se résout à chaque graine, et demande plus de coups plus bas', () => {
  for (const m of Object.values(MOULES_OUVERTS)) {
    if (!m.tirer) continue
    const moyennes: number[] = []
    for (const niveau of NIVEAUX) {
      let somme = 0
      for (let graine = 1; graine <= 5; graine++) {
        const f = m.tirer(niveau * 1000 + graine, niveau) as Fiche
        assert.deepEqual(JSON.parse(JSON.stringify(m.tirer(niveau * 1000 + graine, niveau))), JSON.parse(JSON.stringify(f)), `${m.cle} : la même graine tire deux énigmes`)
        assert.deepEqual(JSON.parse(JSON.stringify(ficheOuverte({ moule: m.cle, graine: niveau * 1000 + graine, niveau }))), JSON.parse(JSON.stringify(f)))
        assert.equal(f.niveau, niveau)
        assert.ok(f.tiree, `${f.id} ne se dit pas tirée`)
        const v = verifier(m, f)
        assert.ok(v.ok, `${f.id} (graine ${graine}, niveau ${niveau}) : ${v.note}`)
        somme += v.coups ?? 0
      }
      moyennes.push(somme / 5)
    }
    if (m.socle === 'chemin') assert.ok(moyennes[4]! > moyennes[0]!, `${m.cle} : le niveau 5 ne demande pas plus de coups que le niveau 1`)
  }
})

/**
 * Le juge des énigmes tirées, pour toute catégorie qui en invente — à livre ouvert comme à secret : le puits sans fond
 * n'est sympa que si ce qu'il invente l'est. Une énigme juste ne suffit pas : il la faut variée (vingt graines donnent
 * au moins `VARIETE_MIN` énigmes différentes à chaque niveau — sinon la quatrième corde repasse les mêmes), jamais
 * triviale (un chemin d'un seul pas n'est pas une énigme), nommée pour tenir sur une corde (`TITRE_MAX`), racontée, et
 * plus longue au fond qu'en haut.
 */
const VARIETE_MIN = 5
const TITRE_MAX = 40
/** Ce qu'une énigme demande de jouer : sa fiche sans ses mots ni son nom, et son départ — où une sonde tire son secret. */
const contenuDe = (m: MouleQuelconque, f: Fiche): string =>
  JSON.stringify({ ...f, id: undefined, titre: undefined, recit: undefined, source: undefined, regle: undefined, explication: undefined, depart: m.depart(f, 0) })
test('le juge des énigmes tirées : variées, jamais triviales, nommées pour tenir sur une corde, plus longues au fond', () => {
  const tireurs = [...Object.values(MOULES_OUVERTS), ...Object.values(MOULES_A_SECRET)].filter(m => m.tirer)
  assert.ok(tireurs.length >= 11, 'des catégories qui inventent')
  for (const m of tireurs) {
    const moyennes: number[] = []
    for (const niveau of NIVEAUX) {
      const ids = new Set<string>()
      let somme = 0
      for (let graine = 1; graine <= 20; graine++) {
        const f = m.tirer!(graine * 7919 + niveau, niveau) as Fiche
        // Le contenu, pas le nom : l'id d'une énigme inventée porte parfois sa graine, et vingt graines feraient vingt noms.
        ids.add(contenuDe(m, f))
        assert.ok(f.titre.length <= TITRE_MAX, `${m.cle} : « ${f.titre} » ne tient pas sur une corde`)
        assert.ok(f.recit.length >= 2 && f.recit.every(p => p.length > 8), `${m.cle} : ${f.id} n’est pas racontée`)
        assert.ok(f.regle.length > 8, `${m.cle} : ${f.id} n’a pas sa règle`)
        const v = verifier(m, f)
        assert.ok(v.ok, `${m.cle} : ${f.id} ne se résout pas`)
        if (m.socle === 'chemin' && !f.impossible) assert.ok((v.coups ?? 0) >= 2, `${m.cle} : ${f.id} se résout d’un seul pas`)
        somme += v.coups ?? 0
      }
      assert.ok(ids.size >= VARIETE_MIN, `${m.cle} : ${ids.size} énigmes différentes au niveau ${niveau} sur vingt graines`)
      moyennes.push(somme / 20)
    }
    if (m.socle === 'chemin') assert.ok(moyennes[0]! <= moyennes[2]! && moyennes[2]! <= moyennes[4]!, `${m.cle} : ${moyennes.map(x => x.toFixed(1)).join(' · ')} coups du niveau 1 au 5`)
  }
})

test('rejouer : une défaite fait repartir l’énigme, un coup refusé arrête la partie', () => {
  const f = ficheOuverte({ id: 'loup-chevre-chou' })!
  const m = mouleDe(f)
  // L'homme part avec le chou : le loup mange la chèvre, et l'énigme repart du début.
  const perdue = rejouer(m, f, 1, [{ coup: { traverse: ['homme', 'chou'] } }])
  assert.deepEqual(perdue.fin, { perdu: 'Le loup a mangé la chèvre.' })
  assert.equal(perdue.tours, 1)
  assert.equal(perdue.coups, 0)
  assert.deepEqual(perdue.etat, m.depart(f, 1))
  // Le loup ne sait pas mener la barque.
  const refusee = rejouer(m, f, 1, [{ coup: { traverse: ['loup'] } }, { coup: { traverse: ['homme'] } }])
  assert.equal(refusee.refus, 'Seul l’homme sait mener la barque.')
  assert.equal(refusee.lus, 0)
  // « Recommencer » compte un tour, et rien d'autre.
  const reprise = rejouer(m, f, 1, [{ coup: { traverse: ['homme', 'chevre'] } }, { recommence: true }])
  assert.equal(reprise.tours, 1)
  assert.equal(reprise.coups, 0)
  assert.equal(reprise.fin, null)
})

test('« Annuler » reprend le dernier coup d’un chemin, et le coup annulé ne compte plus — un duel et une énigme à secret, eux, ne se reprennent pas', () => {
  const f = ficheOuverte({ id: 'loup-chevre-chou' })!
  const m = mouleDe(f)
  const v = verifier(m, f)
  const premier = { coup: v.solution![0] }
  // Un pas, puis annulé : l'énigme est au départ, et rien n'a compté.
  const annule = rejouer(m, f, 1, [premier, { annule: true }])
  assert.equal(annule.refus, undefined)
  assert.deepEqual(annule.etat, m.depart(f, 0))
  assert.equal(annule.coups, 0)
  // La solution, avec un détour annulé au milieu : trois étoiles, comme sans détour.
  const detour = rejouer(m, f, 1, [premier, { coup: v.solution![1] }, { annule: true }, ...v.solution!.slice(1).map(coup => ({ coup }))])
  assert.deepEqual(detour.fin, { gagne: true })
  assert.equal(detour.coups, v.coups)
  assert.equal(etoilesDe(m, f, v, detour), 3)
  // Rien à annuler : un refus, qui arrête la liste là.
  assert.equal(rejouer(m, f, 1, [{ annule: true }]).refus, 'Il n’y a rien à annuler.')
  assert.equal(rejouer(m, f, 1, [premier, { recommence: true }, { annule: true }]).refus, 'Il n’y a rien à annuler.', '« Recommencer » vide ce qui s’annule')
  // Un duel : on reprendrait son coup après avoir vu la riposte.
  const duel = FICHES_OUVERTES.find(x => MOULES_OUVERTS[x.moule]!.riposte)!
  const md = mouleDe(duel)
  const coup = md.coups!(duel, md.depart(duel, 0))[0]
  assert.equal(rejouer(md, duel, 1, [{ coup }, { annule: true }]).refus, 'Ici, un coup joué ne se reprend pas.')
  // Une énigme à secret a appris ce qu'elle a demandé : jamais, quel que soit son socle — une pose à secret non plus.
  for (const ms of Object.values(MOULES_A_SECRET)) {
    assert.equal(peutAnnuler(ms), false, ms.cle)
    const fs = FICHES_A_SECRET.find(x => x.moule === ms.cle) ?? ms.tirer!(1, 1)
    assert.equal(rejouer(ms, fs, 1, [{ annule: true }]).refus, 'Ici, un coup joué ne se reprend pas.', ms.cle)
  }
  assert.equal(peutAnnuler({ socle: 'pose', vue: (f: Fiche) => f }), false)
})

test('« Annuler » reprend aussi le dernier coup d’une pose, et sa note n’en change pas ; après « C’est impossible » ou l’impasse d’un trait, rien ne s’annule', () => {
  // La tablée du 30 novembre 2026 : « les poses n'ont ni Annuler ni toujours Un indice ».
  const poses = FICHES_OUVERTES.filter(x => mouleDe(x).socle === 'pose')
  assert.ok(new Set(poses.map(x => x.moule)).size >= 5, 'des poses de cinq catégories')
  for (const f of poses) {
    const m = mouleDe(f)
    assert.ok(peutAnnuler(m), f.id)
    const v = verifier(m, f)
    // « C'est impossible » finit la partie : la seule solution d'une énigme impossible, et plus rien ne s'annule après.
    if (f.impossible) {
      assert.equal(rejouer(m, f, 1, [{ coup: v.solution![0] }, { annule: true }]).refus, 'La partie est finie.', f.id)
      continue
    }
    // Un coup qui ne finit rien, annulé : le plateau du départ, et rien n'a compté.
    const depart = m.depart(f, 0)
    const detour: Geste = { coup: m.coups!(f, depart).find(c => JSON.stringify(c) !== JSON.stringify(v.solution![0]) && !m.fini(f, m.jouer(f, depart, c).etat ?? depart)) }
    const annule = rejouer(m, f, 1, [detour, { annule: true }])
    assert.equal(annule.refus, undefined, f.id)
    assert.deepEqual(annule.etat, depart, f.id)
    assert.equal(annule.coups, 0, f.id)
    // Puis la solution : trois étoiles, comme sans détour — une pose compte ses départs, pas ses coups.
    const r = rejouer(m, f, 1, [detour, { annule: true }, ...v.solution!.map(c => ({ coup: c }))])
    assert.deepEqual(r.fin, { gagne: true }, f.id)
    assert.equal(r.tours, 0, f.id)
    assert.equal(etoilesDe(m, f, v, r), 3, `${f.id} : un détour annulé coûte une étoile`)
  }
  // L'impasse d'un trait est une défaite : l'énigme repart, et sa troisième étoile ne se rachète pas d'un « Annuler ».
  const trace = FICHES_OUVERTES.find(x => x.moule === 'trait' && !x.impossible && !(x as { levees?: number }).levees)!
  const mt = mouleDe(trace)
  const hasard = alea(7)
  let gestes: Geste[] = []
  for (let n = 0; n < 500 && rejouer(mt, trace, 1, gestes).tours === 0; n++) {
    const ici = rejouer(mt, trace, 1, gestes)
    // Un tracé au hasard qui finit la figure n'est pas une impasse : on repart d'une page blanche.
    gestes = ici.fin ? [] : [...gestes, { coup: parmi(hasard, mt.coups!(trace, ici.etat)) }]
  }
  const impasse = rejouer(mt, trace, 1, gestes)
  assert.equal(impasse.tours, 1, 'un tracé au hasard finit dans une impasse')
  assert.equal(rejouer(mt, trace, 1, [...gestes, { annule: true }]).refus, 'Il n’y a rien à annuler.')
})

test('un pas soufflé par le Sphinx est un coup permis, il mène au but, et coûte la troisième étoile', () => {
  for (const f of FICHES_OUVERTES) {
    const m = mouleDe(f)
    if (!peutSouffler(m)) continue
    const v = verifier(m, f)
    if (!v.solution) continue
    // De bout en bout, rien que des pas soufflés : chacun est permis, et la partie finit gagnée.
    let gestes: Geste[] = []
    for (let pas = 0; pas < 200; pas++) {
      const r = rejouer(m, f, 1, gestes)
      if (r.fin && 'gagne' in r.fin) break
      const coup = indiceDe(m, f, v, r.etat)
      assert.ok(coup != null, `${f.id} : pas d’indice au pas ${pas}`)
      gestes = [...gestes, { coup, indice: true }]
    }
    const r = rejouer(m, f, 1, gestes)
    assert.equal(r.refus, undefined, `${f.id} : un pas soufflé est refusé`)
    assert.deepEqual(r.fin, { gagne: true }, `${f.id} : les pas soufflés ne mènent pas au but`)
    assert.equal(r.indices, gestes.length)
    assert.equal(etoilesDe(m, f, v, r), 2, `${f.id} : soufflée, elle vaut deux étoiles`)
  }
  // D'un état hors de la solution connue, il trouve encore le pas : celui du plus court chemin d'ici.
  const f = ficheOuverte({ id: 'fontaine-5-3' })!
  const m = mouleDe(f)
  const v = verifier(m, f)
  const detour = m.coups!(f, m.depart(f, 0)).find(c => JSON.stringify(c) !== JSON.stringify(v.solution![0]))
  const ailleurs = m.jouer(f, m.depart(f, 0), detour).etat
  const coup = indiceDe(m, f, v, ailleurs)
  assert.ok(coup != null && m.jouer(f, ailleurs, coup).etat, 'un pas permis, d’ailleurs aussi')
  // Le damier et le trait ne soufflent pas : un indice offert à leurs énigmes possibles et refusé aux impossibles dirait
  // lesquelles le sont. Un duel non plus.
  for (const cle of ['damier', 'trait', 'dalles']) assert.equal(peutSouffler(MOULES_OUVERTS[cle]!), false, cle)
})

/** Les poses qui soufflent depuis la tablée du 30 novembre 2026 (les dessins cachés soufflaient déjà). */
const POSES_QUI_SOUFFLENT = ['echiquier', 'carre', 'allumettes'] as const
test('« Un indice » d’une pose : du départ comme d’un plateau abîmé, chaque pas soufflé est permis et mène au but, un pas par geste à défaire ou à faire, deux étoiles au plus', () => {
  for (const cle of POSES_QUI_SOUFFLENT) {
    const m = MOULES_OUVERTS[cle]!
    assert.ok(peutSouffler(m), cle)
    const tirees = NIVEAUX.flatMap(niveau => [1, 2, 3].map(graine => m.tirer!(graine * 104729 + niveau, niveau) as Fiche))
    for (const f of [...FICHES_OUVERTES.filter(x => x.moule === cle), ...tirees]) {
      const v = verifier(m, f)
      for (const graine of [0, 1, 2, 3]) {
        // Un plateau abîmé : quelques coups au hasard d'une graine fixe — aucun pour la graine 0, qui part du départ.
        const hasard = alea(graine * 7919 + 13)
        let gestes: Geste[] = []
        for (let n = 0; n < graine * 3; n++) {
          const ici = rejouer(m, f, 1, gestes)
          if (ici.fin) break
          gestes = [...gestes, { coup: parmi(hasard, m.coups!(f, ici.etat)) }]
        }
        // Chaque pas soufflé rapproche d'un geste la façon de finir la plus proche, et chaque coup au hasard l'en
        // éloigne d'un au plus : la solution entière, plus un pas par coup qui a abîmé le plateau.
        const borne = v.coups! + gestes.length
        let souffles = 0
        for (let r = rejouer(m, f, 1, gestes); !(r.fin && 'gagne' in r.fin); r = rejouer(m, f, 1, gestes)) {
          assert.ok(souffles < borne, `${f.id}, graine ${graine} : ${borne} pas soufflés sans finir`)
          const coup = indiceDe(m, f, v, r.etat)
          assert.ok(coup != null, `${f.id}, graine ${graine} : pas d’indice au pas ${souffles}`)
          assert.ok(m.jouer(f, r.etat, coup).etat, `${f.id}, graine ${graine} : la règle refuse le pas soufflé ${JSON.stringify(coup)}`)
          gestes = [...gestes, { coup, indice: true }]
          souffles++
        }
        const r = rejouer(m, f, 1, gestes)
        assert.equal(r.refus, undefined)
        assert.equal(r.indices, souffles, 'chaque pas soufflé se compte')
        if (souffles) assert.equal(etoilesDe(m, f, v, r), 2, `${f.id} : soufflée, deux étoiles`)
      }
    }
  }
})

test('les poses qui soufflent cherchent leurs façons de finir sous une borne : une écrite ne la passe jamais, une tirée de niveau 5 n’en visite pas le centième', () => {
  // Compté, jamais chronométré : la recherche se fait au premier indice, sur le téléphone.
  const visitees = (f: Fiche) => {
    const r = f.moule === 'echiquier' ? faconsDeFinirLEchiquier(f as FicheDEchiquier) : grillesFiniesDuCarre(f as FicheDeCarre)
    assert.ok(r, `${f.id} : aucune façon de finir`)
    assert.ok(r.toutes, `${f.id} : sa recherche passe la borne (${VISITES_POUR_UN_INDICE} visites)`)
    return r.visites
  }
  for (const f of FICHES_OUVERTES.filter(x => x.moule === 'echiquier' || x.moule === 'carre')) visitees(f)
  for (const cle of ['echiquier', 'carre'] as const) {
    let pire = 0
    for (let graine = 1; graine <= 30; graine++) pire = Math.max(pire, visitees(MOULES_OUVERTS[cle]!.tirer!(graine * 7919 + 5, 5) as Fiche))
    assert.ok(pire <= VISITES_POUR_UN_INDICE / 100, `${cle} : une énigme tirée de niveau 5 visite ${pire} nœuds`)
  }
})

test('recommencer un duel commencé, c’est laisser la partie au Sphinx', () => {
  const duel = FICHES_OUVERTES.find(x => MOULES_OUVERTS[x.moule]!.riposte)!
  const m = mouleDe(duel)
  const coup = m.coups!(duel, m.depart(duel, 0))[0]
  // Recommencé avant tout coup : rien n'est perdu.
  assert.equal(rejouer(m, duel, 1, [{ recommence: true }]).defaites, 0)
  // Après un coup : une partie perdue, et la troisième étoile avec elle.
  const r = rejouer(m, duel, 1, [{ coup }, { recommence: true }])
  assert.equal(r.defaites, 1)
  assert.equal(r.coups, 0)
})

test('une charge mal formée est un refus, jamais une exception', () => {
  for (const f of FICHES_OUVERTES) {
    const m = mouleDe(f)
    for (const coup of [null, undefined, 3, 'x', {}, { traverse: 'loup' }, { verse: [9, 9] }, { remplit: -1 }, { traverse: [null, {}] }]) {
      const r = m.jouer(f, m.depart(f, 0), coup)
      assert.ok(typeof r.refus === 'string' && !r.etat, `${f.id} accepte ${JSON.stringify(coup)}`)
    }
  }
})

test('à chaque palier, trois niveaux distincts : la plus sage fait descendre d’un palier, la plus dure de trois — et le puits durcit tous les six paliers', () => {
  assert.deepEqual([0, 5, 6, 12, 18, 24, 60].map(niveauDuPalier), [1, 1, 2, 3, 4, 5, 5])
  // Le risque se choisit dès la margelle, et jusqu'au fond : à la chute lue au niveau seul, les trois cordes des douze
  // premiers paliers disaient toutes « ↓ 1 », celles d'après vingt-quatre toutes « ↓ 3 ».
  for (const palier of [0, 3, 6, 11, 12, 17, 18, 24, 60, 400]) {
    const niveaux = niveauxDuPalier(palier)
    assert.equal(new Set(niveaux).size, 3, `palier ${palier} : trois niveaux distincts`)
    assert.deepEqual([...niveaux].sort(), [...niveaux], `palier ${palier} : de la plus sage à la plus dure`)
    assert.deepEqual(niveaux.map(n => chuteDe(n, palier)), [1, 2, 3], `palier ${palier} : un, deux, trois paliers`)
  }
  assert.deepEqual([0, 12, 18, 60].map(niveauxDuPalier), [[1, 2, 3], [2, 3, 4], [3, 4, 5], [3, 4, 5]])
  // Une énigme de l'atelier reprise comme corde, hors des trois niveaux : le rang le plus proche.
  assert.equal(chuteDe(1, 60), 1)
  assert.equal(chuteDe(5, 0), 3)
})

test('les trois cordes d’un palier tombent à ses trois niveaux, dans trois moules, et « Le Sphinx en invente une » à celui du milieu', () => {
  const faites: Record<string, unknown> = {}
  for (const palier of [0, 7, 13, 20, 90]) {
    for (let tirages = 0; tirages < 6; tirages++) {
      const cordes = cordesDuPalier('lea', palier, tirages, faites)
      const fiches = cordes.map(ficheDe)
      assert.ok(fiches.every(Boolean), `palier ${palier} : une corde qu’aucun moule ne refait`)
      assert.deepEqual(fiches.map(f => f!.niveau), [...niveauxDuPalier(palier)], `palier ${palier}, tirage ${tirages}`)
      assert.equal(new Set(fiches.map(f => f!.moule)).size, 3, `palier ${palier} : trois moules`)
      const sphinx = cordeDuSphinx('lea', palier, tirages, cordes)!
      assert.equal('niveau' in sphinx && sphinx.niveau, niveauxDuPalier(palier)[1])
    }
  }
})

/* ------------------------------------------------------------------ */
/* Les quatre genres du 30 novembre 2026                               */
/* ------------------------------------------------------------------ */

const recit = { niveau: 1 as const, titre: 'Essai', source: 'Écrite pour l’épreuve', recit: ['Une salle.', 'Une épreuve.'], regle: 'La règle.' }

test('le labyrinthe : il fait deux pas vers toi, de côté d’abord, un mur l’arrête, il t’attrape, et la porte te sort', () => {
  const m = MOULES_OUVERTS.minotaure!
  // Deux rangées de quatre : 0 1 2 3 au-dessus de 4 5 6 7. Une arête porte un mur : `c * 2` à droite de c, `c * 2 + 1` sous c.
  const salle = (murs: number[], thesee: number, minotaure: number) => ({ ...recit, id: 'mi-essai', moule: 'minotaure', large: 4, haut: 2, murs, porte: { case: 0, cote: 'g' as const }, thesee, minotaure })
  // Tu attends : il vient de deux cases, de côté.
  let r = rejouer(m, salle([], 0, 3), 1, [{ coup: { va: 'reste' } }])
  assert.deepEqual([r.etat.m, r.etat.trace], [1, [3, 2, 1]])
  // Un mur entre 1 et 2 : un pas, puis il bute — il ne cherche pas de détour.
  r = rejouer(m, salle([2], 0, 3), 1, [{ coup: { va: 'reste' } }])
  assert.deepEqual([r.etat.m, r.etat.trace], [2, [3, 2]])
  // De côté d'abord ; s'il ne peut pas, en haut ou en bas. Un mur entre 5 et 6 : il monte, puis repart de côté.
  r = rejouer(m, salle([10], 0, 6), 1, [{ coup: { va: 'reste' } }])
  assert.deepEqual(r.etat.trace, [6, 2, 1])
  // Il t'attrape : une défaite, et l'énigme repart de l'entrée.
  r = rejouer(m, salle([], 0, 2), 1, [{ coup: { va: 'reste' } }])
  assert.deepEqual([r.defaites, r.tours, r.etat.t, r.etat.m], [1, 1, 0, 2])
  // On ne se jette pas dans ses bras, ni à travers un mur.
  assert.match(m.jouer(salle([], 0, 1), m.depart(salle([], 0, 1), 0), { va: 'd' }).refus ?? '', /Minotaure est là/)
  assert.match(m.jouer(salle([0], 0, 3), m.depart(salle([0], 0, 3), 0), { va: 'd' }).refus ?? '', /mur/)
  // La porte : un pas de plus, de son côté, et l'on est dehors.
  r = rejouer(m, salle([], 0, 3), 1, [{ coup: { va: 'g' } }])
  assert.deepEqual(r.fin, { gagne: true })
  // Tiré, un labyrinthe demande toujours de la ruse : le plus court chemin seul (sans Minotaure) est plus court que le sien.
  for (const niveau of NIVEAUX) {
    const f = m.tirer!(niveau * 31, niveau) as Fiche & { thesee: number; minotaure: number }
    const seul = verifier({ ...m, depart: (x: typeof f) => ({ t: x.thesee, m: x.minotaure, trace: [] }), jouer: (x: typeof f, e: { t: number; m: number }, c: unknown) => { const g = m.jouer(x, { ...e, m: -1, trace: [] }, c); return g.etat ? { etat: { ...g.etat, m: e.m } } : g } } as MouleQuelconque, f)
    assert.ok(verifier(m, f).coups! > seul.coups!, `${f.id} : il ne gêne en rien`)
  }
})

test('le scarabée : son programme se compte, pas les retouches ; un lancer raté se dit sans rien coûter ; la formule raccourcit', () => {
  const m = MOULES_OUVERTS.scarabee!
  // Un couloir de quatre dalles, deux braseros : avancer, allumer, avancer, avancer, allumer.
  const couloir = { ...recit, id: 'sc-essai', moule: 'scarabee', large: 4, haut: 1, sol: 'sbsb', entree: 0, cap: 1 as const, tablette: 8, formule: 0 }
  const v = verifier(m, couloir)
  assert.equal(v.coups, 5)
  const graver = (...signes: string[]): Geste[] => signes.map(grave => ({ coup: { grave, dans: 'tablette' } }))
  // Gravé, effacé, regravé : quatre coups, et le programme n'a que deux signes — c'est lui que l'en-tête et les étoiles comptent.
  let r = rejouer(m, couloir, 1, [...graver('a', 'g'), { coup: { efface: 1, dans: 'tablette' } }, ...graver('l')])
  assert.equal(r.coups, 4)
  assert.equal(compteurDe(m, couloir, v, r).nombre, '2')
  // Lancé trop tôt, il s'arrête : un refus en mots, et la liste s'arrête là sans rien coûter.
  r = rejouer(m, couloir, 1, [...graver('a', 'l'), { coup: { lance: true } }])
  assert.match(r.refus ?? '', /encore éteint/)
  assert.equal(r.defaites, 0)
  // Le plus court : trois étoiles ; deux signes de trop sur cinq, deux étoiles — quel que soit le nombre de retouches.
  const juste = rejouer(m, couloir, 1, [...graver('a', 'g', 'd'), { annule: true }, { annule: true }, ...graver('l', 'a', 'a', 'l'), { coup: { lance: true } }])
  assert.deepEqual(juste.fin, { gagne: true })
  assert.equal(etoilesDe(m, couloir, v, juste), 3)
  assert.equal(bilanDe(m, couloir, v, juste), '5 signes : on ne fait pas mieux.')
  const long = rejouer(m, couloir, 1, [...graver('g', 'd', 'a', 'l', 'a', 'a', 'l'), { coup: { lance: true } }])
  assert.deepEqual(long.fin, { gagne: true })
  assert.equal(etoilesDe(m, couloir, v, long), 2)
  // La formule : trois braseros un sur deux, et réciter « avancer, allumer, avancer » trois fois bat les huit signes à la main.
  const allee = { ...couloir, id: 'sc-allee', large: 6, sol: 'sbsbsb', formule: 3 }
  assert.equal(verifier(m, allee).coups, 6)
  assert.equal(verifier(m, { ...allee, formule: 0 }).coups, 8)
  assert.match(m.jouer(allee, m.depart(allee, 0), { grave: 'f', dans: 'formule' }).refus ?? '', /elle-même/)
  // L'indice mène au but d'un programme abîmé : il efface ce qui est faux, grave ce qui manque, puis lance.
  let gestes: Geste[] = graver('d', 'a', 'a')
  for (let n = 0; n < 30 && !rejouer(m, allee, 1, gestes).fin; n++) gestes = [...gestes, { coup: indiceDe(m, allee, verifier(m, allee), rejouer(m, allee, 1, gestes).etat), indice: true }]
  assert.deepEqual(rejouer(m, allee, 1, gestes).fin, { gagne: true })
})

test('les rayons : bu de face, détourné en biais, renvoyé entre deux ou contre le mur ; une chambre qu’on ne peut confondre ; une conclusion fausse la réarme', () => {
  const m = MOULES_A_SECRET.rayons!
  const chambre = (...joyaux: number[]) => { const g = new Uint8Array(16); for (const j of joyaux) g[j] = 1; return g }
  // Quatre sur quatre, un joyau en b2 (la case 5). Les entrées : le haut 0 à 3, la droite 4 à 7, le bas 8 à 11, la gauche 12 à 15.
  assert.equal(suivre(4, chambre(5), 1), 'absorbe', 'de face, il le boit')
  assert.equal(suivre(4, chambre(5), 0), 12, 'en biais, il tourne le dos au joyau et ressort à gauche')
  assert.equal(suivre(4, chambre(1), 0), 'revenu', 'un joyau tapi contre le mur, de biais, le renvoie avant qu’il entre')
  assert.equal(suivre(4, chambre(8, 10), 1), 'revenu', 'deux joyaux qui l’encadrent le renvoient d’où il vient')
  // Le Sphinx ne cache ses joyaux que là où l'ensemble des rayons les distingue de toute autre cachette.
  const f = m.tirer!(7, 1)
  for (const tour of [0, 1, 2, 3]) {
    const cachette: number[] = m.depart(f, tour).cachette
    const reponses = (cases: number[]) => Array.from({ length: 16 }, (_, e) => suivre(4, chambre(...cases), e)).join()
    for (let a = 0; a < 16; a++) for (let b = a + 1; b < 16; b++) if (`${a},${b}` !== cachette.join()) assert.notEqual(reponses([a, b]), reponses(cachette), `tour ${tour} : ${a},${b} répond comme la cachette`)
  }
  // Juste du premier coup, en autant de rayons que la façon de faire du Sphinx : trois étoiles. Faux : la chambre se réarme.
  const v = verifier(m, f)
  assert.equal(v.coups, 6)
  const e0 = m.depart(f, 0)
  const juste = rejouer(m, f, 1, [{ coup: { rayon: 0 } }, { coup: { conclut: e0.cachette } }])
  assert.deepEqual(juste.fin, { gagne: true })
  assert.equal(etoilesDe(m, f, v, juste), 3)
  const faux = rejouer(m, f, 1, [{ coup: { conclut: [0, 1].every(c => e0.cachette.includes(c)) ? [2, 3] : [0, 1] } }])
  assert.deepEqual([faux.defaites, faux.tours], [1, 1])
  assert.notDeepEqual(faux.etat.cachette, e0.cachette)
  // Un rayon déjà connu — lancé, ou ressorti par là — ne se relance pas ; au-delà des rayons permis, il faut conclure.
  const premier = m.jouer(f, e0, { rayon: 0 }).etat
  assert.match(m.jouer(f, premier, { rayon: 0 }).refus ?? '', /sais déjà/)
  assert.match(m.jouer(f, { ...e0, rayons: Array.from({ length: f.coupsMax }, (_, i) => ({ entree: 15 - i, issue: 'absorbe' })) }, { rayon: 0 }).refus ?? '', /Plus de rayon/)
})

test('les pièges : chaque salle armée se finit sans deviner, le coin du départ est sûr, un piège la réarme, et le Sphinx souffle trois dalles sûres', () => {
  const m = MOULES_A_SECRET.pieges!
  for (const niveau of NIVEAUX) {
    for (const graine of [3, 17]) {
      const f = m.tirer!(graine, niveau)
      for (const tour of [0, 1]) {
        let e = m.depart(f, tour)
        assert.ok(e.ouvertes.length > 0 && e.ouvertes.every((c: number) => !e.cachette.includes(c)), `${f.id} : le coin ouvert porte un piège`)
        // La logique seule — celle qui souffle — l'ouvre jusqu'au bout, sans jamais marcher sur un piège.
        for (let n = 0; n < 200 && !m.fini(f, e); n++) e = m.jouer(f, { ...e, souffles: 0 }, { souffle: true }).etat ?? e
        assert.deepEqual(m.fini(f, e), { gagne: true }, `${f.id}, tour ${tour} : la logique n’en vient pas à bout`)
      }
    }
  }
  const f = m.tirer!(5, 3)
  const e0 = m.depart(f, 0)
  // Un piège : une défaite, et la salle se réarme ailleurs.
  const pris = rejouer(m, f, 1, [{ coup: { ouvre: e0.cachette[0] } }])
  assert.deepEqual([pris.defaites, pris.tours], [1, 1])
  assert.notDeepEqual(pris.etat.cachette, e0.cachette)
  // Trois dalles soufflées, sûres chacune ; la quatrième, non. Soufflée, la partie vaut deux étoiles au plus.
  let r = rejouer(m, f, 1, [1, 2, 3].map(() => ({ coup: { souffle: true }, indice: true as const })))
  assert.equal(r.refus, undefined)
  assert.equal(r.indices, 3)
  assert.ok(r.etat.ouvertes.length > e0.ouvertes.length)
  assert.match(m.jouer(f, r.etat, { souffle: true }).refus ?? '', /tout ce que je pouvais/)
  // Sans faux pas, trois étoiles ; un piège pris, deux. Une dalle qu'un zéro voisin a déjà ouverte se refuserait : on
  // n'ouvre que celles qui restent fermées.
  let gestes: Geste[] = []
  let e = e0
  for (let c = 0; c < f.large * f.haut; c++) if (!e0.cachette.includes(c) && !e.ouvertes.includes(c)) { e = m.jouer(f, e, { ouvre: c }).etat!; gestes = [...gestes, { coup: { ouvre: c } }] }
  r = rejouer(m, f, 1, gestes)
  assert.deepEqual(r.fin, { gagne: true })
  assert.equal(etoilesDe(m, f, verifier(m, f), r), 3)
  assert.equal(etoilesDe(m, f, verifier(m, f), { ...r, defaites: 1 }), 2)
})
