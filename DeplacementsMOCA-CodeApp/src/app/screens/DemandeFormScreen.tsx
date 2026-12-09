import { useEffect, useMemo, useState } from 'react';
import type { Carte, CurrentUser, DemandeDetail, Repository, ServiceComplementaire, Statut, Transport } from '../data/types';
import { SERVICE_TYPE, STATUT, TRANSPORT, TRANSPORT_LABEL } from '../data/types';
import { Field, Icon, StatusBadge, Toggle, transportIcon } from '../components/ui';
import { durationLabel, fmtDate, fmtDateTime, fromLocalInput, toDateInput, toLocalInput } from '../format';

interface Props {
  repo: Repository;
  user: CurrentUser;
  existing?: DemandeDetail | null;
  onCancel: () => void;
  onSaved: (id: string) => void;
}

type CarteMode = 'none' | 'existing' | 'new';
interface SvcState { on: boolean; debut: string; fin: string; preferences: string; id?: string }

function svcFrom(detail: DemandeDetail | null | undefined, type: number, on: boolean): SvcState {
  const s = detail?.services.find((x) => x.type === type);
  const isHotel = type === SERVICE_TYPE.Hotel;
  return {
    on,
    id: s?.id,
    debut: s ? (isHotel ? toDateInput(s.debut) : toLocalInput(s.debut)) : '',
    fin: s ? (isHotel ? toDateInput(s.fin) : toLocalInput(s.fin)) : '',
    preferences: s?.preferences ?? '',
  };
}

export function DemandeFormScreen({ repo, user, existing, onCancel, onSaved }: Props) {
  const d = existing?.demande;
  const [objet, setObjet] = useState(d?.objet ?? '');
  const [villeDepart, setVilleDepart] = useState(d?.villeDepart ?? '');
  const [villeArrivee, setVilleArrivee] = useState(d?.villeArrivee ?? '');
  const [aller, setAller] = useState(toLocalInput(d?.aller));
  const [retour, setRetour] = useState(toLocalInput(d?.retour));
  const [transport, setTransport] = useState<Transport>(d?.transport ?? TRANSPORT.Train);
  const [commentaires, setCommentaires] = useState(d?.commentaires ?? '');

  const [cartes, setCartes] = useState<Carte[]>([]);
  const [carteMode, setCarteMode] = useState<CarteMode>(d?.carteId ? 'existing' : 'none');
  const [carteId, setCarteId] = useState<string>(d?.carteId ?? '');
  const [newCarte, setNewCarte] = useState({ nom: '', numero: '', expiration: '' });

  const [hotel, setHotel] = useState<SvcState>(svcFrom(existing, SERVICE_TYPE.Hotel, d?.hotelRequis ?? false));
  const [vehicule, setVehicule] = useState<SvcState>(svcFrom(existing, SERVICE_TYPE.Vehicule, d?.vehiculeRequis ?? false));

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [attempted, setAttempted] = useState(false);

  useEffect(() => { repo.listMesCartes(user).then(setCartes).catch(() => setCartes([])); }, [repo, user]);

  const cartesDuType = useMemo(() => cartes.filter((c) => c.type === transport), [cartes, transport]);

  // Si on change de mode de transport, la carte choisie peut ne plus correspondre.
  useEffect(() => {
    if (carteMode === 'existing' && carteId && !cartesDuType.some((c) => c.id === carteId) && cartes.length) setCarteId('');
  }, [transport, cartesDuType, carteId, carteMode, cartes.length]);

  // Pré-remplit les dates des services à partir du trajet.
  const enableHotel = (on: boolean) => setHotel((h) => ({ ...h, on, debut: h.debut || aller.slice(0, 10), fin: h.fin || retour.slice(0, 10) }));
  const enableVehicule = (on: boolean) => setVehicule((v) => ({ ...v, on, debut: v.debut || aller, fin: v.fin || retour }));

  const selectedCarte = carteMode === 'existing' ? cartes.find((c) => c.id === carteId) : null;
  const carteExpireAvant = selectedCarte?.expiration && aller && new Date(selectedCarte.expiration) < new Date(aller);

  function validate(): boolean {
    const e: Record<string, string> = {};
    if (!objet.trim()) e.objet = "Indiquez l'objet du déplacement.";
    if (!villeDepart.trim()) e.villeDepart = 'Ville de départ obligatoire.';
    if (!villeArrivee.trim()) e.villeArrivee = "Ville d'arrivée obligatoire.";
    if (!aller) e.aller = "Date et heure de l'aller obligatoires.";
    if (aller && retour && new Date(retour) <= new Date(aller)) e.retour = "Le retour doit être postérieur à l'aller.";
    if (carteMode === 'existing' && !carteId) e.carte = 'Sélectionnez une carte ou choisissez « Aucune ».';
    if (carteMode === 'new') {
      if (!newCarte.nom.trim()) e.carteNom = 'Nom de la carte obligatoire.';
      if (!newCarte.numero.trim()) e.carteNumero = 'Numéro obligatoire.';
    }
    for (const [key, s] of [['hotel', hotel], ['vehicule', vehicule]] as const) {
      if (!s.on) continue;
      if (!s.debut) e[`${key}Debut`] = 'Date de début obligatoire.';
      if (!s.fin) e[`${key}Fin`] = 'Date de fin obligatoire.';
      if (s.debut && s.fin && new Date(s.fin) < new Date(s.debut)) e[`${key}Fin`] = 'La fin doit suivre le début.';
    }
    if ((hotel.on || vehicule.on) && !villeArrivee.trim()) e.villeArrivee = "La ville d'arrivée sert aussi pour l'hôtel et le véhicule.";
    setErrors((prev) => (JSON.stringify(prev) === JSON.stringify(e) ? prev : e));
    return Object.keys(e).length === 0;
  }

  // Après une première tentative, les erreurs se mettent à jour au fil de la saisie.
  useEffect(() => { if (attempted) validate(); });

  async function submit(statut: Statut) {
    setSaveError('');
    setAttempted(true);
    if (!validate()) { window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    setSaving(true);
    try {
      let finalCarteId: string | null = carteMode === 'existing' ? carteId : null;
      if (carteMode === 'new') {
        const c = await repo.createCarte(user, { nom: newCarte.nom, numero: newCarte.numero, type: transport, expiration: fromLocalInput(newCarte.expiration) });
        finalCarteId = c.id ?? null;
        setCartes((cs) => [...cs, c]);
      }
      const services: ServiceComplementaire[] = [];
      if (hotel.on) services.push({ id: hotel.id, type: SERVICE_TYPE.Hotel, ville: villeArrivee, debut: fromLocalInput(hotel.debut)!, fin: fromLocalInput(hotel.fin)!, preferences: hotel.preferences });
      if (vehicule.on) services.push({ id: vehicule.id, type: SERVICE_TYPE.Vehicule, ville: villeArrivee, debut: fromLocalInput(vehicule.debut)!, fin: fromLocalInput(vehicule.fin)!, preferences: vehicule.preferences });

      const id = await repo.saveDemande(user, {
        id: d?.id,
        objet, villeDepart, villeArrivee,
        aller: fromLocalInput(aller)!, retour: fromLocalInput(retour),
        transport, hotelRequis: hotel.on, vehiculeRequis: vehicule.on,
        commentaires, statut, carteId: finalCarteId, createdOn: d?.createdOn,
      }, services);
      onSaved(id);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : String(err));
    } finally {
      setSaving(false);
    }
  }

  const isEdit = Boolean(d?.id);
  const currentStatut = d?.statut ?? STATUT.Brouillon;
  const nbErrors = Object.keys(errors).length;

  return (
    <div className="screen">
      <div className="page-head">
        <button className="btn btn-ghost" onClick={onCancel}><Icon name="back" /> Retour</button>
        <div>
          <p className="eyebrow">{isEdit ? 'Modifier la demande' : 'Nouvelle demande'}</p>
          <h1>{isEdit ? d!.objet : 'Demande de déplacement'}</h1>
        </div>
        {isEdit && <StatusBadge statut={currentStatut} />}
      </div>

      {nbErrors > 0 && <div className="alert alert-danger"><Icon name="info" /> {nbErrors} champ{nbErrors > 1 ? 's' : ''} à corriger avant d'enregistrer.</div>}
      {saveError && <div className="alert alert-danger"><Icon name="info" /> Enregistrement impossible : {saveError}</div>}

      <div className="form-layout">
        <div className="form-main">
          <section className="card">
            <h2 className="card-title"><span className="step">1</span> Le déplacement</h2>
            <Field label="Objet" required error={errors.objet}>
              <input value={objet} onChange={(e) => setObjet(e.target.value)} placeholder="Ex. Atelier client, séminaire, salon…" maxLength={850} />
            </Field>
            <div className="grid-2">
              <Field label="Ville de départ" required error={errors.villeDepart}>
                <input value={villeDepart} onChange={(e) => setVilleDepart(e.target.value)} placeholder="Ex. Paris" maxLength={150} />
              </Field>
              <Field label="Ville d'arrivée" required error={errors.villeArrivee}>
                <input value={villeArrivee} onChange={(e) => setVilleArrivee(e.target.value)} placeholder="Ex. Lyon" maxLength={150} />
              </Field>
            </div>
            <div className="grid-2">
              <Field label="Aller – date et heure" required error={errors.aller}>
                <input type="datetime-local" value={aller} onChange={(e) => setAller(e.target.value)} />
              </Field>
              <Field label="Retour – date et heure" hint="Laisser vide pour un aller simple" error={errors.retour}>
                <input type="datetime-local" value={retour} min={aller} onChange={(e) => setRetour(e.target.value)} />
              </Field>
            </div>
          </section>

          <section className="card">
            <h2 className="card-title"><span className="step">2</span> Mode de transport</h2>
            <div className="segmented" role="radiogroup" aria-label="Mode de transport">
              {[TRANSPORT.Train, TRANSPORT.Avion].map((t) => (
                <button key={t} type="button" role="radio" aria-checked={transport === t} className={transport === t ? 'active' : ''} onClick={() => setTransport(t)}>
                  <Icon name={transportIcon(t)} size={22} /> {TRANSPORT_LABEL[t]}
                </button>
              ))}
            </div>

            <div className="subsection">
              <h3><Icon name="card" /> Carte d'abonnement <span className="optional">facultatif</span></h3>
              <div className="radio-row">
                {([['none', 'Aucune'], ['existing', 'Utiliser une de mes cartes'], ['new', 'Ajouter une nouvelle carte']] as const).map(([k, l]) => (
                  <label key={k} className={`radio-pill${carteMode === k ? ' active' : ''}`}>
                    <input type="radio" name="cartemode" checked={carteMode === k} onChange={() => setCarteMode(k)} /> {l}
                  </label>
                ))}
              </div>
              {carteMode === 'existing' && (
                cartesDuType.length === 0 ? (
                  <p className="muted small">Vous n'avez aucune carte {TRANSPORT_LABEL[transport].toLowerCase()} enregistrée. Choisissez « Ajouter une nouvelle carte ».</p>
                ) : (
                  <Field label={`Carte ${TRANSPORT_LABEL[transport].toLowerCase()}`} error={errors.carte}>
                    <select value={carteId} onChange={(e) => setCarteId(e.target.value)}>
                      <option value="">— Sélectionner —</option>
                      {cartesDuType.map((c) => <option key={c.id} value={c.id}>{c.nom} · n° {c.numero}{c.expiration ? ` · exp. ${fmtDate(c.expiration)}` : ''}</option>)}
                    </select>
                  </Field>
                )
              )}
              {carteExpireAvant && <div className="alert alert-warning small"><Icon name="info" /> Cette carte expire avant la date de départ.</div>}
              {carteMode === 'new' && (
                <div className="grid-3">
                  <Field label="Nom de la carte" required error={errors.carteNom}><input value={newCarte.nom} onChange={(e) => setNewCarte({ ...newCarte, nom: e.target.value })} placeholder={transport === TRANSPORT.Train ? 'Ex. Carte Avantage' : 'Ex. Flying Blue'} /></Field>
                  <Field label="Numéro" required error={errors.carteNumero}><input value={newCarte.numero} onChange={(e) => setNewCarte({ ...newCarte, numero: e.target.value })} /></Field>
                  <Field label="Date d'expiration"><input type="date" value={newCarte.expiration} onChange={(e) => setNewCarte({ ...newCarte, expiration: e.target.value })} /></Field>
                </div>
              )}
            </div>
          </section>

          <section className="card">
            <h2 className="card-title"><span className="step">3</span> Services sur place {villeArrivee && <span className="muted"> · {villeArrivee}</span>}</h2>
            <div className="grid-2">
              <Toggle icon="hotel" label="Réserver un hôtel" description="Nuitées dans la ville d'arrivée" checked={hotel.on} onChange={enableHotel} />
              <Toggle icon="car" label="Réserver un véhicule" description="Location dans la ville d'arrivée" checked={vehicule.on} onChange={enableVehicule} />
            </div>
            {hotel.on && (
              <div className="service-block">
                <h3><Icon name="hotel" /> Hôtel</h3>
                <div className="grid-3">
                  <Field label="Arrivée" required error={errors.hotelDebut}><input type="date" value={hotel.debut} onChange={(e) => setHotel({ ...hotel, debut: e.target.value })} /></Field>
                  <Field label="Départ" required error={errors.hotelFin}><input type="date" value={hotel.fin} min={hotel.debut} onChange={(e) => setHotel({ ...hotel, fin: e.target.value })} /></Field>
                  <Field label="Préférences"><input value={hotel.preferences} onChange={(e) => setHotel({ ...hotel, preferences: e.target.value })} placeholder="Quartier, type de chambre…" /></Field>
                </div>
              </div>
            )}
            {vehicule.on && (
              <div className="service-block">
                <h3><Icon name="car" /> Véhicule</h3>
                <div className="grid-3">
                  <Field label="Prise en charge" required error={errors.vehiculeDebut}><input type="datetime-local" value={vehicule.debut} onChange={(e) => setVehicule({ ...vehicule, debut: e.target.value })} /></Field>
                  <Field label="Restitution" required error={errors.vehiculeFin}><input type="datetime-local" value={vehicule.fin} min={vehicule.debut} onChange={(e) => setVehicule({ ...vehicule, fin: e.target.value })} /></Field>
                  <Field label="Préférences"><input value={vehicule.preferences} onChange={(e) => setVehicule({ ...vehicule, preferences: e.target.value })} placeholder="Catégorie, boîte auto…" /></Field>
                </div>
              </div>
            )}
          </section>

          <section className="card">
            <h2 className="card-title"><span className="step">4</span> Commentaires</h2>
            <Field label="Informations complémentaires">
              <textarea rows={4} value={commentaires} onChange={(e) => setCommentaires(e.target.value)} placeholder="Contraintes horaires, besoins particuliers…" maxLength={4000} />
            </Field>
          </section>
        </div>

        <aside className="form-aside">
          <div className="card sticky">
            <p className="eyebrow">Aperçu</p>
            <div className="preview-route">
              <div><small>Départ</small><strong>{villeDepart || '—'}</strong></div>
              <span className="preview-icon"><Icon name={transportIcon(transport)} size={22} /></span>
              <div className="right"><small>Arrivée</small><strong>{villeArrivee || '—'}</strong></div>
            </div>
            <dl className="facts">
              <dt>Aller</dt><dd>{fmtDateTime(fromLocalInput(aller))}</dd>
              <dt>Retour</dt><dd>{retour ? fmtDateTime(fromLocalInput(retour)) : '—'}</dd>
              <dt>Durée</dt><dd>{aller ? durationLabel(fromLocalInput(aller), fromLocalInput(retour)) : '—'}</dd>
              <dt>Carte</dt><dd>{carteMode === 'none' ? 'Aucune' : carteMode === 'new' ? (newCarte.nom || 'Nouvelle carte') : (selectedCarte?.nom ?? '—')}</dd>
              <dt>Services</dt><dd>{[hotel.on && 'Hôtel', vehicule.on && 'Véhicule'].filter(Boolean).join(' + ') || 'Aucun'}</dd>
            </dl>
            <div className="aside-actions">
              <button className="btn btn-primary btn-block" disabled={saving} onClick={() => submit(STATUT.Soumise)}>
                <Icon name="send" /> {saving ? 'Enregistrement…' : currentStatut === STATUT.Soumise ? 'Enregistrer les modifications' : 'Soumettre la demande'}
              </button>
              {currentStatut === STATUT.Brouillon && (
                <button className="btn btn-secondary btn-block" disabled={saving} onClick={() => submit(STATUT.Brouillon)}><Icon name="save" /> Enregistrer en brouillon</button>
              )}
              <button className="btn btn-ghost btn-block" disabled={saving} onClick={onCancel}>Annuler</button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
