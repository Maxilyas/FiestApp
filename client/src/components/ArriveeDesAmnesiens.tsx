// L'arrivée des Amnésiens : l'animation qui présente l'Invasion (la maquette validée par le propriétaire le
// 12 décembre 2026, « Maquette parfaite ! » — `retours/2026-12-12/l-arrivee-des-amnesiens/`). Le signal pirate brouille
// le vrai accueil ; le chef rit, menace, oublie le mot de sa propre menace, que son second lui souffle ; le casse en trois
// coupes, la jauge qui monte ; le second, pris sur le fait, dit le clin d'œil à Astérix ; le chef ordonne d'aspirer
// « l'appli du savoir », et c'est le vrai accueil qui s'engouffre, bloc par bloc, en spirale, dans la vraie épingle de
// l'Invasion — « comme si même l'application du savoir se faisait absorber » ; puis la carte s'ouvre depuis l'épingle :
// « L'irréductible, c'est toi. », « Défendre la Terre ». Sans un son (« Son coupé par défaut »).
//
// Tout se pose par une fonction pure du temps (`poser`, `arrivee-des-amnesiens.ts`), appliquée à la main à chaque image —
// jamais par React, qui ne rend la scène qu'une fois. Ce qu'elle touche de l'accueil lui est rendu tel quel en partant,
// à la fin comme à « Passer » : aucun style laissé, aucun calque gardé. Sous « moins de mouvement », une seule image dit
// la même chose (`ArriveeFixe`). Chargée à la demande (`lArrivee`, `client/src/arrivee.ts`), ses images avec elle.

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Avatar } from './Avatar'
import { FigureDeLInvasion } from './FigureDeLInvasion'
import { INVASION_PEINTE } from './invasion-peinte'
import { useModale } from '../modale'
import { PAGE_DE_L_INVASION } from '../../../shared/depart'
import type { SonAvatar } from '../../../shared/sonAvatar'
import type { Finition } from '../../../shared/profil'
import { BULLES, CHUTE, DUREE, EMPRISE, FRANCE, GESTE, REPLIQUES, SIGNAL, poser, type Bloc, type Pose } from './arrivee-des-amnesiens'

/** Ce qu'il porte, pour le halo de la fin : son avatar, tel que partout (`sonAvatar`), sa finition et son sceau. */
export type AvatarDeLArrivee = SonAvatar & { finition?: Finition; sceau?: boolean }

interface Props {
  avatar: AvatarDeLArrivee
  /** Elle commence : ses images sont là, la première image part. L'accueil la fait retenir au serveur à cet instant. */
  onCommence?: () => void
  /** « Passer », Échap, ou la fin, sur la page de l'Invasion : la page reprend la main, rendue telle qu'avant. */
  onFini: () => void
  /** Sur la page de l'Invasion, « Défendre la Terre » referme l'animation ; ailleurs, il y mène. */
  surLaCarte?: boolean
}

/** Les poses peintes de la maquette, par leur nom dans `INVASION_PEINTE.arrivee`. */
const POSES_DU_CHEF = ['rire', 'menace', 'oubli', 'stupeur'] as const
const POSES_DU_SECOND = ['souffle', 'rire'] as const
const pose = (cle: string) => INVASION_PEINTE?.arrivee?.[cle] ?? ''

/** Toutes les images qu'elle montre : décodées avant la première image — une pose qui se décode en route laisserait un trou. */
function imagesDeLArrivee(): string[] {
  return [...Object.values(INVASION_PEINTE?.arrivee ?? {}), INVASION_PEINTE?.monde, INVASION_PEINTE?.vaisseau.src, INVASION_PEINTE?.amnesien.src].filter((s): s is string => !!s)
}

/** Six secondes au plus pour ses images : un réseau qui traîne ne retient pas l'accueil plus longtemps, elle part sans elles. */
const PATIENCE_DES_IMAGES_MS = 6000

function moinsDeMouvement(): boolean {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  } catch {
    return false
  }
}

export function ArriveeDesAmnesiens(props: Props) {
  const [prete, setPrete] = useState(false)
  const [fixe] = useState(moinsDeMouvement)
  useEffect(() => {
    let vivant = true
    const images = imagesDeLArrivee().map(src => {
      const img = new Image()
      img.src = src
      return img.decode().catch(() => {})
    })
    const delai = new Promise(ok => setTimeout(ok, PATIENCE_DES_IMAGES_MS))
    void Promise.race([Promise.all(images), delai]).then(() => vivant && setPrete(true))
    return () => {
      vivant = false
    }
  }, [])
  if (!prete) return null
  return fixe ? <ArriveeFixe {...props} /> : <ArriveeAnimee {...props} />
}

// ── Ce que l'animation emprunte à la page ─────────────────────────────────

/** Les propriétés qu'elle pose sur un bloc de la page, et qu'elle lui rend en partant. */
const PRISES_SUR_UN_BLOC = ['transform', 'transform-origin', 'opacity', 'filter', 'transition', 'background-color', 'background-image', 'border-radius'] as const
/** Les propriétés qu'elle pose sur le cadre d'une carte de l'accueil, dont les lignes partent seules. */
const PRISES_SUR_UN_CADRE = ['background', 'border-color', 'box-shadow'] as const

interface Emprunt {
  el: HTMLElement
  avant: Map<string, [string, string]>
}

function emprunter(el: HTMLElement, proprietes: readonly string[]): Emprunt {
  return { el, avant: new Map(proprietes.map(p => [p, [el.style.getPropertyValue(p), el.style.getPropertyPriority(p)]])) }
}

function rendre(e: Emprunt) {
  for (const [p, [valeur, priorite]] of e.avant) {
    if (valeur) e.el.style.setProperty(p, valeur, priorite)
    else e.el.style.removeProperty(p)
  }
}

/** Une carte de l'accueil, dont chaque ligne s'en va seule : elle n'est pas un bloc, ses lignes le sont. */
const CADRES = '.jouer-carte, .jouer-paire'
/** Ce qui se parcourt sans être aspiré : la colonne des boutons, ses sections. */
const PASSAGES = '.accueil-gestes, .jouer-section'
/** Ce qui reste : ce qui ne se voit pas, l'épingle elle-même, et l'animation. */
const ECARTES = '.sr-only, h1, .inv-epingle, .arr-voile, .haut-en-chemin'

/**
 * Les blocs de l'accueil, dans l'ordre de la page : sa tête, ses bandeaux, chaque bouton, son menu — comme les morceaux
 * de la maquette (« sa tête, ses bandeaux, chaque bouton, son menu »). Rejouée depuis la page de l'Invasion, ce sont sa
 * tête et son tableau de bord qui partent.
 */
function blocsDeLaPage(): { blocs: HTMLElement[]; cadres: HTMLElement[]; racine: HTMLElement | null } {
  const blocs: HTMLElement[] = []
  const cadres: HTMLElement[] = []
  const visible = (el: HTMLElement) => {
    const r = el.getBoundingClientRect()
    if (r.width < 1 || r.height < 1) return false
    const s = getComputedStyle(el)
    return s.display !== 'none' && s.visibility !== 'hidden'
  }
  const parcourir = (parent: Element) => {
    for (const el of parent.children) {
      if (!(el instanceof HTMLElement) || el.matches(ECARTES) || !visible(el)) continue
      if (el.matches(PASSAGES)) parcourir(el)
      else if (el.matches(CADRES)) {
        cadres.push(el)
        parcourir(el)
      } else blocs.push(el)
    }
  }
  const accueil = document.querySelector<HTMLElement>('.accueil')
  if (accueil) {
    parcourir(accueil)
    return { blocs, cadres, racine: accueil }
  }
  for (const el of document.querySelectorAll<HTMLElement>('.inv-hud-haut > *, .inv-hud-tete > :not(.inv-hud-haut), .inv-hud-bas > *, .inv-monde-zoom > *')) if (visible(el)) blocs.push(el)
  return { blocs, cadres, racine: null }
}

/** Le centre de l'épingle de l'Invasion à l'écran ; sans elle — sur la page de l'Invasion —, là où la maquette la pose. */
function centreDeLEpingle(colonne: { gauche: number; largeur: number; k: number }): { x: number; y: number; taille: number } {
  const rond = document.querySelector('.accueil .inv-epingle-rond')
  if (rond) {
    const r = rond.getBoundingClientRect()
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, taille: r.width }
  }
  return { x: colonne.gauche + colonne.largeur - 44, y: 218.5 * colonne.k, taille: 40 }
}

/** La colonne de la scène : la largeur d'un téléphone, centrée sur un grand écran ; le repère de la maquette à son échelle. */
function laColonne() {
  const largeur = Math.min(window.innerWidth, 430)
  const k = Math.min(largeur / 360, window.innerHeight / 640)
  return { largeur, gauche: (window.innerWidth - largeur) / 2, k }
}

/** Le repère de la maquette, mis à l'échelle de l'écran et posé en bas de la colonne : les figures ont les pieds au sol. */
function Scene({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={`arr-scene${className ? ` ${className}` : ''}`}>{children}</div>
}

/** La spirale du vortex : six bras en spirale logarithmique, d'or et de vert d'eau, fins au centre et larges au bord. */
function Spirale() {
  const traits: ReactNode[] = []
  const BRAS = 6
  for (let b = 0; b < BRAS; b++) {
    const depart = (b / BRAS) * Math.PI * 2
    // Chaque bras en tronçons, de plus en plus larges et de plus en plus pâles : un trait SVG n'a qu'une épaisseur.
    for (let k = 0; k < 16; k++) {
      const points: string[] = []
      for (let i = 0; i <= 7; i++) {
        const u = (k + i / 6) / 16
        const r = 16 * Math.pow(430 / 16, u)
        const a = depart + u * Math.PI * 2.6
        points.push(`${(r * Math.cos(a)).toFixed(1)},${(r * Math.sin(a)).toFixed(1)}`)
      }
      traits.push(
        <polyline
          key={`${b}-${k}`}
          points={points.join(' ')}
          fill="none"
          stroke={b % 2 ? '#fbe7b5' : '#8ff3e2'}
          strokeWidth={(2 + 26 * Math.pow(k / 15, 1.6)).toFixed(1)}
          strokeLinecap="butt"
          opacity={(0.9 * Math.pow(1 - k / 16, 0.8)).toFixed(3)}
        />,
      )
    }
  }
  return (
    <svg viewBox="-430 -430 860 860" aria-hidden="true" focusable="false">
      {traits}
    </svg>
  )
}

/** Le texte que le lecteur d'écran lit : les répliques, qui les dit, puis la chute — la scène, elle, se tait. */
function Repliques() {
  return (
    <div className="sr-only">
      <ol>
        {REPLIQUES.map((r, i) => (
          <li key={i}>{`${r.qui === 'chef' ? 'Le chef des Amnésiens' : 'Son second'} : ${r.texte}`}</li>
        ))}
      </ol>
      <p>{CHUTE}</p>
    </div>
  )
}

function LeGeste({ surLaCarte, onFini, className }: { surLaCarte?: boolean; onFini: () => void; className: string }) {
  return surLaCarte ? (
    <button type="button" className={className} onClick={onFini}>
      {GESTE}
    </button>
  ) : (
    <a className={className} href={PAGE_DE_L_INVASION}>
      {GESTE}
    </a>
  )
}

function SonAvatarDansLeHalo({ avatar }: { avatar: AvatarDeLArrivee }) {
  return <Avatar className="arr-avatar" avatar={avatar.avatar} legendaire={avatar.legendaire} eclat={avatar.eclat} finition={avatar.finition} sceau={avatar.sceau} grand />
}

// ── L'animation ───────────────────────────────────────────────────────────

/** Ce que l'épreuve et les rendus appellent pour photographier un instant : jamais l'horloge, la même seconde, la même image. */
interface Pilote {
  aller(t: number): void
  /** Combien de blocs de la page elle aspire. */
  blocs: number
}

function ArriveeAnimee({ avatar, onCommence, onFini, surLaCarte }: Props) {
  const boite = useRef<HTMLDivElement>(null)
  const voile = useRef<HTMLDivElement>(null)
  const fini = useRef(onFini)
  fini.current = onFini
  useModale(boite, () => fini.current())
  const [colonne, setColonne] = useState(laColonne)
  useEffect(() => {
    const suivre = () => setColonne(laColonne())
    window.addEventListener('resize', suivre)
    return () => window.removeEventListener('resize', suivre)
  }, [])
  const colonneVue = useRef(colonne)
  colonneVue.current = colonne
  const commence = useRef(onCommence)

  useLayoutEffect(() => {
    const racine = voile.current
    if (!racine) return
    const q = <E extends Element = HTMLElement>(s: string) => racine.querySelector(s) as E | null
    const piece = {
      fond: q('.arr-fond'),
      teinte: q('.arr-teinte'),
      balayage: q('.arr-balayage'),
      tampon: q('.arr-tampon'),
      transmission: q('.arr-transmission'),
      chef: q('.arr-chef'),
      second: q('.arr-second'),
      casse: q('.arr-casse'),
      monde: q('.arr-casse .arr-monde'),
      lieu: q('.arr-lieu'),
      voleur: q('.arr-voleur'),
      voleurImage: q('.arr-voleur > img'),
      prise: q('.arr-prise > span'),
      lumiere: q('.arr-lumiere'),
      surpris: q('.arr-surpris'),
      stupeur: q('.arr-stupeur'),
      jauge: q('.arr-jauge'),
      jaugeValeur: q('.arr-jauge b'),
      jaugeBarre: q('.arr-jauge u'),
      bulle: q('.arr-bulle'),
      vortex: q('.arr-vortex'),
      nuit: q('.arr-nuit'),
      spirale: q('.arr-spirale'),
      trou: q('.arr-trou'),
      epingle: q('.arr-epingle'),
      carte: q('.arr-carte'),
      final: q('.arr-final'),
      halo: q('.arr-halo'),
      phrase: q('.arr-final p'),
      geste: q('.arr-final .arr-geste'),
      flash: q('.arr-flash'),
      passer: q('.arr-passer'),
    }
    const voir = (el: HTMLElement | null, oui: boolean, opacite = 1) => {
      if (!el) return
      el.style.display = oui ? '' : 'none'
      if (oui) el.style.opacity = String(opacite)
    }
    const poses = (perso: HTMLElement | null, laPose: string) => {
      for (const img of perso?.querySelectorAll<HTMLElement>('img[data-pose]') ?? []) img.style.display = img.dataset.pose === laPose ? '' : 'none'
    }

    // Ce qu'elle emprunte à la page : chaque bloc, chaque cadre, et le débordement de côté de l'accueil — un bloc qui saute
    // ou tourne ne doit pas élargir la page (règle `css.md`). Tout est rendu en partant.
    const emprunts = new Map<HTMLElement, Emprunt>()
    const prendre = (el: HTMLElement, proprietes: readonly string[]) => {
      if (!emprunts.has(el)) emprunts.set(el, emprunter(el, proprietes))
    }
    let elements: HTMLElement[] = []
    let cadres: HTMLElement[] = []
    // Lue au début, puis relue au vortex : ce que l'accueil a montré entre-temps — « À la une », ses missions, venues à
    // la demande — part avec le reste.
    const lireLaPage = () => {
      const lu = blocsDeLaPage()
      for (const el of lu.blocs) {
        prendre(el, PRISES_SUR_UN_BLOC)
        // Ses propres transitions ne lissent pas ce que chaque image pose.
        el.style.setProperty('transition', 'none')
      }
      for (const el of lu.cadres) prendre(el, PRISES_SUR_UN_CADRE)
      elements = lu.blocs
      cadres = lu.cadres
      return lu.racine
    }
    const accueil = lireLaPage()
    if (accueil) {
      prendre(accueil, ['overflow-x'])
      accueil.style.setProperty('overflow-x', 'clip')
    }
    const remettre = (el: HTMLElement) => {
      for (const p of ['transform', 'transform-origin', 'opacity', 'filter', 'background-color', 'background-image', 'border-radius']) {
        const avant = emprunts.get(el)?.avant.get(p)
        if (avant?.[0]) el.style.setProperty(p, avant[0], avant[1])
        else el.style.removeProperty(p)
      }
    }

    // Le vortex se mesure à son début, l'accueil reposé : le centre de chaque bloc par rapport à l'épingle.
    let mesure: { blocs: Bloc[]; centre: { x: number; y: number; taille: number } } | null = null
    const mesurer = () => {
      for (const el of elements) remettre(el)
      lireLaPage()
      const centre = centreDeLEpingle(colonneVue.current)
      const blocs = elements.map(el => {
        const r = el.getBoundingClientRect()
        return { cx: r.left + r.width / 2 - centre.x, cy: r.top + r.height / 2 - centre.y }
      })
      // Les lignes d'une carte partent avec leur morceau de la carte : son fond passe sur elles, son cadre se tait.
      for (const cadre of cadres) {
        const s = getComputedStyle(cadre)
        for (const el of elements) {
          if (el.parentElement !== cadre && el.parentElement?.parentElement !== cadre) continue
          const sien = getComputedStyle(el)
          if (sien.backgroundImage === 'none' && /rgba\(.*, 0\)|transparent/.test(sien.backgroundColor)) {
            el.style.setProperty('background-color', s.backgroundColor)
            el.style.setProperty('background-image', s.backgroundImage)
            el.style.setProperty('border-radius', s.borderTopLeftRadius)
          }
        }
        cadre.style.setProperty('background', 'none')
        cadre.style.setProperty('border-color', 'transparent')
        cadre.style.setProperty('box-shadow', 'none')
      }
      racine.style.setProperty('--ex', `${centre.x}px`)
      racine.style.setProperty('--ey', `${centre.y}px`)
      racine.style.setProperty('--et', `${centre.taille}px`)
      mesure = { blocs, centre }
    }
    // Revenue avant le vortex — une photo d'un instant plus tôt —, la page reprend ses cadres et ses lignes.
    const relacher = () => {
      for (const cadre of cadres) {
        const e = emprunts.get(cadre)
        if (e) rendre(e)
      }
      for (const el of elements) remettre(el)
      mesure = null
    }

    const appliquer = (p: Pose) => {
      // La page de dessous : brouillée, puis aspirée ; reposée entre les deux.
      if (p.vortex) {
        if (!mesure) mesurer()
        p.vortex.blocs.forEach((b, i) => {
          const el = elements[i]
          if (!el) return
          el.style.setProperty('transform-origin', '50% 50%')
          el.style.setProperty('transform', `translate(${b.dx.toFixed(2)}px, ${b.dy.toFixed(2)}px) rotate(${b.rotation.toFixed(2)}deg) scale(${b.echelle.toFixed(4)})`)
          el.style.setProperty('opacity', String(b.opacite))
          if (b.eclat !== 1) el.style.setProperty('filter', `brightness(${b.eclat.toFixed(3)})`)
          else el.style.removeProperty('filter')
        })
      } else {
        if (mesure) relacher()
        elements.forEach((el, i) => {
          const b = p.brouillage?.[i]
          if (b && (b.dx || b.opacite !== 1)) {
            el.style.setProperty('transform', `translateX(${b.dx.toFixed(2)}px)`)
            el.style.setProperty('opacity', String(b.opacite))
          } else remettre(el)
        })
      }
      voir(piece.fond, !p.accueil)
      voir(piece.teinte, p.teinte !== null, p.teinte ?? 0)
      voir(piece.balayage, p.balayage !== null, p.balayage ?? 0)
      voir(piece.tampon, p.tampon)

      // La transmission.
      voir(piece.transmission, !!p.transmission, p.transmission?.opacite ?? 0)
      if (p.transmission) {
        const c = p.transmission.chef
        poses(piece.chef, c.pose)
        if (piece.chef) piece.chef.style.transform = `translateY(${c.y.toFixed(2)}px) rotate(${c.rotation.toFixed(2)}deg) scale(${c.echelle.toFixed(4)})`
        const s = p.transmission.second
        voir(piece.second, !!s)
        if (s) {
          poses(piece.second, s.pose)
          if (piece.second) piece.second.style.transform = `translate(${s.x.toFixed(2)}px, ${s.y.toFixed(2)}px)`
        }
      }

      // Le casse.
      voir(piece.casse, !!p.casse)
      if (p.casse) {
        const c = p.casse
        if (piece.monde) piece.monde.style.transform = `translate(${c.monde.x.toFixed(2)}px, ${c.monde.y.toFixed(2)}px) scale(${c.monde.zoom.toFixed(4)})`
        voir(piece.lieu, !!c.lieu)
        if (c.lieu && piece.lieu) piece.lieu.textContent = c.lieu
        voir(piece.voleur, !!c.voleur)
        if (c.voleur && piece.voleur && piece.prise) {
          const v = c.voleur
          piece.voleur.style.transform = v.retourne ? `translate(${v.x.toFixed(2)}px, ${v.y.toFixed(2)}px) scaleX(-1) rotate(-4deg)` : `translate(${v.x.toFixed(2)}px, ${v.y.toFixed(2)}px) rotate(-4deg)`
          piece.prise.textContent = v.prise
          piece.prise.className = v.emoji ? 'emoji' : ''
          piece.prise.style.transform = v.retourne ? 'scaleX(-1) rotate(4deg)' : 'rotate(4deg)'
        }
        voir(piece.lumiere, c.lumiere !== null)
        if (c.lumiere !== null && piece.lumiere) piece.lumiere.style.transform = `scale(${c.lumiere.toFixed(4)})`
        voir(piece.surpris, c.surpris !== null)
        if (c.surpris !== null && piece.surpris) piece.surpris.style.transform = `translateY(${c.surpris.toFixed(2)}px)`
        voir(piece.stupeur, !!c.stupeur)
        if (c.stupeur && piece.stupeur) {
          poses(piece.stupeur, c.stupeur.pose)
          piece.stupeur.style.transform = `translate(${c.stupeur.x.toFixed(2)}px, ${c.stupeur.y.toFixed(2)}px) scale(${c.stupeur.echelle.toFixed(4)})`
        }
      }
      voir(piece.jauge, !!p.jauge, p.jauge?.opacite ?? 0)
      if (p.jauge && piece.jaugeValeur && piece.jaugeBarre) {
        piece.jaugeValeur.textContent = `${Math.round(p.jauge.valeur)} %`
        piece.jaugeBarre.style.width = `${p.jauge.valeur.toFixed(1)}%`
      }

      // Les bulles.
      voir(piece.bulle, !!p.bulle)
      if (p.bulle && piece.bulle) {
        const b = p.bulle
        piece.bulle.textContent = b.texte
        piece.bulle.className = `arr-bulle ${b.vers === 'sans' ? 'sans' : 'vers-bas'}`
        piece.bulle.style.setProperty('--pointe', b.pointe)
        piece.bulle.style.left = `${b.x}px`
        piece.bulle.style.top = `${b.y}px`
        piece.bulle.style.width = b.large ? `${b.large}px` : 'max-content'
        piece.bulle.style.transform = `translateX(-50%) scale(${b.echelle.toFixed(4)})`
        piece.bulle.style.opacity = String(b.opacite)
      }

      // Le vortex.
      voir(piece.vortex, !!p.vortex)
      if (p.vortex) {
        const v = p.vortex
        voir(piece.nuit, true, v.nuit)
        if (piece.spirale) {
          piece.spirale.style.opacity = String(v.spirale.opacite)
          piece.spirale.style.transform = `rotate(${v.spirale.rotation.toFixed(2)}deg) scale(${v.spirale.echelle.toFixed(4)})`
        }
        voir(piece.trou, true, v.trou.opacite)
        if (piece.trou) piece.trou.style.transform = `scale(${v.trou.echelle.toFixed(4)})`
        if (piece.epingle) piece.epingle.style.transform = `scale(${v.epingle.toFixed(4)})`
      }
      // La carte s'ouvre depuis l'épingle, puis c'est à toi.
      voir(piece.carte, p.carte !== null)
      if (p.carte !== null && piece.carte) {
        const c = mesure?.centre ?? centreDeLEpingle(colonneVue.current)
        const col = colonneVue.current
        // Ouverte, plus de découpe : rien ne garde le calque d'un `clip-path` sous le bouton de la fin.
        piece.carte.style.clipPath = p.carte >= 820 ? '' : `circle(${(p.carte * col.k).toFixed(1)}px at ${(c.x - col.gauche).toFixed(1)}px ${c.y.toFixed(1)}px)`
      }
      voir(piece.final, !!p.final, p.final?.opacite ?? 0)
      if (p.final) {
        if (piece.halo) piece.halo.style.transform = `scale(${p.final.halo.toFixed(4)})`
        if (piece.phrase) piece.phrase.style.opacity = String(p.final.phrase)
        if (piece.geste) {
          piece.geste.style.opacity = String(p.final.bouton.opacite)
          piece.geste.style.transform = p.final.bouton.y ? `translateY(${p.final.bouton.y.toFixed(2)}px)` : ''
          piece.geste.classList.toggle('arr-cache', p.final.bouton.opacite < 1)
        }
      }
      voir(piece.flash, p.flash !== null, p.flash ?? 0)
      piece.passer?.classList.toggle('arr-cache', !p.passer)
    }

    // L'horloge : la page qui revient d'un autre onglet la retrouve où elle en était, pas trente secondes plus loin.
    let image = 0
    let t0: number | null = null
    let fige: number | null = null
    const dessiner = (t: number) => {
      const p = poser(t, mesure?.blocs ?? elements.map(() => ({ cx: 0, cy: 0 })))
      // Le vortex commence : sa mesure, puis sa vraie pose.
      if (p.vortex && !mesure) {
        mesurer()
        appliquer(poser(t, mesure!.blocs))
      } else appliquer(p)
    }
    const tour = (maintenant: number) => {
      if (fige !== null) return
      t0 ??= maintenant
      const t = Math.min(DUREE, (maintenant - t0) / 1000)
      dessiner(t)
      // Posée à sa fin, elle attend le geste : plus rien ne bouge, plus rien ne se redessine.
      if (t < DUREE) image = requestAnimationFrame(tour)
    }
    dessiner(0)
    image = requestAnimationFrame(tour)
    commence.current?.()
    // Les rendus et l'épreuve la figent à l'instant qu'ils veulent photographier (`rendu-invasion.ts`).
    const pilote: Pilote = {
      aller(t: number) {
        fige = t
        cancelAnimationFrame(image)
        dessiner(t)
      },
      get blocs() {
        return elements.length
      },
    }
    const fenetre = window as Window & { __arrivee?: Pilote }
    if (navigator.webdriver) fenetre.__arrivee = pilote
    // La molette ne fait pas défiler l'accueil de dessous pendant qu'il est aspiré.
    const molette = (e: WheelEvent) => e.preventDefault()
    racine.addEventListener('wheel', molette, { passive: false })
    return () => {
      cancelAnimationFrame(image)
      racine.removeEventListener('wheel', molette)
      if (fenetre.__arrivee === pilote) delete fenetre.__arrivee
      // L'accueil retrouve exactement son état : chaque propriété empruntée, rendue — ou retirée si elle n'y était pas.
      for (const e of emprunts.values()) rendre(e)
    }
  }, [])

  const col = colonne
  const style = { '--k': col.k, '--w': `${col.largeur}px` } as CSSProperties
  return (
    <div ref={voile} className="arr-voile" style={style}>
      <div ref={boite} className="arr" role="dialog" aria-modal="true" aria-label="L’arrivée des Amnésiens" tabIndex={-1}>
        <div className="arr-fond" aria-hidden="true" />
        <div className="arr-teinte" aria-hidden="true" />
        <div className="arr-colonne arr-transmission" aria-hidden="true">
          <Scene>
            {INVASION_PEINTE?.vaisseau && <img className="arr-vaisseau" src={INVASION_PEINTE.vaisseau.src} alt="" />}
            <div className="arr-perso arr-chef">
              {POSES_DU_CHEF.map(p => (
                <img key={p} data-pose={p} src={pose(`chef-${p}`)} alt="" draggable={false} />
              ))}
            </div>
            <div className="arr-perso arr-second">
              {POSES_DU_SECOND.map(p => (
                <img key={p} data-pose={p} src={pose(`second-${p}`)} alt="" draggable={false} />
              ))}
            </div>
          </Scene>
          <div className="arr-vignette" />
        </div>
        <div className="arr-colonne arr-casse" aria-hidden="true">
          <Scene>
            {INVASION_PEINTE?.monde && <img className="arr-monde" src={INVASION_PEINTE.monde} alt="" draggable={false} />}
            <div className="arr-voile-carte" />
            <div className="arr-lumiere">
              <i />
            </div>
            <div className="arr-voleur">
              <img src={pose('second-chapardeur')} alt="" draggable={false} />
              <div className="arr-prise">
                <span />
              </div>
            </div>
            <div className="arr-perso arr-surpris">
              <img src={pose('second-surpris')} alt="" draggable={false} />
            </div>
            <div className="arr-perso arr-stupeur">
              <img data-pose="stupeur" src={pose('chef-stupeur')} alt="" draggable={false} />
              <img data-pose="menace" src={pose('chef-menace')} alt="" draggable={false} />
            </div>
          </Scene>
          <div className="arr-lieu" />
        </div>
        <div className="arr-balayage" aria-hidden="true" />
        <div className="arr-colonne arr-hud" aria-hidden="true">
          <Scene>
            <div className="arr-tampon">
              <span className="arr-emoji">📡</span> {SIGNAL}
            </div>
            <div className="arr-bulle" />
          </Scene>
          <div className="arr-jauge">
            <div>
              <span>{EMPRISE}</span>
              <b />
            </div>
            <i>
              <u />
            </i>
          </div>
        </div>
        <div className="arr-vortex" aria-hidden="true">
          <div className="arr-nuit" />
          <div className="arr-spirale">
            <Spirale />
          </div>
          <div className="arr-trou">
            <i />
          </div>
          {/* L'épingle de l'Invasion, la même pièce que sur l'accueil, posée sur elle : c'est elle qui avale tout. */}
          <span className="arr-epingle">
            <span className="inv-epingle-rond">
              <FigureDeLInvasion qui="amnesien" className="inv-epingle-figure" />
            </span>
          </span>
        </div>
        <div className="arr-colonne arr-carte" aria-hidden="true">
          <Scene>
            {INVASION_PEINTE?.monde && <img className="arr-monde" src={INVASION_PEINTE.monde} alt="" draggable={false} style={{ transform: `translate(${180 - FRANCE[0] * 0.95}px, ${300 - FRANCE[1] * 0.95}px) scale(0.95)` }} />}
            <div className="arr-lumiere">
              <i />
            </div>
          </Scene>
        </div>
        <div className="arr-colonne arr-final">
          <div className="arr-halo" aria-hidden="true">
            <SonAvatarDansLeHalo avatar={avatar} />
          </div>
          <p aria-hidden="true">
            L’irréductible,
            <br />
            c’est toi.
          </p>
          <LeGeste className="arr-geste" surLaCarte={surLaCarte} onFini={onFini} />
        </div>
        <div className="arr-flash" aria-hidden="true" />
        <button type="button" className="arr-passer arr-cache" onClick={onFini}>
          Passer
        </button>
        <Repliques />
      </div>
    </div>
  )
}

// ── Sous « moins de mouvement » : une seule image ─────────────────────────

/** Les répliques de la menace, telles que la maquette les dit : le chef, son trou, son second qui souffle, la chute. */
const MENACE = [BULLES[1], BULLES[3], BULLES[4]]

/**
 * La même histoire en un écran, sans que rien ne bouge : le chef et sa menace — le gag compris, ses trois répliques
 * mot pour mot —, puis la riposte, son avatar dans le halo d'or, et le bouton. Rien de l'accueil n'est touché.
 */
function ArriveeFixe({ avatar, onCommence, onFini, surLaCarte }: Props) {
  const boite = useRef<HTMLDivElement>(null)
  const fini = useRef(onFini)
  fini.current = onFini
  useModale(boite, () => fini.current())
  const commence = useRef(onCommence)
  useEffect(() => commence.current?.(), [])
  return (
    <div className="arr-voile arr-fixe">
      <div ref={boite} className="arr" role="dialog" aria-modal="true" aria-label="L’arrivée des Amnésiens" tabIndex={-1}>
        <div className="arr-fixe-colonne">
          <button type="button" className="arr-passer arr-passer-fixe" onClick={onFini}>
            Passer
          </button>
          <div className="arr-fixe-scene" aria-hidden="true">
            <img className="arr-fixe-chef" src={pose('chef-menace')} alt="" draggable={false} />
            <img className="arr-fixe-second" src={pose('second-souffle')} alt="" draggable={false} />
            <div className="arr-fixe-bulles">
              {MENACE.map(b => (
                <p key={b.texte} className={`arr-bulle arr-bulle-fixe arr-de-${b.qui}`}>
                  {b.texte}
                </p>
              ))}
            </div>
          </div>
          <div className="arr-fixe-riposte">
            <div className="arr-halo" aria-hidden="true">
              <SonAvatarDansLeHalo avatar={avatar} />
            </div>
            <p aria-hidden="true">{CHUTE}</p>
            <LeGeste className="arr-geste" surLaCarte={surLaCarte} onFini={onFini} />
          </div>
        </div>
        <Repliques />
      </div>
    </div>
  )
}
