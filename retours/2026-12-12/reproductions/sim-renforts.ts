// Jetable — ne vit pas dans le dépôt. Rejoue `server/scripts/calibrage-invasion.ts` (mêmes joueurs inventés, même
// pli : `etatDeLaSaison`, importé tel quel de `shared/invasion.ts`) et y ajoute les options A (renforts) et B
// (batailles) à mesurer. Sans option, il fait ce que fait le script du dépôt.
//
//   cd server && npx tsx <ce fichier> --joueurs 10 [--saisons 40] [--emprise 200,320,400,480,1200] [--facteur 1.3]
//     A1  --renfort 0.5            ceux qui mènent leurs trois assauts en mènent un quatrième, avec cette chance
//     A2  --releve 2,1             la réserve des assauts non menés la veille : `cap` par joueur, pris avec la chance `u`
//     A3  --achat 0.3,0.2          ceux qui mènent leurs trois en achètent un (p1) ou deux (p2)
//         --des 1                  le premier jour où A vaut
//     B   --bataille 1,0.8,3       une bataille tous les `periode` jours dès le jour `debut`, chaque venu la rejoint avec la chance `pB`
//         --cible 7,6,5,4,3        les bonnes réponses qu'elle demande par tête de la veille, anneau par anneau
//         --victoire double|percee:0.3|rien
//         --quota                  l'assaut de bataille se prend sur les trois du jour (pas en plus)
//     B3  --etendard 1,0.5,3       un étendard (+50 %, la règle de l'appel) tous les `periode` jours dès `debut` ; chaque assaut y va avec la chance `attrait`
//     --entre 0.8,1.8              les bornes de la recherche
//     --chercher                   le facteur d'emprise qui fait tomber le vaisseau une saison sur cinq
//     --pas 2                      ne relire la carte qu'un assaut sur `pas` (les gros serveurs)
import {
  ANNEAUX,
  ASSAUTS_PAR_JOUR,
  DEGATS,
  EMPRISE_PAR_ANNEAU,
  PALIERS_DU_BUTIN,
  TERRITOIRES,
  etatDeLaSaison,
  regleDeLAnneau,
  territoire,
  type Anneau,
  type AssautLu,
  type EmpriseDesAnneaux,
  type EtatDeLaSaison,
  type ReponseDeLAssaut,
} from '/home/user/FiestApp/shared/invasion'
import { TAUX_DU_CALIBRAGE, type Melange } from '/home/user/FiestApp/shared/sentiers'
import type { Niveau } from '/home/user/FiestApp/shared/campagne'
import { jourDe } from '/home/user/FiestApp/shared/jour'
import type { AppelLu } from '/home/user/FiestApp/shared/invasion'

const arg = (nom: string): string | null => {
  const i = process.argv.indexOf(`--${nom}`)
  return i >= 0 ? (process.argv[i + 1] ?? '') : null
}
const nombre = (nom: string, defaut: number) => (arg(nom) !== null ? Number(arg(nom)) : defaut)
const liste = (nom: string): number[] | null => (arg(nom) !== null ? arg(nom)!.split(',').map(Number) : null)

const JOUEURS_PAR_JOUR = nombre('joueurs', 10)
const VIVIER = Math.max(JOUEURS_PAR_JOUR, nombre('vivier', 25))
const JOURS = nombre('jours', 16)
const SAISONS = nombre('saisons', 40)
const PAS = Math.max(1, nombre('pas', 1))
const FACTEUR = nombre('facteur', 1)
const H = 3_600_000
const DEBUT = Date.UTC(2026, 11, 18, 23, 0)

const RENFORT = arg('renfort') !== null ? Number(arg('renfort')) : null
const RELEVE = liste('releve')
const ACHAT = liste('achat')
const DES = nombre('des', 1)
const BATAILLE = liste('bataille')
const CIBLE = liste('cible') ?? [7, 6, 5, 4, 3]
const VICTOIRE = arg('victoire') ?? 'double'
const SUR_LE_QUOTA = process.argv.includes('--quota')
const ETENDARD = liste('etendard')
/** La bataille « tenue » : pas d'assaut de plus — chaque assaut du jour la rejoint avec la chance `pB` —, ses dégâts attendent minuit, doublés si la jauge est pleine. */
const TENUE = process.argv.includes('--tenue')
/** Le bonus d'une bataille tenue gagnée, sur ses bonnes réponses : 2 d'office (`--bonus 1.5` pour l'essayer à la hauteur de l'appel). */
const BONUS = nombre('bonus', 2)

function emprises(): Record<Anneau, number> {
  const lus = liste('emprise')
  return Object.fromEntries(ANNEAUX.map((a, k) => [a, Math.max(10, Math.round((lus?.[k] ?? EMPRISE_PAR_ANNEAU[a]) * FACTEUR))])) as Record<Anneau, number>
}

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
  paliers: (number | null)[]
  assauts: number
  batailles: number
  gagnees: number
  /** Les batailles finies avant que tous leurs volontaires aient joué (le territoire est tombé). */
  ecourtees: number
  /** Les libérés à la fin de chaque jour. */
  parJour: number[]
}

/** Des assauts fictifs qui font tomber `degats` d'emprise sans jamais « réussir » (moins de sept bonnes réponses chacun). */
function coupDeLaVictoire(n: () => string, qui: string, cle: string, front: string, degats: number, le: number): AssautLu[] {
  const rendus: AssautLu[] = []
  let reste = Math.round(degats)
  let k = 0
  const pousser = (niveaux: Niveau[]) => {
    if (niveaux.length === 0) return
    const t = le + k++
    rendus.push({ id: n(), qui, territoire: cle, front, debut: t, reponses: niveaux.map(niveau => ({ le: t, juste: true, niveau })), breche: false, fin: t })
  }
  while (reste >= 30) {
    pousser(Array<Niveau>(6).fill('expert'))
    reste -= 30
  }
  pousser(Array<Niveau>(Math.floor(reste / 5)).fill('expert'))
  pousser(Array<Niveau>(reste % 5).fill('facile'))
  return rendus
}

function uneSaison(emprise: EmpriseDesAnneaux, graine: number): Issue {
  const r = hasard(graine)
  // Un second hasard pour les options : le vivier et les venus restent ceux du script du dépôt.
  const o = hasard(graine * 7919 + 13)
  const saison = { debut: DEBUT, fin: DEBUT + JOURS * 24 * H, emprise }
  const forces = Array.from({ length: VIVIER }, () => FORCES[Math.floor(r() * FORCES.length)])
  const assauts: AssautLu[] = []
  const appels: AppelLu[] = []
  let n = 0
  const id = () => `a${n++}`
  let reserve = 0
  let batailles = 0
  let gagnees = 0
  let ecourtees = 0
  const parJour: number[] = []
  let etatGarde: EtatDeLaSaison | null = null
  let depuis = 0
  const etatA = (t: number): EtatDeLaSaison => {
    if (!etatGarde || depuis >= PAS) {
      etatGarde = etatDeLaSaison(saison, assauts, appels, t)
      depuis = 0
    }
    depuis++
    return etatGarde
  }
  // Une lecture à part, qui ne sert pas au choix suivant : le prochain assaut relit la carte à son heure (la riposte de la nuit comprise).
  const frais = (t: number): EtatDeLaSaison => {
    depuis = PAS
    etatGarde = null
    return etatDeLaSaison(saison, assauts, appels, t)
  }

  for (let jour = 0; jour < JOURS; jour++) {
    const j = jour + 1
    const venus = [...forces.keys()].sort(() => r() - 0.5).slice(0, JOUEURS_PAR_JOUR)
    const combien = venus.map(() => (r() < 0.3 ? 1 : r() < 0.5 ? 2 : ASSAUTS_PAR_JOUR))
    const nonMenes = combien.reduce((s, c) => s + (ASSAUTS_PAR_JOUR - c), 0)

    // La bataille du jour : déclarée la veille, sur le front le plus tenu (deux fois sur trois) ou un front au hasard.
    let bataille: { cle: string; anneau: Anneau; cible: number; justes: number; bases: number; gagnee: boolean; qui: string } | null = null
    if (BATAILLE && j >= BATAILLE[2] && (j - BATAILLE[2]) % BATAILLE[0] === 0) {
      const etat = frais(DEBUT + jour * 24 * H + 1 * H)
      // Une bataille tenue ne se déclare que sur un territoire encore solide : plus de la moitié de son emprise.
      const fronts = [...etat.territoires.values()].filter(e => e.auFront && !e.libere && (!TENUE || e.emprise > e.max / 2))
      if (fronts.length > 0) {
        const plusTenu = [...fronts].sort((a, b) => b.emprise - a.emprise)[0]
        const choisi = o() < 1 / 3 ? fronts[Math.floor(o() * fronts.length)] : plusTenu
        const x = territoire(choisi.cle)!
        bataille = { cle: x.cle, anneau: x.anneau, cible: Math.max(1, Math.round(CIBLE[x.anneau - 1] * JOUEURS_PAR_JOUR)), justes: 0, bases: 0, gagnee: false, qui: `j${venus[0]}` }
        batailles++
      }
    }

    // L'étendard du jour : la règle de l'appel (+50 %), posé par un joueur sur le front le plus tenu ou au hasard.
    let etendard: string | null = null
    if (ETENDARD && j >= ETENDARD[2] && (j - ETENDARD[2]) % ETENDARD[0] === 0) {
      const etat = frais(DEBUT + jour * 24 * H + 1 * H)
      const fronts = [...etat.territoires.values()].filter(e => e.auFront && !e.libere)
      if (fronts.length > 0) {
        const plusTenu = [...fronts].sort((a, b) => b.emprise - a.emprise)[0]
        etendard = (o() < 1 / 3 ? fronts[Math.floor(o() * fronts.length)] : plusTenu).cle
        appels.push({ jour: jourDe(DEBUT + jour * 24 * H + 8 * H), territoire: etendard, general: `j${venus[0]}`, pose: DEBUT + jour * 24 * H })
        batailles++
      }
    }

    // La file du jour : les assauts de chacun, ses renforts (A), son assaut de bataille (B).
    const file: { p: number; bataille: boolean }[] = []
    let volontaires = 0
    let joues = 0
    venus.forEach((p, k) => {
      let c = combien[k]
      let enBataille = false
      if (bataille && !TENUE && o() < BATAILLE![1]) {
        enBataille = true
        volontaires++
        if (SUR_LE_QUOTA) c -= 1
      }
      if (c === ASSAUTS_PAR_JOUR && j >= DES) {
        if (RENFORT !== null && o() < RENFORT) c += 1
        if (ACHAT) {
          const u = o()
          c += u < ACHAT[1] ? 2 : u < ACHAT[1] + ACHAT[0] ? 1 : 0
        }
        if (RELEVE) {
          for (let i = 0; i < RELEVE[0] && reserve > 0; i++) {
            if (o() < RELEVE[1]) {
              c += 1
              reserve -= 1
            }
          }
        }
      }
      for (let i = 0; i < c; i++) file.push({ p, bataille: false })
      if (enBataille) file.push({ p, bataille: true })
    })
    reserve = nonMenes
    file.sort(() => r() - 0.5)
    const tenus: AssautLu[] = []

    file.forEach((item, k) => {
      const t = DEBUT + jour * 24 * H + 8 * H + (k * (14 * H)) / Math.max(1, file.length)
      const etat = etatA(t)
      const fronts = [...etat.territoires.values()].filter(e => e.auFront && !e.libere)
      if (fronts.length === 0) return
      const qui = `j${item.p}`
      let x
      const laRejoint = TENUE && bataille && !item.bataille && o() < BATAILLE![1] && fronts.some(e => e.cle === bataille!.cle)
      if (laRejoint) {
        x = territoire(bataille!.cle)!
        const minuit = DEBUT + (jour + 1) * 24 * H - 60_000 + tenus.length * 20
        const reponses: ReponseDeLAssaut[] = questionsDe(regleDeLAnneau(x.anneau).melange, r).map((niveau, i) => ({
          le: minuit + i,
          juste: r() < sigmoide(logit(TAUX_DU_CALIBRAGE[niveau]) + forces[item.p]),
          niveau,
        }))
        tenus.push({ id: id(), qui, territoire: x.cle, front: x.fronts[0], debut: minuit, reponses, breche: false, fin: minuit + 9 })
        bataille!.justes += reponses.filter(q => q.juste).length
        bataille!.bases += reponses.reduce((s, q) => s + (q.juste ? DEGATS[q.niveau] : 0), 0)
        return
      }
      if (item.bataille) {
        const e = etat.territoires.get(bataille!.cle)!
        // Le territoire est tombé : la bataille est finie, son assaut ne se joue plus.
        if (e.libere || !e.auFront) return
        x = territoire(bataille!.cle)!
      } else {
        const escouade = fronts.find(e => e.escouade && !e.escouade.reussis.includes(qui))
        const moinsTenu = [...fronts].sort((a, b) => a.emprise / a.max - b.emprise / b.max)[0]
        const cible = r() < 1 / 3 ? fronts[Math.floor(r() * fronts.length)] : (escouade ?? moinsTenu)
        const sousLEtendard = etendard && o() < ETENDARD![1] ? fronts.find(e => e.cle === etendard) : undefined
        x = territoire((sousLEtendard ?? cible).cle)!
      }
      const reponses: ReponseDeLAssaut[] = questionsDe(regleDeLAnneau(x.anneau).melange, r).map((niveau, i) => ({
        le: t + i * 20_000,
        juste: r() < sigmoide(logit(TAUX_DU_CALIBRAGE[niveau]) + forces[item.p]),
        niveau,
      }))
      const fin = reponses[reponses.length - 1].le
      assauts.push({ id: id(), qui, territoire: x.cle, front: x.fronts[0], debut: t, reponses, breche: false, fin })
      if (item.bataille && bataille) {
        joues++
        const base = reponses.reduce((s, q) => s + (q.juste ? DEGATS[q.niveau] : 0), 0)
        bataille.justes += reponses.filter(q => q.juste).length
        const avant = bataille.gagnee
        if (!avant && bataille.justes >= bataille.cible) {
          bataille.gagnee = true
          gagnees++
          const coup = VICTOIRE === 'double' ? bataille.bases + base : VICTOIRE.startsWith('percee:') ? Number(VICTOIRE.slice(7)) * emprise[bataille.anneau]! : 0
          assauts.push(...coupDeLaVictoire(id, bataille.qui, x.cle, x.fronts[0], coup, fin + 1000))
          depuis = PAS
        } else if (avant && VICTOIRE === 'double') {
          assauts.push(...coupDeLaVictoire(id, bataille.qui, x.cle, x.fronts[0], base, fin + 1000))
        }
        bataille.bases += base
      }
    })
    if (bataille && joues < volontaires) ecourtees++
    // Minuit : ce que la bataille tenait tombe d'un coup, doublé si sa jauge est pleine.
    if (TENUE && bataille) {
      const avant = frais(DEBUT + (jour + 1) * 24 * H - 120_000).territoires.get(bataille.cle)!
      if (avant.libere) ecourtees++
      assauts.push(...tenus)
      // Gagnée : la jauge pleine, par trois résistants différents au moins.
      if (bataille.justes >= bataille.cible && new Set(tenus.map(a => a.qui)).size >= 3) {
        gagnees++
        if (VICTOIRE === 'double') assauts.push(...coupDeLaVictoire(id, bataille.qui, bataille.cle, territoire(bataille.cle)!.fronts[0], bataille.bases * (BONUS - 1), DEBUT + (jour + 1) * 24 * H - 30_000))
      }
    }
    parJour.push(frais(DEBUT + (jour + 1) * 24 * H - 1).liberes)
  }
  const fin = etatDeLaSaison(saison, assauts, appels, saison.fin)
  return {
    liberes: fin.liberes,
    vaisseau: fin.vaisseauTombe,
    paliers: PALIERS_DU_BUTIN.map(p => {
      const b = fin.butin.find(x => x.objet === p.objet)
      return b ? Math.floor((b.le - DEBUT) / (24 * H)) + 1 : null
    }),
    assauts: assauts.length,
    batailles,
    gagnees,
    ecourtees,
    parJour,
  }
}

const mediane = (v: number[]) => {
  const t = [...v].sort((a, b) => a - b)
  return t.length ? t[Math.floor((t.length - 1) / 2)] : NaN
}
const moyenne = (v: number[]) => (v.length ? v.reduce((s, x) => s + x, 0) / v.length : NaN)

function juger(emprise: Record<Anneau, number>) {
  const issues = Array.from({ length: SAISONS }, (_, i) => uneSaison(emprise, 1000 + i))
  return { issues, vaisseau: issues.filter(i => i.vaisseau).length / issues.length }
}

function dire(emprise: Record<Anneau, number>, titre = '') {
  const { issues, vaisseau } = juger(emprise)
  const libs = issues.map(i => i.liberes)
  const options = [
    RENFORT !== null && `renfort ${RENFORT}`,
    RELEVE && `relève ${RELEVE.join(',')}`,
    ACHAT && `achat ${ACHAT.join(',')}`,
    (RENFORT !== null || RELEVE || ACHAT) && DES > 1 && `dès le jour ${DES}`,
    ETENDARD && `étendard tous les ${ETENDARD[0]} j dès le jour ${ETENDARD[2]}, ${ETENDARD[1] * 100} % des assauts le suivent`,
    BATAILLE && `bataille tous les ${BATAILLE[0]} j dès le jour ${BATAILLE[2]}, ${BATAILLE[1] * 100} % la rejoignent, cible ${CIBLE.join('/')} par tête, victoire ${VICTOIRE}${SUR_LE_QUOTA ? ', sur le quota' : ''}${TENUE ? `, bonus ×${BONUS}, tenue jusqu’à minuit (la part dite est celle des assauts du jour qui la rejoignent)` : ''}`,
  ].filter(Boolean)
  console.log(`\n${titre}Emprise ${ANNEAUX.map(a => emprise[a]).join(' / ')} — ${JOUEURS_PAR_JOUR} joueurs par jour parmi ${VIVIER}, ${JOURS} jours, ${SAISONS} saisons — ${options.length ? options.join(' ; ') : 'les règles actuelles'}`)
  console.log(`  assauts menés par jour : ${(moyenne(issues.map(i => i.assauts)) / JOURS).toFixed(1)} (coups de victoire compris)`)
  console.log(`  territoires libérés : médiane ${mediane(libs)}, de ${Math.min(...libs)} à ${Math.max(...libs)} sur ${TERRITOIRES.length - 1}`)
  PALIERS_DU_BUTIN.forEach((p, k) => {
    const jours = issues.map(i => i.paliers[k]).filter((j): j is number => j !== null)
    const part = Math.round((100 * jours.length) / issues.length)
    console.log(`  ${p.objet.padEnd(9)} (${p.liberes ?? 'vaisseau'}) : atteint ${part} % des saisons${jours.length ? `, jour médian ${mediane(jours)}, moyen ${moyenne(jours).toFixed(1)}` : ''}`)
  })
  console.log(`  le vaisseau-mère tombe ${Math.round(vaisseau * 100)} % des saisons`)
  console.log(`  libérés à la fin des jours 4, 7, 8, 10, 12 (médianes) : ${[4, 7, 8, 10, 12].map(j => mediane(issues.map(i => i.parJour[j - 1]))).join(', ')}`)
  if (BATAILLE || ETENDARD) {
    const b = issues.reduce((s, i) => s + i.batailles, 0)
    console.log(`  batailles : ${(b / issues.length).toFixed(1)} par saison, ${Math.round((100 * issues.reduce((s, i) => s + i.gagnees, 0)) / Math.max(1, b))} % gagnées, ${Math.round((100 * issues.reduce((s, i) => s + i.ecourtees, 0)) / Math.max(1, b))} % écourtées par la chute du territoire`)
  }
  return vaisseau
}

const base = emprises()
dire(base)

if (process.argv.includes('--chercher')) {
  const fois = (k: number) => Object.fromEntries(ANNEAUX.map(a => [a, Math.max(10, Math.round(base[a] * k))])) as Record<Anneau, number>
  let [bas, haut] = liste('entre') ?? [0.1, 6]
  const pasDeRecherche = nombre('finesse', 7)
  for (let pas = 0; pas < pasDeRecherche; pas++) {
    const k = (bas + haut) / 2
    const { vaisseau } = juger(fois(k))
    if (vaisseau > 0.2) bas = k
    else haut = k
  }
  const k = (bas + haut) / 2
  console.log(`\nPour un vaisseau tombé une saison sur cinq : l'emprise × ${k.toFixed(2)}`)
  dire(fois(k), '[réglée] ')
}
