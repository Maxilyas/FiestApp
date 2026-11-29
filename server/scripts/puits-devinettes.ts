// Les devinettes du puits, de leur collecte à leur rangement
// (`server/content/puits/devinettes.json`, lu par `core/secretsDuPuits/devinette.ts`).
//
//   npx tsx scripts/puits-devinettes.ts verifier <candidats.json> …     ce que le rangement refuserait, et pourquoi ; les doublons entre fichiers
//   npx tsx scripts/puits-devinettes.ts aveugle <candidats.json> …      les feuilles du test à l'aveugle : les vers, jamais la réponse (--par=40, --lot=a : `feuille-a01.json`)
//   npx tsx scripts/puits-devinettes.ts juger <candidats.json> …        ce que les joueurs à l'aveugle ont trouvé : le niveau mesuré, les autres réponses à relire
//   npx tsx scripts/puits-devinettes.ts fiche <candidats.json> …        la fiche de relecture de chaque famille : les réponses, le niveau mesuré, ce que les joueurs ont dit
//   npx tsx scripts/puits-devinettes.ts ranger <candidats.json> …       range les candidats jugés et relus dans la réserve (--decisions=<fichier>, plusieurs séparés par des virgules)
//   npx tsx scripts/puits-devinettes.ts renommer                         donne un nom neutre à chaque devinette de la réserve dont le nom dit la réponse
//   npx tsx scripts/puits-devinettes.ts stats                            la réserve, par famille et par niveau
//
// Une devinette du puits est **écrite par des humains** (le souhait du
// propriétaire du 29 novembre 2026) : chacune vient d'un livre ou d'une
// tradition qu'elle cite à la page près, du domaine public ou racontée avec nos
// mots. Le script ne la juge pas belle : il dit qu'elle est complète, qu'elle ne
// se trahit pas, qu'elle n'est pas déjà là — et le test à l'aveugle mesure ce
// qu'un joueur en trouve sans la réponse. Il n'écrit jamais une réponse à
// l'écran : un compte rendu qui la citerait gâcherait l'énigme au propriétaire,
// qui joue aussi. Ses fichiers de travail vivent dans `export/devinettes/`,
// que git ignore.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { normaliser } from '../src/core/sphinx'
import { empreinteDuNom, nomQuiTrahit } from '../src/core/secretsDuPuits/devinette'
import { alea, melanger, type Niveau } from '../../shared/puits/socle'
import { FAMILLES_DES_DEVINETTES, type FamilleDeDevinette } from '../../shared/puits/secrets/devinette'

const RACINE = path.resolve(import.meta.dirname, '../..')
const TRAVAIL = path.join(RACINE, 'export/devinettes')
const RESERVE = path.join(RACINE, 'server/content/puits/devinettes.json')

/** Une source : un livre, un recueil, une page — ce que chaque devinette cite. */
export interface SourceDeDevinettes { cle: string; titre: string; lien?: string; statut: string }
/** Un candidat, tel qu'un collecteur l'écrit. */
export interface Candidat {
  id: string
  source: string
  ref: string
  original: string
  titre: string
  vers: string[]
  solution: string
  acceptees: string[]
  presque?: string[]
  cle?: string | null
  pourquoi: string[]
  niveau_estime?: number
  presentation?: string
  note?: string
}
export interface FichierDeCandidats { famille: FamilleDeDevinette; sources: SourceDeDevinettes[]; candidats: Candidat[] }

/** Une devinette rangée : ce que le moule lit. */
export interface DevinetteRangee {
  id: string
  famille: FamilleDeDevinette
  niveau: Niveau
  titre: string
  vers: string[]
  solution: string
  acceptees: string[]
  presque: string[]
  cle?: string
  pourquoi: string[]
  source: string
  lien?: string
  presentation?: string
}
/**
 * La réserve. `renommees` : l'empreinte de chaque nom qu'une devinette a quitté (`empreinteDuNom`), et son nom
 * d'aujourd'hui — jamais l'ancien nom, qui disait la réponse. Les parties et les résumés écrits sous l'ancien la
 * retrouvent par là (`nomDuJour`, `core/puits.ts`), et un fichier de candidats d'avant se range sous le nouveau.
 */
export interface Reserve { releve_le: string; sources: SourceDeDevinettes[]; renommees?: Record<string, string>; devinettes: DevinetteRangee[] }

const comparable = (s: string) => normaliser(s).replace(/ /g, '')
// Les bornes d'une devinette jouable au téléphone : des vers qu'on lit sans défiler, une réponse qui se tape d'un jet.
const VERS_MAX = 14
const LIGNE_MAX = 140
const TITRE_MAX = 40
const REPONSE_MAX = 30
const EMOJI = /\p{Extended_Pictographic}/u

function lire(fichier: string): FichierDeCandidats {
  const brut = JSON.parse(readFileSync(fichier, 'utf8')) as FichierDeCandidats
  if (!brut || typeof brut !== 'object' || !Array.isArray(brut.candidats)) throw new Error(`${fichier} : il faut { famille, sources, candidats: [...] }`)
  return brut
}

/** La réserve telle qu'elle est écrite, ou rien. */
function reserveLue(): Reserve | null {
  return existsSync(RESERVE) ? (JSON.parse(readFileSync(RESERVE, 'utf8')) as Reserve) : null
}

/** Le nom d'aujourd'hui d'une devinette, d'après le nom sous lequel un fichier de candidats la connaît. */
const nomDuJour = (nom: string, renommees: ReadonlyMap<string, string>) => renommees.get(empreinteDuNom(nom)) ?? nom

/**
 * Un nom neutre pour une devinette dont le nom dit la réponse : sa source et un numéro (« rtp-1886-n01 »), le premier
 * qui n'est pas pris — ni par une devinette, ni par un nom déjà donné à une renommée : une renommée retirée depuis
 * garde le sien, que des parties d'avant désignent encore. Une source qui dirait elle-même la réponse cède la place à
 * deux lettres, qui n'en contiennent aucune.
 */
function nomNeutre(source: string, reponses: readonly string[], pris: Set<string>): string {
  const base = /^[a-z0-9][a-z0-9-]{1,50}$/.test(source) && !nomQuiTrahit(source, reponses) ? source : 'dv'
  for (let n = 1; ; n++) {
    const nom = `${base}-n${String(n).padStart(2, '0')}`
    if (!pris.has(nom)) {
      pris.add(nom)
      return nom
    }
  }
}

/** Retient qu'une devinette a quitté `ancien` pour `neuf` : par l'empreinte, et pour ce qui pointait déjà vers `ancien`. */
function retenirLeRenommage(renommees: Map<string, string>, ancien: string, neuf: string) {
  for (const [empreinte, nom] of renommees) if (nom === ancien) renommees.set(empreinte, neuf)
  renommees.set(empreinteDuNom(ancien), neuf)
}

/**
 * La réserve, écrite : une devinette par ligne — une relecture de PR s'y fait devinette par devinette —, la
 * correspondance des noms quittés sur une ligne avant elles.
 */
function ecrireLaReserve(r: Reserve) {
  mkdirSync(path.dirname(RESERVE), { recursive: true })
  const renommees = r.renommees && Object.keys(r.renommees).length ? `\n "renommees": ${JSON.stringify(r.renommees)},` : ''
  const lignes = r.devinettes.map(d => '  ' + JSON.stringify(d))
  writeFileSync(RESERVE, `{\n "releve_le": ${JSON.stringify(r.releve_le)},\n "sources": ${JSON.stringify(r.sources)},${renommees}\n "devinettes": [\n${lignes.join(',\n')}\n ]\n}\n`)
}

/** Ce que le rangement refuserait d'un candidat. Vide : il entre. */
export function refusDe(c: Candidat, famille: string, sources: readonly SourceDeDevinettes[]): string[] {
  const r: string[] = []
  const texte = (x: unknown) => typeof x === 'string' && x.trim().length > 0
  if (!(famille in FAMILLES_DES_DEVINETTES)) r.push(`famille inconnue « ${famille} »`)
  if (!texte(c.id) || !/^[a-z0-9][a-z0-9-]{2,60}$/.test(c.id)) r.push('id : des minuscules, des chiffres et des tirets')
  if (!sources.some(s => s.cle === c.source)) r.push(`source « ${c.source} » absente de la liste des sources du fichier`)
  if (!texte(c.ref)) r.push('ref : où dans la source (page, numéro)')
  if (!texte(c.original)) r.push('original : le texte de la source, tel quel')
  if (!texte(c.titre) || c.titre.length > TITRE_MAX) r.push(`titre : de 1 à ${TITRE_MAX} caractères`)
  if (!Array.isArray(c.vers) || !c.vers.length || c.vers.length > VERS_MAX || c.vers.some(v => !texte(v) || v.length > LIGNE_MAX)) r.push(`vers : de 1 à ${VERS_MAX} lignes, chacune de ${LIGNE_MAX} caractères au plus`)
  if (!texte(c.solution) || c.solution.length > REPONSE_MAX) r.push(`solution : une réponse de ${REPONSE_MAX} caractères au plus`)
  if (!Array.isArray(c.acceptees) || !c.acceptees.length || c.acceptees.some(a => !texte(a))) r.push('acceptees : au moins une réponse acceptée')
  else if (texte(c.solution) && !c.acceptees.some(a => comparable(a) === comparable(c.solution))) r.push('acceptees : la solution elle-même doit y être')
  if (c.presque && (!Array.isArray(c.presque) || c.presque.some(p => !texte(p)))) r.push('presque : des réponses qui brûlent, ou rien')
  if (c.presque?.some(p => c.acceptees?.some(a => comparable(a) === comparable(p)))) r.push('presque : une réponse y est aussi acceptée')
  if (!Array.isArray(c.pourquoi) || !c.pourquoi.length || c.pourquoi.some(p => !texte(p))) r.push('pourquoi : une à trois phrases qui expliquent')
  if (famille === 'charade' && !texte(c.cle)) r.push('cle : le découpage d’une charade (« mon premier … »)')
  if (c.niveau_estime !== undefined && (!Number.isInteger(c.niveau_estime) || c.niveau_estime < 1 || c.niveau_estime > 5)) r.push('niveau_estime : de 1 à 5')
  // Le titre et les vers ne trahissent pas la réponse : son mot principal n'y est pas.
  const mots = normaliser(c.solution ?? '').split(' ').filter(m => m.length >= 4)
  const ditDans = (t: string) => mots.some(m => ` ${normaliser(t)} `.includes(` ${m} `) || ` ${normaliser(t)} `.includes(` ${m}s `))
  if (texte(c.titre) && ditDans(c.titre)) r.push('titre : il dit la réponse')
  if (Array.isArray(c.vers) && c.vers.some(v => texte(v) && ditDans(v)) && famille !== 'charade') r.push('vers : ils disent la réponse')
  // Le nom de code s'écrit dans la base, les journaux, les comptes rendus — et il partait au téléphone avec chaque
  // énigme de l'atelier : treize devinettes nommées par leur réponse (« auteur-année-mot ») la donnaient avant qu'on la
  // trouve (la revue du QG, le 29 novembre 2026). Le rangement en donne un neutre ; un collecteur le choisit d'emblée.
  if (texte(c.id) && nomQuiTrahit(c.id, [c.solution ?? '', ...(c.acceptees ?? [])])) r.push('id : il dit la réponse — un nom « source-année-numéro »')
  for (const [champ, valeur] of [['titre', c.titre], ['vers', (c.vers ?? []).join(' ')], ['pourquoi', (c.pourquoi ?? []).join(' ')], ['presentation', c.presentation ?? '']] as const) {
    if (EMOJI.test(valeur)) r.push(`${champ} : pas d’emoji`)
  }
  return r
}

/** Deux devinettes qui se ressemblent trop : la même réponse et des vers proches. */
function voisins(tous: { fichier: string; c: Candidat }[]): string[] {
  const dits: string[] = []
  const motsDe = (c: Candidat) => new Set(normaliser(c.vers.join(' ')).split(' ').filter(m => m.length > 3))
  const parReponse = new Map<string, { fichier: string; c: Candidat }[]>()
  for (const x of tous) {
    const k = comparable(x.c.solution ?? '')
    parReponse.set(k, [...(parReponse.get(k) ?? []), x])
  }
  for (const groupe of parReponse.values()) {
    for (let i = 0; i < groupe.length; i++) {
      for (let j = i + 1; j < groupe.length; j++) {
        const a = motsDe(groupe[i]!.c)
        const b = motsDe(groupe[j]!.c)
        const communs = [...a].filter(m => b.has(m)).length
        const jaccard = communs / Math.max(1, new Set([...a, ...b]).size)
        if (jaccard >= 0.35) dits.push(`${groupe[i]!.c.id} et ${groupe[j]!.c.id} : la même réponse, des vers proches (${Math.round(jaccard * 100)} %)`)
      }
    }
  }
  return dits
}

/**
 * Un candidat sous le nom que la réserve lui donne aujourd'hui (`renommees`) : un fichier d'avant un renommage se
 * vérifie et se range sous le nom neutre, sans être refusé pour l'ancien.
 */
const sousSonNomDuJour = (c: Candidat, renommees: ReadonlyMap<string, string>): Candidat => (typeof c.id === 'string' ? { ...c, id: nomDuJour(c.id, renommees) } : c)
/** Ce qui désigne un candidat à l'écran : son nom, sauf s'il dit la réponse — son rang dans son fichier, alors. */
const nomMontre = (c: Candidat, fichier: string, rang: number) =>
  typeof c.id === 'string' && nomQuiTrahit(c.id, [c.solution ?? '', ...(c.acceptees ?? [])]) ? `${path.basename(fichier)} n° ${rang + 1} (son nom dit la réponse)` : (c.id ?? '(sans id)')

function verifier(fichiers: string[]) {
  const renommees = new Map(Object.entries(reserveLue()?.renommees ?? {}))
  const tous: { fichier: string; c: Candidat }[] = []
  let refus = 0
  for (const fichier of fichiers) {
    const f = lire(fichier)
    const ids = new Set<string>()
    let bons = 0
    for (const [rang, brut] of f.candidats.entries()) {
      const c = sousSonNomDuJour(brut, renommees)
      const r = refusDe(c, f.famille, f.sources ?? [])
      if (ids.has(c.id)) r.push('id : déjà pris dans ce fichier')
      ids.add(c.id)
      // Les doublons et les voisins se disent eux aussi par ce nom-là.
      const montre = nomMontre(c, fichier, rang)
      if (r.length) {
        refus++
        console.log(`  ${montre} — ${r.join(' ; ')}`)
      } else bons++
      tous.push({ fichier, c: { ...c, id: montre } })
    }
    console.log(`${path.basename(fichier)} — famille « ${f.famille} », ${f.candidats.length} candidats, ${bons} complets, ${f.sources?.length ?? 0} sources`)
  }
  const idsVus = new Map<string, string>()
  for (const { fichier, c } of tous) {
    if (idsVus.has(c.id) && idsVus.get(c.id) !== fichier) console.log(`  ${c.id} — id aussi dans ${path.basename(idsVus.get(c.id)!)}`)
    idsVus.set(c.id, fichier)
  }
  // Ce que la réserve a déjà, et les doublons entre candidats.
  // La réserve, sans les devinettes que ces fichiers apportent déjà (sous le même nom) : rangées, elles s'y retrouvent.
  const reserve = (reserveLue()?.devinettes ?? []).filter(d => !idsVus.has(d.id))
  const dejaLa = reserve.map(d => ({ fichier: 'réserve', c: { ...d, ref: '', original: '', source: d.source } as unknown as Candidat }))
  const doublons = voisins([...dejaLa, ...tous])
  for (const d of doublons) console.log(`  voisins : ${d}`)
  // Par famille et niveau estimé : ce que la collecte apporte.
  const parNiveau = new Map<number, number>()
  for (const { c } of tous) parNiveau.set(c.niveau_estime ?? 0, (parNiveau.get(c.niveau_estime ?? 0) ?? 0) + 1)
  console.log(`\n${tous.length} candidats, ${refus} à reprendre, ${doublons.length} paires voisines ; niveaux estimés : ${[...parNiveau].sort((a, b) => a[0] - b[0]).map(([n, k]) => `${n || '?'}: ${k}`).join(' · ')}`)
  if (refus) process.exitCode = 1
}

/** Les feuilles du test à l'aveugle : identifiant, famille, vers — rien de la réponse, et dans un ordre mêlé. */
function aveugle(fichiers: string[], par: number, lot: string) {
  const tous = fichiers.flatMap(fichier => {
    const f = lire(fichier)
    return f.candidats.filter(c => !refusDe(c, f.famille, f.sources ?? []).length).map(c => ({ id: c.id, famille: f.famille, vers: c.vers }))
  })
  const meles = melanger(alea(20261129), tous)
  const dossier = path.join(TRAVAIL, 'aveugle')
  mkdirSync(dossier, { recursive: true })
  let k = 0
  for (let i = 0; i < meles.length; i += par) {
    k++
    writeFileSync(path.join(dossier, `feuille-${lot}${String(k).padStart(2, '0')}.json`), JSON.stringify(meles.slice(i, i + par), null, 1) + '\n')
  }
  console.log(`${meles.length} devinettes en ${k} feuilles de ${par} au plus : ${path.relative(RACINE, dossier)}/feuille-${lot}NN.json`)
}

/**
 * Ce que les joueurs à l'aveugle ont trouvé : chaque fichier de réponses
 * (`export/devinettes/aveugle/reponses-<joueur>-NN.json`, `[{ id, reponses: [trois au plus, la plus sûre d'abord] }]`)
 * se compare aux réponses acceptées. Le niveau mesuré en sort : trouvée du premier coup par le joueur ordinaire, 1 ;
 * par lui en trois, 2 ; par le seul joueur fort du premier coup, 3, en trois, 4 ; par personne, 5. Une première
 * réponse qui n'est ni acceptée ni brûlante, donnée par les deux joueurs, est une autre lecture possible : à relire.
 */
function juger(fichiers: string[]) {
  const candidats = new Map<string, Candidat>()
  for (const fichier of fichiers) for (const c of lire(fichier).candidats) candidats.set(c.id, c)
  const dossier = path.join(TRAVAIL, 'aveugle')
  const reponses = new Map<string, Map<string, string[]>>()
  for (const nom of existsSync(dossier) ? readdirSync(dossier) : []) {
    const m = /^reponses-([a-z]+)-[a-z]*\d+\.json$/.exec(nom)
    if (!m) continue
    const joueur = m[1]!
    const lus = JSON.parse(readFileSync(path.join(dossier, nom), 'utf8')) as { id: string; reponses: string[] }[]
    if (!reponses.has(joueur)) reponses.set(joueur, new Map())
    for (const l of lus) if (Array.isArray(l.reponses)) reponses.get(joueur)!.set(l.id, l.reponses.slice(0, 3).map(String))
  }
  const rangDe = (c: Candidat, donnees: string[] | undefined) => {
    if (!donnees) return null
    const i = donnees.findIndex(d => c.acceptees.some(a => comparable(a) === comparable(d)))
    return i
  }
  const juge: Record<string, { niveau: number; ordinaire: number | null; fort: number | null; autres: string[] }> = {}
  const parNiveau = new Map<number, number>()
  let aRelire = 0
  for (const [id, c] of candidats) {
    const o = rangDe(c, reponses.get('ordinaire')?.get(id))
    const f = rangDe(c, reponses.get('fort')?.get(id))
    if (o === null && f === null) continue
    const niveau = o === 0 ? 1 : o !== null && o > 0 ? 2 : f === 0 ? 3 : f !== null && f > 0 ? 4 : 5
    // Une autre lecture : la première réponse des deux joueurs, la même, ni acceptée ni brûlante.
    const premieres = ['ordinaire', 'fort'].map(j => reponses.get(j)?.get(id)?.[0]).filter((x): x is string => !!x)
    const ailleurs = premieres.filter(p => !c.acceptees.some(a => comparable(a) === comparable(p)) && !(c.presque ?? []).some(b => comparable(b) === comparable(p)))
    const autres = ailleurs.length === 2 && comparable(ailleurs[0]!) === comparable(ailleurs[1]!) ? [ailleurs[0]!] : []
    if (autres.length) aRelire++
    juge[id] = { niveau, ordinaire: o === -1 ? null : o, fort: f === -1 ? null : f, autres }
    parNiveau.set(niveau, (parNiveau.get(niveau) ?? 0) + 1)
  }
  mkdirSync(TRAVAIL, { recursive: true })
  writeFileSync(path.join(TRAVAIL, 'juge.json'), JSON.stringify(juge, null, 1) + '\n')
  console.log(`${Object.keys(juge).length} devinettes jugées ; niveaux mesurés : ${[...parNiveau].sort((a, b) => a[0] - b[0]).map(([n, k]) => `${n}: ${k}`).join(' · ')} ; ${aRelire} lues autrement par les deux joueurs, à relire (export/devinettes/juge.json, sans les réponses à l'écran)`)
}

/**
 * La fiche de relecture d'une famille (`export/devinettes/relecture/<famille>.json`) : chaque candidat, ce qu'il
 * accepte, son niveau estimé et mesuré, et ce que les deux joueurs ont répondu à l'aveugle — un synonyme juste qu'ils ont
 * trouvé sans qu'il soit accepté s'y voit, et s'ajoute. Pour le relecteur seul : elle porte les réponses.
 */
function fiche(fichiers: string[]) {
  const juge = existsSync(path.join(TRAVAIL, 'juge.json')) ? (JSON.parse(readFileSync(path.join(TRAVAIL, 'juge.json'), 'utf8')) as Record<string, { niveau: number; autres: string[] }>) : {}
  const dossier = path.join(TRAVAIL, 'aveugle')
  const donnees = new Map<string, Record<string, string[]>>()
  for (const nom of existsSync(dossier) ? readdirSync(dossier) : []) {
    const m = /^reponses-([a-z]+)-[a-z]*\d+\.json$/.exec(nom)
    if (!m) continue
    for (const l of JSON.parse(readFileSync(path.join(dossier, nom), 'utf8')) as { id: string; reponses: string[] }[]) {
      donnees.set(l.id, { ...(donnees.get(l.id) ?? {}), [m[1]!]: l.reponses })
    }
  }
  mkdirSync(path.join(TRAVAIL, 'relecture'), { recursive: true })
  for (const fichier of fichiers) {
    const f = lire(fichier)
    const lignes = f.candidats.map(c => ({
      id: c.id,
      titre: c.titre,
      vers: c.vers,
      solution: c.solution,
      acceptees: c.acceptees,
      presque: c.presque ?? [],
      cle: c.cle ?? undefined,
      pourquoi: c.pourquoi,
      note: c.note,
      niveau_estime: c.niveau_estime,
      niveau_mesure: juge[c.id]?.niveau,
      autre_lecture: juge[c.id]?.autres?.length ? juge[c.id]!.autres : undefined,
      aveugle: donnees.get(c.id),
    }))
    const sortie = path.join(TRAVAIL, 'relecture', `${path.basename(fichier, '.json')}.json`)
    writeFileSync(sortie, JSON.stringify({ famille: f.famille, candidats: lignes }, null, 1) + '\n')
    console.log(`${path.relative(RACINE, sortie)} : ${lignes.length} fiches`)
  }
}

/**
 * Le rangement : les candidats complets, au niveau mesuré à l'aveugle (sinon estimé), corrigés de ce que la relecture
 * décide (`--decisions=<fichier>` : `{ "<id>": { "retirer": true } | { "niveau": n, "acceptees": [...], "presque": [...], ... } }`).
 * Chacun sous son nom d'aujourd'hui : un nom quitté reprend le neuf (`renommees`), un nom qui dit la réponse en prend
 * un neutre, retenu par son empreinte — la devinette entre, et ce qui s'était écrit sous l'ancien la retrouve.
 */
function ranger(fichiers: string[], decisions: Record<string, Partial<DevinetteRangee> & { retirer?: boolean }>) {
  const juge = existsSync(path.join(TRAVAIL, 'juge.json')) ? (JSON.parse(readFileSync(path.join(TRAVAIL, 'juge.json'), 'utf8')) as Record<string, { niveau: number }>) : {}
  const renommees = new Map(Object.entries(reserveLue()?.renommees ?? {}))
  const lus = fichiers.map(fichier => ({ fichier, f: lire(fichier) }))
  // Un nom neutre n'en prend aucun d'un candidat, ni un déjà donné : des parties d'avant le désignent peut-être encore.
  const pris = new Set([...renommees.values(), ...lus.flatMap(({ f }) => f.candidats.map(c => sousSonNomDuJour(c, renommees).id))])
  const sources = new Map<string, SourceDeDevinettes>()
  const devinettes: DevinetteRangee[] = []
  for (const { fichier, f } of lus) {
    for (const s of f.sources ?? []) sources.set(s.cle, s)
    for (const [rang, brut] of f.candidats.entries()) {
      // La relecture et le test à l'aveugle le connaissent sous le nom de son fichier.
      const d = decisions[brut.id]
      if (d?.retirer) continue
      const sien = sousSonNomDuJour(brut, renommees)
      // La devinette telle que la relecture l'a corrigée repasse le contrôle : un titre refait ne doit pas trahir la réponse.
      // Un nom refait par la relecture est un renommage comme un autre : il se retient.
      const c: Candidat = { ...sien, ...(d && Object.fromEntries(Object.entries(d).filter(([k]) => ['id', 'titre', 'vers', 'acceptees', 'presque', 'cle', 'pourquoi', 'solution', 'presentation'].includes(k)))) }
      if (typeof c.id === 'string' && c.id !== sien.id && typeof sien.id === 'string') retenirLeRenommage(renommees, sien.id, c.id)
      const reponses = [c.solution ?? '', ...(c.acceptees ?? [])]
      if (typeof c.id === 'string' && nomQuiTrahit(c.id, reponses)) {
        const neuf = nomNeutre(c.source, reponses, pris)
        console.log(`  ${nomMontre(c, fichier, rang)} — rangée sous un nom neutre`)
        retenirLeRenommage(renommees, c.id, neuf)
        c.id = neuf
      }
      const refus = refusDe(c, f.famille, f.sources ?? [])
      if (refus.length) {
        console.log(`  ${nomMontre(c, fichier, rang)} — écartée au rangement : ${refus.join(' ; ')}`)
        process.exitCode = 1
        continue
      }
      const source = f.sources.find(s => s.cle === c.source)!
      const niveau = (d?.niveau ?? juge[brut.id]?.niveau ?? juge[c.id]?.niveau ?? c.niveau_estime ?? 3) as Niveau
      devinettes.push({
        id: c.id,
        famille: f.famille,
        niveau,
        titre: c.titre,
        vers: c.vers,
        solution: c.solution,
        acceptees: c.acceptees,
        presque: c.presque ?? [],
        ...(c.cle ? { cle: c.cle } : {}),
        pourquoi: c.pourquoi,
        source: `${source.titre}${c.ref ? `, ${c.ref}` : ''}`,
        ...(source.lien ? { lien: source.lien } : {}),
        ...(c.presentation ? { presentation: c.presentation } : {}),
        // Son nom est déjà décidé plus haut : celui de la relecture, ou le neutre qui le remplace.
        ...(d && Object.fromEntries(Object.entries(d).filter(([k]) => k !== 'retirer' && k !== 'niveau' && k !== 'id'))),
      })
    }
  }
  const ids = new Set<string>()
  for (const d of devinettes) {
    if (ids.has(d.id)) throw new Error(`${d.id} : deux fois`)
    ids.add(d.id)
  }
  // Une seule apostrophe à l'écran, la typographique, comme dans le reste de l'application : les collecteurs mêlaient les
  // deux. Les réponses acceptées n'en ont pas besoin — la comparaison ôte toute ponctuation.
  const apostrophe = (s: string) => s.replace(/'/g, '’')
  for (const d of devinettes) {
    d.titre = apostrophe(d.titre)
    d.vers = d.vers.map(apostrophe)
    d.solution = apostrophe(d.solution)
    d.pourquoi = d.pourquoi.map(apostrophe)
    if (d.cle) d.cle = apostrophe(d.cle)
    if (d.presentation) d.presentation = apostrophe(d.presentation)
  }
  ecrireLaReserve({ releve_le: new Date().toISOString().slice(0, 10), sources: [...sources.values()], renommees: Object.fromEntries(renommees), devinettes })
  console.log(`${devinettes.length} devinettes rangées dans ${path.relative(RACINE, RESERVE)}`)
  stats()
}

/** La source d'une devinette rangée : celle dont la clé ouvre son nom, sinon celle dont le titre ouvre sa citation. */
function sourceDe(d: DevinetteRangee, sources: readonly SourceDeDevinettes[]): string {
  const parLeNom = sources.filter(s => d.id.startsWith(`${s.cle}-`)).sort((a, b) => b.cle.length - a.cle.length)[0]
  return (parLeNom ?? sources.find(s => d.source === s.titre || d.source.startsWith(`${s.titre}, `)))?.cle ?? 'dv'
}

/**
 * Dans la réserve même, un nom neutre pour chaque devinette dont le nom dit la réponse (`nomNeutre`), et l'empreinte
 * de l'ancien retenue (`renommees`) : les parties et les résumés écrits sous lui la retrouvent. Rien d'autre ne bouge —
 * ni l'ordre, ni la date du relevé —, et rien ne s'écrit à l'écran que des comptes : les anciens noms disaient la
 * réponse.
 */
function renommer() {
  const r = reserveLue()
  if (!r) return console.log('Pas encore de réserve.')
  const renommees = new Map(Object.entries(r.renommees ?? {}))
  const pris = new Set([...r.devinettes.map(d => d.id), ...renommees.values()])
  let n = 0
  for (const d of r.devinettes) {
    const reponses = [d.solution, ...d.acceptees]
    if (!nomQuiTrahit(d.id, reponses)) continue
    const neuf = nomNeutre(sourceDe(d, r.sources), reponses, pris)
    retenirLeRenommage(renommees, d.id, neuf)
    d.id = neuf
    n++
  }
  if (!n) return console.log('Aucun nom ne dit sa réponse : rien à renommer.')
  ecrireLaReserve({ ...r, renommees: Object.fromEntries(renommees) })
  console.log(`${n} devinettes renommées ; ${renommees.size} anciens noms retenus par leur empreinte (renommees).`)
}

function stats() {
  if (!existsSync(RESERVE)) return console.log('Pas encore de réserve.')
  const r = JSON.parse(readFileSync(RESERVE, 'utf8')) as Reserve
  console.log(`${r.devinettes.length} devinettes, ${r.sources.length} sources`)
  for (const famille of Object.keys(FAMILLES_DES_DEVINETTES) as FamilleDeDevinette[]) {
    const d = r.devinettes.filter(x => x.famille === famille)
    console.log(`  ${FAMILLES_DES_DEVINETTES[famille].nom} : ${d.length} — ${[1, 2, 3, 4, 5].map(n => `${n}: ${d.filter(x => x.niveau === n).length}`).join(' · ')}`)
  }
}

const [commande, ...reste] = process.argv.slice(2)
const options = Object.fromEntries(reste.filter(a => a.startsWith('--')).map(a => a.slice(2).split('=') as [string, string]))
const fichiers = reste.filter(a => !a.startsWith('--'))
if (commande === 'verifier') verifier(fichiers)
else if (commande === 'aveugle') aveugle(fichiers, Number(options.par) || 40, options.lot ?? '')
else if (commande === 'juger') juger(fichiers)
else if (commande === 'fiche') fiche(fichiers)
else if (commande === 'ranger') ranger(fichiers, Object.assign({}, ...(options.decisions ?? '').split(',').filter(Boolean).map(f => JSON.parse(readFileSync(f, 'utf8')) as object)))
else if (commande === 'renommer') renommer()
else if (commande === 'stats') stats()
else {
  console.error('Commandes : verifier, aveugle, juger, fiche, ranger, renommer, stats (voir l’en-tête du script).')
  process.exitCode = 1
}
