// Le sarcophage caché : une sonde. Sous l'une des dalles d'une grille dort un
// sarcophage ; on touche une dalle, et le Sphinx dit à combien de pas on en est —
// de côté ou de haut en bas, jamais en biais. C'est « Mugwump », le cache-cache
// sur grille que Bob Albrecht publie en 1973 dans le journal de la People's
// Computer Company (et David Ahl dans BASIC Computer Games, 1978), où la
// distance se donnait à vol d'oiseau. Compter en pas change tout.
// Au dernier niveau, le Sphinx peut mentir une fois, d'un pas : le jeu des
// questions à un mensonge de Stanislaw Ulam (1976).
//
// La cachette et le mensonge prévu se tirent au départ d'une graine faite de la
// fiche et du tour, et ne vivent que dans l'état du serveur : le téléphone ne
// reçoit que les dalles touchées et les pas qu'on lui a dits (`voir`). Une dalle
// à zéro pas est la bonne : c'est ainsi que le plateau la reconnaît, sans rien
// savoir de plus.
import type { CoupDeSarcophage, SarcophageVu, SarcophageVue, ToucheDeSarcophage } from '../../../../shared/puits/secrets/sarcophage'
import { alea, entier, graineDe, parmi, type MouleASecret, type Niveau, type Verdict } from '../../../../shared/puits/socle'

export interface FicheDeSarcophage extends SarcophageVue {}
export interface EtatDeSarcophage {
  /** La dalle du sarcophage : elle ne quitte jamais le serveur. */
  cachette: number
  /** Quelle touche ment, et de combien — décidé d'avance, jamais montré. */
  mensonge: { au: number; de: number } | null
  touches: ToucheDeSarcophage[]
}

const pas = (f: FicheDeSarcophage, a: number, b: number) => Math.abs((a % f.large) - (b % f.large)) + Math.abs(Math.floor(a / f.large) - Math.floor(b / f.large))
const auPlusLoin = (f: FicheDeSarcophage, c: number) => Math.max(c % f.large, f.large - 1 - (c % f.large)) + Math.max(Math.floor(c / f.large), f.haut - 1 - Math.floor(c / f.large))

/* En combien de touches trouve-t-on à coup sûr ? Un minimax sur ce qu'on sait encore : `surs`, les dalles
   qu'aucune réponse ne contredit (s'il est là, le Sphinx n'a pas encore menti), et `doutes`, celles qu'une
   seule réponse contredit, d'un pas (s'il est là, son mensonge est fait). `peut` dit si k touches suffisent
   quoi qu'il réponde ; la dernière doit être la bonne dalle, où il ne peut pas mentir. Une dalle ne se
   touche qu'une fois, dans le calcul comme dans le jeu. */
const GARANTIS = new Map<string, number>()
type Part = [number[], number[]]
function garanti(f: FicheDeSarcophage): number {
  const cle = `${f.large}x${f.haut}${f.menteur ? 'm' : ''}`
  const connu = GARANTIS.get(cle)
  if (connu !== undefined) return connu
  const n = f.large * f.haut
  const vus = new Map<string, boolean>()
  const partage = (surs: number[], doutes: number[], c: number): Part[] => {
    const m = new Map<number, Part>()
    const range = (d: number, p: number, sur: boolean) => {
      let part = m.get(d)
      if (!part) m.set(d, (part = [[], []]))
      part[sur ? 0 : 1].push(p)
    }
    for (const p of surs) {
      if (p === c) continue
      const d = pas(f, p, c)
      range(d, p, true)
      if (f.menteur) {
        if (d > 1) range(d - 1, p, false)
        range(d + 1, p, false)
      }
    }
    for (const p of doutes) if (p !== c) range(pas(f, p, c), p, false)
    // La plus grosse part d'abord : c'est elle qui fait échouer une touche, autant le savoir tout de suite.
    return [...m.values()].sort((a, b) => b[0].length + b[1].length - a[0].length - a[1].length)
  }
  const peut = (surs: number[], doutes: number[], k: number, touchees: number[]): boolean => {
    const reste = surs.length + doutes.length
    if (reste <= 1) return reste <= k
    if (k < 2) return false
    const cleDuNoeud = `${surs}|${doutes}|${k}|${touchees}`
    const vu = vus.get(cleDuNoeud)
    if (vu !== undefined) return vu
    const essais: [number, number, Part[]][] = []
    for (let c = 0; c < n; c++) {
      if (touchees.includes(c)) continue
      const parts = partage(surs, doutes, c)
      const grosse = parts.length ? parts[0]![0].length + parts[0]![1].length : 0
      // Une touche qui n'écarte rien ne vaut pas d'être essayée ; à deux touches de la fin, il faut qu'elle sépare tout.
      if (grosse < reste && !(k === 2 && grosse > 1)) essais.push([grosse, c, parts])
    }
    essais.sort((a, b) => a[0] - b[0])
    const r = essais.some(([, c, parts]) => {
      const apres = [...touchees, c].sort((a, b) => a - b)
      return parts.every(([s, d]) => peut(s, d, k - 1, apres))
    })
    vus.set(cleDuNoeud, r)
    return r
  }
  const toutes = Array.from({ length: n }, (_, i) => i)
  let k = 1
  while (!peut(toutes, [], k, [])) k++
  GARANTIS.set(cle, k)
  return k
}

const NIVEAUX = [
  // Les deux premiers niveaux laissent une touche de trop : on y apprend le jeu avant d'y chercher la trouvaille.
  { large: 4, haut: 4, coupsMax: 4, menteur: false },
  { large: 5, haut: 5, coupsMax: 4, menteur: false },
  { large: 6, haut: 6, coupsMax: 3, menteur: false },
  { large: 7, haut: 7, coupsMax: 3, menteur: false },
  { large: 7, haut: 7, coupsMax: 5, menteur: true },
]
const EN_MOTS = ['', '', '', 'trois', 'quatre', 'cinq']
const SOURCE = '« Mugwump », cache-cache sur grille de Bob Albrecht (People’s Computer Company, 1973) — ici, on compte en pas'

export const sarcophage: MouleASecret<FicheDeSarcophage, EtatDeSarcophage, CoupDeSarcophage, SarcophageVue, SarcophageVu> = {
  cle: 'sarcophage',
  // Le nom court : en capitales sur une corde, « Le sarcophage caché » prenait trois lignes et se coupait en
  // « Le sarcophage… » (la revue du 29 novembre 2026). Le titre de l'énigme écrite le dit en entier.
  nom: 'Les sarcophages',
  socle: 'sonde',
  unite: ['touche', 'touches'],
  secrets: ['cachette', 'mensonge'],
  depart(f, tour) {
    const hasard = alea(graineDe(`${f.id}|${tour}`))
    const cachette = entier(hasard, 0, f.large * f.haut - 1)
    // Le mensonge se décide d'avance, à une touche tirée au sort : sur la dernière, il ne changerait rien — c'est sa façon de ne pas mentir.
    const mensonge = f.menteur ? { au: entier(hasard, 0, f.coupsMax - 1), de: parmi(hasard, [-1, 1]) } : null
    return { cachette, mensonge, touches: [] }
  },
  jauge: (f, e) => `${e.touches.length} sur ${f.coupsMax}`,
  // Les dalles qu'il reste à toucher.
  coups: (f, e) => Array.from({ length: f.large * f.haut }, (_, c) => c).filter(c => !e.touches.some(t => t.c === c)).map(c => ({ touche: c })),
  jouer(f, e, coup) {
    if (typeof coup !== 'object' || coup === null) return { refus: 'Touche une dalle de la grille.' }
    const c = (coup as { touche?: unknown }).touche
    if (typeof c !== 'number' || !Number.isInteger(c) || c < 0 || c >= f.large * f.haut) return { refus: 'Touche une dalle de la grille.' }
    if (e.touches.some(t => t.c === c)) return { refus: 'Tu as déjà touché cette dalle.' }
    const vrai = pas(f, c, e.cachette)
    let d = vrai
    if (e.mensonge && e.mensonge.au === e.touches.length && vrai) {
      // Un mensonge qui dirait « zéro », ou plus loin que la grille ne va, se dénoncerait tout seul.
      d = vrai + e.mensonge.de
      if (d < 1) d = vrai + 1
      if (d > auPlusLoin(f, c)) d = vrai > 1 ? vrai - 1 : vrai
    }
    return { etat: { ...e, touches: [...e.touches, { c, d }] } }
  },
  fini(f, e) {
    const derniere = e.touches[e.touches.length - 1]
    if (derniere && derniere.c === e.cachette) return { gagne: true }
    if (e.touches.length < f.coupsMax) return null
    return { perdu: `Il dormait rangée ${Math.floor(e.cachette / f.large) + 1}, colonne ${(e.cachette % f.large) + 1}. Je le cache ailleurs.` }
  },
  verifier(f): Verdict<CoupDeSarcophage> {
    const n = garanti(f)
    if (n > f.coupsMax) return { ok: false, note: `il faut ${n} touches pour être sûr, la fiche n’en donne que ${f.coupsMax}` }
    return { ok: true, coups: n, note: `trouvé à coup sûr${f.menteur ? ', même s’il ment' : ''} ; ${f.coupsMax} permises` }
  },
  vue(f) {
    return {
      id: f.id, moule: 'sarcophage', niveau: f.niveau, titre: f.titre, source: f.source, recit: f.recit, regle: f.regle,
      ...(f.tiree != null && { tiree: f.tiree }),
      large: f.large, haut: f.haut, menteur: f.menteur, coupsMax: f.coupsMax,
    }
  },
  voir(_f, e) {
    return { touches: e.touches.map(t => ({ c: t.c, d: t.d })) }
  },
  reveler(f, e) {
    const lignes = [`Il dormait rangée ${Math.floor(e.cachette / f.large) + 1}, colonne ${(e.cachette % f.large) + 1}.`]
    const t = e.mensonge ? e.touches[e.mensonge.au] : undefined
    if (t && t.d !== pas(f, t.c, e.cachette)) lignes.push(`Ma ${e.mensonge!.au + 1}ᵉ réponse mentait d’un pas.`)
    else if (f.menteur) lignes.push('Je n’ai pas menti, cette fois.')
    return lignes
  },
  // Rien à inventer que la grille : la cachette sort de la graine, et le minimax a dit une fois pour toutes ce que
  // chaque grille demande — `verifier` le reprouve à chaque fois.
  tirer(graine: number, niveau: Niveau): FicheDeSarcophage {
    const n = NIVEAUX[Math.min(4, Math.max(0, niveau - 1))]!
    const dalles = n.large * n.haut
    return {
      id: `sarcophage-${n.large}x${n.haut}${n.menteur ? 'm' : ''}-${n.coupsMax}-${graine}`, moule: 'sarcophage', niveau, tiree: true,
      titre: n.menteur ? 'Le sarcophage et le menteur' : `Le sarcophage sous ${dalles} dalles`,
      source: 'Tirée par le programme, sur le modèle de « Mugwump », cache-cache sur grille de Bob Albrecht (People’s Computer Company, 1973)'
        + (n.menteur ? ', et du jeu à un mensonge de Stanislaw Ulam (1976)' : ''),
      recit: [
        `Sous l’une de ces ${dalles} dalles dort un sarcophage.`,
        'Touche une dalle : je te dirai à combien de pas il se trouve, de dalle en dalle, jamais en biais.',
        n.menteur
          ? `Tu as ${EN_MOTS[n.coupsMax]} touches. Mais une fois, une seule, je pourrai te mentir d’un pas.`
          : `Tu as ${EN_MOTS[n.coupsMax]} touches : la dernière doit être la sienne.`,
      ],
      regle: n.menteur
        ? 'Des pas de côté ou de haut en bas. Une de mes réponses, au plus, est fausse d’un pas.'
        : 'Un pas va d’une dalle à sa voisine, de côté ou de haut en bas, jamais en biais.',
      large: n.large, haut: n.haut, menteur: n.menteur, coupsMax: n.coupsMax,
    }
  },
}

// Deux tirages gardés tels quels, pour l'atelier : le premier pardonne une touche, le second n'en laisse pas une.
export const SARCOPHAGE: readonly FicheDeSarcophage[] = [
  { ...sarcophage.tirer!(1978, 2), id: 'sarcophage-a', tiree: false, titre: 'Le sarcophage caché', source: SOURCE },
  { ...sarcophage.tirer!(1922, 4), id: 'sarcophage-b', tiree: false, titre: 'Le sarcophage sous le sable', source: SOURCE },
]
