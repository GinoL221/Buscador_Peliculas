/* eslint-disable react/prop-types */
import { useId, useState } from "react";
import { ExternalLinkIcon } from "../../../shared/components/Icons";

const WATCH_REGION_STORAGE_KEY = "cineRadarWatchRegion";

const WATCH_REGIONS = [
  { code: "AR", label: "Argentina (AR)" },
  { code: "MX", label: "México (MX)" },
  { code: "CL", label: "Chile (CL)" },
  { code: "CO", label: "Colombia (CO)" },
  { code: "UY", label: "Uruguay (UY)" },
  { code: "ES", label: "España (ES)" },
  { code: "US", label: "Estados Unidos (US)" },
];

const VALID_REGION_CODES = new Set(WATCH_REGIONS.map((region) => region.code));

const PROVIDER_GROUPS = [
  { key: "flatrate", label: "Streaming incluido" },
  { key: "rent", label: "Alquiler" },
  { key: "buy", label: "Compra" },
];

function loadWatchRegion() {
  try {
    const saved = localStorage.getItem(WATCH_REGION_STORAGE_KEY);
    return saved && VALID_REGION_CODES.has(saved) ? saved : "AR";
  } catch {
    return "AR";
  }
}

function getInitials(name) {
  if (typeof name !== "string" || !name.trim()) return "?";
  const parts = name.trim().split(/\s+/);
  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("");
}

function uniqueProviders(list) {
  if (!Array.isArray(list)) return [];
  const seen = new Set();
  return list.filter((item) => {
    if (!item || typeof item.provider_id !== "number") return false;
    if (seen.has(item.provider_id)) return false;
    seen.add(item.provider_id);
    return true;
  });
}

const ProviderChip = ({ provider }) => {
  const [logoError, setLogoError] = useState(false);

  return (
    <li className="detail-provider-chip">
      {provider.logo_path && !logoError ? (
        <img
          src={`https://image.tmdb.org/t/p/w92${provider.logo_path}`}
          alt=""
          className="detail-provider-logo"
          onError={() => setLogoError(true)}
        />
      ) : (
        <span className="detail-provider-logo detail-provider-logo--fallback" aria-hidden="true">
          {getInitials(provider.provider_name)}
        </span>
      )}
      <span>{provider.provider_name}</span>
    </li>
  );
};

export const WatchProvidersPanel = ({ watchProviders = {}, watchProvidersError = false }) => {
  const regionSelectId = useId();
  const [watchRegion, setWatchRegion] = useState(loadWatchRegion);

  const handleRegionChange = ({ target }) => {
    const nextRegion = target.value;
    if (!VALID_REGION_CODES.has(nextRegion)) return;
    setWatchRegion(nextRegion);
    try {
      localStorage.setItem(WATCH_REGION_STORAGE_KEY, nextRegion);
    } catch {
      // Ignore storage quota or privacy-mode write errors.
    }
  };

  const regionOption =
    WATCH_REGIONS.find((region) => region.code === watchRegion) || WATCH_REGIONS[0];
  const regionName = regionOption.label.replace(/\s*\([A-Z]{2}\)$/, "");
  const regionData = watchProviders?.[watchRegion] || null;
  const providerSections = PROVIDER_GROUPS.map((group) => ({
    ...group,
    items: uniqueProviders(regionData?.[group.key]),
  })).filter((group) => group.items.length > 0);

  return (
    <aside className="detail-zone-watch" aria-labelledby="watch-providers-heading">
      <h2 id="watch-providers-heading" className="detail-watch-title">
        Dónde verla
      </h2>

      <div className="detail-region-control">
        <label htmlFor={regionSelectId} className="sr-only">
          País para disponibilidad
        </label>
        <select
          id={regionSelectId}
          className="filter-select detail-region-select"
          value={watchRegion}
          onChange={handleRegionChange}
        >
          {WATCH_REGIONS.map((region) => (
            <option key={region.code} value={region.code}>
              {region.label}
            </option>
          ))}
        </select>
      </div>

      {watchProvidersError ? (
        <p className="detail-watch-empty detail-watch-empty--error">
          No pudimos consultar la disponibilidad de streaming en este momento.
        </p>
      ) : providerSections.length > 0 ? (
        <div className="detail-provider-sections">
          {providerSections.map((group) => (
            <div key={group.key} className="detail-provider-group">
              <span className="detail-label">{group.label}</span>
              <ul className="detail-provider-list">
                {group.items.map((provider) => (
                  <ProviderChip key={provider.provider_id} provider={provider} />
                ))}
              </ul>
            </div>
          ))}
        </div>
      ) : (
        <p className="detail-watch-empty">
          No encontramos opciones de streaming, alquiler ni compra registradas en{" "}
          {regionName}. Probá seleccionar otro país.
        </p>
      )}

      {regionData?.link && (
        <a
          href={regionData.link}
          target="_blank"
          rel="noopener noreferrer"
          className="detail-justwatch-link"
        >
          <span>Ver opciones en JustWatch</span>
          <ExternalLinkIcon size={14} />
        </a>
      )}

      <p className="detail-watch-attribution">
        Datos de disponibilidad provistos por JustWatch vía TMDB.
      </p>
    </aside>
  );
};
