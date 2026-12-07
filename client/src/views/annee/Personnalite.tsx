import { useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import type { AnneeDUnJoueur, RareteDeLAnnee } from '../../../../shared/annee'
import { Calme, Confettis, d, hasard } from './Ecrans'
import {
  COULEURS_DES_RARETES,
  CRANS_DE_LA_BARRE,
  ORDRE_DES_RARETES,
  degradeDeLaBarre,
  effetsDe,
  type EffetDeLaRevelation,
  nomDeLaRarete,
  partEnDescente,
  planDeLaDescente,
  positionDansLaDescente,
  rareteALaPosition,
  verdictDe,
} from './recit'

// La révélation de la personnalité (le souhait du propriétaire du 7 décembre
// 2026 : « une petite barre qui montre le % de gens qui ont cette personnalité
// avec du suspense et justement plus on est unique plus c'est rare et il y a
// des effets visuels stylés »).
//
// La carte paraît, puis « Combien de joueurs te ressemblent ? » : la barre part
// de 100 % et descend sur l'échelle de `positionSurLaBarre` — 20, 10, 5 et 2 %
// s'y espacent au lieu de s'entasser au bord —, cran par cran : elle s'arrête
// sur chacun qu'elle passe, de plus en plus longtemps, l'allume, et la rareté
// de la zone où elle entre se dit en dessous (`planDeLaDescente`) ; le
// pourcentage décompte, et elle freine jusqu'à la part. Arrêtée là, la
// rareté tombe, et la carte prend ses effets — chacun ceux des raretés d'en
// dessous en plus des siens (`effetsDe`) : une lueur, un reflet qui balaie, des
// paillettes d'or, un holo arc-en-ciel et ses particules, des rayons, une pluie
// de confettis et la carte qui tremble, puis la couronne et l'éclair.
//
// Ce qui bouge à chaque image — la barre, son chiffre — s'écrit en direct dans
// le DOM (des références), jamais par l'état : React ne réécrit que les crans
// et la zone, quand ils changent. Sous « moins de mouvement », l'état final
// d'emblée, effets compris mais immobiles (`annee.css`). La page n'avance pas
// d'elle-même avant la fin (`onFini`) ; un toucher pendant la descente la
// mène au verdict plutôt qu'à l'écran suivant (`poserLaRetenue`) : on ne rate
// pas sa rareté d'un doigt trop pressé.

type Phase = 'carte' | 'question' | 'descente' | 'verdict' | 'fini'

/** Le temps de lire la carte, puis la question, avant que la barre ne parte ; puis celui de voir la rareté tomber. */
const CARTE_MS = 1300
const QUESTION_MS = 900
const VERDICT_MS = 1900

const rangDe = (r: RareteDeLAnnee) => ORDRE_DES_RARETES.indexOf(r)
const decoupe = (position: number) => `inset(0 ${((1 - position) * 100).toFixed(2)}% 0 0 round 7px)`

/** Des paillettes d'or autour de la carte, semées du même hasard à chaque fois, chacune à son rythme. */
function Paillettes() {
  const pieces = useMemo(() => {
    const r = hasard(11)
    return Array.from({ length: 18 }, (_, i) => {
      const cote = i % 4
      const le = r() * 100
      const x = cote === 0 ? le : cote === 1 ? 102 : cote === 2 ? le : -2
      const y = cote === 0 ? -3 : cote === 1 ? le : cote === 2 ? 103 : le
      return { x, y, taille: 9 + r() * 10, delai: r() * 2.4, duree: 1.6 + r() * 1.4 }
    })
  }, [])
  return (
    <div className="an-paillettes" aria-hidden="true">
      {pieces.map((p, i) => (
        <i key={i} style={{ left: `${p.x.toFixed(1)}%`, top: `${p.y.toFixed(1)}%`, width: p.taille, height: p.taille, animationDelay: `${p.delai.toFixed(2)}s`, animationDuration: `${p.duree.toFixed(2)}s` }} />
      ))}
    </div>
  )
}

/** Des particules de lumière qui montent de la carte, aux couleurs du holo. */
function Particules() {
  const pieces = useMemo(() => {
    const r = hasard(23)
    const couleurs = ['var(--r)', '#ffffff', '#ffd36e', '#7cf2ff', '#ff7ad9', '#b77bff']
    return Array.from({ length: 22 }, (_, i) => ({ x: 4 + r() * 92, taille: 3 + r() * 5, delai: r() * 2.6, duree: 2 + r() * 1.8, couleur: couleurs[i % couleurs.length], derive: (r() - 0.5) * 40 }))
  }, [])
  return (
    <div className="an-particules" aria-hidden="true">
      {pieces.map((p, i) => (
        <i
          key={i}
          style={
            {
              left: `${p.x.toFixed(1)}%`,
              width: p.taille,
              height: p.taille,
              '--c': p.couleur,
              '--derive': `${p.derive.toFixed(0)}px`,
              animationDelay: `${p.delai.toFixed(2)}s`,
              animationDuration: `${p.duree.toFixed(2)}s`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  )
}

export function EcranPersonnalite({ a, onFini, poserLaRetenue }: { a: AnneeDUnJoueur; onFini: () => void; poserLaRetenue: (retenue: (() => boolean) | null) => void }) {
  const calme = useContext(Calme)
  const p = a.personnalite
  const verdict = useMemo(() => verdictDe(p), [p])
  const [phase, setPhase] = useState<Phase>(calme ? 'fini' : 'carte')
  // La zone que la barre traverse : la seule chose de la descente que React réécrit — à chaque cran passé.
  const [zone, setZone] = useState<Exclude<RareteDeLAnnee, 'unique'>>('commune')
  const phaseVue = useRef(phase)
  phaseVue.current = phase
  const couleurs = useRef<HTMLDivElement>(null)
  const tete = useRef<HTMLSpanElement>(null)
  const chiffre = useRef<HTMLSpanElement>(null)

  // Le déroulé : la carte, la question, la descente, le verdict, puis la fin — sans part à comparer, de la carte à la fin.
  useEffect(() => {
    if (phase === 'carte') {
      const t = window.setTimeout(() => setPhase(verdict ? 'question' : 'fini'), CARTE_MS)
      return () => window.clearTimeout(t)
    }
    if (phase === 'question') {
      const t = window.setTimeout(() => setPhase('descente'), QUESTION_MS)
      return () => window.clearTimeout(t)
    }
    if (phase === 'verdict') {
      // Un légendaire, un unique : le téléphone le sent aussi. Refusé ou absent, rien.
      if (p.rarete && rangDe(p.rarete) >= rangDe('legendaire')) {
        try {
          navigator.vibrate?.(p.rarete === 'unique' ? [40, 60, 40, 60, 120] : [30, 50, 80])
        } catch {
          // Pas de vibreur : la carte tremble déjà.
        }
      }
      const t = window.setTimeout(() => setPhase('fini'), VERDICT_MS)
      return () => window.clearTimeout(t)
    }
  }, [phase, verdict, p.rarete])

  // La fin, dite une fois à la page : elle peut avancer d'elle-même.
  const dite = useRef(false)
  useEffect(() => {
    if (phase !== 'fini' || dite.current) return
    dite.current = true
    onFini()
  }, [phase, onFini])

  // Un toucher pendant la révélation la mène au verdict, puis à sa fin ; finie, il passe à l'écran suivant.
  useEffect(() => {
    poserLaRetenue(() => {
      const ici = phaseVue.current
      if (ici === 'fini') return false
      setPhase(ici === 'verdict' || !verdict ? 'fini' : 'verdict')
      return true
    })
    return () => poserLaRetenue(null)
  }, [poserLaRetenue, verdict])

  // La descente, image par image : la barre, sa tête et le pourcentage s'écrivent en direct ; à chaque cran franchi,
  // la zone change — React la redit, le cran s'allume — et le téléphone le sent d'un battement.
  useLayoutEffect(() => {
    if (phase !== 'descente' || !verdict || !p.rarete) return
    const plan = planDeLaDescente(verdict.position)
    let raf = 0
    let debut = 0
    let traversee: Exclude<RareteDeLAnnee, 'unique'> = 'commune'
    const poser = (position: number) => {
      if (couleurs.current) couleurs.current.style.clipPath = decoupe(position)
      if (tete.current) tete.current.style.left = `${(position * 100).toFixed(2)}%`
      if (chiffre.current) chiffre.current.textContent = partEnDescente(position)
    }
    poser(1)
    const pas = (t: number) => {
      if (!debut) debut = t
      const ms = t - debut
      const position = positionDansLaDescente(plan, ms)
      poser(position)
      const z = rareteALaPosition(position)
      if (z !== traversee) {
        traversee = z
        setZone(z)
        try {
          navigator.vibrate?.(12)
        } catch {
          // Pas de vibreur : le cran s'allume, ça suffit.
        }
      }
      if (ms < plan.dureeMs) raf = requestAnimationFrame(pas)
      else setPhase('verdict')
    }
    raf = requestAnimationFrame(pas)
    return () => cancelAnimationFrame(raf)
  }, [phase, verdict, p.rarete])

  const arrivee = phase === 'verdict' || phase === 'fini'
  const position = arrivee && verdict ? verdict.position : 1
  const atteinte = phase === 'descente' ? zone : arrivee && verdict ? rareteALaPosition(verdict.position) : 'commune'
  const effets = arrivee ? effetsDe(p.rarete) : []
  const a_ = (e: EffetDeLaRevelation) => effets.includes(e)
  const couleur = p.rarete ? COULEURS_DES_RARETES[p.rarete] : COULEURS_DES_RARETES.commune
  const classes = ['an-perso', `an-phase-${phase}`, ...(p.rarete ? [`an-r-${p.rarete}`] : []), ...effets.map(e => `an-fx-${e}`)]

  return (
    <div className={classes.join(' ')} style={{ '--r': couleur, '--zone': COULEURS_DES_RARETES[arrivee && p.rarete ? p.rarete : atteinte] } as CSSProperties}>
      {/* Ce qui brille derrière et par-dessus la scène, dans un cadre qui ne fait rien défiler. */}
      <div className="an-fx-fond" aria-hidden="true">
        {a_('rayons') && <div className="an-rayons" />}
        {a_('confettis') && <Confettis n={64} graine={41} className="an-pluie" couleurs={[couleur, '#ffd36e', '#ffffff', '#ff8fab', '#7cf2a6', '#b77bff']} />}
        {phase === 'verdict' && a_('eclair') && <i className="an-flash" />}
        {phase === 'verdict' && p.rarete && rangDe(p.rarete) >= rangDe('rare') && <i className="an-onde" />}
      </div>
      <p className="an-surtitre an-v">Ta personnalité de l’année</p>
      <div className="an-perso-scene">
        <div className="an-perso-halo" aria-hidden="true" />
        {a_('particules') && <Particules />}
        <div className="an-perso-carte an-pop" style={d(0.25)}>
          {a_('holo') && (
            <div className="an-holo" aria-hidden="true">
              <i />
            </div>
          )}
          {a_('reflet') && <div className="an-reflet" aria-hidden="true" />}
          <div className="an-perso-emoji" aria-hidden="true">
            {a_('couronne') && <span className="an-couronne">👑</span>}
            <span>{p.emoji}</span>
          </div>
          <h2 className="an-perso-nom">{p.nom}</h2>
          <p className="an-perso-phrase">{p.phrase}</p>
          {p.traits.length > 0 && (
            <ul className="an-traits" aria-label="Tes traits">
              {p.traits.map(t => (
                <li key={t.label}>
                  <span aria-hidden="true">{t.emoji}</span> {t.label}
                </li>
              ))}
            </ul>
          )}
        </div>
        {a_('paillettes') && <Paillettes />}
      </div>

      <div className="an-jauge">
        {verdict && p.rarete ? (
          <>
            <p className="an-jauge-question">Combien de joueurs te ressemblent ?</p>
            <p className="an-jauge-chiffre" aria-hidden="true">
              {phase === 'descente' ? <span key="descend" ref={chiffre} /> : <span key="pose">{arrivee ? verdict.chiffre : '100 %'}</span>}
            </p>
            <div className="an-barre" aria-hidden="true">
              <div className="an-barre-couleurs" ref={couleurs} style={{ background: degradeDeLaBarre(), ...(phase === 'descente' ? {} : { clipPath: decoupe(position) }) }} />
              {CRANS_DE_LA_BARRE.map(c => (
                <i key={c.rarete} className={`an-cran${rangDe(atteinte) >= rangDe(c.rarete) ? ' an-passe' : ''}`} style={{ left: `${(c.position * 100).toFixed(2)}%`, '--c': COULEURS_DES_RARETES[c.rarete] } as CSSProperties} />
              ))}
              <span className="an-barre-tete" ref={tete} style={phase === 'descente' ? undefined : { left: `${(position * 100).toFixed(2)}%` }}>
                {arrivee && p.rarete === 'unique' ? '👑' : null}
              </span>
            </div>
            <div className="an-crans" aria-hidden="true">
              {CRANS_DE_LA_BARRE.map(c => (
                <span key={c.rarete} className={rangDe(atteinte) >= rangDe(c.rarete) ? 'an-passe' : undefined} style={{ left: `${(c.position * 100).toFixed(2)}%`, '--c': COULEURS_DES_RARETES[c.rarete] } as CSSProperties}>
                  {c.texte}
                </span>
              ))}
            </div>
            <div className="an-verdict" aria-hidden="true">
              {arrivee ? (
                <>
                  <span className={`an-badge an-badge-${p.rarete}`}>
                    {p.rarete === 'unique' && <span className="an-badge-couronne">👑</span>}
                    {nomDeLaRarete(p.rarete)}
                  </span>
                  <p className="an-verdict-phrase">{verdict.phrase}</p>
                </>
              ) : phase === 'descente' ? (
                <p className="an-zone" key={atteinte}>
                  {nomDeLaRarete(atteinte)}…
                </p>
              ) : null}
            </div>
            {/* Le lecteur d'écran lit le verdict d'emblée, en une phrase : la barre qui descend lui est cachée. */}
            <p className="sr-only">{`Rareté : ${nomDeLaRarete(p.rarete)}. ${verdict.phrase}`}</p>
          </>
        ) : (
          <p className="an-jauge-rien">Trop peu de joueurs cette année pour comparer.</p>
        )}
      </div>
    </div>
  )
}
