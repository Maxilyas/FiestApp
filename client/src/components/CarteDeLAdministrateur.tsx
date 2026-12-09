import { useState } from 'react'
import { Icon, type IconName } from './Icon'
import { duNom, espacesFines } from '../format'
import { formatNumber } from '../../../shared/typographie'
import { phraseDeLaProposition, phraseDuMerci, type AnnonceDeLAdministrateur } from '../../../shared/profil'
import { MOT_MAX, NOTE_MAX, type QuestionDAnnonce } from '../../../shared/annonces'
import { api, motifDe } from '../api'
import { legendaire } from '../../../shared/legendaires'
import { AvatarEnLigne, Dessin } from './Avatar'

const ICONE: Record<AnnonceDeLAdministrateur['sorte'], IconName> = {
  confettis: 'sparkles',
  merci: 'heart',
  prenom: 'edit',
  annonce: 'megaphone',
  proposition: 'edit',
  phrase: 'sparkles',
  puits: 'arrow-down',
  legendaire: 'heart',
  divin: 'sparkles',
  annee: 'sparkles',
}

/**
 * Un légendaire offert par l'administrateur (`Legendaire.offert`, le
 * 26 novembre 2026 : un cadeau d'anniversaire), dit une fois en tête de son
 * accueil : le médaillon en grand — il sort de son cercle, et penche sous le
 * doigt —, son nom, le mot qui l'accompagne, et « Le porter », qui le met
 * sur lui sans passer par la loge. Sans `onRanger`, l'aperçu du QG : ses
 * boutons ne sont qu'une image.
 */
function AnnonceDuCadeau({ annonce: a, onRanger }: { annonce: Extract<AnnonceDeLAdministrateur, { sorte: 'legendaire' }>; onRanger?: () => void }) {
  const [porte, setPorte] = useState(false)
  const [erreur, setErreur] = useState<string | null>(null)
  const l = legendaire(a.legendaire)
  if (!l) return null
  const porter = async () => {
    setErreur(null)
    try {
      const { profile } = await api.joueur.enregistrer({ legendaire: a.legendaire })
      setPorte(profile.legendaire === a.legendaire)
    } catch (e) {
      setErreur((e as Error).message)
    }
  }
  return (
    <li className="annonce-admin annonce-admin-cadeau">
      <span className="annonce-cadeau-medaillon">
        <Dessin cle={a.legendaire} grand />
      </span>
      <span className="annonce-admin-texte">
        <span className="label">Un cadeau pour toi</span>
        <b>{l.nom}</b>
        {a.mot && <span>{espacesFines(`« ${a.mot} »`)}</span>}
        <span className="muted small">— de l’administrateur</span>
      </span>
      {porte ? (
        <span className="muted small" role="status">
          {espacesFines(`Tu portes ${l.nom} : c’est lui que la salle verra.`)}
        </span>
      ) : onRanger ? (
        <button type="button" className="btn btn-primary" onClick={() => void porter()}>
          Le porter
        </button>
      ) : (
        <span className="btn btn-primary" aria-hidden="true">
          Le porter
        </span>
      )}
      {erreur && (
        <span className="error small" role="alert">
          {erreur}
        </span>
      )}
      {onRanger ? (
        <button type="button" className="annonce-admin-merci" onClick={onRanger}>
          Merci
        </button>
      ) : (
        <span className="annonce-admin-merci" aria-hidden="true">
          Merci
        </span>
      )}
    </li>
  )
}

/**
 * La phrase d'un Divin retrouvée par tous, en tête de l'accueil (le Sphinx,
 * le 24 novembre 2026) : couchée en bandeau, à la place d'« À la une » le
 * temps qu'elle se montre — en carte, elle faisait défiler l'accueil de
 * 190 px en 360 × 640. Toute la ligne mène à la fiche du Divin dans l'album,
 * où il choisit de la lire. **Elle reste tant qu'il ne l'a pas touchée**, ou
 * fermée de sa croix (`onFermer`), et ses étincelles luisent (le retour du
 * propriétaire du 9 décembre 2026 : « pas assez visible », elle ne paraissait
 * qu'à un seul accueil, qu'on l'ait lue ou non). Jamais un mot de la phrase ;
 * ceux qui l'ont retrouvée, oui — coupés au bout de la ligne, entiers au
 * lecteur d'écran.
 */
function AnnonceDeLaPhrase({ annonce: a, onVoir, onFermer }: { annonce: Extract<AnnonceDeLAdministrateur, { sorte: 'phrase' }>; onVoir?: () => void; onFermer?: () => void }) {
  const titre = espacesFines(`La phrase ${duNom(a.divin.nom)} est retrouvée`)
  const grace = espacesFines(graceA(a.grace, a.autres))
  const contenu = (
    <>
      <span className="annonce-phrase-icone" aria-hidden="true">
        <Icon name="sparkles" />
      </span>
      <span className="annonce-phrase-texte">
        <b>{titre}</b>
        <span>{grace}</span>
      </span>
      <span className="annonce-phrase-voir" aria-hidden="true">
        <span className="annonce-phrase-voir-mot">La voir</span>
        <Icon name="chevron-right" />
      </span>
    </>
  )
  return (
    // La croix est un second bouton, à côté de la ligne et non dedans : un bouton ne se pose pas dans un autre.
    <li className={'annonce-phrase annonce-retrouvee' + (onFermer ? ' annonce-a-fermer' : '')}>
      {onVoir ? (
        <button type="button" className="annonce-phrase-ligne" aria-label={`${titre}, ${grace}. La voir dans ton album`} onClick={onVoir}>
          {contenu}
        </button>
      ) : (
        <span className="annonce-phrase-ligne">{contenu}</span>
      )}
      {onFermer && (
        <button type="button" className="annonce-phrase-fermer" aria-label={`Fermer l’annonce de la phrase ${duNom(a.divin.nom)}`} onClick={onFermer}>
          <Icon name="x" />
        </button>
      )}
    </li>
  )
}

/**
 * Le puits du Sphinx descellé (le 29 novembre 2026 : « ça fait vraie surprise, et les gens ne se disent pas : c'est quoi ce
 * bouton ? »), annoncé une fois en tête de l'accueil, dans le même bandeau que la phrase retrouvée — il prend la place
 * d'« À la une » (`.annonce-phrase`) : en carte, l'accueil défilait en 360 × 640. Qui l'a descellé, s'il y en a un ; celui qui
 * l'a descellé lit une phrase à lui ; descellé par l'administrateur, rien de plus. Toute la ligne mène à `/puits`.
 */
function AnnonceDuPuits({ annonce: a, onVoir }: { annonce: Extract<AnnonceDeLAdministrateur, { sorte: 'puits' }>; onVoir?: () => void }) {
  const titre = espacesFines('Le puits du Sphinx est descellé')
  const suite = espacesFines(a.toi ? 'C’est toi qui l’as descellé, avec tes douze maîtres' : a.par ? `Descellé par ${a.par}, avec ses douze maîtres` : '')
  const contenu = (
    <>
      <span className="annonce-phrase-icone" aria-hidden="true">
        <Icon name="arrow-down" />
      </span>
      <span className="annonce-phrase-texte">
        <b>{titre}</b>
        {suite && <span>{suite}</span>}
      </span>
      <span className="annonce-phrase-voir" aria-hidden="true">
        <span className="annonce-phrase-voir-mot">Descendre</span>
        <Icon name="chevron-right" />
      </span>
    </>
  )
  return (
    <li className="annonce-phrase annonce-puits">
      {onVoir ? (
        <button type="button" className="annonce-phrase-ligne" aria-label={`${titre}${suite ? `. ${suite}` : ''}. Descendre`} onClick={onVoir}>
          {contenu}
        </button>
      ) : (
        <span className="annonce-phrase-ligne">{contenu}</span>
      )}
    </li>
  )
}

/**
 * Son année est prête (`/annee`, le 7 décembre 2026, `shared/annee.ts`) : dans le même bandeau que le puits, à la place
 * d'« À la une » (`.annonce-phrase`) — en carte, l'accueil défilait en 360 × 640. Toute la ligne mène à sa page. Elle
 * revient à chaque accueil tant que le serveur la renvoie, c'est-à-dire tant que la page ne lui a pas rendu son année
 * (`AnnoncesDeLAdministrateur` ne la retient jamais sur le téléphone) : « il faut que ce soit discret […] une fois que
 * l'utilisateur l'a vu une fois », le propriétaire — vue, elle s'éteint partout, et seul un lien sous « Ma carrière »
 * y ramène.
 */
function AnnonceDeLAnnee({ annonce: a, onVoir }: { annonce: Extract<AnnonceDeLAdministrateur, { sorte: 'annee' }>; onVoir?: () => void }) {
  const titre = `Ton année ${a.annee} est prête`
  const suite = 'Tes chiffres et ta personnalité'
  const contenu = (
    <>
      <span className="annonce-phrase-icone" aria-hidden="true">
        <Icon name="sparkles" />
      </span>
      <span className="annonce-phrase-texte">
        <b>{titre}</b>
        <span>{suite}</span>
      </span>
      <span className="annonce-phrase-voir" aria-hidden="true">
        <span className="annonce-phrase-voir-mot">Voir mon année</span>
        <Icon name="chevron-right" />
      </span>
    </>
  )
  return (
    <li className="annonce-phrase annonce-annee">
      {onVoir ? (
        <button type="button" className="annonce-phrase-ligne" aria-label={`${titre}. ${suite}. Voir mon année`} onClick={onVoir}>
          {contenu}
        </button>
      ) : (
        <span className="annonce-phrase-ligne">{contenu}</span>
      )}
    </li>
  )
}

/**
 * Un Divin descendu pour la première fois sur quelqu'un (le choix du propriétaire du 6 décembre 2026 : « une annonce sur
 * l'accueil »), dans le même bandeau que la phrase retrouvée et le puits — il prend la place d'« À la une »
 * (`.annonce-phrase`). Chez qui, son avatar tel qu'il le porte ; un masqué du classement ne se nomme pas. Jamais où, ni
 * comment, ni quand. Toute la ligne mène à sa fiche de l'album : son bijou peint, et sa légende à lire s'il le veut.
 */
function AnnonceDuDivin({ annonce: a, onVoir }: { annonce: Extract<AnnonceDeLAdministrateur, { sorte: 'divin' }>; onVoir?: () => void }) {
  const titre = espacesFines(`${a.divin.nom} est descendu`)
  const chez = a.chez ? espacesFines(`chez ${a.chez.nom}`) : 'sur un joueur'
  const contenu = (
    <>
      <span className="annonce-phrase-icone" aria-hidden="true">
        <Icon name="sparkles" />
      </span>
      <span className="annonce-phrase-texte">
        <b>{titre}</b>
        <span>
          {a.chez ? (
            <>
              {'chez '}
              <AvatarEnLigne de={a.chez} /> {a.chez.nom}
            </>
          ) : (
            chez
          )}
        </span>
      </span>
      <span className="annonce-phrase-voir" aria-hidden="true">
        <span className="annonce-phrase-voir-mot">Le voir</span>
        <Icon name="chevron-right" />
      </span>
    </>
  )
  return (
    <li className="annonce-phrase annonce-divin">
      {onVoir ? (
        <button type="button" className="annonce-phrase-ligne" aria-label={`${titre} ${chez}. Le voir dans ton album`} onClick={onVoir}>
          {contenu}
        </button>
      ) : (
        <span className="annonce-phrase-ligne">{contenu}</span>
      )}
    </li>
  )
}

/** « grâce à Léa, Tom et 4 autres » : les trois premiers à y avoir trouvé un mot, puis combien d'autres — jamais un mot. */
export function graceA(grace: readonly string[], autres: number): string {
  if (grace.length === 0) return 'grâce à tous les habitués'
  if (autres > 0) return `grâce à ${grace.join(', ')} et ${formatNumber(autres)} autre${autres > 1 ? 's' : ''}`
  return grace.length === 1 ? `grâce à ${grace[0]}` : `grâce à ${grace.slice(0, -1).join(', ')} et ${grace[grace.length - 1]}`
}

const nConfettis = (n: number) => `+${formatNumber(n)} confetti${n > 1 ? 's' : ''}`

/**
 * La question d'une annonce (`shared/annonces.ts`), sous son message : des boutons
 * pour un vote, cinq notes, ou un champ pour quelques mots. Une réponse, une
 * seule : la carte la remplace par un merci, avec les confettis qu'elle rapporte.
 * Sans `onRepondre`, l'aperçu du QG : rien ne se touche.
 */
function QuestionDeLaCarte({
  question,
  merci,
  onMerci,
  onRepondre,
}: {
  question: QuestionDAnnonce
  /** Les confettis de la réponse donnée, null tant qu'il n'a pas répondu : la carte en change son bouton. */
  merci: number | null
  onMerci: (confettis: number) => void
  onRepondre?: (reponse: number | string) => Promise<number>
}) {
  const [occupe, setOccupe] = useState(false)
  const [erreur, setErreur] = useState('')
  const [mot, setMot] = useState('')
  const apercu = !onRepondre

  const repondre = async (reponse: number | string) => {
    if (!onRepondre || occupe) return
    setOccupe(true)
    setErreur('')
    try {
      onMerci(await onRepondre(reponse))
    } catch (e) {
      setErreur(motifDe(e))
    } finally {
      setOccupe(false)
    }
  }

  if (merci !== null) {
    return (
      <span className="annonce-question-merci" role="status">
        {espacesFines(merci > 0 ? `Merci pour ta réponse ! ${nConfettis(merci)}` : 'Merci pour ta réponse !')}
      </span>
    )
  }
  const prix = question.recompense > 0 ? <span className="muted small">{espacesFines(`${nConfettis(question.recompense)} pour ta réponse`)}</span> : null
  return (
    <>
      {question.sorte === 'vote' && (
        <span className="annonce-choix" role="group" aria-label="Ton choix">
          {question.choix.map((c, i) => (
            <button key={i} type="button" className="annonce-choix-bouton" disabled={apercu ? undefined : occupe} tabIndex={apercu ? -1 : undefined} onClick={() => void repondre(i)}>
              {espacesFines(c)}
            </button>
          ))}
        </span>
      )}
      {question.sorte === 'note' && (
        <span className="annonce-notes" role="group" aria-label={`Ta note, de 1 à ${NOTE_MAX}`}>
          {Array.from({ length: NOTE_MAX }, (_, i) => (
            <button key={i} type="button" className="annonce-choix-bouton annonce-note" aria-label={`${i + 1} sur ${NOTE_MAX}`} disabled={apercu ? undefined : occupe} tabIndex={apercu ? -1 : undefined} onClick={() => void repondre(i + 1)}>
              {i + 1}
            </button>
          ))}
        </span>
      )}
      {question.sorte === 'mot' && (
        <span className="annonce-mot">
          <textarea
            className="input"
            rows={2}
            maxLength={MOT_MAX}
            value={mot}
            aria-label="Ta réponse"
            placeholder="Ta réponse"
            readOnly={apercu}
            tabIndex={apercu ? -1 : undefined}
            onChange={e => setMot(e.target.value)}
          />
          <button type="button" className="annonce-choix-bouton" disabled={apercu ? undefined : occupe || !mot.trim()} tabIndex={apercu ? -1 : undefined} onClick={() => void repondre(mot)}>
            Envoyer
          </button>
        </span>
      )}
      {prix}
      {erreur && (
        <span className="error small" role="alert">
          {erreur}
        </span>
      )}
    </>
  )
}

/**
 * Une carte de ce que l'administrateur dit au joueur, en tête de son accueil
 * (`AnnoncesDeLAdministrateur`) — et la même à l'aperçu du QG, qui montre une
 * annonce telle que les joueurs la liront (`QgAnnonces`). Le bouton la range :
 * « Merci » sous un cadeau, « Avec plaisir » sous un merci, « Compris » sous
 * une annonce qui n'offre rien — un « Merci » y remerciait d'une maintenance.
 * Sans `onRanger`, l'aperçu : le bouton n'est qu'une image, rien ne s'y arrête
 * au clavier. Un merci et une annonce, plus longs, posent leur bouton sous
 * leur texte : à côté, au téléphone, il laissait au message trois mots par
 * ligne, sur sept lignes.
 */
export function CarteDeLAdministrateur({
  annonce: a,
  prenom,
  onRanger,
  onRepondre,
  onFermer,
}: {
  annonce: AnnonceDeLAdministrateur
  prenom: string
  onRanger?: () => void
  /** Sa réponse à la question de l'annonce, s'il y en a une : rend les confettis qu'elle rapporte. Sans elle, l'aperçu. */
  onRepondre?: (reponse: number | string) => Promise<number>
  /** La croix d'une phrase retrouvée, qui reste jusqu'à ce qu'on la touche : la fermer sans passer par l'album. */
  onFermer?: () => void
}) {
  const [merci, setMerci] = useState<number | null>(null)
  if (a.sorte === 'phrase') return <AnnonceDeLaPhrase annonce={a} onVoir={onRanger} onFermer={onFermer} />
  if (a.sorte === 'puits') return <AnnonceDuPuits annonce={a} onVoir={onRanger} />
  if (a.sorte === 'annee') return <AnnonceDeLAnnee annonce={a} onVoir={onRanger} />
  if (a.sorte === 'divin') return <AnnonceDuDivin annonce={a} onVoir={onRanger} />
  if (a.sorte === 'legendaire') return <AnnonceDuCadeau annonce={a} onRanger={onRanger} />
  // Une question qui attend sa réponse se range en « Plus tard » : elle reviendra à la prochaine visite.
  const libelle =
    a.sorte === 'merci'
      ? 'Avec plaisir'
      : a.sorte === 'annonce' && a.question && merci === null
        ? 'Plus tard'
        : (a.sorte === 'annonce' && a.confettis === 0) || (a.sorte === 'proposition' && (a.issue === 'refusee' || a.issue === 'annulee' || a.issue === 'retiree'))
          ? 'Compris'
          : a.sorte === 'proposition'
            ? 'Super'
            : 'Merci'
  return (
    <li
      className={
        'annonce-admin' + (a.sorte === 'annonce' && a.question ? ' annonce-admin-question' : a.sorte === 'merci' || a.sorte === 'annonce' || a.sorte === 'proposition' ? ' annonce-admin-pile' : '')
      }
    >
      <span className="annonce-admin-icone" aria-hidden="true">
        <Icon name={ICONE[a.sorte]} />
      </span>
      <span className="annonce-admin-texte">
        {a.sorte === 'confettis' ? (
          <>
            <b>{nConfettis(a.confettis)}</b>
            {a.mot && <span>{espacesFines(`« ${a.mot} »`)}</span>}
            <span className="muted small">— de l’administrateur</span>
          </>
        ) : a.sorte === 'merci' ? (
          <>
            <b>{espacesFines(`Merci, ${prenom} !`)}</b>
            <span>{espacesFines(phraseDuMerci(a))}</span>
            <span className="muted small">— de l’administrateur</span>
          </>
        ) : a.sorte === 'proposition' ? (
          <>
            <b>{espacesFines(phraseDeLaProposition(a).titre)}</b>
            <span>{espacesFines(phraseDeLaProposition(a).phrase)}</span>
            {/* Jouée, elle est passée d'elle-même, à son tour, et son bilan vient de la salle : l'administrateur ne l'a qu'acceptée ou refusée.
                Passée d'office, personne ne l'a acceptée : son auteur était de confiance. */}
            {a.issue !== 'posee' && a.issue !== 'bilan' && !a.dOffice && <span className="muted small">— de l’administrateur</span>}
          </>
        ) : a.sorte === 'annonce' ? (
          <>
            {/* Ce qu'elle lui a offert à lui : rien s'il n'était pas là pour le recevoir. Écrite à quelques-uns — un segment
                du QG —, elle lui parle à lui, sans dire lequel : « endormi » n'est pas un mot à lire sur son accueil. */}
            <b>{a.aQuelquesUns ? (a.confettis > 0 ? `${nConfettis(a.confettis)} pour toi` : 'Un mot pour toi') : a.confettis > 0 ? `${nConfettis(a.confettis)}, à tous les joueurs` : 'À tous les joueurs'}</b>
            <span>{espacesFines(a.message)}</span>
            {a.question && <QuestionDeLaCarte question={a.question} merci={merci} onMerci={setMerci} onRepondre={onRepondre} />}
            <span className="muted small">— de l’administrateur</span>
          </>
        ) : (
          <>
            <b>Ton prénom a changé</b>
            <span>{espacesFines(`L’administrateur l’a changé en « ${a.nom} ».`)}</span>
          </>
        )}
      </span>
      {onRanger ? (
        <button type="button" className="annonce-admin-merci" onClick={onRanger}>
          {libelle}
        </button>
      ) : (
        <span className="annonce-admin-merci" aria-hidden="true">
          {libelle}
        </span>
      )}
    </li>
  )
}
