// La carte de l'Invasion, plein écran (le propriétaire, le 10 décembre 2026 :
// « lorsque l'on clique sur l'invasion on soit vraiment dans la carte, et que
// l'on bouge pour voir les pays etc. Ça doit être vraiment différent, et on
// peut se balader dessus et voir les différents fronts et les territoires à
// libérer avec un brouillard de guerre et une zone qui avance »).
//
// Le monde aux vrais contours (`monde-de-l-invasion.ts`) se pose d'un bloc
// sous une seule transformation (`regardSurLeMonde.ts`) : le doigt le fait
// glisser, deux doigts le zooment, la molette aussi, les flèches et +/− au
// clavier. Dessus, sans changer de taille avec lui, les repères : la figure
// de l'ennemi sur chaque front, l'avatar de qui a libéré chaque territoire, et
// leurs noms. Par-dessus tout, le brouillard de guerre, qui cache ce qu'on ne
// voit pas encore — au-delà des fronts —, et sous les contours, la lumière de
// ce qui est libre ; l'avancée depuis sa dernière visite se rejoue à
// l'ouverture (`brumeDuMonde.ts`).
//
// Les repères sont des boutons : au clavier et au lecteur d'écran, chaque
// territoire qu'on voit se prend comme un geste ; le doigt, lui, ne touche
// que la carte, qui trouve ce qu'il y a dessous.

import { forwardRef, useCallback, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, type CSSProperties, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type WheelEvent } from 'react'
import { BASE, ROUTES_DE_LA_CARTE, TERRITOIRES, VAISSEAU, territoire, voisinsDe, type TerritoireVu, type VueDeLInvasion } from '../../../shared/invasion'
import { ANCRES_DU_MONDE, FORMES_DU_MONDE, MONDE, TERRES_SANS_NOM } from './monde-de-l-invasion'
import { borner, cadrer, dureeDeLEnvol, elan, entre, glisser, transformationDuMonde, versLEcran, versLeMonde, zoomerAutour, type Cadre, type Regard } from '../regardSurLeMonde'
import { FINESSE, avanceeDeLaLumiere, bruit, composerLaLumiere, composerLeBrouillard, flouter, leveeDuBrouillard, type MasquesDuMonde } from '../brumeDuMonde'
import { AvatarEnLigne } from './Avatar'
import { FigureDeLInvasion, type Occupant } from './FigureDeLInvasion'
import { Icon } from './Icon'
import { INVASION_PEINTE } from './invasion-peinte'

const MONDE_PEINT = INVASION_PEINTE?.monde ?? null

/** Ce qu'est un territoire sur la carte : la base, libre, au front, ou encore caché dans le brouillard. */
export type EtatSurLaCarte = 'base' | 'libre' | 'front' | 'cache'

export function etatSurLaCarte(vue: VueDeLInvasion, cle: string): EtatSurLaCarte {
  if (cle === BASE.cle) return 'base'
  const t = vue.territoires.find(x => x.cle === cle)
  return t?.libere ? 'libre' : t?.auFront ? 'front' : 'cache'
}

/** Ce que la page demande à la carte : aller à un territoire, revenir au front. */
export interface PiloteDuMonde {
  voler(cle: string): void
  revenirAuFront(): void
}

const CLES = [BASE.cle, ...TERRITOIRES.map(t => t.cle)]
const ancre = (cle: string): readonly [number, number] => ANCRES_DU_MONDE[cle] ?? ANCRES_DU_MONDE[BASE.cle]
const occupantDe = (cle: string): Occupant => (cle === VAISSEAU ? 'vaisseau' : territoire(cle)?.bastion ? 'colosse' : 'amnesien')
const nomCourt = (cle: string) => (cle === BASE.cle ? BASE.court : territoire(cle)?.court ?? cle)
const nomLong = (cle: string) => (cle === BASE.cle ? BASE.nom : territoire(cle)?.nom ?? cle)

/** Un doigt qui bouge moins que ça a touché, il n'a pas glissé. */
const TOUCHER_PX = 9
/** Plus loin que ça, les noms se taisent ; plus loin encore, les figures rapetissent. */
const LOIN = 0.34
const TRES_LOIN = 0.22
/** Le cadrage d'ouverture ne descend pas sous cette échelle : les noms se lisent, les fronts lointains attendent qu'on y aille. */
const ECHELLE_D_OUVERTURE = 0.55
/** Le cercle que voit le vaisseau-mère quand il s'ouvre : il n'a pas de terre. */
const RAYON_DU_VAISSEAU = 150
/** La durée de l'avancée rejouée à l'ouverture. */
const AVANCEE_MS = 2200

// Les formes en chemins pour le canvas, une fois par page.
let chemins: Map<string, Path2D> | null = null
const cheminDe = (cle: string): Path2D | null => {
  if (typeof Path2D === 'undefined') return null
  chemins ??= new Map(Object.entries(FORMES_DU_MONDE).map(([c, d]) => [c, new Path2D(d)]))
  return chemins.get(cle) ?? null
}

/** La part que leur emprise garde, de 0 à 1. */
const prise = (t: TerritoireVu | undefined) => (t ? Math.min(1, Math.max(0, t.emprise / Math.max(1, t.max))) : 0)

interface Props {
  vue: VueDeLInvasion
  /** Le territoire dont la fiche est ouverte : son contour s'allume. */
  choisi: string | null
  /** Ce qui a été libéré depuis sa dernière visite : la lumière y gagne, puis le brouillard se lève. */
  neufs: ReadonlySet<string>
  /** Ce que la tête et le pied de la page couvrent, en pixels : le regard cadre ce qu'il reste. */
  haut: number
  bas: number
  onTerritoire: (cle: string) => void
  /** Le doigt a touché la mer, ou ce qu'on ne voit pas : la page referme la fiche. */
  onAilleurs: (cle: string | null) => void
}

export const MondeDeLInvasion = forwardRef<PiloteDuMonde, Props>(function MondeDeLInvasion({ vue, choisi, neufs, haut, bas, onTerritoire, onAilleurs }, pilote) {
  const ecran = useRef<HTMLDivElement>(null)
  const plan = useRef<HTMLDivElement>(null)
  const reperes = useRef<HTMLDivElement>(null)
  const brume = useRef<HTMLCanvasElement>(null)
  const lumiere = useRef<HTMLCanvasElement>(null)
  const regard = useRef<Regard | null>(null)
  const cadre = useRef<Cadre>({ largeur: 360, hauteur: 640, monde: MONDE })
  const marges = useRef({ haut, bas })
  marges.current = { haut, bas }
  const animation = useRef<number | null>(null)
  const repos = useRef<number | null>(null)

  const etats = useMemo(() => new Map(CLES.map(c => [c, etatSurLaCarte(vue, c)])), [vue])
  const visibles = useMemo(() => CLES.filter(c => etats.get(c) !== 'cache'), [etats])
  const parCle = useMemo(() => new Map(vue.territoires.map(t => [t.cle, t])), [vue])

  // ── Le regard posé sur l'écran ──────────────────────────────────────────
  const poser = useCallback((r: Regard) => {
    regard.current = r
    const c = cadre.current
    if (plan.current) plan.current.style.transform = transformationDuMonde(r, c)
    const boite = reperes.current
    if (!boite) return
    const loin = r.echelle < LOIN
    boite.classList.toggle('inv-monde-loin', loin)
    boite.classList.toggle('inv-monde-tres-loin', r.echelle < TRES_LOIN)
    // Les repères se posent du plus important au moins important (`data-prio`) ; celui qui tomberait sur un repère déjà
    // posé se serre — sa figure en petit, sans son nom. Les Pays-Bas et l'Allemagne, à quarante pixels l'un de l'autre au
    // zoom d'ouverture, se couvraient ; le nom revient en zoomant.
    const poses: { x0: number; y0: number; x1: number; y1: number }[] = []
    const touche = (b: { x0: number; y0: number; x1: number; y1: number }) => poses.some(p => b.x0 < p.x1 && b.x1 > p.x0 && b.y0 < p.y1 && b.y1 > p.y0)
    const elements = [...boite.children].filter((n): n is HTMLElement => n instanceof HTMLElement && !!n.dataset.cle)
    elements.sort((a, b) => Number(a.dataset.prio) - Number(b.dataset.prio))
    for (const el of elements) {
      const [x, y] = ancre(el.dataset.cle!)
      const [px, py] = versLEcran(r, c, x, y)
      const dehors = px < -80 || py < -80 || px > c.largeur + 80 || py > c.hauteur + 80
      el.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0)`
      el.style.visibility = dehors ? 'hidden' : ''
      if (dehors) continue
      const demi = Number(el.dataset.demi || 20)
      const nom = loin ? 0 : Number(el.dataset.nom || 0)
      const entier = { x0: px - Math.max(demi, nom / 2), x1: px + Math.max(demi, nom / 2), y0: py - demi, y1: py + demi + (nom ? 18 : 0) }
      const serre = touche(entier)
      el.classList.toggle('serre', serre)
      poses.push(serre ? { x0: px - 11, x1: px + 11, y0: py - 11, y1: py + 11 } : entier)
    }
  }, [])
  // La largeur de chaque nom, lue une fois après chaque rendu : la lire à chaque image ferait recalculer la page en plein
  // glissé.
  useLayoutEffect(() => {
    const boite = reperes.current
    if (!boite) return
    for (const el of boite.children) {
      if (!(el instanceof HTMLElement)) continue
      const nom = el.querySelector<HTMLElement>('.inv-repere-nom')
      const marque = el.querySelector<HTMLElement>('.inv-repere-marque')
      // Un nom caché (serré, ou de loin) se mesure zéro : il garde la largeur lue quand il se voyait.
      if (nom?.offsetWidth) el.dataset.nom = String(nom.offsetWidth)
      if (marque?.offsetWidth) el.dataset.demi = String(marque.offsetWidth / 2)
    }
    if (regard.current) poser(regard.current)
  })

  /** Le plan garde son calque le temps d'un geste, puis le rend : rastérisé de nouveau à sa taille, il reste net au zoom. */
  const enMouvement = () => {
    plan.current?.classList.add('en-mouvement')
    if (repos.current) window.clearTimeout(repos.current)
    repos.current = window.setTimeout(() => plan.current?.classList.remove('en-mouvement'), 180)
  }
  const arreter = () => {
    if (animation.current) cancelAnimationFrame(animation.current)
    animation.current = null
  }
  const aller = (r: Regard) => {
    enMouvement()
    poser(borner(r, cadre.current))
  }
  const voler = (vers: Regard) => {
    arreter()
    const depart = regard.current
    if (!depart) return aller(vers)
    const arrivee = borner(vers, cadre.current)
    const duree = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 0 : dureeDeLEnvol(depart, arrivee, cadre.current)
    if (!duree) return aller(arrivee)
    const t0 = performance.now()
    const image = (now: number) => {
      const t = Math.min(1, (now - t0) / duree)
      aller(entre(depart, arrivee, t))
      animation.current = t < 1 ? requestAnimationFrame(image) : null
    }
    animation.current = requestAnimationFrame(image)
  }

  /**
   * Le front, cadré dans ce que la tête et le pied laissent voir : la France et les fronts les plus proches d'elle,
   * autant qu'il en tient sans descendre sous l'échelle d'ouverture — un front au bout du monde attend qu'on y aille.
   */
  const regardDuFront = useCallback(
    (avecLesNeufs = false): Regard => {
      const [bx, by] = ancre(BASE.cle)
      const loinDeLaBase = (c: string) => Math.hypot(ancre(c)[0] - bx, ancre(c)[1] - by)
      const fronts = CLES.filter(c => etats.get(c) === 'front').sort((a, b) => loinDeLaBase(a) - loinDeLaBase(b))
      const options = { marge: 44, haut: marges.current.haut, bas: marges.current.bas, max: 1.1 }
      // À l'ouverture, ce qui a été libéré depuis sa visite est dans le cadre, quoi qu'il coûte : c'est là que la lumière
      // va gagner.
      const neufsVus = avecLesNeufs ? [...neufs].filter(c => etats.get(c) === 'libre') : []
      let vus: string[] = [BASE.cle, ...neufsVus]
      const min = neufsVus.length ? 0.3 : ECHELLE_D_OUVERTURE
      for (const f of fronts) {
        if (cadrer([...vus, f].map(ancre), cadre.current, { ...options, min: 0 }).echelle < min && vus.length > 1) break
        vus = [...vus, f]
      }
      return cadrer(vus.map(ancre), cadre.current, { ...options, min })
    },
    [etats, neufs],
  )

  useImperativeHandle(pilote, () => ({
    voler(cle: string) {
      const r = regard.current
      const [x, y] = ancre(cle)
      const echelle = Math.max(r?.echelle ?? 0.6, 0.7)
      // Le territoire au milieu de ce que la fiche laisse voir au-dessus d'elle.
      const decalage = (marges.current.bas - marges.current.haut) / 2 / echelle
      voler({ x, y: y + decalage, echelle })
    },
    revenirAuFront() {
      voler(regardDuFront())
    },
  }))

  // ── La taille de l'écran ────────────────────────────────────────────────
  useLayoutEffect(() => {
    const el = ecran.current
    if (!el) return
    const mesurer = () => {
      const r = el.getBoundingClientRect()
      cadre.current = { largeur: Math.max(1, r.width), hauteur: Math.max(1, r.height), monde: MONDE }
      // La première mesure cadre le front ; les suivantes — un téléphone qu'on tourne — gardent le regard.
      poser(regard.current ? borner(regard.current, cadre.current) : regardDuFront(true))
    }
    mesurer()
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(mesurer) : null
    ro?.observe(el)
    return () => ro?.disconnect()
    // Une seule fois : le regard d'ouverture ne se refait pas quand la vue change, on ne déplace pas la carte sous le doigt.
  }, [])

  // ── Le brouillard et la lumière ─────────────────────────────────────────
  const largeurDesCalques = Math.ceil(MONDE.largeur / FINESSE)
  const hauteurDesCalques = Math.ceil(MONDE.hauteur / FINESSE)
  const texture = useMemo(() => bruit(largeurDesCalques, hauteurDesCalques), [largeurDesCalques, hauteurDesCalques])
  useEffect(() => {
    const ctxB = brume.current?.getContext('2d')
    const ctxL = lumiere.current?.getContext('2d')
    if (!ctxB || !ctxL || typeof document === 'undefined') return
    const w = largeurDesCalques
    const h = hauteurDesCalques
    const toile = document.createElement('canvas')
    toile.width = w
    toile.height = h
    const ctx = toile.getContext('2d', { willReadFrequently: true })
    if (!ctx) return
    const fronts = CLES.filter(c => etats.get(c) === 'front')
    const libres = CLES.filter(c => etats.get(c) === 'libre' || etats.get(c) === 'base')
    // L'avancée : chaque territoire libéré depuis sa visite s'allume depuis un voisin déjà libre ; les fronts qu'il ouvre
    // sortent ensuite du brouillard.
    const avances = [...neufs].filter(c => etats.get(c) === 'libre')
    const entreeDe = new Map(
      avances.map(c => {
        const voisin = voisinsDe(c).find(v => (etats.get(v) === 'libre' || etats.get(v) === 'base') && !neufs.has(v)) ?? (c === BASE.cle ? null : BASE.cle)
        return [c, voisin ? ancre(voisin) : ancre(c)] as const
      }),
    )
    const ouverts = new Set(fronts.filter(f => voisinsDe(f).some(v => neufs.has(v)) && !voisinsDe(f).some(v => (etats.get(v) === 'libre' || etats.get(v) === 'base') && !neufs.has(v))))
    const masque = (dessiner: (fill: (cle: string, alpha: number, cercle?: readonly [number, number, number]) => void) => void, rayon: number) => {
      ctx.clearRect(0, 0, w, h)
      ctx.save()
      ctx.scale(1 / FINESSE, 1 / FINESSE)
      ctx.fillStyle = '#fff'
      dessiner((cle, alpha, cercle) => {
        if (alpha <= 0) return
        ctx.save()
        ctx.globalAlpha = alpha
        if (cercle) {
          ctx.beginPath()
          ctx.arc(cercle[0], cercle[1], Math.max(0, cercle[2]), 0, Math.PI * 2)
          ctx.clip()
        }
        const p = cheminDe(cle)
        if (p) ctx.fill(p)
        else if (cle === VAISSEAU) {
          ctx.beginPath()
          ctx.arc(ancre(cle)[0], ancre(cle)[1], RAYON_DU_VAISSEAU, 0, Math.PI * 2)
          ctx.fill()
        }
        ctx.restore()
      })
      ctx.restore()
      const data = ctx.getImageData(0, 0, w, h).data
      const out = new Float32Array(w * h)
      for (let i = 0; i < out.length; i++) out[i] = data[i * 4 + 3] / 255
      return flouter(out, w, h, rayon)
    }
    const imageB = ctxB.createImageData(w, h)
    const imageL = ctxL.createImageData(w, h)
    const peindre = (t: number) => {
      const lum = avanceeDeLaLumiere(t)
      const levee = leveeDuBrouillard(t)
      const rayonDe = (c: string) => {
        const [ex, ey] = entreeDe.get(c)!
        const [ax, ay] = ancre(c)
        return (Math.hypot(ax - ex, ay - ey) * 2 + 260) * lum
      }
      const libre = masque(fill => {
        for (const c of libres) {
          if (entreeDe.has(c)) fill(c, 1, [...entreeDe.get(c)!, rayonDe(c)])
          else fill(c, 1)
        }
      }, 2)
      const vu = masque(fill => {
        for (const c of [...libres, ...fronts]) fill(c, ouverts.has(c) ? levee : 1)
        if (etats.get(VAISSEAU) === 'front') fill(VAISSEAU, levee)
      }, 4)
      const emprise = masque(fill => {
        for (const c of fronts) fill(c, prise(parCle.get(c)) * (ouverts.has(c) ? levee : 1))
      }, 3)
      const m: MasquesDuMonde = { largeur: w, hauteur: h, vu, libre, emprise }
      composerLeBrouillard(m, texture, imageB.data)
      composerLaLumiere(m, flouter(libre, w, h, 7), imageL.data)
      ctxB.putImageData(imageB, 0, 0)
      ctxL.putImageData(imageL, 0, 0)
    }
    const calme = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (!avances.length || calme) {
      peindre(1)
      return
    }
    let fin = false
    let image: number | null = null
    const t0 = performance.now() + 350
    const tour = (now: number) => {
      if (fin) return
      const t = Math.min(1, Math.max(0, (now - t0) / AVANCEE_MS))
      peindre(t)
      image = t < 1 ? requestAnimationFrame(tour) : null
    }
    peindre(0)
    image = requestAnimationFrame(tour)
    return () => {
      fin = true
      if (image) cancelAnimationFrame(image)
    }
  }, [etats, neufs, parCle, texture, largeurDesCalques, hauteurDesCalques])

  // ── Les gestes ──────────────────────────────────────────────────────────
  const doigts = useRef(new Map<number, { x: number; y: number }>())
  const geste = useRef<{ x0: number; y0: number; t0: number; bouge: boolean; ecart: number; milieu: [number, number]; vitesse: [number, number]; dernier: number } | null>(null)

  const coin = (e: { clientX: number; clientY: number }): [number, number] => {
    const r = ecran.current!.getBoundingClientRect()
    return [e.clientX - r.left, e.clientY - r.top]
  }
  const milieuEtEcart = () => {
    const p = [...doigts.current.values()]
    if (p.length < 2) return { milieu: [p[0]?.x ?? 0, p[0]?.y ?? 0] as [number, number], ecart: 0 }
    return { milieu: [(p[0].x + p[1].x) / 2, (p[0].y + p[1].y) / 2] as [number, number], ecart: Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) }
  }
  const surPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    // Ses boutons à elle — zoomer, revenir au front — gardent leur clic : capturé par la carte, il ne leur arrivait plus.
    if ((e.target as Element).closest('.inv-monde-zoom')) return
    arreter()
    ecran.current?.setPointerCapture(e.pointerId)
    const [x, y] = coin(e)
    doigts.current.set(e.pointerId, { x, y })
    const { milieu, ecart } = milieuEtEcart()
    geste.current = {
      x0: geste.current && doigts.current.size > 1 ? geste.current.x0 : x,
      y0: geste.current && doigts.current.size > 1 ? geste.current.y0 : y,
      t0: performance.now(),
      bouge: doigts.current.size > 1 || !!geste.current?.bouge,
      ecart,
      milieu,
      vitesse: [0, 0],
      dernier: performance.now(),
    }
  }
  const surPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const g = geste.current
    if (!g || !doigts.current.has(e.pointerId) || !regard.current) return
    const [x, y] = coin(e)
    doigts.current.set(e.pointerId, { x, y })
    const { milieu, ecart } = milieuEtEcart()
    if (!g.bouge && Math.hypot(x - g.x0, y - g.y0) < TOUCHER_PX) return
    g.bouge = true
    const dx = milieu[0] - g.milieu[0]
    const dy = milieu[1] - g.milieu[1]
    let r = glisser(regard.current, cadre.current, dx, dy)
    if (ecart && g.ecart) r = zoomerAutour(r, cadre.current, ecart / g.ecart, milieu[0], milieu[1])
    const now = performance.now()
    const dt = Math.max(1, now - g.dernier)
    // La vitesse, lissée sur les dernières images : c'est elle que l'élan prolonge.
    g.vitesse = [g.vitesse[0] * 0.6 + (dx / dt) * 0.4, g.vitesse[1] * 0.6 + (dy / dt) * 0.4]
    g.dernier = now
    g.milieu = milieu
    g.ecart = ecart
    aller(r)
  }
  const surPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const g = geste.current
    if (!doigts.current.delete(e.pointerId) || !g) return
    if (doigts.current.size > 0) {
      // Un doigt levé d'un pincement : le suivant reprend le glissé de là où il est.
      const { milieu, ecart } = milieuEtEcart()
      g.milieu = milieu
      g.ecart = ecart
      return
    }
    geste.current = null
    if (!g.bouge) return toucher(coin(e))
    // Relâché en glissant, le monde file encore un peu.
    if (performance.now() - g.dernier > 80 || !regard.current) return
    let [vx, vy] = g.vitesse
    let avant = performance.now()
    const image = (now: number) => {
      const pas = elan(vx, vy, now - avant)
      avant = now
      vx = pas.vx
      vy = pas.vy
      if (regard.current) aller(glisser(regard.current, cadre.current, pas.dx, pas.dy))
      animation.current = pas.fini ? null : requestAnimationFrame(image)
    }
    animation.current = requestAnimationFrame(image)
  }
  const surPointerCancel = (e: ReactPointerEvent<HTMLDivElement>) => {
    doigts.current.delete(e.pointerId)
    if (!doigts.current.size) geste.current = null
  }

  /** Le doigt a touché sans glisser : le repère dessous, sinon le territoire dont la forme est là. */
  const toucher = ([px, py]: [number, number]) => {
    const r = regard.current
    const el = ecran.current
    if (!r || !el) return
    const box = el.getBoundingClientRect()
    const sous = document.elementsFromPoint(box.left + px, box.top + py).find(n => n instanceof HTMLElement && n.dataset.cle && n.closest('.inv-monde-reperes'))
    const deRepere = (sous as HTMLElement | undefined)?.dataset.cle
    if (deRepere) return onTerritoire(deRepere)
    const [mx, my] = versLeMonde(r, cadre.current, px, py)
    const ctx = document.createElement('canvas').getContext('2d')
    const sur = ctx ? CLES.find(c => {
      const p = cheminDe(c)
      return p ? ctx.isPointInPath(p, mx, my) : false
    }) : undefined
    if (sur && etats.get(sur) !== 'cache') return onTerritoire(sur)
    onAilleurs(sur ?? null)
  }

  const surMolette = (e: WheelEvent<HTMLDivElement>) => {
    if (!regard.current) return
    arreter()
    const [px, py] = coin(e)
    aller(zoomerAutour(regard.current, cadre.current, Math.exp(-e.deltaY * 0.0015), px, py))
  }
  const zoomer = (facteur: number) => {
    const r = regard.current
    if (!r) return
    const c = cadre.current
    voler(zoomerAutour(r, c, facteur, c.largeur / 2, c.hauteur / 2))
  }
  const surTouche = (e: KeyboardEvent<HTMLDivElement>) => {
    const r = regard.current
    if (!r || e.target !== e.currentTarget) return
    const pas = 80
    const fleches: Record<string, [number, number]> = { ArrowLeft: [pas, 0], ArrowRight: [-pas, 0], ArrowUp: [0, pas], ArrowDown: [0, -pas] }
    if (fleches[e.key]) {
      e.preventDefault()
      voler(glisser(r, cadre.current, ...fleches[e.key]))
    } else if (e.key === '+' || e.key === '=') zoomer(1.6)
    else if (e.key === '-') zoomer(1 / 1.6)
  }
  // La molette de React est passive : on l'écoute nous-mêmes, pour que la page ne défile pas sous la carte.
  useEffect(() => {
    const el = ecran.current
    if (!el) return
    const bloquer = (e: Event) => e.preventDefault()
    el.addEventListener('wheel', bloquer, { passive: false })
    return () => el.removeEventListener('wheel', bloquer)
  }, [])
  useEffect(() => () => {
    arreter()
    if (repos.current) window.clearTimeout(repos.current)
  }, [])

  const routeVue = (a: string, b: string) => etats.get(a) !== 'cache' || etats.get(b) !== 'cache'
  const routeLibre = (a: string, b: string) => {
    const ea = etats.get(a)
    const eb = etats.get(b)
    return (ea === 'libre' || ea === 'base') && (eb === 'libre' || eb === 'base')
  }

  return (
    <div
      ref={ecran}
      className="inv-monde"
      role="group"
      aria-label="La carte de l’Invasion : glisse pour te déplacer, pince pour zoomer"
      tabIndex={0}
      onPointerDown={surPointerDown}
      onPointerMove={surPointerMove}
      onPointerUp={surPointerUp}
      onPointerCancel={surPointerCancel}
      onWheel={surMolette}
      onKeyDown={surTouche}
    >
      <div ref={plan} className="inv-monde-plan" style={{ width: MONDE.largeur, height: MONDE.hauteur }} aria-hidden="true">
        {/* Le monde peint sur le croquis de ses contours (`decors.ts`, `invasion-monde`) ; sans lui, ses terres se dessinent. */}
        {MONDE_PEINT && <img className="inv-monde-peinture" src={MONDE_PEINT} alt="" draggable={false} decoding="async" />}
        <svg className={'inv-monde-terres' + (MONDE_PEINT ? ' peint' : '')} viewBox={`0 0 ${MONDE.largeur} ${MONDE.hauteur}`} width={MONDE.largeur} height={MONDE.hauteur}>
          <path className="inv-terre-sans-nom" d={TERRES_SANS_NOM} />
          {CLES.filter(c => FORMES_DU_MONDE[c]).map(c => (
            <path key={c} className={`inv-terre inv-terre-${etats.get(c)}`} d={FORMES_DU_MONDE[c]} />
          ))}
        </svg>
        <canvas ref={lumiere} className="inv-monde-calque" width={largeurDesCalques} height={hauteurDesCalques} />
        <svg className="inv-monde-contours" viewBox={`0 0 ${MONDE.largeur} ${MONDE.hauteur}`} width={MONDE.largeur} height={MONDE.hauteur}>
          {ROUTES_DE_LA_CARTE.filter(([a, b]) => routeVue(a, b)).map(([a, b]) => (
            <line
              key={`${a}-${b}`}
              className={routeLibre(a, b) ? 'inv-route inv-route-libre' : 'inv-route'}
              x1={ancre(a)[0]}
              y1={ancre(a)[1]}
              x2={ancre(b)[0]}
              y2={ancre(b)[1]}
              vectorEffect="non-scaling-stroke"
            />
          ))}
          {CLES.filter(c => FORMES_DU_MONDE[c] && etats.get(c) !== 'cache').map(c => (
            <path key={c} className={`inv-contour inv-contour-${etats.get(c)}${choisi === c ? ' choisi' : ''}`} d={FORMES_DU_MONDE[c]} vectorEffect="non-scaling-stroke" />
          ))}
        </svg>
        <canvas ref={brume} className="inv-monde-calque inv-monde-brume" width={largeurDesCalques} height={hauteurDesCalques} />
      </div>
      <div ref={reperes} className="inv-monde-reperes">
        {visibles.map(c => (
          <Repere
            key={c}
            cle={c}
            etat={etats.get(c)!}
            t={parCle.get(c)}
            choisi={choisi === c}
            neuf={neufs.has(c)}
            bataille={vue.bataille?.territoire === c}
            prio={prioriteDuRepere(c, etats.get(c)!, parCle.get(c), choisi === c, vue.bataille?.territoire === c)}
            onOuvrir={() => onTerritoire(c)}
          />
        ))}
      </div>
      <div className="inv-monde-zoom">
        <button type="button" className="inv-monde-zoom-souris" aria-label="Zoomer" onClick={() => zoomer(1.6)}>
          <Icon name="plus" />
        </button>
        <button type="button" className="inv-monde-zoom-souris" aria-label="Dézoomer" onClick={() => zoomer(1 / 1.6)}>
          <Icon name="moins" />
        </button>
        {/* Parti loin — l'Australie, le vaisseau —, on revient au front d'un toucher. */}
        <button type="button" aria-label="Revenir au front" onClick={() => voler(regardDuFront())}>
          <Icon name="target" />
        </button>
      </div>
    </div>
  )
})

/**
 * L'ordre où les repères se posent, et où ils gardent leur nom quand ils se couvrent : celui qu'on regarde, la base,
 * le lieu de la bataille du jour — tout le monde doit le trouver —, un front qui attend quelque chose — une brèche,
 * une escouade, le vaisseau —, les autres fronts, puis ce qui est libre, dont l'avatar dit déjà l'essentiel.
 */
function prioriteDuRepere(cle: string, etat: EtatSurLaCarte, t: TerritoireVu | undefined, choisi: boolean, bataille: boolean): number {
  if (choisi) return 0
  if (etat === 'base') return 1
  if (etat === 'front' && bataille) return 2
  if (etat === 'front') return t?.breches.length || t?.escouade || cle === VAISSEAU ? 3 : 4
  return 5
}

/** Ce qu'un repère dit à l'oreille : son nom et où il en est. */
function ceQueDitLeRepere(cle: string, etat: EtatSurLaCarte, t: TerritoireVu | undefined, bataille: boolean): string {
  if (etat === 'base') return `${BASE.nom}, ta base`
  if (etat === 'libre') return `${nomLong(cle)}, libéré${t?.libere?.dernier ? ` par ${t.libere.dernier.prenom}` : ''}`
  const p = Math.round(prise(t) * 100)
  const signes = [bataille ? 'la bataille du jour' : '', t?.breches.length ? 'brèche ouverte' : '', t?.escouade ? 'escouade en route' : ''].filter(Boolean)
  return `${nomLong(cle)}, au front, ${p} % d’emprise${signes.length ? `, ${signes.join(', ')}` : ''}`
}

/**
 * Un repère sur la carte, à taille constante : la France et son étoile, un
 * territoire libre et l'avatar de qui l'a libéré, un front et la figure qui le
 * tient, sa jauge d'emprise sous son nom. Un bouton : au clavier, il ouvre sa
 * fiche ; au doigt, c'est la carte qui le trouve (`toucher`).
 */
function Repere({
  cle,
  etat,
  t,
  choisi,
  neuf,
  bataille,
  prio,
  onOuvrir,
}: {
  cle: string
  etat: EtatSurLaCarte
  t: TerritoireVu | undefined
  choisi: boolean
  neuf: boolean
  bataille: boolean
  prio: number
  onOuvrir: () => void
}) {
  const classes = ['inv-repere', `inv-repere-${etat}`]
  if (choisi) classes.push('choisi')
  if (neuf) classes.push('inv-repere-neuf')
  if (etat === 'front' && bataille) classes.push('inv-repere-bataille')
  if (cle === VAISSEAU) classes.push('inv-repere-vaisseau')
  return (
    <button
      type="button"
      className={classes.join(' ')}
      data-cle={cle}
      data-prio={prio}
      // Le plus important passe devant quand deux repères se touchent encore.
      style={{ zIndex: 10 - prio }}
      aria-label={ceQueDitLeRepere(cle, etat, t, bataille)}
      // Au doigt et à la souris, la carte trouve le repère sous le geste (`toucher`) ; le clic qui suit ne compte pas deux fois.
      onClick={e => {
        if (e.detail === 0) onOuvrir()
      }}
    >
      <span className="inv-repere-marque" aria-hidden="true">
        {etat === 'base' ? (
          <Icon name="star" />
        ) : etat === 'libre' ? (
          t?.libere?.dernier ? <AvatarEnLigne de={t.libere.dernier} /> : <Icon name="star" />
        ) : (
          <FigureDeLInvasion qui={occupantDe(cle)} />
        )}
        {/* Deux épées au lieu de la bataille du jour : elle passe devant une brèche ou une escouade, que sa fiche dit. */}
        {etat === 'front' && (bataille || t?.breches.length || t?.escouade) ? (
          <span className="inv-repere-signe">
            <Icon name={bataille ? 'swords' : t?.breches.length ? 'zap' : 'users'} />
          </span>
        ) : null}
      </span>
      <span className="inv-repere-nom" aria-hidden="true">
        {nomCourt(cle)}
        {etat === 'front' && (
          <i className="inv-repere-jauge" style={{ '--prise': `${Math.round(prise(t) * 100)}%` } as CSSProperties} />
        )}
      </span>
    </button>
  )
}
