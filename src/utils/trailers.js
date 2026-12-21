const LATAM_REGIONS = new Set([
  "MX",
  "AR",
  "419",
  "CO",
  "CL",
  "PE",
  "UY",
  "VE",
  "EC",
  "BO",
  "PY",
  "CR",
  "PA",
  "DO",
  "GT",
  "HN",
  "SV",
  "NI",
]);

function videoScore(video) {
  const typeScore = video.type === "Trailer" ? 100 : 0;
  const officialScore = video.official ? 10 : 0;
  return typeScore + officialScore;
}

function publishedTimestamp(video) {
  if (!video?.published_at) return 0;
  const parsed = Date.parse(video.published_at);
  return Number.isFinite(parsed) ? parsed : 0;
}

function latamPreferenceScore(video) {
  const name = typeof video?.name === "string" ? video.name : "";
  if (/doblado/i.test(name)) return 20;
  if (/subtitulado|\bsub\b/i.test(name)) return -15;
  return 0;
}

function pickBest(candidates, bonusScore = () => 0) {
  if (candidates.length === 0) return null;
  return [...candidates].sort((a, b) => {
    const scoreDiff = videoScore(b) + bonusScore(b) - (videoScore(a) + bonusScore(a));
    if (scoreDiff !== 0) return scoreDiff;
    return publishedTimestamp(b) - publishedTimestamp(a);
  })[0];
}

function toTrailerLink(video) {
  if (!video?.key) return null;
  return {
    url: `https://www.youtube.com/watch?v=${video.key}`,
    name: typeof video.name === "string" ? video.name : "",
  };
}

/**
 * Selects original-language and Latin American Spanish YouTube trailers.
 * Explicitly avoids Spain Spanish (`es-ES`) when picking the LATAM button,
 * and deduplicates when both slots resolve to the same video key.
 */
export function selectMovieTrailers(videos, originalLanguage) {
  const eligible = (Array.isArray(videos) ? videos : []).filter(
    (video) =>
      video &&
      video.site === "YouTube" &&
      typeof video.key === "string" &&
      video.key.trim() !== "" &&
      (video.type === "Trailer" || video.type === "Teaser")
  );

  if (eligible.length === 0) {
    return { original: null, latam: null };
  }

  const orig =
    typeof originalLanguage === "string" ? originalLanguage.trim().toLowerCase() : "";

  const latamCandidates = eligible.filter(
    (video) => video.iso_639_1 === "es" && LATAM_REGIONS.has(video.iso_3166_1)
  );
  let latam = pickBest(latamCandidates, latamPreferenceScore);

  let original = null;
  if (orig) {
    if (orig === "es") {
      original =
        latam || pickBest(eligible.filter((video) => video.iso_639_1 === "es"));
    } else {
      original = pickBest(eligible.filter((video) => video.iso_639_1 === orig));
    }
  }

  if (!original) {
    original = pickBest(eligible.filter((video) => !video.iso_639_1));
  }

  if (!original && !latam && orig !== "es") {
    original = pickBest(eligible.filter((video) => video.iso_639_1 === "en"));
  }

  if (original && latam && original.key === latam.key) {
    latam = null;
  }

  return {
    original: toTrailerLink(original),
    latam: toTrailerLink(latam),
  };
}
