// Le calibrage de l'Invasion (`shared/invasion.ts`) : jusqu'où une saison
// mène le serveur, à l'activité qu'on lui donne, et l'emprise des anneaux qui
// fait tomber le vaisseau-mère une saison sur cinq environ — « que libérer
// toute la Terre reste un exploit » (`retours/2026-12-06/l-invasion/`).
//
// Chaque saison se joue au hasard, assaut par assaut, et se juge par le vrai
// pli (`etatDeLaSaison`) : la carte qu'un joueur voit au moment d'attaquer
// est celle que la page lui montrerait. Les joueurs vont au front le moins
// tenu, rejoignent l'escouade d'un bastion où ils n'ont pas encore réussi, et
// s'égarent une fois sur trois — ils ne se concertent pas. Leur chance sur
// une question est celle du calibrage des sentiers (`TAUX_DU_CALIBRAGE`,
// décalée de leur force sur l'échelle logistique), leur force tirée parmi
// celles de `calibrage-sentiers.ts`. Ni brèche ni riposte
// délibérée : les bonus ne font que hâter ce que la carte dit ici.
//
// L'activité de novembre 2026 : 7 à 13 joueurs par jour en campagne
// (`retours/2026-11-08/`). Au QG, la page de l'Invasion dit chaque jour
// combien sont venus : à relancer avec ce chiffre pour régler l'emprise des
// anneaux que le front n'a pas encore atteints.
//
//   npx tsx scripts/calibrage-invasion.ts [--joueurs 10] [--vivier 25] [--jours 16]
//                                         [--saisons 40] [--emprise 250,400,500,600,1500] [--chercher]
//                                         [--renfort 0.5]
//                                         [--batailles] [--part 0.5] [--front 0.5] [--objectif 13,10,7,5.5,3.5]
//                                         [--bonus 2]
//                                         [--reglage 4]
//
// `--renfort` : la part de ceux qui mènent leurs trois assauts qui gagnent
// aussi leur renfort (`ASSAUTS_DE_RENFORT`, le 12 décembre 2026). Les
// assauts achetés n'y sont pas : personne ne sait combien en achèteront.
//
// `--batailles` (le 13 décembre 2026) : une bataille chaque jour dès le
// premier, son lieu par la règle du pli (le bastion du front le plus tenu,
// sinon le territoire qui garde le plus d'emprise). `--part` : la part des
// assauts du jour qui la rejoignent — pris sur ceux du jour, jamais en plus ;
// `--front` : parmi eux, la part jouée sur le front de la bataille, au mélange
// facile à moyen, les autres sur un front de l'anneau ; `--objectif` :
// l'objectif par tête de chaque anneau (`OBJECTIF_PAR_TETE` d'office) ;
// `--bonus` : ce qu'une bataille gagnée multiplie (`BATAILLE` d'office). Le
// tableau dit en plus la part des batailles gagnées.
import {
  ANNEAUX,
  ASSAUTS_DE_RENFORT,
  ASSAUTS_PAR_JOUR,
  BATAILLE,
  EMPRISE_PAR_ANNEAU,
  MELANGE_DE_LA_BATAILLE,
  OBJECTIF_PAR_TETE,
  PALIERS_DU_BUTIN,
  TERRITOIRES,
  VAISSEAU,
  etatDeLaSaison,
  lectureDeLaSaison,
  regleDeLAnneau,
  territoire,
  type Anneau,
  type AssautLu,
  type BatailleLue,
  type EmpriseDesAnneaux,
  type ReponseDeLAssaut,
} from '../../shared/invasion'
import { TAUX_DU_CALIBRAGE, type Melange } from '../../shared/sentiers'
import type { Niveau } from '../../shared/campagne'
import { jourDe } from '../../shared/jour'

function option(nom: string, defaut: number): number {
  const i = process.argv.indexOf(`--${nom}`)
  return i >= 0 ? Number(process.argv[i + 1]) : defaut
}
function emprises(): Record<Anneau, number> {
  const i = process.argv.indexOf('--emprise')
  if (i < 0) return { ...EMPRISE_PAR_ANNEAU }
  const lus = process.argv[i + 1].split(',').map(Number)
  return Object.fromEntries(ANNEAUX.map((a, k) => [a, lus[k] ?? EMPRISE_PAR_ANNEAU[a]])) as Record<Anneau, number>
}

const JOUEURS_PAR_JOUR = option('joueurs', 10)
const VIVIER = Math.max(JOUEURS_PAR_JOUR, option('vivier', 25))
const JOURS = option('jours', 16)
const SAISONS = option('saisons', 40)
/** La part de ceux qui mènent leurs trois assauts qui gagnent leur renfort ce jour-là (la conception, A1 : 0,5, « la moitié »). */
const RENFORT = option('renfort', 0)
/** Une bataille chaque jour (`--batailles`), la part des assauts du jour qui la rejoignent, et celle de son front parmi eux. */
const BATAILLES = process.argv.includes('--batailles')
const PART = option('part', 0.5)
const BONUS = option('bonus', BATAILLE)
const FRONT = option('front', 0.5)
const OBJECTIF: Record<Anneau, number> = (() => {
  const i = process.argv.indexOf('--objectif')
  if (i < 0) return { ...OBJECTIF_PAR_TETE }
  const lus = process.argv[i + 1].split(',').map(Number)
  return Object.fromEntries(ANNEAUX.map((a, k) => [a, lus[k] ?? OBJECTIF_PAR_TETE[a]])) as Record<Anneau, number>
})()
/**
 * `--reglage J` (le 13 décembre 2026) : au matin du jour J, le réglage que le QG proposerait (`lectureDeLaSaison`) est
 * appliqué, comme l'administrateur le confirmerait — l'emprise des anneaux que le front n'a pas atteints, pour le reste
 * de la saison. Le tableau dit en plus les facteurs proposés. `--chaque-matin` : appliqué de même chaque matin à partir
 * de ce jour-là, comme un administrateur qui confirmerait à chaque visite — la visée ne se compte pas de l'emprise du
 * jour, et la saison doit finir comme réglée une fois.
 */
const REGLAGE = option('reglage', 0)
const CHAQUE_MATIN = process.argv.includes('--chaque-matin')
const H = 3_600_000
const DEBUT = Date.UTC(2026, 11, 18, 23, 0)

// Un hasard qui se rejoue : la même graine, la même saison.
function hasard(graine: number) {
  let a = graine >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const logit = (p: number) => Math.log(p / (1 - p))
const sigmoide = (x: number) => 1 / (1 + Math.exp(-x))
/** Les forces de `calibrage-sentiers.ts`, du joueur moyen à l'érudit. */
const FORCES = [0, 0.5, 1, 1.5, 2, 2.5]

function questionsDe(m: Melange, r: () => number): Niveau[] {
  const q = (Object.entries(m) as [Niveau, number][]).flatMap(([niveau, n]) => Array<Niveau>(n).fill(niveau))
  for (let i = q.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1))
    ;[q[i], q[j]] = [q[j], q[i]]
  }
  return q
}

interface Issue {
  liberes: number
  vaisseau: boolean
  /** Le jour (1 = le premier) où chaque palier du butin est tombé, ou null. */
  paliers: (number | null)[]
  /** Les batailles livrées et gagnées (`--batailles`). */
  batailles: { livrees: number; gagnees: number }
  /** Le premier facteur proposé à partir du matin du jour `--reglage`, et appliqué ; null : rien de proposé. */
  facteur: number | null
  /** Combien de réglages ont été appliqués dans la saison (`--chaque-matin` : plus d'un si la lecture change d'avis). */
  reglages: number
  /** La reprise par jour lue ce matin-là (`LectureDeLaSaison.parJour`). */
  parJour: number | null
}

function uneSaison(emprise: Record<Anneau, number>, graine: number): Issue {
  const r = hasard(graine)
  const saison = { debut: DEBUT, fin: DEBUT + JOURS * 24 * H, emprise: { ...emprise } }
  let facteur: number | null = null
  let reglages = 0
  let parJour: number | null = null
  const forces = Array.from({ length: VIVIER }, () => FORCES[Math.floor(r() * FORCES.length)])
  const assauts: AssautLu[] = []
  // Une bataille chaque jour, son thème sans importance ici : seul son mélange compte, et son lieu, que le pli fixe.
  const batailles: BatailleLue[] = BATAILLES
    ? Array.from({ length: JOURS }, (_, j) => ({ jour: jourDe(DEBUT + j * 24 * H + 12 * H), sujet: `theme-${j}`, general: null, voix: 1, objectif: OBJECTIF, bonus: BONUS, territoire: null }))
    : []
  let n = 0
  for (let jour = 0; jour < JOURS; jour++) {
    if (REGLAGE > 0 && (jour === REGLAGE - 1 || (CHAQUE_MATIN && jour >= REGLAGE))) {
      const matin = DEBUT + jour * 24 * H + 7 * H
      const lecture = lectureDeLaSaison(saison, etatDeLaSaison(saison, assauts, matin, batailles), matin)
      if (jour === REGLAGE - 1) parJour = lecture.parJour
      if (lecture.proposition && !process.argv.includes('--lire')) {
        facteur ??= lecture.proposition.facteur
        reglages += 1
        saison.emprise = { ...lecture.proposition.emprise }
      }
    }
    // Qui vient ce jour-là, et combien d'assauts chacun mène : un, deux, ou les trois.
    const venus = [...forces.keys()].sort(() => r() - 0.5).slice(0, JOUEURS_PAR_JOUR)
    // `--renfort q` : la part de ceux qui mènent leurs trois qui gagnent aussi leur renfort. Le hasard n'est tiré que
    // pour elle : sans l'option, la saison se rejoue au tirage près d'avant le renfort.
    const combien = (): number => {
      const n = r() < 0.3 ? 1 : r() < 0.5 ? 2 : ASSAUTS_PAR_JOUR
      return n === ASSAUTS_PAR_JOUR && RENFORT > 0 && r() < RENFORT ? n + ASSAUTS_DE_RENFORT : n
    }
    const file: number[] = venus.flatMap(p => Array<number>(combien()).fill(p))
    file.sort(() => r() - 0.5)
    file.forEach((p, k) => {
      const t = DEBUT + jour * 24 * H + 8 * H + k * (14 * H) / Math.max(1, file.length)
      const etat = etatDeLaSaison(saison, assauts, t, batailles)
      const lieu = etat.bataille?.territoire ?? null
      // Ceux qui ne rejoignent pas la bataille vont ailleurs, comme sans elle ; ceux qui la rejoignent jouent son front ou
      // un front de l'anneau. Sans `--batailles`, le hasard se tire comme avant elles : la saison se rejoue au tirage près.
      const rejoint = !!lieu && r() < PART
      const fronts = [...etat.territoires.values()].filter(e => e.auFront && !e.libere && (rejoint || e.cle !== lieu))
      if (fronts.length === 0) return
      const qui = `j${p}`
      const escouade = fronts.find(e => e.escouade && !e.escouade.reussis.includes(qui))
      const moinsTenu = [...fronts].sort((a, b) => a.emprise / a.max - b.emprise / b.max)[0]
      const cible = rejoint ? etat.territoires.get(lieu)! : r() < 1 / 3 ? fronts[Math.floor(r() * fronts.length)] : (escouade ?? moinsTenu)
      const x = territoire(cible.cle)!
      const melange = rejoint && r() < FRONT ? MELANGE_DE_LA_BATAILLE : regleDeLAnneau(x.anneau).melange
      const reponses: ReponseDeLAssaut[] = questionsDe(melange, r).map((niveau, i) => ({
        le: t + i * 20_000,
        juste: r() < sigmoide(logit(TAUX_DU_CALIBRAGE[niveau]) + forces[p]),
        niveau,
      }))
      assauts.push({ id: `a${n++}`, qui, territoire: x.cle, front: x.fronts[0], debut: t, reponses, breche: false, fin: reponses[reponses.length - 1].le })
    })
  }
  const fin = etatDeLaSaison(saison, assauts, saison.fin, batailles)
  const livrees = fin.batailles.filter(b => b.issue === 'gagnee' || b.issue === 'tenue')
  return {
    liberes: fin.liberes,
    vaisseau: fin.vaisseauTombe,
    paliers: PALIERS_DU_BUTIN.map(p => {
      const b = fin.butin.find(x => x.objet === p.objet)
      return b ? Math.floor((b.le - DEBUT) / (24 * H)) + 1 : null
    }),
    batailles: { livrees: livrees.length, gagnees: livrees.filter(b => b.issue === 'gagnee').length },
    facteur,
    reglages,
    parJour,
  }
}

const mediane = (v: number[]) => {
  const t = [...v].sort((a, b) => a - b)
  return t.length ? t[Math.floor((t.length - 1) / 2)] : NaN
}

function juger(emprise: Record<Anneau, number>) {
  const issues = Array.from({ length: SAISONS }, (_, i) => uneSaison(emprise, 1000 + i))
  const vaisseau = issues.filter(i => i.vaisseau).length / issues.length
  return { issues, vaisseau }
}

function dire(emprise: Record<Anneau, number>) {
  const { issues, vaisseau } = juger(emprise)
  const libs = issues.map(i => i.liberes)
  console.log(
    `\nEmprise ${ANNEAUX.map(a => emprise[a]).join(' / ')} — ${JOUEURS_PAR_JOUR} joueurs par jour parmi ${VIVIER}, ${JOURS} jours, ${SAISONS} saisons` +
      (RENFORT > 0 ? `, renfort pour ${Math.round(RENFORT * 100)} % de ceux qui mènent leurs trois` : '') +
      (BATAILLES ? `, une bataille par jour : ${Math.round(PART * 100)} % des assauts la rejoignent, ${Math.round(FRONT * 100)} % d'entre eux sur son front, objectif ${ANNEAUX.map(a => OBJECTIF[a]).join(' / ')} par tête, ×${BONUS} gagnée` : ''),
  )
  if (BATAILLES) {
    const livrees = issues.reduce((n, i) => n + i.batailles.livrees, 0)
    const gagnees = issues.reduce((n, i) => n + i.batailles.gagnees, 0)
    console.log(`  batailles gagnées : ${livrees ? Math.round((100 * gagnees) / livrees) : 0} % (${gagnees} sur ${livrees})`)
  }
  console.log(`  territoires libérés : médiane ${mediane(libs)}, de ${Math.min(...libs)} à ${Math.max(...libs)} sur ${TERRITOIRES.length - 1}`)
  PALIERS_DU_BUTIN.forEach((p, k) => {
    const jours = issues.map(i => i.paliers[k]).filter((j): j is number => j !== null)
    const part = Math.round((100 * jours.length) / issues.length)
    console.log(`  ${p.objet.padEnd(9)} (${p.liberes ?? 'vaisseau'}) : atteint ${part} % des saisons${jours.length ? `, vers le jour ${mediane(jours)}` : ''}`)
  })
  console.log(`  le vaisseau-mère tombe ${Math.round(vaisseau * 100)} % des saisons`)
  if (REGLAGE > 0) {
    const proposes = issues.map(i => i.facteur).filter((f): f is number => f !== null).sort((a, b) => a - b)
    const rythmes = issues.map(i => i.parJour).filter((f): f is number => f !== null)
    console.log(`  réglage au matin du jour ${REGLAGE} : proposé ${proposes.length} saisons sur ${issues.length}${proposes.length ? `, facteur de ${proposes[0]} à ${proposes[proposes.length - 1]}, médiane ${mediane(proposes)}` : ''} ; reprise par jour lue : médiane ${mediane(rythmes)}, de ${Math.min(...rythmes)} à ${Math.max(...rythmes)}${process.argv.includes('--lire') ? ' (lue seulement, `--lire`)' : ''}`)
    if (CHAQUE_MATIN) console.log(`  appliqué chaque matin à partir du jour ${REGLAGE} : ${issues.filter(i => i.reglages > 1).length} saisons sur ${issues.length} réglées plus d’une fois`)
  }
  return vaisseau
}

const base = emprises()
dire(base)

// `--chercher` : le facteur qui, appliqué à toute l'emprise, fait tomber le vaisseau une saison sur cinq.
if (process.argv.includes('--chercher')) {
  const fois = (k: number) => Object.fromEntries(ANNEAUX.map(a => [a, Math.max(10, Math.round(base[a] * k))])) as Record<Anneau, number>
  let bas = 0.1
  let haut = 3
  for (let pas = 0; pas < 8; pas++) {
    const k = (bas + haut) / 2
    const { vaisseau } = juger(fois(k))
    if (vaisseau > 0.2) bas = k
    else haut = k
  }
  const k = (bas + haut) / 2
  console.log(`\nPour un vaisseau tombé une saison sur cinq : l'emprise × ${k.toFixed(2)}`)
  dire(fois(k))
}
void VAISSEAU
