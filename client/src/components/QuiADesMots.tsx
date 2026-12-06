import { useEffect, useState } from 'react'
import { api, motifDe } from '../api'
import { Avatar } from './Avatar'
import { Icon } from './Icon'
import { Onglets } from './Onglets'
import { Feuille } from './Pieces'
import { IMAGES } from './legendaires-peints'
import { deNom, espacesFines } from '../format'
import { sansAccent } from '../../../shared/homonymes'
import { NOMS_POUR_CHERCHER, apercuDe, pourToiDAbord, type ApercuDeQuiADesMots, type PhraseDuSphinx, type QuiADesMots } from '../../../shared/sphinx'

// À qui demander ses mots, dans l'album (la maquette validée le 6 décembre
// 2026, `retours/2026-12-06/qui-a-des-mots/` ; le propriétaire : « quand y'en
// a trop c'est pas du tout pratique […] une fenêtre qui s'ouvre pour voir les
// personnes et aussi […] voir les personnes qui ont des mots que l'on a
// pas ») : sous la phrase, une seule ligne — trois visages, combien en ont,
// combien en ont qu'il n'a pas — ; touchée, une feuille qui les montre tous,
// « Pour toi » ou « Tous ». Huit noms en pastilles et « et 15 autres », qu'on
// ne pouvait pas ouvrir, prenaient 188 px en 360 × 640 jusque-là. Des nombres,
// jamais lesquels de leurs mots (invariant 21). Rien de la visite : l'album
// seul l'importe.

/** Le médaillon du Sphinx, en petit : c'est lui qui parle quand personne n'a rien pour lui. */
const MEDAILLON = IMAGES['lg:sphinx']?.art[1]

const pluriel = (n: number, mot: string) => `${n} ${mot}${n > 1 ? 's' : ''}`

/**
 * Ce que dit la ligne : « 21 ont des mots », « 7 en ont pour toi » — les mots
 * des onglets de la feuille. Une ligne de texte chacun, dans la fiche, en
 * 360 de large : « 21 habitués ont des mots » et « 7 en ont que tu n'as
 * pas », ceux de la maquette, passaient sur deux lignes — la ligne faisait
 * 96 px au lieu de 60 (le rendu du 6 décembre 2026). L'oreille entend la
 * phrase entière (`dit`).
 */
export function ceQueDitLaLigne(a: ApercuDeQuiADesMots): { combien: string; pourToi: string; dit: string } {
  const ont = (n: number) => (n > 1 ? 'ont' : 'a')
  return {
    combien: `${a.combien} ${ont(a.combien)} des mots`,
    pourToi: a.pourToi > 0 ? `${a.pourToi} en ${ont(a.pourToi)} pour toi` : 'Déjà tous à toi',
    dit: `${a.combien} ${a.combien > 1 ? 'habitués ont' : 'habitué a'} des mots, ${a.pourToi > 0 ? `${a.pourToi} en ${ont(a.pourToi)} que tu n’as pas` : 'tu as déjà tous leurs mots'} : voir à qui les demander`,
  }
}

/**
 * La ligne de la fiche, sous le compte de la phrase : la même hauteur pour
 * trois habitués ou cent. Personne n'en a : rien.
 */
export function QuiADesMotsDeLaPhrase({ phrase, onOuvrir }: { phrase: PhraseDuSphinx; onOuvrir: () => void }) {
  const a = phrase.apercuDeQui
  if (!a || a.combien === 0) return null
  const dit = ceQueDitLaLigne(a)
  return (
    <button type="button" className="qui-ligne" aria-haspopup="dialog" aria-label={dit.dit} onClick={onOuvrir}>
      <span className="qui-visages" aria-hidden="true">
        {a.visages.map(v => (
          <span key={v.id} className={'qui-visage' + (v.ami ? ' qui-visage-ami' : '')}>
            <Avatar avatar={v.avatar} finition={v.finition} legendaire={v.legendaire} eclat={v.eclat} sceau={v.sceau} />
          </span>
        ))}
      </span>
      <span className="qui-texte">
        <b>{dit.combien}</b>
        <span className={a.pourToi > 0 ? 'qui-pour-toi' : 'qui-rien'}>{espacesFines(dit.pourToi)}</span>
      </span>
      <Icon name="chevron-right" />
    </button>
  )
}

export type OngletDeQui = 'pour-toi' | 'tous'

/**
 * Ce que la feuille montre sous ses onglets, sans état : « Pour toi » — ceux
 * qui ont au moins un mot qu'il n'a pas, ses amis d'abord, puis qui en a le
 * plus pour lui (`pourToiDAbord`) — ou « Tous », dans l'ordre du serveur ;
 * ses amis en tête, à part ; le prénom cherché ; et quand personne n'a rien
 * pour lui, le Sphinx le dit. Un nom touché ouvre sa carte.
 */
export function ListeDeQuiADesMots({
  qui,
  onglet,
  texte,
  onOuvrir,
  onTous,
}: {
  qui: readonly QuiADesMots[]
  onglet: OngletDeQui
  texte: string
  onOuvrir: (profileId: string) => void
  onTous: () => void
}) {
  if (onglet === 'pour-toi' && pourToiDAbord(qui).length === 0) {
    return (
      <div className="qui-vide">
        {MEDAILLON && <img className="phrase-conseil-sphinx" src={MEDAILLON} alt="" decoding="async" draggable={false} />}
        <p>{espacesFines('Tu as déjà tous les mots qu’ils ont trouvés : le Sphinx en soufflera d’autres.')}</p>
        <button type="button" className="link-btn" onClick={onTous}>
          Voir tous ceux qui en ont
        </button>
      </div>
    )
  }
  const cherche = sansAccent(texte.trim())
  const lus = (onglet === 'pour-toi' ? pourToiDAbord(qui) : qui).filter(q => !cherche || sansAccent(q.nom).includes(cherche))
  if (lus.length === 0) return <p className="muted small">{espacesFines(`Personne ne s’appelle « ${texte.trim()} » parmi eux.`)}</p>
  const ligne = (q: QuiADesMots) => {
    const mots = `${pluriel(q.mots, 'mot')} trouvé${q.mots > 1 ? 's' : ''}`
    return (
      <li key={q.id}>
        <button
          type="button"
          className="ligne-joueur ligne-joueur-ouvrable"
          aria-label={`La carte ${deNom(q.nom)} — ${mots}${q.pourToi > 0 ? `, ${q.pourToi} que tu n’as pas` : ', tu les as déjà'}`}
          onClick={() => onOuvrir(q.id)}
        >
          <span className="duel-ami-avatar" aria-hidden="true">
            <Avatar avatar={q.avatar} finition={q.finition} legendaire={q.legendaire} eclat={q.eclat} sceau={q.sceau} />
          </span>
          <span className="ligne-joueur-nom">
            <b>{q.nom}</b>
            <span className="muted small">{mots}</span>
          </span>
          {/* « Tous » dit aussi qui n'a rien de neuf pour lui : on peut leur demander de l'aide quand même. */}
          {q.pourToi > 0 ? <span className="qui-neuf">{`${q.pourToi} pour toi`}</span> : <span className="qui-deja">déjà à toi</span>}
          <Icon name="chevron-right" />
        </button>
      </li>
    )
  }
  const amis = lus.filter(q => q.ami)
  const autres = lus.filter(q => !q.ami)
  return (
    <div className="amis-sections">
      {amis.length > 0 && (
        <section className="amis-section" aria-labelledby="qui-amis-titre">
          <h3 id="qui-amis-titre" className="label">
            {amis.length > 1 ? 'Tes amis' : 'Ton ami'}
          </h3>
          <ul className="joueurs-trouves">{amis.map(ligne)}</ul>
        </section>
      )}
      {autres.length > 0 && (
        <section className="amis-section" aria-labelledby="qui-autres-titre">
          <h3 id="qui-autres-titre" className="label">
            {amis.length > 0 ? 'Les autres habitués' : 'Les habitués'}
          </h3>
          <ul className="joueurs-trouves">{autres.map(ligne)}</ul>
        </section>
      )}
    </div>
  )
}

/**
 * La feuille « À qui demander » : la liste entière, lue à son ouverture
 * (`GET /api/joueur/sphinx/qui`) — avec l'album, elle aurait grossi avec le
 * nombre d'habitués. « Pour toi » d'office quand quelqu'un a un mot pour lui
 * — l'aperçu le dit avant la liste : l'onglet ne change pas sous le doigt à
 * son arrivée —, sinon « Tous ». Un prénom se cherche dès
 * `NOMS_POUR_CHERCHER` noms, jamais de focus d'office : le clavier cacherait
 * la liste. Lue, elle refait la ligne de la fiche (`onLue`, `apercuDe`) :
 * l'aperçu a pu vieillir depuis l'album. Sa hauteur ne suit pas sa liste :
 * d'un onglet ou d'une lettre à l'autre, la feuille aurait sauté sous le
 * doigt.
 */
export function FeuilleDeQuiADesMots({
  phrase,
  onFermer,
  onOuvrirLaCarte,
  onLue,
}: {
  phrase: PhraseDuSphinx
  onFermer: () => void
  onOuvrirLaCarte: (profileId: string) => void
  onLue?: (apercu: ApercuDeQuiADesMots) => void
}) {
  const cle = phrase.divin.key
  const [qui, setQui] = useState<QuiADesMots[] | null>(null)
  const [erreur, setErreur] = useState('')
  const [onglet, setOnglet] = useState<OngletDeQui>((phrase.apercuDeQui?.pourToi ?? 0) > 0 ? 'pour-toi' : 'tous')
  const [texte, setTexte] = useState('')
  const lire = () => {
    setErreur('')
    api.joueur
      .quiADesMotsDuSphinx(cle)
      .then(r => {
        setQui(r.qui)
        onLue?.(apercuDe(r.qui))
      })
      .catch(e => setErreur(motifDe(e)))
  }
  useEffect(lire, [cle]) // eslint-disable-line react-hooks/exhaustive-deps
  const pourToi = qui ? pourToiDAbord(qui).length : (phrase.apercuDeQui?.pourToi ?? 0)
  const tous = qui ? qui.length : (phrase.apercuDeQui?.combien ?? 0)
  return (
    <Feuille titre="À qui demander" onFermer={onFermer} className="feuille-qui">
      <p className="muted small qui-chapo">{espacesFines('Demande-leur, puis touche un trait de ta phrase pour y inscrire le mot.')}</p>
      <Onglets
        onglets={[
          { id: 'pour-toi', nom: 'Pour toi', pastille: { n: pourToi, label: `${pluriel(pourToi, 'habitué')} avec des mots que tu n’as pas`, entier: true } },
          { id: 'tous', nom: 'Tous', pastille: { n: tous, label: `${pluriel(tous, 'habitué')} avec des mots`, entier: true } },
        ]}
        actif={onglet}
        onChoisir={setOnglet}
        label="Qui montrer"
        idOnglet={id => `qui-onglet-${id}`}
        idPanneau={id => `qui-panneau-${id}`}
        className="qui-onglets"
      />
      <div role="tabpanel" id={`qui-panneau-${onglet}`} aria-labelledby={`qui-onglet-${onglet}`} className="qui-panneau">
        {qui && qui.length >= NOMS_POUR_CHERCHER && (
          <label className="chercher-champ">
            <Icon name="search" />
            <span className="sr-only">Chercher un prénom parmi eux</span>
            <input className="input" type="search" value={texte} onChange={e => setTexte(e.target.value)} placeholder="Un prénom…" autoComplete="off" enterKeyHint="search" maxLength={40} />
          </label>
        )}
        {erreur ? (
          <div className="qui-vide">
            <p className="error" role="alert">
              {erreur}
            </p>
            <button type="button" className="btn btn-small" onClick={lire}>
              Réessayer
            </button>
          </div>
        ) : !qui ? (
          <p className="muted small" aria-busy="true">
            Ils arrivent…
          </p>
        ) : (
          <ListeDeQuiADesMots qui={qui} onglet={onglet} texte={texte} onOuvrir={onOuvrirLaCarte} onTous={() => setOnglet('tous')} />
        )}
        <p className="muted small qui-fin">{espacesFines('Combien, jamais lesquels : la phrase entière se lit en se parlant.')}</p>
      </div>
    </Feuille>
  )
}
