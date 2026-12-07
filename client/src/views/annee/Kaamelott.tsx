import { useContext, useEffect, useState } from 'react'
import { ECHELLE_DE_KAAMELOTT, type AnneeDUnJoueur } from '../../../../shared/annee'
import { espacesFines } from '../../../../shared/typographie'
import { Calme, d } from './Ecrans'
import { AVANT_LA_MONTEE_MS, AVANT_LE_PORTRAIT_MS, EMOJIS_DE_KAAMELOTT, marcheDe, partEcrite, planDeLaMontee, rangEcrit } from './recit'

// « Ton niveau estimé, sur une échelle de personnages de Kaamelott, du moins
// savant au plus savant, sans que ce soit dégradant » (le propriétaire, le
// 7 décembre 2026). L'échelle de ses treize marches (`ECHELLE_DE_KAAMELOTT`),
// la première en bas, le roi en haut ; un repère monte marche par marche,
// chaque pas un peu plus long que le précédent (`planDeLaMontee`), et s'arrête
// sur la sienne ; le personnage paraît alors à côté, sa phrase et sa part en
// dessous, sur toute la largeur — à côté de l'échelle, une phrase tenait sur
// six lignes de deux mots. Que leurs noms et nos mots : aucune image de la
// série, aucune réplique — un emoji à nous par marche (`EMOJIS_DE_KAAMELOTT`).
// Sous « moins de mouvement », arrivé d'emblée ; l'écran attend que le
// personnage se soit lu avant d'avancer seul (`dureeDeLEcran`).

export function EcranKaamelott({ a }: { a: AnneeDUnJoueur }) {
  const calme = useContext(Calme)
  const k = a.kaamelott!
  const rang = marcheDe(k.rang)
  const [atteint, setAtteint] = useState(calme ? rang : 0)
  const [arrive, setArrive] = useState(calme)

  useEffect(() => {
    if (calme) return
    const plan = planDeLaMontee(rang)
    const minuteries = plan.map((t, i) => window.setTimeout(() => setAtteint(i + 1), AVANT_LA_MONTEE_MS + t))
    minuteries.push(window.setTimeout(() => setArrive(true), AVANT_LA_MONTEE_MS + (plan[plan.length - 1] ?? 0) + AVANT_LE_PORTRAIT_MS))
    return () => minuteries.forEach(m => window.clearTimeout(m))
  }, [calme, rang])

  const perso = ECHELLE_DE_KAAMELOTT[rang]
  const sur = ECHELLE_DE_KAAMELOTT.length
  // Du roi en haut à la première marche en bas : on monte vers le savoir.
  const marches = ECHELLE_DE_KAAMELOTT.map((p, i) => ({ ...p, i })).reverse()
  return (
    <>
      <h2 className="an-surtitre an-v">Ton niveau, façon Kaamelott</h2>
      <div className="an-kaam">
        <ol className={`an-echelle an-v${arrive ? ' an-echelle-arrivee' : ''}`} style={d(0.2)} aria-hidden="true">
          {marches.map(p => (
            <li key={p.nom} className={p.i === atteint ? 'an-ici' : p.i < atteint ? 'an-passe' : undefined}>
              <span className="an-echelle-emoji">{EMOJIS_DE_KAAMELOTT[p.i]}</span>
              {p.nom}
            </li>
          ))}
        </ol>
        <div className={`an-kaam-perso${arrive ? ' an-kaam-arrive' : ''}`} aria-hidden="true">
          {arrive ? (
            <>
              <span className="an-kaam-emoji">{EMOJIS_DE_KAAMELOTT[rang]}</span>
              {/* Un nom long — deux personnages sur une marche — s'écrit plus petit : « Guethenoc » ne tenait pas dans la carte. */}
              <p className={`an-kaam-nom${perso.nom.length > 10 ? ' an-kaam-nom-long' : ''}`}>{perso.nom}</p>
              <p className="an-kaam-rang">{`${rangEcrit(rang + 1)} sur ${sur}`}</p>
            </>
          ) : (
            <span className="an-kaam-attente">?</span>
          )}
        </div>
      </div>
      {arrive && (
        <p className="an-kaam-phrase" aria-hidden="true">
          {espacesFines(perso.phrase)}
        </p>
      )}
      <p className={`an-texte an-kaam-part${arrive ? ' an-kaam-dite' : ''}`} aria-hidden="true">
        Tu dépasses <b>{partEcrite(k.plusQue)}</b> des joueurs de l’année.
      </p>
      <p className="an-petit an-v an-pousse" style={d(0.6)}>
        Estimé sur tes réponses de la campagne, des duels, du quiz du jour et du Cabinet, au regard de la difficulté de chaque question.
      </p>
      {/* Le lecteur d'écran l'entend d'emblée, en une phrase : le repère qui monte lui est caché. */}
      <p className="sr-only">{`Ton personnage : ${perso.nom}, ${rangEcrit(rang + 1)} sur ${sur}. ${perso.phrase} Tu dépasses ${partEcrite(k.plusQue)} des joueurs de l’année.`}</p>
    </>
  )
}
