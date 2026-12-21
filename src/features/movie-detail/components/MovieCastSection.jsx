/* eslint-disable react/prop-types */
import { useState } from "react";

function getInitials(name) {
  if (typeof name !== "string" || !name.trim()) return "?";
  const parts = name.trim().split(/\s+/);
  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("");
}

const CastCard = ({ member }) => {
  const [avatarError, setAvatarError] = useState(false);

  return (
    <li className="detail-cast-card">
      {member.profile_path && !avatarError ? (
        <img
          src={`https://image.tmdb.org/t/p/w185${member.profile_path}`}
          alt={member.name}
          className="detail-cast-avatar"
          loading="lazy"
          onError={() => setAvatarError(true)}
        />
      ) : (
        <span className="detail-cast-avatar detail-cast-avatar--fallback" aria-hidden="true">
          {getInitials(member.name)}
        </span>
      )}
      <div className="detail-cast-copy">
        <span className="detail-cast-name">{member.name}</span>
        {member.character && <span className="detail-cast-role">{member.character}</span>}
      </div>
    </li>
  );
};

export const MovieCastSection = ({ credits }) => {
  const { directors = [], writers = [], cast = [] } = credits || {};

  return (
    <>
      {(directors.length > 0 || writers.length > 0) && (
        <dl className="detail-crew-row">
          {directors.length > 0 && (
            <div className="detail-crew-item">
              <dt className="detail-label">Dirección</dt>
              <dd>{directors.join(", ")}</dd>
            </div>
          )}
          {writers.length > 0 && (
            <div className="detail-crew-item">
              <dt className="detail-label">Guion</dt>
              <dd>{writers.join(", ")}</dd>
            </div>
          )}
        </dl>
      )}

      {cast.length > 0 && (
        <section className="detail-section" aria-labelledby="detail-cast-heading">
          <h2 id="detail-cast-heading" className="detail-section-title">
            Reparto principal
          </h2>
          <ul className="detail-cast-grid">
            {cast.map((member) => (
              <CastCard key={member.id || member.name} member={member} />
            ))}
          </ul>
        </section>
      )}
    </>
  );
};
