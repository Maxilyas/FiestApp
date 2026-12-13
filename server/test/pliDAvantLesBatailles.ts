// Le pli de l'Invasion tel qu'il était avant la bataille du jour (`shared/invasion.ts` au 13 décembre 2026, l'appel du
// Général encore là, mais sans appel : la même chose que sans lui), gardé mot pour mot pour une seule épreuve —
// « une saison sans bataille se replie à l'identique » (`invasion-regles.test.ts`). Ne le corrige pas : c'est la
// référence. Seuls ses noms d'entrée changent — il ne s'exporte plus sous le nom du pli, et l'appel, parti, se dit
// vide ici, avec ses deux constantes recopiées.
import { jourAvant, jourDe } from '../../shared/jour'
import {
  ASSAUT_REUSSI,
  BASE,
  BRECHE,
  BRECHE_MS,
  DEGATS,
  ESCOUADE,
  ESCOUADE_COMPLETE,
  PALIERS_DU_BUTIN,
  RESISTANTS_DU_TIR_GROUPE,
  RIPOSTE,
  SEUIL_D_UN_ASSAUT,
  TERRITOIRES,
  TIR_GROUPE,
  VAISSEAU,
  VAISSEAU_A,
  empriseDe,
  territoire,
  voisinsDe,
  type AssautLu,
  type BrecheOuverte,
  type DetailDUnAssaut,
  type EscouadeOuverte,
  type EtatDUnTerritoire,
  type EtatDeLaSaison,
  type Liberation,
  type ObjetDuButin,
  type PartDUnResistant,
  type SaisonLue,
} from '../../shared/invasion'

const APPEL = 1.5
const APPELS_PAR_JOUR = 2
interface AppelLu {
  jour: string
  territoire: string
  general: string
  pose: number
}
type EvenementDeLaSaison = EtatDeLaSaison['evenements'][number] | { sorte: 'appel'; le: number; jour: string; territoire: string; qui: string }
/** Ce qu'il rendait : la carte d'aujourd'hui, sans les batailles, qu'il ne connaissait pas. */
export type EtatDAvant = Omit<EtatDeLaSaison, 'evenements' | 'batailles' | 'bataille'> & { evenements: readonly EvenementDeLaSaison[] }

interface Contribution {
  assaut: string
  qui: string
  territoire: string
  /** Le jour de Paris de la réponse : celui de son tir groupé. */
  jour: string
  base: number
  bonus: number
  reussi: number
}

const valeurDe = (c: Contribution) => c.base + c.bonus + c.reussi

interface JourDUnTerritoire {
  resistants: string[]
  groupe: boolean
  /** Ce qui y est tombé ce jour-là avant le tir groupé, assaut par assaut : il s'y ajoute après coup. */
  tombeAvant: Map<string, number>
}

interface EtatMutable {
  cle: string
  max: number
  emprise: number
  libere: Liberation | null
  par: string[]
  escouade: { debut: number; echeance: number; reussis: string[]; contributions: Contribution[] } | null
  touches: Set<string>
  toucheLe: number | null
  jours: Map<string, JourDUnTerritoire>
}

type DetailMutable = { -readonly [K in keyof DetailDUnAssaut]: DetailDUnAssaut[K] }

/**
 * La carte telle que la saison l'a faite à `maintenant` : un pli sur toutes
 * les réponses de ses assauts, dans l'ordre du temps. Une bonne réponse
 * retire son emprise à l'instant où elle est donnée — la barre baisse
 * pendant l'assaut —, sauf sur un bastion, où elle attend son escouade. Ce
 * qui tombe sur un territoire déjà libre se perd. Quelques milliers de
 * réponses par saison : le pli se refait entier quand quelque chose change.
 */
export function pliDAvantLesBatailles(saison: SaisonLue, assauts: readonly AssautLu[], maintenant: number): EtatDAvant {
  const appels: readonly AppelLu[] = []
  const fin = Math.min(maintenant, saison.fin)
  const etats = new Map<string, EtatMutable>()
  for (const x of TERRITOIRES) {
    const max = empriseDe(x, saison.emprise)
    etats.set(x.cle, { cle: x.cle, max, emprise: max, libere: null, par: [], escouade: null, touches: new Set(), toucheLe: null, jours: new Map() })
  }

  // Deux appels par jour au plus : les deux premiers posés.
  const appelsDuJour = new Map<string, Set<string>>()
  for (const a of [...appels].sort((p, q) => p.pose - q.pose)) {
    const s = appelsDuJour.get(a.jour) ?? new Set<string>()
    if (s.size < APPELS_PAR_JOUR) s.add(a.territoire)
    appelsDuJour.set(a.jour, s)
  }

  // Les réponses de tous, à la file : dans l'ordre du temps, puis de
  // l'assaut et de leur rang — deux réponses au même instant se rangent
  // toujours pareil.
  const pas: { le: number; assaut: AssautLu; rang: number }[] = []
  for (const a of assauts) {
    a.reponses.forEach((r, rang) => {
      if (r.le <= fin) pas.push({ le: r.le, assaut: a, rang })
    })
  }
  pas.sort((p, q) => p.le - q.le || (p.assaut.id < q.assaut.id ? -1 : p.assaut.id > q.assaut.id ? 1 : 0) || p.rang - q.rang)

  const breches: BrecheOuverte[] = []
  const butin: { objet: ObjetDuButin; le: number }[] = []
  const parAssaut = new Map<string, DetailMutable>()
  const assautsDe = new Map<string, number>()
  for (const a of assauts) if (a.debut <= fin) assautsDe.set(a.qui, (assautsDe.get(a.qui) ?? 0) + 1)
  const justesDe = new Map<string, number>()
  let liberes = 0
  let vaisseauTombe = false
  // Ce qui tombe revient à l'assaut qui l'a porté, et à son résistant : le tir groupé que le troisième fait tomber sur
  // les coups des deux premiers est à eux, pas à lui.
  const quiDe = new Map(assauts.map(a => [a.id, a.qui]))
  const reprisSur = new Map<string, Map<string, number>>()
  const evenements: EvenementDeLaSaison[] = []
  const coupsDe = new Map<string, number>()
  const brechesDe = new Map<string, number>()
  const escouadesDe = new Map<string, number>()
  const plus = (m: Map<string, number>, qui: string, n = 1) => m.set(qui, (m.get(qui) ?? 0) + n)

  const detail = (id: string): DetailMutable => {
    let d = parAssaut.get(id)
    if (!d) parAssaut.set(id, (d = { base: 0, bonus: 0, reussi: 0, tirGroupe: 0, enAttente: 0, tombe: 0 }))
    return d
  }

  const jourDu = (e: EtatMutable, jour: string): JourDUnTerritoire => {
    let j = e.jours.get(jour)
    if (!j) e.jours.set(jour, (j = { resistants: [], groupe: false, tombeAvant: new Map() }))
    return j
  }

  const auFront = (cle: string): boolean => {
    const e = etats.get(cle)
    if (!e || e.libere) return false
    if (cle === VAISSEAU) return liberes >= VAISSEAU_A
    return voisinsDe(cle).some(v => v === BASE.cle || !!etats.get(v)?.libere)
  }

  const liberer = (e: EtatMutable, qui: string, le: number) => {
    e.libere = { le, dernier: qui, par: [...e.par] }
    e.escouade = null
    if (e.cle === VAISSEAU) vaisseauTombe = true
    else liberes += 1
    evenements.push({ sorte: 'liberation', le, territoire: e.cle, qui, par: e.par.length })
    plus(coupsDe, qui)
    if (e.cle !== VAISSEAU && liberes === VAISSEAU_A) evenements.push({ sorte: 'vaisseau-ouvert', le })
    for (const p of PALIERS_DU_BUTIN) {
      if (butin.some(b => b.objet === p.objet)) continue
      if (p.liberes === null ? vaisseauTombe : liberes >= p.liberes) {
        butin.push({ objet: p.objet, le })
        evenements.push({ sorte: 'butin', le, objet: p.objet })
      }
    }
  }

  // L'emprise qu'on retire à un territoire encore envahi : à zéro, il tombe,
  // et le surplus se perd.
  const retirer = (e: EtatMutable, id: string, qui: string, valeur: number, le: number) => {
    if (e.libere || valeur <= 0) return
    const avant = e.emprise
    e.emprise = Math.max(0, e.emprise - valeur)
    detail(id).tombe += avant - e.emprise
    const sur = reprisSur.get(e.cle) ?? new Map<string, number>()
    reprisSur.set(e.cle, plus(sur, quiDe.get(id) ?? qui, avant - e.emprise))
    if (!e.par.includes(qui)) e.par.push(qui)
    if (e.emprise <= 0) liberer(e, qui, le)
  }

  // Ce qui tombe : le tir groupé du jour de la réponse s'y ajoute s'il est
  // déjà là ; sinon on le note, il s'ajoutera quand le troisième viendra.
  const tomber = (c: Contribution, le: number, enPlus = 0) => {
    const e = etats.get(c.territoire)!
    if (e.libere) return
    const d = detail(c.assaut)
    const jour = jourDu(e, c.jour)
    const valeur = valeurDe(c) + enPlus
    d.bonus += enPlus
    const groupe = jour.groupe ? valeur * (TIR_GROUPE - 1) : 0
    d.tirGroupe += groupe
    if (!jour.groupe) jour.tombeAvant.set(c.assaut, (jour.tombeAvant.get(c.assaut) ?? 0) + valeur)
    retirer(e, c.assaut, c.qui, valeur + groupe, le)
  }

  // Une escouade complète fait tomber ce qu'elle gardait, au bonus de
  // l'escouade — qui remplace un bonus plus faible, jamais un plus fort.
  const fairePasser = (e: EtatMutable, le: number, complete: boolean) => {
    const s = e.escouade
    if (!s) return
    e.escouade = null
    if (complete) {
      evenements.push({ sorte: 'escouade', le, territoire: e.cle, quis: [...s.reussis] })
      for (const qui of s.reussis) plus(escouadesDe, qui)
    }
    for (const c of s.contributions) {
      detail(c.assaut).enAttente -= valeurDe(c)
      const fort = 1 + c.bonus / c.base
      tomber(c, le, complete ? c.base * Math.max(0, ESCOUADE_COMPLETE - fort) : 0)
    }
  }

  // Une escouade échue fait tomber ce qu'elle gardait, sans son bonus.
  const echoir = (jusqua: number) => {
    for (const e of etats.values()) if (e.escouade && e.escouade.echeance <= jusqua) fairePasser(e, e.escouade.echeance, false)
  }

  // La riposte de la nuit qui suit `jour` : un front que personne n'a touché
  // ni ce jour-là ni la veille regagne une part de son emprise. La première
  // nuit de la saison n'a pas de veille : elle ne riposte pas.
  const riposter = (jour: string) => {
    if (jour <= jourDe(saison.debut)) return
    const veille = jourAvant(jour)
    for (const e of etats.values()) {
      if (!auFront(e.cle) || e.touches.has(jour) || e.touches.has(veille)) continue
      e.emprise = Math.min(e.max, e.emprise + e.max * RIPOSTE)
    }
  }

  let jourEnCours = jourDe(saison.debut)
  const passerLesNuits = (jusqua: number) => {
    const cible = jourDe(jusqua)
    while (jourEnCours < cible) {
      riposter(jourEnCours)
      jourEnCours = jourAvant(jourEnCours, -1)
    }
  }

  for (const p of pas) {
    echoir(p.le)
    passerLesNuits(p.le)
    const a = p.assaut
    const r = a.reponses[p.rang]
    const e = etats.get(a.territoire)
    const x = territoire(a.territoire)
    if (!e || !x) continue
    const jour = jourDe(r.le)
    e.touches.add(jour)
    e.toucheLe = r.le
    const duJour = jourDu(e, jour)

    if (!duJour.resistants.includes(a.qui)) {
      duJour.resistants.push(a.qui)
      // Le troisième résistant du jour : le tir groupé vaut pour tout ce qui
      // est déjà tombé ce jour-là ici, et pour ce qui suit.
      if (duJour.resistants.length === RESISTANTS_DU_TIR_GROUPE) {
        duJour.groupe = true
        for (const [id, tombe] of duJour.tombeAvant) {
          const extra = tombe * (TIR_GROUPE - 1)
          detail(id).tirGroupe += extra
          retirer(e, id, a.qui, extra, r.le)
        }
        duJour.tombeAvant.clear()
      }
    }

    // Réussi par un maître : sa brèche s'ouvre à la fin de son assaut, quelle
    // que soit sa dernière réponse.
    if (a.breche && a.fin !== null && p.rang === a.reponses.length - 1) {
      breches.push({ territoire: a.territoire, front: a.front, par: a.qui, depuis: a.fin, jusqua: a.fin + BRECHE_MS })
      evenements.push({ sorte: 'breche', le: a.fin, territoire: a.territoire, front: a.front, qui: a.qui })
      plus(brechesDe, a.qui)
    }

    if (!r.juste || !auFront(a.territoire)) continue
    const justes = (justesDe.get(a.id) ?? 0) + 1
    justesDe.set(a.id, justes)
    const base = DEGATS[r.niveau]
    const fort = bonusDuFront(a, r.le, jour, breches, appelsDuJour)
    const c: Contribution = { assaut: a.id, qui: a.qui, territoire: a.territoire, jour, base, bonus: base * (fort - 1), reussi: justes === SEUIL_D_UN_ASSAUT ? ASSAUT_REUSSI : 0 }
    const d = detail(a.id)
    d.base += c.base
    d.bonus += c.bonus
    d.reussi += c.reussi

    if (!x.bastion) {
      tomber(c, r.le)
      continue
    }
    // L'escouade : elle s'ouvre au premier coup, garde les dégâts, et tombe
    // quand trois résistants différents y ont réussi leur assaut.
    const s = e.escouade ?? (e.escouade = { debut: r.le, echeance: r.le + ESCOUADE.dureeMs, reussis: [], contributions: [] })
    s.contributions.push(c)
    d.enAttente += valeurDe(c)
    if (c.reussi && !s.reussis.includes(a.qui)) s.reussis.push(a.qui)
    if (s.reussis.length >= ESCOUADE.resistants) fairePasser(e, r.le, true)
  }
  echoir(fin)
  passerLesNuits(fin)

  const jourDeMaintenant = jourDe(fin)
  const territoires = new Map<string, EtatDUnTerritoire>()
  for (const e of etats.values()) {
    const s = e.escouade
    territoires.set(e.cle, {
      cle: e.cle,
      max: e.max,
      emprise: e.emprise,
      auFront: auFront(e.cle),
      libere: e.libere,
      escouade: s ? { debut: s.debut, echeance: s.echeance, reussis: [...s.reussis], enAttente: s.contributions.reduce((n, c) => n + valeurDe(c), 0) } : null,
      resistantsDuJour: [...(e.jours.get(jourDeMaintenant)?.resistants ?? [])],
      toucheLe: e.toucheLe,
    })
  }
  // Les appels qui valent — les deux premiers posés d'un jour —, à l'instant où le Général les a posés.
  for (const a of [...appels].sort((p, q) => p.pose - q.pose)) {
    if (a.pose <= fin && appelsDuJour.get(a.jour)?.has(a.territoire) && !evenements.some(e => e.sorte === 'appel' && e.jour === a.jour && e.territoire === a.territoire)) {
      evenements.push({ sorte: 'appel', le: a.pose, jour: a.jour, territoire: a.territoire, qui: a.general })
    }
  }
  // Le coup du jour : chaque jour, l'assaut fini qui a repris le plus — un seul, pour que la chronique dise les faits
  // d'armes sans se noyer dans les assauts. À égalité, le premier fini.
  const coupDuJour = new Map<string, { a: AssautLu; repris: number }>()
  for (const a of assauts) {
    if (a.fin === null || a.fin > fin) continue
    const repris = parAssaut.get(a.id)?.tombe ?? 0
    if (repris <= 0) continue
    const jour = jourDe(a.fin)
    const avant = coupDuJour.get(jour)
    if (!avant || repris > avant.repris || (repris === avant.repris && a.fin < avant.a.fin!)) coupDuJour.set(jour, { a, repris })
  }
  for (const [jour, { a, repris }] of coupDuJour) evenements.push({ sorte: 'coup-du-jour', le: a.fin!, jour, territoire: a.territoire, qui: a.qui, repris })
  evenements.sort((p, q) => p.le - q.le)

  // La part de chacun : ce qu'il a repris, partout, ses coups, ses brèches, ses escouades et ses jours.
  const parts = new Map<string, { repris: number; coups: number; breches: number; escouades: number; jours: Set<string>; assauts: number; territoires: string[] }>()
  const partDe = (qui: string) => {
    let p = parts.get(qui)
    if (!p) parts.set(qui, (p = { repris: 0, coups: 0, breches: 0, escouades: 0, jours: new Set(), assauts: 0, territoires: [] }))
    return p
  }
  for (const a of assauts) {
    if (a.debut > fin) continue
    const p = partDe(a.qui)
    p.assauts += 1
    p.jours.add(jourDe(a.debut))
  }
  for (const [cle, sur] of reprisSur) {
    for (const [qui, n] of sur) {
      const p = partDe(qui)
      p.repris += n
      if (n > 0 && !p.territoires.includes(cle)) p.territoires.push(cle)
    }
  }
  for (const [qui, n] of coupsDe) partDe(qui).coups = n
  for (const [qui, n] of brechesDe) partDe(qui).breches = n
  for (const [qui, n] of escouadesDe) partDe(qui).escouades = n

  return {
    territoires,
    liberes,
    vaisseauOuvert: liberes >= VAISSEAU_A,
    vaisseauTombe,
    breches: breches.filter(b => b.depuis <= fin && fin < b.jusqua),
    butin,
    assautsDe,
    parAssaut,
    parts: new Map([...parts].map(([qui, p]) => [qui, { ...p, jours: p.jours.size }])),
    reprisSur,
    evenements,
  }
}

/** Le plus fort bonus du front d'un assaut à cet instant : la brèche, l'appel du jour, ou rien. */
function bonusDuFront(a: AssautLu, le: number, jour: string, breches: readonly BrecheOuverte[], appels: ReadonlyMap<string, ReadonlySet<string>>): number {
  let fort = 1
  if (appels.get(jour)?.has(a.territoire)) fort = Math.max(fort, APPEL)
  if (breches.some(b => b.territoire === a.territoire && b.front === a.front && b.depuis <= le && le < b.jusqua)) fort = Math.max(fort, BRECHE)
  return fort
}

