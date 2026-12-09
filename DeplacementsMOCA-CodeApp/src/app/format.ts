const dtf = new Intl.DateTimeFormat('fr-FR', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const df = new Intl.DateTimeFormat('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' });

export const fmtDateTime = (iso?: string | null) => (iso ? dtf.format(new Date(iso)) : '—');
export const fmtDate = (iso?: string | null) => (iso ? df.format(new Date(iso)) : '—');

/** ISO (UTC) -> valeur pour <input type="datetime-local"> en heure locale. */
export function toLocalInput(iso?: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}
export const toDateInput = (iso?: string | null) => toLocalInput(iso).slice(0, 10);

/** Valeur d'<input> locale -> ISO UTC ('' -> null). */
export function fromLocalInput(v: string): string | null {
  if (!v) return null;
  const d = new Date(v.length === 10 ? `${v}T12:00` : v);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

export function durationLabel(a?: string | null, b?: string | null): string {
  if (!a || !b) return 'Aller simple';
  const nights = Math.round((new Date(b).setHours(0, 0, 0, 0) - new Date(a).setHours(0, 0, 0, 0)) / 86400000);
  if (nights <= 0) return 'Aller-retour dans la journée';
  return `${nights + 1} jours · ${nights} nuit${nights > 1 ? 's' : ''}`;
}
