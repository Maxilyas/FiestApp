import { useEffect, useRef, useState } from 'react'
import { api, motifDe } from '../api'
import { Icon } from '../components/Icon'
import { Shape } from '../components/Shape'
import { Feuille, Sortie, SousLePouce } from '../components/Pieces'
import { Onglets } from '../components/Onglets'
import { LegendaireOuvert } from '../components/Ouverts'
import { DivinDescendu } from '../components/DivinDescendu'
import { SerieCorrigee } from '../components/SerieCorrigee'
import { APorter, CeQueTuGagnes, MissionsAccomplies, NouveauxTrophees, emojisAPorter, useNiveauRelu } from '../components/Gains'
import { Etoiles } from '../components/Etoiles'
import { GerbeDeJuste } from '../components/Gerbe'
import { NicheALaRevelation } from '../components/NicheReagit'
import { nicheRetientSonSouffle } from '../niche'
import { rareEnCampagne, reactionDuSolo } from '../../../shared/niche'
import { SignalerLaQuestion } from '../components/SignalerLaQuestion'
import type { QuestionSignalee } from '../../../shared/signalement'
import { espacesFines } from '../format'
import { showToast } from '../state'
import { answersSizeClass, questionSizeClass } from '../games/quiz/questionSize'
import { toucher } from '../toucher'
import { iconeDuSujet } from '../iconeDuSujet'
import { BarreDEpreuve } from './Sentiers'
import { ADRESSE_DES_PARCOURS } from '../../../shared/depart'
import { aPorterDesTrophees, partsDeLXp, tropheesTombes, xpDesTrophees } from '../../../shared/gains'
import { difficulteDuMelange, texteDuMelange } from '../../../shared/sentiers'
import { FAMILLES_DE_SUJETS, sujetParCle, sujetsTrouves, type FamilleDeSujet } from '../../../shared/sujets'
import {
  PALIERS_DES_SUJETS,
  PALIERS_D_UN_SUJET,
  QUESTIONS_D_UN_PALIER_DE_SUJET,
  SEUIL_D_UN_SUJET,
  etoilesDuSujet,
  parcoursAccompli,
  parcoursPourToi,
  type EpreuveDeSujet,
  type EtatDesSujets,
  type ParcoursPropose,
  type ReponseDuSujet,
  type SentierDeSujet,
} from '../../../shared/sentiersDeSujets'
import { NOM_NIVEAU, QUESTION_A_LA_MARCHE, type CorrectionDeCampagne, type QuestionDeCampagne } from '../../../shared/campagne'

// Les parcours de thème (`shared/sentiersDeSujets.ts` — « les sentiers à
// thème » jusqu'au 12 octobre 2026) : un thème, une époque ou un fil rouge,
// monté en six étapes de dix questions, sans vies. Ils vivaient repliés sous
// les douze sentiers, dont ils n'ont ni les vies ni les avatars, et l'on
// prenait l'un pour l'autre ; ils sont passés dans l'onglet « Apprendre » le
// 12 octobre 2026, sous le carnet — on y apprend, on n'y perd rien —, puis,
// le 28 novembre 2026, dans leur volet à eux (`PageDuCarnet`, `Carnet.tsx`) :
// sous le carnet, leur titre commençait 673 px plus bas qu'un écran de 640, et
// leurs quatre-vingt-dix-neuf lignes disaient toutes « à commencer · facile »
// (le propriétaire : « ça fait un peu délaissé car déjà ça fait scroller »,
// « vraiment trop de thèmes de proposés » ; la maquette et ses mesures :
// `retours/2026-11-28/parcours-de-theme/`). Le serveur et ses tables gardent
// leurs noms d'avant (`mode = 'sujet'`, `palier`) : seuls les mots de la page
// ont changé, et ceux de ses refus.

/** Une étape qu'on peut jouer : sa question en cours est là. */
export type EtapeAJouer = EpreuveDeSujet & { question: QuestionDeCampagne }
export const aJouer = (e: EpreuveDeSujet | null | undefined): e is EtapeAJouer => !!e?.question

/** Ce que la feuille de tous les parcours montre : ceux qu'il a commencés ou accomplis, ou une famille. */
type Rayon = FamilleDeSujet | 'miens'

/**
 * Le rayon qu'il regardait : l'étape jouée prend la place de la page, et
 * revenu d'elle, la feuille se rouvre sur ses époques plutôt que sur les
 * thèmes. Le temps de la page seulement.
 */
let rayonVu: Rayon | null = null

const familleDe = (cle: string) => sujetParCle(cle)?.famille

/** Ce que la page dit d'une proposition, devant sa ligne : pourquoi ce parcours-là. */
function raisonDite(p: ParcoursPropose): string {
  if (p.raison === 'commence') return 'Commencé'
  if (p.raison === 'carnet') return p.n === 1 ? 'Une question de ton carnet' : `${p.n} questions de ton carnet`
  if (p.raison === 'serie') return 'Ta dernière série'
  return FAMILLES_DE_SUJETS.find(f => f.famille === familleDe(p.sujet))?.nom ?? 'Un sujet'
}

/**
 * Les parcours, dans leur volet d'« Apprendre » (la maquette validée par le
 * propriétaire le 28 novembre 2026 : « J'aime bien la carte du parcours de
 * thèmes ») : une carte — où il en est, la règle en une ligne, l'étape laissée
 * à reprendre et ses six points, deux ou trois parcours proposés, chacun avec
 * sa raison (`parcoursPourToi`), la recherche —, puis une entrée par famille
 * et « Les miens ». Tous les parcours se lisent dans une feuille
 * (`FeuilleDesParcours`), une famille à la fois, en tuiles : la liste dans la
 * page faisait 3,9 écrans. Toucher un parcours ouvre sa fiche — ses six
 * étapes, ce qu'elles posent —, d'où il se joue.
 */
export function ParcoursDeTheme({
  etat,
  carnet,
  retenu,
  onEtape,
}: {
  etat: EtatDesSujets
  /** Ce que son carnet tient, sujet par sujet : de quoi lui proposer les parcours dont il rate les questions. */
  carnet?: readonly { sujet: string; enTout: number }[]
  /** Le sujet de sa dernière série, s'il en jouait un. */
  retenu?: string | null
  onEtape: (e: EtapeAJouer) => void
}) {
  const [fiche, setFiche] = useState<string | null>(null)
  // La feuille de tous les parcours : fermée, ouverte sur un rayon, ou par la recherche — son champ prend alors le focus.
  const [feuille, setFeuille] = useState<{ rayon: Rayon; chercher: boolean } | null>(null)
  const [busy, setBusy] = useState(false)
  const [erreur, setErreur] = useState('')
  // Ce que le hasard propose ne change pas sous le doigt, d'un rendu à l'autre : une graine par visite.
  const [graine] = useState(() => Math.floor(Math.random() * 2 ** 31))
  const laissee = aJouer(etat.epreuve) ? etat.epreuve : null
  const sujetLaisse = laissee ? sujetParCle(laissee.sujet) : undefined
  const familles = FAMILLES_DE_SUJETS.filter(f => etat.sujets.some(s => familleDe(s.sujet) === f.famille))
  const total = etat.sujets.length
  const accomplis = etat.sujets.filter(parcoursAccompli).length
  // Les siens : commencés, accomplis, ou celui dont l'étape attend.
  const miens = etat.sujets.filter(s => s.paliers > 0 || s.sujet === laissee?.sujet)
  const proposes = parcoursPourToi(etat, { carnet, retenu, familleDe, familles: familles.map(f => f.famille), graine })
  const parcours = fiche ? etat.sujets.find(s => s.sujet === fiche) : undefined
  const sujet = parcours ? sujetParCle(parcours.sujet) : undefined
  const ouvrir = (rayon: Rayon, chercher = false) => {
    rayonVu = rayon
    setFeuille({ rayon, chercher })
  }

  const jouer = async (cle: string, etape: number) => {
    if (busy) return
    setBusy(true)
    setErreur('')
    try {
      const e = await api.campagne.sujets.commencer(cle, etape)
      if (aJouer(e)) onEtape(e)
    } catch (e) {
      setErreur(motifDe(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="parcours" aria-labelledby="parcours-titre">
      <div className="parcours-carte">
        <div className="parcours-tete">
          <h2 id="parcours-titre">Les parcours de thème</h2>
          <span className="muted small">{accomplis > 0 ? `${accomplis} accompli${accomplis > 1 ? 's' : ''} sur ${total}` : `${total} sujet${total > 1 ? 's' : ''}`}</span>
        </div>
        <p className="muted small parcours-regle">{`${PALIERS_D_UN_SUJET} étapes · ${SEUIL_D_UN_SUJET} sur ${QUESTIONS_D_UN_PALIER_DE_SUJET} pour passer · sans vies`}</p>
        {erreur && (
          <p className="error" role="alert">
            {erreur}
          </p>
        )}
        {laissee && (
          <button
            type="button"
            className="parcours-reprise"
            aria-disabled={busy || undefined}
            aria-label={`Reprendre ${sujetLaisse?.nom ?? 'ton parcours'}, étape ${laissee.palier} sur ${PALIERS_D_UN_SUJET}`}
            onClick={() => onEtape(laissee)}
          >
            <span className="quoi-medaillon">
              <Icon name={sujetLaisse ? iconeDuSujet(sujetLaisse) : 'play'} />
            </span>
            <span className="parcours-nom">
              <b>{sujetLaisse?.nom ?? 'Ton parcours'}</b>
              <span className="muted small">{`Reprendre · étape ${laissee.palier} sur ${PALIERS_D_UN_SUJET}`}</span>
            </span>
            <PointsDuParcours faites={etat.sujets.find(s => s.sujet === laissee.sujet)?.paliers ?? 0} visee={laissee.palier} />
          </button>
        )}
        {proposes.length > 0 && (
          <>
            <p className="label">{laissee || miens.length > 0 ? 'Pour toi' : 'Pour commencer'}</p>
            <ul className="parcours-liste" aria-label={laissee || miens.length > 0 ? 'Des parcours pour toi' : 'Des parcours pour commencer'}>
              {proposes.map(p => {
                const s = etat.sujets.find(x => x.sujet === p.sujet)
                return (
                  s && (
                    <li key={p.sujet}>
                      <LigneDeParcours parcours={s} raison={raisonDite(p)} onFiche={() => setFiche(p.sujet)} />
                    </li>
                  )
                )
              })}
            </ul>
          </>
        )}
        <button type="button" className="parcours-chercher" onClick={() => ouvrir(rayonVu ?? familles[0]?.famille ?? 'theme', true)}>
          <Icon name="search" />
          <span>{`Chercher parmi les ${total} sujets…`}</span>
        </button>
      </div>
      <div className="parcours-familles">
        <p className="label" id="parcours-tous">
          Tous les parcours
        </p>
        <div className="parcours-entrees" role="group" aria-labelledby="parcours-tous">
          {miens.length > 0 && (
            <button type="button" className="parcours-entree parcours-entree-miens" aria-label={`Les miens : ${miens.length} parcours`} onClick={() => ouvrir('miens')}>
              Les miens<b aria-hidden="true">{miens.length}</b>
            </button>
          )}
          {familles.map(f => {
            const n = etat.sujets.filter(s => familleDe(s.sujet) === f.famille).length
            return (
              <button key={f.famille} type="button" className="parcours-entree" aria-label={`${f.pluriel} : ${n} parcours`} onClick={() => ouvrir(f.famille)}>
                {f.pluriel}
                <b aria-hidden="true">{n}</b>
              </button>
            )
          })}
        </div>
      </div>
      {feuille && (
        <FeuilleDesParcours etat={etat} laissee={laissee} depart={feuille.rayon} chercher={feuille.chercher} onRayon={r => (rayonVu = r)} onFiche={setFiche} onFermer={() => setFeuille(null)} />
      )}
      {parcours && sujet && (
        <Feuille titre={sujet.nom} onFermer={() => setFiche(null)}>
          <FicheDuParcours
            parcours={parcours}
            description={sujet.description}
            laissee={laissee?.sujet === parcours.sujet ? laissee : null}
            busy={busy}
            onJouer={n => {
              setFiche(null)
              setFeuille(null)
              void jouer(parcours.sujet, n)
            }}
          />
        </Feuille>
      )}
    </section>
  )
}

/** Les six étapes d'un parcours, en points : les validées pleines, celle qu'on joue cerclée d'or. */
function PointsDuParcours({ faites, visee }: { faites: number; visee: number }) {
  return (
    <span className="parcours-points" aria-hidden="true">
      {PALIERS_DES_SUJETS.map(r => (
        <i key={r.n} className={r.n <= faites ? 'parcours-point-fait' : r.n === visee ? 'parcours-point-vise' : undefined} />
      ))}
    </span>
  )
}

/**
 * Où il en est d'un parcours, sous son nom dans une tuile : un seul fait, court — une tuile de téléphone a cent pixels
 * pour l'écrire, et « étape 3 sur 6 · en route » y passait sur deux lignes ; ses étoiles se lisent dans sa fiche, sauf
 * accompli. Rien pour celui qu'il n'a pas commencé : quatre-vingt-dix-neuf « à commencer » ne disaient rien.
 */
function etatDeLaTuile(s: SentierDeSujet, enRoute: number | undefined): string | null {
  if (enRoute) return `étape ${enRoute} en route`
  const etoiles = s.etoiles.reduce((n, e) => n + e, 0)
  if (parcoursAccompli(s)) return `accompli${etoiles > 0 ? ` · ★ ${etoiles}` : ''}`
  return s.paliers > 0 ? `étape ${s.paliers + 1} sur ${PALIERS_D_UN_SUJET}` : null
}

/**
 * Tous les parcours, dans une feuille : la recherche d'abord — on tape
 * « Japon » au lieu de lire cinq listes —, puis un rayon à la fois, « Les
 * miens » et chaque famille, en tuiles sur deux colonnes : celles de la
 * feuille du choix d'une série (`SujetsDuChoix`), le même dessin pour les
 * mêmes sujets. Une tuile ne dit que ce qui est à lui — son étape, ses
 * étoiles, « accompli » — et ouvre la fiche du parcours, par-dessus : fermée,
 * on retrouve le rayon et ce qu'on cherchait.
 */
export function FeuilleDesParcours({
  etat,
  laissee,
  depart,
  chercher,
  onRayon,
  onFiche,
  onFermer,
}: {
  etat: EtatDesSujets
  laissee: EpreuveDeSujet | null
  /** Le rayon où elle s'ouvre : celui de l'entrée touchée. */
  depart: Rayon
  /** Ouverte par la recherche : son champ prend le focus. */
  chercher: boolean
  onRayon?: (r: Rayon) => void
  onFiche: (cle: string) => void
  onFermer: () => void
}) {
  const [texte, setTexte] = useState('')
  const champ = useRef<HTMLInputElement>(null)
  useEffect(() => {
    // Après la feuille, qui prend le focus à son ouverture (`useModale`).
    if (chercher) champ.current?.focus()
  }, [chercher])
  const tous = etat.sujets.flatMap(s => {
    const sujet = sujetParCle(s.sujet)
    return sujet ? [{ parcours: s, sujet }] : []
  })
  const miens = tous.filter(x => x.parcours.paliers > 0 || x.parcours.sujet === laissee?.sujet)
  const rayons: { id: Rayon; nom: string; ceux: typeof tous }[] = [
    ...(miens.length > 0 ? [{ id: 'miens' as const, nom: 'Les miens', ceux: miens }] : []),
    ...FAMILLES_DE_SUJETS.map(f => ({ id: f.famille, nom: f.pluriel, ceux: tous.filter(x => x.sujet.famille === f.famille) })).filter(r => r.ceux.length > 0),
  ]
  const [rayon, setRayonBrut] = useState<Rayon>(() => (rayons.some(r => r.id === depart) ? depart : (rayons[0]?.id ?? 'theme')))
  const setRayon = (r: Rayon) => {
    setRayonBrut(r)
    onRayon?.(r)
  }
  const cherche = texte.trim() !== ''
  const trouves = cherche ? sujetsTrouves(tous.map(x => x.sujet), texte).flatMap(sujet => tous.filter(x => x.sujet === sujet)) : null
  const montres = trouves ?? rayons.find(r => r.id === rayon)?.ceux ?? []
  return (
    <Feuille titre="Les parcours de thème" onFermer={onFermer} className="parcours-feuille">
      {/* Le champ sobre du salon (« Chercher un quiz ») : le texte et un trait. */}
      <label className="recherche-sobre">
        <Icon name="search" />
        <input
          ref={champ}
          type="search"
          value={texte}
          placeholder="Chercher un sujet…"
          aria-label="Chercher un sujet"
          enterKeyHint="search"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          onChange={e => setTexte(e.target.value)}
        />
      </label>
      {cherche ? (
        <p className="muted small" role="status">
          {montres.length === 0 ? 'Aucun parcours ne porte ce nom : essaie un autre mot.' : montres.length === 1 ? 'Un parcours trouvé' : `${montres.length} parcours trouvés`}
        </p>
      ) : (
        rayons.length > 1 && (
          <Onglets
            onglets={rayons.map(r => ({ id: r.id, nom: r.nom, pastille: { n: r.ceux.length, label: `${r.ceux.length} parcours`, entier: true as const } }))}
            actif={rayon}
            onChoisir={setRayon}
            label="Les familles de parcours"
            idOnglet={r => `parcours-${r}`}
            idPanneau={() => 'parcours-rayon'}
            className="onglets-puces"
          />
        )
      )}
      {montres.length > 0 && (
        <div className="quoi-tuiles" {...(!cherche && rayons.length > 1 ? { id: 'parcours-rayon', role: 'tabpanel', 'aria-labelledby': `parcours-${rayon}` } : { role: 'group', 'aria-label': 'Les parcours trouvés' })}>
          {montres.map(({ parcours: s, sujet }) => {
            const enRoute = laissee?.sujet === s.sujet ? laissee.palier : undefined
            const dit = etatDeLaTuile(s, enRoute)
            const accompli = parcoursAccompli(s) && !enRoute
            return (
              <button
                key={s.sujet}
                type="button"
                className={'quoi-tuile' + (accompli ? ' parcours-tuile-accomplie' : '')}
                aria-label={dit ? `${sujet.nom} : ${dit.replace(/★ (\d+)/, (_, n: string) => `${n} étoile${Number(n) > 1 ? 's' : ''}`).replace(/ · /g, ', ')}` : sujet.nom}
                onClick={() => onFiche(s.sujet)}
              >
                <span className="quoi-medaillon">
                  <Icon name={accompli ? 'crown' : iconeDuSujet(sujet)} />
                </span>
                <span className="quoi-nom">
                  {sujet.nom}
                  {dit && <span className="quoi-compte vif">{dit}</span>}
                </span>
              </button>
            )
          })}
        </div>
      )}
    </Feuille>
  )
}

/** Un parcours sur une ligne : son icône, où il en est et la difficulté de l'étape à jouer, ses étoiles. */
export function LigneDeParcours({
  parcours: s,
  enRoute,
  raison,
  onFiche,
}: {
  parcours: SentierDeSujet
  /** L'étape laissée en route sur ce parcours : « à commencer » mentait sur un parcours qu'on joue. */
  enRoute?: number
  /** Pourquoi il lui est proposé (« 4 questions de ton carnet ») : dit d'abord, à la place d'« à commencer ». */
  raison?: string
  onFiche: () => void
}) {
  const sujet = sujetParCle(s.sujet)
  if (!sujet) return null
  const etoiles = s.etoiles.reduce((n, e) => n + e, 0)
  const accompli = parcoursAccompli(s)
  const ou = enRoute ? [`étape ${enRoute} sur ${PALIERS_D_UN_SUJET}`, 'en route'] : accompli ? ['accompli'] : [s.paliers === 0 ? 'à commencer' : `étape ${s.paliers + 1} sur ${PALIERS_D_UN_SUJET}`]
  // La difficulté de l'étape à jouer, d'un mot, comme sur la tuile d'un sentier : on sait contre quoi on joue avant d'entrer.
  const difficulte = enRoute || accompli ? null : difficulteDuMelange(PALIERS_DES_SUJETS[s.paliers].melange)
  // Proposé, sa raison tient lieu d'« à commencer », devant la difficulté de sa première étape ; commencé, devant son
  // étape seule — avec sa difficulté, la ligne passait sur deux dans la carte d'un téléphone.
  const suite = raison ? (s.paliers === 0 && !enRoute ? (difficulte ? [difficulte] : []) : [ou[0]]) : difficulte ? [...ou, difficulte] : ou
  const dit = raison ? [raison, ...suite] : suite
  return (
    <button
      type="button"
      className={'parcours-ligne' + (accompli && !enRoute ? ' parcours-accompli' : '')}
      aria-label={`${sujet.nom} : ${[...dit, ...(etoiles > 0 ? [`${etoiles} étoile${etoiles > 1 ? 's' : ''}`] : [])].join(', ')}`}
      onClick={onFiche}
    >
      <span className="parcours-icone">
        <Icon name={accompli && !enRoute ? 'crown' : iconeDuSujet(sujet)} />
      </span>
      <span className="parcours-nom">
        <b>{sujet.nom}</b>
        <span className="muted small">
          {raison && <span className="parcours-raison">{raison}</span>}
          {(raison && suite.length > 0 ? ' · ' : '') + suite.join(' · ')}
        </span>
      </span>
      {etoiles > 0 && <span className="parcours-etoiles">{`★ ${etoiles}`}</span>}
      <Icon name="chevron-right" className="parcours-chevron" />
    </button>
  )
}

/** La fiche d'un parcours : ses six étapes, ce qu'elles posent, ses étoiles — et le geste. */
export function FicheDuParcours({
  parcours: s,
  description,
  laissee,
  busy,
  onJouer,
}: {
  parcours: SentierDeSujet
  description: string
  /** L'étape laissée en route sur ce parcours : le serveur la reprend telle quelle. */
  laissee: EpreuveDeSujet | null
  busy: boolean
  onJouer: (etape: number) => void
}) {
  const prochaine = s.paliers < PALIERS_D_UN_SUJET ? s.paliers + 1 : null
  return (
    <div className="sentier-fiche">
      <p className="muted small">{espacesFines(description)}</p>
      <ol className="parcours-etapes">
        {PALIERS_DES_SUJETS.map(r => {
          const faite = s.paliers >= r.n
          const visee = prochaine === r.n
          return (
            <li key={r.n} className={faite ? 'etape-faite' : visee ? 'etape-visee' : 'etape-avenir'}>
              <span className="etape-num" aria-hidden="true">
                {faite ? <Icon name="check" /> : r.n}
              </span>
              <span className="etape-texte">
                <b>{`Étape ${r.n}`}</b>
                <span className="muted small">{texteDuMelange(r.melange)}</span>
              </span>
              {laissee?.palier === r.n ? (
                // « Jouer » faisait craindre de tout recommencer : l'étape laissée reprend où elle en était.
                <button type="button" className="btn btn-primary btn-small" aria-disabled={busy || undefined} aria-label={`Reprendre l’étape ${r.n}`} onClick={() => onJouer(r.n)}>
                  Reprendre
                </button>
              ) : faite ? (
                <button type="button" className="btn btn-ghost btn-small" aria-disabled={busy || undefined} aria-label={`Rejouer l’étape ${r.n}`} onClick={() => onJouer(r.n)}>
                  {(s.etoiles[r.n - 1] ?? 0) > 0 ? <Etoiles n={s.etoiles[r.n - 1]} /> : 'Rejouer'}
                </button>
              ) : visee ? (
                <button type="button" className="btn btn-primary btn-small" aria-disabled={busy || undefined} onClick={() => onJouer(r.n)}>
                  Jouer
                </button>
              ) : (
                <Icon name="lock" />
              )}
            </li>
          )
        })}
      </ol>
      {prochaine === null && <p className="campagne-record-battu">Parcours accompli : rejoue une étape pour ses étoiles.</p>}
    </div>
  )
}

type Ecran =
  | { e: 'epreuve'; epreuve: EpreuveDeSujet; question: QuestionDeCampagne; reponse: ReponseDuSujet | null; choix: number | null; xp: number; justesIci: number }
  | { e: 'fin'; reponse: ReponseDuSujet; xp: number; justesIci: number; correction: CorrectionDeCampagne[] | null }

/**
 * Une étape qu'on joue, puis sa fin — réessayer, l'étape d'après, rejouer
 * pour une étoile —, jusqu'au retour aux parcours (`onRetour`). Sans
 * vies : partir ne coûte rien, l'étape attend, et en ouvrir une autre la
 * referme.
 */
export function JeuDuParcours({ depart, onRetour }: { depart: EtapeAJouer; onRetour: () => void }) {
  const [ecran, setEcranBrut] = useState<Ecran>({ e: 'epreuve', epreuve: depart, question: depart.question, reponse: null, choix: null, xp: 0, justesIci: 0 })
  const [busy, setBusy] = useState(false)
  const [erreur, setErreur] = useState('')
  const setEcran = (e: Ecran) => {
    setEcranBrut(e)
    window.scrollTo(0, 0)
  }

  const jouer = async (cle: string, etape: number) => {
    if (busy) return
    setBusy(true)
    setErreur('')
    try {
      const e = await api.campagne.sujets.commencer(cle, etape)
      if (aJouer(e)) setEcran({ e: 'epreuve', epreuve: e, question: e.question, reponse: null, choix: null, xp: 0, justesIci: 0 })
    } catch (e) {
      setErreur(motifDe(e))
    } finally {
      setBusy(false)
    }
  }

  const repondre = async (choix: number) => {
    if (ecran.e !== 'epreuve' || ecran.reponse || busy) return
    // Sa niche retient son souffle jusqu'au verdict du serveur.
    nicheRetientSonSouffle()
    setBusy(true)
    setErreur('')
    try {
      const reponse = await api.campagne.sujets.repondre(ecran.epreuve.id, ecran.question.index, choix)
      setEcranBrut({ ...ecran, reponse, choix, epreuve: reponse.epreuve, xp: ecran.xp + reponse.xp, justesIci: ecran.justesIci + (reponse.juste ? 1 : 0) })
    } catch (e) {
      setErreur(motifDe(e))
    } finally {
      setBusy(false)
    }
  }

  const suivante = () => {
    if (ecran.e !== 'epreuve' || !ecran.reponse) return
    const r = ecran.reponse
    if (r.epreuve.finie || !r.epreuve.question) return setEcran({ e: 'fin', reponse: r, xp: ecran.xp, justesIci: ecran.justesIci, correction: null })
    setEcran({ ...ecran, question: r.epreuve.question, reponse: null, choix: null })
  }

  // « Signaler une erreur » : la même feuille que la série et le quiz du jour, en plusieurs points d'un coup.
  const [aSignaler, setASignaler] = useState<{ serie: string; index: number; question: QuestionSignalee } | null>(null)
  const signaler = async (serie: string, index: number, texte: string) => {
    try {
      await api.campagne.signaler(serie, index, texte)
    } catch (e) {
      // Le motif se dit dans la feuille, qui reste ouverte avec ce qu'il a corrigé.
      throw new Error(motifDe(e))
    }
    setASignaler(null)
    showToast({ kind: 'info', message: 'Merci : c’est envoyé' })
  }

  if (ecran.e === 'epreuve') {
    const { question: q, reponse: r } = ecran
    return (
      <>
      <EcranDeLEtape
        ecran={ecran}
        busy={busy}
        erreur={erreur}
        onRepondre={i => void repondre(i)}
        onSuivante={suivante}
        onPartir={() => {
          onRetour()
          showToast({ kind: 'info', message: 'L’étape t’attend : reprends-la quand tu veux' })
        }}
        onSignaler={() => {
          if (!r) return
          setASignaler({
            serie: ecran.epreuve.id,
            index: q.index,
            // Telle qu'il l'a lue : ses réponses dans l'ordre de l'étape, la bonne que sa réponse a dite.
            question: { texte: q.texte, reponses: q.reponses, bonne: r.bonne, anecdote: r.anecdote, categorie: q.categorie, marche: QUESTION_A_LA_MARCHE[q.niveau] },
          })
        }}
      />
      {aSignaler && (
        <SignalerLaQuestion question={aSignaler.question} onEnvoyer={texte => signaler(aSignaler.serie, aSignaler.index, texte)} onFermer={() => setASignaler(null)} />
      )}
      </>
    )
  }
  const e = ecran.reponse.epreuve
  const voirCorrection = async () => {
    try {
      setEcranBrut({ ...ecran, correction: await api.campagne.correction(e.id) })
    } catch (err) {
      setErreur(motifDe(err))
    }
  }
  return (
    <FinDeLEtape
      fin={ecran}
      busy={busy}
      erreur={erreur}
      onCorrection={() => void voirCorrection()}
      onRejouer={() => void jouer(e.sujet, e.palier)}
      onSuivant={() => void jouer(e.sujet, e.palier + 1)}
      onRetour={onRetour}
    />
  )
}

/** Une étape d'un parcours : la barre de ses dix cases, la question, sa révélation — sans vies. */
function EcranDeLEtape({
  ecran,
  busy,
  erreur,
  onRepondre,
  onSuivante,
  onPartir,
  onSignaler,
}: {
  ecran: Extract<Ecran, { e: 'epreuve' }>
  busy: boolean
  erreur: string
  onRepondre: (i: number) => void
  onSuivante: () => void
  onPartir: () => void
  onSignaler: () => void
}) {
  const { epreuve: e, question: q, reponse: r } = ecran
  const sujet = sujetParCle(e.sujet)
  const valide = e.issue === 'validee'
  const reste = Math.max(0, e.seuil - e.justes)
  const permises = e.total - e.seuil - e.fausses
  return (
    <div className="player-shell campagne sentiers">
      <div className="quiz-player epreuve">
        {/* Sans vies, rien ne se perd : l'étape attend, et en ouvrir une autre la refermera. */}
        {!r?.epreuve.finie && <Sortie vers="Partir" href={`/campagne${ADRESSE_DES_PARCOURS}`} onClick={onPartir} />}
        <div className="quiz-topbar">
          <span className="label">{`${sujet?.nom ?? 'Parcours'} · étape ${e.palier} · ${q.index + 1}/${e.total}`}</span>
          {e.rejeu && <span className="label epreuve-rejeu">Rejeu</span>}
        </div>
        <div className="epreuve-barre">
          <BarreDEpreuve justes={e.justes} fausses={e.fausses} seuil={e.seuil} total={e.total} neuve={r ? (r.juste ? 'ok' : 'ko') : null} />
          <div className="epreuve-legende">
            {valide ? (
              <span>
                <b>Validée !</b>
                {` Encore ${e.total - e.justes - e.fausses} question${e.total - e.justes - e.fausses > 1 ? 's' : ''} pour les étoiles`}
              </span>
            ) : (
              <>
                <span>
                  <b>{e.justes}</b>
                  {` bonne${e.justes > 1 ? 's' : ''} · encore `}
                  <b>{reste}</b>
                  {' pour valider'}
                </span>
                <span>
                  <b>{e.fausses}</b>
                  {` faute${e.fausses > 1 ? 's' : ''} · `}
                  {permises > 1 ? `${permises} permises` : permises === 1 ? 'plus qu’une permise' : 'plus aucune permise'}
                </span>
              </>
            )}
          </div>
        </div>
        <span className="label quiz-categorie">{[NOM_NIVEAU[q.niveau], q.categorie].filter(Boolean).join(' · ')}</span>
        <h2 className={'quiz-question' + questionSizeClass(q.texte)}>{espacesFines(q.texte)}</h2>
        {!r ? (
          <div className={'ans-grid' + answersSizeClass(q.reponses)}>
            {q.reponses.map((a, i) => (
              <button key={i} className="ans-btn" aria-disabled={busy || undefined} {...toucher(() => onRepondre(i))}>
                <Shape index={i} />
                <span className="ans-text">{espacesFines(a)}</span>
              </button>
            ))}
          </div>
        ) : (
          <>
            <div className={'card result-banner ' + (r.juste ? 'result-ok' : 'result-ko')} role="status">
              <NicheALaRevelation cle={`parcours:${r.epreuve.id}:${q.index}`} reaction={reactionDuSolo(r.juste, rareEnCampagne(q.niveau))} />
              {r.juste ? (
                <>
                  <span className="big">🎊 +1</span>
                  <p>Bien joué !{r.xp > 0 ? ` +${r.xp} XP` : ''}</p>
                  <GerbeDeJuste />
                </>
              ) : (
                <>
                  <span className="result-icon">
                    <Icon name="x-circle" />
                  </span>
                  <p>{r.epreuve.issue === 'ratee' && !valide ? 'Raté… la ligne d’or est franchie' : 'Raté…'}</p>
                </>
              )}
              <p className="muted">
                La bonne réponse : <Shape index={r.bonne} inline />
                <strong>{espacesFines(q.reponses[r.bonne])}</strong>
              </p>
            </div>
            {r.anecdote && (
              <p className="card anecdote">
                <Icon name="message" />
                <span>
                  <b>Le saviez-vous ?</b> {espacesFines(r.anecdote)}
                </span>
              </p>
            )}
            {/* Sous le pouce, comme après chaque réponse de la campagne (`SousLePouce`). */}
            <SousLePouce>
              <button type="button" className="btn btn-primary btn-big btn-block" onClick={onSuivante}>
                {r.epreuve.finie ? 'Voir le résultat' : 'Question suivante'}
              </button>
            </SousLePouce>
            <button type="button" className="lien-signaler link-inline small" onClick={onSignaler}>
              Signaler une erreur dans cette question
            </button>
          </>
        )}
        {erreur && (
          <p className="error" role="alert">
            {erreur}
          </p>
        )}
      </div>
    </div>
  )
}

/** La fin d'une étape : validée — ses étoiles, l'étape d'après — ou à réessayer, sans rien perdre. */
export function FinDeLEtape({
  fin,
  busy,
  erreur,
  onCorrection,
  onRejouer,
  onSuivant,
  onRetour,
}: {
  fin: Extract<Ecran, { e: 'fin' }>
  busy: boolean
  erreur: string
  onCorrection: () => void
  onRejouer: () => void
  onSuivant: () => void
  onRetour: () => void
}) {
  const r = fin.reponse
  const e = r.epreuve
  const sujet = sujetParCle(e.sujet)
  const validee = e.issue === 'validee'
  const etoiles = r.etoiles ?? etoilesDuSujet(e.justes, e.seuil)
  const derniere = e.palier >= PALIERS_D_UN_SUJET
  const s = e.justes > 1 ? 's' : ''
  // Le Marathonien et ce qu'il ouvre, validée ou non : il compte toutes les bonnes réponses.
  const recompenses = r.recompenses ?? []
  const cles = recompenses.map(x => x.key)
  const niveau = useNiveauRelu(fin.xp > 0 || cles.length > 0)
  return (
    <div className="player-shell campagne sentiers">
      <header className="fin-tete epreuve-fin-tete">
        <span className={'label' + (validee ? ' epreuve-validee' : '')}>{`${sujet?.nom ?? 'Parcours'} · étape ${e.palier} sur ${PALIERS_D_UN_SUJET}`}</span>
        {validee && <Etoiles n={etoiles} grandes />}
        <h1>{!validee ? 'Pas cette fois' : derniere && !e.rejeu ? 'Parcours accompli !' : e.rejeu ? 'Rejouée' : 'Étape validée'}</h1>
        <p className="muted small">{`${e.justes} bonne${s} réponse${s} sur ${e.total}${validee ? '' : ` : il en fallait ${e.seuil}`}.`}</p>
        {r.record && <p className="campagne-record-battu">Ta meilleure note sur cette étape</p>}
      </header>
      <BarreDEpreuve justes={e.justes} fausses={e.fausses} seuil={e.seuil} total={e.total} />
      {/* L'écran de gains de tous les modes (l'écran A) : le total, ce qui le fait, les confettis, le niveau ; puis les légendaires, les trophées, ce qu'ils ouvrent. */}
      <CeQueTuGagnes
        parts={partsDeLXp([
          { nom: 'tes bonnes réponses', xp: fin.xp },
          { nom: 'tes trophées', xp: xpDesTrophees(cles) },
        ])}
        confettis={fin.justesIci}
        niveau={niveau}
      />
      {/* Un Divin descendu sur son étape : avant tout le reste, comme à la fin de chaque mode. */}
      {(r.divins ?? []).map(d => (
        <DivinDescendu key={d.key} cle={d.key} legende={d.legende} ton={d.ton} dejaPorte={false} />
      ))}
      {(r.legendaires ?? []).map(cle => (
        <LegendaireOuvert key={cle} cle={cle} dejaPorte={false} />
      ))}
      <NouveauxTrophees trophees={tropheesTombes(recompenses)} lien />
      <APorter objets={[...aPorterDesTrophees(cles), ...emojisAPorter(niveau)]} />
      {/* Ses missions du jour, si l'étape en a fait — relues à chaque étape finie. */}
      <MissionsAccomplies key={e.id} profil />
      {erreur && <p className="error">{erreur}</p>}
      {validee && !derniere && !e.rejeu ? (
        // Sous le pouce : une mission accomplie, un niveau gagné, et il passait sous l'écran (233 px de page en trop).
        <SousLePouce>
          <button type="button" className="btn btn-primary btn-big btn-block" aria-disabled={busy || undefined} onClick={onSuivant}>
            <Icon name="play" />
            {`Jouer l’étape ${e.palier + 1}`}
          </button>
        </SousLePouce>
      ) : !validee ? (
        <>
          <button type="button" className="btn btn-primary btn-big btn-block" aria-disabled={busy || undefined} onClick={onRejouer}>
            <Icon name="rotate" />
            Réessayer
          </button>
          <p className="muted small centre">D’autres questions, et rien à perdre.</p>
        </>
      ) : null}
      {validee && etoiles < 3 && (
        <button type="button" className="btn btn-block" aria-disabled={busy || undefined} onClick={onRejouer}>
          <Icon name="rotate" />
          {`Rejouer pour ${'★'.repeat(etoiles + 1)}`}
        </button>
      )}
      <button type="button" className="btn btn-block" onClick={onRetour}>
        Retour aux parcours
      </button>
      {fin.correction ? (
        <SerieCorrigee correction={fin.correction} />
      ) : (
        <button type="button" className="btn btn-ghost btn-block" onClick={onCorrection}>
          Mes réponses
        </button>
      )}
    </div>
  )
}
