import type { CSSProperties } from 'react'
import { formatNumber } from '../../format'
import type { AnneeDUnJoueur, NicheDeLAnnee } from '../../../../shared/annee'
import { Compteur, d, SonAvatar } from './Ecrans'
import { categoriesDuJumeau, emojiDeLaCategorie, forcesEtFaiblesses, nomDeLaCategorie, partEcrite, partVue, pourCent, uneSur } from './recit'

// Trois écrans du deuxième lot de « Ton année » (le propriétaire, le 7 décembre
// 2026, après la première version) : ce que la base de FiestApp compte et ce
// qu'il en a vu, ses sous-thèmes — sa niche et son angle mort —, et son jumeau
// de savoir. Montés à leur tour comme les autres (`Ecrans.tsx`), leurs entrées
// rejouées à chaque visite ; sous « moins de mouvement », leur dernière image.

/** Le rayon de l'anneau de la base, dans son repère de 160 : sa circonférence règle le trait. */
const RAYON = 68
const TOUR = 2 * Math.PI * RAYON

// ——— La base ———

export function EcranBase({ a }: { a: AnneeDUnJoueur }) {
  const b = a.base!
  const part = partVue(b)
  const frequence = uneSur(b.siennes, b.reponsesDeTous)
  return (
    <>
      <h2 className="an-surtitre an-v">La base de FiestApp</h2>
      <div className="an-anneau an-pop" style={d(0.2)}>
        <svg viewBox="0 0 160 160" aria-hidden="true">
          <circle className="an-anneau-fond" cx="80" cy="80" r={RAYON} />
          {b.vues > 0 && (
            <circle className="an-anneau-plein" cx="80" cy="80" r={RAYON} style={{ strokeDasharray: TOUR.toFixed(1), strokeDashoffset: (TOUR * (1 - Math.max(part, 0.012))).toFixed(1), '--tour': TOUR.toFixed(1) } as CSSProperties} />
          )}
        </svg>
        <p className="an-anneau-centre">
          {b.vues > 0 ? (
            <>
              <b>
                {/* Au millième : 190 questions sur 27 412 se disent « 0,7 % », pas « 1 % ». */}
                <Compteur valeur={Math.round(part * 1000)} ecrire={n => partEcrite(Math.round(n) / 1000)} delai={500} />
              </b>
              <span>de la base</span>
            </>
          ) : (
            <>
              <b>{formatNumber(b.questions)}</b>
              <span>questions</span>
            </>
          )}
        </p>
      </div>
      {b.vues > 0 ? (
        <p className="an-texte an-v" style={d(0.7)}>
          La base compte <b>{formatNumber(b.questions)}&nbsp;questions</b>&#8239;: tu en as vu <b>{formatNumber(b.vues)}</b>.
        </p>
      ) : (
        // Rien vu de la campagne (le seul quiz du jour) : pas d'anneau vide, une invitation.
        <p className="an-texte an-v" style={d(0.7)}>
          La base de la campagne compte <b>{formatNumber(b.questions)}&nbsp;questions</b>, toutes encore à découvrir.
        </p>
      )}
      {frequence && (
        <div className="an-tiennes an-v an-pousse" style={d(1)}>
          <p>
            Sur <b>{formatNumber(b.reponsesDeTous)}&nbsp;réponses</b> données sur FiestApp cette année, <b>{formatNumber(b.siennes)}</b> sont les tiennes&#8239;: <span className="an-or">{frequence}</span>.
          </p>
          <div className="an-tiennes-barre" aria-hidden="true">
            <b style={{ width: `${Math.max(1.2, Math.min(100, (b.siennes / Math.max(1, b.reponsesDeTous)) * 100)).toFixed(2)}%` }} />
          </div>
        </div>
      )}
    </>
  )
}

// ——— Les niches ———

function Niche({ n, sorte, retard }: { n: NicheDeLAnnee; sorte: 'forte' | 'faible'; retard: number }) {
  const pc = pourCent(n.justes, n.questions)
  return (
    // `an-recoin`, pas `an-niche` : la niche est déjà celle du compagnon (`annee.css`).
    <div className={`an-recoin an-recoin-${sorte} an-pop`} style={d(retard)}>
      <p className="an-recoin-etiquette">
        <span aria-hidden="true">{sorte === 'forte' ? '🔎' : '🧭'}</span> {sorte === 'forte' ? 'Ta niche' : 'Ton angle mort'}
      </p>
      <p className="an-recoin-nom">{n.sousTheme}</p>
      <p className="an-recoin-categorie">
        <span aria-hidden="true">{emojiDeLaCategorie(n.categorie)}</span> {nomDeLaCategorie(n.categorie)}
      </p>
      <div className="an-recoin-jauge" aria-hidden="true">
        <b style={{ width: `${pc}%`, animationDelay: `${(retard + 0.4).toFixed(2)}s` }} />
      </div>
      <p className="an-recoin-pc">
        <b>{pc} %</b> · {formatNumber(n.justes)} sur {formatNumber(n.questions)}
      </p>
    </div>
  )
}

export function EcranNiches({ a }: { a: AnneeDUnJoueur }) {
  const { forte, faible } = a.niches!
  return (
    <>
      <h2 className="an-surtitre an-v">Tes sous-thèmes</h2>
      <p className="an-titre an-v" style={d(0.15)}>
        {faible ? 'Là où tu brilles, là où tu peux encore t’étonner.' : 'Le recoin du savoir où tu brilles.'}
      </p>
      <Niche n={forte} sorte="forte" retard={0.35} />
      {faible && <Niche n={faible} sorte="faible" retard={0.75} />}
      {faible && (
        <p className="an-petit an-v an-pousse" style={d(1.2)}>
          Un angle mort, c’est de quoi s’étonner encore l’an prochain.
        </p>
      )}
    </>
  )
}

// ——— Le jumeau de savoir ———

export function EcranJumeau({ a }: { a: AnneeDUnJoueur }) {
  const j = a.jumeau!
  const { montrees, tues } = categoriesDuJumeau(j.categories)
  const { forces, faiblesses } = forcesEtFaiblesses(j.categories)
  const dire = (cles: readonly string[]) => cles.map(c => `${emojiDeLaCategorie(c)} ${nomDeLaCategorie(c)}`).join(', ')
  return (
    <>
      <h2 className="an-surtitre an-v">Ton jumeau de savoir</h2>
      <div className="an-jumeaux">
        <figure className="an-jumeau an-pop" style={d(0.2)}>
          <span className="an-rond an-rond-toi">
            <SonAvatar j={a.joueur} grand />
          </span>
          <figcaption>{a.joueur.nom}</figcaption>
        </figure>
        <p className="an-ressemblance an-pop" style={d(0.6)}>
          <b>
            <Compteur valeur={Math.round(j.ressemblance * 100)} ecrire={n => `${Math.round(n)} %`} delai={700} />
          </b>
          <span>de ressemblance</span>
        </p>
        <figure className="an-jumeau an-pop" style={d(0.4)}>
          <span className="an-rond">
            <SonAvatar j={j.ami} grand />
          </span>
          <figcaption>{j.ami.nom}</figcaption>
        </figure>
      </div>
      <p className="an-texte an-jumeau-phrase an-v" style={d(0.8)}>
        {j.ami.nom} sait ce que tu sais, et bute où tu butes.
      </p>
      <ul className="an-cats an-v" style={d(1)} aria-label={`Vos réussites, catégorie par catégorie : la tienne, puis celle de ${j.ami.nom}`}>
        {montrees.map((c, k) => [
          tues > 0 && k === 3 && (
            <li key="tues" className="an-cats-tues" aria-hidden="true">
              {`… et ${tues} au milieu`}
            </li>
          ),
          <li key={c.categorie} className={forces.includes(c.categorie) ? 'an-cat-force' : faiblesses.includes(c.categorie) ? 'an-cat-faible' : undefined}>
            <span className="an-cat-nom">
              <span aria-hidden="true">{emojiDeLaCategorie(c.categorie)}</span> {nomDeLaCategorie(c.categorie)}
            </span>
            <span className="an-cat-barres" aria-hidden="true">
              <i className="an-cat-toi" style={{ width: `${Math.round(c.toi * 100)}%` }} />
              <i className="an-cat-lui" style={{ width: `${Math.round(c.lui * 100)}%` }} />
            </span>
            <span className="an-cat-pc">
              {Math.round(c.toi * 100)} · {Math.round(c.lui * 100)}
            </span>
          </li>,
        ])}
      </ul>
      <p className="an-legende-jumeaux an-v" style={d(1)} aria-hidden="true">
        <span>
          <i className="an-cat-toi" />
          toi
        </span>
        <span>
          <i className="an-cat-lui" />
          {j.ami.nom}
        </span>
        <span>en % de bonnes réponses</span>
      </p>
      {(forces.length > 0 || faiblesses.length > 0) && (
        <div className="an-communs an-v an-pousse" style={d(1.3)}>
          {forces.length > 0 && (
            <p>
              <span className="an-communs-tete">Vos forces</span> {dire(forces)}
            </p>
          )}
          {faiblesses.length > 0 && (
            <p>
              <span className="an-communs-tete">À conquérir ensemble</span> {dire(faiblesses)}
            </p>
          )}
        </div>
      )}
    </>
  )
}
