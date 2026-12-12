// L'arrivée des Amnésiens — maquette animée, deuxième version (le 12 décembre 2026). Tout se pose par une fonction du
// temps (`poser(t)`), comme le montage de la vidéo de promotion : la même seconde donne toujours la même image, et la
// vidéo se photographie image par image.
//
// La trame, A + B : le signal pirate brouille l'accueil ; le chef rit, menace, oublie le mot de sa propre menace, que
// son second lui souffle ; le casse en trois coupes, la jauge qui monte ; le second, pris sur le fait, dit le clin d'œil
// à Astérix (le souhait du propriétaire) ; le chef ordonne d'aspirer « l'appli du savoir » ; l'accueil s'engouffre
// morceau par morceau dans l'épingle de l'Invasion ; la carte s'ouvre, et « L'irréductible, c'est toi. »
'use strict'

// ── La trame : chaque moment, son début (en secondes) ─────────────────────
const COUPE = 1.85
const T = { accueil: 0, brouillage: 0.6, mouahaha: 1.9, menace: 4.8, oubli: 7.7, souffle: 9.9, voila: 11.8, casse: 14.4 }
T.encore = T.casse + 3 * COUPE
T.resiste = T.encore + 3.45
T.quoi = T.resiste + 3.0
T.ordre = T.quoi + 1.25
T.vortex = T.ordre + 2.7
T.carte = T.vortex + 3.3
T.toi = T.carte + 0.75
T.fin = T.toi + 2.6
const DUREE = T.fin

/** Les trois prises du casse : où, ce qu'ils emportent, ce qu'ils crient, où monte leur jauge. */
const PRISES = [
  { lieu: 'Grèce', ancre: [1916, 1078], zoom: 1.25, prise: 'a² + b²', bulle: 'Le théorème de Pythagore !', jauge: 34 },
  { lieu: 'Pays nordiques', ancre: [1834, 508], zoom: 1.0, prise: '🦌', bulle: 'Les rennes du père Noël !', jauge: 68 },
  { lieu: 'Chez toi', ancre: [1584, 923], zoom: 2.1, prise: '🔑', bulle: 'Et où tu as mis tes clés !', jauge: 97 },
]

/** Les bulles : de quand à quand, leur texte, où elles se posent (le centre, le haut), vers qui elles pointent. */
const BULLES = [
  { de: T.mouahaha + 0.6, a: T.menace, texte: 'Mouahaha ! Terriens !', x: 180, y: 104, vers: 'bas' },
  { de: T.menace + 0.15, a: T.oubli, texte: 'Nous allons voler tout votre…', x: 180, y: 86, vers: 'bas' },
  { de: T.oubli + 0.5, a: T.souffle, texte: '…votre… euh…', x: 180, y: 112, vers: 'bas' },
  { de: T.souffle + 0.4, a: T.voila, texte: 'Savoir, chef.', x: 258, y: 338, vers: 'bas', pointe: '58%' },
  { de: T.voila + 0.1, a: T.casse, texte: 'Voilà ! Tout votre SAVOIR !', x: 180, y: 86, vers: 'bas' },
  ...PRISES.map((p, i) => ({ de: T.casse + i * COUPE + 0.12, a: T.casse + (i + 1) * COUPE, texte: p.bulle, x: 180, y: 536, vers: 'sans' })),
  // Le clin d'œil à Astérix, en deux bulles : d'une traite, la phrase ne tient pas sur un téléphone.
  { de: T.encore + 0.5, a: T.resiste, texte: 'Chef… un village peuplé d’irréductibles Gaulois…', x: 172, y: 282, vers: 'bas', pointe: '26%', large: 290 },
  { de: T.resiste, a: T.quoi, texte: '…résiste encore et toujours à l’envahisseur !', x: 172, y: 282, vers: 'bas', pointe: '26%', large: 290 },
  { de: T.quoi + 0.08, a: T.ordre, texte: 'QUOI ?!', x: 262, y: 262, vers: 'bas' },
  { de: T.ordre + 0.1, a: T.vortex, texte: 'Alors aspirez leur appli du savoir !', x: 196, y: 236, vers: 'bas', pointe: '74%', large: 250 },
]

// ── Les outils ────────────────────────────────────────────────────────────
const borne = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
/** L'avancée de `t` entre `a` et `b`, de 0 à 1. */
const entre = (t, a, b) => borne((t - a) / (b - a))
const doux = p => p * p * (3 - 2 * p)
const sortie = p => 1 - Math.pow(1 - p, 3)
/** Un rebond qui dépasse un peu avant de se poser. */
const rebond = p => {
  const c = 1.9
  return 1 + (c + 1) * Math.pow(p - 1, 3) + c * Math.pow(p - 1, 2)
}
const mix = (a, b, p) => a + (b - a) * p
const $ = id => document.getElementById(id)
const voir = (el, oui, opacite = 1) => {
  el.style.display = oui ? '' : 'none'
  if (oui) el.style.opacity = String(opacite)
}
/** Un nombre au hasard, toujours le même pour le même grain. */
const hasard = n => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453
  return x - Math.floor(x)
}

// ── Les pièces ────────────────────────────────────────────────────────────
const el = {}
for (const id of ['accueil', 'bandes', 'teinte', 'balayage', 'tampon', 'transmission', 'chef', 'second', 'casse', 'monde', 'lieu', 'voleur', 'prise', 'lumiere', 'surpris', 'stupeur', 'jauge', 'bulle', 'vortex', 'blocs', 'nuit', 'spirale', 'trou', 'epingle', 'carte-finale', 'final', 'halo', 'flash', 'passer']) el[id] = $(id)
const BANDES = 14
for (let i = 0; i < BANDES; i++) {
  const b = document.createElement('i')
  const h = 640 / BANDES
  b.style.top = `${i * h}px`
  b.style.height = `${h + 0.5}px`
  b.style.backgroundPosition = `0 ${-i * h}px`
  el.bandes.appendChild(b)
}

// L'épingle de l'Invasion sur l'accueil, à droite de « Seul » : c'est elle qui aspire tout.
const EPINGLE = [316, 218.5]
// L'accueil en morceaux — sa tête, ses bandeaux, chaque bouton, son menu : « même l'application du savoir se fait
// absorber » (le propriétaire). [x, y, largeur, hauteur], lus sur la capture en 360 × 640.
const MORCEAUX = [
  [0, 0, 360, 86], // l'avatar, le prénom, le niveau, « Amis »
  [16, 90, 328, 58], // « À la une »
  [16, 150, 328, 50], // les missions du jour
  [16, 206, 270, 28], // « Seul »
  [16, 238, 328, 51], // la campagne
  [16, 289, 328, 49], // le quiz du jour
  [16, 338, 328, 48], // le défi de la semaine
  [16, 386, 328, 49], // les duels
  [16, 435, 328, 52], // le Cabinet de curiosités
  [16, 488, 328, 26], // « Entre amis »
  [16, 514, 165, 56], // créer un salon
  [181, 514, 163, 56], // rejoindre une soirée
  [0, 574, 360, 66], // le menu
]
const blocs = MORCEAUX.map(([x, y, l, h]) => {
  const b = document.createElement('i')
  Object.assign(b.style, { left: `${x}px`, top: `${y}px`, width: `${l}px`, height: `${h}px`, backgroundPosition: `${-x}px ${-y}px` })
  el.blocs.appendChild(b)
  const cx = x + l / 2 - EPINGLE[0]
  const cy = y + h / 2 - EPINGLE[1]
  return { el: b, cx, cy, rayon: Math.hypot(cx, cy), angle: Math.atan2(cy, cx) }
})
// Les plus proches de l'épingle partent les premiers.
const ORDRE = [...blocs].sort((a, b) => a.rayon - b.rayon)
const DEPART_DES_BLOCS = 0.55
const ECART_DES_BLOCS = 0.15
const VOL_D_UN_BLOC = 0.85

// La spirale du vortex : six bras en spirale logarithmique, d'or et de vert d'eau, fins au centre et larges au bord.
{
  const svg = el.spirale.querySelector('svg')
  const NS = 'http://www.w3.org/2000/svg'
  const BRAS = 6
  for (let b = 0; b < BRAS; b++) {
    const depart = (b / BRAS) * Math.PI * 2
    // Chaque bras en tronçons, de plus en plus larges et de plus en plus pâles : un trait SVG n'a qu'une épaisseur.
    for (let k = 0; k < 16; k++) {
      const points = []
      for (let i = 0; i <= 7; i++) {
        const u = (k + i / 6) / 16
        const r = 16 * Math.pow(430 / 16, u)
        const a = depart + u * Math.PI * 2.6
        points.push(`${(r * Math.cos(a)).toFixed(1)},${(r * Math.sin(a)).toFixed(1)}`)
      }
      const trait = document.createElementNS(NS, 'polyline')
      trait.setAttribute('points', points.join(' '))
      trait.setAttribute('fill', 'none')
      trait.setAttribute('stroke', b % 2 ? '#fbe7b5' : '#8ff3e2')
      trait.setAttribute('stroke-width', (2 + 26 * Math.pow(k / 15, 1.6)).toFixed(1))
      trait.setAttribute('stroke-linecap', 'butt')
      trait.setAttribute('opacity', (0.9 * Math.pow(1 - k / 16, 0.8)).toFixed(3))
      svg.appendChild(trait)
    }
  }
  svg.style.filter = 'blur(1.6px)'
}
const poses = (perso, pose) => {
  for (const img of perso.querySelectorAll('img[data-pose]')) img.style.display = img.dataset.pose === pose ? '' : 'none'
}

// ── La fonction du temps ──────────────────────────────────────────────────
function poser(t) {
  // L'accueil, puis le signal qui le brouille.
  voir(el.accueil, t < T.mouahaha + 0.2)
  const brouille = t >= T.brouillage && t < T.mouahaha + 0.25
  voir(el.bandes, brouille)
  if (brouille) {
    const force = t < T.mouahaha ? entre(t, T.brouillage, T.brouillage + 0.9) : 1
    const pas = Math.floor(t / 0.07)
    ;[...el.bandes.children].forEach((b, i) => {
      const saute = hasard(pas * 17 + i) < 0.22 + 0.5 * force
      b.style.transform = `translateX(${saute ? (hasard(pas * 31 + i * 7) - 0.5) * 46 * force : 0}px)`
      b.style.opacity = hasard(pas * 5 + i * 3) < 0.08 * force ? '0.25' : '1'
    })
  }
  voir(el.teinte, t >= T.brouillage && t < T.mouahaha + 0.25, 0.75 * entre(t, T.brouillage, T.mouahaha))
  voir(el.balayage, t >= T.brouillage && t < T.casse, t < T.mouahaha ? 0.7 * entre(t, T.brouillage, T.brouillage + 0.6) : 0.5)
  voir(el.tampon, t >= T.brouillage + 0.3 && t < T.mouahaha && (t - T.brouillage) % 0.42 < 0.3)

  // La transmission : le chef monte, rit, menace, oublie ; son second lui souffle.
  const enTransmission = t >= T.mouahaha && t < T.casse
  voir(el.transmission, enTransmission, entre(t, T.mouahaha, T.mouahaha + 0.25))
  if (enTransmission) {
    const pose = t < T.menace ? 'rire' : t < T.oubli ? 'menace' : t < T.voila ? 'oubli' : 'rire'
    poses(el.chef, pose)
    let y = 0
    let r = 0
    let s = 1
    if (t < T.menace) {
      // Il monte du bas, puis rit : tout le buste tressaute.
      y = mix(470, 0, rebond(entre(t, T.mouahaha + 0.05, T.mouahaha + 0.65)))
      const rit = entre(t, T.mouahaha + 0.6, T.mouahaha + 0.8)
      y -= rit * 9 * Math.abs(Math.sin((t - T.mouahaha) * Math.PI * 4.6))
      r = rit * 1.4 * Math.sin((t - T.mouahaha) * Math.PI * 4.6)
    } else if (t < T.oubli) {
      // Il se penche vers nous, sûr de lui.
      s = mix(1, 1.08, sortie(entre(t, T.menace, T.menace + 0.5)))
      y = 4 * Math.sin((t - T.menace) * 2.2)
    } else if (t < T.voila) {
      // Le trou : tout s'arrête une demi-seconde, puis il se gratte la tête.
      s = 1.08
      const apres = Math.max(0, t - T.oubli - 0.5)
      r = 1.6 * Math.sin(apres * 5.2) * Math.min(1, apres * 2)
    } else {
      const pop = entre(t, T.voila, T.voila + 0.35)
      s = mix(1.2, 1.04, sortie(pop))
      y = -10 * Math.abs(Math.sin((t - T.voila) * Math.PI * 4.6))
      r = 1.4 * Math.sin((t - T.voila) * Math.PI * 4.6)
    }
    el.chef.style.transform = `translateY(${y.toFixed(2)}px) rotate(${r.toFixed(2)}deg) scale(${s.toFixed(4)})`
    // Le second glisse de la droite, souffle, puis rit avec son chef.
    voir(el.second, t >= T.souffle)
    if (t >= T.souffle) {
      poses(el.second, t < T.voila ? 'souffle' : 'rire')
      const x = mix(240, 0, rebond(entre(t, T.souffle, T.souffle + 0.45)))
      const by = t >= T.voila ? -7 * Math.abs(Math.sin((t - T.voila) * Math.PI * 5.2)) : 3 * Math.sin((t - T.souffle) * 3)
      el.second.style.transform = `translate(${x.toFixed(2)}px, ${by.toFixed(2)}px)`
    }
  }

  // Le casse : trois coupes, la jauge qui monte ; puis la lumière qui reste, et l'ordre du chef.
  const enCasse = t >= T.casse && t < T.vortex
  voir(el.casse, enCasse)
  let jauge = 0
  if (enCasse) {
    const k = Math.min(PRISES.length - 1, Math.floor((t - T.casse) / COUPE))
    const coupe = t < T.encore
    const p = coupe ? PRISES[k] : null
    const dans = coupe ? (t - T.casse - k * COUPE) / COUPE : 0
    // La carte : serrée sur le lieu de la prise, puis large sur la France.
    const large = entre(t, T.encore, T.encore + 0.5)
    const ancre = coupe ? p.ancre : [1584, 923]
    const zoom = coupe ? p.zoom * (1 + 0.04 * dans) : mix(1.5, 0.95, sortie(large))
    const derive = coupe ? (k % 2 ? 1 : -1) * 14 * dans : 0
    el.monde.style.transform = `translate(${(180 - ancre[0] * zoom + derive).toFixed(2)}px, ${(300 - ancre[1] * zoom).toFixed(2)}px) scale(${zoom.toFixed(4)})`
    voir(el.lieu, coupe)
    voir(el.voleur, coupe)
    if (coupe) {
      el.lieu.textContent = p.lieu
      const sens = k % 2 ? -1 : 1
      const x = mix(-300, 372, dans)
      const y = 9 * Math.sin(dans * Math.PI * 6)
      // Vers la gauche, il se retourne — sa prise, elle, reste à l'endroit.
      el.voleur.style.transform = sens > 0 ? `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) rotate(-4deg)` : `translate(${(72 - x).toFixed(2)}px, ${y.toFixed(2)}px) scaleX(-1) rotate(-4deg)`
      const contenu = el.prise.firstElementChild
      contenu.textContent = p.prise
      contenu.className = /[a-z]/.test(p.prise) ? '' : 'emoji'
      contenu.style.transform = sens > 0 ? 'rotate(4deg)' : 'scaleX(-1) rotate(4deg)'
      const avant = k === 0 ? 0 : PRISES[k - 1].jauge
      jauge = mix(avant, p.jauge, doux(entre(dans, 0.25, 0.7)))
    } else {
      // Leur premier recul : un cran de moins quand le chef comprend qu'il reste quelqu'un.
      jauge = t < T.quoi ? 97 : 96
    }
    // La lumière qui reste, sur la France : le village.
    const reste = t >= T.encore
    voir(el.lumiere, reste)
    if (reste) el.lumiere.style.transform = `scale(${(0.26 * (1 + 0.12 * Math.sin((t - T.encore) * 6.5))).toFixed(4)})`
    // Le second, pris sur le fait ; le chef n'en revient pas, puis donne son ordre, le doigt vers nous.
    voir(el.surpris, reste)
    if (reste) {
      const saut = rebond(entre(t, T.encore + 0.05, T.encore + 0.45))
      el.surpris.style.transform = `translateY(${mix(260, 0, saut).toFixed(2)}px)`
    }
    voir(el.stupeur, t >= T.quoi)
    if (t >= T.quoi) {
      poses(el.stupeur, t < T.ordre ? 'stupeur' : 'menace')
      const pop = rebond(entre(t, T.quoi, T.quoi + 0.32))
      const tremble = t < T.ordre ? 3 * Math.sin((t - T.quoi) * 40) * (1 - entre(t, T.quoi, T.quoi + 0.7)) : 0
      const penche = t >= T.ordre ? mix(1, 1.1, sortie(entre(t, T.ordre, T.ordre + 0.4))) : 1
      el.stupeur.style.transform = `translate(${tremble.toFixed(2)}px, ${mix(300, 0, pop).toFixed(2)}px) scale(${penche.toFixed(4)})`
    }
  }
  // La jauge du jeu : elle monte ici ; on la verra descendre à chaque bonne réponse.
  const avecJauge = t >= T.casse && t < T.vortex
  voir(el.jauge, avecJauge, t >= T.encore && (t - T.encore) % 0.5 < 0.12 ? 0.45 : 1)
  if (avecJauge) {
    el.jauge.querySelector('b').textContent = `${Math.round(jauge)} %`
    el.jauge.querySelector('u').style.width = `${jauge.toFixed(1)}%`
  }

  // Les bulles : entières d'un coup, avec un petit rebond.
  const b = BULLES.find(x => t >= x.de && t < x.a)
  voir(el.bulle, !!b)
  if (b) {
    el.bulle.textContent = b.texte
    el.bulle.className = `bulle ${b.vers === 'sans' ? 'sans' : b.vers === 'haut' ? 'vers-haut' : 'vers-bas'}`
    el.bulle.style.setProperty('--pointe', b.pointe || '50%')
    const p = entre(t, b.de, b.de + 0.2)
    el.bulle.style.left = `${b.x}px`
    el.bulle.style.top = `${b.y}px`
    el.bulle.style.width = b.large ? `${b.large}px` : 'max-content'
    el.bulle.style.transform = `translateX(-50%) scale(${mix(0.6, 1, rebond(p)).toFixed(4)})`
    el.bulle.style.opacity = String(entre(t, b.de, b.de + 0.1))
  }

  // Le vortex : l'accueil revient, tremble, puis s'engouffre morceau par morceau dans l'épingle de l'Invasion — le
  // menu, les boutons, les titres : c'est l'application du savoir qu'ils aspirent.
  const enVortex = t >= T.vortex
  voir(el.vortex, enVortex)
  if (enVortex) {
    const tau = t - T.vortex
    const fin = T.carte - T.vortex
    let avales = 0
    ORDRE.forEach((bloc, i) => {
      const q = entre(tau, DEPART_DES_BLOCS + i * ECART_DES_BLOCS, DEPART_DES_BLOCS + i * ECART_DES_BLOCS + VOL_D_UN_BLOC)
      const e = Math.pow(q, 1.7)
      // Avant de partir, tout tremble ; puis chaque morceau file en spirale vers l'épingle, en tournant et en rétrécissant.
      const frisson = q === 0 ? entre(tau, 0.1, DEPART_DES_BLOCS) * 1.4 : 0
      const r = bloc.rayon * (1 - e)
      const a = bloc.angle + 2.4 * e
      const dx = r * Math.cos(a) - bloc.cx + frisson * Math.sin(tau * 60 + i * 2.1)
      const dy = r * Math.sin(a) - bloc.cy + frisson * Math.cos(tau * 53 + i * 1.3)
      bloc.el.style.transform = `translate(${dx.toFixed(2)}px, ${dy.toFixed(2)}px) rotate(${(300 * e).toFixed(2)}deg) scale(${Math.max(0, 1 - 0.98 * e).toFixed(4)})`
      bloc.el.style.opacity = String(1 - entre(q, 0.85, 1))
      bloc.el.style.filter = q > 0 ? `brightness(${(1 + 0.5 * q).toFixed(3)})` : ''
      if (q >= 1) avales += 1
    })
    // La nuit gagne l'écran à mesure que l'application s'en va.
    const vide = entre(tau, DEPART_DES_BLOCS, DEPART_DES_BLOCS + ORDRE.length * ECART_DES_BLOCS + VOL_D_UN_BLOC)
    voir(el.nuit, true, doux(vide))
    const present = Math.pow(Math.sin(Math.PI * borne(entre(tau, 0.2, fin + 0.1))), 0.55)
    el.spirale.style.opacity = String(0.9 * present)
    el.spirale.style.transform = `rotate(${(-300 * Math.pow(tau, 1.5)).toFixed(2)}deg) scale(${mix(1.25, 0.45, Math.pow(vide, 1.4)).toFixed(4)})`
    voir(el.trou, true, present)
    el.trou.style.transform = `scale(${mix(0.5, 1.4, vide).toFixed(4)})`
    // L'épingle grossit de ce qu'elle avale, bat, puis déglutit.
    const gorgee = entre(tau, fin - 0.32, fin)
    const taille = 1 + 0.07 * avales + 0.12 * Math.sin(tau * 15) * (1 - gorgee) + 0.9 * Math.sin(Math.PI * gorgee)
    el.epingle.style.transform = `scale(${taille.toFixed(4)})`
  }
  // La carte s'ouvre depuis l'épingle ; puis c'est à toi.
  voir(el['carte-finale'], t >= T.carte)
  if (t >= T.carte) el['carte-finale'].style.clipPath = `circle(${(820 * sortie(entre(t, T.carte, T.carte + 0.8))).toFixed(1)}px at ${EPINGLE[0]}px ${EPINGLE[1]}px)`
  voir(el.final, t >= T.toi, entre(t, T.toi, T.toi + 0.35))
  if (t >= T.toi) {
    el.halo.style.transform = `scale(${rebond(entre(t, T.toi + 0.05, T.toi + 0.5)).toFixed(4)})`
    el.final.querySelector('p').style.opacity = String(entre(t, T.toi + 0.35, T.toi + 0.75))
    const bouton = el.final.querySelector('span')
    bouton.style.opacity = String(entre(t, T.toi + 0.9, T.toi + 1.2))
    bouton.style.transform = `translateY(${mix(18, 0, sortie(entre(t, T.toi + 0.9, T.toi + 1.3))).toFixed(2)}px)`
  }

  // Les éclairs de coupe.
  const eclair = Math.max(1 - entre(t, T.casse, T.casse + 0.14), t >= T.carte - 0.06 ? 1 - entre(t, T.carte - 0.06, T.carte + 0.22) : 0)
  voir(el.flash, (t >= T.casse && t < T.casse + 0.14) || (t >= T.carte - 0.06 && t < T.carte + 0.22), 0.85 * eclair)
  // « Passer » n'arrive qu'avec la transmission : la première seconde doit avoir l'air d'une vraie panne.
  voir(el.passer, t >= T.mouahaha && t < T.vortex)
}

window.poser = poser
window.DUREE = DUREE
window.T = T
poser(0)
// À l'œil, dans un navigateur : `index.html?jouer` la joue en boucle.
if (location.search.includes('jouer')) {
  const t0 = performance.now()
  const tour = () => {
    poser(((performance.now() - t0) / 1000) % (DUREE + 0.8))
    requestAnimationFrame(tour)
  }
  requestAnimationFrame(tour)
}
