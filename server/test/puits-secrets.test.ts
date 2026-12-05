// Les énigmes à secret du puits du Sphinx : celles dont la réponse ne doit
// pas partir au téléphone avant la fin (invariant 1) — un code caché, le nom
// du menteur, une lettre en clair. Leur règle vit au serveur seul ; le
// téléphone n'en reçoit que deux vues, et chaque coup s'y juge au serveur.
// Ce fichier garde le secret : aucun champ secret dans une vue, à aucune
// profondeur ; rien de ce qui se révèle à la fin dans une réponse d'avant ; et
// le chemin entier par les routes — la partie, un coup, un refus, la fin.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { connexionAnimateur, demarrer, ecrire, inscrireProfil, type Banc } from './banc'
import { tenirLeLivrePourFini } from './puits-banc'
import { FICHES_A_SECRET, MOULES_A_SECRET } from '../src/core/secretsDuPuits'
import { nomAuTelephone, nomDuJour } from '../src/core/puits'
import { FICHES_OUVERTES, MOULES_OUVERTS } from '../../shared/puits/catalogue'
import { rejouer, verifier, type Fiche } from '../../shared/puits/socle'
import type { PageDuPuits, PartieDuPuits } from '../../shared/puits/vues'

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
type Reponse = { status: number; corps: any; texte: string }
const lire = (banc: Banc, cookie: string, chemin = '/api/puits'): Promise<Reponse> =>
  fetch(`${banc.url}${chemin}`, { headers: { Cookie: cookie } }).then(async r => { const texte = await r.text(); return { status: r.status, corps: JSON.parse(texte), texte } })
const poster = (banc: Banc, cookie: string, chemin: string, corps: unknown = {}): Promise<Reponse> =>
  ecrire(banc.url, chemin, corps, cookie).then(async r => { const texte = await r.text(); return { status: r.status, corps: JSON.parse(texte), texte } })
const ouvrir = async (banc: Banc) => {
  const admin = await connexionAnimateur(banc.url)
  assert.equal((await ecrire(banc.url, '/api/admin/maintenance/pages/puits', { etat: 'ouverte' }, admin, 'PUT')).status, 200)
}
/** Les clés d'un objet, à toute profondeur : c'est là qu'un secret recopié par mégarde se retrouve. */
function cles(x: unknown, vues = new Set<string>()): Set<string> {
  if (Array.isArray(x)) for (const y of x) cles(y, vues)
  else if (x && typeof x === 'object') for (const [k, v] of Object.entries(x)) { vues.add(k); cles(v, vues) }
  return vues
}
const mouleDe = (f: Fiche) => MOULES_A_SECRET[f.moule]!
const interdits = (f: Fiche, vue: unknown) => [...mouleDe(f).secrets, 'explication'].filter(k => cles(vue).has(k))
/** Les premières énigmes écrites de chaque moule à secret : de quoi passer par les routes sans y jouer les cinquante. */
const UNE_PAR_MOULE = Object.keys(MOULES_A_SECRET).map(cle => FICHES_A_SECRET.find(f => f.moule === cle)!).filter(Boolean)

test('les sept moules à secret de la maquette, les devinettes, les rayons, les pièges, les cadenas et la balance sont là, chacun ses champs secrets nommés, et aucun n’est aussi à livre ouvert', () => {
  assert.deepEqual(Object.keys(MOULES_A_SECRET).sort(), ['balance', 'cadenas', 'chiffre', 'code', 'cryptarithme', 'devinette', 'grille', 'menteurs', 'pieges', 'rayons', 'sarcophage', 'sorite'])
  for (const [cle, m] of Object.entries(MOULES_A_SECRET)) {
    assert.equal(m.cle, cle)
    assert.ok(m.secrets.length > 0, `${cle} ne nomme aucun champ secret`)
    assert.equal(MOULES_OUVERTS[cle], undefined, `${cle} est aussi au catalogue ouvert`)
    assert.ok(FICHES_A_SECRET.some(f => f.moule === cle) || m.tirer, `${cle} n’a ni énigme écrite ni tirage`)
  }
  assert.equal(new Set(FICHES_A_SECRET.map(f => f.id)).size, FICHES_A_SECRET.length, 'deux énigmes à secret portent le même nom')
})

test('leur règle ne quitte pas le serveur : ni `shared/` ni `client/` n’importent le dossier des secrets', () => {
  const fichiers = (dossier: string): string[] =>
    readdirSync(path.join(racine, dossier), { recursive: true, encoding: 'utf8' }).filter(f => /\.(ts|tsx)$/.test(f) && !f.includes('node_modules')).map(f => path.join(dossier, f))
  for (const f of [...fichiers('shared'), ...fichiers('client/src')]) {
    // Un import, pas une mention : les commentaires de `shared/` nomment des fichiers du serveur à longueur de page.
    assert.doesNotMatch(readFileSync(path.join(racine, f), 'utf8'), /(?:from\s+|import\s*\(\s*|require\s*\(\s*)['"][^'"]*(?:secretsDuPuits|server\/src)[^'"]*['"]/, `${f} importe le serveur`)
  }
  // Ce que le téléphone en partage — les types de leurs vues — ne porte aucun champ secret, ni une énigme.
  const partage = path.join(racine, 'shared/puits/secrets')
  for (const f of readdirSync(partage)) {
    const texte = readFileSync(path.join(partage, f), 'utf8')
    assert.doesNotMatch(texte, /\brecit:\s*\[/, `${f} porte une énigme écrite`)
    const m = MOULES_A_SECRET[f.replace(/\.ts$/, '')]
    assert.ok(m, `${f} n’est le fichier d’aucun moule à secret`)
    for (const champ of m.secrets) assert.doesNotMatch(texte, new RegExp(`^\\s*(readonly )?${champ}\\??:`, 'm'), `${f} déclare le champ secret « ${champ} »`)
  }
})

test('aucune vue ne porte un champ secret ni l’explication, à aucune profondeur — au départ, après chaque coup, pour les énigmes écrites comme tirées', () => {
  const aEssayer: Fiche[] = [...FICHES_A_SECRET]
  for (const m of Object.values(MOULES_A_SECRET)) if (m.tirer) for (const graine of [1, 7, 4242]) for (const niveau of [1, 3, 5] as const) aEssayer.push(m.tirer(graine, niveau))
  assert.ok(aEssayer.length > 0)
  for (const f of aEssayer) {
    const m = mouleDe(f)
    const vue = m.vue(f) as Fiche
    assert.deepEqual(interdits(f, vue), [], `${f.id} : sa fiche vue`)
    // De quoi la raconter, tel quel : le téléphone n'a rien d'autre.
    for (const champ of ['id', 'moule', 'niveau', 'titre', 'source', 'recit', 'regle', 'essais', 'coupsMax'] as const) assert.deepEqual(vue[champ], f[champ], `${f.id} : sa vue perd « ${champ} »`)
    let e = m.depart(f, 0)
    assert.deepEqual(interdits(f, m.voir(f, e)), [], `${f.id} : son état vu, au départ`)
    // Sa solution, quand le programme en tient une, puis quelques coups permis : l'état vu ne lâche rien en route.
    const v = verifier(m, f)
    assert.ok(v.ok, `${f.id} : ${v.note}`)
    for (const coup of [...(m.coups?.(f, e).slice(0, 3) ?? []), ...(v.solution ?? [])]) {
      const r = m.jouer(f, e, coup)
      if (!r.etat) continue
      e = r.etat
      assert.deepEqual(interdits(f, m.voir(f, e)), [], `${f.id} : son état vu, après un coup`)
      if (m.fini(f, e)) break
    }
    // Rejouée comme au serveur, sa solution gagne.
    if (v.solution) assert.deepEqual(rejouer(m, f, 1, v.solution.map(coup => ({ coup }))).fin, { gagne: true }, `${f.id} : sa solution ne gagne pas`)
  }
})

test('par les routes : une énigme à secret part sans sa réponse, se juge au serveur coup par coup, et ne se révèle qu’à la fin', async () => {
  const banc = await demarrer()
  try {
    await ouvrir(banc)
    const lea = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')
    // L'atelier les propose comme les autres : leur titre, leur moule, leur niveau — et rien d'autre.
    const page = (await lire(banc, lea)).corps as PageDuPuits
    for (const f of UNE_PAR_MOULE) assert.ok(page.atelier.some(e => e.enigme === nomAuTelephone(f) && e.moule === f.moule), `${f.id} manque à l’atelier`)
    for (const f of UNE_PAR_MOULE) {
      const m = mouleDe(f)
      // Ce qui se révélera à la fin, dit sur le départ : aucune de ces phrases ne doit paraître avant.
      const reveles = (m.reveler?.(f, m.depart(f, 0)) ?? f.explication ?? []).filter(l => l.length > 12)
      // Les champs se cherchent dans la vue elle-même — sa fiche, son état —, pas dans l'enveloppe qui la porte.
      const sansRevelation = (ou: string, r: Reponse, vue: { fiche: unknown; etat: unknown }) => {
        assert.deepEqual(interdits(f, [vue.fiche, vue.etat]), [], `${f.id} : ${ou} porte un champ secret`)
        for (const l of reveles) assert.ok(!r.texte.includes(JSON.stringify(l).slice(1, -1)), `${f.id} : ${ou} dit déjà ce qui se révèle à la fin`)
      }
      const debut = await poster(banc, lea, '/api/puits/parties', { enigme: f.id })
      assert.equal(debut.status, 200, f.id)
      const partie = debut.corps as PartieDuPuits
      assert.ok(partie.secret, `${f.id} part sans sa vue`)
      // Sa fiche vue, sous la clé que le téléphone lui connaît : son nom ne part pas (plus bas).
      assert.deepEqual(partie.secret.fiche, JSON.parse(JSON.stringify({ ...m.vue(f), id: nomAuTelephone(f) })))
      assert.equal(typeof partie.secret.compteur.nombre, 'string')
      sansRevelation('la partie', debut, partie.secret)
      // La page relue la porte de même : rechargée, elle se reprend sans rien apprendre de plus.
      // La page ne porte que le nom et le compte de ses gestes ; c'est la rouvrir qui rend la vue.
      const relue = await lire(banc, lea)
      // Sans un coup gardé, elle n'est pas « en route » : la page ne la liste pas, mais sa ligne reste et se rouvre.
      assert.ok(!(relue.corps as PageDuPuits).enRoute.some(e => e.partie === partie.id), `${f.id} est en route sans un coup`)
      const rouverte = await poster(banc, lea, '/api/puits/parties', { partie: partie.id })
      assert.equal((rouverte.corps as PartieDuPuits).id, partie.id)
      sansRevelation('la page', relue, partie.secret)
      assert.ok((rouverte.corps as PartieDuPuits).secret, `${f.id} rouverte sans sa vue`)
      sansRevelation('la partie rouverte', rouverte, (rouverte.corps as PartieDuPuits).secret!)
      // Une charge tordue : refusée en mots, la partie intacte, et toujours rien du secret.
      const tordue = await poster(banc, lea, `/api/puits/parties/${partie.id}/gestes`, { depuis: 0, gestes: [{ coup: { n: 'importe quoi' } }] })
      assert.equal(tordue.status, 200)
      assert.equal(tordue.corps.gestes, 0)
      assert.equal(typeof tordue.corps.refus, 'string')
      assert.ok(tordue.corps.secret, `${f.id} : un refus rend encore sa vue`)
      sansRevelation('un refus', tordue, tordue.corps.secret)
      // Sa solution, si le programme en tient une : gagnée, elle se révèle, avec son bilan. Sinon — une sonde, dont le
      // secret change — un coup permis, puis la langue au chat : ensablée, elle se révèle aussi.
      const solution = verifier(m, f).solution
      if (solution) {
        const fin = await poster(banc, lea, `/api/puits/parties/${partie.id}/gestes`, { depuis: 0, gestes: solution.map(coup => ({ coup })) })
        assert.equal(fin.corps.fin?.issue, 'gagnee', f.id)
        assert.equal(fin.corps.fin.etoiles, 3)
        assert.equal(typeof fin.corps.fin.bilan, 'string')
        assert.ok(Array.isArray(fin.corps.fin.revele), `${f.id} gagnée ne se révèle pas`)
      } else {
        assert.equal(typeof m.coups, 'function', `${f.id} : une sonde dit ses questions permises`)
        const coup = m.coups!(f, m.depart(f, 0))[0]
        const apres = await poster(banc, lea, `/api/puits/parties/${partie.id}/gestes`, { depuis: 0, gestes: [{ coup }] })
        assert.equal(apres.corps.gestes, 1, f.id)
        assert.ok(apres.corps.secret)
        if (!apres.corps.fin) {
          sansRevelation('un coup', apres, apres.corps.secret)
          const fin = await poster(banc, lea, `/api/puits/parties/${partie.id}/abandon`)
          assert.equal(fin.corps.issue, 'ensablee')
          assert.ok(fin.corps.revele?.length > 0, `${f.id} ensablée ne se révèle pas`)
        }
      }
    }
    // Chaque genre a ses énigmes écrites depuis le 5 décembre 2026 (trois au Livre pour ceux qui n'en avaient aucune).
    assert.deepEqual(Object.keys(MOULES_A_SECRET).filter(cle => !FICHES_A_SECRET.some(f => f.moule === cle)), [])
    // Les quatre derniers venus — les rayons, les pièges (le 30 novembre 2026), les cadenas et la balance (le
    // 1er décembre) — s'inventent aussi à l'atelier : la partie part sans son secret, un coup se juge au serveur, et la
    // langue au chat la révèle.
    const sansEcrite = ['balance', 'cadenas', 'pieges', 'rayons']
    // Un coup qui ne finit rien : un rayon, une dalle soufflée — jamais un piège —, un poids nul, une combinaison aux
    // chiffres répétés — la bonne les a tous différents.
    const UN_COUP: Record<string, { coup: unknown; indice?: true }> = {
      rayons: { coup: { rayon: 0 } },
      pieges: { coup: { souffle: true }, indice: true },
      balance: { coup: { pese: 0 } },
      cadenas: { coup: { ouvre: [0, 0, 0] } },
    }
    // Le Sphinx n'invente à l'atelier que dans un genre au Livre fini (le verrou du 5 décembre 2026).
    tenirLeLivrePourFini(banc, 'lea', ...sansEcrite)
    for (const cle of sansEcrite) {
      const debut = await poster(banc, lea, '/api/puits/parties', { moule: cle, niveau: 2 })
      assert.equal(debut.status, 200, cle)
      const partie = debut.corps as PartieDuPuits
      assert.ok(partie.secret, `${cle} part sans sa vue`)
      const sansCachette = (ou: string, vue: unknown) => assert.deepEqual([...MOULES_A_SECRET[cle]!.secrets, 'explication'].filter(k => cles(vue).has(k)), [], `${cle} : ${ou} porte un champ secret`)
      sansCachette('la partie', [partie.secret.fiche, partie.secret.etat])
      const coup = UN_COUP[cle]!
      // Un cadenas de quatre molettes demande quatre chiffres.
      if (cle === 'cadenas') coup.coup = { ouvre: Array.from({ length: (partie.secret.fiche as unknown as { chiffres: number }).chiffres }, () => 0) }
      const apres = await poster(banc, lea, `/api/puits/parties/${partie.id}/gestes`, { depuis: 0, gestes: [coup] })
      assert.equal(apres.corps.gestes, 1, cle)
      sansCachette('un coup', [apres.corps.secret.fiche, apres.corps.secret.etat])
      const fin = await poster(banc, lea, `/api/puits/parties/${partie.id}/abandon`)
      assert.equal(fin.corps.issue, 'ensablee', cle)
      assert.ok(fin.corps.revele?.length > 0, `${cle} ensablée ne se révèle pas`)
    }
    // Une énigme à livre ouvert n'a pas de vue : le téléphone la joue lui-même.
    const ouverte = (await poster(banc, lea, '/api/puits/parties', { enigme: 'loup-chevre-chou' })).corps as PartieDuPuits
    assert.equal(ouverte.secret, undefined)
  } finally { await banc.close() }
})

test('le nom d’une énigme à secret ne quitte pas le serveur : le téléphone n’en connaît qu’une clé opaque, qu’il renvoie', async () => {
  // Treize devinettes nommées « auteur-année-réponse » donnaient la leur dans la réponse de la page (le 29 novembre
  // 2026) : la clé garde le secret même d'un nom mal choisi plus tard. Les messages disent un genre et un rang, jamais un nom.
  const noms = new Set([...FICHES_OUVERTES, ...FICHES_A_SECRET].map(f => f.id))
  const cles = FICHES_A_SECRET.map(nomAuTelephone)
  assert.equal(new Set(cles).size, cles.length, 'deux énigmes à secret partagent une clé')
  for (const [rang, f] of FICHES_A_SECRET.entries()) {
    const cle = cles[rang]!
    assert.ok(!noms.has(cle) && !cle.includes(f.id), `${f.moule}, rang ${rang} : sa clé est un nom`)
    assert.equal(nomAuTelephone(f), cle, 'la même clé à chaque lecture')
    assert.equal(nomDuJour(cle), f.id, `${f.moule}, rang ${rang} : sa clé ne la retrouve pas`)
    assert.equal(nomDuJour(f.id), f.id, 'son nom la retrouve aussi : une page ouverte avant la clé')
  }
  // Une énigme à livre ouvert garde son nom — le téléphone a sa fiche ; une énigme à secret tirée a sa clé, elle aussi.
  for (const f of FICHES_OUVERTES) assert.equal(nomAuTelephone(f), f.id)
  for (const m of Object.values(MOULES_A_SECRET)) {
    if (!m.tirer) continue
    const f = m.tirer(42, 3)
    assert.notEqual(nomAuTelephone(f), f.id, m.cle)
  }

  const banc = await demarrer()
  try {
    await ouvrir(banc)
    const lea = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')
    const sansUnNom = (ou: string, texte: string) => {
      const dits = FICHES_A_SECRET.flatMap((f, rang) => (texte.includes(JSON.stringify(f.id)) ? [`${f.moule}, rang ${rang}`] : []))
      assert.deepEqual(dits, [], `${ou} dit le nom d’une énigme à secret`)
    }
    const page = await lire(banc, lea)
    sansUnNom('la page', page.texte)
    // L'atelier propose chacune sous sa clé, sa corde aussi.
    const parLeurNom = new Map((page.corps as PageDuPuits).atelier.map(e => [e.enigme, e]))
    for (const [rang, f] of FICHES_A_SECRET.entries()) {
      const e = parLeurNom.get(nomAuTelephone(f))
      assert.ok(e && 'id' in e.corde && e.corde.id === e.enigme && e.moule === f.moule, `${f.moule}, rang ${rang} : absente de l’atelier sous sa clé`)
    }
    // La page la renvoie telle quelle pour la commencer ; la partie, sa corde et sa fiche vue ne connaissent qu'elle.
    const d = FICHES_A_SECRET.find(f => f.moule === 'devinette')!
    const cle = nomAuTelephone(d)
    const debut = await poster(banc, lea, '/api/puits/parties', { enigme: cle })
    assert.equal(debut.status, 200)
    const partie = debut.corps as PartieDuPuits
    assert.deepEqual([partie.enigme, partie.corde, partie.secret?.fiche.id], [cle, { id: cle }, cle])
    sansUnNom('la partie', debut.texte)
    // Son nom de code la retrouve encore — une page ouverte avant la clé —, et c'est la même partie.
    const parSonNom = await poster(banc, lea, '/api/puits/parties', { enigme: d.id })
    assert.equal((parSonNom.corps as PartieDuPuits).id, partie.id)
    sansUnNom('la partie rouverte par son nom', parSonNom.texte)
    // Un coup gardé : elle est en route sous sa clé ; puis la langue au chat : faite, sous sa clé.
    const coup = await poster(banc, lea, `/api/puits/parties/${partie.id}/gestes`, { depuis: 0, gestes: [{ coup: { souffle: true }, indice: true }] })
    assert.equal(coup.corps.gestes, 1)
    sansUnNom('un coup', coup.texte)
    const enRoute = await lire(banc, lea)
    assert.ok((enRoute.corps as PageDuPuits).enRoute.some(e => e.partie === partie.id && e.enigme === cle))
    sansUnNom('la page, une énigme en route', enRoute.texte)
    const fin = await poster(banc, lea, `/api/puits/parties/${partie.id}/abandon`)
    assert.equal(fin.corps.issue, 'ensablee')
    sansUnNom('la fin', fin.texte)
    const apres = await lire(banc, lea)
    assert.deepEqual((apres.corps as PageDuPuits).faites[cle], { e: 'sable' })
    sansUnNom('la page, une énigme faite', apres.texte)
  } finally { await banc.close() }
})
