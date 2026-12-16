import { useEffect, useRef, useState, type FormEvent } from 'react'
import { api, motifDe } from '../api'
import { Icon } from './Icon'
import { Feuille } from './Pieces'
import { IMAGES } from './legendaires-peints'
import { duNom, espacesFines } from '../format'
import {
  ESSAIS_DU_SPHINX,
  type EnigmeAChercher,
  type EnigmeARattraper,
  type RattrapageDuSphinx,
  type VerdictDeLaManche,
  type VerdictDuRattrapage,
  type VueDuRattrapage,
} from '../../../shared/sphinx'

// Le rattrapage, dans l'album (le choix du propriétaire du 13 décembre 2026 :
// « un truc subtil, qui se trouve par exemple dans la collection et en
// regardant un mot ça marque : “vous n'avez pas encore ce mot, il a été
// résolu, voulez-vous résoudre les énigmes ?” ou quelque chose comme ça, plus
// concis », puis « la ligne discrète sous la phrase ») : une manche des trois
// énigmes résolue souffle son mot à ses membres ; qui n'en était pas le lit ici,
// sous la phrase de son Divin — jamais sur un trait : lequel des mots tous ont
// trouvé ne se dit pas (invariant 21). Touchée, une feuille : résoudre ses
// trois énigmes, seul, à son rythme, ou voir le mot tout de suite. Rien de la
// visite : l'album seul l'importe.

/** Le médaillon du Sphinx, en petit : c'est de lui que viennent les trois énigmes. */
const MEDAILLON = IMAGES['lg:sphinx']?.art[1]

/**
 * Ce que dit la ligne : « Un mot a été trouvé » et « tu ne l'as pas encore » — une ligne chacun, dans la fiche, en
 * 360 de large. L'oreille entend la phrase entière, et ce que le toucher ouvre (`dit`).
 */
export function ceQueDitLeRattrapage(n: number): { trouve: string; pasEncore: string; dit: string } {
  return n > 1
    ? {
        trouve: `${n} mots ont été trouvés`,
        pasEncore: 'tu ne les as pas encore',
        dit: `${n} mots de cette phrase ont été trouvés par les trois énigmes du Sphinx, et tu ne les as pas encore : les rattraper`,
      }
    : {
        trouve: 'Un mot a été trouvé',
        pasEncore: 'tu ne l’as pas encore',
        dit: 'Un mot de cette phrase a été trouvé par les trois énigmes du Sphinx, et tu ne l’as pas encore : le rattraper',
      }
}

/** La ligne sous la phrase, discrète : le médaillon du Sphinx, deux mots, un chevron. Rien à rattraper : rien. */
export function RattrapageDeLaPhrase({ rattrapages, onOuvrir }: { rattrapages: readonly RattrapageDuSphinx[]; onOuvrir: () => void }) {
  if (rattrapages.length === 0) return null
  const dit = ceQueDitLeRattrapage(rattrapages.length)
  return (
    <button type="button" className="rattrapage-ligne" aria-haspopup="dialog" aria-label={dit.dit} onClick={onOuvrir}>
      {MEDAILLON && <img className="rattrapage-medaillon" src={MEDAILLON} alt="" decoding="async" draggable={false} />}
      <span className="rattrapage-texte">
        <span>{dit.trouve}</span>
        <b>{espacesFines(dit.pasEncore)}</b>
      </span>
      <Icon name="chevron-right" />
    </button>
  )
}

/** Ce que le Sphinx dit d'une réponse, sous son champ. */
const PHRASE_DU_VERDICT: Record<NonNullable<VerdictDuRattrapage['verdict']>, string> = {
  juste: 'Juste !',
  faux: 'Ce n’est pas ça.',
  perdu: 'Plus d’essai : voici sa réponse.',
  brulant: 'Tu brûles… Celle-là ne coûte rien.',
}

const essais = (n: number) => (n > 1 ? `Encore ${n} essais` : n === 1 ? 'Encore un essai' : 'Plus d’essai')

/**
 * Une énigme d'une manche manquée — ou à chercher, qu'un autre a trouvée : ses vers, puis son champ, ou sa réponse une
 * fois close. Sans état : la feuille le tient. `onVoir`, « Voir la réponse » sous son champ (une énigme à chercher).
 */
export function EnigmeDuRattrapage({
  e,
  reponse,
  onReponse,
  onRepondre,
  onVoir,
  dit,
  enCours,
  cle = String(e.place),
}: {
  e: EnigmeARattraper
  reponse: string
  onReponse: (texte: string) => void
  onRepondre: () => void
  onVoir?: () => void
  dit?: string
  enCours: boolean
  /** Ce qui la nomme dans la page : sa place, ou — deux manches pouvant donner la même — son identifiant. */
  cle?: string
}) {
  const id = `rattrapage-enigme-${cle}`
  const envoyer = (ev: FormEvent) => {
    ev.preventDefault()
    if (reponse.trim() && !enCours) onRepondre()
  }
  return (
    <section className={'rattrapage-enigme rattrapage-' + e.etat} aria-labelledby={id}>
      <h3 id={id} className="label">
        {`${e.sorte === 'charade' ? 'Charade' : 'Énigme'} ${e.place}`}
        {e.etat === 'resolue' && <Icon name="check" />}
      </h3>
      <p className="serif-note rattrapage-vers">
        {e.vers.map((v, i) => (
          <span key={i}>{v}</span>
        ))}
      </p>
      {e.etat === 'ouverte' ? (
        <form className="rattrapage-champ" onSubmit={envoyer}>
          <input
            className="input"
            value={reponse}
            onChange={ev => onReponse(ev.target.value)}
            aria-label={`Ta réponse à l’énigme ${e.place}`}
            aria-describedby={`${id}-essais`}
            placeholder="Ta réponse"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            enterKeyHint="send"
            maxLength={80}
          />
          <button type="submit" className="btn btn-small" disabled={!reponse.trim() || enCours}>
            Répondre
          </button>
        </form>
      ) : (
        e.solution && (
          <p className="rattrapage-reponse">
            {espacesFines(`${e.etat === 'resolue' ? 'Trouvée' : 'La réponse'} : « ${e.solution} »`)}
            {e.cle && <span className="muted">{espacesFines(` — ${e.cle}`)}</span>}
          </p>
        )
      )}
      <p className="small rattrapage-dit" id={`${id}-essais`} role="status">
        {dit && <b>{dit} </b>}
        {e.etat === 'ouverte' && <span className="muted">{essais(e.essaisRestants)}</span>}
      </p>
      {e.etat === 'ouverte' && onVoir && (
        <button type="button" className="link-btn rattrapage-voir" disabled={enCours} onClick={onVoir}>
          Voir la réponse
        </button>
      )}
    </section>
  )
}

// ── Les énigmes à chercher ─────────────────────────────────────────────────
//
// Le choix du propriétaire du 16 décembre 2026 : « quelqu'un qui résout une
// énigme laisse la personne avec elle sans avoir pu réfléchir ». Une énigme
// qu'un autre membre a trouvée ne lui dit plus sa réponse : il la cherche, sans
// limite — sur le tableau tant que la manche est ouverte, ici ensuite, sous la
// phrase du Divin dont sa manche a soufflé le mot, à côté du rattrapage.

/** Ce que dit la ligne : son énigme qui l'attend, et pourquoi — une ligne chacun, comme celle du rattrapage. */
export function ceQueDitLAChercher(n: number): { attend: string; pourquoi: string; dit: string } {
  return n > 1
    ? { attend: `${n} énigmes t’attendent`, pourquoi: 'trouvées par d’autres, à toi de les chercher', dit: `${n} de tes énigmes du Sphinx, trouvées par d’autres membres, t’attendent : les chercher` }
    : { attend: 'Ton énigme t’attend', pourquoi: 'trouvée par un autre, à toi de la chercher', dit: 'Ton énigme du Sphinx, trouvée par un autre membre, t’attend : la chercher' }
}

/** La ligne sous la phrase : le médaillon, deux mots, un chevron. Rien à chercher : rien. */
export function AChercherDeLaPhrase({ enigmes, onOuvrir }: { enigmes: readonly EnigmeAChercher[]; onOuvrir: () => void }) {
  if (enigmes.length === 0) return null
  const dit = ceQueDitLAChercher(enigmes.length)
  return (
    <button type="button" className="rattrapage-ligne a-chercher-ligne" aria-haspopup="dialog" aria-label={dit.dit} onClick={onOuvrir}>
      {MEDAILLON && <img className="rattrapage-medaillon" src={MEDAILLON} alt="" decoding="async" draggable={false} />}
      <span className="rattrapage-texte">
        <span>{espacesFines(dit.attend)}</span>
        <b>{espacesFines(dit.pourquoi)}</b>
      </span>
      <Icon name="chevron-right" />
    </button>
  )
}

/** Ce que le Sphinx dit d'une réponse à une énigme qu'un autre a trouvée, sous son champ. */
const PHRASE_A_SON_TOUR: Record<NonNullable<VerdictDeLaManche['verdict']>, string> = {
  juste: 'Juste ! Trouvée, toi aussi.',
  faux: 'Ce n’est pas ça.',
  brulant: 'Tu brûles… Celle-là ne coûte rien.',
}

/**
 * La feuille de ses énigmes à chercher, telles qu'il les a ouvertes : chacune son champ et « Voir la réponse » ; la
 * réponse vient sous ses vers une fois trouvée, perdue ou demandée — elle reste dans la feuille, et l'album la retire de
 * sa ligne (`onVerdict`). Jamais de focus d'office : le clavier cacherait les vers.
 */
export function FeuilleAChercher({
  enigmes: auDepart,
  onFermer,
  onVerdict,
}: {
  enigmes: readonly EnigmeAChercher[]
  onFermer: () => void
  onVerdict: (aChercher: EnigmeAChercher[]) => void
}) {
  const [enigmes, setEnigmes] = useState<EnigmeAChercher[]>(() => [...auDepart])
  const [erreur, setErreur] = useState('')
  const [enCours, setEnCours] = useState(false)
  const [reponses, setReponses] = useState<Record<number, string>>({})
  const [dits, setDits] = useState<Record<number, string>>({})
  const geste = (id: number, quoi: 'repondre' | 'voir') => {
    setErreur('')
    setEnCours(true)
    api.joueur
      .gesteDeLaManche(quoi, id, quoi === 'repondre' ? (reponses[id] ?? '') : undefined)
      .then(v => {
        const apres = v.cherchee
        if (apres) setEnigmes(es => es.map(e => (e.id === id ? apres : e)))
        if (v.aChercher) onVerdict(v.aChercher)
        const dit = v.verdict ? (v.dejaDite ? 'Tu l’as déjà dit : celle-là ne coûte rien.' : PHRASE_A_SON_TOUR[v.verdict]) : ''
        setDits(d => ({ ...d, [id]: dit }))
        if (v.verdict === 'faux' || v.verdict === 'juste') setReponses(r => ({ ...r, [id]: '' }))
      })
      .catch(e => setErreur(motifDe(e)))
      .finally(() => setEnCours(false))
  }
  return (
    <Feuille titre={enigmes.length > 1 ? 'Tes énigmes à chercher' : 'Ton énigme à chercher'} onFermer={onFermer} className="feuille-rattrapage">
      {erreur && (
        <p className="error small" role="alert">
          {erreur}
        </p>
      )}
      <p className="muted small a-chercher-intro">
        {espacesFines(
          enigmes.length > 1
            ? 'D’autres membres les ont trouvées avant toi : à toi de les chercher, à ton rythme — ou de voir leur réponse.'
            : 'Un autre membre l’a trouvée avant toi : à toi de la chercher, à ton rythme — ou de voir sa réponse.',
        )}
      </p>
      <div className="rattrapage-enigmes">
        {enigmes.map(e => (
          <EnigmeDuRattrapage
            key={e.id}
            cle={String(e.id)}
            e={e}
            reponse={reponses[e.id] ?? ''}
            onReponse={t => setReponses(r => ({ ...r, [e.id]: t }))}
            onRepondre={() => geste(e.id, 'repondre')}
            onVoir={() => geste(e.id, 'voir')}
            dit={dits[e.id]}
            enCours={enCours}
          />
        ))}
      </div>
    </Feuille>
  )
}

type Etape =
  | { sorte: 'lecture' }
  | { sorte: 'choix'; vue: VueDuRattrapage }
  | { sorte: 'enigmes'; vue: VueDuRattrapage }
  /** Le mot, et ses trois énigmes dessous si elles sont toutes closes : la dernière réponse s'y lit encore. */
  | { sorte: 'mot'; texte: string; vue?: VueDuRattrapage }

/** Un rattrapage déjà commencé — une réponse donnée, une énigme close — s'ouvre sur ses énigmes : le choix est fait. */
const commence = (vue: VueDuRattrapage) => vue.enigmes.some(e => e.etat !== 'ouverte' || e.essaisRestants < ESSAIS_DU_SPHINX)

/**
 * La feuille du rattrapage d'une manche : ses énigmes lues à son ouverture (`ouvrir` n'écrit rien) ; le choix d'abord,
 * sauf s'il l'a déjà fait ; ses trois énigmes, chacune son champ ; ou le mot. Un mot à lui remonte à l'album
 * (`onVerdict`), qui le retourne dans sa phrase. Jamais de focus d'office : le clavier cacherait les vers.
 */
export function FeuilleDuRattrapage({
  rattrapage,
  onFermer,
  onVerdict,
}: {
  rattrapage: RattrapageDuSphinx
  onFermer: () => void
  onVerdict: (v: VerdictDuRattrapage) => void
}) {
  const manche = rattrapage.manche
  const [etape, setEtape] = useState<Etape>({ sorte: 'lecture' })
  const [erreur, setErreur] = useState('')
  const [enCours, setEnCours] = useState(false)
  const [reponses, setReponses] = useState<Record<number, string>>({})
  const [dits, setDits] = useState<Record<number, string>>({})
  const apres = (v: VerdictDuRattrapage, place?: number) => {
    onVerdict(v)
    const closes = v.rattrapage.enigmes.every(e => e.etat !== 'ouverte')
    if (v.mot) setEtape({ sorte: 'mot', texte: v.mot.texte, ...(closes && { vue: v.rattrapage }) })
    else setEtape(e => (e.sorte === 'lecture' ? { sorte: commence(v.rattrapage) ? 'enigmes' : 'choix', vue: v.rattrapage } : { sorte: 'enigmes', vue: v.rattrapage }))
    if (place !== undefined) {
      const dit = v.verdict ? `${v.dejaDite ? 'Tu l’as déjà dit : celle-là ne coûte rien.' : PHRASE_DU_VERDICT[v.verdict]}` : ''
      setDits(d => ({ ...d, [place]: dit }))
      if (v.verdict === 'faux' || v.verdict === 'juste' || v.verdict === 'perdu') setReponses(r => ({ ...r, [place]: '' }))
    }
  }
  const geste = (corps: { geste: 'ouvrir' | 'voir' } | { geste: 'repondre'; place: number; reponse: string }) => {
    setErreur('')
    setEnCours(true)
    api.joueur
      .rattraperLeSphinx({ manche, ...corps })
      .then(v => apres(v, corps.geste === 'repondre' ? corps.place : undefined))
      .catch(e => setErreur(motifDe(e)))
      .finally(() => setEnCours(false))
  }
  useEffect(() => geste({ geste: 'ouvrir' }), [manche]) // eslint-disable-line react-hooks/exhaustive-deps
  // Le mot arrive en tête de la feuille, au-dessus des énigmes : elle y remonte, et le lecteur d'écran l'y suit — la
  // troisième réponse se donnait en bas, et le mot paraissait hors de vue (le rendu du 13 décembre 2026).
  const leMot = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (etape.sorte !== 'mot') return
    leMot.current?.scrollIntoView({ block: 'start' })
    leMot.current?.focus({ preventScroll: true, focusVisible: false } as FocusOptions)
  }, [etape.sorte])
  const voir = (
    <button type="button" className={etape.sorte === 'choix' ? 'btn btn-ghost' : 'link-btn rattrapage-voir'} disabled={enCours} onClick={() => geste({ geste: 'voir' })}>
      Voir le mot tout de suite
    </button>
  )
  return (
    <Feuille titre="Le mot des trois énigmes" onFermer={onFermer} className="feuille-rattrapage">
      {erreur && (
        <p className="error small" role="alert">
          {erreur}
        </p>
      )}
      {etape.sorte === 'lecture' && !erreur && (
        <p className="muted small" aria-busy="true">
          Le Sphinx cherche ses énigmes…
        </p>
      )}
      {etape.sorte === 'choix' && (
        <div className="rattrapage-choix">
          {MEDAILLON && <img className="rattrapage-medaillon-grand" src={MEDAILLON} alt="" decoding="async" draggable={false} />}
          <p>{espacesFines(`Des habitués ont résolu ensemble les trois énigmes d’une manche : le Sphinx leur a soufflé un mot de la phrase ${duNom(etape.vue.divin.nom)}. Toi, tu ne l’as pas encore.`)}</p>
          <button type="button" className="btn btn-primary" disabled={enCours} onClick={() => setEtape({ sorte: 'enigmes', vue: etape.vue })}>
            Résoudre ses trois énigmes
          </button>
          {voir}
          <p className="muted small">{espacesFines(`À ton rythme : ${ESSAIS_DU_SPHINX} essais par énigme, et le mot est à toi quand les trois sont finies.`)}</p>
        </div>
      )}
      {etape.sorte === 'enigmes' && (
        <div className="rattrapage-enigmes">
          {etape.vue.enigmes.map(e => (
            <EnigmeDuRattrapage
              key={e.place}
              e={e}
              reponse={reponses[e.place] ?? ''}
              onReponse={t => setReponses(r => ({ ...r, [e.place]: t }))}
              onRepondre={() => geste({ geste: 'repondre', place: e.place, reponse: reponses[e.place] ?? '' })}
              dit={dits[e.place]}
              enCours={enCours}
            />
          ))}
          {voir}
        </div>
      )}
      {etape.sorte === 'mot' && (
        <div className="rattrapage-mot" ref={leMot} tabIndex={-1}>
          <span className="label">Le mot est à toi</span>
          <b className="rattrapage-le-mot">{etape.texte}</b>
          <p className="muted small">{espacesFines('Il prend sa place dans ta phrase, à côté de ceux que le Sphinx t’a soufflés.')}</p>
          <button type="button" className="btn btn-primary" onClick={onFermer}>
            Le voir dans sa phrase
          </button>
        </div>
      )}
      {etape.sorte === 'mot' && etape.vue && (
        <div className="rattrapage-enigmes">
          {etape.vue.enigmes.map(e => (
            <EnigmeDuRattrapage key={e.place} e={e} reponse="" onReponse={() => {}} onRepondre={() => {}} dit={dits[e.place]} enCours={false} />
          ))}
        </div>
      )}
    </Feuille>
  )
}
