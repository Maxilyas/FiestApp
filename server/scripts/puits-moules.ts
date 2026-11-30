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
//     à chaque graine essayée, aux cinq niveaux ; son plateau se rend ; et ce
//     que le juge de `puits-enigmes.test.ts` exige (variété, rien de trivial,
//     un titre qui tient sur une corde) se lit ici niveau par niveau ;
//   - dans un duel, le Sphinx répond toujours par un coup permis, quel que soit
//     le hasard ;
//   - le plateau se rend au départ et après chaque coup de la solution ;
//   - un moule à secret ne montre au téléphone ni un champ secret, ni son
//     explication : ses deux vues se lisent champ par champ, à toute profondeur,
//     et c'est d'elles que son plateau se rend — jamais de la fiche.
//
// Il ne dit jamais une solution : son nombre de coups seulement. Il sort en
// erreur au premier moule qui casse l'une de ces règles.
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import React from 'react'
import { FICHES_OUVERTES, MOULES_OUVERTS } from '../../shared/puits/catalogue'
import { alea, hasardDuCoup, mesureDe, rejouer, verifier, type Fiche, type MouleQuelconque, type Niveau, type SecretQuelconque } from '../../shared/puits/socle'
import { FICHES_A_SECRET, MOULES_A_SECRET } from '../src/core/secretsDuPuits'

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

/** Les clés d'un objet, à toute profondeur : c'est là qu'un secret recopié par mégarde se retrouve. */
function cles(x: unknown, vues = new Set<string>()): Set<string> {
  if (Array.isArray(x)) for (const y of x) cles(y, vues)
  else if (x && typeof x === 'object') for (const [k, v] of Object.entries(x)) { vues.add(k); cles(v, vues) }
  return vues
}

async function essayer(m: MouleQuelconque, fiches: readonly Fiche[], plateau?: Plateau) {
  const souci = (quoi: string) => soucis.push(`${m.cle} : ${quoi}`)
  const secret = typeof (m as SecretQuelconque).vue === 'function' ? (m as SecretQuelconque) : null
  // Ce que le plateau reçoit : la fiche et l'état eux-mêmes, ou leurs vues pour un moule à secret.
  const fVue = (f: Fiche) => (secret ? secret.vue(f) : f)
  const eVu = (f: Fiche, e: unknown) => (secret ? secret.voir(f, e) : e)
  /** Aucun champ secret, ni l'explication, dans ce qui part au téléphone. */
  const sansSecret = (ou: string, quoi: string, vue: unknown) => {
    if (!secret) return
    const interdits = [...secret.secrets, 'explication'].filter(k => cles(vue).has(k))
    if (interdits.length) souci(`${ou} : ${quoi} montre ${interdits.join(', ')}`)
  }
  if (secret && (!Array.isArray(secret.secrets) || !secret.secrets.length)) souci('un moule à secret nomme ses champs secrets (`secrets`)')
  dire(`\n${m.nom} (${m.cle}) — socle « ${m.socle} », ${fiches.length} énigme(s) écrite(s)${m.tirer ? ', en tire sans fin' : ''}${m.riposte ? ', le Sphinx y répond' : ''}${secret ? ', à secret' : ''}`)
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
    // Le relevé du juge : combien d'énigmes différentes sur vingt graines, et ce que demande la plus courte et la plus longue.
    for (const niveau of [1, 2, 3, 4, 5] as Niveau[]) {
      const ids = new Set<string>()
      const coups: number[] = []
      for (let graine = 1; graine <= 20; graine++) {
        try {
          const f = m.tirer(graine * 7919 + niveau, niveau)
          // Le contenu, pas le nom : l'id d'une énigme inventée porte parfois sa graine. Et son départ, où une sonde tire son secret.
          ids.add(JSON.stringify({ ...f, id: undefined, titre: undefined, recit: undefined, source: undefined, regle: undefined, explication: undefined, depart: m.depart(f, 0) }))
          const v = verifier(m, f)
          if (v.coups != null) coups.push(v.coups)
          if (f.titre.length > 40) souci(`${f.id} : « ${f.titre} » ne tient pas sur une corde`)
        } catch {
          // Dit plus haut, graine par graine.
        }
      }
      const etendue = coups.length ? `, ${Math.min(...coups)} à ${Math.max(...coups)} ${m.unite[1]}` : ''
      dire(`  niveau ${niveau} : ${ids.size} différentes sur vingt graines${etendue}`)
      if (ids.size < 5) souci(`niveau ${niveau} : ${ids.size} énigmes différentes seulement sur vingt graines`)
    }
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
      else if (v.coups != null && m.socle === 'chemin' && mesureDe(m, f, r) !== v.coups) souci(`${ou} : ${mesureDe(m, f, r)} coups rejoués pour ${v.coups} annoncés`)
    } else if (m.socle === 'chemin' || m.socle === 'pose') souci(`${ou} n’a pas de solution à montrer`)
    // Un moule à secret : sa fiche vue garde de quoi la raconter, et rien de sa réponse ; son état vu non plus, au départ
    // comme après chaque coup de la solution.
    if (secret) {
      const vue = fVue(f) as Fiche
      for (const champ of ['id', 'moule', 'niveau', 'titre', 'source', 'recit', 'regle'] as const) if (JSON.stringify(vue[champ]) !== JSON.stringify(f[champ])) souci(`${ou} : sa vue perd « ${champ} »`)
      if (vue.essais !== f.essais || vue.coupsMax !== f.coupsMax) souci(`${ou} : sa vue ne dit pas ses essais`)
      sansSecret(ou, 'sa fiche vue', vue)
      let e = m.depart(f, 0)
      sansSecret(ou, 'son état vu', eVu(f, e))
      for (const coup of v.solution ?? []) {
        e = m.jouer(f, e, coup).etat ?? e
        sansSecret(ou, 'son état vu', eVu(f, e))
      }
    }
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
    // Le plateau : au départ, puis à chaque coup de la solution, figé à la fin. Une énigme tirée aussi — chacune a sa
    // forme, et une salle plus grande qu'aucune écrite pouvait lever au rendu —, à son départ et à sa fin seulement.
    if (plateau) {
      try {
        let e = m.depart(f, 0)
        if (!(await rendu(plateau, fVue(f), eVu(f, e))).length) souci(`${ou} : son plateau ne rend rien`)
        for (const coup of v.solution ?? []) {
          e = m.jouer(f, e, coup).etat ?? e
          if (!f.tiree) await rendu(plateau, fVue(f), eVu(f, e))
        }
        await rendu(plateau, fVue(f), eVu(f, e), true)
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
  for (const m of [...Object.values(MOULES_OUVERTS), ...Object.values(MOULES_A_SECRET)]) {
    if (!PLATEAUX[m.cle]) soucis.push(`${m.cle} : pas de plateau`)
    await essayer(m, [...FICHES_OUVERTES, ...FICHES_A_SECRET].filter(f => f.moule === m.cle), PLATEAUX[m.cle])
  }
}

if (soucis.length) {
  console.error(`\n${soucis.length} souci(s) :\n- ${[...new Set(soucis)].slice(0, 60).join('\n- ')}`)
  process.exitCode = 1
} else dire('\nRien à redire.')
