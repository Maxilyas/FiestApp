import { useEffect, useState, type ReactNode } from 'react'
import { api, motifDe } from '../api'
import { Icon } from '../components/Icon'
import { Sortie } from '../components/Pieces'
import { Onglets } from '../components/Onglets'
import { LILAS, lueur } from '../components/Atlas'
import { FeuilleDuChoix, LigneDuChoix, type CompteDuChoix } from '../components/ChoixDuTheme'
import { espacesFines } from '../format'
import { JeuDuParcours, ParcoursDeTheme, type EtapeAJouer } from './Parcours'
import { ADRESSE_D_APPRENDRE, ADRESSE_DES_PARCOURS } from '../../../shared/depart'
import { jourEnToutesLettres } from '../../../shared/jour'
import { XP_PAR_JUSTE, type SerieDeCampagne } from '../../../shared/campagne'
import { nomDuChoix } from '../../../shared/nomDuChoix'
import { SUJETS_ET_RUBRIQUES } from '../../../shared/sujets'
import {
  INTERVALLES_DE_REVISION,
  QUESTIONS_PAR_REVISION,
  TOUT_LE_CARNET,
  partVisee,
  type EtatDuCarnet,
  type FaitAppris,
  type PartDuCarnet,
  type ViseeDuCarnet,
} from '../../../shared/revision'
import type { EtatDesSujets } from '../../../shared/sentiersDeSujets'

/** L'adresse de l'onglet « Apprendre », dans la campagne : la règle même du préchargement de son carnet et de ses parcours. */
export const ADRESSE_DU_CARNET = ADRESSE_D_APPRENDRE

/** Les deux volets d'« Apprendre » : son carnet, d'office, et ses parcours de thème. */
type Volet = 'carnet' | 'parcours'
const voletDe = (hash: string): Volet => (hash === ADRESSE_DES_PARCOURS ? 'parcours' : 'carnet')

const questions = (n: number) => `${n} question${n > 1 ? 's' : ''}`

/** Un rendez-vous d'une question ratée, dans les mots de la page : « le lendemain », « 3 jours après », « une semaine après ». */
function rendezVous(jours: number): string {
  if (jours === 1) return 'le lendemain'
  if (jours === 7) return 'une semaine après'
  return `${jours} jours après`
}

/** Quand une question revient : « demain », « dans 3 jours », « dans une semaine ». */
export function revientDans(jours: number): string {
  if (jours <= 1) return 'demain'
  if (jours === 7) return 'dans une semaine'
  return `dans ${jours} jours`
}

/** Tout ce que son carnet tient — à revoir, en route, appris : ce que « Revoir tout mon carnet » peut reprendre. */
export const tailleDuCarnet = (c: EtatDuCarnet) => c.aRevoir + c.demain + c.plusTard + c.appris

/** Ce que la page dit quand rien n'est à revoir aujourd'hui : quand revenir, ou comment son carnet se remplit. */
export function prochaineFois(c: EtatDuCarnet): string {
  if (c.demain > 0) return `Rien à revoir aujourd’hui : demain, ${questions(c.demain)} t’attend${c.demain > 1 ? 'ent' : ''}.`
  if (c.prochainJour) return `Rien à revoir aujourd’hui : la prochaine revient le ${jourEnToutesLettres(c.prochainJour)}.`
  return `Ton carnet est ${c.appris > 0 ? 'à jour' : 'vide'} : une question ratée en série, sur un sentier ou au défi t’y attendra le lendemain.`
}

/** Ce qu'une révision envoie de ce qu'elle vise : rien pour tout le carnet. */
export function corpsDeLaVisee(v: ViseeDuCarnet): { categories?: readonly string[]; sujet?: string } {
  if (v.sujet) return { sujet: v.sujet }
  return v.categories.length > 0 ? { categories: v.categories } : {}
}

/** Ce qu'une case de la feuille dit de ce qu'il tient d'une catégorie ou d'un sujet : ce qui est à revoir aujourd'hui, sinon tout ce qui y attend. */
export function compteDe(p: PartDuCarnet): CompteDuChoix {
  return p.aRevoir > 0 ? { texte: `${p.aRevoir} à revoir`, vif: true } : { texte: `${p.enTout} au carnet` }
}

/**
 * Ce que la ligne du choix dit sous ce qu'on vise, sur une ligne : sur tout
 * le carnet, chaque catégorie et ce qui y est à revoir — rien de dû, tout ce
 * qui y attend —, la plus chargée d'abord ; de quoi savoir où l'on en est
 * sans ouvrir la feuille, qui les dit toutes. Sur une catégorie ou un sujet,
 * ce qui y attend.
 */
export function ceQuiYAttend(carnet: EtatDuCarnet, v: ViseeDuCarnet): string | undefined {
  if (v.sujet || v.categories.length > 0) {
    const p = partVisee(carnet, v)
    return p.aRevoir > 0 ? `${p.aRevoir} à revoir aujourd’hui` : `${p.enTout} au carnet`
  }
  const dues = carnet.aRevoir > 0
  const compte = (c: PartDuCarnet) => (dues ? c.aRevoir : c.enTout)
  // À compte égal, l'ordre de la liste fixe : `sort` garde celui d'où elles viennent.
  const rangees = carnet.categories.filter(c => compte(c) > 0).sort((a, b) => compte(b) - compte(a))
  return rangees.length > 0 ? rangees.map(c => `${c.categorie} ${compte(c)}`).join(' · ') : undefined
}

/**
 * « Apprendre », troisième onglet de la campagne, en deux volets (le
 * 28 novembre 2026) : le carnet de révision, d'office (`#carnet`) — ce qu'il
 * a raté revient le lendemain, puis trois jours après, puis une semaine ;
 * retrouvé à chaque rendez-vous, c'est appris (`shared/revision.ts`) —, et
 * les parcours de thème (`#parcours`, `Parcours.tsx`). Sans vies l'un et
 * l'autre : on y vient pour apprendre, pas pour perdre.
 *
 * Les parcours vivaient sous le carnet depuis le 12 octobre 2026 : leur titre
 * commençait 673 px plus bas qu'un écran haut de 640, et la page faisait 3,9
 * écrans (le propriétaire : « ça fait un peu délaissé car déjà ça fait
 * scroller »). Une barre fine les sépare — celle de « Décorer », le texte et
 * un trait : « un sous menu sobre et stylisé avec soit carnet soit parcours
 * de thème réglé par défaut sur le carnet » —, et la tuile du carnet reste
 * telle quelle, sa frise comprise (« Je ne veux pas perdre la frise du
 * carnet »). L'onglet s'ouvre toujours sur le carnet ; seules l'adresse des
 * parcours — le bouton de la mission du jour y mène — et la fin d'une étape
 * ouvrent l'autre volet.
 *
 * La révision se joue sur l'écran de la série (`CampagneApp`) — la page lui
 * passe la révision ; l'étape d'un parcours, ici même, à la place de la page.
 */
export function PageDuCarnet({
  onglets,
  onReviser,
  onLu,
  sujet,
}: {
  onglets: ReactNode
  onReviser: (revision: SerieDeCampagne) => void
  onLu?: (carnet: EtatDuCarnet) => void
  /** Le sujet de sa dernière série : les parcours le lui proposent (`parcoursPourToi`). */
  sujet?: string | null
}) {
  const [carnet, setCarnet] = useState<EtatDuCarnet | null>(null)
  const [faits, setFaits] = useState<FaitAppris[] | null>(null)
  const [erreur, setErreur] = useState('')
  const [busy, setBusy] = useState(false)
  // Les parcours de thème, l'autre volet : demandés avec le carnet — le point de leur volet dit l'étape qui attend.
  const [parcours, setParcours] = useState<EtatDesSujets | null>(null)
  // Leur lecture qui échoue se dit dans leur volet, qui n'a rien d'autre à montrer ; sous le carnet, ils se taisaient.
  const [refusDesParcours, setRefusDesParcours] = useState('')
  // L'étape d'un parcours qu'on joue : elle prend la place de la page, sans quitter l'onglet.
  const [etape, setEtape] = useState<EtapeAJouer | null>(null)
  // Le volet montré : celui de l'adresse à l'ouverture — le carnet, sauf à l'adresse des parcours.
  const [volet, setVoletBrut] = useState<Volet>(() => voletDe(window.location.hash))
  /** Changer de volet n'empile rien, comme changer d'onglet : le retour du téléphone quitte la campagne. */
  const choisirVolet = (v: Volet) => {
    history.replaceState(history.state, '', v === 'parcours' ? ADRESSE_DES_PARCOURS : ADRESSE_DU_CARNET)
    setVoletBrut(v)
    window.scrollTo(0, 0)
  }
  // Ce que la révision vise : tout le carnet d'office ; une catégorie, plusieurs ou un sujet, choisis dans la feuille.
  const [visee, setVisee] = useState<ViseeDuCarnet>(TOUT_LE_CARNET)
  const [choixOuvert, setChoixOuvert] = useState(false)

  // Les deux partent ensemble, à l'ouverture : préchargés par le premier script (`donneesDuFragment`), c'est ici qu'ils se reprennent.
  const lire = (vivant: () => boolean) => {
    api.campagne.carnet
      .etat()
      .then(c => {
        if (!vivant()) return
        setCarnet(c)
        onLu?.(c)
      })
      .catch(e => vivant() && setErreur(motifDe(e)))
    api.campagne.sujets
      .etat()
      .then(p => {
        if (!vivant()) return
        setParcours(p)
        setRefusDesParcours('')
      })
      .catch(e => vivant() && setRefusDesParcours(motifDe(e)))
  }
  useEffect(() => {
    let vivant = true
    lire(() => vivant)
    // Le retour du navigateur, ou un lien vers l'autre volet ouvert sur la page même.
    const suivre = () => setVoletBrut(voletDe(window.location.hash))
    window.addEventListener('hashchange', suivre)
    window.addEventListener('popstate', suivre)
    return () => {
      vivant = false
      window.removeEventListener('hashchange', suivre)
      window.removeEventListener('popstate', suivre)
    }
  }, [])

  if (etape) {
    return (
      <JeuDuParcours
        key={etape.id}
        depart={etape}
        onRetour={() => {
          // Revenu d'une étape : aux parcours, d'où elle est partie — pas au carnet.
          choisirVolet('parcours')
          setEtape(null)
          // Ses erreurs sont allées au carnet, ses étapes ont peut-être avancé : les deux se relisent.
          lire(() => true)
        }}
      />
    )
  }

  // Une visée que le carnet ne tient plus — revue jusqu'à la dernière, ou retirée de la campagne — rend tout le carnet.
  const v = carnet && partVisee(carnet, visee).enTout === 0 ? TOUT_LE_CARNET : visee
  const part = carnet ? partVisee(carnet, v) : null
  const nomDeLaVisee = nomDuChoix(v.categories, v.sujet)
  // Un choix à faire : plusieurs catégories au carnet, ou des sujets. Sinon, ni ligne ni feuille.
  const aChoisir = !!carnet && (carnet.categories.length > 1 || carnet.sujets.length > 0)

  const reviser = async (o: { tout?: boolean; recommencer?: boolean } = {}) => {
    if (busy) return
    setBusy(true)
    setErreur('')
    try {
      // Recommencée, elle vise ce que visait l'autre : le serveur le sait.
      const revision = await api.campagne.carnet.reviser(o.recommencer ? o : { ...o, ...corpsDeLaVisee(v) })
      if (revision.question) onReviser(revision)
    } catch (e) {
      setErreur(motifDe(e))
    } finally {
      setBusy(false)
    }
  }

  // Ce qu'il a appris ne se lit qu'au dépli : la page s'ouvre sur ce qui l'attend.
  const lireLesFaits = () => {
    if (faits) return
    api.campagne.carnet
      .appris()
      .then(setFaits)
      .catch(e => setErreur(motifDe(e)))
  }

  const enCours = carnet?.enCours?.question ? carnet.enCours : null
  const enRoute = carnet ? carnet.demain + carnet.plusTard : 0
  const viseeEnCours = enCours ? nomDuChoix(enCours.categories ?? [], enCours.sujet) : null
  // Sur quoi, en une ligne sous le gros bouton — comme la série : ce qui attend dans chaque catégorie se lit dessous, et
  // dans la feuille qu'elle ouvre. Sans « Sur », et sa ligne coupée au bout : plus haute, elle poussait « Ce que j'ai
  // appris » sous l'écran d'un petit téléphone (le carnet ramassé de la maquette du 12 octobre 2026).
  const ligne = carnet && aChoisir && (
    <LigneDuChoix categories={v.categories} sujet={v.sujet} toutes="Tout le carnet" detail={ceQuiYAttend(carnet, v)} uneLigne onChanger={() => setChoixOuvert(true)} />
  )
  // Une étape laissée en route se dit d'un point d'or sur le volet des parcours : le carnet s'ouvre d'office, et rien
  // d'autre ne la rappellerait.
  const etapeEnRoute = !!parcours?.epreuve?.question
  const volets = (
    <Onglets
      onglets={[
        { id: 'carnet', nom: 'Carnet' },
        { id: 'parcours', nom: 'Parcours de thème', ...(etapeEnRoute && { point: 'une étape t’attend' }) },
      ]}
      actif={volet}
      onChoisir={choisirVolet}
      label="Apprendre"
      idOnglet={v => `volet-${v}`}
      idPanneau={() => 'volet-apprendre'}
      className="onglets-fins volets-apprendre"
    />
  )
  if (volet === 'parcours') {
    return (
      <div className="player-shell campagne">
        <Sortie />
        {onglets}
        {volets}
        <div className="volet-apprendre" id="volet-apprendre" role="tabpanel" aria-labelledby="volet-parcours">
          {parcours ? (
            parcours.sujets.length > 0 ? (
              <ParcoursDeTheme
                etat={parcours}
                carnet={carnet?.sujets}
                retenu={sujet}
                onEtape={e => {
                  setEtape(e)
                  window.scrollTo(0, 0)
                }}
              />
            ) : (
              <p className="muted centre">Pas encore de parcours ici : reviens bientôt.</p>
            )
          ) : refusDesParcours ? (
            <p className="error" role="alert">
              {refusDesParcours}
            </p>
          ) : (
            <p className="muted centre">Chargement…</p>
          )}
        </div>
      </div>
    )
  }
  return (
    <div className="player-shell campagne">
      <Sortie />
      {onglets}
      {volets}
      <div className="volet-apprendre" id="volet-apprendre" role="tabpanel" aria-labelledby="volet-carnet">
        <section className="atlas-branche campagne-heros carnet-heros" style={lueur(LILAS)}>
          <span className="atlas-categorie">Le carnet de révision</span>
          <h1>Ce que tu rates revient</h1>
          <div className="campagne-record-hud">
            <b>{carnet ? carnet.appris : '–'}</b>
            <span>
              {carnet && carnet.appris < 2 ? 'chose apprise' : 'choses apprises'}
              <br />
              {!carnet ? '…' : carnet.aRevoir > 0 ? `${questions(carnet.aRevoir)} à revoir aujourd’hui` : 'rien à revoir aujourd’hui'}
            </span>
          </div>
          {/* Les rendez-vous d'une question ratée : retrouvée à chacun, elle est apprise. */}
          <ol className="carnet-rendez-vous" aria-label="Les rendez-vous d’une question ratée">
            {INTERVALLES_DE_REVISION.map(j => (
              <li key={j}>
                <i aria-hidden="true" />
                {rendezVous(j)}
              </li>
            ))}
            <li className="carnet-apprise">
              <Icon name="check-circle" />
              apprise
            </li>
          </ol>
          {/* Une ligne, pas trois pastilles : la maquette validée le 12 octobre
              2026 montrait un carnet ramassé. */}
          <p className="carnet-gains">{espacesFines(`Sans vies · un confetti et ${XP_PAR_JUSTE} XP par bonne réponse, comme en série`)}</p>
        </section>

        {erreur && (
          <p className="error" role="alert">
            {erreur}
          </p>
        )}

        {carnet &&
          (enCours ? (
            <>
              <button type="button" className="btn btn-primary btn-big btn-block" aria-disabled={busy || undefined} onClick={() => void reviser()}>
                <Icon name="play" />
                {/* Court : « Reprendre ma révision · 2 sur 10 » débordait du gros bouton en 360 px, et « question 10 sur 10 »
                    l'aurait touché. « à la question 2 » : « 2 sur 10 » se lisait comme les bonnes réponses du sentier
                    (« 5 bonnes sur 6 »), quand il compte la position. */}
                {`Reprendre à la question ${enCours.question!.index + 1}`}
              </button>
              {/* Ce qu'elle vise, si elle vise quelque chose : « Reprendre » ne disait pas laquelle. */}
              {viseeEnCours && <p className="muted small centre">{espacesFines(`Ta révision · ${viseeEnCours}`)}</p>}
              {/* Comme une série : celle laissée en route se referme, ses réponses restent au carnet. */}
              <button type="button" className="btn btn-ghost btn-block" aria-disabled={busy || undefined} onClick={() => void reviser({ recommencer: true })}>
                <Icon name="rotate" />
                Recommencer une révision
              </button>
            </>
          ) : part && part.aRevoir > 0 ? (
            <>
              <button type="button" className="btn btn-primary btn-big btn-block" aria-disabled={busy || undefined} onClick={() => void reviser()}>
                <Icon name="play" />
                {`Réviser · ${questions(Math.min(part.aRevoir, QUESTIONS_PAR_REVISION))}`}
              </button>
              {ligne}
              {/* L'ordre de `passeAvantEnRevision`, sur une ligne même à 130 % en 360 px : « celles déjà retrouvées
                  d'abord, puis les plus en retard » passait sur deux, et poussait « Ce que j'ai appris » de 18 px. */}
              {part.aRevoir > QUESTIONS_PAR_REVISION && <p className="muted small centre">{`${QUESTIONS_PAR_REVISION} à la fois, celles en bonne voie d’abord.`}</p>}
            </>
          ) : (
            <>
              {/* Une catégorie ou un sujet visé se nomme d'abord : « Les animaux » garde sa capitale. */}
              <p className="muted centre carnet-prochaine">{nomDeLaVisee ? espacesFines(`${nomDeLaVisee} : rien à revoir aujourd’hui.`) : prochaineFois(carnet)}</p>
              {/* Rien à revoir aujourd'hui n'est plus une impasse : tout le carnet se revoit, en avance — ou ce qu'on vise. */}
              {part && part.enTout > 0 && (
                <>
                  <button type="button" className="btn btn-primary btn-big btn-block" aria-disabled={busy || undefined} onClick={() => void reviser({ tout: true })}>
                    <Icon name="book" />
                    {`Tout revoir · ${questions(Math.min(part.enTout, QUESTIONS_PAR_REVISION))}`}
                  </button>
                  {ligne}
                  <p className="muted small centre">Retrouvée en avance, une question garde son rendez-vous ; ratée, elle revient demain.</p>
                </>
              )}
            </>
          ))}
        {carnet && (carnet.aRevoir > 0 || enCours) && enRoute > 0 && (
          <p className="muted small centre">{`En route : ${carnet.demain > 0 ? `${carnet.demain} demain` : ''}${carnet.demain > 0 && carnet.plusTard > 0 ? ', ' : ''}${carnet.plusTard > 0 ? `${carnet.plusTard} plus tard` : ''}.`}</p>
        )}

        {carnet && carnet.appris > 0 && (
          <details className="reglages-salon carnet-appris" onToggle={e => e.currentTarget.open && lireLesFaits()}>
            <summary>
              <Icon name="book" className="reglages-icone" />
              <span>
                <b>Ce que j’ai appris</b>
                <span className="muted small">{carnet.appris === 1 ? 'une chose, retrouvée à chaque rendez-vous' : `${carnet.appris} choses, retrouvées à chaque rendez-vous`}</span>
              </span>
              <Icon name="chevron-down" className="repli-chevron" />
            </summary>
            {!faits ? (
              <p className="muted small">Chargement…</p>
            ) : (
              <ol className="carnet-faits">
                {faits.map((f, i) => (
                  <li key={i} className="card">
                    <span className="label">{f.categorie}</span>
                    <p>{espacesFines(f.texte)}</p>
                    <p className="carnet-reponse">
                      <Icon name="check" /> {espacesFines(f.reponse)}
                    </p>
                    {f.anecdote && <p className="small campagne-anecdote">{espacesFines(f.anecdote)}</p>}
                  </li>
                ))}
              </ol>
            )}
          </details>
        )}

      </div>

      {/* La feuille du choix de la série, chaque case disant ce qui y attend : « 4 à revoir », ou « 9 au carnet ». */}
      {carnet && aChoisir && choixOuvert && (
        <FeuilleDuChoix
          categoriesJouables={carnet.categories.map(c => c.categorie)}
          sujets={SUJETS_ET_RUBRIQUES.filter(s => carnet.sujets.some(x => x.sujet === s.cle))}
          categories={v.categories}
          sujet={v.sujet}
          toutes="Tout le carnet"
          comptes={{
            toutes: compteDe(partVisee(carnet, TOUT_LE_CARNET)),
            categories: new Map(carnet.categories.map(c => [c.categorie, compteDe(c)])),
            sujets: new Map(carnet.sujets.map(s => [s.sujet, compteDe(s)])),
          }}
          onChoisir={(categories, sujet) => setVisee({ categories, sujet })}
          onFermer={() => setChoixOuvert(false)}
        />
      )}
    </div>
  )
}
