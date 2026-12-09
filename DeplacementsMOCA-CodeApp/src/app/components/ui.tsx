import type { ReactNode } from 'react';
import type { Statut, Transport } from '../data/types';
import { STATUT, STATUT_LABEL, TRANSPORT } from '../data/types';

const paths: Record<string, ReactNode> = {
  train: <><rect x="5" y="3" width="14" height="14" rx="3" /><path d="M5 11h14M9 21l-2-4m10 4-2-4" /><circle cx="9" cy="14" r=".8" /><circle cx="15" cy="14" r=".8" /></>,
  plane: <path d="M10.5 21 12 17l7-1v-2l-7-3V5a1.5 1.5 0 0 0-3 0v6l-7 3v2l7 1 1.5 4z" />,
  hotel: <><path d="M3 20V6m0 8h18v6M3 10h7a3 3 0 0 1 3 3v1" /><circle cx="7" cy="12" r="1.5" /></>,
  car: <><path d="M5 17h14v-5l-2-5H7l-2 5v5z" /><circle cx="8" cy="17" r="2" /><circle cx="16" cy="17" r="2" /><path d="M5 12h14" /></>,
  plus: <path d="M12 5v14M5 12h14" />,
  edit: <path d="M4 20h4L19 9l-4-4L4 16v4zM14 6l4 4" />,
  back: <path d="M15 6l-6 6 6 6" />,
  card: <><rect x="3" y="6" width="18" height="12" rx="2" /><path d="M3 10h18M7 15h4" /></>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4m8-4v4" /></>,
  pin: <><path d="M12 21s-7-6.5-7-12a7 7 0 0 1 14 0c0 5.5-7 12-7 12z" /><circle cx="12" cy="9" r="2.5" /></>,
  arrow: <path d="M5 12h14m-5-5 5 5-5 5" />,
  search: <><circle cx="11" cy="11" r="6" /><path d="m20 20-4.5-4.5" /></>,
  check: <path d="m5 12 5 5 9-10" />,
  send: <path d="M4 12 20 4l-4 16-4-7-8-1z" />,
  save: <><path d="M5 4h11l3 3v13H5z" /><path d="M8 4v5h7V4M8 20v-6h8v6" /></>,
  comment: <path d="M4 5h16v11H9l-5 4V5z" />,
  info: <><circle cx="12" cy="12" r="9" /><path d="M12 11v5m0-8v.5" /></>,
};

export function Icon({ name, size = 18 }: { name: keyof typeof paths | string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>
  );
}

export const transportIcon = (t: Transport) => (t === TRANSPORT.Avion ? 'plane' : 'train');

const tone: Record<number, string> = {
  [STATUT.Brouillon]: 'neutral',
  [STATUT.Soumise]: 'info',
  [STATUT.Approuvee]: 'success',
  [STATUT.Refusee]: 'danger',
  [STATUT.Annulee]: 'muted',
};

export function StatusBadge({ statut }: { statut: Statut }) {
  return <span className={`badge badge-${tone[statut] ?? 'neutral'}`}>{STATUT_LABEL[statut] ?? '—'}</span>;
}

export function Field({ label, hint, error, children, required }: { label: string; hint?: string; error?: string; children: ReactNode; required?: boolean }) {
  return (
    <label className={`field${error ? ' has-error' : ''}`}>
      <span className="field-label">{label}{required && <span className="req" aria-hidden="true"> *</span>}</span>
      {children}
      {error ? <span className="field-error">{error}</span> : hint ? <span className="field-hint">{hint}</span> : null}
    </label>
  );
}

export function Toggle({ checked, onChange, label, description, icon }: { checked: boolean; onChange: (v: boolean) => void; label: string; description?: string; icon?: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} className={`toggle-card${checked ? ' on' : ''}`} onClick={() => onChange(!checked)}>
      {icon && <span className="toggle-icon"><Icon name={icon} size={22} /></span>}
      <span className="toggle-text"><strong>{label}</strong>{description && <small>{description}</small>}</span>
      <span className="switch" aria-hidden="true"><span /></span>
    </button>
  );
}

export const canEdit = (s: Statut) => s === STATUT.Brouillon || s === STATUT.Soumise;
