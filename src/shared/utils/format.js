const LANGUAGE_NAMES = {
  en: "Inglés",
  es: "Español",
  fr: "Francés",
  ja: "Japonés",
  ko: "Coreano",
  it: "Italiano",
  de: "Alemán",
  pt: "Portugués",
  zh: "Chino",
};

const voteFormatter = new Intl.NumberFormat("es-AR");
const releaseDateFormatter = new Intl.DateTimeFormat("es-AR", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

export function formatRuntime(minutes) {
  if (!minutes || minutes <= 0) return null;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest} min`;
  if (rest === 0) return `${hours} h`;
  return `${hours} h ${rest} min`;
}

export function formatVoteCount(count) {
  if (typeof count !== "number" || !Number.isFinite(count) || count <= 0) {
    return null;
  }
  return voteFormatter.format(count);
}

export function formatReleaseDate(dateStr) {
  if (typeof dateStr !== "string" || dateStr.trim() === "") return null;
  const parts = dateStr.split("-");
  if (parts.length !== 3) return dateStr.slice(0, 4);
  const [year, month, day] = parts.map(Number);
  if (!year || !month || !day) return dateStr.slice(0, 4);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (Number.isNaN(date.getTime())) return dateStr.slice(0, 4);
  return releaseDateFormatter.format(date).replace(/\.$/, "");
}

export function formatLanguageName(code) {
  if (typeof code !== "string" || code.trim() === "") return null;
  const normalized = code.trim().toLowerCase();
  return LANGUAGE_NAMES[normalized] || normalized.toUpperCase();
}
