import type { AnneeDUnJoueur } from '../../../../shared/annee'
import { Confettis, d, SonAvatar } from './Ecrans'
import { RECORDS, saPlace } from './recit'

// « La personne la plus riche en confettis, la plus dépensière, celle qui a eu
// le plus d'Éclats » (le propriétaire, le 7 décembre 2026) : les trois records
// du serveur pour l'année, chacun son détenteur tel qu'il se montre — son
// avatar porté, son prénom (invariant 17) — et sa valeur, puis sa place à lui.
// Un record qui est le sien se fête : la carte s'allume, une couronne, des
// confettis. Un record sans détenteur ne se montre pas.

export function EcranRecords({ a }: { a: AnneeDUnJoueur }) {
  const r = a.records!
  const montres = RECORDS.flatMap(meta => (r[meta.cle] ? [{ meta, record: r[meta.cle]! }] : []))
  const aLui = montres.some(m => m.record.toi)
  return (
    <>
      {aLui && <Confettis n={52} graine={19} />}
      <h2 className="an-surtitre an-v">Les records de FiestApp</h2>
      <p className="an-titre an-v" style={d(0.15)}>
        {aLui ? 'Les sommets de l’année, et l’un d’eux est à toi.' : 'Les sommets de l’année, sur tout FiestApp.'}
      </p>
      <ul className="an-records">
        {montres.map(({ meta, record }, k) => (
          <li key={meta.cle} className={`an-record an-pop${record.toi ? ' an-record-toi' : ''}`} style={d(0.4 + k * 0.2)}>
            <span className="an-record-emoji" aria-hidden="true">
              {meta.emoji}
            </span>
            <div className="an-record-corps">
              <p className="an-record-titre">{meta.titre}</p>
              <p className="an-record-qui">
                <span className="an-record-av">
                  <SonAvatar j={record.detenteur} />
                </span>
                <b>{record.detenteur.nom}</b>
                {record.toi && (
                  <span className="an-record-couronne" aria-hidden="true">
                    👑
                  </span>
                )}
              </p>
              <p className="an-record-valeur">{meta.valeur(record.valeur)}</p>
            </div>
            <p className="an-record-place">{saPlace(record)}</p>
          </li>
        ))}
      </ul>
    </>
  )
}
