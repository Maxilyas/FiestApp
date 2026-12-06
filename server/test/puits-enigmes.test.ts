// Le puits du Sphinx, énigme par énigme : chaque fiche écrite est résolue par
// le programme avant d'entrer, sa solution rejouée par le chemin même du
// joueur (`rejouer`), et chaque moule qui en tire est essayé sur vingt-cinq
// graines. C'est le relecteur que les énigmes à lire n'ont pas : il ne dit pas
// si une énigme est belle, il dit qu'elle est juste.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { FICHES_OUVERTES, MOULES_OUVERTS, REGLES_DU_PUITS, REGLES_DU_SPHINX_FAILLIBLE, ficheOuverte } from '../../shared/puits/catalogue'
import { ORDRE_DES_SORTES, SORTES_DE_CORDES, sorteDeCorde, sortesDuPalier } from '../../shared/puits/socle'
import { CHANCE_D_ERREUR_DU_SPHINX, NIVEAUX_DES_CORDES, PALIERS_DU_PREMIER_SOUFFLE, PALIER_DU_CINQ_GARANTI, VISITES_POUR_UN_INDICE, alea, chuteDe, compteDe, depuisLeRang, etoilesDe, indiceDe, jusquAuRang, niveauDuPalier, niveauxDuPalier, parmi, peutAnnuler, peutSouffler, plusCourt, rejouer, riposteDuSphinx, tasser, tournantDe, verifier, type Fiche, type Geste, type Moule, type MouleQuelconque, type Niveau } from '../../shared/puits/socle'
import { GARDIENS, ceQuIlsVoient, gardiensLa, priseDe, type EtatDesGardiens, type FicheDesGardiens } from '../../shared/puits/moules/gardiens'
import { faconsDeFinirLEchiquier, type FicheDEchiquier } from '../../shared/puits/moules/echiquier'
import { grillesFiniesDuCarre, type FicheDeCarre } from '../../shared/puits/moules/carre'
import { bilanDe, compteurDe } from '../../shared/puits/dire'
import { cordeDuSphinx, cordesDuPalier, ficheDe, graineHorsDuLivre } from '../src/core/puits'
import { FICHES_A_SECRET, MOULES_A_SECRET } from '../src/core/secretsDuPuits'
import { suivre } from '../src/core/secretsDuPuits/rayons'
import { CADENAS_DU_NIVEAU, reponseDuCadenas } from '../src/core/secretsDuPuits/cadenas'
import { BALANCES_DU_NIVEAU } from '../src/core/secretsDuPuits/balance'
import { texteDIndice as texteDuCadenas } from '../../shared/puits/secrets/cadenas'
import { resoudreLesJarres } from '../../shared/puits/moules/jarres'
import { erreursDesAstres } from '../../shared/puits/moules/astres'
import { COMPTES_DU_NIVEAU } from '../../shared/puits/moules/compte'
import { MOTIFS_DES_DESSINS, nombresDe, resoudre, type FicheDeDessins } from '../../shared/puits/moules/dessins'
import { LAMPES, LAMPES_DU_NIVEAU, type FicheDeLampes } from '../../shared/puits/moules/lampes'
import { PARTAGE_DES_LE_NIVEAU, type FicheDeCruches } from '../../shared/puits/moules/cruches'
import { SANS_PREPARATION_DES_LE_NIVEAU, type FicheDeSabliers } from '../../shared/puits/moules/sabliers'
import { ISOLEE_DES_LE_NIVEAU, PARTIE_ISOLEE_DU_NIVEAU, sombre, voisines, type FicheDeDamier } from '../../shared/puits/moules/damier'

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

test('chaque genre a ses énigmes écrites : trois au Livre pour ceux que le Sphinx inventait seuls, et le serveur ne tend jamais une graine qui les referait', () => {
  // Le souhait du propriétaire du 5 décembre 2026 : « que d'abord les gens finissent toutes les énigmes dans l'original
  // avant de pouvoir inventer ». Treize genres n'avaient aucune énigme écrite.
  const moules: Readonly<Record<string, MouleQuelconque>> = { ...MOULES_OUVERTS, ...MOULES_A_SECRET }
  const fiches = [...FICHES_OUVERTES, ...FICHES_A_SECRET]
  for (const m of Object.values(moules)) assert.ok(fiches.some(f => f.moule === m.cle), `${m.nom} n’a aucune énigme écrite`)
  const DU_5_DECEMBRE = ['blocs', 'compte', 'gardiens', 'jarres', 'minotaure', 'scarabee', 'ariane', 'astres', 'dessins', 'balance', 'cadenas', 'pieges', 'rayons']
  // Les gardiens en ont reçu six de plus le lendemain, écrites pour deux gardiens neufs : « dans le noir », à part (plus bas).
  const duNoir = (f: Fiche) => f.id.startsWith('gardiens-noir-')
  for (const cle of DU_5_DECEMBRE) {
    const siennes = fiches.filter(f => f.moule === cle && !duNoir(f))
    // Les trois premiers niveaux : ceux des douze premiers paliers, et la plus douce d'un genre est au Livre.
    assert.deepEqual(siennes.map(f => f.niveau), [1, 2, 3], `${cle} : trois énigmes, aux niveaux 1, 2 et 3`)
    for (const f of siennes) {
      assert.equal(f.tiree, undefined, `${f.id} se dit tirée`)
      assert.ok(f.titre.length <= TITRE_MAX, `« ${f.titre} » ne tient pas sur une corde`)
      assert.match(f.source, /^(Gardée au Livre|Dessinée pour le Livre)/, `${f.id} ne dit pas qu’elle est du Livre`)
      assert.ok(verifier(moules[cle]!, f).ok, `${f.id} ne se résout pas`)
    }
    assert.equal(new Set(siennes.map(f => f.titre)).size, 3, `${cle} : trois titres`)
  }
  assert.equal(fiches.filter(f => f.moule !== 'devinette' && !duNoir(f)).length, 111, 'les énigmes du Livre au 5 décembre 2026, hors devinettes')
  assert.equal(fiches.filter(f => f.moule !== 'devinette').length, 117, 'les énigmes du Livre, hors devinettes : six salles « dans le noir » de plus le 6')

  // Une invention n'est jamais une énigme du Livre : sa solution, montrée après la langue au chat, dirait celle de
  // l'énigme écrite. Le tirage, lui, ne change pas — une partie en route s'y rejoue — : c'est le serveur qui écarte la
  // graine, là où il en choisit une (`graineHorsDuLivre`). Aux graines mêmes qui refont une énigme écrite (mesurées le
  // 5 décembre 2026 : au niveau 1, un genre a peu d'énigmes) : la graine rendue en est une autre, la même à chaque
  // demande, et son tirage n'est plus du Livre.
  const jouee = (f: Fiche) => JSON.stringify({ ...f, id: undefined, titre: undefined, recit: undefined, source: undefined, regle: undefined, tiree: undefined, niveau: undefined })
  const ecrites = new Set(fiches.map(jouee))
  const QUI_REFONT: readonly [cle: string, graine: number, niveau: Niveau][] = [
    ['scarabee', 2334, 1], ['scarabee', 3050, 1], ['scarabee', 3322, 2], ['scarabee', 4289, 2], ['scarabee', 8842, 3], ['scarabee', 10240, 3],
    ['jarres', 12740, 1], ['jarres', 14281, 1], ['compte', 2157, 1], ['compte', 11905, 1], ['compte', 13243, 2], ['compte', 18630, 2],
    ['astres', 2542, 1], ['astres', 4095, 1], ['ariane', 11404, 1], ['ariane', 12405, 1],
  ]
  for (const [cle, graine, niveau] of QUI_REFONT) {
    const m = moules[cle]!
    assert.ok(ecrites.has(jouee(m.tirer!(graine, niveau) as Fiche)), `${cle} : la graine ${graine} ne refait plus une énigme écrite — l’épreuve ne prouve plus rien`)
    const sure = graineHorsDuLivre(cle, niveau, graine)
    assert.notEqual(sure, graine, `${cle} : la graine ${graine} est tendue telle quelle`)
    const f = m.tirer!(sure, niveau) as Fiche
    assert.ok(!ecrites.has(jouee(f)), `${cle} : la graine ${sure} refait encore une énigme du Livre`)
    assert.ok(verifier(m, f).ok, `${cle} : la graine ${sure} ne se résout pas`)
    assert.equal(graineHorsDuLivre(cle, niveau, graine), sure, 'la même à chaque demande : les cordes d’un palier se retirent à chaque page')
  }
  // Une graine sans histoire revient telle quelle — aux graines des épreuves, dans chaque genre —, et un niveau sans
  // énigme écrite ne se vérifie pas : un tirage du plus haut niveau n'est pas refait pour rien.
  for (const cle of DU_5_DECEMBRE) {
    for (const niveau of NIVEAUX) {
      for (let g = 1; g <= 5; g++) {
        const graine = g * 7919 + niveau
        const sure = graineHorsDuLivre(cle, niveau, graine)
        if (niveau > 3) assert.equal(sure, graine, `${cle} : une graine du niveau ${niveau} a changé`)
        assert.ok(!ecrites.has(jouee(moules[cle]!.tirer!(sure, niveau) as Fiche)) || cle === 'pieges' || cle === 'rayons', `${cle} : la graine ${sure} refait une énigme du Livre`)
      }
    }
  }
  // Une sonde tire son secret de son nom, pas de sa fiche : deux salles aux mêmes mesures ne sont pas la même énigme.
  assert.equal(graineHorsDuLivre('rayons', 1, 4242), 4242)
  assert.equal(graineHorsDuLivre('pieges', 2, 4242), 4242)
  assert.equal(graineHorsDuLivre('inconnu', 2, 4242), 4242)
  // Et les cordes passent par elle : aucune corde tirée d'un profil, sur les douze premiers paliers, ne refait une écrite.
  // La quatrième corde n'invente que dans un genre fini : on la tire pour qui a tout fini, où elle invente partout.
  const toutFini = Object.fromEntries([...FICHES_OUVERTES, ...FICHES_A_SECRET].map(f => [f.id, { e: 'or' as const, etoiles: 1 as const, gel: 0 as const }]))
  for (let palier = 0; palier < 12; palier++) {
    for (const profil of ['a', 'b', 'c', 'd']) {
      const cordes = cordesDuPalier(profil, palier, 0, {})
      for (const c of [...cordes, ...cordesDuPalier(profil, palier, 0, toutFini), cordeDuSphinx(profil, palier, 0, cordes, toutFini)]) {
        if (!c || 'id' in c) continue
        const m = moules[c.moule]!
        if (m.socle !== 'sonde') assert.ok(!ecrites.has(jouee(ficheDe(c)!)), `la corde ${c.moule} ${c.graine} du palier ${palier} refait une énigme du Livre`)
      }
    }
  }
  // Les dessins du Livre sont dessinés à la main, hors de la bibliothèque du tirage, et se résolvent par la seule logique.
  for (const f of FICHES_OUVERTES.filter(x => x.moule === 'dessins') as FicheDeDessins[]) {
    assert.ok(!MOTIFS_DES_DESSINS.some(motif => motif.montre === f.montre), `${f.id} montre un dessin que le tirage sait faire`)
    assert.deepEqual(nombresDe(f.dessin), { lignes: f.lignes, colonnes: f.colonnes }, f.id)
    assert.ok(resoudre(f.taille, f.lignes, f.colonnes).resolue, `${f.id} demande de deviner`)
    assert.ok(f.taille <= 7, `${f.id} : à huit cases de côté, la salle défile en 360 × 640`)
    assert.doesNotMatch(f.id, /obelisque|trone|crocodile/, 'son nom de code dit ce qu’il montre')
  }
  // Une salle des pièges du Livre se finit par la seule logique, à sa première partie comme réarmée après un piège :
  // chaque dalle soufflée est une dalle que la logique sait sûre.
  const pieges = MOULES_A_SECRET.pieges!
  for (const f of FICHES_A_SECRET.filter(x => x.moule === 'pieges')) {
    for (const tour of [0, 1]) {
      let e = pieges.depart(f, tour) as { souffles: number }
      for (let pas = 0; pas < 80 && !pieges.fini(f, e); pas++) {
        const r = pieges.jouer(f, { ...e, souffles: 0 }, { souffle: true })
        assert.ok(r.etat, `${f.id}, tour ${tour} : la logique s’arrête — ${r.refus}`)
        e = r.etat as { souffles: number }
      }
      assert.deepEqual(pieges.fini(f, e), { gagne: true }, `${f.id}, tour ${tour}`)
    }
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
    // Un coup qui ne finit rien, annulé : le plateau du départ, et rien n'a compté. Un autre que le premier de la
    // solution, là où le moule dit ses coups permis ; sinon ce premier coup même — les dessins, le jour et la nuit et le
    // fil d'Ariane, écrits depuis le 5 décembre 2026, ne les énumèrent pas.
    const depart = m.depart(f, 0)
    const autre = m.coups?.(f, depart).find(c => JSON.stringify(c) !== JSON.stringify(v.solution![0]) && !m.fini(f, m.jouer(f, depart, c).etat ?? depart))
    const detour: Geste = { coup: autre ?? v.solution![0] }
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
  // lesquelles le sont. Un duel souffle depuis le 5 décembre 2026 (plus bas).
  for (const cle of ['damier', 'trait']) assert.equal(peutSouffler(MOULES_OUVERTS[cle]!), false, cle)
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

/** Les trois duels, et leurs fiches écrites puis quelques tirées de chaque niveau. */
const DUELS = ['cailloux', 'dalles', 'tablette'] as const
const fichesDeDuel = (cle: string): Fiche[] => [...FICHES_OUVERTES.filter(f => f.moule === cle), ...NIVEAUX.flatMap(n => [1, 2, 3].map(k => MOULES_OUVERTS[cle]!.tirer!(k * 7919 + n, n) as Fiche))]

test('le Sphinx d’un duel peut se tromper aux petits niveaux, jamais au plus haut — et une partie d’avant garde son Sphinx sans faute', () => {
  // Le 5 décembre 2026 : « le seul moyen de gagner, c'est que l'adversaire fasse une erreur, et je crois bien qu'il est
  // programmé pour ne pas en faire » (un joueur). Il en fait désormais, niveau par niveau, quand il a un coup qui gagne.
  const bons = ['a', 'b']
  const tous = ['a', 'b', 'c', 'd', 'e']
  const fautes = (niveau: Niveau, faillible: boolean, n = 4000) => {
    let hors = 0
    for (let g = 1; g <= n; g++) if (!bons.includes(riposteDuSphinx({ niveau, ...(faillible && { faillible: true as const }) }, alea(g * 7919), bons, tous))) hors++
    return hors / n
  }
  // Sans faute, comme avant : jamais un autre coup, et le hasard tiré d'un seul appel — le rejeu d'une partie d'avant ne change pas.
  for (const niveau of NIVEAUX) {
    assert.equal(fautes(niveau, false), 0)
    for (let g = 1; g <= 50; g++) assert.equal(riposteDuSphinx({ niveau }, alea(g), bons, tous), parmi(alea(g), bons))
  }
  // Faillible : à sa chance près, de moins en moins bas, plus du tout au plus haut niveau.
  for (const niveau of NIVEAUX) {
    const chance = CHANCE_D_ERREUR_DU_SPHINX[niveau]
    assert.ok(Math.abs(fautes(niveau, true) - chance) < 0.03, `niveau ${niveau} : ${fautes(niveau, true)} pour ${chance}`)
    if (niveau > 1) assert.ok(chance < CHANCE_D_ERREUR_DU_SPHINX[(niveau - 1) as Niveau], 'il se trompe moins en descendant')
  }
  assert.equal(CHANCE_D_ERREUR_DU_SPHINX[5], 0)
  // Rien qui gagne : n'importe quel coup, faillible ou non. Rien d'autre que ce qui gagne : il le joue.
  assert.ok(tous.includes(riposteDuSphinx({ niveau: 1, faillible: true }, alea(3), [], tous)))
  for (let g = 1; g <= 50; g++) assert.ok(bons.includes(riposteDuSphinx({ niveau: 1, faillible: true }, alea(g), bons, bons)))

  // Les règles vivent dans la corde de la partie : sans elles, la fiche même, sans faute ; sous elles, sa copie —
  // toujours la même, sous son nom —, et jamais celle d'une énigme qui n'est pas un duel.
  assert.equal(REGLES_DU_SPHINX_FAILLIBLE <= REGLES_DU_PUITS, true)
  for (const cle of DUELS) {
    const ecrite = FICHES_OUVERTES.find(f => f.moule === cle)!
    assert.equal(ficheOuverte({ id: ecrite.id }), ecrite)
    assert.equal(ecrite.faillible, undefined, 'la fiche écrite ne change jamais')
    const copie = ficheOuverte({ id: ecrite.id, regles: REGLES_DU_PUITS })!
    assert.deepEqual(copie, { ...ecrite, faillible: true })
    assert.equal(ficheOuverte({ id: ecrite.id, regles: REGLES_DU_PUITS }), copie, 'une seule copie par fiche : ses caches la retrouvent')
    const tiree = { moule: cle, graine: 4242, niveau: 2 as Niveau }
    assert.equal(ficheOuverte(tiree)!.faillible, undefined)
    assert.equal(ficheOuverte({ ...tiree, regles: REGLES_DU_PUITS })!.faillible, true)
    assert.equal(ficheOuverte({ ...tiree, regles: REGLES_DU_PUITS })!.id, ficheOuverte(tiree)!.id)
  }
  const chemin = FICHES_OUVERTES.find(f => f.moule === 'traversee')!
  assert.equal(ficheOuverte({ id: chemin.id, regles: REGLES_DU_PUITS }), chemin)

  // Sur les vrais duels : un joueur qui joue au hasard gagne plus souvent contre le Sphinx faillible, à chaque niveau où
  // il peut se tromper — compté sur des parties aux mêmes graines, jamais chronométré.
  const gagnees = (m: MouleQuelconque, f: Fiche, parties: number) => {
    const hasard = alea(11)
    let n = 0
    for (let p = 0; p < parties; p++) {
      const graine = 1 + Math.floor(hasard() * 1e9)
      const gestes: Geste[] = []
      for (;;) {
        const r = rejouer(m, f, graine, gestes)
        if (r.fin && 'gagne' in r.fin) { n++; break }
        if (r.defaites > 0) break
        gestes.push({ coup: parmi(hasard, m.coups!(f, r.etat)) })
      }
    }
    return n
  }
  for (const cle of DUELS) {
    const m = MOULES_OUVERTS[cle]!
    for (const ecrite of FICHES_OUVERTES.filter(f => f.moule === cle && f.niveau < 5)) {
      const [avant, apres] = [gagnees(m, ecrite, 600), gagnees(m, ficheOuverte({ id: ecrite.id, regles: REGLES_DU_PUITS })!, 600)]
      assert.ok(apres > avant, `${ecrite.id} : ${avant} parties gagnées sur 600 sans faute, ${apres} faillible`)
    }
  }
})

test('un duel dit qui peut gagner, souffle un coup qui gagne — rien d’une position perdue —, et une défaite dit à quel coup elle a tourné', () => {
  const auDeuxieme = new Set<string>()
  for (const cle of DUELS) {
    const m = MOULES_OUVERTS[cle]!
    assert.ok(m.peutGagner && m.indice && peutSouffler(m), `${cle} : un duel souffle depuis le 5 décembre 2026`)
    for (const f of fichesDeDuel(cle)) {
      const depart = m.depart(f, 0)
      // Qui commence peut gagner : c'est ce que le programme vérifie de chaque duel avant qu'il entre.
      assert.equal(m.peutGagner(f, depart), true, `${f.id} : qui commence ne peut pas gagner`)
      // Le coup soufflé laisse le Sphinx sans coup qui gagne — ou finit la partie.
      const souffle = m.indice(f, depart)
      assert.ok(souffle != null, `${f.id} : pas d’indice au départ`)
      const apres = m.jouer(f, depart, souffle).etat
      assert.ok(apres, `${f.id} : le coup soufflé est refusé`)
      assert.ok(m.fini(f, apres) ? 'gagne' in m.fini(f, apres)! : !m.peutGagner(f, apres), `${f.id} : le coup soufflé laisse la partie au Sphinx`)

      // De bout en bout sur ses indices, contre un Sphinx sans faute puis faillible : gagné sans une défaite, deux étoiles.
      for (const sous of [f, { ...f, faillible: true as const }]) {
        let gestes: Geste[] = []
        for (let pas = 0; pas < 60; pas++) {
          const r = rejouer(m, sous, 5, gestes)
          if (r.fin && 'gagne' in r.fin) break
          const coup = indiceDe(m, sous, verifier(m, sous), r.etat)
          assert.ok(coup != null, `${f.id} : plus d’indice au coup ${pas + 1}, d’une position qui gagne`)
          gestes = [...gestes, { coup, indice: true }]
        }
        const r = rejouer(m, sous, 5, gestes)
        assert.deepEqual(r.fin, { gagne: true }, `${f.id} : ses indices ne battent pas le Sphinx`)
        assert.equal(r.defaites, 0)
        assert.equal(etoilesDe(m, sous, verifier(m, sous), r), 2)
      }

      // Un premier coup qui laisse au Sphinx de quoi gagner : d'ici, plus d'indice — et contre un Sphinx sans faute,
      // quoi qu'on joue ensuite, la partie est perdue, et elle a tourné à ce premier coup.
      const faute = m.coups!(f, depart).find(c => { const e = m.jouer(f, depart, c).etat; return e && !m.fini(f, e) && m.peutGagner!(f, e) })
      if (!faute) continue
      let gestes: Geste[] = [{ coup: faute }]
      // (Si sa riposte n'a pas déjà fini la partie : un petit tas se vide en un échange, et l'énigme est alors repartie.)
      const apresLaFaute = rejouer(m, f, 5, gestes)
      if (apresLaFaute.defaites === 0) assert.equal(m.indice(f, apresLaFaute.etat), null, `${f.id} : un indice d’une position perdue`)
      for (let pas = 0; pas < 60 && rejouer(m, f, 5, gestes).defaites === 0; pas++) gestes = [...gestes, { coup: m.coups!(f, rejouer(m, f, 5, gestes).etat)[0] }]
      assert.equal(rejouer(m, f, 5, gestes).defaites, 1, `${f.id} : une faute au premier coup, et le Sphinx sans faute perd quand même`)
      assert.equal(tournantDe(m, f, 5, gestes), 1, `${f.id} : la partie a tourné au premier coup`)
      // Le bon premier coup, puis une faute : elle a tourné au deuxième. Une partie d'avant, recommencée, ne compte pas.
      // La faute se cherche d'où la partie en est vraiment : la riposte du Sphinx se tire au rang du geste.
      const apresLeBon: Geste[] = [{ coup: faute }, { recommence: true }, { coup: m.indice(f, depart) }]
      const ici = rejouer(m, f, 5, apresLeBon)
      if (ici.fin || ici.defaites !== 1) continue
      const seconde = m.coups!(f, ici.etat).find(c => { const e = m.jouer(f, ici.etat, c).etat; return e && (m.fini(f, e) ? 'perdu' in m.fini(f, e)! : m.peutGagner!(f, e)) })
      if (seconde === undefined) continue
      let deux: Geste[] = [...apresLeBon, { coup: seconde }]
      for (let pas = 0; pas < 60 && rejouer(m, f, 5, deux).defaites === 1; pas++) deux = [...deux, { coup: m.coups!(f, rejouer(m, f, 5, deux).etat)[0] }]
      assert.equal(rejouer(m, f, 5, deux).defaites, 2)
      assert.equal(tournantDe(m, f, 5, deux), 2, `${f.id} : la partie a tourné au deuxième coup`)
      // Tassée, la liste dit la même chose : le tournant se cherche dans la partie perdue, où qu'elle commence.
      const avantLeDernier = deux.slice(0, -1)
      assert.equal(tournantDe(m, f, 5, [...tasser(avantLeDernier, rejouer(m, f, 5, avantLeDernier)), deux.at(-1)!]), 2)
      auDeuxieme.add(cle)
    }
  }
  assert.deepEqual([...auDeuxieme].sort(), [...DUELS].sort(), 'chaque duel a eu sa partie tournée au deuxième coup')
  // Un chemin, une pose n'ont pas de tournant : rien à dire.
  const chemin = FICHES_OUVERTES.find(f => f.moule === 'traversee')!
  assert.equal(tournantDe(mouleDe(chemin), chemin, 1, [{ coup: verifier(mouleDe(chemin), chemin).solution![0] }]), null)
})

test('une liste tassée se rejoue comme la liste entière : le même état, les mêmes comptes, la même suite — ripostes et secrets compris', () => {
  // La borne des gestes ne compte que l'essai en cours (le 5 décembre 2026) : ce qui précède le dernier départ se tasse
  // en un report. Tassée, une partie doit se juger comme avant — ses étoiles se lisent de ses tours, de ses défaites et
  // de ses pas soufflés, la riposte d'un duel se tire au rang du geste, le secret d'une sonde au tour.
  const m0 = MOULES_OUVERTS.traversee!
  const f0 = FICHES_OUVERTES.find(x => x.id === 'loup-chevre-chou')!
  const premier = { coup: verifier(m0, f0).solution![0] }
  // Le report dit les comptes au départ de l'essai : un pas soufflé avant « Du début » y est, celui d'après se recompte.
  const liste: Geste[] = [{ ...premier, indice: true }, { recommence: true }, { ...premier, indice: true }]
  const r0 = rejouer(m0, f0, 1, liste)
  assert.equal(r0.debut, 2)
  assert.deepEqual(r0.report, { avant: 2, tours: 1, defaites: 0, indices: 1 })
  const t0 = tasser(liste, r0)
  assert.deepEqual(t0, [{ report: r0.report }, { ...premier, indice: true }])
  assert.equal(rejouer(m0, f0, 1, t0).indices, 2)
  // Les rangs se comptent depuis le départ de la partie, tassée ou non.
  assert.equal(compteDe(t0), 3)
  assert.deepEqual(depuisLeRang(t0, 2), liste.slice(2))
  assert.deepEqual(jusquAuRang(t0, 2), [{ report: r0.report }])
  assert.deepEqual(depuisLeRang(liste, 2), liste.slice(2))
  // Un seul geste avant l'essai en cours : un report à sa place ne raccourcirait rien, la liste reste telle quelle.
  const courte: Geste[] = [{ recommence: true }, premier]
  assert.deepEqual(tasser(courte, rejouer(m0, f0, 1, courte)), courte)
  // Un report ne se lit qu'en tête : ailleurs, la liste est fausse, et le rejeu s'arrête là.
  assert.equal(rejouer(m0, f0, 1, [premier, { report: r0.report }]).refus, 'Ces coups ne se lisent pas.')

  // Chaque genre qui dit ses coups, à livre ouvert ou à secret : une partie jouée au hasard d'une graine — des coups,
  // des « Du début », des « Annuler », des pas soufflés —, tassée à chaque geste, puis prolongée des mêmes gestes.
  const comptes = (r: ReturnType<typeof rejouer>) => JSON.stringify({ etat: r.etat, coups: r.coups, tours: r.tours, defaites: r.defaites, indices: r.indices })
  let duels = 0
  let secrets = 0
  let tassees = 0
  for (const [rang, m] of ([...Object.values(MOULES_OUVERTS), ...Object.values(MOULES_A_SECRET)] as MouleQuelconque[]).filter(x => x.coups && x.tirer).entries()) {
    const f = m.tirer!(4242 + rang, 2) as Fiche
    const hasard = alea(977 + rang)
    const gestes: Geste[] = []
    for (let n = 0; n < 36; n++) {
      const ici = rejouer(m, f, 7, gestes)
      assert.equal(ici.refus, undefined, `${m.cle} : la partie tirée ne se rejoue pas`)
      const permis = m.coups!(f, ici.etat)
      const tirage = hasard()
      if (tirage < 0.12 || !permis.length) gestes.push({ recommence: true })
      else if (tirage < 0.24 && peutAnnuler(m) && ici.coups > 0) gestes.push({ annule: true })
      else {
        const coup = parmi(hasard, permis)
        const geste: Geste = hasard() < 0.15 ? { coup, indice: true } : { coup }
        const apres = rejouer(m, f, 7, [...gestes, geste])
        // Un coup que la règle refuse, ou qui gagne : la partie doit durer — on repart du début à la place.
        gestes.push(apres.refus !== undefined || (apres.fin && 'gagne' in apres.fin) ? { recommence: true } : geste)
      }
    }
    const entiere = rejouer(m, f, 7, gestes)
    for (let k = 1; k <= gestes.length; k++) {
      const debut = gestes.slice(0, k)
      const r = rejouer(m, f, 7, debut)
      const t = tasser(debut, r)
      if (t.length < debut.length) tassees++
      assert.equal(compteDe(t), k, `${m.cle} : tassée au geste ${k}, elle ne compte plus ses gestes depuis le départ`)
      const rt = rejouer(m, f, 7, t)
      assert.equal(rt.refus, undefined, `${m.cle} : tassée au geste ${k}, elle ne se rejoue plus`)
      assert.equal(comptes(rt), comptes(r), `${m.cle} : tassée au geste ${k}, elle ne mène plus au même point`)
      // La suite — et, tassée une seconde fois au bout, encore la même partie.
      const suite = [...t, ...gestes.slice(k)]
      const rs = rejouer(m, f, 7, suite)
      assert.equal(comptes(rs), comptes(entiere), `${m.cle} : tassée au geste ${k}, sa suite ne mène plus au même point`)
      // Seule la phrase d'une défaite au tout dernier geste ne se redit pas d'une liste tassée juste après : l'énigme
      // est déjà repartie, et le serveur a dit cette phrase du rejeu de la liste entière, avant de la tasser.
      if (k < gestes.length) assert.deepEqual(rs.fin, entiere.fin, `${m.cle} : tassée au geste ${k}, sa suite ne finit plus pareil`)
      const deuxFois = tasser(suite, rs)
      assert.equal(compteDe(deuxFois), gestes.length)
      assert.equal(comptes(rejouer(m, f, 7, deuxFois)), comptes(entiere), `${m.cle} : tassée deux fois, elle ne mène plus au même point`)
    }
    if (m.riposte) duels++
    if (MOULES_A_SECRET[m.cle]) secrets++
  }
  assert.ok(duels >= 3, 'les trois duels y sont passés : leurs ripostes se tirent au rang du geste')
  assert.ok(secrets >= 1, 'un genre à secret au moins : son secret se retire au tour')
  assert.ok(tassees > 100, `${tassees} listes tassées seulement : l’épreuve ne tasse presque rien`)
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

test('à chaque palier, trois niveaux distincts : la plus sage fait descendre d’un palier, la plus dure de trois — et le niveau visé monte tous les six paliers', () => {
  assert.deepEqual([0, 5, 6, 12, 18, 24, 60].map(niveauDuPalier), [1, 1, 2, 3, 4, 5, 5])
  // Le risque se choisit dès la margelle, et jusqu'au fond : à la chute lue au niveau seul, les trois cordes des douze
  // premiers paliers disaient toutes « ↓ 1 », celles d'après vingt-quatre toutes « ↓ 3 ». Depuis que les niveaux se
  // tirent, ils ne se suivent plus (1, 3, 5) : la chute se lit au rang.
  for (let palier = 0; palier < 2000; palier++) {
    const niveaux = niveauxDuPalier(palier)
    assert.ok(niveaux[0] < niveaux[1] && niveaux[1] < niveaux[2], `palier ${palier} : trois niveaux distincts, de la plus sage à la plus dure`)
    assert.ok(niveaux[0] <= 3 && niveaux[1] >= 2 && niveaux[1] <= 4 && niveaux[2] >= 3, `palier ${palier} : ${niveaux}`)
    assert.deepEqual(niveaux.map(n => chuteDe(n, palier)), [1, 2, 3], `palier ${palier} : un, deux, trois paliers`)
    assert.deepEqual(niveauxDuPalier(palier), niveaux, 'le même tirage à chaque visite')
  }
  // Une énigme de l'atelier reprise comme corde, hors des trois niveaux : le rang le plus proche, le plus sage à égalité.
  const ou = (cherche: string) => Array.from({ length: 2000 }, (_, p) => p).find(p => niveauxDuPalier(p).join() === cherche)!
  assert.equal(chuteDe(5, 0), 3)
  assert.equal(chuteDe(2, ou('1,3,5')), 1, 'entre 1 et 3, la plus sage')
  assert.equal(chuteDe(4, ou('1,3,5')), 2)
  assert.equal(chuteDe(1, ou('3,4,5')), 1)
})

test('plus bas, les niveaux se tirent : des énigmes faciles jusqu’au fond, de la variété à chaque palier, et jamais deux paliers de suite sans un niveau 5', () => {
  // Le 1er décembre 2026 : du palier 18 au fond, les cordes tendaient 3, 4 et 5 pour toujours — « dès que l'on descend
  // un peu on a plus du tout d'énigme facile » (le propriétaire).
  for (let palier = 0; palier < PALIERS_DU_PREMIER_SOUFFLE; palier++) assert.deepEqual(niveauxDuPalier(palier), [1, 2, 3], 'le premier souffle')
  const tranche = Array.from({ length: 400 }, (_, i) => niveauxDuPalier(300 + i))
  const part = (f: (n: readonly number[]) => boolean) => tranche.filter(f).length / tranche.length
  assert.ok(part(n => n[0] <= 2) >= 1 / 2, `au fond, la plus sage de niveau 1 ou 2 : ${part(n => n[0] <= 2)}`)
  assert.ok(part(n => n[0] === 1) >= 1 / 6, `au fond, la plus sage de niveau 1 : ${part(n => n[0] === 1)}`)
  assert.ok(part(n => n[2] === 5) >= 2 / 3, `au fond, la plus dure de niveau 5 : ${part(n => n[2] === 5)}`)
  assert.equal(new Set(tranche.map(n => n.join())).size, NIVEAUX_DES_CORDES.length, 'les dix façons paraissent')
  // De palier en palier, ça change : jamais la même façon dix fois de suite.
  for (let i = 0; i + 10 <= tranche.length; i++) assert.ok(new Set(tranche.slice(i, i + 10).map(n => n.join())).size > 1)
  for (let palier = PALIER_DU_CINQ_GARANTI + 1; palier < 5000; palier++) {
    assert.ok(niveauxDuPalier(palier)[2] === 5 || niveauxDuPalier(palier - 1)[2] === 5, `paliers ${palier - 1} et ${palier} : un niveau 5`)
  }
})

/** Le Livre de ces genres appris — de tous, sans argument : ce qui les finit (`genreFini`), sans rien d'autre. */
const appris = (...moules: string[]) =>
  Object.fromEntries([...FICHES_OUVERTES, ...FICHES_A_SECRET].filter(f => !moules.length || moules.includes(f.moule)).map(f => [f.id, { e: 'or' as const, etoiles: 1 as const, gel: 0 as const }]))

test('les trois cordes d’un palier tombent à ses trois niveaux, dans trois moules, et « Le Sphinx en invente une » à celui du milieu — dans un genre fini seulement', () => {
  const faites: Record<string, unknown> = {}
  for (const palier of [0, 7, 13, 20, 90]) {
    for (let tirages = 0; tirages < 6; tirages++) {
      const cordes = cordesDuPalier('lea', palier, tirages, faites)
      const fiches = cordes.map(ficheDe)
      assert.ok(fiches.every(Boolean), `palier ${palier} : une corde qu’aucun moule ne refait`)
      assert.deepEqual(fiches.map(f => f!.niveau), [...niveauxDuPalier(palier)], `palier ${palier}, tirage ${tirages}`)
      assert.equal(new Set(fiches.map(f => f!.moule)).size, 3, `palier ${palier} : trois moules`)
      // La quatrième corde (le choix du propriétaire du 5 décembre 2026) : aucune tant qu'aucun genre n'est fini — une
      // énigme ensablée n'en finit aucun — ; puis elle invente dans les genres finis, et dans eux seuls.
      assert.equal(cordeDuSphinx('lea', palier, tirages, cordes, {}), null, 'rien de fini : pas de quatrième corde')
      assert.equal(cordeDuSphinx('lea', palier, tirages, cordes, Object.fromEntries(Object.keys(appris('lampes')).map(id => [id, { e: 'sable' as const }]))), null)
      const pris = new Set(fiches.map(f => f!.moule))
      // Deux genres finis que ses trois cordes n'ont pas pris, s'il en reste : elle invente dans l'un d'eux.
      const finis = ['lampes', 'grenouilles', 'cadenas', 'trait'].filter(g => !pris.has(g)).slice(0, 2)
      const sphinx = cordeDuSphinx('lea', palier, tirages, cordes, appris(...finis))!
      assert.ok('moule' in sphinx && finis.includes(sphinx.moule), `palier ${palier} : elle invente hors des genres finis`)
      assert.equal(sphinx.niveau, niveauxDuPalier(palier)[1])
      // Tout fini : n'importe quel genre que ses cordes n'ont pas pris.
      const partout = cordeDuSphinx('lea', palier, tirages, cordes, appris())!
      assert.ok('moule' in partout && !pris.has(partout.moule))
    }
  }
})

test('les trois cordes d’un palier : une à deviner, une à déduire, une à manœuvrer — chaque genre a la même chance dans sa sorte, et le risque tourne', () => {
  // Le 5 décembre 2026, le choix du propriétaire après les premiers retours de la production : « que les trois cordes,
  // ça soit à chaque fois un thème, dont une est à chaque fois une énigme ». Jusque-là, chaque genre avait la même
  // chance de tenir une corde (son choix du 1er décembre) : il la garde, dans sa sorte.
  const tous: Record<string, MouleQuelconque> = { ...MOULES_OUVERTS, ...MOULES_A_SECRET }
  // Chaque genre est rangé exprès : la liste qu'il a relue. Un genre de plus rougit ici tant qu'il n'y est pas.
  const attendues = {
    deviner: ['devinette'],
    deduire: ['menteurs', 'sorite', 'grille', 'cadenas', 'balance', 'code', 'sarcophage', 'rayons', 'pieges', 'chiffre', 'cryptarithme', 'astres', 'dessins', 'carre', 'echiquier', 'damier', 'ariane'],
    manoeuvrer: ['traversee', 'cruches', 'sabliers', 'lampes', 'grenouilles', 'glisser', 'blocs', 'minotaure', 'scarabee', 'jarres', 'compte', 'gardiens', 'cailloux', 'dalles', 'tablette', 'allumettes', 'trait'],
  }
  for (const sorte of ORDRE_DES_SORTES) {
    assert.deepEqual(Object.values(tous).filter(m => sorteDeCorde(m) === sorte).map(m => m.cle).sort(), [...attendues[sorte]].sort(), SORTES_DE_CORDES[sorte].nom)
  }

  // Qui a fini tout le Livre hors des devinettes, à plusieurs profondeurs et à plusieurs tirages : une corde de chaque
  // sorte, dans l'ordre que le palier tire — le même pour tous, « D'autres cordes » ne le change pas —, et plus rien
  // d'écrit à tendre : chaque corde s'invente.
  const livre = [...FICHES_OUVERTES, ...FICHES_A_SECRET]
  const saufLesDevinettes = Object.fromEntries(livre.filter(f => f.moule !== 'devinette').map(f => [f.id, { e: 'or' }]))
  const vus = new Map<string, number>(Object.keys(tous).map(g => [g, 0]))
  for (let joueur = 0; joueur < 400; joueur++) {
    for (const palier of [0, 12, 30, 90]) {
      const cordes = cordesDuPalier(`genres-${joueur}`, palier, joueur % 4, saufLesDevinettes)
      const genres = cordes.map(c => ficheDe(c)!.moule)
      assert.deepEqual(genres.map(g => sorteDeCorde(tous[g]!)), [...sortesDuPalier(palier)], `palier ${palier} : une corde de chaque sorte`)
      assert.ok(cordes.every(c => ('id' in c) === (ficheDe(c)!.moule === 'devinette')), 'le Livre fini, seule la devinette est écrite')
      for (const g of genres) vus.set(g, vus.get(g)! + 1)
    }
  }
  // Dans sa sorte, chaque genre qui invente tient sa corde aussi souvent qu'un autre.
  for (const sorte of ['deduire', 'manoeuvrer'] as const) {
    const attendu = (400 * 4) / attendues[sorte].length
    const ecarts = attendues[sorte].filter(g => vus.get(g)! < attendu / 2 || vus.get(g)! > attendu * 1.5).map(g => `${g} : ${vus.get(g)} cordes, ${Math.round(attendu)} attendues`)
    assert.deepEqual(ecarts, [], `${SORTES_DE_CORDES[sorte].nom} : un genre tient sa corde bien plus ou bien moins souvent que les autres`)
  }
  assert.equal(vus.get('devinette'), 400 * 4, 'une devinette à chaque palier, et une seule')

  // **Les originaux d'abord** (le choix du propriétaire du 5 décembre 2026, « je valide ta recommandation ») : tant
  // qu'il reste au joueur une énigme écrite de la sorte au niveau de la corde, la corde en tend une — d'un genre tiré
  // parmi ceux qui en ont encore, chacun la même chance — ; elle n'invente que lorsqu'il n'en reste aucune. Un nouveau
  // venu, d'abord : chaque case (un palier, un rang) a ses genres au Livre, et eux seuls.
  // Mille deux cents nouveaux venus par palier : à quatre cents, un genre sur douze tenait sa corde 57 fois pour 33
  // attendues — le hasard de l'échantillon, mesuré sur quatre mille (379 pour 333).
  const VENUS = 1200
  for (const palier of [0, 12, 30, 90]) {
    const sortes = sortesDuPalier(palier)
    const niveaux = niveauxDuPalier(palier)
    const auLivre = niveaux.map((niveau, rang) => [...new Set(livre.filter(f => f.niveau === niveau && sorteDeCorde(tous[f.moule]!) === sortes[rang]).map(f => f.moule))].sort())
    const tenus = niveaux.map(() => new Map<string, number>())
    for (let joueur = 0; joueur < VENUS; joueur++) {
      for (const [rang, corde] of cordesDuPalier(`originaux-${joueur}`, palier, joueur % 4, {}).entries()) {
        if (sortes[rang] === 'deviner') continue
        const genre = ficheDe(corde)!.moule
        assert.equal('id' in corde, auLivre[rang]!.length > 0, `palier ${palier}, rang ${rang} : ${auLivre[rang]!.length ? 'une énigme écrite reste' : 'plus rien d’écrit'} à ce niveau`)
        if (auLivre[rang]!.length) assert.ok(auLivre[rang]!.includes(genre), `${genre} n’a pas d’énigme écrite de niveau ${niveaux[rang]}`)
        tenus[rang]!.set(genre, (tenus[rang]!.get(genre) ?? 0) + 1)
      }
    }
    for (const [rang, sorte] of sortes.entries()) {
      if (sorte === 'deviner') continue
      const enLice = auLivre[rang]!.length ? auLivre[rang]! : attendues[sorte]
      const attendu = VENUS / enLice.length
      const ecarts = enLice.filter(g => (tenus[rang]!.get(g) ?? 0) < attendu / 2 || (tenus[rang]!.get(g) ?? 0) > attendu * 1.5)
      assert.deepEqual(ecarts.map(g => `${g} : ${tenus[rang]!.get(g) ?? 0} sur ${Math.round(attendu)}`), [], `palier ${palier}, rang ${rang}, ${SORTES_DE_CORDES[sorte].nom}`)
    }
  }
  // Puis un joueur à qui il ne reste, à déduire au niveau 2, que les deux énigmes d'un seul genre : sa corde les tend
  // tant qu'il en reste une, et s'invente ensuite.
  const palierAuDeux = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].find(p => sortesDuPalier(p)[niveauxDuPalier(p).indexOf(2)] === 'deduire')!
  const rangDuDeux = niveauxDuPalier(palierAuDeux).indexOf(2)
  const duCode = livre.filter(f => f.moule === 'code' && f.niveau === 2).map(f => f.id)
  assert.ok(duCode.length >= 1)
  const resteLeCode = Object.fromEntries(livre.filter(f => f.niveau === 2 && sorteDeCorde(tous[f.moule]!) === 'deduire' && f.moule !== 'code').map(f => [f.id, { e: 'or' }]))
  for (let joueur = 0; joueur < 40; joueur++) {
    const corde = cordesDuPalier(`reste-${joueur}`, palierAuDeux, 0, resteLeCode)[rangDuDeux]!
    assert.ok('id' in corde && duCode.includes(corde.id), 'la seule énigme écrite qui lui reste à ce niveau')
    const apres = cordesDuPalier(`reste-${joueur}`, palierAuDeux, 0, { ...resteLeCode, ...Object.fromEntries(duCode.map(id => [id, { e: 'sable' }])) })[rangDuDeux]!
    assert.ok('graine' in apres, 'plus rien d’écrit à ce niveau : la corde s’invente')
  }

  // Le risque tourne entre les trois : sur six cents paliers, chaque sorte tient chaque rang un palier sur trois à peu
  // près — à sorte fixe, la devinette serait toujours la sortie facile, ou toujours la corde qu'on évite.
  const rangs = new Map<string, number>()
  for (let palier = 0; palier < 600; palier++) {
    const sortes = sortesDuPalier(palier)
    assert.deepEqual([...sortes].sort(), [...ORDRE_DES_SORTES].sort(), `palier ${palier}`)
    assert.deepEqual(sortesDuPalier(palier), sortes, 'le même tirage à chaque visite')
    for (const [rang, sorte] of sortes.entries()) rangs.set(`${sorte} ${rang}`, (rangs.get(`${sorte} ${rang}`) ?? 0) + 1)
  }
  for (const [ou, n] of rangs) assert.ok(n > 600 / 3 / 1.4 && n < (600 / 3) * 1.4, `${ou} : ${n} paliers sur 600`)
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

/* ------------------------------------------------------------------ */
/* Les sept genres du 1er décembre 2026                                */
/* ------------------------------------------------------------------ */

test('les cadenas : le cadenas répond comme sur le papyrus, chaque indice compte, et une combinaison fausse ne dit rien de la bonne', () => {
  const m = MOULES_A_SECRET.cadenas!
  assert.deepEqual(reponseDuCadenas([0, 4, 2], [6, 8, 2]), { places: 1, ailleurs: 0 })
  assert.deepEqual(reponseDuCadenas([0, 4, 2], [2, 0, 6]), { places: 0, ailleurs: 2 })
  assert.equal(texteDuCadenas({ places: 0, ailleurs: 0 }), 'Rien de juste.')
  assert.equal(texteDuCadenas({ places: 1, ailleurs: 0 }), 'Un chiffre juste et bien placé.')
  assert.equal(texteDuCadenas({ places: 0, ailleurs: 2 }), 'Deux chiffres justes, mais mal placés.')
  for (const niveau of NIVEAUX) {
    const f = m.tirer!(niveau * 97, niveau)
    // Une seule combinaison respecte tous les indices, et sans l'un d'eux il y en aurait plusieurs.
    const possibles = (indices: typeof f.indices) => {
      const toutes: number[][] = []
      const pousse = (c: number[]) => (c.length === f.chiffres ? void toutes.push(c) : [...Array(10).keys()].filter(d => !c.includes(d)).forEach(d => pousse([...c, d])))
      pousse([])
      return toutes.filter(c => indices.every((i: { tente: number[]; places: number; ailleurs: number }) => JSON.stringify(reponseDuCadenas(c, i.tente)) === JSON.stringify({ places: i.places, ailleurs: i.ailleurs })))
    }
    assert.deepEqual(possibles(f.indices), [f.combinaison], f.id)
    // Le « rien de juste » donné d'office aux niveaux qui en ont un peut être de trop ; un indice tiré, jamais.
    for (const i of f.indices) {
      if (!i.places && !i.ailleurs && CADENAS_DU_NIVEAU[niveau].rien) continue
      assert.ok(possibles(f.indices.filter((x: unknown) => x !== i)).length > 1, `${f.id} : un indice ne sert à rien`)
    }
  }
  const f = m.tirer!(5, 3)
  const faux = f.combinaison.map((d: number) => (d + 1) % 10)
  const r = rejouer(m, f, 1, [{ coup: { ouvre: faux } }])
  assert.deepEqual([r.defaites, r.tours], [1, 1])
  const fin = m.fini(f, { propose: faux })!
  assert.ok('perdu' in fin && !fin.perdu.includes(f.combinaison.join(' ')), 'la défaite ne dit pas la combinaison')
  assert.deepEqual(rejouer(m, f, 1, [{ coup: { ouvre: f.combinaison } }]).fin, { gagne: true })
})

test('la balance : les pesées disent tous les poids, la question ne se lit pas sur une seule, et au fond il faut en combiner deux', () => {
  const m = MOULES_A_SECRET.balance!
  for (const niveau of NIVEAUX) {
    for (const graine of [3, 11, 29]) {
      const f = m.tirer!(graine * 13 + niveau, niveau)
      const v = verifier(m, f)
      assert.ok(v.ok, `${f.id} : ${v.note}`)
      // Chaque pesée est en équilibre.
      type Plateau = { objets: number[]; debens: number }
      const pesees = f.pesees as { gauche: Plateau; droite: Plateau }[]
      const poids = (w: readonly number[], p: Plateau) => p.objets.reduce((s, r) => s + w[r]!, 0) + p.debens
      for (const p of pesees) assert.equal(poids(f.poids, p.gauche), poids(f.poids, p.droite), f.id)
      // Recompté à la main, sans la règle du moule : un seul jeu de poids tient toutes les pesées.
      const k = f.objets.length
      const max = 2 * BALANCES_DU_NIVEAU[niveau].poidsMax
      let tiennent = 0
      for (let n = 0; n < max ** k; n++) {
        const w = Array.from({ length: k }, (_, s) => 1 + (Math.floor(n / max ** s) % max))
        if (pesees.every(p => poids(w, p.gauche) === poids(w, p.droite))) tiennent++
      }
      assert.equal(tiennent, 1, `${f.id} : les pesées laissent plusieurs poids possibles`)
      // Ce qu'une pesée dit de chaque objet : ceux de gauche moins ceux de droite.
      const dit = (p: { gauche: Plateau; droite: Plateau }) => Array.from({ length: k }, (_, s) => p.gauche.objets.filter(r => r === s).length - p.droite.objets.filter(r => r === s).length)
      const q = Array.from({ length: k }, (_, s) => f.question.filter((r: number) => r === s).length)
      for (const p of pesees) {
        const a = dit(p)
        const s = a.findIndex(x => x !== 0)
        assert.ok(s < 0 || !a.every((x, i) => q[i] * a[s]! === x * q[s]!), `${f.id} : la question se lit sur une seule pesée`)
      }
      // Au fond, la lecture de proche en proche — une pesée où ne reste qu'un objet inconnu — ne suffit plus.
      if (!BALANCES_DU_NIVEAU[niveau].procheEnProche) {
        const connus = new Set<number>()
        for (let avance = true; avance;) {
          avance = false
          for (const p of pesees) {
            const inconnus = dit(p).map((x, s) => (x !== 0 && !connus.has(s) ? s : -1)).filter(s => s >= 0)
            if (inconnus.length === 1) avance = connus.add(inconnus[0]!).size > 0
          }
        }
        assert.ok(connus.size < k, `${f.id} : tout s'y lit de proche en proche`)
      }
      assert.deepEqual(rejouer(m, f, 1, [{ coup: v.solution![0] }]).fin, { gagne: true })
    }
  }
  // Une réponse fausse : une défaite, sans dire la bonne.
  const f = m.tirer!(7, 2)
  const fin = m.fini(f, { propose: 0 })!
  assert.ok('perdu' in fin && /penche/.test(fin.perdu))
  assert.match(m.jouer(f, m.depart(f, 0), { pese: 2.5 }).refus ?? '', /entier/)
})

test('les jarres : on ne verse que sur la même couleur ou dans une vide, tout ce qui tient d’un coup ; le parcours des jarres trouve le plus court du socle', () => {
  const m = MOULES_OUVERTS.jarres!
  // Une jarre s'écrit du fond vers le haut : la dernière lettre est la couche du dessus.
  const f = { ...recit, id: 'ja-essai', moule: 'jarres', jarres: ['abb', 'ba', '', ''], capacite: 3 }
  const e = m.depart(f, 0)
  assert.match(m.jouer(f, e, { de: 0, vers: 1 }).refus ?? '', /ne se mêlent pas/)
  assert.match(m.jouer(f, e, { de: 2, vers: 0 }).refus ?? '', /vide/)
  // Les deux « b » du dessus partent d'un coup dans une jarre vide…
  assert.deepEqual(m.jouer(f, e, { de: 0, vers: 2 }).etat!.jarres, ['a', 'ba', 'bb', ''])
  // … mais dans une jarre qui n'a qu'une place, un seul part, l'autre reste.
  assert.deepEqual(m.jouer(f, { jarres: ['abb', 'ab', '', ''] }, { de: 0, vers: 1 }).etat!.jarres, ['ab', 'abb', '', ''])
  assert.deepEqual(m.jouer(f, { jarres: ['aab', 'a', '', ''] }, { de: 1, vers: 0 }).refus, 'Cette jarre est pleine.')
  // Deux jarres aux mêmes sables dans un autre ordre se valent : le plus court y est celui du parcours du socle.
  for (const niveau of [1, 2] as const) {
    for (let graine = 1; graine <= 4; graine++) {
      const t = m.tirer!(graine * 101 + niveau, niveau) as typeof f
      assert.equal(resoudreLesJarres(t.capacite, t.jarres)!.length, plusCourt({ ...m, verifier: undefined, indice: undefined }, t)!.coups, t.id)
    }
  }
})

test('le jour et la nuit : ce qui ne tient pas se montre, un astre donné ne bouge pas, et chaque grille tirée n’a qu’une solution', () => {
  const m = MOULES_OUVERTS.astres!
  const f = { ...recit, id: 'as-essai', moule: 'astres', cote: 4, donnes: 'S...' + '....' + '....' + '....', liens: [{ a: 4, b: 5, egal: true }] }
  // Trois soleils à la suite, une ligne à trois soleils sur quatre, un lien contredit.
  assert.deepEqual([...erreursDesAstres(f, 'SSS.' + '....' + '....' + '....')].sort(), [0, 1, 2])
  assert.deepEqual([...erreursDesAstres(f, 'S...' + 'SL..' + '....' + '....')].sort(), [4, 5])
  assert.match(m.jouer(f, m.depart(f, 0), { case: 0, met: 'L' }).refus ?? '', /donné/)
  for (const niveau of NIVEAUX) {
    const t = m.tirer!(niveau * 31, niveau) as typeof f
    const v = verifier(m, t)
    assert.ok(v.ok, `${t.id} : ${v.note}`)
    // Un plateau abîmé : l'indice défait ce qui est faux, puis pose ce qui manque, jusqu'au bout.
    const libre = [...t.donnes].findIndex(a => a === '.')
    let gestes: Geste[] = [{ coup: { case: libre, met: 'S' } }, { coup: { case: libre, met: 'L' } }]
    for (let n = 0; n < 200 && !rejouer(m, t, 1, gestes).fin; n++) gestes = [...gestes, { coup: indiceDe(m, t, v, rejouer(m, t, 1, gestes).etat), indice: true }]
    assert.deepEqual(rejouer(m, t, 1, gestes).fin, { gagne: true }, t.id)
  }
})

test('le compte est bon : jamais de négatif ni de division qui tombe mal, et le plus court est bien le plus court', () => {
  const m = MOULES_OUVERTS.compte!
  const f = { ...recit, id: 'co-essai', moule: 'compte', plaques: [2, 3, 7, 25], cible: 175 }
  const e = m.depart(f, 0)
  assert.match(m.jouer(f, e, { a: 0, b: 1, op: '-' }).refus ?? '', /positif/)
  assert.match(m.jouer(f, e, { a: 2, b: 0, op: '/' }).refus ?? '', /tomber juste/)
  // 25 × 7 = 175 : une opération.
  assert.equal(verifier(m, f).coups, 1)
  assert.deepEqual(m.jouer(f, e, { a: 3, b: 2, op: 'x' }).etat!.calculs, ['25 × 7 = 175'])
  // Le plus court de l'approfondissement est celui du parcours du socle, et chaque tirage demande les opérations de son niveau.
  for (const niveau of [1, 2] as const) {
    for (let graine = 1; graine <= 3; graine++) {
      const t = m.tirer!(graine * 53 + niveau, niveau) as typeof f
      assert.equal(verifier(m, t).coups, plusCourt({ ...m, verifier: undefined }, t)!.coups, t.id)
    }
  }
  for (const niveau of NIVEAUX) assert.equal(verifier(m, m.tirer!(niveau * 7, niveau)).coups, COMPTES_DU_NIVEAU[niveau].operations)
})

test('le fil d’Ariane : les pierres dans l’ordre, pas à travers un mur, le fil s’arrête à la dernière ; une seule façon de finir', () => {
  const m = MOULES_OUVERTS.ariane!
  // Trois sur deux : 0 1 2 au-dessus de 3 4 5 ; un mur entre 1 et 4.
  const f = { ...recit, id: 'ar-essai', moule: 'ariane', large: 3, haut: 2, pierres: [{ case: 0, n: 1 }, { case: 2, n: 2 }, { case: 3, n: 3 }], murs: [3] }
  const e = m.depart(f, 0)
  assert.match(m.jouer(f, e, { va: 3 }).refus ?? '', /pierre 2/)
  assert.match(m.jouer(f, { fil: [0, 1] }, { va: 4 }).refus ?? '', /mur/)
  assert.match(m.jouer(f, { fil: [0, 1, 2, 5, 4, 3] }, { va: 0 }).refus ?? '', /déjà/)
  assert.deepEqual(rejouer(m, f, 1, [0, 1, 2, 5, 4, 3].slice(1).map(va => ({ coup: { va } }))).fin, { gagne: true })
  assert.deepEqual(m.jouer(f, { fil: [0, 1, 2] }, { revient: 0 }).etat, { fil: [0] })
  for (const niveau of NIVEAUX) {
    const t = m.tirer!(niveau * 17, niveau)
    const v = verifier(m, t)
    assert.ok(v.ok, `${t.id} : ${v.note}`)
    // De travers, puis l'indice : il rembobine, puis déroule, jusqu'au bout.
    let gestes: Geste[] = []
    const ici = rejouer(m, t, 1, gestes)
    const travers = m.coups!(t, ici.etat).find(c => 'va' in c && JSON.stringify(c) !== JSON.stringify(v.solution![0]))
    if (travers) gestes = [{ coup: travers }]
    for (let n = 0; n < 200 && !rejouer(m, t, 1, gestes).fin; n++) gestes = [...gestes, { coup: indiceDe(m, t, v, rejouer(m, t, 1, gestes).etat), indice: true }]
    assert.deepEqual(rejouer(m, t, 1, gestes).fin, { gagne: true }, t.id)
  }
})

test('les gardiens : pris sur sa case, sous son regard ou en le croisant ; attendre fait passer ; chaque salle demande de la ruse', () => {
  const m = MOULES_OUVERTS.gardiens!
  // Un couloir de cinq : l'entrée à gauche, l'escalier à droite, un gardien qui va et vient sur les cases 2 et 3.
  const f = { ...recit, id: 'ga-essai', moule: 'gardiens', large: 5, haut: 1, piliers: [], entree: 0, sortie: 4, gardiens: [{ ronde: [2, 3] }] }
  // Au tour 1, il est en 3 et regarde 2 : avancer en 1 passe, avancer encore se jette sous son regard.
  let r = rejouer(m, f, 1, [{ coup: { va: 'd' } }])
  assert.equal(r.fin, null)
  r = rejouer(m, f, 1, [{ coup: { va: 'd' } }, { coup: { va: 'd' } }])
  assert.deepEqual([r.defaites, r.tours], [1, 1], 'sous son regard, ou sur sa case')
  // Le croiser : il passe de 2 à 3 pendant qu'on passe de 3 à 2.
  const croise = m.fini(f, { ici: 2, t: 1, avant: 3 })
  assert.ok(croise && 'perdu' in croise, 'se croiser, c’est être pris')
  // Attendre : on ne bouge pas, et le tour passe.
  assert.deepEqual(m.jouer(f, m.depart(f, 0), { va: 'reste' }).etat, { ici: 0, t: 1, avant: 0 })
  // Deux rangées : la colonne du milieu n'est libre en haut qu'un tour sur quatre. Foncer s'y fait prendre ; laisser
  // passer la garde, trois tours, ouvre la voie.
  const salle = { ...f, id: 'ga-attente', large: 5, haut: 2, sortie: 4, gardiens: [{ ronde: [2, 7, 7, 2] }] }
  const pas = (...vas: string[]) => vas.map(va => ({ coup: { va } }))
  assert.equal(rejouer(m, salle, 1, pas('d', 'd')).defaites, 1)
  assert.deepEqual(rejouer(m, salle, 1, pas('d', 'reste', 'reste', 'reste', 'd', 'd', 'd')).fin, { gagne: true })
  // Dans un couloir, il garde le passage : aucune issue. Une salle tirée, elle, en a toujours une, et demande de ruser.
  assert.equal(verifier(m, f).ok, false)
  for (const niveau of NIVEAUX) {
    const t = m.tirer!(niveau * 41, niveau)
    const avec = verifier(m, t).coups!
    const sans = verifier(m, { ...t, gardiens: [] }).coups!
    assert.ok(avec > sans, `${t.id} : les gardiens ne gênent en rien`)
  }
})

/* ------------------------------------------------------------------ */
/* Les gardiens dans le noir (le 6 décembre 2026)                      */
/* ------------------------------------------------------------------ */

const lesGardiens = MOULES_OUVERTS.gardiens as unknown as Moule<FicheDesGardiens, EtatDesGardiens, { va: string }>
const salleGardee = (id: string, f: Omit<FicheDesGardiens, keyof typeof recit | 'id' | 'moule'>): FicheDesGardiens => ({ ...recit, id, moule: 'gardiens', ...f })
const enMarchant = (...vas: string[]): Geste<{ va: string }>[] => vas.map(va => ({ coup: { va } }))
const perdu = (f: FicheDesGardiens, e: EtatDesGardiens): string => { const fin = lesGardiens.fini(f, e); return fin && 'perdu' in fin ? fin.perdu : '' }

test('les gardiens : une salle sans gardien neuf se joue comme avant — même état, même verdict, pas à pas', () => {
  // La règle d'avant le 6 décembre 2026, recopiée ici telle qu'elle était : un rondier prend sur sa case, sur celle où
  // il va, ou croisé. Les trois veilles du Livre et les salles inventées n'ont rien d'autre, et une partie en route
  // s'y rejoue : ni l'état ni le verdict ne peuvent avoir bougé.
  const prisAvant = (f: FicheDesGardiens, e: EtatDesGardiens) =>
    f.gardiens.some(g => {
      const n = g.ronde.length
      const la = g.ronde[e.t % n]!
      return la === e.ici || g.ronde[(e.t + 1) % n] === e.ici || (e.avant !== e.ici && la === e.avant && g.ronde[(((e.t - 1) % n) + n) % n] === e.ici)
    })
  const veilles = GARDIENS.filter(f => !f.noir)
  assert.deepEqual(veilles.map(f => f.id), ['gardiens-veille-1', 'gardiens-veille-2', 'gardiens-veille-3'])
  const salles = [...veilles, ...NIVEAUX.flatMap(niveau => [3, 41, 977, 5210].map(graine => lesGardiens.tirer!(graine, niveau)))]
  let prises = 0
  for (const f of salles) {
    assert.equal(f.noir, undefined, `${f.id} : une salle de toujours, tout s’y voit`)
    assert.equal(f.dUneTraite, undefined, `${f.id} : s’y faire prendre ne coûte pas d’étoile`)
    const hasard = alea(f.large * 31 + f.entree)
    let e = lesGardiens.depart(f, 0)
    assert.deepEqual(Object.keys(e), ['ici', 't', 'avant'], `${f.id} : l’état de toujours, champ pour champ`)
    for (let n = 0; n < 300; n++) {
      const r = lesGardiens.jouer(f, e, { va: parmi(hasard, ['h', 'b', 'g', 'd', 'reste']) })
      if (!r.etat) continue
      assert.deepEqual(Object.keys(r.etat), ['ici', 't', 'avant'])
      const fin = lesGardiens.fini(f, r.etat)
      if (r.etat.ici === f.sortie) assert.deepEqual(fin, { gagne: true })
      else assert.deepEqual(fin, prisAvant(f, r.etat) ? { perdu: 'Un gardien t’a vu. Je te remets à l’entrée.' } : null, `${f.id}, au pas ${n}`)
      if (fin) prises++
      // Pris ou sorti, on repart de l'entrée : la marche continue.
      e = fin ? lesGardiens.depart(f, 0) : r.etat
    }
  }
  assert.ok(prises > 30, 'la marche au hasard se fait prendre : l’épreuve compare bien des prises')
})

test('les gardiens dans le noir : la girouette tourne et voit sa rangée, le curieux vient voir puis rentre, un gardien cache l’autre, la clé descelle', () => {
  // Cinq cases sur trois : 0 à 4, 5 à 9, 10 à 14. La girouette au milieu (7), un pilier au bout de sa rangée (9).
  const tourne = salleGardee('ga-girouette', { large: 5, haut: 3, piliers: [9], entree: 10, sortie: 4, gardiens: [], girouettes: [{ poste: 7, regard: 'h' }] })
  // Elle fait un quart de tour à chaque tour, vers sa droite, et son cycle est de quatre.
  assert.deepEqual([0, 1, 2, 3].map(t => gardiensLa(tourne, { ici: 10, t, avant: 10 })[0]!.d), ['h', 'd', 'b', 'g'])
  assert.equal(lesGardiens.jouer(tourne, { ici: 10, t: 3, avant: 10 }, { va: 'reste' }).etat!.t, 0)
  // Au tour 3 elle regarde à gauche : sa rangée entière, 6 puis 5 — de près comme de loin, pris ; au-dessus d'elle, rien.
  assert.equal(perdu(tourne, { ici: 6, t: 3, avant: 6 }), 'Pris : juste devant la girouette.')
  assert.equal(perdu(tourne, { ici: 5, t: 3, avant: 5 }), 'Pris : la girouette t’a vu de loin.')
  assert.equal(perdu(tourne, { ici: 2, t: 3, avant: 2 }), '')
  // Un pilier arrête son regard : derrière lui, on ne risque rien.
  assert.equal(perdu({ ...tourne, piliers: [6] }, { ici: 5, t: 3, avant: 5 }), '')
  // Lui marcher dessus, c'est être pris aussi.
  assert.equal(perdu(tourne, { ici: 7, t: 0, avant: 12 }), 'Pris : la girouette est sur ta case.')
  // La prise dit par où l'on a été vu : sa rangée devant elle, pour que l'écran la montre — après coup seulement.
  assert.deepEqual(priseDe(tourne, { ici: 5, t: 3, avant: 5 }), { sorte: 'girouette', comment: 'loin', vues: [6, 5] })

  // Le curieux, au bout de la rangée du milieu (9), regarde à gauche. L'explorateur entre en haut à gauche (0).
  const guette = salleGardee('ga-curieux', { large: 5, haut: 3, piliers: [], entree: 0, sortie: 14, gardiens: [], curieux: [{ poste: 9, regard: 'g' }] })
  const curieux = (...vas: string[]) => rejouer(lesGardiens, guette, 1, enMarchant(...vas)).etat.curieux![0]!
  assert.deepEqual(lesGardiens.depart(guette, 0).curieux, [{ c: 9, d: 'g', m: 'poste', k: -1, de: 9 }])
  // Descendre sur sa rangée, à quatre cases de lui : il a vu, et il ira — on n'est pas pris pour autant.
  assert.deepEqual(curieux('b'), { c: 9, d: 'g', m: 'va', k: 5, de: 9 })
  assert.equal(rejouer(lesGardiens, guette, 1, enMarchant('b')).fin, null)
  // On remonte se cacher : il avance tout droit jusqu'à la case où il a vu, y regarde un tour, puis rentre et reprend son poste.
  assert.deepEqual(['b', 'h', 'reste', 'reste', 'reste'].map((_, n, t) => curieux(...t.slice(0, n + 1)).c), [9, 8, 7, 6, 5])
  assert.equal(curieux('b', 'h', 'reste', 'reste', 'reste').m, 'va', 'arrivé, il regarde encore un tour devant lui')
  assert.deepEqual(curieux('b', 'h', 'reste', 'reste', 'reste', 'reste'), { c: 6, d: 'd', m: 'rentre', k: -1, de: 5 })
  assert.deepEqual(curieux('b', 'h', ...Array<string>(7).fill('reste')), { c: 9, d: 'g', m: 'poste', k: -1, de: 8 })
  assert.equal(rejouer(lesGardiens, guette, 1, enMarchant('b', 'h', ...Array<string>(7).fill('reste'))).defaites, 0, 'caché à côté de sa rangée, on ne risque rien')
  // Rester où il nous a vu : il arrive, et de près il attrape. Aller à sa rencontre : il nous rejoint.
  const attendu = rejouer(lesGardiens, guette, 1, enMarchant('b', 'reste', 'reste', 'reste'))
  assert.deepEqual([attendu.defaites, attendu.fin], [1, { perdu: 'Pris : juste devant le curieux.' }])
  assert.deepEqual(rejouer(lesGardiens, guette, 1, enMarchant('b', 'd', 'd')).fin, { perdu: 'Pris : le curieux est sur ta case.' })
  // Le croiser : se glisser dans son dos pendant qu'il regarde, puis prendre sa case quand il fait demi-tour sur la nôtre.
  assert.deepEqual(rejouer(lesGardiens, guette, 1, enMarchant('b', 'h', 'd', 'reste', 'b', 'g')).fin, { perdu: 'Pris : tu as croisé le curieux.' })
  // Un rondier croisé dans le noir se dit de même ; dans une salle de toujours, sa phrase n'a pas changé.
  const couloir = salleGardee('ga-noir-croise', { large: 5, haut: 1, piliers: [], entree: 0, sortie: 4, gardiens: [{ ronde: [2, 3] }], noir: true })
  assert.equal(perdu(couloir, { ici: 2, t: 1, avant: 3 }), 'Pris : tu as croisé le rondier.')
  assert.equal(perdu({ ...couloir, noir: undefined }, { ici: 2, t: 1, avant: 3 }), 'Un gardien t’a vu. Je te remets à l’entrée.')
  // Dans son dos, il ne voit rien : la rangée derrière lui ne l'intrigue pas.
  const deDos = salleGardee('ga-dos', { large: 5, haut: 3, piliers: [], entree: 4, sortie: 14, gardiens: [], curieux: [{ poste: 7, regard: 'g' }] })
  assert.equal(rejouer(lesGardiens, deDos, 1, enMarchant('b')).etat.curieux![0]!.m, 'poste')

  // Un gardien ne voit pas à travers un autre : au tour 1, la girouette (5) regarde sa rangée, le rondier y passe (7),
  // et l'explorateur, derrière lui (9), est caché — sans le rondier, il est vu.
  const cache = salleGardee('ga-ecran', { large: 5, haut: 3, piliers: [], entree: 9, sortie: 14, gardiens: [{ ronde: [2, 7, 12, 7] }], girouettes: [{ poste: 5, regard: 'h' }] })
  assert.equal(perdu(cache, { ici: 9, t: 1, avant: 9 }), '')
  assert.equal(perdu({ ...cache, gardiens: [] }, { ici: 9, t: 1, avant: 9 }), 'Pris : la girouette t’a vu de loin.')
  // Le cycle : quatre quarts de tour et la ronde, ensemble.
  assert.equal(lesGardiens.jouer({ ...cache, gardiens: [{ ronde: [2, 7, 12] }] }, { ici: 9, t: 11, avant: 9 }, { va: 'reste' }).etat!.t, 0)

  // La clé : l'escalier est scellé tant qu'on n'y est pas passé — un refus, jamais un pas ni une prise.
  const scellee = salleGardee('ga-cle', { large: 3, haut: 1, piliers: [], entree: 1, sortie: 2, cle: 0, gardiens: [] })
  assert.deepEqual(lesGardiens.depart(scellee, 0), { ici: 1, t: 0, avant: 1, cle: false })
  assert.equal(lesGardiens.jouer(scellee, lesGardiens.depart(scellee, 0), { va: 'd' }).refus, 'L’escalier est scellé : il te faut la clé.')
  assert.deepEqual(lesGardiens.coups!(scellee, lesGardiens.depart(scellee, 0)), [{ va: 'g' }, { va: 'reste' }])
  assert.equal(rejouer(lesGardiens, scellee, 1, enMarchant('g')).etat.cle, true)
  assert.deepEqual(rejouer(lesGardiens, scellee, 1, enMarchant('g', 'd', 'd')).fin, { gagne: true })
  assert.equal(verifier(lesGardiens, scellee).coups, 3)
  // La signature retient ce qui décide de l'avenir : la clé encore à prendre, et chaque curieux — pas d'où l'on vient.
  assert.notEqual(lesGardiens.signature!({ ici: 1, t: 0, avant: 1, cle: false }), lesGardiens.signature!({ ici: 1, t: 0, avant: 1, cle: true }))
  assert.notEqual(lesGardiens.signature!(rejouer(lesGardiens, guette, 1, enMarchant('b', 'h')).etat), lesGardiens.signature!(rejouer(lesGardiens, guette, 1, enMarchant('reste', 'reste')).etat))
  assert.equal(lesGardiens.signature!({ ici: 3, t: 2, avant: 1 }), lesGardiens.signature!({ ici: 3, t: 2, avant: 8 }))
  // Une charge tordue reste un refus, dans une salle du noir comme ailleurs.
  for (const tordu of [null, 7, 'h', [], {}, { va: 'x' }, { va: null }, Object.create({ va: 'h' })]) assert.ok(lesGardiens.jouer(guette, lesGardiens.depart(guette, 0), tordu as never).refus)
})

/** Combien de façons de sortir au plus court : les mêmes pas dans le même ordre ne comptent qu'une fois. */
function plusCourtesFacons(m: typeof lesGardiens, f: FicheDesGardiens): number {
  const depart = m.depart(f, 0)
  let couche = new Map([[m.signature!(depart), { e: depart, n: 1 }]])
  const vus = new Set(couche.keys())
  for (let pas = 0; pas < 60 && couche.size; pas++) {
    const suite = new Map<string, { e: EtatDesGardiens; n: number }>()
    let sorties = 0
    for (const { e, n } of couche.values()) {
      for (const coup of m.coups!(f, e)) {
        const s = m.jouer(f, e, coup).etat!
        const fin = m.fini(f, s)
        if (fin && 'gagne' in fin) sorties += n
        if (fin) continue
        const k = m.signature!(s)
        if (vus.has(k)) continue
        const la = suite.get(k)
        if (la) la.n += n
        else suite.set(k, { e: s, n })
      }
    }
    if (sorties) return sorties
    for (const k of suite.keys()) vus.add(k)
    couche = suite
  }
  return 0
}

test('les six salles du noir : au Livre, d’une traite, une seule plus courte façon chacune — et il faut s’y montrer au curieux', () => {
  const noir = GARDIENS.filter(f => f.noir)
  assert.deepEqual(noir.map(f => f.id), [1, 2, 3, 4, 5, 6].map(n => `gardiens-noir-${n}`))
  // Du plus simple à tout ensemble : les rondes qu'on ne voit plus, la girouette, le curieux, la clé, l'écran, les trois.
  assert.deepEqual(noir.map(f => f.niveau), [2, 3, 3, 4, 4, 5])
  assert.deepEqual(noir.map(f => [f.gardiens.length, f.girouettes?.length ?? 0, f.curieux?.length ?? 0, f.cle != null]), [[2, 0, 0, false], [1, 1, 0, false], [0, 0, 1, false], [1, 0, 1, true], [0, 1, 1, false], [1, 1, 1, true]])
  for (const f of noir) {
    assert.ok(FICHES_OUVERTES.includes(f), `${f.id} est au catalogue`)
    assert.equal(f.dUneTraite, true, `${f.id} se réussit d’une traite`)
    assert.equal(f.tiree, undefined)
    assert.ok(f.titre.length <= TITRE_MAX, `« ${f.titre} » ne tient pas sur une corde`)
    assert.match(f.source, /^Écrite pour le Livre/)
    // Sept cases sur six au plus : la plus grande salle que le genre tient en 360 × 640.
    assert.ok(f.large <= 7 && f.haut <= 6, `${f.id} : ${f.large} sur ${f.haut}`)
    // Personne ne prend ni n'aperçoit l'explorateur à l'entrée : la partie commence par un choix, pas par une prise.
    const depart = lesGardiens.depart(f, 0)
    assert.equal(lesGardiens.fini(f, depart), null)
    assert.ok(!ceQuIlsVoient(f, depart).intrigue.includes(f.entree) && !ceQuIlsVoient(f, depart).pris.includes(f.entree), `${f.id} : vu dès l’entrée`)
    // Une seule plus courte façon : les trois étoiles demandent de l'avoir vue.
    assert.equal(plusCourtesFacons(lesGardiens, f), 1, `${f.id} : plusieurs façons de faire au plus court`)
    // Se montrer est nécessaire : si être aperçu du curieux valait d'être pris, la salle n'aurait pas d'issue.
    if (f.curieux?.length) {
      const sansSeMontrer = { ...lesGardiens, fini: (g: FicheDesGardiens, e: EtatDesGardiens) => (e.ici !== g.sortie && e.curieux?.some(s => s.m === 'va') ? { perdu: 'vu' } : lesGardiens.fini(g, e)) }
      assert.equal(verifier(sansSeMontrer, f).ok, false, `${f.id} se résout sans se montrer au curieux`)
    }
    // Sans ses gardiens, le chemin est plus court : ils pèsent tous ensemble.
    assert.ok(verifier(lesGardiens, f).coups! > verifier(lesGardiens, { ...f, gardiens: [], girouettes: [], curieux: [] }).coups!, `${f.id} : ses gardiens ne gênent en rien`)
  }
  // La clé, là où il y en a une, impose son détour.
  for (const f of noir.filter(x => x.cle != null)) assert.ok(verifier(lesGardiens, f).coups! > verifier(lesGardiens, { ...f, cle: undefined }).coups!, `${f.id} : la clé est sur le chemin`)
})

test('d’une traite : dans le noir, s’être fait prendre coûte la troisième étoile — observer, non ; ailleurs, rien ne change', () => {
  // Le propriétaire, le 6 décembre 2026 : « je veux que les gens y arrivent d'un coup ». Sans ce prix, se faire prendre
  // exprès montrait ce que la salle cache : le rouge n'y paraît qu'après une prise.
  const f = GARDIENS.find(x => x.id === 'gardiens-noir-1')!
  const v = verifier(lesGardiens, f)
  const solution = v.solution!.map(coup => ({ coup }))
  const prise = lesGardiens.coups!(f, lesGardiens.depart(f, 0)).find(coup => perdu(f, lesGardiens.jouer(f, lesGardiens.depart(f, 0), coup).etat!))
  assert.ok(prise, 'un premier pas y fait prendre')
  const net = rejouer(lesGardiens, f, 1, solution)
  assert.equal(etoilesDe(lesGardiens, f, v, net), 3)
  assert.equal(bilanDe(lesGardiens, f, v, net), `${v.coups} pas : on ne fait pas mieux.`)
  // Pris une fois, puis le plus court : deux étoiles, et le bilan dit pourquoi.
  const pris = rejouer(lesGardiens, f, 1, [{ coup: prise }, ...solution])
  assert.deepEqual([pris.defaites, pris.fin], [1, { gagne: true }])
  assert.equal(etoilesDe(lesGardiens, f, v, pris), 2)
  assert.equal(bilanDe(lesGardiens, f, v, pris), `${v.coups} pas : on ne fait pas mieux — mais tu t’es fait prendre.`)
  // Regarder les rondes — quelques pas, puis « Du début » — n'est pas une prise : les trois étoiles restent.
  const observe = rejouer(lesGardiens, f, 1, [solution[0]!, { recommence: true }, ...solution])
  assert.deepEqual([observe.defaites, observe.tours], [0, 1])
  assert.equal(etoilesDe(lesGardiens, f, v, observe), 3)
  // Une liste tassée garde la prise : elle ne se rachète pas en dépassant la borne.
  const tassee = tasser([{ coup: prise }, ...solution.slice(0, 2)], rejouer(lesGardiens, f, 1, [{ coup: prise }, ...solution.slice(0, 2)]))
  assert.equal(etoilesDe(lesGardiens, f, v, rejouer(lesGardiens, f, 1, [...tassee, ...solution.slice(2)])), 2)
  // Pris et plus long : jamais moins que ce que valent ses pas. Un pas soufflé ne s'ajoute pas à la prise.
  assert.equal(etoilesDe(lesGardiens, f, v, { coups: v.coups! * 2, tours: 1, defaites: 3 }), 1)
  assert.equal(etoilesDe(lesGardiens, f, v, { coups: v.coups!, tours: 1, defaites: 1, indices: 1 }), 2)
  // Une salle de toujours : s'y faire prendre ne coûte rien, comme avant.
  const veille = GARDIENS.find(x => x.id === 'gardiens-veille-1')!
  const vv = verifier(lesGardiens, veille)
  assert.equal(etoilesDe(lesGardiens, veille, vv, { coups: vv.coups!, tours: 2, defaites: 2 }), 3)
  assert.equal(bilanDe(lesGardiens, veille, vv, { coups: vv.coups!, defaites: 2 }), `${vv.coups} pas : on ne fait pas mieux.`)
  // Et seules les six salles du noir se jouent d'une traite.
  assert.deepEqual([...FICHES_OUVERTES, ...FICHES_A_SECRET].filter(x => x.dUneTraite).map(x => x.id), [1, 2, 3, 4, 5, 6].map(n => `gardiens-noir-${n}`))
})

/* ------------------------------------------------------------------ */
/* Le niveau change la règle (le 1er décembre 2026)                    */
/* ------------------------------------------------------------------ */

test('les lampes : chaque niveau son voisinage, et une touche ne bascule que lui ; les grilles écrites restent au jouet', () => {
  const m = MOULES_OUVERTS.lampes!
  // Trois sur trois, tout éteint : on touche le milieu (4), puis un coin (0), et l'on regarde ce qui s'est allumé.
  const allumees = (voisinage: FicheDeLampes['voisinage'], touche: number) => {
    const f = { ...recit, id: 'la-essai', moule: 'lampes', cote: 3, lampes: '000000000', ...(voisinage && { voisinage }) } as FicheDeLampes
    const m2 = m.jouer(f, m.depart(f, 0), { touche }).etat!.m
    return [...Array(9).keys()].filter(i => (m2 >> i) & 1)
  }
  assert.deepEqual(allumees(undefined, 4), [1, 3, 4, 5, 7], 'la croix du jouet')
  assert.deepEqual(allumees('sans', 4), [1, 3, 5, 7], 'ses voisines, pas elle')
  assert.deepEqual(allumees('biais', 4), [0, 2, 4, 6, 8], 'elle et ses voisines en biais')
  assert.deepEqual(allumees('carre', 4), [0, 1, 2, 3, 4, 5, 6, 7, 8], 'tout le carré')
  assert.deepEqual(allumees('carre', 0), [0, 1, 3, 4], 'le bord coupe le carré')
  assert.deepEqual(allumees('sans', 0), [1, 3])
  for (const niveau of NIVEAUX) {
    for (let graine = 1; graine <= 5; graine++) {
      const f = m.tirer!(graine * 13, niveau) as FicheDeLampes
      const b = LAMPES_DU_NIVEAU[niveau]
      assert.equal(f.voisinage ?? 'croix', b.voisinage, f.id)
      assert.equal(f.cote, b.cote)
      assert.equal(verifier(m, f).coups, b.touches, f.id)
    }
  }
  // Les deux grilles de l'atelier, écrites en dur : la croix, telles qu'elles étaient.
  assert.deepEqual(LAMPES.map(f => [f.id, f.lampes, f.voisinage]), [['lampes-a', '000001101', undefined], ['lampes-b', '1111100010011010', undefined]])
})

test('les cruches : au fond, le partage — ni fontaine ni goutte perdue, et le vin se partage en deux moitiés', () => {
  const m = MOULES_OUVERTS.cruches!
  for (const niveau of NIVEAUX) {
    for (let graine = 1; graine <= 5; graine++) {
      const f = m.tirer!(graine * 29, niveau) as FicheDeCruches
      assert.equal(f.fontaine, niveau < PARTAGE_DES_LE_NIVEAU, f.id)
      if (f.fontaine) continue
      // Une jarre pleine, deux cruches vides, deux moitiés : la jarre et la grande.
      const [jarre, grande, petite] = f.vases.map(v => v.cap)
      assert.deepEqual(f.plein, [jarre, 0, 0])
      assert.deepEqual(f.cible, { tous: [jarre! / 2, jarre! / 2, null] })
      assert.ok(grande! >= jarre! / 2 && petite! < grande!, f.id)
      const e = m.depart(f, 0)
      assert.match(m.jouer(f, e, { remplit: 2 }).refus ?? '', /fontaine/)
      assert.match(m.jouer(f, e, { vide: 0 }).refus ?? '', /goutte/)
      // Le long de la solution, pas une goutte ne se perd.
      let etat = e
      for (const coup of verifier(m, f).solution!) {
        etat = m.jouer(f, etat, coup).etat!
        assert.equal((etat.n as number[]).reduce((a: number, b: number) => a + b, 0), jarre)
      }
      assert.deepEqual(m.fini(f, etat), { gagne: true })
    }
  }
})

test('les sabliers : au fond, sans préparation — rien ne coule avant « Je commence », et la préparation aurait été plus courte', () => {
  const m = MOULES_OUVERTS.sabliers!
  for (const niveau of NIVEAUX) {
    for (let graine = 1; graine <= 4; graine++) {
      const f = m.tirer!(graine * 37, niveau) as FicheDeSabliers
      assert.equal(!!f.sansPreparation, niveau >= SANS_PREPARATION_DES_LE_NIVEAU, f.id)
      if (!f.sansPreparation) continue
      const e = m.jouer(f, m.depart(f, 0), { retourne: [0] }).etat!
      assert.match(m.jouer(f, e, { attend: true }).refus ?? '', /Je commence/, 'retourner, oui ; laisser couler, non')
      assert.ok(!m.coups!(f, e).some(c => 'attend' in c), 'le parcours ne prépare pas non plus')
      const parti = m.jouer(f, e, { commence: true }).etat!
      assert.ok(m.jouer(f, parti, { attend: true }).etat, 'parti, le sable coule')
      // La même durée, avec préparation, se mesurait en moins de gestes : c'est l'idée qui ne sert plus.
      const { sansPreparation: _, ...avec } = f
      assert.ok(plusCourt(m, avec)!.coups < verifier(m, f).coups!, f.id)
    }
  }
})

test('les dominos : au fond, un damier impossible ne se trahit plus au compte des couleurs — une partie isolée, elle, est boiteuse', () => {
  const m = MOULES_OUVERTS.damier!
  const vus = new Map<Niveau, number>()
  for (const niveau of [2, 3, 4, 5] as const) {
    for (let graine = 1; vus.get(niveau) !== 3 && graine < 400; graine++) {
      const f = m.tirer!(graine, niveau) as FicheDeDamier
      if (!f.impossible) continue
      vus.set(niveau, (vus.get(niveau) ?? 0) + 1)
      const n = f.cote
      const vides = [...Array(n * n).keys()].filter(i => !f.trous.includes(i))
      const sombres = vides.filter(i => sombre(n, i)).length
      if (niveau < ISOLEE_DES_LE_NIVEAU) {
        assert.notEqual(sombres * 2, vides.length, `${f.id} : avant, le compte des couleurs le trahit`)
        continue
      }
      assert.equal(sombres * 2, vides.length, `${f.id} : les couleurs tombent juste`)
      // Recompté sans la règle du moule : une partie d'un seul tenant, de la taille voulue, n'a pas autant de chaque couleur.
      const vue = new Set<number>(f.trous)
      let boiteuse = 0
      for (const i of vides) {
        if (vue.has(i)) continue
        const partie = [i]
        vue.add(i)
        for (let k = 0; k < partie.length; k++) for (const j of voisines(n, partie[k]!)) if (!vue.has(j)) { vue.add(j); partie.push(j) }
        if (partie.filter(c => sombre(n, c)).length * 2 !== partie.length) boiteuse = Math.max(boiteuse, partie.length)
      }
      assert.ok(boiteuse >= PARTIE_ISOLEE_DU_NIVEAU[niveau]!, `${f.id} : une partie boiteuse d'au moins ${PARTIE_ISOLEE_DU_NIVEAU[niveau]} cases`)
      const v = verifier(m, f)
      assert.ok(v.ok, `${f.id} : ${v.note}`)
      assert.match(f.explication!.join(' '), /tombe juste/)
    }
    assert.equal(vus.get(niveau), 3, `trois damiers impossibles au niveau ${niveau}`)
  }
})
