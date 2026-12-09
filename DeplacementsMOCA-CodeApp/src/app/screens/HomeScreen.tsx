import { useMemo, useState } from 'react';
import type { CurrentUser, Demande, Statut } from '../data/types';
import { STATUT, STATUT_LABEL, TRANSPORT_LABEL } from '../data/types';
import { Icon, StatusBadge, transportIcon } from '../components/ui';
import { fmtDateTime } from '../format';

interface Props {
  user: CurrentUser;
  demandes: Demande[];
  loading: boolean;
  onNew: () => void;
  onOpen: (id: string) => void;
}

const FILTERS: Array<{ key: 'all' | Statut; label: string }> = [
  { key: 'all', label: 'Toutes' },
  { key: STATUT.Brouillon, label: STATUT_LABEL[STATUT.Brouillon] },
  { key: STATUT.Soumise, label: STATUT_LABEL[STATUT.Soumise] },
  { key: STATUT.Approuvee, label: STATUT_LABEL[STATUT.Approuvee] },
  { key: STATUT.Refusee, label: STATUT_LABEL[STATUT.Refusee] },
];

export function HomeScreen({ user, demandes, loading, onNew, onOpen }: Props) {
  const [filter, setFilter] = useState<'all' | Statut>('all');
  const [q, setQ] = useState('');
  const now = Date.now();

  const stats = useMemo(() => ({
    total: demandes.length,
    aVenir: demandes.filter((d) => new Date(d.aller).getTime() >= now && d.statut !== STATUT.Annulee && d.statut !== STATUT.Refusee).length,
    enAttente: demandes.filter((d) => d.statut === STATUT.Soumise).length,
    brouillons: demandes.filter((d) => d.statut === STATUT.Brouillon).length,
  }), [demandes, now]);

  const next = useMemo(() => demandes
    .filter((d) => new Date(d.aller).getTime() >= now && (d.statut === STATUT.Approuvee || d.statut === STATUT.Soumise))
    .sort((a, b) => a.aller.localeCompare(b.aller))[0], [demandes, now]);

  const rows = demandes.filter((d) => (filter === 'all' || d.statut === filter) &&
    (!q || `${d.objet} ${d.villeDepart} ${d.villeArrivee}`.toLowerCase().includes(q.toLowerCase())));

  const firstName = user.fullName.split(' ')[0];

  return (
    <div className="screen">
      <section className="hero">
        <div>
          <p className="eyebrow">Espace déplacements</p>
          <h1>Bonjour {firstName} 👋</h1>
          <p className="lead">Préparez vos déplacements professionnels : trajet en train ou en avion, carte d'abonnement, hôtel et véhicule sur place.</p>
          <button className="btn btn-primary btn-lg" onClick={onNew}><Icon name="plus" /> Nouvelle demande</button>
        </div>
        {next ? (
          <button className="next-trip" onClick={() => onOpen(next.id!)}>
            <span className="next-label">Prochain déplacement</span>
            <span className="next-route">{next.villeDepart} <Icon name="arrow" /> {next.villeArrivee}</span>
            <span className="next-meta"><Icon name={transportIcon(next.transport)} /> {fmtDateTime(next.aller)}</span>
            <StatusBadge statut={next.statut} />
          </button>
        ) : (
          <div className="next-trip empty"><span className="next-label">Prochain déplacement</span><span className="next-meta">Aucun déplacement planifié</span></div>
        )}
      </section>

      <section className="kpis">
        <Kpi label="Demandes" value={stats.total} icon="calendar" />
        <Kpi label="À venir" value={stats.aVenir} icon="arrow" />
        <Kpi label="En attente de validation" value={stats.enAttente} icon="send" />
        <Kpi label="Brouillons" value={stats.brouillons} icon="edit" />
      </section>

      <section className="panel">
        <header className="panel-head">
          <h2>Mes demandes</h2>
          <div className="toolbar">
            <div className="search"><Icon name="search" /><input placeholder="Rechercher (objet, ville)…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
            <div className="chips" role="tablist">
              {FILTERS.map((f) => (
                <button key={String(f.key)} role="tab" aria-selected={filter === f.key} className={`chip${filter === f.key ? ' active' : ''}`} onClick={() => setFilter(f.key)}>{f.label}</button>
              ))}
            </div>
          </div>
        </header>

        {loading ? (
          <div className="skeleton-list">{[0, 1, 2].map((i) => <div key={i} className="skeleton" />)}</div>
        ) : rows.length === 0 ? (
          <div className="empty-state">
            <Icon name="calendar" size={36} />
            <p>{demandes.length === 0 ? "Vous n'avez encore aucune demande de déplacement." : 'Aucune demande ne correspond à ces critères.'}</p>
            {demandes.length === 0 && <button className="btn btn-primary" onClick={onNew}><Icon name="plus" /> Créer ma première demande</button>}
          </div>
        ) : (
          <table className="table">
            <thead>
              <tr><th>Objet</th><th>Trajet</th><th>Départ</th><th>Transport</th><th>Services</th><th>Statut</th></tr>
            </thead>
            <tbody>
              {rows.map((d) => (
                <tr key={d.id} onClick={() => onOpen(d.id!)} tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && onOpen(d.id!)}>
                  <td className="strong">{d.objet}</td>
                  <td><span className="route">{d.villeDepart} <Icon name="arrow" size={14} /> {d.villeArrivee}</span></td>
                  <td>{fmtDateTime(d.aller)}</td>
                  <td><span className="pill"><Icon name={transportIcon(d.transport)} size={15} /> {TRANSPORT_LABEL[d.transport]}</span></td>
                  <td className="services-cell">
                    {d.hotelRequis && <span title="Hôtel"><Icon name="hotel" size={16} /></span>}
                    {d.vehiculeRequis && <span title="Véhicule"><Icon name="car" size={16} /></span>}
                    {!d.hotelRequis && !d.vehiculeRequis && <span className="muted">—</span>}
                  </td>
                  <td><StatusBadge statut={d.statut} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}

function Kpi({ label, value, icon }: { label: string; value: number; icon: string }) {
  return (
    <div className="kpi">
      <span className="kpi-icon"><Icon name={icon} /></span>
      <span className="kpi-value">{value}</span>
      <span className="kpi-label">{label}</span>
    </div>
  );
}
