import type { DemandeDetail } from '../data/types';
import { SERVICE_LABEL, SERVICE_TYPE, TRANSPORT_LABEL } from '../data/types';
import { Icon, StatusBadge, canEdit, transportIcon } from '../components/ui';
import { durationLabel, fmtDate, fmtDateTime } from '../format';

interface Props {
  detail: DemandeDetail | null;
  loading: boolean;
  error?: string;
  justSaved?: boolean;
  onBack: () => void;
  onEdit: () => void;
}

export function RecapScreen({ detail, loading, error, justSaved, onBack, onEdit }: Props) {
  if (loading) return <div className="screen"><div className="skeleton tall" /></div>;
  if (error || !detail) return (
    <div className="screen">
      <button className="btn btn-ghost" onClick={onBack}><Icon name="back" /> Retour</button>
      <div className="alert alert-danger"><Icon name="info" /> {error ?? 'Demande introuvable.'}</div>
    </div>
  );

  const { demande: d, services, carte } = detail;
  const editable = canEdit(d.statut);

  return (
    <div className="screen">
      <div className="page-head">
        <button className="btn btn-ghost" onClick={onBack}><Icon name="back" /> Mes demandes</button>
        <div>
          <p className="eyebrow">Récapitulatif</p>
          <h1>{d.objet}</h1>
        </div>
        <div className="head-actions">
          <StatusBadge statut={d.statut} />
          {editable && <button className="btn btn-primary" onClick={onEdit}><Icon name="edit" /> Modifier</button>}
        </div>
      </div>

      {justSaved && <div className="alert alert-success"><Icon name="check" /> Demande enregistrée.</div>}
      {!editable && <div className="alert alert-info"><Icon name="info" /> Cette demande a été traitée : elle n'est plus modifiable.</div>}

      <section className="ticket">
        <div className="ticket-main">
          <div className="ticket-city">
            <small>Départ</small>
            <strong>{d.villeDepart}</strong>
            <span>{fmtDateTime(d.aller)}</span>
          </div>
          <div className="ticket-line">
            <span className="ticket-mode"><Icon name={transportIcon(d.transport)} size={26} /></span>
            <small>{TRANSPORT_LABEL[d.transport]} · {durationLabel(d.aller, d.retour)}</small>
          </div>
          <div className="ticket-city right">
            <small>Arrivée</small>
            <strong>{d.villeArrivee}</strong>
            <span>{d.retour ? `Retour ${fmtDateTime(d.retour)}` : 'Aller simple'}</span>
          </div>
        </div>
      </section>

      <div className="recap-grid">
        <section className="card">
          <h2 className="card-title"><Icon name="card" /> Carte d'abonnement</h2>
          {carte ? (
            <div className="member-card">
              <span className="member-type"><Icon name={transportIcon(carte.type)} /> {TRANSPORT_LABEL[carte.type]}</span>
              <strong>{carte.nom}</strong>
              <span className="mono">{carte.numero}</span>
              <small>{carte.expiration ? `Expire le ${fmtDate(carte.expiration)}` : "Sans date d'expiration"}</small>
            </div>
          ) : <p className="muted">Aucune carte d'abonnement utilisée.</p>}
        </section>

        <section className="card">
          <h2 className="card-title"><Icon name="pin" /> Services à {d.villeArrivee}</h2>
          {services.length === 0 ? <p className="muted">Ni hôtel ni véhicule demandé.</p> : (
            <ul className="service-list">
              {services.map((s) => (
                <li key={s.id ?? s.type}>
                  <span className="service-icon"><Icon name={s.type === SERVICE_TYPE.Hotel ? 'hotel' : 'car'} size={22} /></span>
                  <div>
                    <strong>{SERVICE_LABEL[s.type]}</strong>
                    <span>{s.type === SERVICE_TYPE.Hotel ? `Du ${fmtDate(s.debut)} au ${fmtDate(s.fin)}` : `${fmtDateTime(s.debut)} → ${fmtDateTime(s.fin)}`}</span>
                    {s.preferences && <small>Préférences : {s.preferences}</small>}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card span-2">
          <h2 className="card-title"><Icon name="comment" /> Commentaires</h2>
          <p className={d.commentaires ? 'prewrap' : 'muted'}>{d.commentaires || 'Aucun commentaire.'}</p>
          <p className="muted small">Créée le {fmtDateTime(d.createdOn)}{d.modifiedOn ? ` · modifiée le ${fmtDateTime(d.modifiedOn)}` : ''}</p>
        </section>
      </div>
    </div>
  );
}
