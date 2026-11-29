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
import { FICHES_A_SECRET, MOULES_A_SECRET } from '../src/core/secretsDuPuits'
import { MOULES_OUVERTS } from '../../shared/puits/catalogue'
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

test('les sept moules à secret de la maquette et les devinettes sont là, chacun ses champs secrets nommés, et aucun n’est aussi à livre ouvert', () => {
  assert.deepEqual(Object.keys(MOULES_A_SECRET).sort(), ['chiffre', 'code', 'cryptarithme', 'devinette', 'grille', 'menteurs', 'sarcophage', 'sorite'])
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
    for (const f of UNE_PAR_MOULE) assert.ok(page.atelier.some(e => e.enigme === f.id && e.moule === f.moule), `${f.id} manque à l’atelier`)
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
      assert.deepEqual(partie.secret.fiche, JSON.parse(JSON.stringify(m.vue(f))))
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
    // Une énigme à livre ouvert n'a pas de vue : le téléphone la joue lui-même.
    const ouverte = (await poster(banc, lea, '/api/puits/parties', { enigme: 'loup-chevre-chou' })).corps as PartieDuPuits
    assert.equal(ouverte.secret, undefined)
  } finally { await banc.close() }
})
