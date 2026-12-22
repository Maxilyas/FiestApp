// Les écrans de l'Invasion (`client/src/views/Invasion.tsx`), photographiés au
// téléphone (360 × 640) sur un serveur jetable, l'horloge à la main : une
// saison programmée au QG, jouée la veille par des figurants — trois
// territoires libérés, une escouade de Russie à deux sur trois, la brèche
// de Ben —, puis le lendemain de Léa : la carte, un territoire à brèche
// (les Pays-Bas, deux fronts), le bastion, un territoire où le tir groupé est
// à portée, un assaut — une bonne réponse, une fausse —, sa fin, l'escouade
// qu'elle complète et la Russie libérée, la carte d'après, la chronique et les
// héros, le renfort et l'assaut acheté (les pions du jour, l'achat sur la
// fiche, sa confirmation, le solde court) ; puis la bataille du jour (le
// 13 décembre 2026) et sa charge (le 14) : le vote de la veille et sa feuille,
// le tableau de bord le jour de la bataille — la pastille de la charge à mener,
// « Mener la charge » une fois les assauts faits, « Reprendre la charge » —, la
// fiche de son bastion — la charge à mener, puis menée, trois fronts serrés,
// une brèche, l'achat —, la charge, ses vies et sa fin, la liste des fronts,
// la chronique du lendemain, la charge d'hier qui ne se reprend pas ;
// l'épingle de l'accueil et son point d'or, le QG, la plaque de la saison close. À
// chaque photo, ce qui élargit la page et de combien elle défile. Le client
// construit d'abord
// (`npm run build -w client`).
//
//   npx tsx scripts/rendu-invasion.ts [dossier] [ivoire]
import { createRequire } from 'node:module'
import { spawnSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import path from 'node:path'
import Database from 'better-sqlite3'
import { connexionAnimateur, demarrer, ecrire, inscrireProfil } from '../test/banc'
import { CampagneStore } from '../src/core/campagne'
import { BaseDeLaCampagne, lireQuestionDeLaBase } from '../src/core/baseCampagne'
import { SOUS_THEMES } from '../../shared/etiquettes'
import { CANDIDATS_DE_LA_SURPRISE, OBJECTIF_PAR_TETE, type AssautVu, type ReponseDAssautALaCarte } from '../../shared/invasion'
import { RANG_DES_TROIS } from '../../shared/missions'

const sortie = path.resolve(process.argv[2] ?? '../export/invasion')
const ivoire = process.argv.includes('ivoire')
mkdirSync(sortie, { recursive: true })

function chargerPlaywright(): any {
  const globale = spawnSync('npm', ['root', '-g'], { encoding: 'utf8' }).stdout.trim()
  return createRequire(path.join(globale, 'rendu.js'))('playwright')
}
const { chromium } = chargerPlaywright()

const H = 3_600_000
/** La fiche d'un bastion : les 380 px des autres, et la ligne de son escouade (le 22 décembre 2026). Elle ne défile toujours pas. */
const BASTION_AU_PLUS = 410
/** Les tailles de téléphone où l'accueil tient sur un écran (`rendu-accueil.ts`) : l'épingle s'y mesure à chacune. */
const TAILLES_DE_L_ACCUEIL = [
  [360, 640],
  [360, 740],
  [390, 844],
  [412, 915],
] as const
// Le vendredi 18 décembre 2026 à midi, heure de Paris : la veille de la saison de Noël.
const VEILLE = Date.UTC(2026, 11, 18, 11, 0)
/** Le jour `n` de la saison (1 = le 19 décembre), à `h` heures de Paris. */
const a = (n: number, h: number) => Date.UTC(2026, 11, 18, 23, 0) + (n - 1) * 24 * H + h * H

/**
 * Quarante questions par pays des premiers anneaux, étiquetées comme la base livrée ; soixante pour la Chine, de moyennes
 * à expertes — un anneau 4 ; et soixante-douze pour quatre thèmes de bataille (vingt-quatre faciles, vingt-quatre
 * moyennes, douze difficiles, douze expertes : de quoi tenir l'échelle de la charge et la réserve d'une bataille) — « Le
 * sapin, la crèche et les marchés », le plus long nom de front. Ceux-là hors de la Géographie : les assauts de la veille
 * y mesurent la famille des 3, qui passeraient faciles.
 */
function baseDeLInvasion(): BaseDeLaCampagne {
  const sujets: [string, number, (i: number) => number][] = [
    ...['irlande', 'royaume-uni', 'espagne', 'pays-bas', 'italie', 'pays-nordiques', 'russie', 'portugal', 'grece', 'allemagne'].map((cle): [string, number, (i: number) => number] => [cle, 40, i => [1, 2, 3][i % 3]]),
    ['chine', 60, i => [3, 4, 5][i % 3]],
    ['noel-decors', 72, i => [1, 1, 3, 3, 4, 5][i % 6]],
    ['asterix', 72, i => [1, 1, 3, 3, 4, 5][i % 6]],
    ['harry-potter', 72, i => [1, 1, 3, 3, 4, 5][i % 6]],
    // Celui de la bataille tirée au sort du deuxième jour, que personne n'a votée.
    ['disney', 72, i => [1, 1, 3, 3, 4, 5][i % 6]],
  ]
  const horsDeLaGeographie = new Set(['noel-decors', 'asterix', 'harry-potter', 'disney'])
  const questions = sujets.flatMap(([cle, combien, difficulte], p) =>
    Array.from({ length: combien }, (_, i) => {
      const n = p * 100 + i
      // Les thèmes de bataille répondent en lettres : une réponse à chiffres se mesure avec les nombres, toutes catégories
      // ensemble (`formeDeReponse`), et les assauts de la veille, justes, en feraient des faciles.
      const marque = horsDeLaGeographie.has(cle) ? [...String(n)].map(c => 'abcdefghij'[Number(c)]).join('') : String(n)
      const autres = ['A', 'B', 'C', 'D', 'E', 'F'].map(l => `Autre réponse ${l}${marque}`)
      const lu = lireQuestionDeLaBase({
        id: `inv${String(n).padStart(5, '0')}`,
        texte: `Question d’essai ${n} sur ce pays : quelle est la bonne réponse parmi les quatre ?`,
        reponses: [`Bonne réponse ${marque}`, ...autres.slice(0, 3)],
        bonne: 0,
        anecdote: i % 2 === 0 ? `Une anecdote d’essai, assez longue pour passer sur deux lignes au téléphone (${n}).` : null,
        categorie: horsDeLaGeographie.has(cle) ? 'Culture générale' : 'Géographie',
        sousTheme: SOUS_THEMES[horsDeLaGeographie.has(cle) ? 'Culture générale' : 'Géographie'][0].cle,
        etiquettes: [cle],
        difficulte: difficulte(i),
        ageMin: 10,
        date: null,
        entites: [],
        portee: 'monde',
        valeur: null,
        leurres: autres,
        dureeDeVie: 'stable',
        explication: '',
        source: null,
        confiance: 3,
        aRelire: [],
      })
      if ('refus' in lu) throw new Error(`baseDeLInvasion : ${lu.refus}`)
      return lu.question
    }),
  )
  return new BaseDeLaCampagne(questions)
}

const horloge = { t: VEILLE }
// La brèche d'un assaut réussi est un tirage : tu, il ne tombe que là où le rendu le demande.
CampagneStore.tirageDeBreche = () => false
// L'horloge avance d'une milliseconde à chaque lecture : figée, toutes les réponses tomberaient au même instant, et
// la carte les départagerait par l'identifiant de leur assaut, pas par l'ordre où elles ont été données.
const banc = await demarrer({ baseDeLaCampagne: baseDeLInvasion(), horlogeDuJour: () => ++horloge.t })
const navigateur = await chromium.launch({ headless: true })

async function poster<T>(chemin: string, corps: unknown, cookie: string): Promise<T> {
  const r = await ecrire(banc.url, chemin, corps, cookie)
  const lu = (await r.json()) as T
  if (r.status !== 200) throw new Error(`${chemin} : ${JSON.stringify(lu)}`)
  return lu
}

/** L'identifiant d'un profil, lu dans la base. */
function idDe(login: string): string {
  const db = new Database(banc.quizDbUrl.replace(/^file:/, ''))
  try {
    return String((db.prepare('SELECT id FROM profiles WHERE login = ?').get(login) as { id: string }).id)
  } finally {
    db.close()
  }
}

/** Un assaut joué par ses routes jusqu'au bout, juste partout sauf aux questions de `fautes`. */
async function assaut(cookie: string, territoire: string, front: string, fautes: number[] = []): Promise<ReponseDAssautALaCarte> {
  return jusquAuBout(cookie, await poster<AssautVu>('/api/campagne/invasion/assaut', { territoire, front }, cookie), fautes)
}

/**
 * Une charge (le 14 décembre 2026), jouée par ses routes : juste partout sauf aux questions de `fautes` — la troisième la
 * finit —, ou laissée après `laissee` réponses.
 */
async function charge(cookie: string, territoire: string, fautes: number[] = [], laissee = Infinity): Promise<ReponseDAssautALaCarte | null> {
  return jusquAuBout(cookie, await poster<AssautVu>('/api/campagne/invasion/charge', { territoire }, cookie), fautes, laissee)
}

async function jusquAuBout(cookie: string, depart: AssautVu, fautes: number[], laissee = Infinity): Promise<ReponseDAssautALaCarte> {
  let a = depart
  let derniere: ReponseDAssautALaCarte | null = null
  for (let n = 0; !a.finie && n < laissee; n++) {
    const q = a.question!
    const juste = q.reponses.findIndex(r => r.startsWith('Bonne'))
    const choix = fautes.includes(q.index) ? (juste + 1) % q.reponses.length : juste
    derniere = await poster<ReponseDAssautALaCarte>(`/api/campagne/invasion/assaut/${a.id}/reponse`, { index: q.index, choix }, cookie)
    a = derniere.assaut
  }
  return derniere!
}

try {
  const admin = await connexionAnimateur(banc.url)
  const lea = await inscrireProfil(banc.url, 'lea', 'Léa', '🦊')
  const ben = await inscrireProfil(banc.url, 'ben', 'Ben', '🐻')
  const nina = await inscrireProfil(banc.url, 'nina', 'Nina', '🐼')
  const figurants: string[] = []
  const avatars = ['🐸', '🦁', '🐯', '🐨', '🐙', '🦉', '🐢', '🦄', '🐝', '🦋', '🐬', '🐞', '🐰', '🐶', '🐱', '🐵']
  const prenoms = ['Inès', 'Malik', 'Paul', 'Zoé', 'Hugo', 'Camille', 'Noé', 'Jade', 'Tom', 'Sacha', 'Lina', 'Yanis', 'Rose', 'Léon', 'Mia', 'Adam']
  for (let i = 0; i < prenoms.length; i++) figurants.push(await inscrireProfil(banc.url, `fig${i}`, prenoms[i], avatars[i]))
  if (ivoire) for (const c of [lea, ben]) await ecrire(banc.url, '/api/joueur/moi', { theme: 'ivoire' }, c, 'PUT')

  const contexte = async (cookie: string) => {
    const ctx = await navigateur.newContext({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 2 })
    const [nom, valeur] = cookie.split('=')
    await ctx.addCookies([{ name: nom, value: valeur, url: banc.url }])
    const page = await ctx.newPage()
    page.on('pageerror', (e: Error) => console.error('[page]', e.message))
    page.on('console', (m: any) => m.type() === 'error' && console.error('[console]', m.text()))
    return { ctx, page }
  }
  const { page } = await contexte(lea)
  const photo = async (p: any, nom: string, pleine = false) => {
    await p.waitForTimeout(500)
    const mesure = await p.evaluate('({ large: document.documentElement.scrollWidth, haut: document.documentElement.scrollHeight, ecran: innerHeight, largeur: innerWidth })')
    await p.screenshot({ path: path.join(sortie, `${nom}.png`), fullPage: pleine })
    const large = mesure.large > mesure.largeur ? ` — PLUS LARGE QUE L’ÉCRAN : ${mesure.large} px` : ''
    console.log(`${nom}.png · ${(mesure.haut / mesure.ecran).toFixed(2)} écran(s)${large}`)
  }
  /**
   * La feuille du vote : la ligne du tableau de bord sans bataille, le bouton « Demain » un jour de bataille — tirée au
   * sort quand personne n'a voté la veille (le 13 décembre 2026), il y en a une presque chaque jour.
   */
  const ouvrirLeVote = async (p: any) => {
    if (await p.$('.inv-bord-bataille .inv-bord-bataille-jauge')) await p.click('.inv-bord-volets .inv-bord-vote')
    else await p.click('.inv-bord-bataille')
  }

  // Le bouton du vote parmi les feuilles, un jour de bataille : son libellé, et sa pastille d'or (le 14 décembre 2026).
  const boutonDuVote = async (p: any): Promise<{ texte: string; pastille: boolean }> =>
    p.$eval('.inv-bord-volets .inv-bord-vote', (e: any) => ({ texte: String(e.textContent ?? ''), pastille: !!e.querySelector('.inv-pastille-du-vote') }))
  const attendreDuVote = async (p: any, qui: string, libelle: string, pastille: boolean) => {
    const b = await boutonDuVote(p)
    if (!b.texte.startsWith(libelle) || b.pastille !== pastille) throw new Error(`le bouton du vote, ${qui} : attendu « ${libelle} » ${pastille ? 'avec' : 'sans'} pastille, lu « ${b.texte} » ${b.pastille ? 'avec' : 'sans'}`)
  }

  const ouvrirLInvasion = async (p: any, onglet = '') => {
    // Une page neuve : à la même adresse, seul le fragment changerait, et rien ne se relirait.
    await p.goto('about:blank')
    await p.goto(`${banc.url}/invasion${onglet}`)
    await p.waitForSelector('.inv-hud-haut')
    // Une fonction, jamais un texte : la politique de sécurité des pages refuse `eval`. Le serveur ne se type pas avec le DOM.
    await p.waitForFunction(() => !(globalThis as { document?: { querySelector(s: string): unknown } }).document?.querySelector('[aria-busy="true"]'))
  }

  /**
   * L'épingle de l'accueil, comme celle du Sphinx (`rendu-sphinx.ts`) : rien de ce qu'on touche sous elle — un demi-pixel
   * de filet partagé, pas plus —, sa cible de 44 px, et l'accueil qui ne défile pas pour elle (règle `profil.md`).
   */
  const mesurerLEpingle = async (p: any, quand: string) => {
    for (const [largeur, hauteur] of TAILLES_DE_L_ACCUEIL) {
      await p.setViewportSize({ width: largeur, height: hauteur })
      await p.reload()
      await p.waitForSelector('.inv-epingle')
      await p.waitForTimeout(600)
      await mesurerLEpingleUneFois(p, `${quand}, en ${largeur} × ${hauteur}`)
    }
    await p.setViewportSize({ width: 360, height: 640 })
  }
  const mesurerLEpingleUneFois = async (p: any, quand: string) => {
    const m = await p.evaluate(() => {
      const d = (globalThis as any).document
      const epingle = d.querySelector('.inv-epingle')
      const e = epingle.getBoundingClientRect()
      const sous: string[] = []
      for (const el of d.querySelectorAll('a, button, input, [role=button]')) {
        if (el === epingle || epingle.contains(el)) continue
        const r = el.getBoundingClientRect()
        const x = Math.min(r.right, e.right) - Math.max(r.left, e.left)
        const y = Math.min(r.bottom, e.bottom) - Math.max(r.top, e.top)
        if (x > 0.5 && y > 0.5) sous.push(`${el.className || el.tagName} (${x.toFixed(1)} × ${y.toFixed(1)} px)`)
      }
      return { sous, taille: `${Math.round(e.width)}×${Math.round(e.height)}`, defile: Math.max(0, d.documentElement.scrollHeight - (globalThis as any).innerHeight) }
    })
    console.log(`  épingle ${quand} : ${m.taille}, l’accueil défile de ${m.defile} px${m.sous.length ? ` — SUR ${m.sous.join(', ')}` : ''}`)
    if (m.sous.length > 0) throw new Error(`l’épingle de l’Invasion passe sur un bouton de l’accueil (${quand})`)
    if (m.defile > 0) throw new Error(`l’accueil défile de ${m.defile} px avec l’épingle de l’Invasion (${quand})`)
  }

  /**
   * La carte plein écran : la page ne défile pas et ne déborde pas de côté ; les repères à l'écran, et ceux que la tête
   * ou le bas couvrent — un front sous le tableau de bord ne se toucherait pas.
   */
  const mesurerLaCarte = async (p: any, quand: string) => {
    const m = await p.evaluate(() => {
      const d = (globalThis as any).document
      const w = globalThis as any
      const tete = d.querySelector('.inv-hud-tete').getBoundingClientRect()
      const bas = d.querySelector('.inv-hud-bas').getBoundingClientRect()
      const vus: string[] = []
      const couverts: string[] = []
      for (const el of d.querySelectorAll('.inv-repere')) {
        if (el.style.visibility === 'hidden') continue
        const r = el.querySelector('.inv-repere-marque').getBoundingClientRect()
        const cx = r.left + r.width / 2
        const cy = r.top + r.height / 2
        if (cx < 0 || cx > w.innerWidth || cy < 0 || cy > w.innerHeight) continue
        vus.push(el.dataset.cle)
        if (cy < tete.bottom || cy > bas.top) couverts.push(el.dataset.cle)
      }
      return { vus, couverts, defile: d.documentElement.scrollHeight - w.innerHeight, large: d.documentElement.scrollWidth - w.innerWidth }
    })
    console.log(`  la carte, ${quand} : ${m.vus.length} repères à l’écran${m.couverts.length ? `, sous la tête ou le bas : ${m.couverts.join(', ')}` : ''}`)
    if (m.defile > 0) throw new Error(`la carte défile de ${m.defile} px (${quand})`)
    if (m.large > 0) throw new Error(`la carte déborde de ${m.large} px de côté (${quand})`)
  }

  /**
   * La fiche d'un front tient sans défiler (le propriétaire, le 10 décembre 2026 au soir : « que les fronts et lancer
   * l'assaut tienne sans avoir besoin de Scroll ») : ses fronts et « Lancer l'assaut » entiers à l'écran. Elle dit
   * aussi ce qu'il reste de carte au-dessus d'elle, sous la tête.
   */
  const mesurerLaFiche = async (p: any, quand: string, hauteurMax = Infinity) => {
    const m = await p.evaluate(() => {
      const d = (globalThis as any).document
      const corps = d.querySelector('.inv-fiche-corps')
      // Le dernier geste sous le pouce : « Lancer l'assaut », l'achat — éteint quand il manque des confettis —, ou
      // « Confirmer », à côté d'« Annuler ».
      const gestes = d.querySelectorAll('.inv-fiche .sous-le-pouce .btn, .inv-fiche .inv-achat .btn')
      const bouton = gestes[gestes.length - 1]?.getBoundingClientRect()
      const fiche = d.querySelector('.inv-fiche').getBoundingClientRect()
      const tete = d.querySelector('.inv-hud-tete').getBoundingClientRect()
      return { defile: corps.scrollHeight - corps.clientHeight, bas: bouton ? bouton.bottom : null, ecran: (globalThis as any).innerHeight, fiche: fiche.height, carte: fiche.top - tete.bottom }
    })
    console.log(`  la fiche, ${quand} : ${Math.round(m.fiche)} px de haut, ${Math.round(m.carte)} px de carte au-dessus`)
    if (m.defile > 1) throw new Error(`la fiche défile de ${m.defile} px (${quand}) : ses fronts et « Lancer l’assaut » doivent tenir sans`)
    if (m.bas === null || m.bas > m.ecran) throw new Error(`« Lancer l’assaut » n’est pas entier à l’écran (${quand})`)
    if (m.fiche > hauteurMax + 0.5) throw new Error(`la fiche fait ${Math.round(m.fiche)} px (${quand}) : l’achat ne la rallonge pas au-delà de ${hauteurMax}`)
  }

  /** Le geste sous le pouce de la fiche, tel qu'on le lit : « Mener la charge », « Lancer l'assaut », l'achat. */
  const gesteDeLaFiche = async (p: any): Promise<string> => String((await p.locator('.inv-fiche .sous-le-pouce .btn').last().textContent()) ?? '').trim()
  const attendreLeGeste = async (p: any, attendu: string, quand: string) => {
    const lu = await gesteDeLaFiche(p)
    if (!lu.includes(attendu)) throw new Error(`la fiche, ${quand} : attendu « ${attendu} », lu « ${lu} »`)
  }
  /** Un figurant sur sa carte, dans un contexte à lui : le tutoriel passé, le dénouement d'hier refermé. */
  const carteDe = async (cookie: string) => {
    const c = await contexte(cookie)
    await ouvrirLInvasion(c.page)
    for (const geste of ['.inv-tuto-passer', '.inv-denouement .inv-tuto-suivant']) {
      if (await c.page.$(geste)) await c.page.click(geste)
      await c.page.waitForTimeout(300)
    }
    await c.page.waitForSelector('.inv-bord')
    return c
  }

  /**
   * La ligne des assauts du tableau de bord tient sur une ligne, à côté du compte des territoires : avec le losange du
   * renfort et les assauts achetés, « Assauts faits · à minuit » et « 4 /25 libérés » passaient sur deux.
   */
  const mesurerLaLigneDesAssauts = async (p: any, quand: string) => {
    // Aucune fonction nommée dans `evaluate` : tsx les enrobe d'un `__name` que la page n'a pas.
    const m = await p.evaluate(() => {
      const d = (globalThis as any).document
      return {
        assauts: d.querySelector('.inv-bord-assauts')?.getBoundingClientRect().height ?? 0,
        butin: d.querySelector('.inv-bord-butin')?.getBoundingClientRect().height ?? 0,
        large: d.documentElement.scrollWidth - (globalThis as any).innerWidth,
      }
    })
    console.log(`  la ligne des assauts, ${quand} : ${Math.round(m.assauts)} px, le compte des territoires ${Math.round(m.butin)} px`)
    if (m.assauts > 40 || m.butin > 40) throw new Error(`la ligne des assauts passe sur deux lignes (${quand})`)
    if (m.large > 0) throw new Error(`la ligne des assauts déborde de ${m.large} px (${quand})`)
  }

  /**
   * L'arrivée des Amnésiens, sur l'accueil qui vient de s'ouvrir : ses instants clés — ceux des planches de la maquette
   * (`retours/2026-12-12/l-arrivee-des-amnesiens/`) —, chacun figé par la fonction du temps (`window.__arrivee`, posé
   * sous Playwright seulement). À chaque instant, rien ne déborde de côté ; puis « Passer », et l'accueil doit être rendu
   * tel quel : aucun style laissé sur ses blocs, ni sur lui, ni l'animation dans la page.
   */
  const INSTANTS_DE_L_ARRIVEE = [1.2, 3, 8.5, 10.5, 12.5, 15, 19, 24.5, 26.8, 29, 31, 32, 33, 34, 36.9]
  const regarderLArrivee = async (p: any, nom: string, instants: readonly number[] = INSTANTS_DE_L_ARRIVEE) => {
    await p.waitForSelector('.arr-voile', { timeout: 20_000 })
    await p.waitForFunction(() => !!(globalThis as any).__arrivee)
    const styles = () =>
      p.evaluate(() => [...(globalThis as any).document.querySelectorAll('.accueil, .accueil *, .menu-barre')].filter((el: any) => !el.closest('.arr-voile')).map((el: any) => el.getAttribute('style') ?? ''))
    for (const t of instants) {
      await p.evaluate((x: number) => (globalThis as any).__arrivee.aller(x), t)
      await p.waitForTimeout(120)
      const m = await p.evaluate(() => ({ large: (globalThis as any).document.documentElement.scrollWidth, largeur: (globalThis as any).innerWidth }))
      await p.screenshot({ path: path.join(sortie, `${nom}-${String(t).replace('.', '_')}.png`) })
      if (m.large > m.largeur) throw new Error(`l’arrivée élargit la page à ${t} s : ${m.large} px pour ${m.largeur}`)
    }
    const blocs = await p.evaluate(() => (globalThis as any).__arrivee.blocs)
    console.log(`${nom} : ${instants.length} instants photographiés, ${blocs} blocs de l’accueil aspirés, rien ne déborde`)
    // « Passer » paraît avec la transmission : on le touche à 10 s, la page de dessous doit revenir telle qu'avant.
    await p.evaluate(() => (globalThis as any).__arrivee.aller(10))
    await p.click('.arr-passer')
    await p.waitForSelector('.arr-voile', { state: 'detached' })
    const apres = await styles()
    const laisses = apres.filter((s: string) => /transform|opacity|filter|overflow-x|transition|background-image/.test(s))
    if (laisses.length) throw new Error(`« Passer » laisse des styles sur l’accueil : ${laisses.join(' | ')}`)
    await photo(p, `${nom}-passee`)
  }

  /** Hors de ses jours, l'Invasion n'existe pas : ni épingle sur l'accueil, et sa page le dit et ramène à l'accueil. */
  const sansLInvasion = async (p: any, nom: string) => {
    await p.goto(`${banc.url}/`)
    await p.waitForSelector('.accueil-gestes')
    await p.waitForTimeout(800)
    if (await p.$('.inv-epingle')) throw new Error(`${nom} : l'épingle de l'Invasion se montre hors de ses jours`)
    await p.goto('about:blank')
    await p.goto(`${banc.url}/invasion`)
    await p.waitForSelector('a.btn >> text=Revenir à l’accueil', { timeout: 15_000 })
    await photo(p, nom)
  }

  // Sans saison : pas d'épingle.
  await sansLInvasion(page, '00-sans-saison')

  // Le QG programme la saison de Noël, l'Europe à cent d'emprise, le deuxième anneau à soixante. La veille, rien encore :
  // c'est une surprise.
  await poster('/api/admin/invasion', { jour: '2026-12-19', jours: 16, emprise: { 1: 100, 2: 60 } }, admin)
  await sansLInvasion(page, '01-la-veille')

  // ── Le premier jour, joué par d'autres ──────────────────────────────────
  horloge.t = a(1, 10)
  // L'Irlande, le Royaume-Uni et les pays nordiques libérés : la Russie vient au front.
  // Trois assauts par jour chacun : les douze premiers figurants s'y relaient.
  let k = 0
  for (const cle of ['irlande', 'royaume-uni', 'pays-nordiques']) {
    for (let fois = 0; ; fois++) {
      if (fois >= 12 || k >= 36) throw new Error(`${cle} ne tombe pas`)
      const r = await assaut(figurants[Math.floor(k / 3)], cle, cle)
      k++
      if (r.territoire?.libere) break
    }
  }
  console.log(`${k} assauts pour libérer trois territoires`)
  // La Russie, un bastion : deux assauts réussis, l'escouade à deux sur trois.
  await assaut(figurants[12], 'russie', 'russie', [9])
  await assaut(figurants[13], 'russie', 'russie', [8, 9])
  // Nina entame l'Espagne.
  await assaut(nina, 'espagne', 'espagne', [1, 4, 7])
  // Ben ouvre une brèche : le tirage d'un assaut réussi, tu partout ailleurs, tombe pour lui.
  CampagneStore.tirageDeBreche = () => true
  await assaut(ben, 'pays-bas', 'pays-bas', [2, 5, 8])
  CampagneStore.tirageDeBreche = () => false

  // Le premier jour, sans bataille d'ouverture : la ligne du tableau de bord porte le vote, et sa pastille d'or pour
  // qui a mené un assaut et n'a pas voté (le 14 décembre 2026).
  {
    const { page: pageDuJour1, ctx } = await contexte(figurants[12])
    await ouvrirLInvasion(pageDuJour1)
    await pageDuJour1.click('.inv-tuto-passer')
    await pageDuJour1.waitForSelector('.inv-bord-bataille.inv-bord-vote')
    await pageDuJour1.waitForTimeout(1300)
    if (!(await pageDuJour1.$('.inv-bord-bataille.inv-bord-vote .inv-pastille-du-vote'))) throw new Error('la ligne du vote, un jour sans bataille, doit porter la pastille de qui n’a pas voté')
    await photo(pageDuJour1, '43-ligne-du-vote')
    await ctx.close()
  }

  // Personne n'a voté pour le lendemain : sa bataille sera tirée au sort (le 13 décembre 2026). Tirée ici, elle se
  // poserait sur le bastion du front, la Russie, et y tairait l'escouade que les écrans du lendemain photographient :
  // elle s'écrit d'avance, telle que le serveur la figerait — sans Général ni voix —, sur l'Irlande, puis le serveur
  // se relève pour la lire. Un artifice du rendu : le serveur ne fixe jamais lui-même le lieu d'une bataille tirée.
  {
    const db = new Database(banc.quizDbUrl.replace(/^file:/, ''))
    const saison = String((db.prepare('SELECT id FROM invasion_saisons').get() as { id: string }).id)
    db.prepare("INSERT INTO invasion_batailles (saison, jour, sujet, general, voix, objectif, bonus, territoire, fige_le) VALUES (?, '2026-12-20', 'disney', NULL, 0, ?, 2, 'allemagne', ?)").run(saison, JSON.stringify(OBJECTIF_PAR_TETE), a(2, 0))
    db.close()
    await banc.redemarrer()
  }

  // ── Le lendemain matin, Léa ─────────────────────────────────────────────
  horloge.t = a(2, 9)
  // Deux résistants sont déjà passés en Italie : Léa sera la troisième, le tir groupé.
  await assaut(figurants[14], 'italie', 'italie', [0, 1, 2, 3, 4, 5, 6])
  await assaut(figurants[15], 'italie', 'italie', [0, 1, 2, 3, 4, 5, 6, 7])
  // Hugo revient sur l'Espagne : deux bonnes réponses le sortent de l'égalité avec Inès, et les héros ont leur podium —
  // à deux pour la troisième place, la scène s'effaçait (`surLePodium`).
  await assaut(figurants[4], 'espagne', 'espagne', [0, 1])

  // Son premier accueil de la saison : l'arrivée des Amnésiens s'y joue, une fois (`ArriveeDesAmnesiens`).
  await page.goto(`${banc.url}/`)
  await regarderLArrivee(page, '20-arrivee')
  await page.setViewportSize({ width: 412, height: 915 })
  // Vue, elle ne revient plus — ni ici, ni sur un autre téléphone : le serveur la retient.
  await page.reload()
  await page.waitForSelector('.inv-epingle')
  await page.waitForTimeout(2500)
  if (await page.$('.arr-voile')) throw new Error('l’arrivée des Amnésiens s’est rejouée au second accueil')
  await page.setViewportSize({ width: 360, height: 640 })
  // Nina, en 412 × 915, puis en moins de mouvement : une seule image qui dit tout.
  {
    const { ctx, page: grande } = await contexte(nina)
    await grande.setViewportSize({ width: 412, height: 915 })
    await grande.goto(`${banc.url}/`)
    await regarderLArrivee(grande, '21-arrivee-412', [3, 10.5, 15, 24.5, 32, 36.9])
    await ctx.close()
  }
  {
    const fixe = await navigateur.newContext({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 2, reducedMotion: 'reduce' })
    const [nom, valeur] = figurants[0].split('=')
    await fixe.addCookies([{ name: nom, value: valeur, url: banc.url }])
    const p = await fixe.newPage()
    p.on('pageerror', (e: Error) => console.error('[page]', e.message))
    await p.goto(`${banc.url}/`)
    await p.waitForSelector('.arr-fixe .arr-geste')
    await photo(p, '22-arrivee-moins-de-mouvement')
    await p.setViewportSize({ width: 412, height: 915 })
    await photo(p, '22-arrivee-moins-de-mouvement-412')
    await fixe.close()
  }
  if (process.env.SEULEMENT !== 'arrivee') {
  // L'accueil l'annonce, tant qu'elle n'a pas vu le tutoriel ; son épingle, à côté de « Seul », et son point d'or.
  await page.goto(`${banc.url}/`)
  await page.waitForSelector('.inv-bandeau')
  await page.waitForSelector('.inv-epingle .inv-epingle-point')
  await photo(page, '02-accueil-annonce')
  await mesurerLEpingle(page, 'avec l’annonce')

  // Son adresse d'avant, dans les sentiers, mène à sa page.
  await page.goto('about:blank')
  await page.goto(`${banc.url}/campagne#invasion`)
  await page.waitForURL(`${banc.url}/invasion`)

  // Sa première visite de la saison : le tutoriel s'ouvre de lui-même, six images.
  await ouvrirLInvasion(page)
  await page.waitForSelector('.inv-tuto')
  for (let i = 1; i <= (await page.locator('.inv-tuto-points button').count()); i++) {
    await page.waitForTimeout(2600)
    await photo(page, `02-tuto-${i}`)
    await page.click('.inv-tuto-suivant')
  }
  await page.waitForSelector('.inv-tuto', { state: 'detached' })
  await page.waitForSelector('.inv-repere')
  // L'avancée depuis sa dernière visite se rejoue : on la laisse finir.
  await page.waitForTimeout(2800)
  await photo(page, '03-carte')
  await mesurerLaCarte(page, 'à l’ouverture')
  // Un territoire repris, touché sur la carte : sa fiche monte, qui l'a libéré et son tableau d'honneur.
  await page.click('.inv-repere[data-cle="irlande"]')
  await page.waitForSelector('.inv-fiche .inv-honneurs')
  await photo(page, '03-carte-fiche-libre')
  await page.click('.inv-fiche-fermer')
  await page.waitForSelector('.inv-bord')
  // De près, à la molette, sur la France ; puis le monde entier, d'un pas en arrière.
  {
    const ou = await (await page.$('.inv-repere[data-cle="france"]')).boundingBox()
    await page.mouse.move(ou.x + ou.width / 2, ou.y + 20)
    for (let i = 0; i < 4; i++) await page.mouse.wheel(0, -240)
    await photo(page, '03-carte-de-pres')
    for (let i = 0; i < 12; i++) await page.mouse.wheel(0, 400)
    await photo(page, '03-carte-le-monde')
    await mesurerLaCarte(page, 'le monde entier')
  }
  // Vu, le tutoriel ne revient plus — ni l'annonce de la saison. Ce jour-là, personne n'a voté la veille : la bataille
  // tirée au sort s'annonce à sa place, tant qu'un assaut attend (le 13 décembre 2026).
  await page.goto(`${banc.url}/`)
  await page.waitForSelector('.accueil-gestes')
  await page.waitForTimeout(800)
  if (await page.$('.inv-bandeau:not(.inv-bandeau-bataille)')) throw new Error('l’annonce de l’Invasion reste sur l’accueil après le tutoriel')
  await page.waitForSelector('.inv-epingle')
  await photo(page, '03-accueil-epingle')
  await mesurerLEpingle(page, (await page.$('.inv-bandeau-bataille')) ? 'avec l’annonce de la bataille tirée au sort' : 'sans l’annonce')
  await ouvrirLInvasion(page)
  await page.waitForSelector('.inv-repere')
  await page.waitForTimeout(600)
  if (await page.$('.inv-tuto')) throw new Error('le tutoriel s’est rouvert de lui-même')
  // Sa tête a quatre pièces depuis l'arrivée : avec la niche d'un compagnon (60 px au coin), rien n'y passe dessous, et le
  // titre de la saison s'y serre — on dit de combien.
  for (const niche of [false, true]) {
    const m = await page.evaluate((avec: boolean) => {
      const d = (globalThis as any).document
      d.body.classList.toggle('avec-niche', avec)
      const ronds = [...d.querySelectorAll('.inv-hud-haut .inv-hud-rond')].map((r: any) => r.getBoundingClientRect().right)
      const titre = d.querySelector('.inv-hud-titre').getBoundingClientRect()
      const ligne = d.querySelector('.inv-hud-titre span').getBoundingClientRect()
      const res = { droite: Math.max(...ronds), largeur: (globalThis as any).innerWidth, titre: Math.round(titre.width), lignes: Math.round(ligne.height / 13) }
      d.body.classList.remove('avec-niche')
      return res
    }, niche)
    console.log(`  la tête de la carte${niche ? ', avec la niche' : ''} : le titre sur ${m.titre} px, sa saison sur ${m.lignes} ligne(s), le dernier rond à ${Math.round(m.largeur - m.droite)} px du bord`)
    if (niche && m.droite > m.largeur - 60) throw new Error('la tête de la carte passe sous la niche du compagnon')
  }
  // L'arrivée se revoit d'ici, à côté du tutoriel : la tête et le tableau de bord de la carte s'engouffrent dans l'épingle,
  // et « Défendre la Terre » rend la carte.
  await page.click('[aria-label="Revoir l’arrivée des Amnésiens"]')
  await page.waitForSelector('.arr-voile')
  await page.waitForFunction(() => !!(globalThis as any).__arrivee)
  for (const t of [32, 36.9]) {
    await page.evaluate((x: number) => (globalThis as any).__arrivee.aller(x), t)
    await page.waitForTimeout(150)
    await page.screenshot({ path: path.join(sortie, `23-arrivee-revue-${String(t).replace('.', '_')}.png`) })
  }
  await page.click('.arr-geste')
  await page.waitForSelector('.arr-voile', { state: 'detached' })
  await mesurerLaCarte(page, 'après l’arrivée revue')

  // Un territoire à brèche, touché sur la carte ; puis le bastion et son escouade, par la liste des fronts.
  await page.click('.inv-repere[data-cle="pays-bas"]')
  await page.waitForSelector('.inv-choix')
  await page.waitForTimeout(1300)
  await photo(page, '04-territoire-breche')
  await mesurerLaCarte(page, 'la fiche des Pays-Bas')
  // Les Pays-Bas n'ont que deux fronts propres — leur pays et les cadeaux, sans thème natif (le 13 décembre 2026) — et le
  // thème surprise du jour en troisième, tiré au sort chaque minuit, sa pastille « Surprise ».
  if (!(await page.$('.inv-choix-front .inv-pastille >> text=Surprise'))) throw new Error('la fiche des Pays-Bas ne pose pas sa surprise du jour')
  await photo(page, '41-surprise')
  await mesurerLaFiche(page, 'les Pays-Bas, deux fronts, la surprise du jour et une brèche')
  // Ses détails, derrière le « i » : la fiche peut défiler, on est venu lire.
  await page.click('.inv-fiche-i')
  await page.waitForSelector('.inv-fiche .inv-infos')
  await photo(page, '04-territoire-details')
  await page.click('.inv-fiche-fermer')
  // La surprise un jour de bataille chez elle, puis l'assaut laissé sur la surprise d'hier : la vraie page, la réponse du
  // serveur retouchée en route — aucune saison d'essai n'amène la bataille aux Pays-Bas, ni un assaut laissé sur un thème
  // que sa base ne tient pas. La fiche tient sans défiler, chaque fois.
  {
    const vraie = await page.evaluate(async () => (await (await fetch('/api/campagne/invasion')).json()) as any)
    const surprise: string = vraie.territoires.find((t: any) => t.cle === 'pays-bas').surprise
    const hier = CANDIDATS_DE_LA_SURPRISE.find(c => c !== surprise && c !== 'noel-decors')!
    const cas = [
      {
        nom: 'la surprise un jour de bataille chez elle : son front en grand, trois serrés',
        photo: '41-surprise-bataille',
        retouche: { bataille: { jour: 'rendu', territoire: 'pays-bas', sujet: 'noel-decors', general: null, voix: 3, justes: 12, objectif: 21, resistants: 2, bonus: 2 } },
      },
      {
        nom: 'l’assaut laissé sur la surprise d’hier : elle en grand, la surprise du jour à côté',
        photo: '41-surprise-reprise',
        retouche: {
          enCours: { id: 'rendu-laisse', saison: vraie.saison.id, territoire: 'pays-bas', front: hier, anneau: 1, seuil: 7, justes: 3, fausses: 1, total: 10, reussi: false, finie: false, question: { index: 4, texte: '…', reponses: ['…', '…', '…', '…'] } },
        },
      },
    ]
    for (const c of cas) {
      const retoucher = async (route: any) => {
        const reponse = await route.fetch()
        await route.fulfill({ response: reponse, json: { ...(await reponse.json()), ...c.retouche } })
      }
      await page.route('**/api/campagne/invasion', retoucher)
      await ouvrirLInvasion(page)
      await page.waitForSelector('.inv-repere')
      await page.click('.inv-repere[data-cle="pays-bas"]')
      await page.waitForSelector('.inv-choix')
      await page.waitForTimeout(1300)
      await photo(page, c.photo)
      await mesurerLaFiche(page, c.nom)
      await page.click('.inv-fiche-fermer')
      await page.unroute('**/api/campagne/invasion', retoucher)
    }
    await ouvrirLInvasion(page)
    await page.waitForSelector('.inv-repere')
  }
  // L’Allemagne, ses trois fronts au plus long nom : « La Seconde Guerre mondiale », « Le sapin, la crèche et les marchés ».
  // La bataille du jour s'y livre, tirée au sort : sa charge en grand, choisie d'office, « Mener la charge ».
  await page.click('.inv-repere[data-cle="allemagne"]')
  await page.waitForSelector('.inv-choix')
  await page.waitForTimeout(1300)
  await attendreLeGeste(page, 'Mener la charge', 'l’Allemagne, la charge à mener')
  await photo(page, '50-fiche-charge-a-mener')
  await mesurerLaFiche(page, 'l’Allemagne, la charge à mener', 380)
  await page.click('.inv-fiche-fermer')
  await page.click('.inv-bord-volets button >> text=Fronts')
  await page.waitForSelector('.carte-feuille .inv-ligne')
  await photo(page, '04-les-fronts')
  await page.click('.carte-feuille .inv-ligne >> text=La Russie')
  await page.waitForSelector('.inv-fiche .inv-ligne-escouade')
  await page.waitForTimeout(1300)
  await photo(page, '05-bastion')
  await mesurerLaFiche(page, 'la Russie, un bastion et son escouade')
  await page.click('.inv-fiche-i')
  await page.waitForSelector('.inv-fiche .inv-infos')
  await photo(page, '05-bastion-details')
  await page.click('.inv-fiche-fermer')

  // Revenu au front d'un toucher, l'Italie, deux résistants déjà passés : l'assaut, et le tir groupé.
  await page.click('[aria-label="Revenir au front"]')
  await page.waitForTimeout(1400)
  await photo(page, '05-revenu-au-front')
  await page.click('.inv-repere[data-cle="italie"]')
  await page.waitForSelector('.inv-choix')
  await page.waitForTimeout(1300)
  await photo(page, '06-territoire-tir-groupe')
  await mesurerLaFiche(page, 'l’Italie et le tir groupé')
  await page.click('.inv-fiche .sous-le-pouce .btn-primary')
  await page.waitForSelector('.epreuve .ans-btn')
  await photo(page, '07-assaut-question')

  /** Répond à l'assaut ouvert, juste sauf aux questions de `fautes`, en photographiant celles de `photos`. */
  const jouer = async (fautes: number[], photos: Record<number, string> = {}) => {
    for (let i = 0; i < 10; i++) {
      await page.waitForSelector('.epreuve .ans-btn')
      const textes: string[] = await page.$$eval('.ans-btn .ans-text', (els: any[]) => els.map(e => String(e.textContent ?? '')))
      const bonne = textes.findIndex(t => t.startsWith('Bonne'))
      await page.locator('.ans-btn').nth(fautes.includes(i) ? (bonne + 1) % textes.length : bonne).click()
      await page.waitForSelector('.result-banner')
      if (photos[i]) await photo(page, photos[i])
      const suite = page.locator('.sous-le-pouce .btn-primary')
      const texte = await suite.textContent()
      await suite.click()
      if (texte?.includes('repris')) return
    }
  }
  // Réussi au bon tirage : sa fin dit la brèche, et le vote de demain reste au-dessus du pouce (mesuré plus bas).
  CampagneStore.tirageDeBreche = () => true
  await jouer([1], { 0: '08-assaut-juste', 1: '09-assaut-faux' })
  CampagneStore.tirageDeBreche = () => false
  await page.waitForSelector('.inv-detail')
  if (!(await page.$('.inv-fin-breche'))) throw new Error('la fin d’un assaut qui ouvre une brèche doit le dire')
  await photo(page, '10-fin-de-l-assaut')
  await photo(page, '10-fin-de-l-assaut-entiere', true)
  // Son premier assaut lui donne sa voix : la fin lui propose le thème de demain, sous le résultat — visible sans
  // défiler, au-dessus du bouton sous le pouce. Touché, la carte revient avec la feuille du vote dessus ; refermée, la
  // carte — et le signal ne revient pas pour ce vote-là.
  {
    const geste = await page.$('.inv-fin-vote')
    if (!geste) throw new Error('la fin du premier assaut doit proposer le thème de demain')
    const [boite, pouce] = [await geste.boundingBox(), await page.locator('.sous-le-pouce').first().boundingBox()]
    if (!boite || !pouce || boite.y + boite.height > pouce.y + 1) throw new Error(`le geste du vote passe sous le bouton du pouce : ${JSON.stringify([boite, pouce])}`)
    await geste.click()
    await page.waitForSelector('.carte-feuille >> text=La bataille de demain')
    await page.waitForTimeout(500)
    await photo(page, '43-fin-vers-le-vote')
    await page.keyboard.press('Escape')
    await page.waitForSelector('.inv-repere')
    if (await page.$('.carte-feuille')) throw new Error('la feuille du vote refermée, la carte seule')
    if (await page.$('.inv-pastille-du-vote')) throw new Error('la feuille du vote ouverte une fois, son signal se tait')
  }

  // La Russie : son assaut complète l'escouade, tout tombe d'un coup — libérée.
  await page.click('.inv-bord-volets button >> text=Fronts')
  await page.click('.carte-feuille .inv-ligne >> text=La Russie')
  await page.waitForSelector('.inv-fiche .inv-ligne-escouade')
  await page.click('.inv-fiche .sous-le-pouce .btn-primary')
  await jouer([])
  await page.waitForSelector('.inv-detail')
  await photo(page, '11-russie-liberee')
  await photo(page, '11-russie-liberee-entiere', true)
  if (!(await page.$('.inv-libere-neuf'))) throw new Error('la Russie aurait dû tomber : l’escouade complète fait tout tomber')
  await page.click('.btn >> text=Retour à la carte')
  await page.waitForSelector('.inv-repere')
  await page.waitForTimeout(1300)
  await photo(page, '12-carte-apres')
  // Rouverte, la carte rejoue ce que d'autres ont libéré depuis : on le simule, sa mémoire effacée de la Russie.
  await page.evaluate(() => {
    const ls = (globalThis as any).localStorage
    for (let i = 0; i < ls.length; i++) {
      const cle = ls.key(i)
      if (cle?.startsWith('quizz.invasion.vus.')) ls.setItem(cle, JSON.stringify(JSON.parse(ls.getItem(cle)).filter((c: string) => c !== 'russie' && c !== 'italie')))
    }
  })
  await ouvrirLInvasion(page)
  await page.waitForSelector('.inv-depuis')
  await page.waitForTimeout(900)
  await photo(page, '12-avancee-en-cours')
  await page.waitForTimeout(2600)
  await photo(page, '12-avancee-finie')

  // La chronique de la saison, jour par jour ; les héros et sa part — chacun dans sa feuille, sur la carte.
  await page.click('.inv-bord-volets button >> text=Chronique')
  await page.waitForSelector('.carte-feuille .inv-chronique-jour')
  await photo(page, '12-chronique')
  await page.keyboard.press('Escape')
  await page.click('.inv-bord-volets button >> text=Héros')
  await page.waitForSelector('.inv-part')
  await photo(page, '12-heros')
  // Une vingtaine de résistants (le propriétaire : « si par exemple il y a 20 personnes ») : le podium des trois premiers,
  // la liste dessous, « Et N autres » au bout — la feuille défilée jusqu'à eux.
  const defiler = async (selecteur: string, bloc: 'start' | 'end') =>
    page.evaluate(([s, b]: string[]) => (globalThis as any).document.querySelector(s)?.scrollIntoView({ block: b }), [selecteur, bloc])
  await defiler('.inv-heros', 'start')
  await photo(page, '12-heros-podium')
  await defiler('.inv-heros-panneau > :last-child', 'end')
  await photo(page, '12-heros-liste')
  await page.click('#heros-fidele')
  await defiler('.inv-heros', 'start')
  await photo(page, '12-heros-fidele')
  // La chronique et les héros ont leur adresse : rechargée, la page rouvre la feuille.
  await ouvrirLInvasion(page, '#heros')
  await page.waitForSelector('.inv-part')
  await page.keyboard.press('Escape')
  await page.waitForSelector('.inv-bord')

  // ── Le renfort et l'assaut acheté (le 12 décembre 2026) ──────────────────
  // Léa mène son troisième assaut du jour : sans ses trois missions, la ligne des pions mène aux missions.
  await assaut(lea, 'espagne', 'espagne', [...Array(10).keys()])
  await ouvrirLInvasion(page)
  await page.waitForSelector('.inv-bord-renfort')
  await page.waitForTimeout(1300)
  await photo(page, '17-pions-sans-renfort')
  await mesurerLaLigneDesAssauts(page, 'sans renfort')
  // Ses trois missions du jour faites — le tampon, posé comme la lecture des missions le pose : le quatrième pion, d'or,
  // en losange.
  {
    const db = new Database(banc.quizDbUrl.replace(/^file:/, ''))
    const id = String((db.prepare('SELECT id FROM profiles WHERE login = ?').get('lea') as { id: string }).id)
    db.prepare(
      "INSERT INTO profile_missions (profile_id, jour, rang, mission, tiree_le, faite_le) VALUES (?, '2026-12-20', ?, '{}', ?, ?) ON CONFLICT(profile_id, jour, rang) DO UPDATE SET faite_le = excluded.faite_le",
    ).run(id, RANG_DES_TROIS, horloge.t, horloge.t)
    db.close()
  }
  await ouvrirLInvasion(page)
  await page.waitForSelector('.inv-pions i.renfort')
  await page.waitForTimeout(1300)
  await photo(page, '17-pions-renfort')
  await mesurerLaLigneDesAssauts(page, 'le renfort gagné')
  // Le renfort mené, plus rien de gratuit : le geste de la fiche devient l'achat, son prix dessus, puis sa confirmation.
  await assaut(lea, 'espagne', 'espagne', [...Array(10).keys()])
  await poster(`/api/admin/profils/${idDe('lea')}/confettis`, { confettis: 500 }, admin)
  await ouvrirLInvasion(page)
  await page.waitForSelector('.inv-repere')
  await page.click('.inv-repere[data-cle="allemagne"]')
  await page.waitForSelector('.inv-choix')
  await page.waitForTimeout(1300)
  // Ses assauts faits, la charge reste : la fiche la propose, gratuite — jamais l'achat à sa place.
  await attendreLeGeste(page, 'Mener la charge', 'l’Allemagne, ses assauts faits, sa charge à mener')
  await photo(page, '50-fiche-charge-sans-assaut')
  await mesurerLaFiche(page, 'l’Allemagne, ses assauts faits, sa charge à mener', 380)
  // Un front d'assaut touché, le geste devient l'achat.
  await page.locator('.inv-choix-serres .inv-choix-front').first().click()
  await attendreLeGeste(page, 'Un assaut de plus', 'l’Allemagne, un front d’assaut choisi')
  await photo(page, '18-fiche-achat')
  // PR #526 : la fiche tient à 380 px en 360 × 640 — l'achat la garde à sa hauteur.
  await mesurerLaFiche(page, 'l’Allemagne, l’assaut à acheter', 380)
  await page.click('.inv-fiche .sous-le-pouce .btn-primary')
  await page.waitForSelector('.inv-achat')
  await photo(page, '18-fiche-achat-confirmer')
  await mesurerLaFiche(page, 'l’Allemagne, l’achat à confirmer', 380)
  {
    // « Confirmer · 🎊 200 » tient dans son bouton : ses capitales espacées en dépassaient les bords.
    const deborde = await page.evaluate(() =>
      [...(globalThis as any).document.querySelectorAll('.inv-achat .btn')].some((b: any) => b.scrollWidth > b.clientWidth + 1),
    )
    if (deborde) throw new Error('« Annuler » ou « Confirmer » déborde de son bouton')
  }
  await page.click('.inv-achat .btn-primary')
  await jouer([0, 1, 2, 3, 4, 5])
  await page.waitForSelector('.inv-detail')
  await page.click('.btn >> text=Retour à la carte')
  await page.waitForSelector('.inv-pions-achetes')
  await page.waitForTimeout(1300)
  await photo(page, '18-pions-achete')
  await mesurerLaLigneDesAssauts(page, 'le renfort et un assaut acheté')
  // Nina, ses trois assauts menés, sans de quoi en payer un : le geste dit ce qui lui manque.
  for (let i = 0; i < 3; i++) await assaut(nina, 'espagne', 'espagne', [...Array(10).keys()])
  const { page: pageDeNina } = await contexte(nina)
  await ouvrirLInvasion(pageDeNina)
  await pageDeNina.click('.inv-tuto-passer')
  await pageDeNina.waitForSelector('.inv-repere')
  await pageDeNina.click('.inv-repere[data-cle="allemagne"]')
  await pageDeNina.waitForSelector('.inv-choix')
  await pageDeNina.waitForTimeout(1300)
  await pageDeNina.locator('.inv-choix-serres .inv-choix-front').first().click()
  await photo(pageDeNina, '18-fiche-manque')
  await mesurerLaFiche(pageDeNina, 'l’Allemagne, sans de quoi l’acheter', 380)

  // ── La bataille du jour (le 13 décembre 2026) ─────────────────────────────
  // La veille, les figurants votent pour demain : le sapin et les marchés proposé et rallié, Astérix et Harry Potter.
  // Ceux qui ont mené un assaut : les premiers de la veille, Hugo, ceux de la Russie et de l'Italie.
  const votes: [number, string][] = [[0, 'noel-decors'], [1, 'noel-decors'], [4, 'asterix'], [12, 'harry-potter'], [13, 'noel-decors'], [14, 'asterix']]
  for (const [i, sujet] of votes) {
    await poster('/api/campagne/invasion/voix', { sujet }, figurants[i])
    horloge.t += 60_000
  }
  await ouvrirLInvasion(page)
  await page.waitForSelector('.inv-bord-bataille')
  await page.waitForTimeout(1300)
  // Il lui reste à voter, le bouton le dit (« Voter ») ; mais elle a ouvert la feuille de ce vote-là à la fin de son
  // assaut, ce matin : la pastille se tait, d'une page à l'autre. Sur un autre téléphone — sa mémoire effacée —, elle
  // s'allume.
  await attendreDuVote(page, 'Léa, sa feuille déjà ouverte ce jour-là', 'Voter', false)
  await page.evaluate(() => (globalThis as any).localStorage.removeItem('invasion:vote-vu'))
  await ouvrirLInvasion(page)
  await page.waitForSelector('.inv-bord-bataille')
  await page.waitForTimeout(1300)
  await attendreDuVote(page, 'Léa, sur un autre téléphone', 'Voter', true)
  await photo(page, '30-bord-vote')
  await ouvrirLeVote(page)
  await page.waitForSelector('.inv-propositions li')
  await photo(page, '30-vote-demain')
  // Léa rallie le sapin : sa voix marquée, « Proposer un autre thème » au pied.
  await page.click('.inv-propositions li:has-text("Le sapin") >> button')
  await page.waitForSelector('.inv-propositions li.inv-moi')
  await photo(page, '30-vote-rallie')
  // « Proposer un autre thème » : la feuille du choix de la campagne, réduite à ce qu'on peut proposer.
  await page.click('.carte-feuille .btn-primary')
  await page.waitForSelector('.feuille-du-choix .quoi-tuile')
  await page.waitForTimeout(400)
  await photo(page, '30-vote-proposer')
  await page.keyboard.press('Escape')
  await page.keyboard.press('Escape')
  // Sa voix posée : le bouton redevient « Demain », sans pastille.
  await page.waitForSelector('.inv-bord-volets .inv-bord-vote')
  await attendreDuVote(page, 'Léa, sa voix posée', 'Demain', false)
  await photo(page, '43-bord-vote-pose')
  {
    // Nina a mené ses assauts et n'a pas voté : la pastille. Elle ouvre la feuille et la referme sans voter : le bouton
    // dit toujours « Voter », la pastille s'est tue — et le reste à la page suivante, retenue sur le téléphone.
    await ouvrirLInvasion(pageDeNina)
    await pageDeNina.waitForSelector('.inv-bord-volets .inv-bord-vote')
    await attendreDuVote(pageDeNina, 'Nina, avant sa feuille', 'Voter', true)
    await ouvrirLeVote(pageDeNina)
    await pageDeNina.waitForSelector('.inv-propositions li')
    await pageDeNina.keyboard.press('Escape')
    await pageDeNina.waitForSelector('.inv-bord-volets .inv-bord-vote')
    await attendreDuVote(pageDeNina, 'Nina, sa feuille refermée sans voter', 'Voter', false)
    await ouvrirLInvasion(pageDeNina)
    await pageDeNina.waitForSelector('.inv-bord-volets .inv-bord-vote')
    await attendreDuVote(pageDeNina, 'Nina, à la page suivante', 'Voter', false)
    await photo(pageDeNina, '43-bord-vote-vu')
  }
  {
    // Qui n'a mené ni assaut ni charge lit le geste éteint qui lui dit quoi faire.
    const novice = await inscrireProfil(banc.url, 'zoe', 'Zoé', '🐧')
    const { page: pageDeZoe } = await contexte(novice)
    await ouvrirLInvasion(pageDeZoe)
    await pageDeZoe.click('.inv-tuto-passer')
    // Sans voix, rien ne s'allume : « Demain », jamais un geste qu'elle n'a pas.
    await pageDeZoe.waitForSelector('.inv-bord-volets .inv-bord-vote')
    await attendreDuVote(pageDeZoe, 'Zoé, sans assaut', 'Demain', false)
    await ouvrirLeVote(pageDeZoe)
    await pageDeZoe.waitForSelector('.inv-propositions li')
    await photo(pageDeZoe, '30-vote-sans-assaut')
    // Une charge donne aussi la voix : le geste éteint le dit (le 15 décembre 2026).
    if (!(await pageDeZoe.textContent('.carte-feuille'))?.includes('Mène ta charge ou un assaut pour voter')) throw new Error('le geste éteint du vote doit dire « Mène ta charge ou un assaut pour voter »')
  }

  // Le lendemain : la bataille du jour se fixe à minuit sur l'ennemi le plus fort du front — la Chine, un bastion, la
  // Russie tombée la veille. Depuis le 14 décembre 2026, seules les charges la font : deux figurants y mènent la leur,
  // sans faute ; d'autres y mènent des assauts ordinaires, qui tombent tout de suite — Ben y ouvre une brèche.
  horloge.t = a(3, 9)
  for (const i of [7, 8]) await charge(figurants[i], 'chine')
  await ouvrirLInvasion(page)
  // La bataille d'hier, tirée au sort, se raconte d'abord : tenue, personne n'y est venu, « Tirée au sort : personne
  // n'avait voté » à la place du Général.
  await page.waitForSelector('.inv-denouement')
  await page.waitForTimeout(2600)
  if (!(await page.textContent('.inv-denouement'))?.includes('Tirée au sort')) throw new Error('le dénouement d’une bataille tirée au sort doit le dire')
  await photo(page, '39-denouement-tiree')
  await page.click('.inv-denouement .inv-tuto-suivant')
  await page.waitForSelector('.inv-bord-bataille')
  // La jauge pleine à deux charges n'est pas gagnée : la ligne le dit (« encore un résistant ») et ne passe pas en or. À
  // huit par tête, deux charges ne remplissent pas la jauge de la saison d'essai : la réponse du serveur retouchée.
  {
    const retoucher = async (route: any) => {
      const reponse = await route.fetch()
      const vraie = await reponse.json()
      await route.fulfill({ response: reponse, json: { ...vraie, bataille: { ...vraie.bataille, justes: vraie.bataille.objectif + 4, resistants: 2 } } })
    }
    await page.route('**/api/campagne/invasion', retoucher)
    await ouvrirLInvasion(page)
    await page.waitForSelector('.inv-bord-bataille')
    await page.waitForTimeout(2800)
    if (!(await page.textContent('.inv-bord-bataille-jauge'))?.includes('encore un résistant')) throw new Error('la jauge pleine à deux résistants devait dire « encore un résistant »')
    if (await page.$('.inv-bord-bataille.pleine')) throw new Error('la jauge pleine à deux résistants ne doit pas passer en or')
    await photo(page, '31-bord-bataille-un-de-moins')
    await page.unroute('**/api/campagne/invasion', retoucher)
  }
  for (const i of [7, 9]) await assaut(figurants[i], 'chine', 'chine', [8, 9])
  CampagneStore.tirageDeBreche = () => true
  await assaut(ben, 'chine', 'chine', [9])
  CampagneStore.tirageDeBreche = () => false
  // L'accueil l'annonce à la place de l'affiche, tant qu'un assaut l'attend : « Bataille aujourd'hui : la Chine ».
  await page.goto(`${banc.url}/`)
  await page.waitForSelector('.inv-bandeau-bataille')
  if (!(await page.textContent('.inv-bandeau-bataille .affiche-titre'))?.includes('la Chine')) throw new Error('l’accueil n’annonce pas la bataille de Chine')
  await photo(page, '40-accueil-bataille')
  await mesurerLEpingle(page, 'avec l’annonce de la bataille')
  await ouvrirLInvasion(page)
  await page.waitForSelector('.inv-repere')
  await page.waitForTimeout(2800)
  // Sa charge reste à mener : la pastille d'or du vote sur la ligne de la bataille.
  if (!(await page.$('.inv-bord-bataille .inv-pastille-de-la-charge'))) throw new Error('la ligne de la bataille doit porter la pastille de la charge qui reste à mener')
  await photo(page, '31-bord-bataille')
  await mesurerLaCarte(page, 'le jour de la bataille')
  // Toucher la ligne de la bataille vole à son territoire et ouvre sa fiche : la charge en grand, choisie d'office.
  await page.click('.inv-bord-bataille')
  await page.waitForSelector('.inv-choix-bataille')
  await page.waitForTimeout(1300)
  await attendreLeGeste(page, 'Mener la charge', 'la Chine, la charge à mener')
  await photo(page, '32-fiche-bataille')
  await mesurerLaFiche(page, 'la Chine, la charge à mener sur un bastion à trois fronts, une brèche, le plus long nom de front', BASTION_AU_PLUS)
  await page.click('.inv-fiche-i')
  await page.waitForSelector('.inv-fiche .inv-infos')
  await photo(page, '32-fiche-bataille-details')
  await page.click('.inv-fiche-i')
  // Sa charge : trois vies, « question 7 » sans « sur 24 », la marche de la question ; la troisième erreur la finit.
  await page.click('.inv-fiche .sous-le-pouce .btn-primary')
  await page.waitForSelector('.epreuve .ans-btn')
  {
    const fautes = [2, 9, 15]
    for (let i = 0; i < 24; i++) {
      await page.waitForSelector('.epreuve .ans-btn')
      const tete = String((await page.textContent('.quiz-topbar')) ?? '')
      if (!(await page.$('.quiz-topbar .vies'))) throw new Error('la charge doit montrer ses trois vies')
      if (!tete.includes(`question\u00a0${i + 1}`) || tete.includes('/') || tete.includes(' sur ')) throw new Error(`la tête de la charge : « question ${i + 1} », sans total — lu « ${tete} »`)
      if (i === 0) await photo(page, '33-charge-question-1')
      if (i === 6) await photo(page, '33-charge-question-7')
      const textes: string[] = await page.$$eval('.ans-btn .ans-text', (els: any[]) => els.map(e => String(e.textContent ?? '')))
      const bonne = textes.findIndex(t => t.startsWith('Bonne'))
      await page.locator('.ans-btn').nth(fautes.includes(i) ? (bonne + 1) % textes.length : bonne).click()
      await page.waitForSelector('.result-banner')
      if (i === 15) await photo(page, '33-charge-troisieme-erreur')
      const suite = page.locator('.sous-le-pouce .btn-primary')
      const texte = await suite.textContent()
      await suite.click()
      if (texte?.includes('elle a fait')) break
    }
  }
  await page.waitForSelector('.inv-detail')
  await photo(page, '33-fin-bataille')
  await photo(page, '33-fin-bataille-entiere', true)
  {
    // Sa fin : ce qui tombera à minuit, la jauge et ce qui manque ; sous le pouce, la carte — une charge ne se relance pas.
    const total = String((await page.textContent('.inv-detail-total')) ?? '')
    if (!total.includes('tombera à minuit')) throw new Error(`la fin de la charge doit dire ce qui tombera à minuit — lu « ${total} »`)
    const pouce = String((await page.locator('.sous-le-pouce .btn').first().textContent()) ?? '')
    if (!pouce.includes('Retour à la carte') || (await page.$('text=Relancer'))) throw new Error(`la fin de la charge : « Retour à la carte » sous le pouce, jamais « Relancer » — lu « ${pouce} »`)
  }
  await page.click('.btn >> text=Retour à la carte')
  await page.waitForSelector('.inv-repere')
  // Menée, son front le dit et ne se choisit plus : un front d'assaut l'est d'office.
  await page.click('.inv-bord-bataille')
  await page.waitForSelector('.inv-choix-bataille')
  await page.waitForTimeout(1300)
  {
    const front = page.locator('.inv-choix-front.de-bataille')
    const dit = String((await front.textContent()) ?? '')
    if (!dit.includes('Ta charge : 13 bonnes réponses') || !(await front.getAttribute('class'))?.includes('verrouille')) throw new Error(`la charge menée, son front le dit et ne se choisit plus — lu « ${dit} »`)
  }
  await attendreLeGeste(page, 'Lancer l’assaut', 'la Chine, la charge menée')
  await photo(page, '34-fiche-charge-menee')
  await mesurerLaFiche(page, 'la Chine, la charge menée', BASTION_AU_PLUS)
  await page.click('.inv-fiche-fermer')
  // Inès laisse sa charge en route : le gros bouton la reprend jusqu'à minuit.
  await charge(figurants[0], 'chine', [], 2)
  const ines = await carteDe(figurants[0])
  if (!(await ines.page.textContent('.inv-bord .sous-le-pouce .btn'))?.includes('Reprendre la charge')) throw new Error('la charge laissée se reprend avant minuit')
  await photo(ines.page, '38-bord-reprendre-la-charge')
  // Malik, ses assauts du jour faits, sa charge reste : le gros bouton la propose, et vole à son lieu — gratuite, jamais
  // l'achat à sa place.
  for (let k = 0; k < 3; k++) await assaut(figurants[1], 'espagne', 'espagne', [...Array(10).keys()])
  {
    const malik = await carteDe(figurants[1])
    if (!(await malik.page.textContent('.inv-bord .sous-le-pouce .btn'))?.includes('Mener la charge')) throw new Error('ses assauts faits, le gros bouton doit proposer la charge')
    await photo(malik.page, '37-bord-mener-la-charge')
    await malik.page.click('.inv-bord .sous-le-pouce .btn')
    await malik.page.waitForSelector('.inv-choix-bataille')
    await malik.page.waitForTimeout(1300)
    await attendreLeGeste(malik.page, 'Mener la charge', 'Malik, ses assauts faits')
    await mesurerLaFiche(malik.page, 'la Chine, ses assauts faits, la charge à mener', BASTION_AU_PLUS)
    // Le lieu tombé dans la journée sous les assauts ordinaires (le 15 décembre 2026) : sa fiche de territoire libre offre
    // encore la charge. Aucune saison d'essai ne libère la Chine ce jour-là : la réponse du serveur retouchée.
    const retoucher = async (route: any) => {
      const reponse = await route.fetch()
      const vraie = await reponse.json()
      const territoires = vraie.territoires.map((t: any) => (t.cle === 'chine' ? { ...t, emprise: 0, libere: { le: vraie.maintenant - 3_600_000, dernier: null, par: 4 } } : t))
      await route.fulfill({ response: reponse, json: { ...vraie, territoires } })
    }
    await malik.page.route('**/api/campagne/invasion', retoucher)
    await ouvrirLInvasion(malik.page)
    await malik.page.waitForSelector('.inv-bord-bataille')
    await malik.page.click('.inv-bord-bataille')
    await malik.page.waitForSelector('.inv-fiche .inv-libere')
    await malik.page.waitForTimeout(1300)
    const libre = String((await malik.page.textContent('.inv-fiche .inv-libere')) ?? '')
    if (!libre.includes('Mener la charge') || !libre.includes('front le plus tenu')) throw new Error(`le lieu libéré dans la journée doit offrir la charge — lu « ${libre} »`)
    await photo(malik.page, '51-lieu-libre-charge')
    await malik.page.unroute('**/api/campagne/invasion', retoucher)
    await malik.ctx.close()
  }
  // Ses deux autres assauts du jour, ailleurs — la charge n'en était pas un — : plus rien de gratuit, la fiche de la
  // bataille, sa charge menée, propose l'achat.
  for (let i = 0; i < 3; i++) await assaut(lea, 'espagne', 'espagne', [...Array(10).keys()])
  await ouvrirLInvasion(page)
  await page.waitForSelector('.inv-repere')
  await page.click('.inv-bord-bataille')
  await page.waitForSelector('.inv-choix-bataille')
  await page.waitForTimeout(1300)
  await attendreLeGeste(page, 'Un assaut de plus', 'la Chine, la charge menée et les assauts faits')
  await photo(page, '34-fiche-bataille-achat')
  await mesurerLaFiche(page, 'la Chine, la charge menée et l’assaut à acheter', BASTION_AU_PLUS)
  await page.click('.inv-fiche .sous-le-pouce .btn-primary')
  await page.waitForSelector('.inv-achat')
  await photo(page, '34-fiche-bataille-confirmer')
  await mesurerLaFiche(page, 'la Chine, la charge menée et l’achat à confirmer', BASTION_AU_PLUS)
  await page.click('.inv-achat .btn:not(.btn-primary)')
  await page.click('.inv-fiche-fermer')
  // La liste des fronts, le chemin du clavier : la bataille d'abord.
  await page.click('.inv-bord-volets button >> text=Fronts')
  await page.waitForSelector('.carte-feuille .inv-ligne')
  await photo(page, '35-fronts-bataille')
  await page.keyboard.press('Escape')
  // Le lendemain, la chronique : la bataille, son Général et son thème, puis son issue à minuit.
  horloge.t = a(4, 9)
  await ouvrirLInvasion(page, '#chronique')
  await page.waitForSelector('.carte-feuille .inv-chronique-jour')
  await photo(page, '36-chronique-bataille')
  await page.keyboard.press('Escape')
  // La chronique fermée, la carte au repos : le dénouement de la bataille d'hier, une fois par jour sur ce téléphone.
  // Il tient sans défiler, ses figurants et son Général compris ; refermé, il ne revient pas à la visite suivante.
  await page.waitForSelector('.inv-denouement')
  await page.waitForTimeout(2600)
  await photo(page, '39-denouement-gagnee')
  const deborde = await page.$eval('.inv-denouement .inv-tuto-carte', (e: any) => Number(e.scrollHeight) - Number(e.clientHeight))
  if (deborde > 0) throw new Error(`le dénouement défile de ${deborde} px en 360 × 640`)
  console.log(`  le dénouement : ${await page.$$eval('.inv-denouement-presents li', (l: any[]) => l.length)} pastilles, sans défiler`)
  await page.click('.inv-denouement .inv-tuto-suivant')
  await ouvrirLInvasion(page)
  await page.waitForSelector('.inv-repere')
  await page.waitForTimeout(800)
  if (await page.$('.inv-denouement')) throw new Error('le dénouement vu revient à la visite suivante')
  // Passé minuit, la charge d'Inès est finie : plus rien à reprendre — ni le gros bouton, ni la fiche.
  {
    await ouvrirLInvasion(ines.page)
    for (const geste of ['.inv-denouement .inv-tuto-suivant']) if (await ines.page.$(geste)) await ines.page.click(geste)
    await ines.page.waitForSelector('.inv-bord')
    await ines.page.waitForTimeout(800)
    if ((await ines.page.textContent('.inv-bord'))?.includes('Reprendre')) throw new Error('la charge d’hier ne se reprend pas : « Reprendre » sur le tableau de bord')
    await photo(ines.page, '38-lendemain-sans-reprise')
    await ines.ctx.close()
  }
  // Au pire : dix présents aux prénoms longs, « et 14 autres », un Général, un titre sur deux lignes — gagnée, puis tenue,
  // que la saison d'essai ne joue pas —, en 360 × 640 et en 320 × 568, où la carte se coupait en haut et en bas, le Général
  // du jour sous le bouton (le 13 décembre 2026). La vraie page, la réponse du serveur retouchée en route : aucune saison
  // d'essai n'amène vingt-quatre résistants sur une bataille. Des figurants, jamais de vrais joueurs.
  {
    const visages = ['🦊', '🐼', '🦄', '🐙', '🐻', '🦁', '🐸', '🦋', '🐰', '🐶']
    const presents = ['Jean-Baptiste', 'Marie-Christine', 'Camille (2)', 'Léa', 'Maximilien', 'Anne-Sophie', 'Tom', 'Clémentine', 'Jade', 'Pierre-Antoine'].map((prenom, i) => ({ id: `pire-${i}`, prenom, avatar: visages[i] }))
    const retenu = await page.evaluate(() => (globalThis as any).localStorage.getItem('invasion:denouement-vu'))
    for (const [largeur, hauteur] of [[360, 640], [320, 568]] as const) {
      for (const issue of ['gagnee', 'tenue'] as const) {
        const hier = { jour: `au-pire-${issue}-${largeur}`, territoire: 'amerique-du-sud', sujet: 'noel-decors', issue, bonus: 2, justes: issue === 'gagnee' ? 212 : 131, objectif: 168, tombe: issue === 'gagnee' ? 1320 : 486, general: presents[1], presents, autres: 14 }
        const retoucher = async (route: any) => {
          const reponse = await route.fetch()
          await route.fulfill({ response: reponse, json: { ...(await reponse.json()), hier } })
        }
        await page.route('**/api/campagne/invasion', retoucher)
        await page.setViewportSize({ width: largeur, height: hauteur })
        await ouvrirLInvasion(page)
        await page.waitForSelector('.inv-denouement')
        await page.waitForTimeout(2600)
        const trop = await page.$eval('.inv-denouement .inv-tuto-carte', (e: any) => Number(e.scrollHeight) - Number(e.clientHeight))
        if (trop > 0) throw new Error(`le dénouement au pire (${issue}) défile de ${trop} px en ${largeur} × ${hauteur}`)
        if (issue === 'tenue' && largeur === 360) await photo(page, '39-denouement-tenue')
        if (issue === 'gagnee' && largeur === 320) await photo(page, '39-denouement-au-pire-320')
        await page.unroute('**/api/campagne/invasion', retoucher)
      }
    }
    console.log('  le dénouement au pire : dix présents, « et 14 autres », gagnée et tenue, sans défiler en 360 × 640 ni en 320 × 568')
    // Le vrai dénouement reste vu : la suite du rendu rouvre la carte sans lui.
    await page.evaluate((cle: string | null) => cle && (globalThis as any).localStorage.setItem('invasion:denouement-vu', cle), retenu)
    await page.setViewportSize({ width: 360, height: 640 })
  }

  // Au QG, la saison en cours, « Régler » ouvert sur elle — au téléphone, puis en 1366 × 768.
  for (const [largeur, hauteur] of [
    [360, 640],
    [1366, 768],
  ] as const) {
    const ctx = await navigateur.newContext({ viewport: { width: largeur, height: hauteur }, deviceScaleFactor: largeur > 400 ? 1 : 2 })
    const [nom, valeur] = admin.split('=')
    await ctx.addCookies([{ name: nom, value: valeur, url: banc.url }])
    const qg = await ctx.newPage()
    qg.on('pageerror', (e: Error) => console.error('[page]', e.message))
    await qg.goto(`${banc.url}/admin#invasion`)
    await qg.waitForSelector('.inv-qg-anneaux')
    // Les batailles de la saison, dépliées : jour, thème, Général et voix, lieu, jauge, issue.
    await qg.click('.inv-qg-batailles summary')
    await photo(qg, `15-qg-${largeur}`, true)
    await qg.click('.salon-geste >> text=Régler')
    await qg.waitForSelector('h2 >> text=Régler la saison')
    await photo(qg, `15-qg-regler-${largeur}`)
    // Le réglage du troisième jour : la saison d'essai a déjà atteint les anneaux du compagnon (« plus rien à régler ») ;
    // une saison qui traîne, la réponse du serveur retouchée en route — un réglage proposé, son geste, puis « Régler »
    // ouvert avec les valeurs proposées déjà écrites. Rien ne part au serveur.
    const retoucher = async (route: any) => {
      const reponse = await route.fetch()
      const corps = await reponse.json()
      const s0 = corps.saisons[0]
      const emprise = { ...s0.emprise, 3: 220, 4: 260, 5: 660 }
      const lecture = { ...s0.lecture, jour: 4, parJour: 180, paliers: s0.lecture.paliers.map((p: any) => (p.atteint ? p : { ...p, jour: p.objet === 'fond' ? 9 : null })), proposition: { facteur: 0.5, anneaux: [3, 4, 5], emprise, sens: 'alleger' }, pourquoi: null }
      await route.fulfill({ response: reponse, json: { ...corps, saisons: [{ ...s0, lecture }, ...corps.saisons.slice(1)] } })
    }
    await qg.route('**/api/admin/invasion', retoucher)
    // Une page neuve : à la même adresse, seul le fragment changerait, et rien ne se relirait.
    await qg.goto('about:blank')
    await qg.goto(`${banc.url}/admin#invasion`)
    await qg.waitForSelector('.inv-qg-lecture .salon-geste')
    await qg.$eval('.inv-qg-lecture', (e: any) => e.scrollIntoView({ block: 'center' }))
    await photo(qg, `42-qg-reglage-propose-${largeur}`)
    await qg.click('.inv-qg-lecture .salon-geste')
    await qg.waitForSelector('h2 >> text=Régler la saison')
    const ecrit = await qg.$$eval('.inv-qg-anneaux input', (l: any[]) => l.map(i => String(i.value)))
    if (ecrit[2] !== '220' || ecrit[3] !== '260') throw new Error(`« Préparer ce réglage » n’écrit pas l’emprise proposée : ${ecrit.join(', ')}`)
    await photo(qg, `42-qg-reglage-prepare-${largeur}`)
    await qg.unroute('**/api/admin/invasion', retoucher)
    await ctx.close()
  }

  // La saison close : la carte figée et sa plaque, trois jours encore.
  horloge.t = a(17, 10)
  await ouvrirLInvasion(page)
  await page.waitForSelector('.inv-repere')
  await photo(page, '14-carte-close')
  await page.click('.btn >> text=La plaque de la saison')
  await page.waitForSelector('.carte-feuille .inv-plaque')
  await photo(page, '14-plaque')
  // Passé ses trois jours, l'épingle s'en va.
  horloge.t = a(20, 10)
  await sansLInvasion(page, '16-apres-trois-jours')
  } // `SEULEMENT=arrivee` : la suite n'est pas photographiée.
} finally {
  await navigateur.close()
  await banc.close()
}
