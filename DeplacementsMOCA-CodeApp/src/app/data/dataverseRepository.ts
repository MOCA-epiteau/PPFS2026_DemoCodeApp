import { getContext } from '@microsoft/power-apps/app';
import { CarteService, DemandeService, ServiceCompService } from './generatedBindings';
import type { CrudService, OperationResult } from './generatedBindings';
import type {
  Carte, CurrentUser, Demande, DemandeDetail, Repository, ServiceComplementaire,
  ServiceType, Statut, Transport,
} from './types';
import { SERVICE_LABEL } from './types';

// Noms vérifiés dans l'organisation org30cab840 (solution MOCA_Deplacement).
const T = {
  demandeSet: 'modep_demandedeplacements',
  carteSet: 'modep_carteabonnements',
  // Propriétés de navigation (schema name des lookups) pour @odata.bind
  navDemandeur: 'modep_Demandeur',
  navCarte: 'modep_Carte_abonnement',
  navTitulaire: 'modep_Titulaire',
  navDemande: 'modep_Demande',
  carteExpiration: 'modep_date_d_expiration_49741ea32217ef6f',
};

function unwrap<T>(r: OperationResult<T>, what: string): T {
  if (!r || !r.success) {
    const err = r?.error as { message?: string } | undefined;
    throw new Error(`${what} : ${err?.message ?? 'erreur inconnue'}`);
  }
  return r.data;
}

const s = (v: unknown) => (v == null ? '' : String(v));

function toDemande(r: Record<string, unknown>): Demande {
  return {
    id: s(r.modep_demandedeplacementid),
    objet: s(r.modep_name),
    villeDepart: s(r.modep_ville_depart),
    villeArrivee: s(r.modep_ville_arrivee),
    aller: s(r.modep_date_heure_aller),
    retour: (r.modep_date_heure_retour as string) ?? null,
    transport: Number(r.modep_transport) as Transport,
    hotelRequis: Boolean(r.modep_hotel_requis),
    vehiculeRequis: Boolean(r.modep_vehicule_requis),
    commentaires: s(r.modep_commentaires),
    statut: Number(r.modep_statut_demande) as Statut,
    carteId: (r._modep_carte_abonnement_value as string) ?? null,
    carteNom: (r['_modep_carte_abonnement_value@OData.Community.Display.V1.FormattedValue'] as string) ?? null,
    createdOn: s(r.createdon),
    modifiedOn: s(r.modifiedon),
  };
}

function toCarte(r: Record<string, unknown>): Carte {
  return {
    id: s(r.modep_carteabonnementid),
    nom: s(r.modep_nom) || s(r.modep_name),
    type: Number(r.modep_type_de_carte) as Transport,
    numero: s(r.modep_numero),
    expiration: (r[T.carteExpiration] as string) ?? null,
  };
}

function toService(r: Record<string, unknown>): ServiceComplementaire {
  return {
    id: s(r.modep_servicecomplementaireid),
    demandeId: s(r._modep_demande_value),
    type: Number(r.modep_type_de_service) as ServiceType,
    ville: s(r.modep_ville),
    debut: s(r.modep_date_debut),
    fin: s(r.modep_date_fin),
    preferences: s(r.modep_preferences),
  };
}

const DEMANDE_SELECT = [
  'modep_demandedeplacementid', 'modep_name', 'modep_ville_depart', 'modep_ville_arrivee',
  'modep_date_heure_aller', 'modep_date_heure_retour', 'modep_transport', 'modep_hotel_requis',
  'modep_vehicule_requis', 'modep_commentaires', 'modep_statut_demande',
  '_modep_carte_abonnement_value', 'createdon', 'modifiedon',
];
const CARTE_SELECT = ['modep_carteabonnementid', 'modep_name', 'modep_nom', 'modep_type_de_carte', 'modep_numero', T.carteExpiration];
const SERVICE_SELECT = [
  'modep_servicecomplementaireid', '_modep_demande_value', 'modep_type_de_service', 'modep_ville',
  'modep_date_debut', 'modep_date_fin', 'modep_preferences',
];

function demandePayload(user: CurrentUser, d: Demande, isNew: boolean): Record<string, unknown> {
  const p: Record<string, unknown> = {
    modep_name: d.objet.trim(),
    modep_ville_depart: d.villeDepart.trim(),
    modep_ville_arrivee: d.villeArrivee.trim(),
    modep_date_heure_aller: d.aller,
    modep_date_heure_retour: d.retour || null,
    modep_transport: d.transport,
    modep_hotel_requis: d.hotelRequis,
    modep_vehicule_requis: d.vehiculeRequis,
    modep_commentaires: d.commentaires ?? '',
    modep_statut_demande: d.statut,
  };
  if (isNew) p[`${T.navDemandeur}@odata.bind`] = `/systemusers(${user.id})`;
  if (d.carteId) p[`${T.navCarte}@odata.bind`] = `/${T.carteSet}(${d.carteId})`;
  else if (!isNew) p[`${T.navCarte}@odata.bind`] = null; // retire la carte
  return p;
}

function servicePayload(demandeId: string, sv: ServiceComplementaire, isNew: boolean): Record<string, unknown> {
  const p: Record<string, unknown> = {
    modep_name: `${SERVICE_LABEL[sv.type]} – ${sv.ville}`.slice(0, 850),
    modep_type_de_service: sv.type,
    modep_ville: sv.ville.trim(),
    modep_date_debut: sv.debut,
    modep_date_fin: sv.fin,
    modep_preferences: sv.preferences ?? '',
  };
  if (isNew) p[`${T.navDemande}@odata.bind`] = `/${T.demandeSet}(${demandeId})`;
  return p;
}

async function listServices(demandeId: string): Promise<ServiceComplementaire[]> {
  const rows = unwrap(
    await ServiceCompService.getAll({ select: SERVICE_SELECT, filter: `_modep_demande_value eq ${demandeId}` }),
    'Lecture des services',
  );
  return rows.map(toService);
}

function idOf(created: Record<string, unknown>, key: string): string {
  const id = created?.[key];
  if (!id) throw new Error("L'enregistrement a été créé mais son identifiant n'a pas été renvoyé.");
  return String(id);
}

async function syncServices(svc: CrudService, demandeId: string, wanted: ServiceComplementaire[]) {
  const existing = await listServices(demandeId);
  for (const type of [...new Set([...existing.map((e) => e.type), ...wanted.map((w) => w.type)])]) {
    const cur = existing.find((e) => e.type === type);
    const next = wanted.find((w) => w.type === type);
    if (next && cur?.id) unwrap(await svc.update(cur.id, servicePayload(demandeId, next, false)), 'Mise à jour du service');
    else if (next) unwrap(await svc.create(servicePayload(demandeId, next, true)), 'Création du service');
    else if (cur?.id) await svc.delete(cur.id);
  }
}

export const dataverseRepository: Repository = {
  async getCurrentUser() {
    const ctx = await getContext();
    const id = ctx.user.systemUserId;
    if (!id) throw new Error("Impossible d'identifier votre utilisateur Dataverse (systemUserId absent).");
    return { id, fullName: ctx.user.fullName };
  },

  async listMesDemandes(user) {
    const rows = unwrap(
      await DemandeService.getAll({
        select: DEMANDE_SELECT,
        filter: `_modep_demandeur_value eq ${user.id}`,
        orderBy: ['createdon desc'],
        top: 500,
      }),
      'Lecture des demandes',
    );
    return rows.map(toDemande);
  },

  async getDemande(id): Promise<DemandeDetail> {
    const demande = toDemande(unwrap(await DemandeService.get(id, { select: DEMANDE_SELECT }), 'Lecture de la demande'));
    const services = await listServices(id);
    let carte: Carte | null = null;
    if (demande.carteId) {
      const r = await CarteService.get(demande.carteId, { select: CARTE_SELECT });
      if (r.success) carte = toCarte(r.data);
    }
    return { demande, services, carte };
  },

  async saveDemande(user, demande, services) {
    let id = demande.id;
    if (id) {
      unwrap(await DemandeService.update(id, demandePayload(user, demande, false)), 'Mise à jour de la demande');
    } else {
      const created = unwrap(await DemandeService.create(demandePayload(user, demande, true)), 'Création de la demande');
      id = idOf(created, 'modep_demandedeplacementid');
    }
    await syncServices(ServiceCompService, id, services);
    return id;
  },

  async listMesCartes(user) {
    const rows = unwrap(
      await CarteService.getAll({ select: CARTE_SELECT, filter: `_modep_titulaire_value eq ${user.id}`, orderBy: ['modep_nom asc'] }),
      'Lecture des cartes',
    );
    return rows.map(toCarte);
  },

  async createCarte(user, carte) {
    const created = unwrap(
      await CarteService.create({
        modep_name: carte.nom.trim(),
        modep_nom: carte.nom.trim(),
        modep_numero: carte.numero.trim(),
        modep_type_de_carte: carte.type,
        [T.carteExpiration]: carte.expiration || null,
        [`${T.navTitulaire}@odata.bind`]: `/systemusers(${user.id})`,
      }),
      'Création de la carte',
    );
    return { ...carte, id: idOf(created, 'modep_carteabonnementid') };
  },
};
