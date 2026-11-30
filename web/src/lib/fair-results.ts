// History is append-ordered by the server. A new baseline starts a new comparison.
export function latestComparison<T extends { secured: boolean }>(items: readonly T[]) {
  const latest = items.at(-1);
  return { latest, before: items.findLast((item) => !item.secured), after: latest?.secured ? latest : undefined };
}

export function severityLabel(value: string): string {
  const labels: Record<string, string> = {
    critical: "Crítica",
    critica: "Crítica",
    crítica: "Crítica",
    high: "Alta",
    alta: "Alta",
    alto: "Alta",
    medium: "Media",
    media: "Media",
    medio: "Media",
    low: "Baja",
    baja: "Baja",
    bajo: "Baja",
    informational: "Informativa",
    info: "Informativa",
    informativa: "Informativa",
  };
  return labels[value.trim().toLowerCase()] ?? "Sin clasificar";
}

export function severityCounts(items: readonly { severity: string }[]) {
  const counts: Record<string, number> = {
    Crítica: 0,
    Alta: 0,
    Media: 0,
    Baja: 0,
    Informativa: 0,
    "Sin clasificar": 0,
  };
  for (const item of items) counts[severityLabel(item.severity)] += 1;
  return counts;
}
