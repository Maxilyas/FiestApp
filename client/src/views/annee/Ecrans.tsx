import { createContext, Fragment, useContext, useLayoutEffect, useMemo, useRef, type CSSProperties, type ReactNode } from 'react'
import { Avatar, Dessin } from '../../components/Avatar'
import { espacesFines, formatNumber } from '../../format'
import { compagnon as compagnonDe } from '../../../../shared/compagnons'
import { jourDe } from '../../../../shared/jour'
import { legendaire } from '../../../../shared/legendaires'
import type { AnneeDUnJoueur, JoueurDeLAnnee } from '../../../../shared/annee'
import {
  barresDesMois,
  calendrierDe,
  chezQui,
  emojiDeLaCategorie,
  enSecondes,
  heureEcrite,
  jourFetiche,
  leJour,
  moment,
  nomDeLaCategorie,
  ouLaQuestion,
  partEcrite,
  pluriel,
  pointsDeProgres,
  rangEcrit,
  repartition,
  reussite,
  secondesDuRecord,
} from './recit'

// Les écrans de « Ton année », un par section de `AnneeDUnJoueur` (la maquette
// validée, `retours/2026-12-07/retrospective/maquette.html`) : chacun reçoit
// l'année entière et ne se montre que si la sienne existe (`ecransDe`). Ils
// sont montés à leur tour, un à la fois : leurs entrées (`an-v`, `an-pop`,
// leur retard `--d`) se rejouent à chaque visite. Aucun ne dit le genre de
// qui le lit — « Ton adversaire », « personne d'autre n'a trouvé » : la page
// ne connaît pas son genre, et ne le devine pas.

/** « Moins de mouvement » : les compteurs posent leur nombre d'emblée, la feuille fige le reste. */
export const Calme = createContext(false)

/** Le retard d'une entrée, en secondes. */
export const d = (s: number) => ({ '--d': `${s}s` }) as CSSProperties

/** Son avatar, tel qu'il le porte : un joueur n'a qu'un avatar (`Avatar`, ce qu'il porte compris). */
export function SonAvatar({ j, grand }: { j: JoueurDeLAnnee; grand?: boolean }) {
  return <Avatar avatar={j.avatar} finition={j.finition} legendaire={j.legendaire} eclat={j.eclat} sceau={j.sceau} grand={grand} />
}

/** Un générateur de hasard qui redit la même suite pour la même graine : deux photos de la page se comparent. */
export function hasard(graine: number): () => number {
  let s = graine % 2147483647 || 1
  return () => (s = (s * 16807) % 2147483647) / 2147483647
}

const COULEURS_DES_CONFETTIS = ['#d9b56a', '#f0cd86', '#ff8fab', '#7cf2a6', '#9b7bff', '#ffffff']

/** Des confettis qui tombent une fois, en CSS seul — dessinés du même hasard à chaque fois. */
export function Confettis({ n = 46, graine = 7, couleurs = COULEURS_DES_CONFETTIS, className = 'an-confettis' }: { n?: number; graine?: number; couleurs?: readonly string[]; className?: string }) {
  const pieces = useMemo(() => {
    const r = hasard(graine)
    return Array.from({ length: n }, (_, i) => ({ x: r() * 100, delai: r() * 1.3, duree: 2.3 + r() * 1.6, couleur: couleurs[i % couleurs.length], rond: r() < 0.28, y: r() * 90 }))
  }, [n, graine, couleurs])
  return (
    <div className={className} aria-hidden="true">
      {pieces.map((p, i) => (
        <i
          key={i}
          className={p.rond ? 'an-rond-confetti' : undefined}
          style={{ left: `${p.x.toFixed(1)}%`, background: p.couleur, animationDelay: `${p.delai.toFixed(2)}s`, animationDuration: `${p.duree.toFixed(2)}s`, '--y': `${p.y.toFixed(0)}%` } as CSSProperties}
        />
      ))}
    </div>
  )
}

/**
 * Un nombre qui défile jusqu'à sa valeur, en JS : la feuille globale ramène
 * toute animation à rien sous « moins de mouvement », et un compte à rebours
 * ne se fait pas en CSS. Le lecteur d'écran lit la valeur d'emblée, une fois
 * — le nombre qui défile lui est caché, sinon chaque image se dirait.
 */
export function Compteur({ valeur, ecrire = n => formatNumber(Math.round(n)), depuis = 0, duree = 1400, delai = 0 }: { valeur: number; ecrire?: (n: number) => string; depuis?: number; duree?: number; delai?: number }) {
  const calme = useContext(Calme)
  const ref = useRef<HTMLSpanElement>(null)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el || calme) return
    let raf = 0
    let debut = 0
    el.textContent = ecrire(depuis)
    const pas = (t: number) => {
      if (!debut) debut = t + delai
      const x = Math.max(0, Math.min(1, (t - debut) / duree))
      el.textContent = ecrire(x >= 1 ? valeur : depuis + (valeur - depuis) * (1 - Math.pow(1 - x, 3)))
      if (x < 1) raf = requestAnimationFrame(pas)
    }
    raf = requestAnimationFrame(pas)
    return () => cancelAnimationFrame(raf)
    // Une fois par montage : l'écran se remonte à chaque visite.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return (
    <>
      <span ref={ref} aria-hidden="true">
        {ecrire(valeur)}
      </span>
      <span className="sr-only">{ecrire(valeur)}</span>
    </>
  )
}

/** « deux », « trois »… jusqu'à dix, en lettres ; au-delà, en chiffres. */
const EN_LETTRES = ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix']
const enLettres = (n: number) => EN_LETTRES[n] ?? formatNumber(n)

/** Une liste à la française : « a, b et c ». */
function enFrancais(morceaux: ReactNode[]): ReactNode {
  return morceaux.map((m, i) => (
    <Fragment key={i}>
      {i > 0 && (i === morceaux.length - 1 ? ' et ' : ', ')}
      {m}
    </Fragment>
  ))
}

// ——— 1 · L'ouverture ———

export function EcranOuverture({ a }: { a: AnneeDUnJoueur }) {
  const { joueur, ouverture } = a
  const touteLAnnee = ouverture.depuis.endsWith('-01-01')
  return (
    <>
      <Confettis />
      <div className="an-medaillon an-pop" style={d(0.1)}>
        <SonAvatar j={joueur} grand />
      </div>
      <p className="an-annee-geante an-v" style={d(0.5)} aria-hidden="true">
        {a.annee}
      </p>
      <h2 className="an-titre an-v" style={d(0.8)}>
        {joueur.nom}, voici ton année<span className="sr-only"> {a.annee}</span>
      </h2>
      <p className="an-texte an-v" style={d(1.1)}>
        {touteLAnnee ? 'Cette année, tu as joué ' : <>Depuis le <b>{leJour(ouverture.depuis)}</b>, tu as joué </>}
        <b>{pluriel(ouverture.joursActifs, 'jour')}</b>.<br />
        On a tout compté.
      </p>
    </>
  )
}

// ——— 2 · Le grand chiffre ———

export function EcranTotal({ a }: { a: AnneeDUnJoueur }) {
  const { total } = a
  const modes = repartition(a)
  return (
    <>
      <h2 className="an-surtitre an-v">Cette année, tu as répondu à</h2>
      <p className="an-geant an-v" style={{ ...d(0.2), marginTop: 18 }}>
        <Compteur valeur={total.questions} />
      </p>
      <p className="an-titre an-titre-sous an-v" style={d(0.35)}>
        {total.questions > 1 ? 'questions' : 'question'}
      </p>
      {total.plusQue !== null && total.plusQue >= 0.2 && (
        <p className="an-texte an-v" style={d(0.6)}>
          C’est plus que <b>{partEcrite(total.plusQue)}</b> des joueurs de FiestApp.
        </p>
      )}
      {modes.length > 0 && (
        <>
          <div className="an-repartition an-v" style={d(0.8)} aria-hidden="true">
            {modes.map(m => (
              <span key={m.mode} style={{ width: `${(m.part * 100).toFixed(2)}%`, background: m.couleur }} />
            ))}
          </div>
          <dl className="an-legende an-v" style={d(1)}>
            {modes.map(m => (
              <Fragment key={m.mode}>
                <dt>
                  <i style={{ background: m.couleur }} aria-hidden="true" />
                  {m.nom}
                </dt>
                <dd>{formatNumber(m.questions)}</dd>
              </Fragment>
            ))}
          </dl>
        </>
      )}
      {total.jalon && (
        <p className="an-jalon an-v an-pousse" style={d(1.3)}>
          <span aria-hidden="true">🎯</span>
          <span>{espacesFines(`Ta ${rangEcrit(total.jalon.justes)} bonne réponse : le ${leJour(total.jalon.le)}.`)}</span>
        </p>
      )}
    </>
  )
}

// ——— 3 · Les soirées ———

export function EcranSoirees({ a }: { a: AnneeDUnJoueur }) {
  const s = a.soirees!
  const mois = barresDesMois(s.parMois)
  const exploits = [s.quizGagnes > 0 && <b key="g">{pluriel(s.quizGagnes, 'quiz gagné', 'quiz gagnés')}</b>, s.podiums > 0 && <b key="p">{pluriel(s.podiums, 'podium')}</b>].filter(Boolean) as ReactNode[]
  const plusCharge = s.parMois.indexOf(Math.max(...s.parMois))
  return (
    <>
      <h2 className="an-surtitre an-v">Tes soirées</h2>
      <p className="an-geant an-v" style={{ ...d(0.2), marginTop: 14 }}>
        <Compteur valeur={s.nombre} />
      </p>
      <p className="an-texte an-v" style={{ ...d(0.4), marginTop: 4 }}>
        {s.nombre > 1 ? 'soirées' : 'soirée'}
        {exploits.length > 0 && <>, {enFrancais(exploits)}</>}.
      </p>
      {mois.length > 0 && (
        <div className="an-mois an-v" style={d(0.6)} aria-hidden="true">
          {mois.map((m, k) => (
            <div key={k}>
              <b>{m.n > 0 ? formatNumber(m.n) : ''}</b>
              <span style={{ height: `${Math.max(m.n > 0 ? 8 : 2, m.part * 100).toFixed(0)}%`, animationDelay: `${(0.7 + k * 0.06).toFixed(2)}s` }} />
              <small>{m.mois}</small>
            </div>
          ))}
        </div>
      )}
      <p className="sr-only">{`Ton mois le plus chargé : ${['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'][plusCharge]}, ${pluriel(s.parMois[plusCharge] ?? 0, 'soirée')}.`}</p>
      {(s.qg || s.hotes > 1) && (
        <div className="an-chez an-v" style={d(1)}>
          <span className="an-chez-maison" aria-hidden="true">
            🏠
          </span>
          {s.qg ? (
            <p>
              <b>{espacesFines(`Ton QG : ${chezQui(s.qg.nom)}`)}</b>
              <span>{`${formatNumber(s.qg.soirees)} soirées sur ${formatNumber(s.nombre)}${s.hotes > 1 ? `, et ${formatNumber(s.hotes)} hôtes en tout` : ''}`}</span>
            </p>
          ) : (
            <p>
              <b>{`${formatNumber(s.hotes)} hôtes différents`}</b>
              <span>Tu as fait le tour des salons.</span>
            </p>
          )}
        </div>
      )}
      {s.plusGrande && (
        <p className="an-petit an-v an-pousse" style={d(1.2)}>
          {espacesFines('Ta plus grande : ')}le {leJour(s.plusGrande.le)}, <b>{pluriel(s.plusGrande.invites, 'invité')}</b>
          {s.plusGrande.chez ? `, ${chezQui(s.plusGrande.chez)}` : ''}.
        </p>
      )}
    </>
  )
}

// ——— 4 · Le réflexe ———

export function EcranReflexe({ a }: { a: AnneeDUnJoueur }) {
  const r = a.reflexe!
  const q = r.record.question
  const max = Math.max(1, ...r.histogramme)
  const seconde = Math.min(r.histogramme.length - 1, Math.floor(r.moyenMs / 1000))
  return (
    <>
      {/* Dans le cadre qui coupe : posé à cheval sur le bord, il élargissait l'écran. */}
      <div className="an-fx-fond" aria-hidden="true">
        <span className="an-filigrane">⚡</span>
      </div>
      <h2 className="an-surtitre an-v">Ta réponse la plus rapide</h2>
      <p className="an-geant an-v" style={{ ...d(0.2), marginTop: 18 }}>
        <Compteur valeur={r.record.ms} depuis={Math.max(5000, r.record.ms * 6)} ecrire={secondesDuRecord} duree={1600} />
      </p>
      {q && (
        <div className="an-question an-v" style={d(0.5)}>
          <small>{ouLaQuestion(q)}</small>
          {q.texte}
          {q.reponse && (
            <>
              <br />
              <b>{q.reponse}</b>
            </>
          )}
        </div>
      )}
      <div className="an-rang an-v" style={d(0.8)}>
        <p className="an-texte">
          {espacesFines('Ton réflexe moyen : ')}
          <b>{enSecondes(r.moyenMs)}</b>.
          {r.plusVifQue !== null && (
            <>
              {' '}
              Plus rapide que <b>{partEcrite(r.plusVifQue)}</b> des joueurs.
            </>
          )}
        </p>
        {r.plusVifQue !== null && (
          <div className="an-piste" aria-hidden="true">
            <b style={{ width: `${(r.plusVifQue * 100).toFixed(1)}%` }} />
          </div>
        )}
      </div>
      {r.histogramme.some(n => n > 0) && (
        <div className="an-courbe an-v an-pousse" style={d(1.1)}>
          <div className="an-courbe-barres" aria-hidden="true">
            {r.histogramme.map((n, k) => (
              <i key={k} className={k === seconde ? 'an-moyen' : undefined} style={{ height: `${Math.max(4, (n / max) * 100).toFixed(0)}%`, animationDelay: `${(1.2 + k * 0.03).toFixed(2)}s` }} />
            ))}
          </div>
          <div className="an-courbe-axe" aria-hidden="true">
            <span>0 s</span>
            <span>5 s</span>
            <span>10 s</span>
            <span>15 s</span>
            <span>20 s</span>
          </div>
          <p className="an-petit">Tes réponses justes, seconde par seconde</p>
        </div>
      )}
    </>
  )
}

// ——— 5 · La reine et la bête noire ———

export function EcranCategories({ a }: { a: AnneeDUnJoueur }) {
  const { reine, beteNoire } = a.categories!
  const points = beteNoire ? pointsDeProgres(beteNoire.progres) : null
  return (
    <>
      {reine && (
        <div className="an-moitie an-haute">
          <h2 className="an-surtitre an-v">Ta catégorie reine</h2>
          <span className="an-icone an-pop" style={d(0.2)} aria-hidden="true">
            {emojiDeLaCategorie(reine.categorie)}
          </span>
          <p className="an-nom an-v" style={d(0.3)}>
            {nomDeLaCategorie(reine.categorie)}
          </p>
          <p className="an-pc an-v" style={d(0.4)}>
            <b>{reussite(reine)} %</b> de bonnes réponses, sur {formatNumber(reine.qcm)} QCM
          </p>
        </div>
      )}
      {beteNoire && (
        <div className="an-moitie an-basse">
          <h2 className="an-surtitre an-v" style={d(reine ? 0.9 : 0)}>
            Ta bête noire
          </h2>
          <span className="an-icone an-pop" style={d(reine ? 1.1 : 0.2)} aria-hidden="true">
            {emojiDeLaCategorie(beteNoire.categorie)}
          </span>
          <p className="an-nom an-v" style={d(reine ? 1.2 : 0.3)}>
            {nomDeLaCategorie(beteNoire.categorie)}
          </p>
          <p className="an-pc an-v" style={d(reine ? 1.3 : 0.4)}>
            <b>{reussite(beteNoire)} %</b>, sur {formatNumber(beteNoire.qcm)} QCM
            {points !== null && (
              <>
                … mais <b>+{formatNumber(points)} points</b> depuis ton premier mois
              </>
            )}
          </p>
        </div>
      )}
    </>
  )
}

// ——— 6 · Le coup de génie ———

/** La salle en points : lui en or, les autres qui avaient trouvé en vert, le reste éteint — soixante points au plus, à l'échelle. */
function LaSalle({ salle, justes }: { salle: number; justes: number }) {
  const n = Math.min(salle, 60)
  const verts = Math.max(0, Math.round(((justes - 1) / Math.max(1, salle)) * n))
  const r = hasard(salle * 31 + justes)
  const places = Array.from({ length: n }, (_, i) => i)
  // Lui quelque part au milieu, les autres justes semés dans la salle — le même dessin à chaque fois.
  const toi = Math.floor(n * 0.4)
  const autres = new Set(places.filter(i => i !== toi).sort(() => r() - 0.5).slice(0, verts))
  return (
    <div className="an-salle an-v" style={d(0.8)} aria-hidden="true">
      {places.map(i => (
        <i key={i} className={i === toi ? 'an-toi' : autres.has(i) ? 'an-juste' : undefined} />
      ))}
    </div>
  )
}

export function EcranGenie({ a }: { a: AnneeDUnJoueur }) {
  const { coup, piege } = a.genie!
  const titre = coup
    ? coup.justes <= 1
      ? `Dans une salle de ${formatNumber(coup.salle)}, personne d’autre n’a trouvé.`
      : coup.justes === 2
        ? `Dans une salle de ${formatNumber(coup.salle)}, vous étiez deux à trouver.`
        : `Dans une salle de ${formatNumber(coup.salle)}, vous n’étiez que ${enLettres(coup.justes)} à trouver.`
    : null
  return (
    <>
      <h2 className="an-surtitre an-v">Ton coup de génie</h2>
      {coup && (
        <>
          <p className="an-titre an-v" style={d(0.2)}>
            {titre}
          </p>
          <div className="an-question an-v" style={d(0.5)}>
            <small>{ouLaQuestion(coup)}</small>
            {coup.texte}
            {coup.reponse && (
              <>
                <br />
                <b>{coup.reponse}</b>
              </>
            )}
          </div>
          <LaSalle salle={coup.salle} justes={coup.justes} />
        </>
      )}
      {piege && (
        <p className={`an-texte an-v${coup ? ' an-pousse' : ''}`} style={d(coup ? 1.1 : 0.3)}>
          {espacesFines('Et le piège de l’année : ')}
          <em className="an-serif">« {piege.texte} »</em> — {partEcrite(piege.part)} de la salle l’avait.
        </p>
      )}
    </>
  )
}

// ——— 7 · Le calendrier ———

export function EcranCalendrier({ a }: { a: AnneeDUnJoueur }) {
  const c = a.calendrier!
  // Le jour de Paris : les cases d'après se dessinent en pointillé. Pas une échéance, un décor.
  const aujourdhui = useMemo(() => jourDe(Date.now()), [])
  const cal = useMemo(() => calendrierDe(c.jours, a.annee, aujourdhui), [c.jours, a.annee, aujourdhui])
  const colonnes = cal.semaines.length
  const fetiche = c.jourFetiche ? jourFetiche(c.jourFetiche) : null
  const heure = c.heure !== null ? moment(c.heure) : null
  return (
    <>
      <h2 className="an-surtitre an-v">Ton quiz du jour</h2>
      <p className="an-titre an-v" style={d(0.2)}>
        {pluriel(c.jours.length, 'jour joué', 'jours joués')}
        {c.serie > 1 && c.serie >= c.jours.length ? (
          <>
            , <span className="an-or">tous</span> d’affilée
          </>
        ) : (
          c.serie > 1 && (
            <>
              , dont <span className="an-or">{formatNumber(c.serie)}</span> d’affilée
            </>
          )
        )}
        .
      </p>
      <div className="an-cal-cadre an-v" style={{ ...d(0.5), '--colonnes': colonnes } as CSSProperties} aria-hidden="true">
        <div className="an-cal-jours">
          {['L', '', 'M', '', 'V', '', 'D'].map((j, k) => (
            <span key={k}>{j}</span>
          ))}
        </div>
        <div className={`an-cal${colonnes > 26 ? ' an-cal-serre' : ''}`}>
          {cal.semaines.flatMap((s, c) => s.map((j, k) => <i key={`${c}-${k}`} className={`an-j-${j.etat}`} />))}
        </div>
        <div className="an-cal-mois">
          {cal.mois.map(m => (
            <span key={m.colonne} style={{ gridColumnStart: m.colonne + 1 }}>
              {m.nom}
            </span>
          ))}
        </div>
      </div>
      {(heure || fetiche) && (
        <div className="an-duo an-v" style={d(0.9)}>
          {heure && c.heure !== null && (
            <div>
              <b>
                <span className="an-duo-emoji" aria-hidden="true">
                  {heure.emoji}
                </span>
                {heureEcrite(c.heure)}
              </b>
              <small>{`ton heure préférée, ${heure.mots}`}</small>
            </div>
          )}
          {fetiche && (
            <div>
              <b>{fetiche.court}</b>
              <small>{`ton jour fétiche, ${fetiche.phrase}`}</small>
            </div>
          )}
        </div>
      )}
      {c.champion > 0 && (
        <p className="an-petit an-v an-pousse" style={d(1.1)}>
          {pluriel(c.champion, 'journée gagnée', 'journées gagnées')} au quiz du jour : la première place du classement.
        </p>
      )}
    </>
  )
}

// ——— 8 · Le rival, et les duels ———

export function EcranRival({ a }: { a: AnneeDUnJoueur }) {
  const { rival, duels, joueur } = a
  const ecart = rival ? rival.victoires - rival.defaites : 0
  const ton = !rival ? '' : Math.abs(ecart) <= 1 ? 'et ça se joue à un rien' : ecart > 0 ? 'et tu mènes la danse' : 'et la revanche t’attend'
  return (
    <>
      {rival ? (
        <>
          <h2 className="an-surtitre an-v">Ton adversaire de l’année</h2>
          <p className="an-titre an-v" style={d(0.2)}>
            {rival.adversaire.nom}. {pluriel(rival.duels, 'duel')}, {ton}.
          </p>
          <div className="an-face-a-face">
            <div className="an-joueur an-pop" style={d(0.5)}>
              <span className="an-rond an-rond-toi">
                <SonAvatar j={joueur} grand />
              </span>
              <span className="an-score">{formatNumber(rival.victoires)}</span>
              <small>{joueur.nom}</small>
            </div>
            <span className="an-vs an-v" style={d(0.8)}>
              contre
            </span>
            <div className="an-joueur an-pop" style={d(0.7)}>
              <span className="an-rond">
                <SonAvatar j={rival.adversaire} grand />
              </span>
              <span className="an-score">{formatNumber(rival.defaites)}</span>
              <small>{rival.adversaire.nom}</small>
            </div>
          </div>
        </>
      ) : (
        <>
          <h2 className="an-surtitre an-v">Tes duels</h2>
          <p className="an-geant an-v" style={{ ...d(0.2), marginTop: 18 }}>
            <Compteur valeur={duels!.nombre} />
          </p>
          <p className="an-titre an-titre-sous an-v" style={d(0.35)}>
            {duels!.nombre > 1 ? 'duels' : 'duel'}
          </p>
        </>
      )}
      {duels && duels.nombre > 0 && (
        <div className="an-ligue an-v an-pousse" style={d(1.1)}>
          <span className="an-ligue-blason" aria-hidden="true">
            ⚔️
          </span>
          <span>
            {pluriel(duels.nombre, 'duel')} dans l’année, <b>{pluriel(duels.victoires, 'victoire')}</b>
            {duels.coteMax && (
              <>
                {' '}
                — sommet : <b>cote {formatNumber(duels.coteMax.cote)}</b>, le {leJour(duels.coteMax.le)}
              </>
            )}
            .
          </span>
        </div>
      )}
    </>
  )
}

// ——— 9 · L'acolyte ———

export function EcranAcolyte({ a }: { a: AnneeDUnJoueur }) {
  const c = a.acolyte!
  const toujours = a.soirees ? c.soirees / Math.max(1, a.soirees.nombre) >= 0.7 : false
  return (
    <>
      <h2 className="an-surtitre an-v">Ton acolyte</h2>
      <p className="an-titre an-v" style={d(0.2)}>
        {c.ami.nom} et toi, {toujours ? 'presque toujours ensemble' : 'souvent côte à côte'}.
      </p>
      <div className="an-tandem">
        <span className="an-rond an-tandem-a an-pop" style={d(0.4)}>
          <SonAvatar j={a.joueur} grand />
        </span>
        <span className="an-coeur an-pop" style={d(0.9)} aria-hidden="true">
          💛
        </span>
        <span className="an-rond an-tandem-b an-pop" style={d(0.6)}>
          <SonAvatar j={c.ami} grand />
        </span>
      </div>
      <dl className="an-stats-duo an-v" style={d(1.1)}>
        <div>
          <dt>{c.soirees > 1 ? 'soirées ensemble' : 'soirée ensemble'}</dt>
          <dd>{formatNumber(c.soirees)}</dd>
        </div>
        <div>
          <dt>{c.podiumsEnsemble > 1 ? 'podiums côte à côte' : 'podium côte à côte'}</dt>
          <dd>{formatNumber(c.podiumsEnsemble)}</dd>
        </div>
        <div>
          <dt>fois où tu finis devant</dt>
          <dd>{formatNumber(c.devant)}</dd>
        </div>
      </dl>
      {a.soirees && a.soirees.nombre > 0 && (
        <p className="an-jalon an-v an-pousse" style={d(1.3)}>
          <span aria-hidden="true">🎉</span>
          <span>{`Sur tes ${pluriel(a.soirees.nombre, 'soirée')}, ${formatNumber(c.soirees)} avec ${c.ami.nom}.`}</span>
        </p>
      )}
    </>
  )
}

// ——— 10 · La collection ———

/** « ton loup », « ta tortue-île » : le compagnon dit comme on parle de lui. */
function tonCompagnon(espece: string): { emoji: string; dit: string } {
  const c = compagnonDe(espece)
  if (!c) return { emoji: '🐾', dit: 'ton compagnon' }
  const nom = c.nom.replace(/^(Le |La |L’|L')/, '')
  const bas = nom.charAt(0).toLowerCase() + nom.slice(1)
  return { emoji: c.emoji, dit: `${c.le === 'la' && !/^[aeiouéèâîôûh]/i.test(bas) ? 'ta' : 'ton'} ${bas}` }
}

export function EcranCollection({ a }: { a: AnneeDUnJoueur }) {
  const c = a.collection!
  const legs = c.legendaires.length
  const montres = c.legendaires.slice(0, 3)
  const compagnon = c.compagnon ? tonCompagnon(c.compagnon.espece) : null
  return (
    <>
      {/* Tous ses avatars, pas ceux de l'année seule (le serveur) : pour 2026, c'est tout un. */}
      <h2 className="an-surtitre an-v">Ta collection</h2>
      <p className="an-titre an-v" style={d(0.2)}>
        {pluriel(c.avatars, 'avatar')}
        {legs > 0 && (
          <>
            , dont <span className="an-or">{pluriel(legs, 'légendaire')}</span>
          </>
        )}
        .
      </p>
      {legs > 0 && (
        <div className="an-vitrine">
          {montres.map((k, i) => (
            <span key={k} className="an-case an-pop" style={d(0.4 + i * 0.15)}>
              <Dessin cle={k} />
            </span>
          ))}
          {legs > 3 && (
            <span className="an-case an-case-plus an-pop" style={d(0.85)}>
              +{formatNumber(legs - 3)}
            </span>
          )}
          <span className="sr-only">{montres.map(k => legendaire(k)?.nom ?? '').filter(Boolean).join(', ')}</span>
        </div>
      )}
      {c.compagnon && compagnon && (
        <div className="an-compagnon an-v" style={d(1)}>
          <span className="an-niche" aria-hidden="true">
            {compagnon.emoji}
          </span>
          <p>
            {c.compagnon.nom ? (
              <>
                <b>{c.compagnon.nom}</b>, {compagnon.dit}, t’accompagne
              </>
            ) : (
              <>
                <b>{compagnon.dit.replace(/^t/, 'T')}</b> t’accompagne
              </>
            )}{' '}
            depuis le {leJour(c.compagnon.depuis)}.
          </p>
        </div>
      )}
      {(c.depenses > 0 || c.plusBelAchat) && (
        <div className="an-bilan-confettis an-v an-pousse" style={d(1.2)}>
          {c.depenses > 0 && (
            <div>
              <b>{formatNumber(c.depenses)}</b>confettis dépensés
            </div>
          )}
          {c.plusBelAchat && (
            <div className="an-achat">
              <b>{c.plusBelAchat.nom}</b>ton plus bel achat
            </div>
          )}
        </div>
      )}
    </>
  )
}
