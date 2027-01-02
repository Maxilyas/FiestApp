// La Frise en production, manche par manche : lecture seule, des totaux, ni nom ni identifiant ni adresse de base.
//   cd server && NODE_USE_ENV_PROXY=1 node --import tsx ../retours/2027-01-02/reproductions/la-frise-en-production.mts
// `PROD_LECTURE_URL` et `PROD_LECTURE_TOKEN`, un jeton en lecture seule ; jamais `QUIZ_DB_URL`.
// Écrit avant la règle du 2 janvier 2027 : « zéro étoile » y est une pièce pas juste. Une première manche à ★ jouée depuis
// y compte donc encore — les vraies étoiles sont au second tableau, lu des résumés des traversées.
import { createRequire } from 'node:module'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
const SERVEUR = process.cwd()
const { createClient } = createRequire(path.join(SERVEUR, 'package.json'))('@libsql/client')
const { erreursDeLaFrise, erreursComptees } = await import(pathToFileURL(path.join(SERVEUR, '../shared/cabinet/jeux/frise.ts')).href)
const url = process.env.PROD_LECTURE_URL, authToken = process.env.PROD_LECTURE_TOKEN
if (!url) throw new Error('PROD_LECTURE_URL et PROD_LECTURE_TOKEN manquent')
const db = createClient({ url: url.replace(/^libsql:/, 'https:'), authToken })
const lire = async (sql: string) => (await db.execute(sql)).rows as any[]
const pct = (a: number, b: number) => (b ? `${Math.round((100 * a) / b)} % (${a}/${b})` : '—')

// 1. Chaque manche 1 rejouée de l'ordre posé : deux erreurs, c'est un seul événement à sa place — l'étoile proposée.
const reps = await lire(`SELECT r.reserve_id AS id, r.juste AS juste, r.composee AS c, s.profile_id AS p
  FROM campagne_reponses r JOIN campagne_series s ON s.id = r.serie_id WHERE r.reserve_id LIKE 'cab:frise:%'`)
const manches: Record<string, { n: number; zero: number }> = {}
const m1 = { sansFaute: 0, unSeulJuste: 0, rien: 0, pasPose: 0 }
for (const r of reps) {
  const theme = /^cab:frise:t:.*:(\d)$/.exec(String(r.id))
  const c = r.c == null ? '' : String(r.c)
  const k = theme ? Number(theme[1]) : String(r.id).split('+').length === 3 ? 0 : c.length === 7 ? 2 : c.length === 5 ? 1 : -1
  const cle = k < 0 ? 'manche 2 ou 3, incomplète' : `manche ${k + 1}`
  const x = (manches[cle] ??= { n: 0, zero: 0 })
  x.n++
  if (!Number(r.juste)) x.zero++
  if (k !== 0) continue
  const ordre = [...c].map(Number)
  if (ordre.length === 0) { m1.pasPose++; continue }
  const absents = Array.from({ length: 3 - ordre.length }, (_, i) => 90 + i)
  const faux = erreursDeLaFrise(ordre, Array.from({ length: 100 }, (_, i) => i), [...ordre, ...absents])
  const e = erreursComptees(ordre, faux)
  if (e === 0) m1.sansFaute++
  else if (e === 2) m1.unSeulJuste++
  else m1.rien++
}
console.log(`La Frise : ${reps.length} manches, ${new Set(reps.map(r => r.p)).size} joueurs`)
for (const [k, x] of Object.entries(manches).sort()) console.log(`  ${k} : zéro étoile ${pct(x.zero, x.n)}`)
const n1 = Object.values(m1).reduce((a, b) => a + b, 0), z = Object.values(manches).reduce((a, x) => a + x.zero, 0)
console.log(`Manche 1 : sans faute ${pct(m1.sansFaute, n1)} · deux erreurs, qui vaudraient ★ ${pct(m1.unSeulJuste, n1)} · tout faux ${pct(m1.rien, n1)} · rien de posé ${pct(m1.pasPose, n1)}`)
console.log(`Zéro étoile, toutes manches : ${pct(z, reps.length)} aujourd'hui → ${pct(z - m1.unSeulJuste, reps.length)} avec la règle proposée`)

// 2. Les dix jeux côte à côte, aux traversées finies.
const jeux = new Map<string, number[]>()
for (const t of await lire('SELECT resume FROM cabinet_traversees WHERE finie_le IS NOT NULL AND resume IS NOT NULL'))
  for (const e of JSON.parse(String(t.resume)).epreuves) jeux.set(e.jeu, [...(jeux.get(e.jeu) ?? []), ...e.etoiles.filter((s: number | null) => s !== null)])
console.log('\njeu        manches  zéro ★  ★  ★★  ★★★')
for (const [j, xs] of [...jeux].sort((a, b) => b[1].filter(s => s === 0).length / b[1].length - a[1].filter(s => s === 0).length / a[1].length))
  console.log(`${j.padEnd(9)}  ${String(xs.length).padStart(6)}  ${[0, 1, 2, 3].map(v => `${Math.round((100 * xs.filter(s => s === v).length) / xs.length)} %`.padStart(6)).join('')}`)
