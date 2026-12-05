import { useEffect, useMemo, useState } from 'react'
import { api, motifDe } from '../api'
import { Icon } from './Icon'
import { Feuille } from './Pieces'
import { Chiffre, GabaritDUnMode } from './QgModes'
import { GrapheDuTemps, type SerieDuGraphe } from './QgGraphes'
import { CopierLeTableau } from './CopierLeTableau'
import { PrenomDuJoueur } from './PrenomDuJoueur'
import { confirmDialog } from './Dialog'
import { showToast } from '../state'
import { espacesFines } from '../format'
import { formatNumber } from '../../../shared/typographie'
import { jourDe, jourEnToutesLettres } from '../../../shared/jour'
import { jourAbrege, type VueDEnsemble } from '../../../shared/qg'
import { partEcrite } from '../../../shared/qgJoueurs'
import { entonnoirDuSolo } from '../../../shared/qgModes'
import type { PeriodeDuQg } from '../../../shared/qgPeriodes'
import {
  ISSUES_DU_PUITS,
  NOM_DE_L_ISSUE_DU_PUITS,
  etoilesMoyennes,
  partDesPoucesLeves,
  partiesDe,
  reussiteAuPuits,
  type ComptesAuPuits,
  type ContesteeAuQg,
  type EcriteAuQg,
  type GenreAuQg,
  type IssueAuPuits,
  type PageDuPuitsAuQg,
  type PoucesAuQg,
  type PuitsAuQg,
  type ReponsesContesteesAuQg,
  type ReponseTrancheeAuQg,
} from '../../../shared/qgPuits'
import type { EtatDeLaMaintenance } from '../../../shared/maintenance'

/**
 * Le puits du Sphinx au QG (`/admin#puits`, le 29 novembre 2026) : son état — scellé, ouvert, et par qui —, ses parties
 * sur trente jours, jour par jour et genre par genre, la profondeur de tous, et chaque énigme écrite de tout temps, pour
 * y repérer celle qui est trop dure ou cassée ; et la porte de la maintenance, où il s'ouvre et se referme.
 *
 * En tête, depuis le 1er décembre 2026 — le puits sixième mode du QG —, le gabarit des modes, comme au Cabinet : sa
 * courbe sur la période de la barre, « En ce moment » et l'entonnoir d'une énigme, de son ouverture à sa fin, sans ses
 * tuiles — la page a les siennes, sur trente jours. Il ne lit que la vue d'ensemble et le flux, déjà là : il n'attend pas
 * la page.
 *
 * Le propriétaire joue aussi : la page ne reçoit jamais une solution — ni la suite des coups, ni une réponse, ni rien
 * d'une fiche à secret —, seulement des comptes, et d'une énigme écrite son titre, son genre, sa famille et son niveau.
 * Là où le puits n'existe pas, c'est le serveur qui le dit : le client ne sait pas où il tourne.
 */
export function QgPuits({
  maintenance,
  versLaMaintenance,
  vue = null,
  periode = '24h',
  comparer = false,
}: {
  maintenance: EtatDeLaMaintenance | null
  versLaMaintenance: () => void
  vue?: VueDEnsemble | null
  periode?: PeriodeDuQg
  comparer?: boolean
}) {
  const [page, setPage] = useState<PageDuPuitsAuQg | null>(null)
  const [error, setError] = useState('')
  useEffect(() => {
    api.admin.puits().then(
      p => {
        setPage(p)
        setError('')
      },
      e => setError(motifDe(e)),
    )
  }, [])
  // Là où le puits n'existe pas, rien à tracer : la page le dit seule.
  if (page && !page.ici) return <PasDePuitsIci />
  const totaux = vue?.periodes?.[periode]?.totaux
  const etapes = totaux && entonnoirDuSolo(totaux, 'puits')
  const gabarit = (
    <GabaritDUnMode
      mode="puits"
      vue={vue}
      periode={periode}
      comparer={comparer}
      sansTuiles
      entonnoir={
        etapes
          ? {
              titre: 'D’une énigme ouverte à sa fin',
              etapes: etapes.map((e, i) => ({ ...e, nom: i === 0 ? 'Énigme ouverte' : 'Résolue, ensablée ou au chat' })),
              note: 'À l’atelier comme sur une corde. Une énigme laissée en route se reprend et se finit plus tard ; laissée pour une neuvième, elle ne finit jamais.',
            }
          : null
      }
    />
  )
  return (
    <>
      {gabarit}
      {error && !page ? (
        <p className="error">{error}</p>
      ) : !page || !page.ici ? (
        <p className="serif-note">Chargement…</p>
      ) : (
        <PuitsAuQgVu page={page} maintenance={maintenance} versLaMaintenance={versLaMaintenance} />
      )}
    </>
  )
}

/** Une espace insécable : « 0 » ne finit pas une ligne dont le mot ouvrirait la suivante. */
// La vraie (U+00A0) : jusqu'au 29 novembre 2026, c'était une espace ordinaire, et « 👎 11 » se coupait au téléphone.
const INSECABLE = ' '
const pluriel = (n: number, mot: string, motPluriel = `${mot}s`) => `${formatNumber(n)}${INSECABLE}${n > 1 ? motPluriel : mot}`
/** Des étoiles moyennes, à une décimale : « 2,6 ». */
const etoilesEcrites = (x: number) => formatNumber(Math.round(x * 10) / 10)

/** Les issues, de bas en haut de la pile, aux couleurs d'état de la console — celles des traversées du Cabinet. */
const CLASSE_DE_L_ISSUE: Record<IssueAuPuits, string> = {
  chat: 'qg-puits-chat',
  ensablee: 'qg-puits-ensablee',
  'en-route': 'qg-puits-en-route',
  laissee: 'qg-puits-laissee',
  gagnee: 'qg-puits-gagnee',
}

function PasDePuitsIci() {
  return (
    <section className="qg-carte" aria-labelledby="puits-absent">
      <div className="qg-carte-tete qg-carte-tete-pile">
        <h2 id="puits-absent">Le puits n’existe pas sur ce serveur</h2>
      </div>
      <p className="muted small">
        {espacesFines(
          'Ici — la production —, le puits n’est pas encore creusé : ni bouton sur l’accueil, ni route, tant que son drapeau du code le tient fermé. Il naîtra scellé le jour où il y sera déployé ; d’ici là, la page n’a rien à lire. Il s’essaie en préproduction.',
        )}
      </p>
    </section>
  )
}

export function PuitsAuQgVu({ page, maintenance, versLaMaintenance }: { page: PuitsAuQg; maintenance: EtatDeLaMaintenance | null; versLaMaintenance: () => void }) {
  return (
    <>
      <p className="muted small">
        {espacesFines(
          'Ce que les parties du puits disent, sans rien dévoiler : des comptes, et d’une énigme écrite son titre et son genre — jamais sa solution, ni la réponse d’une devinette.',
        )}
      </p>
      <SonEtat page={page} maintenance={maintenance} versLaMaintenance={versLaMaintenance} />
      <LesReponsesContestees page={page} />
      <LesParties page={page} />
      <LaProfondeur page={page} />
      <GenreParGenre page={page} />
      <EcriteParEcrite page={page} />
    </>
  )
}

// ── Son état, et la porte de la maintenance ────────────────────────────────

function SonEtat({ page, maintenance, versLaMaintenance }: { page: PuitsAuQg; maintenance: EtatDeLaMaintenance | null; versLaMaintenance: () => void }) {
  const testeurs = maintenance?.testeurs.puits.length ?? 0
  const { etat, ouvertPar } = page
  const [voyant, nom, phrase] =
    etat === 'bientot'
      ? ['qg-voyant-inconnu', 'Scellé', `Il n’entre que chez ${testeurs === 0 ? 'toi' : `ses ${pluriel(testeurs, 'testeur')} et toi`} ; il se descellera pour tous le jour où un joueur tiendra ses douze maîtres.`]
      : etat === 'maintenance'
        ? ['qg-voyant-veille', 'En maintenance', 'Fermé à tous sauf à toi : ses parties en route attendent.']
        : ['', 'Ouvert à tous', ouvertPar ? 'Chacun y descend.' : 'Ouvert à la main, depuis la maintenance : chacun y descend.']
  return (
    <section className="qg-carte" aria-labelledby="puits-etat">
      <div className="qg-carte-tete qg-carte-tete-pile">
        <h2 id="puits-etat">Le puits</h2>
      </div>
      <p className="qg-puits-etat">
        <i className={`qg-voyant ${voyant}`} aria-hidden="true" />
        <b>{nom}</b>
      </p>
      <p className="muted small">{espacesFines(phrase)}</p>
      {ouvertPar && (
        <p className="small qg-puits-descelle">
          {'Descellé par '}
          {ouvertPar.nom ? <PrenomDuJoueur id={ouvertPar.id} nom={ouvertPar.nom} /> : <span>un profil supprimé depuis</span>}
          {espacesFines(` le ${jourEnToutesLettres(jourDe(ouvertPar.le))}, ses douze maîtres en main.`)}
        </p>
      )}
      <a
        className="qg-ligne qg-cabinet-lien"
        href="/admin#maintenance"
        onClick={ev => {
          if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button !== 0) return
          ev.preventDefault()
          versLaMaintenance()
        }}
      >
        <span className="qg-rond">
          <Icon name="lock" />
        </span>
        <span className="qg-ligne-texte">
          <b>L’ouvrir à quelques testeurs, à tous, ou le refermer</b>
          <span className="muted small">{espacesFines('La maintenance, ligne « Le puits du Sphinx ».')}</span>
        </span>
        <Icon name="chevron-right" className="qg-chevron" />
      </a>
    </section>
  )
}

// ── Les réponses contestées ────────────────────────────────────────────────

/** Le nom d'une famille des devinettes, tel que la page des genres le dit. */
const nomDeSaFamille = (page: PuitsAuQg, famille: string | undefined) => (famille ? page.genres.find(g => g.moule === 'devinette')?.familles?.find(f => f.cle === famille)?.nom : undefined)

/**
 * « Ma réponse était juste ? » (le souhait du propriétaire du 29 novembre 2026) : les devinettes dont une réponse que le
 * Sphinx a refusée attend d'être relue — leur titre, combien, et quand la plus récente. Jamais une réponse : le
 * propriétaire joue aussi, et une réponse proposée juste lui dirait la solution. Elles ne se lisent qu'en ouvrant la
 * devinette, par un geste confirmé qui la compte pour vue sur son profil.
 */
function LesReponsesContestees({ page }: { page: PuitsAuQg }) {
  const [restantes, setRestantes] = useState(page.contestees)
  const [ouverte, setOuverte] = useState<ContesteeAuQg | null>(null)
  const total = restantes.reduce((n, c) => n + c.contestations, 0)
  // Tranchée, une réponse clôt ses contestations : la devinette s'en va quand il ne lui en reste plus.
  const apresUnGeste = (enigme: string, closes: number) =>
    setRestantes(avant => avant.flatMap(c => (c.enigme !== enigme ? [c] : c.contestations - closes > 0 ? [{ ...c, contestations: c.contestations - closes }] : [])))
  return (
    <section className="qg-carte" aria-labelledby="puits-contestees">
      <div className="qg-carte-tete qg-carte-tete-pile">
        <h2 id="puits-contestees">Réponses contestées</h2>
        <span className="muted small">{restantes.length > 0 ? `${pluriel(total, 'réponse')} à relire, ${pluriel(restantes.length, 'devinette')}` : 'rien à relire'}</span>
      </div>
      {restantes.length === 0 ? (
        <p className="muted small">{espacesFines('Aucune réponse contestée n’attend. Quand le Sphinx refuse une réponse qu’un joueur croit juste, il le dit d’un toucher — « Ma réponse était juste ? » —, et sa devinette paraît ici.')}</p>
      ) : (
        <ul className="qg-liste">
          {restantes.map(c => {
            const famille = nomDeSaFamille(page, c.famille)
            return (
              <li key={c.enigme}>
                <button type="button" className="qg-ligne" onClick={() => setOuverte(c)}>
                  <span className="qg-ligne-texte">
                    <b>{espacesFines(c.titre)}</b>
                    <span className="muted small">{`${famille ? `${famille} · ` : ''}niveau ${c.niveau} · la dernière ${jourEnToutesLettres(jourDe(c.derniere), true)}`}</span>
                  </span>
                  <b className="num qg-puits-combien">{formatNumber(c.contestations)}</b>
                  <Icon name="chevron-right" className="qg-chevron" />
                </button>
              </li>
            )
          })}
        </ul>
      )}
      <p className="muted small">
        {espacesFines('Leurs réponses ne se lisent qu’en ouvrant la devinette, par un geste : il la compte pour vue sur ton profil — le puits ne te la tendra plus, et tu ne pourras plus la chercher toi-même. Acceptée, une réponse est juste pour les parties à venir.')}
      </p>
      {ouverte && <FeuilleDesReponsesContestees c={ouverte} famille={nomDeSaFamille(page, ouverte.famille)} onFermer={() => setOuverte(null)} apresUnGeste={closes => apresUnGeste(ouverte.enigme, closes)} />}
    </section>
  )
}

/**
 * Une devinette contestée, ouverte : « Voir les réponses proposées » — confirmé, parce que ce geste la compte pour vue
 * sur son profil —, puis ses vers, sa réponse et ce que le Sphinx accepte déjà, et chaque réponse proposée, à accepter
 * ou à refuser. Rien de tout cela n'arrive au navigateur sans le geste.
 */
function FeuilleDesReponsesContestees({ c, famille, onFermer, apresUnGeste }: { c: ContesteeAuQg; famille?: string; onFermer: () => void; apresUnGeste: (closes: number) => void }) {
  const [lu, setLu] = useState<ReponsesContesteesAuQg | null>(null)
  const [occupe, setOccupe] = useState(false)
  const voir = async () => {
    if (occupe) return
    const oui = await confirmDialog({
      title: 'Voir les réponses proposées ?',
      message: 'Tu vas lire la réponse de cette devinette. Ce geste la compte pour vue sur ton profil : le puits ne te la tendra plus, et tu ne pourras plus la chercher toi-même.',
      confirmLabel: 'Voir les réponses',
      cancelLabel: 'Ne pas les voir',
      prudent: true,
    })
    if (!oui) return
    setOccupe(true)
    try {
      setLu(await api.admin.reponsesContestees(c.enigme))
    } catch (err) {
      showToast({ kind: 'error', message: motifDe(err) })
    } finally {
      setOccupe(false)
    }
  }
  const trancher = async (reponse: string, issue: ReponseTrancheeAuQg['issue']) => {
    if (occupe) return
    // Accepter change le jeu — elle sera juste pour tous, aux parties à venir — : confirmé. Refuser ne fait que clore.
    if (
      issue === 'acceptee' &&
      !(await confirmDialog({
        title: 'L’accepter ?',
        message: espacesFines(`« ${reponse} » sera juste pour cette devinette, dans toutes les parties à venir.`),
        confirmLabel: 'L’accepter',
        cancelLabel: 'Pas encore',
      }))
    ) {
      return
    }
    setOccupe(true)
    try {
      const tranchee = await api.admin.trancherUneReponse(c.enigme, reponse, issue)
      setLu(l => (l ? { ...l, proposees: l.proposees.filter(p => p.reponse !== reponse), acceptees: issue === 'acceptee' ? [...l.acceptees, reponse] : l.acceptees } : l))
      apresUnGeste(tranchee.contestations)
    } catch (err) {
      showToast({ kind: 'error', message: motifDe(err) })
    } finally {
      setOccupe(false)
    }
  }
  return (
    <Feuille titre={c.titre} onFermer={onFermer}>
      <p className="muted small">{`Les devinettes${famille ? ` · ${famille}` : ''} · niveau ${c.niveau} · ${pluriel(c.contestations, 'réponse contestée', 'réponses contestées')}`}</p>
      {!lu ? (
        <button type="button" className="btn btn-ghost qg-sphinx-voir" disabled={occupe} onClick={() => void voir()}>
          <Icon name="eye" />
          Voir les réponses proposées
        </button>
      ) : (
        <>
          <blockquote className="qg-sphinx-vers">
            {lu.vers.map((v, i) => (
              <span key={i}>{espacesFines(v)}</span>
            ))}
          </blockquote>
          <div className="qg-sphinx-reponse" role="status">
            <span className="qg-etiquette">La réponse</span>
            <b>{espacesFines(`« ${lu.solution} »`)}</b>
            {lu.acceptees.length > 0 && <span className="muted small">{espacesFines(`Le Sphinx accepte aussi : ${lu.acceptees.join(', ')}`)}</span>}
            {lu.presque.length > 0 && <span className="muted small">{espacesFines(`Brûlent, sans coûter d’essai : ${lu.presque.join(', ')}`)}</span>}
            <span className="muted small">{lu.deja ? 'Ton profil la connaissait déjà.' : 'Elle est rangée parmi tes énigmes vues : le puits ne te la tendra plus.'}</span>
          </div>
          <h3 className="qg-puits-proposees-titre">Les réponses proposées</h3>
          {lu.proposees.length === 0 ? (
            <p className="muted small">Toutes sont tranchées.</p>
          ) : (
            <ul className="qg-liste qg-puits-proposees">
              {lu.proposees.map(p => (
                <li key={p.reponse}>
                  <span className="qg-ligne-texte">
                    <b>{espacesFines(`« ${p.reponse} »`)}</b>
                    <span className="muted small">{`${p.fois > 1 ? `${formatNumber(p.fois)}${INSECABLE}fois · la dernière ` : ''}${jourEnToutesLettres(jourDe(p.derniere), true)}`}</span>
                  </span>
                  <span className="qg-puits-trancher">
                    <button type="button" className="btn btn-ghost" disabled={occupe} onClick={() => void trancher(p.reponse, 'acceptee')}>
                      L’accepter
                    </button>
                    <button type="button" className="btn btn-ghost" disabled={occupe} onClick={() => void trancher(p.reponse, 'refusee')}>
                      La refuser
                    </button>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </Feuille>
  )
}

// ── Les parties, jour par jour ─────────────────────────────────────────────

/** Sous l'axe, un jour sur quelques-uns, comptés depuis aujourd'hui : autant qu'il en tient. */
function axeDesJours(jours: readonly string[]) {
  return (i: number, largeur: number): string | null => {
    const n = jours.length
    const saut = Math.ceil(n / Math.max(2, Math.floor((largeur - 40) / 72)))
    if ((n - 1 - i) % saut !== 0) return null
    return i === n - 1 ? 'aujourd’hui' : jourAbrege(jours[i])
  }
}

function LesParties({ page }: { page: PuitsAuQg }) {
  const series: SerieDuGraphe[] = ISSUES_DU_PUITS.map(issue => ({
    cle: issue,
    nom: NOM_DE_L_ISSUE_DU_PUITS[issue],
    valeurs: page.jours.map(j => j[issue]),
    classe: CLASSE_DE_L_ISSUE[issue],
  }))
  const total = (issue: IssueAuPuits) => page.jours.reduce((n, j) => n + j[issue], 0)
  const parJour = page.jours.map(j => ISSUES_DU_PUITS.reduce((n, issue) => n + j[issue], 0))
  const parties = parJour.reduce((n, v) => n + v, 0)
  const closes = total('gagnee') + total('ensablee') + total('chat')
  const p = page.profondeur
  return (
    <>
      <section className="qg-jour" aria-labelledby="puits-parties">
        <div className="qg-section-tete">
          <h2 className="compte-groupe" id="puits-parties">
            Les parties
          </h2>
          <span className="muted small">les trente derniers jours ; la profondeur, de tout temps</span>
        </div>
        <ul className="qg-tuiles">
          <Chiffre nom="Joueurs" valeur={formatNumber(page.joueurs)} detail="profils qui ont commencé une partie" />
          <Chiffre nom="Parties" valeur={formatNumber(parties)} detail={`${pluriel(total('en-route'), 'en route', 'en route')} · ${pluriel(parJour.at(-1) ?? 0, 'aujourd’hui', 'aujourd’hui')}`} />
          <Chiffre nom="Résolues" valeur={formatNumber(total('gagnee'))} detail={closes > 0 ? `${partEcrite(total('gagnee'), closes)} des closes` : 'aucune close'} />
          <Chiffre nom="Ensablées" valeur={formatNumber(total('ensablee'))} detail="les essais épuisés" />
          <Chiffre nom="Langue au chat" valeur={formatNumber(total('chat'))} detail="la solution demandée" />
          <Chiffre
            nom="Le plus profond"
            valeur={p.descendus > 0 ? `${formatNumber(p.plusProfonde)}` : '–'}
            detail={p.descendus > 0 && p.mediane !== null ? `paliers · médiane ${formatNumber(p.mediane)} sur ${pluriel(p.descendus, 'descendu')}` : 'personne n’est encore descendu'}
          />
        </ul>
      </section>
      <section className="qg-carte qg-ecran" aria-labelledby="puits-par-jour">
        <div className="qg-carte-tete qg-carte-tete-pile">
          <h2 id="puits-par-jour">Jour par jour</h2>
          <span className="muted small">les parties, au jour où elles ont commencé, par ce qu’elles sont devenues</span>
        </div>
        {parties === 0 ? (
          <p className="muted small">Aucune partie ces trente jours.</p>
        ) : (
          <>
            <GrapheDuTemps
              etiquettes={page.jours.map(j => jourEnToutesLettres(j.jour))}
              axe={axeDesJours(page.jours.map(j => j.jour))}
              series={series}
              empile
              nomDuTotal="partie"
              resume={`Les parties du puits jour par jour, sur trente jours, par ce qu’elles sont devenues : ${formatNumber(parties)} en tout, ${formatNumber(parJour.at(-1) ?? 0)} aujourd’hui.`}
            />
            <div className="qg-legende">
              <ul>
                {[...series].reverse().map(s => (
                  <li key={s.cle}>
                    <i className={`qg-pastille-mode ${s.classe}`} aria-hidden="true" />
                    {s.nom} <b className="num">{formatNumber(s.valeurs.reduce((n, v) => n + v, 0))}</b>
                  </li>
                ))}
              </ul>
            </div>
            <p className="muted small">
              {espacesFines(
                'Ensablée : ses essais épuisés ; langue au chat : sa solution demandée — le joueur lit la même fin, le journal les distingue depuis le 29 novembre 2026. Laissée : la neuvième énigme commencée l’a fait oublier.',
              )}
            </p>
          </>
        )}
      </section>
    </>
  )
}

// ── La profondeur de tous ──────────────────────────────────────────────────

function LaProfondeur({ page }: { page: PuitsAuQg }) {
  const { tranches, profonds, descendus } = page.profondeur
  const plus = Math.max(1, ...tranches.map(t => t.joueurs))
  return (
    <div className="qg-deux qg-deux-haut">
      <section className="qg-carte" aria-labelledby="puits-tranches">
        <div className="qg-carte-tete qg-carte-tete-pile">
          <h2 id="puits-tranches">La profondeur de tous</h2>
          <span className="muted small">{descendus > 0 ? `${pluriel(descendus, 'joueur descendu', 'joueurs descendus')}, de tout temps, par palier atteint` : 'personne n’est encore descendu'}</span>
        </div>
        <ul className="qg-pistes">
          {tranches.map(t => (
            <li key={t.de} className="qg-piste-ligne">
              <span className="qg-piste-nom">{t.a === null ? `${formatNumber(t.de)} et plus` : `${formatNumber(t.de)} à ${formatNumber(t.a)}`}</span>
              <span className="qg-piste" aria-hidden="true">
                {t.joueurs > 0 && <i className="qg-joueurs" style={{ width: `${Math.max(2, (t.joueurs / plus) * 100)}%` }} />}
              </span>
              <b className="num">{formatNumber(t.joueurs)}</b>
            </li>
          ))}
        </ul>
        <p className="muted small">{espacesFines('Les tranches suivent les paliers qui ouvrent quelque chose : les fonds de carte et les thèmes du puits, Le Spéléologue, Dédale et Le Minotaure.')}</p>
      </section>
      <section className="qg-carte" aria-labelledby="puits-profonds">
        <div className="qg-carte-tete qg-carte-tete-pile">
          <h2 id="puits-profonds">Les plus profonds</h2>
          <span className="muted small">le prénom ouvre sa fiche</span>
        </div>
        {profonds.length === 0 ? (
          <p className="muted small">Personne n’est encore descendu.</p>
        ) : (
          <ol className="qg-liste qg-puits-profonds">
            {profonds.map(p => (
              <li key={p.id}>
                {/* Un rang s'écrit au féminin, comme une place (règle `css.md`) : « 1ʳᵉ ». */}
                <span className="qg-puits-rang num">{`${formatNumber(p.rang)}${p.rang === 1 ? 'ʳᵉ' : 'ᵉ'}`}</span>
                <span className="qg-puits-qui">
                  <PrenomDuJoueur id={p.id} nom={p.nom} />
                  <span className="muted small">{`@${p.login}${p.suspendu ? ' · suspendu' : ''}`}</span>
                </span>
                <b className="num">{`palier ${formatNumber(p.profondeur)}`}</b>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  )
}

// ── Ce qui se trie : un genre, une énigme écrite ───────────────────────────

type Sens = 'monte' | 'descend'
type CleDesComptes = 'parties' | 'gagnee' | 'ensablee' | 'chat' | 'etoiles' | 'reussite'

/** Une valeur de tri de ses comptes ; NaN : rien à juger — au bout dans les deux sens, comme le vide des questions. */
function valeurDesComptes(c: ComptesAuPuits, cle: CleDesComptes): number {
  if (cle === 'parties') return partiesDe(c)
  if (cle === 'etoiles') return etoilesMoyennes(c) ?? Number.NaN
  if (cle === 'reussite') {
    const r = reussiteAuPuits(c)
    return r ? r.resolues / r.sur : Number.NaN
  }
  return c[cle]
}

/** Compare deux valeurs, le vide au bout dans les deux sens. */
function comparerLesValeurs(x: number | string, y: number | string, sens: Sens): number {
  const videX = typeof x === 'number' && Number.isNaN(x)
  const videY = typeof y === 'number' && Number.isNaN(y)
  if (videX || videY) return videX === videY ? 0 : videX ? 1 : -1
  const c = typeof x === 'string' ? x.localeCompare(String(y), 'fr') : x - (y as number)
  return sens === 'monte' ? c : -c
}

/** Sa réussite écrite : « 3 sur 5 » sous vingt closes, en pour cent au-delà ; un tiret sans partie close. */
function ReussiteEcrite({ c }: { c: ComptesAuPuits }) {
  const r = reussiteAuPuits(c)
  if (!r) return <span className="muted">–</span>
  const pct = Math.round((r.resolues / r.sur) * 100)
  return (
    <span className="qg-part" title={`${pluriel(r.resolues, 'résolue')} sur ${pluriel(r.sur, 'partie close', 'parties closes')}`}>
      <span className="qg-part-piste" aria-hidden="true">
        <i style={{ width: `${pct}%` }} />
      </span>
      {partEcrite(r.resolues, r.sur)}
    </span>
  )
}

const EtoilesEcrites = ({ c }: { c: ComptesAuPuits }) => {
  const e = etoilesMoyennes(c)
  return e === null ? <span className="muted">–</span> : <>{etoilesEcrites(e)}</>
}

/** Ce qu'une ligne dit sous son nom, au téléphone : ce que ses colonnes cachées diraient. */
const ditDesComptes = (c: ComptesAuPuits) =>
  `${pluriel(partiesDe(c), 'partie')} · ${formatNumber(c.gagnee)} résolue${c.gagnee > 1 ? 's' : ''}, ${formatNumber(c.ensablee)} ensablée${c.ensablee > 1 ? 's' : ''}, ${formatNumber(c.chat)} au chat`

/** Ses pouces en deux nombres, « 👍 3 · 👎 1 » ; rien sans un pouce. */
const poucesEcrits = (p: PoucesAuQg) => (p.haut + p.bas > 0 ? `👍${INSECABLE}${formatNumber(p.haut)} · 👎${INSECABLE}${formatNumber(p.bas)}` : '')
/** Ce que la colonne des pouces dit à l'oreille. */
const poucesDits = (p: PoucesAuQg) => `${pluriel(p.haut, 'pouce levé', 'pouces levés')}, ${pluriel(p.bas, 'baissé', 'baissés')}`

/** La colonne des pouces : levés et baissés, un tiret sans un pouce. Ce qui déplaît se cherche en triant dessus. */
function PoucesDeLaLigne({ p }: { p: PoucesAuQg }) {
  if (p.haut + p.bas === 0) return <span className="muted">–</span>
  return (
    <span className="qg-puits-pouces" title={poucesDits(p)}>
      <span aria-hidden="true">{poucesEcrits(p)}</span>
      <span className="sr-only">{poucesDits(p)}</span>
    </span>
  )
}

/** La part des pouces levés, à trier ; NaN sans un pouce — au bout dans les deux sens. */
const valeurDesPouces = (p: PoucesAuQg) => partDesPoucesLeves(p) ?? Number.NaN

/** L'en-tête d'une colonne triable. */
function EnTete<C extends string>({ cle, nom, titre, nombre, detail, tri, trier }: { cle: C; nom: string; titre: string; nombre?: boolean; detail?: boolean; tri: { cle: C; sens: Sens }; trier: (c: C) => void }) {
  return (
    <th scope="col" className={(nombre ? 'qg-nombre' : '') + (detail ? ' qg-colonne-detail' : '')} aria-sort={tri.cle === cle ? (tri.sens === 'monte' ? 'ascending' : 'descending') : undefined}>
      <button type="button" className="qg-tri" title={titre} onClick={() => trier(cle)}>
        {nom}
        {tri.cle === cle && <Icon name={tri.sens === 'monte' ? 'arrow-up' : 'arrow-down'} />}
      </button>
    </th>
  )
}

/**
 * Le sens d'un premier toucher : les noms de A à Z, les comptes du plus grand au plus petit — la réussite et les pouces
 * du plus bas, où l'on cherche ce qui ne va pas.
 */
const premierSens = (cle: string): Sens => (cle === 'nom' || cle === 'titre' || cle === 'niveau' || cle === 'reussite' || cle === 'pouces' ? 'monte' : 'descend')

// ── Genre par genre ────────────────────────────────────────────────────────

type CleDuGenre = 'nom' | CleDesComptes | 'tirees' | 'atelier' | 'pouces'

const COLONNES_DU_GENRE: { cle: CleDuGenre; nom: string; titre: string; nombre?: boolean; detail?: boolean }[] = [
  { cle: 'nom', nom: 'Genre', titre: 'La catégorie de chaque partie' },
  // Au téléphone, ses parties se lisent sous son nom : deux colonnes chiffrées n'y tenaient pas à côté (80 px de trop).
  { cle: 'parties', nom: 'Parties', titre: 'Commencées ces trente jours', nombre: true, detail: true },
  { cle: 'gagnee', nom: 'Résolues', titre: 'Résolues', nombre: true, detail: true },
  { cle: 'ensablee', nom: 'Ensablées', titre: 'Leurs essais épuisés', nombre: true, detail: true },
  { cle: 'chat', nom: 'Chat', titre: 'Langue au chat', nombre: true, detail: true },
  { cle: 'etoiles', nom: 'Étoiles', titre: 'Les étoiles moyennes de ses résolues', nombre: true, detail: true },
  { cle: 'tirees', nom: 'Tirées', titre: 'Les parties d’une énigme inventée par le programme, sur toutes', nombre: true, detail: true },
  { cle: 'atelier', nom: 'Atelier', titre: 'Les parties jouées à l’atelier, sur toutes — les autres, une corde du puits', nombre: true, detail: true },
  { cle: 'pouces', nom: 'Pouces', titre: 'Les pouces levés et baissés de ses énigmes, écrites et inventées, de tout temps — triés, la part levée la plus basse d’abord', nombre: true, detail: true },
  { cle: 'reussite', nom: 'Réussite', titre: 'Ses résolues sur ses parties closes', nombre: true },
]

function valeurDuGenre(g: GenreAuQg, cle: CleDuGenre): number | string {
  if (cle === 'nom') return g.nom
  if (cle === 'pouces') return valeurDesPouces(g.pouces)
  if (cle === 'tirees') return partiesDe(g) > 0 ? g.tirees / partiesDe(g) : Number.NaN
  if (cle === 'atelier') return partiesDe(g) > 0 ? g.atelier / partiesDe(g) : Number.NaN
  return valeurDesComptes(g, cle)
}

/** Une part d'un genre : « 1 sur 2 », un tiret sans partie. */
const partDuGenre = (n: number, g: GenreAuQg) => (partiesDe(g) > 0 ? partEcrite(n, partiesDe(g)) : '–')

function GenreParGenre({ page }: { page: PuitsAuQg }) {
  const [tri, setTri] = useState<{ cle: CleDuGenre; sens: Sens }>({ cle: 'parties', sens: 'descend' })
  const tries = useMemo(
    () => [...page.genres].sort((a, b) => comparerLesValeurs(valeurDuGenre(a, tri.cle), valeurDuGenre(b, tri.cle), tri.sens) || partiesDe(b) - partiesDe(a) || a.nom.localeCompare(b.nom, 'fr')),
    [page.genres, tri],
  )
  const trier = (cle: CleDuGenre) => setTri(t => (t.cle === cle ? { cle, sens: t.sens === 'monte' ? 'descend' : 'monte' } : { cle, sens: premierSens(cle) }))
  const joues = page.genres.filter(g => partiesDe(g) > 0).length
  return (
    <section className="qg-carte" aria-labelledby="puits-genres">
      <div className="qg-carte-tete qg-carte-tete-pile">
        <h2 id="puits-genres">Genre par genre</h2>
        <span className="muted small">{`les trente derniers jours · ${pluriel(page.genres.length, 'genre')}, ${formatNumber(joues)} joué${joues > 1 ? 's' : ''}`}</span>
      </div>
      <div className="qg-outils">
        <CopierLeTableau nom="les genres du puits" />
      </div>
      <div className="qg-table-cadre">
        <table className="qg-table qg-jouees-table qg-puits-table">
          <caption className="sr-only">{`Les genres du puits sur trente jours, triés par ${COLONNES_DU_GENRE.find(c => c.cle === tri.cle)?.nom.toLowerCase()}`}</caption>
          <thead>
            <tr>
              {COLONNES_DU_GENRE.map(c => (
                <EnTete key={c.cle} {...c} tri={tri} trier={trier} />
              ))}
            </tr>
          </thead>
          <tbody>
            {tries.map(g => (
              <LignesDUnGenre key={g.moule} g={g} />
            ))}
          </tbody>
        </table>
      </div>
      <p className="muted small">
        {espacesFines(
          'Tirées : les parties d’une énigme que le programme invente, sur toutes celles du genre — les autres, d’une énigme écrite. Atelier : les parties jouées à l’atelier, ou finies d’un palier quitté — les autres, une corde de son palier. Les devinettes, toutes écrites, se détaillent par famille. Pouces : de tout temps, une voix par joueur et par énigme écrite, par genre pour les inventées — dites à part sous le nom, pour juger le programme qui les invente.',
        )}
      </p>
    </section>
  )
}

function LignesDUnGenre({ g }: { g: GenreAuQg }) {
  return (
    <>
      <tr>
        <th scope="row">
          <span className="qg-jouee">
            <span className="qg-jouee-texte">{g.nom}</span>
            <span className="qg-jouee-sous">
              {`${ditDesComptes(g)}${g.tirees > 0 ? ` · ${formatNumber(g.tirees)} tirée${g.tirees > 1 ? 's' : ''}` : ''}${poucesEcrits(g.pouces) && ` · ${poucesEcrits(g.pouces)}`}${g.tire && poucesEcrits(g.poucesDesInventees) ? ` (inventées : ${poucesEcrits(g.poucesDesInventees)})` : ''}`}
            </span>
          </span>
        </th>
        <td className="qg-nombre qg-colonne-detail">{formatNumber(partiesDe(g))}</td>
        <td className="qg-nombre qg-colonne-detail">{formatNumber(g.gagnee)}</td>
        <td className="qg-nombre qg-colonne-detail">{formatNumber(g.ensablee)}</td>
        <td className="qg-nombre qg-colonne-detail">{formatNumber(g.chat)}</td>
        <td className="qg-nombre qg-colonne-detail">
          <EtoilesEcrites c={g} />
        </td>
        <td className="qg-nombre qg-colonne-detail">{g.tire ? partDuGenre(g.tirees, g) : <span className="muted" title="Toutes ses énigmes sont écrites">écrites</span>}</td>
        <td className="qg-nombre qg-colonne-detail">{partDuGenre(g.atelier, g)}</td>
        <td className="qg-nombre qg-colonne-detail">
          <PoucesDeLaLigne p={g.pouces} />
        </td>
        <td className="qg-nombre">
          <ReussiteEcrite c={g} />
        </td>
      </tr>
      {g.familles?.map(f => (
        <tr key={f.cle} className="qg-puits-famille">
          <th scope="row">
            <span className="qg-jouee">
              <span className="qg-jouee-texte">{f.nom}</span>
              <span className="qg-jouee-sous">{ditDesComptes(f)}</span>
            </span>
          </th>
          <td className="qg-nombre qg-colonne-detail">{formatNumber(partiesDe(f))}</td>
          <td className="qg-nombre qg-colonne-detail">{formatNumber(f.gagnee)}</td>
          <td className="qg-nombre qg-colonne-detail">{formatNumber(f.ensablee)}</td>
          <td className="qg-nombre qg-colonne-detail">{formatNumber(f.chat)}</td>
          <td className="qg-nombre qg-colonne-detail">
            <EtoilesEcrites c={f} />
          </td>
          <td className="qg-colonne-detail" />
          <td className="qg-colonne-detail" />
          <td className="qg-colonne-detail" />
          <td className="qg-nombre">
            <ReussiteEcrite c={f} />
          </td>
        </tr>
      ))}
    </>
  )
}

// ── Énigme écrite par énigme écrite ────────────────────────────────────────

type CleDeLEcrite = 'titre' | 'niveau' | CleDesComptes | 'pouces'

const COLONNES_DE_L_ECRITE: { cle: CleDeLEcrite; nom: string; titre: string; nombre?: boolean; detail?: boolean }[] = [
  { cle: 'titre', nom: 'Énigme', titre: 'Son titre, tel que la corde le dit' },
  { cle: 'niveau', nom: 'Niv.', titre: 'Son niveau, de 1 à 5', nombre: true, detail: true },
  { cle: 'parties', nom: 'Parties', titre: 'De tout temps', nombre: true, detail: true },
  { cle: 'gagnee', nom: 'Résolues', titre: 'Résolues', nombre: true, detail: true },
  { cle: 'ensablee', nom: 'Ensablées', titre: 'Leurs essais épuisés', nombre: true, detail: true },
  { cle: 'chat', nom: 'Chat', titre: 'Langue au chat', nombre: true, detail: true },
  { cle: 'etoiles', nom: 'Étoiles', titre: 'Les étoiles moyennes de ses résolues', nombre: true, detail: true },
  { cle: 'pouces', nom: 'Pouces', titre: 'Ses pouces levés et baissés, de tout temps — triés, la part levée la plus basse d’abord', nombre: true, detail: true },
  { cle: 'reussite', nom: 'Réussite', titre: 'Ses résolues sur ses parties closes', nombre: true },
]

/** L'ordre, au téléphone, où la table ne montre que deux colonnes : celui des colonnes qu'on y cherche. */
const ORDRES_DE_L_ECRITE: { cle: CleDeLEcrite; sens: Sens; nom: string }[] = [
  // Courts : en 360 de large, « La réussite la plus basse d'abord » se coupait dans son menu.
  { cle: 'parties', sens: 'descend', nom: 'Les plus jouées' },
  { cle: 'reussite', sens: 'monte', nom: 'Réussite la plus basse' },
  { cle: 'chat', sens: 'descend', nom: 'Le plus au chat' },
  { cle: 'ensablee', sens: 'descend', nom: 'Les plus ensablées' },
  { cle: 'etoiles', sens: 'monte', nom: 'Étoiles les plus basses' },
  { cle: 'pouces', sens: 'monte', nom: 'Les moins aimées' },
  { cle: 'titre', sens: 'monte', nom: 'Par titre' },
]

/** Combien de lignes la table montre à la fois : plus de cinq cents énigmes écrites ne se dessinent pas d'un coup. */
const ECRITES_PAR_PAGE = 50

/** Un mot, cherché sans casse ni accents. */
const cherchable = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')

function valeurDeLEcrite(e: EcriteAuQg, cle: CleDeLEcrite): number | string {
  if (cle === 'titre') return e.titre
  if (cle === 'niveau') return e.niveau
  if (cle === 'pouces') return valeurDesPouces(e.pouces)
  return valeurDesComptes(e, cle)
}

function EcriteParEcrite({ page }: { page: PuitsAuQg }) {
  const [tri, setTri] = useState<{ cle: CleDeLEcrite; sens: Sens }>({ cle: 'parties', sens: 'descend' })
  // Un genre, ou une famille d'un genre : « devinette » ou « devinette/charade ».
  const [genre, setGenre] = useState('')
  const [saisie, setSaisie] = useState('')
  const [montrees, setMontrees] = useState(ECRITES_PAR_PAGE)
  const nomDuGenre = useMemo(() => new Map(page.genres.map(g => [g.moule, g.nom])), [page.genres])
  const nomDeLaFamille = useMemo(() => new Map<string, string>(page.genres.flatMap(g => (g.familles ?? []).map((f): [string, string] => [`${g.moule}/${f.cle}`, f.nom]))), [page.genres])
  const [moule, famille] = genre.split('/')
  const mot = cherchable(saisie.trim())
  const retenues = useMemo(
    () =>
      page.ecrites
        .filter(e => (!moule || e.moule === moule) && (!famille || e.famille === famille) && (!mot || cherchable(e.titre).includes(mot)))
        // À égalité, les plus jouées d'abord : « 0 sur 5 » dit plus qu'un « 0 sur 1 ».
        .sort((a, b) => comparerLesValeurs(valeurDeLEcrite(a, tri.cle), valeurDeLEcrite(b, tri.cle), tri.sens) || partiesDe(b) - partiesDe(a) || a.n - b.n),
    [page.ecrites, moule, famille, mot, tri],
  )
  const choisir = (f: () => void) => {
    f()
    setMontrees(ECRITES_PAR_PAGE)
  }
  const trier = (cle: CleDeLEcrite) => choisir(() => setTri(t => (t.cle === cle ? { cle, sens: t.sens === 'monte' ? 'descend' : 'monte' } : { cle, sens: premierSens(cle) })))
  // Les genres qui ont des énigmes écrites, et leurs familles : les blocs et les dessins, tous inventés, n'en ont aucune.
  const options = page.genres.flatMap(g => {
    const siennes = page.ecrites.filter(e => e.moule === g.moule)
    if (!siennes.length) return []
    return [
      { valeur: g.moule, nom: `${g.nom} (${formatNumber(siennes.length)})` },
      ...(g.familles ?? []).map(f => ({ valeur: `${g.moule}/${f.cle}`, nom: `${g.nom} · ${f.nom} (${formatNumber(siennes.filter(e => e.famille === f.cle).length)})` })),
    ]
  })
  const jouees = page.ecrites.filter(e => partiesDe(e) > 0).length
  const valeurDuTri = `${tri.cle}:${tri.sens}`
  return (
    <section className="qg-carte" aria-labelledby="puits-ecrites">
      <div className="qg-carte-tete qg-carte-tete-pile">
        <h2 id="puits-ecrites">Énigme écrite par énigme écrite</h2>
        <span className="muted small">{`de tout temps · ${pluriel(page.ecrites.length, 'énigme écrite', 'énigmes écrites')}, ${formatNumber(jouees)} déjà jouée${jouees > 1 ? 's' : ''}`}</span>
      </div>
      <div className="qg-outils">
        <label className="qg-filtre">
          <Icon name="search" />
          <span className="sr-only">Chercher une énigme par son titre</span>
          <input type="search" value={saisie} placeholder="Un mot du titre…" onChange={ev => choisir(() => setSaisie(ev.target.value))} />
        </label>
        <label className="qg-puits-genre">
          <span className="muted small">Genre</span>
          <select className="input" value={genre} onChange={ev => choisir(() => setGenre(ev.target.value))}>
            <option value="">{`Tous les genres (${formatNumber(page.ecrites.length)})`}</option>
            {options.map(o => (
              <option key={o.valeur} value={o.valeur}>
                {o.nom}
              </option>
            ))}
          </select>
        </label>
        {/* Au téléphone, la table ne montre que deux colonnes : l'ordre se choisit ici. */}
        <label className="qg-jouees-trier">
          <span className="muted small">Trier</span>
          <select
            className="input"
            value={valeurDuTri}
            onChange={ev => {
              const [cle, sens] = ev.target.value.split(':') as [CleDeLEcrite, Sens]
              choisir(() => setTri({ cle, sens }))
            }}
          >
            {ORDRES_DE_L_ECRITE.map(o => (
              <option key={`${o.cle}:${o.sens}`} value={`${o.cle}:${o.sens}`}>
                {o.nom}
              </option>
            ))}
            {!ORDRES_DE_L_ECRITE.some(o => o.cle === tri.cle && o.sens === tri.sens) && <option value={valeurDuTri}>{`${COLONNES_DE_L_ECRITE.find(c => c.cle === tri.cle)?.nom}, ${tri.sens === 'monte' ? 'croissant' : 'décroissant'}`}</option>}
          </select>
        </label>
        {retenues.length > 0 && <CopierLeTableau nom="ces énigmes écrites du puits" />}
      </div>
      {retenues.length === 0 ? (
        <p className="muted small">Aucune énigme écrite ne correspond.</p>
      ) : (
        <div className="qg-table-cadre">
          <table className="qg-table qg-jouees-table qg-puits-table">
            <caption className="sr-only">{`Les énigmes écrites du puits${genre ? `, ${nomDeLaFamille.get(genre) ?? nomDuGenre.get(genre) ?? ''}` : ''}, triées par ${COLONNES_DE_L_ECRITE.find(c => c.cle === tri.cle)?.nom.toLowerCase()} — ${formatNumber(Math.min(montrees, retenues.length))} sur ${formatNumber(retenues.length)}`}</caption>
            <thead>
              <tr>
                {COLONNES_DE_L_ECRITE.map(c => (
                  <EnTete key={c.cle} {...c} tri={tri} trier={trier} />
                ))}
              </tr>
            </thead>
            <tbody>
              {retenues.slice(0, montrees).map(e => (
                <tr key={e.n}>
                  <th scope="row">
                    <span className="qg-jouee">
                      <span className="qg-jouee-texte">{espacesFines(e.titre)}</span>
                      <span className="qg-jouee-sous">
                        {`${nomDuGenre.get(e.moule) ?? e.moule}${e.famille ? ` · ${nomDeLaFamille.get(`${e.moule}/${e.famille}`) ?? e.famille}` : ''} · niveau ${e.niveau} · ${ditDesComptes(e)}${poucesEcrits(e.pouces) && ` · ${poucesEcrits(e.pouces)}`}`}
                      </span>
                    </span>
                  </th>
                  <td className="qg-nombre qg-colonne-detail">{formatNumber(e.niveau)}</td>
                  <td className="qg-nombre qg-colonne-detail">{formatNumber(partiesDe(e))}</td>
                  <td className="qg-nombre qg-colonne-detail">{formatNumber(e.gagnee)}</td>
                  <td className="qg-nombre qg-colonne-detail">{formatNumber(e.ensablee)}</td>
                  <td className="qg-nombre qg-colonne-detail">{formatNumber(e.chat)}</td>
                  <td className="qg-nombre qg-colonne-detail">
                    <EtoilesEcrites c={e} />
                  </td>
                  <td className="qg-nombre qg-colonne-detail">
                    <PoucesDeLaLigne p={e.pouces} />
                  </td>
                  <td className="qg-nombre">
                    <ReussiteEcrite c={e} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {retenues.length > montrees && (
        <div className="qg-jouees-pages">
          <span className="muted small" aria-live="polite">{`${formatNumber(montrees)} sur ${formatNumber(retenues.length)}`}</span>
          <button type="button" className="salon-geste" onClick={() => setMontrees(n => n + ECRITES_PAR_PAGE)}>
            {`Montrer les ${formatNumber(Math.min(ECRITES_PAR_PAGE, retenues.length - montrees))} suivantes`}
            <Icon name="chevron-down" />
          </button>
        </div>
      )}
      <p className="muted small">
        {espacesFines(
          'La réussite : ses résolues sur ses parties closes — résolues, ensablées, ou la langue au chat ; une partie en route ou laissée n’y compte pas. Une énigme que personne ne résout, ou que beaucoup abandonnent, se repère en triant sur la réussite ou la langue au chat ; une qui déplaît, sur ses pouces. Son titre seul : jamais sa solution.',
        )}
      </p>
    </section>
  )
}
