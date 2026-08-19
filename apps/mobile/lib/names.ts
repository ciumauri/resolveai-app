/** Nome curto para UI: primeiro + último (ignora nomes do meio). */
export function shortDisplayName(full?: string | null, fallback = "Conta"): string {
  const raw = (full || "").trim();
  if (!raw) return fallback;
  const parts = raw.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0];
  if (parts.length === 2) return `${parts[0]} ${parts[1]}`;

  // Prefer last surname without middle names / particles: "de Oliveira" → "Oliveira"
  const last = parts[parts.length - 1];
  return `${parts[0]} ${last}`;
}

export function initialsFromName(full?: string | null): string {
  const short = shortDisplayName(full, "?");
  return (
    short
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0])
      .join("")
      .toUpperCase() || "??"
  );
}
