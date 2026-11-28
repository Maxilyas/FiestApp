// Le banc d'essai des moules du puits du Sphinx : ce qu'un moule doit tenir
// avant d'entrer au catalogue — et le catalogue entier, relu d'un coup.
//
//   cd server && npx tsx scripts/puits-moules.ts                     # tout le catalogue
//   cd server && npx tsx scripts/puits-moules.ts ../shared/puits/moules/lampes.ts ../client/src/views/puits/plateaux/Lampes.tsx
//
// Avec des fichiers, il essaie un moule qui n'est pas encore au catalogue : sa
// règle (le premier), puis son plateau s'il est donné. Pour chacun :
//   - chaque énigme écrite se résout (`verifier`), et sa solution, rejouée coup
//     par coup comme le serveur la rejouerait (`rejouer`), mène au but ;
//   - une charge tordue est un refus en mots, jamais une exception — un coup
//     arrive du téléphone ;
//   - une énigme tirée se retire à l'identique de la même graine, et se résout
//     à chaque graine essayée, aux cinq niveaux ;
//   - dans un duel, le Sphinx répond toujours par un coup permis, quel que soit
//     le hasard ;
//   - le plateau se rend au départ et après chaque coup de la solution.
//
// Il ne dit jamais une solution : son nombre de coups seulement. Il sort en
// erreur au premier moule qui casse l'une de ces règles.
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import React from 'react'
import { FICHES_OUVERTES, MOULES_OUVERTS } from '../../shared/puits/catalogue'
import { alea, hasardDuCoup, rejouer, verifier, type Fiche, type MouleQuelconque, type Niveau } from '../../shared/puits/socle'

Object.assign(globalThis, { React })

const TORDUES: unknown[] = [null, undefined, 3, -1, 'x', '', true, [], [null], {}, { coup: null }, { traverse: 'loup' }, { verse: [9, 9] }, { remplit: -1 }, { case: 'a' }, { i: 1e9 }, { x: -1, y: -1 }, { de: null, vers: {} }]
const GRAINES = [1, 2, 3, 7, 42, 1000, 123456, 999_999_999]
const soucis: string[] = []
const dire = (ligne: string) => console.log(ligne)

type Plateau = React.FC<{ f: unknown; e: unknown; agir: (c: unknown) => void; dire: (p: string) => void; fige: boolean }>

async function rendu(plateau: Plateau, f: Fiche, e: unknown, fige = false): Promise<string> {
  const { renderToStaticMarkup } = await import('react-dom/server')
  return renderToStaticMarkup(React.createElement(plateau, { f, e, agir: () => {}, dire: () => {}, fige }))
}

async function essayer(m: MouleQuelconque, fiches: readonly Fiche[], plateau?: Plateau) {
  const souci = (quoi: string) => soucis.push(`${m.cle} : ${quoi}`)
  dire(`\n${m.nom} (${m.cle}) — socle « ${m.socle} », ${fiches.length} énigme(s) écrite(s)${m.tirer ? ', en tire sans fin' : ''}${m.riposte ? ', le Sphinx y répond' : ''}`)
  const aEssayer: Fiche[] = [...fiches]
  // Les énigmes tirées : la même graine refait la même, et chacune se résout.
  if (m.tirer) {
    let tirees = 0
    for (const niveau of [1, 2, 3, 4, 5] as Niveau[]) {
      for (const graine of GRAINES) {
        let f: Fiche
        try {
          f = m.tirer(graine, niveau)
        } catch (e) {
          souci(`tirer(${graine}, ${niveau}) lève : ${(e as Error).message}`)
          continue
        }
        if (JSON.stringify(f) !== JSON.stringify(m.tirer(graine, niveau))) souci(`tirer(${graine}, ${niveau}) ne refait pas la même énigme`)
        if (f.moule !== m.cle || !f.tiree || f.niveau !== niveau || !f.titre || !f.source || !f.recit?.length) souci(`l’énigme tirée ${f.id} est mal remplie`)
        aEssayer.push(f)
        tirees++
      }
    }
    dire(`  ${tirees} énigmes tirées (${GRAINES.length} graines × 5 niveaux)`)
  }
  for (const f of aEssayer) {
    const ou = `${f.id}${f.tiree ? ' (tirée)' : ''}`
    if (f.moule !== m.cle) souci(`${ou} se dit du moule « ${f.moule} »`)
    let v
    const debut = performance.now()
    try {
      v = verifier(m, f)
    } catch (e) {
      souci(`${ou} : verifier lève — ${(e as Error).message}`)
      continue
    }
    const duree = Math.round(performance.now() - debut)
    if (!v.ok) {
      souci(`${ou} ne se résout pas${v.note ? ` (${v.note})` : ''}`)
      continue
    }
    // Un téléphone la résout aussi, pour montrer la solution : au-delà, il gèlerait.
    if (duree > 400) souci(`${ou} met ${duree} ms à se résoudre : un téléphone gèlerait`)
    if (!f.tiree) dire(`  ${f.id} — niveau ${f.niveau}${v.coups != null ? `, ${v.coups} ${m.unite[v.coups > 1 ? 1 : 0]} au mieux` : ''}${v.solution ? '' : ', sans solution à rejouer'} (${duree} ms)`)
    // La solution rejouée comme le serveur la rejouerait : chaque coup accepté, et la partie gagnée au bout.
    if (v.solution) {
      const r = rejouer(m, f, 12345, v.solution.map(coup => ({ coup })))
      if (r.refus) souci(`${ou} : sa propre solution est refusée (« ${r.refus} »)`)
      else if (!r.fin || !('gagne' in r.fin)) souci(`${ou} : sa solution rejouée ne gagne pas`)
      else if (v.coups != null && m.socle === 'chemin' && r.coups !== v.coups) souci(`${ou} : ${r.coups} coups rejoués pour ${v.coups} annoncés`)
    } else if (m.socle === 'chemin' || m.socle === 'pose') souci(`${ou} n’a pas de solution à montrer`)
    // Une charge tordue : un refus qui se lit, jamais une exception ni un état.
    for (const coup of TORDUES) {
      try {
        const r = m.jouer(f, m.depart(f, 0), coup)
        if (r.etat || typeof r.refus !== 'string' || !r.refus) souci(`${ou} accepte la charge ${JSON.stringify(coup)}`)
      } catch (e) {
        souci(`${ou} lève sur la charge ${JSON.stringify(coup)} : ${(e as Error).message}`)
      }
    }
    // Un duel : la réponse du Sphinx est toujours un coup permis, quel que soit le hasard ; et un joueur au hasard finit.
    if (m.riposte && m.coups) {
      for (const graine of GRAINES.slice(0, 4)) {
        const hasard = alea(graine)
        let e = m.depart(f, 0)
        for (let rang = 0; rang < 400 && !m.fini(f, e); rang++) {
          const permis = m.coups(f, e)
          if (!permis.length) { souci(`${ou} : plus aucun coup, et la partie n’est pas finie`); break }
          e = m.jouer(f, e, permis[Math.floor(hasard() * permis.length)]).etat
          if (m.fini(f, e)) break
          const reponse = m.jouer(f, e, m.riposte(f, e, hasardDuCoup(graine, rang)))
          if (!reponse.etat) { souci(`${ou} : la riposte du Sphinx est refusée (« ${reponse.refus} »)`); break }
          e = reponse.etat
        }
        if (!m.fini(f, e)) souci(`${ou} : un duel au hasard ne finit pas en 400 coups`)
      }
    }
    // Le plateau : au départ, puis à chaque coup de la solution, figé à la fin.
    if (plateau && !f.tiree) {
      try {
        let e = m.depart(f, 0)
        if (!(await rendu(plateau, f, e)).length) souci(`${ou} : son plateau ne rend rien`)
        for (const coup of v.solution ?? []) {
          e = m.jouer(f, e, coup).etat ?? e
          await rendu(plateau, f, e)
        }
        await rendu(plateau, f, e, true)
      } catch (e) {
        souci(`${ou} : son plateau lève — ${(e as Error).message}`)
      }
    }
  }
}

const [regle, ecran] = process.argv.slice(2)
if (regle) {
  // Un moule pas encore au catalogue : sa règle exporte le moule et ses fiches, son plateau un composant.
  const module = (await import(pathToFileURL(path.resolve(regle)).href)) as Record<string, unknown>
  const estUnMoule = (x: unknown): x is MouleQuelconque => typeof x === 'object' && x !== null && typeof (x as MouleQuelconque).cle === 'string' && typeof (x as MouleQuelconque).jouer === 'function'
  const m = Object.values(module).find(estUnMoule)
  if (!m) throw new Error(`${regle} n’exporte aucun moule`)
  const fiches = Object.values(module).filter((x): x is Fiche[] => Array.isArray(x) && x.every(f => f && typeof f === 'object' && 'recit' in f)).flat()
  let plateau: Plateau | undefined
  if (ecran) {
    const vu = (await import(pathToFileURL(path.resolve(ecran)).href)) as Record<string, unknown>
    plateau = Object.values(vu).find((x): x is Plateau => typeof x === 'function' && /^Plateau/.test(x.name))
    if (!plateau) throw new Error(`${ecran} n’exporte aucun composant « Plateau… »`)
  }
  await essayer(m, fiches, plateau)
} else {
  const { PLATEAUX } = (await import(pathToFileURL(path.resolve(import.meta.dirname, '../../client/src/views/puits/plateaux/index.ts')).href)) as { PLATEAUX: Record<string, Plateau> }
  for (const m of Object.values(MOULES_OUVERTS)) {
    if (!PLATEAUX[m.cle]) soucis.push(`${m.cle} : pas de plateau`)
    await essayer(m, FICHES_OUVERTES.filter(f => f.moule === m.cle), PLATEAUX[m.cle])
  }
}

if (soucis.length) {
  console.error(`\n${soucis.length} souci(s) :\n- ${[...new Set(soucis)].slice(0, 60).join('\n- ')}`)
  process.exitCode = 1
} else dire('\nRien à redire.')
