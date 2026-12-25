const DATE_PREFIX = /^(\d{4})-(\d{2})-(\d{2})/;

export function parseDueDateInput(
  value: unknown
): { ok: true; value: string | null } | { ok: false } {
  if (value === null || value === "") {
    return { ok: true, value: null };
  }
  if (typeof value !== "string") {
    return { ok: false };
  }

  const match = value.match(DATE_PREFIX);
  if (!match) {
    return { ok: false };
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return { ok: false };
  }

  return { ok: true, value: `${match[1]}-${match[2]}-${match[3]}` };
}
