import { useEffect, useState } from 'react'
import { api, motifDe } from '../api'
import { confirmDialog } from './Dialog'
import { Icon } from './Icon'
import { ChampNombre } from './ChampNombre'
import { showToast } from '../state'
import { espacesFines } from '../format'
import { formatNumber } from '../../../shared/typographie'
import { sujetParCle } from '../../../shared/sujets'
import { jourAvant, jourEnToutesLettres } from '../../../shared/jour'
import {
  ANNEAUX,
  ASSAUTS_PAR_JOUR,
  ASSAUTS_POUR_AVOIR_AIDE,
  BASE,
  JOUR_DU_REGLAGE,
  JOURS_D_UNE_SAISON_MAX,
  MARGE_DU_REGLAGE,
  NOM_DE_L_ANNEAU,
  PRIX_D_UN_ASSAUT,
  TERRITOIRES,
  VAISSEAU,
  territoire,
  voisinsDe,
  type Anneau,
  type BatailleAuQg,
  type LectureDeLaSaison,
  type PageDeLInvasionAuQg,
  type SaisonAuQg,
} from '../../../shared/invasion'

/** Les terres de la carte, sans le vaisseau-mère. */
const TERRES = TERRITOIRES.filter(x => x.cle !== VAISSEAU).length
/** L'emprise d'un anneau se règle de 10 à 100 000 : de quoi tenir une saison à dix joueurs comme à mille. */
const EMPRISE_MIN = 10
const EMPRISE_MAX = 100_000

/** Le formulaire vide — la saison de Noël proposée en seize jours —, ou celui d'une saison qu'on reprend. */
function depuis(s: SaisonAuQg | null, page: PageDeLInvasionAuQg | null) {
  return {
    id: s?.id ?? null,
    jour: s?.jour ?? '',
    jours: s?.jours ?? 16,
    emprise: { ...(page?.empriseDOffice ?? {}), ...(s?.emprise ?? {}) } as Record<Anneau, number>,
    // Commencée, seuls les anneaux que le front n'a pas atteints se règlent encore.
    enCours: s?.etat === 'en-cours',
    // Lancée à l'instant plutôt qu'à minuit : pour l'essayer, en préproduction, sans attendre demain.
    maintenant: false,
    // La bataille d'ouverture : son thème (vide : pas de bataille le premier jour) et, s'il le veut, un voisin de la France.
    ouverture: s?.ouverture?.sujet ?? '',
    ouvertureLieu: s?.ouverture?.territoire ?? '',
    // Commencée, elle est jouée : elle ne bouge plus.
    commencee: s?.etat === 'en-cours',
  }
}

const nomDuSujet = (cle: string) => sujetParCle(cle)?.nom ?? cle
const ISSUE: Record<BatailleAuQg['issue'], string> = { 'en-cours': 'en cours', gagnee: 'gagnée', tenue: 'tenue par les Amnésiens', 'sans-lieu': 'sans lieu, aucun front' }

/** Une bataille de la saison en une ligne : son jour, son thème, son Général et ses voix, son lieu, sa jauge, son issue. */
function ligneDeBataille(b: BatailleAuQg): string {
  // Sans Général ni voix : tirée au sort, ou l'ouverture choisie au QG — la vue le dit (`tiree`), jamais deviné ici.
  const qui = b.general ? `Général ${b.general}, ${b.voix} voix` : b.voix > 0 ? `${b.voix} voix` : b.tiree ? 'tirée au sort' : 'l’ouverture'
  const ou = b.territoire ? territoire(b.territoire)?.court ?? b.territoire : '—'
  return `${jourEnToutesLettres(b.jour, true)} · ${nomDuSujet(b.sujet)} (${qui}) · ${ou} · ${b.justes}/${b.objectif}, ${b.resistants} charge${b.resistants > 1 ? 's' : ''} · ${ISSUE[b.issue]}`
}

const ETAT: Record<SaisonAuQg['etat'], string> = { 'a-venir': 'À venir', 'en-cours': 'En cours', close: 'Close' }

const NOM_DU_PALIER: Record<LectureDeLaSaison['paliers'][number]['objet'], string> = { fond: 'le fond (7)', theme: 'le thème (13)', compagnon: 'le compagnon (19)', avatar: 'le vaisseau' }
const POURQUOI: Record<NonNullable<LectureDeLaSaison['pourquoi']>, string> = {
  'trop-tot': `Trop tôt pour juger : un réglage se propose à partir du jour ${JOUR_DU_REGLAGE}.`,
  'dans-la-marge': `Le rythme tient : à moins de ${Math.round(MARGE_DU_REGLAGE * 100)} % de celui d’une saison qui tient sa mesure, rien à régler.`,
  'rien-a-regler': 'Plus rien à régler pour le compagnon : le front a atteint ses anneaux.',
  'deja-regle': 'Déjà réglé : les anneaux que le front n’a pas atteints sont à l’emprise que ce rythme demande.',
}

/**
 * Où en est la saison en cours, et le réglage du troisième jour (le souhait du propriétaire, le 13 décembre 2026 :
 * « un réglage prêt pour le troisième jour […] si la carte avance trop lentement ») : la reprise par jour, chaque palier
 * du butin projeté à ce rythme — une fourchette honnête, pas une promesse —, et le facteur proposé. Rien ne change tout
 * seul : « Préparer ce réglage » ouvre « Régler » avec les valeurs proposées, l'administrateur confirme.
 */
function LectureDuQg({ l, onPreparer }: { l: LectureDeLaSaison; onPreparer: () => void }) {
  const fr = (n: number) => String(n).replace('.', ',')
  return (
    <div className="inv-qg-lecture small">
      <span>{espacesFines(`Jour ${l.jour} sur ${l.sur} · ${formatNumber(l.reprise)} d’emprise reprise, ${formatNumber(l.parJour)} par jour`)}</span>
      <span className="muted">
        {espacesFines(
          `À ce rythme : ${l.paliers.map(p => `${NOM_DU_PALIER[p.objet]} ${p.atteint ? `tombé le jour ${p.jour}` : p.jour === null ? 'après la fin' : `vers le jour ${p.jour}`}`).join(' · ')}`,
        )}
      </span>
      {l.proposition ? (
        <span>
          {/* Les valeurs, pas un facteur seul : il se compte de l'emprise d'office, et l'emprise du jour peut déjà s'en écarter. */}
          {espacesFines(
            `Réglage proposé — ${l.proposition.sens === 'alleger' ? 'la carte traîne' : 'la carte file'} : ${l.proposition.anneaux.length > 1 ? 'les anneaux' : 'l’anneau'} ${l.proposition.anneaux.join(', ')} à ${l.proposition.anneaux.map(a => formatNumber(l.proposition!.emprise[a])).join(' / ')} d’emprise (× ${fr(l.proposition.facteur)} l’emprise d’office). `,
          )}
          <button type="button" className="salon-geste" onClick={onPreparer}>
            <Icon name="edit" />
            Préparer ce réglage
          </button>
        </span>
      ) : (
        l.pourquoi && <span className="muted">{espacesFines(POURQUOI[l.pourquoi])}</span>
      )}
    </div>
  )
}

/**
 * L'Invasion au QG (`/admin#invasion`, sous « Animer ») — programmer une
 * saison : son premier jour, sa durée, l'emprise de chaque anneau (d'office
 * celle du calibrage) ; puis la suivre : territoires libérés, résistants,
 * assauts. Une saison à venir se modifie ou se retire ; commencée, seule
 * l'emprise des anneaux que le front n'a pas encore atteints se règle
 * encore, et « Arrêter » la ferme à l'instant. « Commencer maintenant » la
 * lance sans attendre minuit — pour l'essayer en préproduction (le
 * propriétaire, le 6 décembre 2026). Chaque geste va au journal, sous la
 * campagne.
 */
export function QgInvasion() {
  const [page, setPage] = useState<PageDeLInvasionAuQg | null>(null)
  const [error, setError] = useState('')
  const [form, setForm] = useState(() => depuis(null, null))
  const [occupe, setOccupe] = useState<string | null>(null)

  useEffect(() => {
    api.admin.invasion().then(
      p => {
        setPage(p)
        setError('')
        setForm(depuis(null, p))
      },
      e => setError(motifDe(e)),
    )
  }, [])

  if (error) return <p className="error">{error}</p>
  if (!page) return <p className="serif-note">Chargement…</p>

  const demain = jourAvant(page.aujourdhui, -1)
  const deSuite = form.maintenant && !form.enCours
  const prete =
    /^\d{4}-\d{2}-\d{2}$/.test(form.jour) && (form.enCours || (deSuite ? form.jour === page.aujourdhui : form.jour >= demain)) && form.jours >= 1 && form.jours <= JOURS_D_UNE_SAISON_MAX
  const dernierJour = prete ? jourAvant(form.jour, -(form.jours - 1)) : null

  const programmer = async () => {
    if (occupe || !prete) return
    const ok = await confirmDialog({
      title: deSuite ? 'Lancer la saison maintenant ?' : form.id ? 'Enregistrer cette saison ?' : 'Programmer cette saison ?',
      message: espacesFines(
        deSuite
          ? `Elle commence à l’instant, pour tous les profils de ce serveur, et finit le ${jourEnToutesLettres(dernierJour!)} à minuit. Une fois commencée, elle ne se retire plus : « Arrêter » la ferme.`
          : `Du ${jourEnToutesLettres(form.jour)} au ${jourEnToutesLettres(dernierJour!)}, ${form.jours} jour${form.jours > 1 ? 's' : ''} : chaque profil mènera ${ASSAUTS_PAR_JOUR} assauts par jour — un de plus ses trois missions du jour faites, d’autres à ${PRIX_D_UN_ASSAUT} confettis —, et l’épingle de l’Invasion paraîtra sur son accueil.`,
      ),
      confirmLabel: deSuite ? 'Lancer' : form.id ? 'Enregistrer' : 'Programmer',
    })
    if (!ok) return
    setOccupe('programmer')
    try {
      const p = await api.admin.programmerLInvasion({
        ...(form.id ? { id: form.id } : {}),
        jour: form.jour,
        jours: form.jours,
        emprise: form.emprise,
        ...(!form.commencee && { ouverture: form.ouverture ? { sujet: form.ouverture, territoire: form.ouvertureLieu || null } : null }),
        ...(deSuite && { maintenant: true }),
      })
      setPage(p)
      setForm(depuis(null, p))
      showToast({ kind: 'info', message: deSuite ? 'Saison lancée' : form.id ? 'Saison enregistrée' : 'Saison programmée' })
    } catch (e) {
      showToast({ kind: 'error', message: motifDe(e) })
    } finally {
      setOccupe(null)
    }
  }

  const retirer = async (s: SaisonAuQg) => {
    if (occupe) return
    const ok = await confirmDialog({
      title: 'Retirer cette saison ?',
      message: espacesFines(`L’Invasion du ${jourEnToutesLettres(s.jour)} n’aura pas lieu.`),
      confirmLabel: 'Retirer',
    })
    if (!ok) return
    setOccupe(s.id)
    try {
      const p = await api.admin.retirerLaSaison(s.id)
      setPage(p)
      if (form.id === s.id) setForm(depuis(null, p))
      showToast({ kind: 'info', message: 'Saison retirée' })
    } catch (e) {
      showToast({ kind: 'error', message: motifDe(e) })
    } finally {
      setOccupe(null)
    }
  }

  const arreter = async (s: SaisonAuQg) => {
    if (occupe) return
    const ok = await confirmDialog({
      title: 'Arrêter cette saison ?',
      message: espacesFines(
        `Elle se ferme tout de suite, pour tous : les assauts s’arrêtent, la carte se fige où elle en est et sa plaque s’écrit — ${s.liberes} territoire${s.liberes > 1 ? 's' : ''} libéré${s.liberes > 1 ? 's' : ''}. Le butin déjà gagné reste. Rien ne la rouvre.`,
      ),
      confirmLabel: 'Arrêter',
    })
    if (!ok) return
    setOccupe(s.id)
    try {
      const p = await api.admin.arreterLaSaison(s.id)
      setPage(p)
      if (form.id === s.id) setForm(depuis(null, p))
      showToast({ kind: 'info', message: 'Saison arrêtée' })
    } catch (e) {
      showToast({ kind: 'error', message: motifDe(e) })
    } finally {
      setOccupe(null)
    }
  }

  const reprendre = (s: SaisonAuQg, emprise?: Record<Anneau, number>) => {
    // Le réglage proposé arrive écrit dans le formulaire ; rien ne part avant « Régler ».
    setForm({ ...depuis(s, page), ...(emprise && { emprise: { ...emprise } }) })
    document.getElementById('invasion-saison')?.scrollIntoView({ block: 'start' })
  }

  return (
    <>
      <p className="muted small">
        {espacesFines(
          `Tout le serveur contre les Amnésiens, sur une carte du monde : chaque bonne réponse d’un assaut retire de leur emprise au territoire attaqué, et un territoire repris ouvre ses voisins, de plus en plus durs. ${ASSAUTS_PAR_JOUR} assauts par jour et par profil, un de renfort ses trois missions du jour faites, d’autres achetés ${PRIX_D_UN_ASSAUT} confettis pièce — ceux-là, l’emprise d’office ne les compte pas ; ${ASSAUTS_POUR_AVOIR_AIDE} dans la saison donnent droit au butin atteint — le fond, le thème, le compagnon, l’avatar. L’emprise d’un anneau dit combien de bonnes réponses il faut pour reprendre chacun de ses territoires.`,
        )}
      </p>

      <section className="qg-carte inv-qg" aria-labelledby="invasion-saison">
        <div className="qg-carte-tete">
          <h2 id="invasion-saison">{form.id ? 'Régler la saison' : 'Une saison'}</h2>
          {form.id && (
            <button type="button" className="salon-geste" onClick={() => setForm(depuis(null, page))}>
              <Icon name="x" />
              Abandonner la modification
            </button>
          )}
        </div>

        <label className="label" htmlFor="invasion-jour">
          Le premier jour
        </label>
        <input
          id="invasion-jour"
          className="input"
          type="date"
          min={demain}
          value={form.jour}
          disabled={form.enCours || deSuite}
          onChange={e => setForm(f => ({ ...f, jour: e.target.value }))}
        />
        {!form.enCours && (
          <label className="inv-qg-maintenant">
            <input
              type="checkbox"
              checked={form.maintenant}
              onChange={e => setForm(f => ({ ...f, maintenant: e.target.checked, jour: e.target.checked ? page.aujourdhui : f.jour === page.aujourdhui ? '' : f.jour }))}
            />
            <span>
              <b>Commencer maintenant</b>
              <span className="muted small">{espacesFines('À l’instant plutôt qu’à minuit : pour l’essayer en préproduction sans attendre demain.')}</span>
            </span>
          </label>
        )}
        <label className="label" htmlFor="invasion-jours">
          Sa durée, en jours
        </label>
        <ChampNombre
          id="invasion-jours"
          valeur={form.jours}
          min={1}
          max={JOURS_D_UNE_SAISON_MAX}
          disabled={form.enCours}
          onValeur={n => setForm(f => ({ ...f, jours: n }))}
        />
        {form.jour && (
          <p className="muted small">
            {espacesFines(
              !form.enCours && !deSuite && form.jour < demain
                ? 'Une saison commence au plus tôt demain — ou coche « Commencer maintenant ».'
                : dernierJour
                  ? `${deSuite ? 'De maintenant' : `Du ${jourEnToutesLettres(form.jour)} à minuit`} au ${jourEnToutesLettres(dernierJour)} à minuit, à l’heure de Paris.`
                  : '',
            )}
          </p>
        )}

        <span className="label" id="invasion-emprise">
          L’emprise de chaque anneau
        </span>
        <p className="muted small">
          {espacesFines(
            `Par territoire. Une bonne réponse en retire 1 si elle est facile, 2 moyenne, 3 difficile, 5 experte ; un assaut réussi, 5 de plus. D’office : ${ANNEAUX.map(a => formatNumber(page.empriseDOffice[a])).join(', ')}.`,
          )}
        </p>
        <div className="inv-qg-anneaux" role="group" aria-labelledby="invasion-emprise">
          {ANNEAUX.map(a => (
            <label key={a} className="inv-qg-anneau">
              <span className="small">{`Anneau ${a} · ${NOM_DE_L_ANNEAU[a]}`}</span>
              <ChampNombre
                valeur={form.emprise[a] ?? page.empriseDOffice[a]}
                min={EMPRISE_MIN}
                max={EMPRISE_MAX}
                onValeur={n => setForm(f => ({ ...f, emprise: { ...f.emprise, [a]: n } }))}
              />
            </label>
          ))}
        </div>

        <label className="label" htmlFor="invasion-ouverture">
          La bataille d’ouverture
        </label>
        <p className="muted small">
          {espacesFines(
            'Le premier jour, personne n’a pu voter la veille : son thème se choisit ici. Laissée vide, pas de bataille ce jour-là. Ensuite, chaque jour, les résistants votent celle du lendemain — sans une voix, elle est tirée au sort, sans Général —, et un thème ne sert qu’une fois par saison. Le jour d’une bataille, chacun y mène sa charge, une fois, hors de ses assauts : seules les charges la font.',
          )}
        </p>
        <select
          id="invasion-ouverture"
          className="input"
          value={form.ouverture}
          disabled={form.commencee}
          onChange={e => setForm(f => ({ ...f, ouverture: e.target.value }))}
        >
          <option value="">Pas de bataille le premier jour</option>
          {page.sujetsDeBataille.map(c => (
            <option key={c} value={c}>
              {nomDuSujet(c)}
            </option>
          ))}
        </select>
        {form.ouverture && (
          <select
            className="input"
            aria-label="Le lieu de la bataille d’ouverture"
            value={form.ouvertureLieu}
            disabled={form.commencee}
            onChange={e => setForm(f => ({ ...f, ouvertureLieu: e.target.value }))}
          >
            <option value="">Le lieu fixé à minuit, comme les autres</option>
            {voisinsDe(BASE.cle).map(c => (
              <option key={c} value={c}>
                {territoire(c)?.nom ?? c}
              </option>
            ))}
          </select>
        )}

        <div className="admin-gestes maintenance-gestes">
          <button type="button" className="salon-geste admin-geste-oui" aria-disabled={!prete || occupe !== null || undefined} onClick={() => void programmer()}>
            <Icon name="shield" />
            {occupe === 'programmer' ? '…' : deSuite ? 'Lancer maintenant' : form.id ? 'Enregistrer' : 'Programmer'}
          </button>
        </div>
      </section>

      {page.saisons.length > 0 && (
        <section className="qg-carte" aria-labelledby="invasion-saisons">
          <div className="qg-carte-tete">
            <h2 id="invasion-saisons">Les saisons</h2>
            <span className="etiquette num">{page.saisons.length}</span>
          </div>
          <ul className="qg-liste maintenance-gestes">
            {[...page.saisons].reverse().map(s => {
              const fin = jourAvant(s.jour, -(s.jours - 1))
              const loin = s.plaque?.vaisseauTombe ? 'le vaisseau-mère est tombé' : s.plaque?.dernier ? `jusqu’à ${territoire(s.plaque.dernier)?.court ?? s.plaque.dernier}` : null
              return (
                <li key={s.id} className={'annonce-faite' + (s.etat === 'close' ? ' annonce-faite-tue' : '')}>
                  <span className="annonce-faite-texte">
                    <b>{espacesFines(`Du ${jourEnToutesLettres(s.jour)} au ${jourEnToutesLettres(fin)}`)}</b>
                    <span className="muted small">{espacesFines(`${s.jours} jour${s.jours > 1 ? 's' : ''} · emprise ${ANNEAUX.map(a => formatNumber(s.emprise[a])).join(' / ')}`)}</span>
                    {s.etat !== 'a-venir' && (
                      <span className="small">
                        {espacesFines(
                          `${s.liberes} territoire${s.liberes > 1 ? 's' : ''} libéré${s.liberes > 1 ? 's' : ''} sur ${TERRES} · ${formatNumber(s.resistants)} résistant${s.resistants > 1 ? 's' : ''} · ${formatNumber(s.assauts)} assaut${s.assauts > 1 ? 's' : ''}${loin ? ` · ${loin}` : ''}`,
                        )}
                      </span>
                    )}
                    {s.etat === 'a-venir' && s.ouverture && (
                      <span className="small">{espacesFines(`Bataille d’ouverture : ${nomDuSujet(s.ouverture.sujet)}${s.ouverture.territoire ? `, ${territoire(s.ouverture.territoire)?.nom ?? s.ouverture.territoire}` : ''}`)}</span>
                    )}
                    {s.lecture && <LectureDuQg l={s.lecture} onPreparer={() => reprendre(s, s.lecture!.proposition!.emprise)} />}
                    {s.batailles.length > 0 && (
                      <details className="inv-qg-batailles">
                        <summary className="small">{`Les batailles · ${s.batailles.filter(b => b.issue === 'gagnee').length} gagnée${s.batailles.filter(b => b.issue === 'gagnee').length > 1 ? 's' : ''} sur ${s.batailles.filter(b => b.issue === 'gagnee' || b.issue === 'tenue').length}`}</summary>
                        <ul className="small">
                          {s.batailles.map(b => (
                            <li key={b.jour}>{espacesFines(ligneDeBataille(b))}</li>
                          ))}
                        </ul>
                      </details>
                    )}
                    {s.demain && (
                      <span className="small muted">
                        {espacesFines(
                          s.demain.propositions.length === 0
                            ? `Demain (${jourEnToutesLettres(s.demain.jour, true)}) : aucun thème proposé`
                            : `Demain (${jourEnToutesLettres(s.demain.jour, true)}) : ${s.demain.propositions.map(p => `${nomDuSujet(p.sujet)} ${p.voix}`).join(' · ')}`,
                        )}
                      </span>
                    )}
                    <span className="annonce-faite-etat">{ETAT[s.etat]}</span>
                  </span>
                  <span className="annonce-faite-gestes">
                    {s.etat !== 'close' && (
                      <button type="button" className="salon-geste" aria-disabled={occupe !== null || undefined} onClick={() => reprendre(s)}>
                        <Icon name="edit" />
                        {s.etat === 'en-cours' ? 'Régler' : 'Modifier'}
                      </button>
                    )}
                    {s.etat === 'en-cours' && (
                      <button type="button" className="salon-geste" aria-disabled={occupe !== null || undefined} onClick={() => void arreter(s)}>
                        <Icon name="pause" />
                        {occupe === s.id ? '…' : 'Arrêter'}
                      </button>
                    )}
                    {s.etat === 'a-venir' && (
                      <button type="button" className="salon-geste" aria-disabled={occupe !== null || undefined} onClick={() => void retirer(s)}>
                        <Icon name="x" />
                        {occupe === s.id ? '…' : 'Retirer'}
                      </button>
                    )}
                  </span>
                </li>
              )
            })}
          </ul>
        </section>
      )}
    </>
  )
}
