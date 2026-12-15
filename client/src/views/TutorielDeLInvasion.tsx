// Le tutoriel de l'Invasion : six images plein écran, une phrase chacune
// (le propriétaire, le 6 décembre 2026 : « un tutoriel expliqué simplement et
// très visuel pour permettre à tous de comprendre. Il faut pas qu'il y ait
// trop de texte car ça risque de perdre les gens. Le "Comment ça marche"
// n'est jamais utilisé […] quitte à pouvoir le rejouer après via un bouton »).
// Il s'ouvre de lui-même à la première visite d'une saison ouverte — vu, le
// serveur le retient pour tous ses appareils (`POST /api/campagne/invasion/
// tutoriel`) —, puis se rejoue de « Revoir le tuto », en tête de la carte.
//
// Chaque scène s'anime en CSS seul (`.inv-tuto`, `styles.css`) : ses figures
// sont posées à leur état final, et l'animation part de l'état d'avant — sous
// « moins de mouvement », la scène est d'emblée sa dernière image, qui dit
// tout. Les figures peintes de la carte (`invasion-peinte.ts`) s'y montrent
// quand elles sont livrées ; sans elles, des formes à leurs couleurs.

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { useModale } from '../modale'
import { Icon, type IconName } from '../components/Icon'
import { INVASION_PEINTE } from '../components/invasion-peinte'
import { FigureDeLInvasion } from '../components/FigureDeLInvasion'
import { BASE, BATAILLE, bonusDit, territoire, tombeAuBonus, voisinsDe } from '../../../shared/invasion'

const Amnesien = ({ className, style }: { className?: string; style?: CSSProperties }) => (
  <FigureDeLInvasion qui="amnesien" className={'tuto-figure' + (className ? ` ${className}` : '')} style={style} />
)
const Vaisseau = ({ className }: { className?: string }) => <FigureDeLInvasion qui="vaisseau" className={'tuto-figure' + (className ? ` ${className}` : '')} />

/** Le fond d'une scène : la carte peinte, ou sa nuit. */
const fondDeLaCarte = (): CSSProperties => (INVASION_PEINTE ? ({ '--tuto-carte': `url(${INVASION_PEINTE.carte})` } as CSSProperties) : {})

// ── Les cinq scènes ───────────────────────────────────────────────────────

/** Une place de la carte, en pourcentages : le cadre d'une scène a la proportion de la carte (358 × 300). */
const ici = (cle: string): CSSProperties => {
  const t = cle === BASE.cle ? BASE : territoire(cle)
  return t ? { left: `${t.x}%`, top: `${t.y}%` } : {}
}

/** 1. Le vaisseau descend, les Amnésiens tombent sur la carte, les lumières du savoir s'éteignent sous eux. */
function SceneDeLInvasion() {
  const tombes = ['allemagne', 'italie', 'russie', 'afrique', 'chine', 'etats-unis']
  return (
    <div className="tuto-scene tuto-scene-invasion" style={fondDeLaCarte()}>
      {tombes.map((c, i) => (
        <i key={c} className="tuto-lumiere" style={{ ...ici(c), animationDelay: `${0.9 + i * 0.2}s` }} />
      ))}
      <Vaisseau className="tuto-vaisseau" />
      {tombes.map((c, i) => (
        <Amnesien key={c} className="tuto-tombe" style={{ ...ici(c), animationDelay: `${0.6 + i * 0.2}s` }} />
      ))}
    </div>
  )
}

/**
 * Le cadrage qui approche la carte d'une poignée de territoires : tous dans le cadre, centrés, à `PART_DU_CADRE` de
 * sa largeur et de sa hauteur au plus. Un point `p` (en %) se pose en `t + s × p`. La carte peinte s'approche avec
 * eux, dans le même calque : agrandis seuls autour de la France, les points tombaient sur l'Atlantique et le
 * Royaume-Uni sortait du cadre (le retour du propriétaire, le 7 décembre 2026).
 */
const PART_DU_CADRE = 70
function cadrageSur(cles: readonly string[]): CSSProperties {
  const places = cles.map(c => (c === BASE.cle ? BASE : territoire(c))).filter((t): t is NonNullable<typeof t> => !!t)
  const xs = places.map(t => t.x)
  const ys = places.map(t => t.y)
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  const s = Math.min(PART_DU_CADRE / Math.max(1, x1 - x0), PART_DU_CADRE / Math.max(1, y1 - y0), 2.4)
  const t = (milieu: number) => `${(50 - s * milieu).toFixed(2)}%`
  return { '--zx': t((x0 + x1) / 2), '--zy': t((y0 + y1) / 2), '--zs': s.toFixed(3) } as CSSProperties
}

/** 2. La France libre et ses voisins au front, la carte qui s'approche d'eux : le doigt touche l'Italie. */
function SceneDuFront() {
  const voisins = voisinsDe(BASE.cle)
  return (
    <div className="tuto-scene tuto-scene-front" style={fondDeLaCarte()}>
      <div className="tuto-zoom" style={cadrageSur([BASE.cle, ...voisins])}>
        <svg className="tuto-routes" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {voisins.map(v => {
            const t = territoire(v)
            return t ? <line key={v} x1={BASE.x} y1={BASE.y} x2={t.x} y2={t.y} vectorEffect="non-scaling-stroke" /> : null
          })}
        </svg>
        <span className="tuto-noeud tuto-libre" style={ici(BASE.cle)}>
          <Icon name="star" />
        </span>
        {voisins.map(v => (
          <span key={v} className={'tuto-noeud tuto-front' + (v === 'italie' ? ' tuto-choisi' : '')} style={ici(v)} />
        ))}
        <Amnesien className="tuto-sur-front" style={ici('italie')} />
        <span className="tuto-doigt" style={ici('italie')}>
          <i />
        </span>
      </div>
    </div>
  )
}

/** 3. Une question, la bonne réponse, et l'emprise des Amnésiens qui recule. */
function SceneDeLaReponse() {
  return (
    <div className="tuto-scene tuto-scene-reponse">
      <div className="tuto-question">
        <span className="tuto-ligne-texte" />
        <span className="tuto-ligne-texte court" />
        <div className="tuto-reponses">
          <span />
          <span className="tuto-juste">
            <Icon name="check" />
          </span>
          <span />
          <span />
        </div>
      </div>
      <div className="tuto-ennemi">
        <Amnesien className="tuto-recule" />
        <span className="tuto-emprise" aria-hidden="true">
          <i />
        </span>
        <b className="tuto-moins">−3</b>
      </div>
    </div>
  )
}

/**
 * 4. Chacun ses forces, tous ensemble (le propriétaire, le 7 décembre 2026 : « dire ici que les assauts sont
 * limités par personne et qu'il faut se coordonner pour que chacun affronte [selon ses] forces ») : trois fronts,
 * chacun son thème ; trois résistants, chacun ses trois assauts du jour et son thème fort, qui vont chacun au sien —
 * leurs chemins se croisent : on se répartit —, et les trois fronts passent à l'or. Des figurants inventés, pas des
 * joueurs : leur emoji n'est l'avatar de personne (`figurant`, que `un-seul-avatar.test.ts` ne prend pas pour un joueur
 * dessiné par son seul emoji — un vrai joueur, ici, passerait par `AvatarEnLigne`).
 */
const FORCES: readonly { figurant: string; theme: IconName; front: number; depart: number }[] = [
  { figurant: '🦊', theme: 'music', front: 2, depart: 0 },
  { figurant: '🐼', theme: 'telescope', front: 0, depart: 1 },
  { figurant: '🦉', theme: 'gamepad', front: 1, depart: 2 },
]
/** Les trois fronts en haut de la scène, les trois résistants en bas, en pourcentages du cadre. */
const X_DES_COLONNES = [20, 50, 80]
/** Les fronts un peu au-dessus du milieu : leurs résistants, dessous, centrent la scène une fois arrivés. */
const Y_DES_FRONTS = '36%'
function SceneDesForces() {
  return (
    <div className="tuto-scene tuto-scene-forces" style={fondDeLaCarte()}>
      {FORCES.map(f => (
        <span key={f.theme} className="tuto-noeud tuto-front-theme" style={{ left: `${X_DES_COLONNES[f.front]}%`, top: Y_DES_FRONTS, animationDelay: `${1.6 + f.front * 0.15}s` }}>
          <Icon name={f.theme} />
        </span>
      ))}
      {FORCES.map((f, i) => (
        <span
          key={f.figurant}
          className="tuto-force"
          style={
            {
              left: `${X_DES_COLONNES[f.front]}%`,
              top: Y_DES_FRONTS,
              // Il part de sa place en bas, et monte au front de son thème : un écart en largeur de la scène (`cqw`).
              '--dx': `${X_DES_COLONNES[f.depart] - X_DES_COLONNES[f.front]}cqw`,
              animationDelay: `${0.5 + i * 0.12}s`,
            } as CSSProperties
          }
        >
          <span className="tuto-force-theme">
            <Icon name={f.theme} />
          </span>
          <span className="tuto-force-avatar">{f.figurant}</span>
          <span className="tuto-force-pions">
            <i />
            <i />
            <i />
          </span>
        </span>
      ))}
    </div>
  )
}

/**
 * 5. La bataille du jour (le 13 décembre 2026, à la place de l'appel du Général) : la veille, trois voix sur un thème,
 * qui s'allume ; le lendemain, trois résistants mènent leur charge sur l'ennemi le plus fort du front — deux épées —
 * (le 14 décembre 2026 : seules les charges font la bataille), la jauge se remplit, et le bonus de la bataille (« ×2 »,
 * `bonusDit`) tombe d'un coup à minuit. Des figurants inventés, comme aux forces.
 */
const VENUS: readonly { figurant: string; dx: number; dy: number }[] = [
  { figurant: '🦊', dx: -16, dy: 14 },
  { figurant: '🐼', dx: 0, dy: 18 },
  { figurant: '🦉', dx: 16, dy: 14 },
]
function SceneDeLaBataille() {
  const lieu = territoire('grece')!
  return (
    <div className="tuto-scene tuto-scene-bataille" style={fondDeLaCarte()}>
      {/* Le thème voté à gauche du lieu, le coup à droite : posés sur lui, ils le cachaient (le rendu du 13 décembre 2026). */}
      <span className="tuto-bataille-theme" style={{ left: `${lieu.x - 30}%`, top: `${lieu.y - 4}%` }}>
        <Icon name="gamepad" />
        <span className="tuto-bataille-voix">
          {VENUS.map((v, k) => (
            <i key={v.figurant} style={{ animationDelay: `${0.2 + k * 0.18}s` }} />
          ))}
        </span>
      </span>
      <span className="tuto-noeud tuto-bataille-lieu" style={ici('grece')}>
        <Icon name="swords" />
      </span>
      {VENUS.map((v, k) => (
        <span
          key={v.figurant}
          className="tuto-bataille-venu"
          style={{ left: `${lieu.x + v.dx}%`, top: `${lieu.y + v.dy}%`, '--dx': `${-v.dx * 2}cqw`, animationDelay: `${0.9 + k * 0.12}s` } as CSSProperties}
        >
          {v.figurant}
        </span>
      ))}
      <span className="tuto-bataille-jauge" style={{ left: `${lieu.x}%`, top: `${lieu.y + 30}%` }}>
        <i />
      </span>
      <b className="tuto-bataille-coup" style={{ left: `${lieu.x + 22}%`, top: `${lieu.y - 20}%` }}>
        {bonusDit(BATAILLE)}
      </b>
    </div>
  )
}

/** 6. Cinq assauts, puis les quatre surprises du butin qui s'allument au fil de la reconquête. */
function SceneDuButin() {
  return (
    <div className="tuto-scene tuto-scene-butin">
      <div className="tuto-pions" aria-hidden="true">
        {[0, 1, 2, 3, 4].map(i => (
          <i key={i} style={{ animationDelay: `${0.2 + i * 0.22}s` }} />
        ))}
      </div>
      <div className="tuto-surprises" aria-hidden="true">
        {['7', '13', '19', ''].map((n, i) => (
          <span key={i} className="tuto-surprise" style={{ animationDelay: `${1.5 + i * 0.35}s` }}>
            <b>
              <Icon name={n ? 'sparkles' : 'crown'} />
            </b>
            <small>{n || <Icon name="target" />}</small>
          </span>
        ))}
      </div>
    </div>
  )
}

interface CarteDuTuto {
  titre: string
  sous: string
  scene: () => ReactNode
}

/**
 * Les six images : une phrase chacune, et une ligne sous elle. La quatrième dit les assauts comptés et la
 * coordination, depuis le 7 décembre 2026 (« dire ici que les assauts sont limités par personne et qu'il faut se
 * coordonner […] et s'il y a aussi des choses à savoir par rapport à un Général ») ; la cinquième disait l'appel du
 * Général, la bataille du jour l'a remplacée le 13 décembre 2026.
 */
export const CARTES_DU_TUTO: readonly CarteDuTuto[] = [
  { titre: 'Les Amnésiens ont envahi la Terre', sous: 'Ils dévorent le savoir du monde, pays après pays.', scene: SceneDeLInvasion },
  { titre: 'Choisis un pays au front', sous: 'Juste à côté d’un pays déjà libre.', scene: SceneDuFront },
  { titre: 'Chaque bonne réponse les repousse', sous: 'Plus la question est dure, plus elle frappe fort.', scene: SceneDeLaReponse },
  { titre: 'Tous ensemble, on reprend la Terre', sous: 'Trois assauts par jour chacun : coordonnez-vous, chacun sur ses thèmes forts.', scene: SceneDesForces },
  { titre: 'Chaque jour, une bataille', sous: `La veille, votez son thème ; le jour venu, menez votre charge. Jauge pleine, tout tombe ${tombeAuBonus(BATAILLE)} à minuit.`, scene: SceneDeLaBataille },
  { titre: 'Mène 5 assauts : le butin est à toi', sous: 'Quatre surprises, débloquées ensemble.', scene: SceneDuButin },
]

/** Le doigt qui glisse de côté passe d'une image à l'autre ; au-delà de ce seuil, en pixels. */
const GLISSE = 40

export function TutorielDeLInvasion({ onFini }: { onFini: () => void }) {
  const boite = useRef<HTMLDivElement>(null)
  const [i, setI] = useState(0)
  const [sens, setSens] = useState<'avant' | 'arriere'>('avant')
  const depart = useRef<number | null>(null)
  useModale(boite, onFini)
  const dernier = i === CARTES_DU_TUTO.length - 1
  const aller = (k: number) => {
    if (k < 0 || k >= CARTES_DU_TUTO.length) return
    setSens(k > i ? 'avant' : 'arriere')
    setI(k)
  }
  const suivant = () => (dernier ? onFini() : aller(i + 1))
  useEffect(() => {
    const touche = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') aller(i + 1)
      if (e.key === 'ArrowLeft') aller(i - 1)
    }
    document.addEventListener('keydown', touche)
    return () => document.removeEventListener('keydown', touche)
  })
  const carte = CARTES_DU_TUTO[i]
  const Scene = carte.scene
  return (
    <div className="inv-tuto-voile">
      <div
        ref={boite}
        className="inv-tuto"
        role="dialog"
        aria-modal="true"
        aria-label="Comment jouer à l’Invasion"
        tabIndex={-1}
        onPointerDown={e => {
          depart.current = e.clientX
        }}
        onPointerUp={e => {
          if (depart.current === null) return
          const dx = e.clientX - depart.current
          depart.current = null
          if (dx <= -GLISSE) aller(i + 1)
          else if (dx >= GLISSE) aller(i - 1)
        }}
        onPointerCancel={() => {
          depart.current = null
        }}
      >
        <button type="button" className="inv-tuto-passer" onClick={onFini}>
          Passer
        </button>
        <section key={i} className={`inv-tuto-carte inv-tuto-${sens}`} aria-live="polite">
          <div className="inv-tuto-cadre" aria-hidden="true">
            <Scene />
          </div>
          <span className="inv-tuto-numero">{`${i + 1} sur ${CARTES_DU_TUTO.length}`}</span>
          <h2>{carte.titre}</h2>
          <p>{carte.sous}</p>
        </section>
        <div className="inv-tuto-pied">
          <div className="inv-tuto-points">
            {CARTES_DU_TUTO.map((c, k) => (
              <button key={k} type="button" className={k === i ? 'actif' : undefined} aria-label={`Image ${k + 1} : ${c.titre}`} aria-current={k === i || undefined} onClick={() => aller(k)} />
            ))}
          </div>
          <button type="button" className="btn btn-primary btn-big inv-tuto-suivant" onClick={suivant}>
            {dernier ? 'À l’assaut !' : 'Suivant'}
            <Icon name={dernier ? 'swords' : 'arrow-right'} />
          </button>
        </div>
      </div>
    </div>
  )
}
