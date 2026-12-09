// Types métier de l'application « Demandes de déplacement ».
// Les valeurs numériques correspondent aux choix Dataverse (préfixe d'options MODEP 51530).

export const TRANSPORT = { Train: 515300000, Avion: 515300001 } as const;
export type Transport = (typeof TRANSPORT)[keyof typeof TRANSPORT];

export const STATUT = {
  Brouillon: 515300000,
  Soumise: 515300001,
  Approuvee: 515300002,
  Refusee: 515300003,
  Annulee: 515300004,
} as const;
export type Statut = (typeof STATUT)[keyof typeof STATUT];

export const SERVICE_TYPE = { Hotel: 515300000, Vehicule: 515300001 } as const;
export type ServiceType = (typeof SERVICE_TYPE)[keyof typeof SERVICE_TYPE];

export const TRANSPORT_LABEL: Record<Transport, string> = {
  [TRANSPORT.Train]: 'Train',
  [TRANSPORT.Avion]: 'Avion',
};

export const STATUT_LABEL: Record<Statut, string> = {
  [STATUT.Brouillon]: 'Brouillon',
  [STATUT.Soumise]: 'Soumise',
  [STATUT.Approuvee]: 'Approuvée',
  [STATUT.Refusee]: 'Refusée',
  [STATUT.Annulee]: 'Annulée',
};

export const SERVICE_LABEL: Record<ServiceType, string> = {
  [SERVICE_TYPE.Hotel]: 'Hôtel',
  [SERVICE_TYPE.Vehicule]: 'Véhicule',
};

export interface CurrentUser {
  id: string; // systemuserid Dataverse
  fullName: string;
}

export interface Demande {
  id?: string;
  objet: string;
  villeDepart: string;
  villeArrivee: string;
  aller: string; // ISO 8601
  retour?: string | null;
  transport: Transport;
  hotelRequis: boolean;
  vehiculeRequis: boolean;
  commentaires?: string;
  statut: Statut;
  carteId?: string | null;
  carteNom?: string | null;
  createdOn?: string;
  modifiedOn?: string;
}

export interface Carte {
  id?: string;
  nom: string;
  type: Transport;
  numero: string;
  expiration?: string | null; // ISO 8601
}

export interface ServiceComplementaire {
  id?: string;
  demandeId?: string;
  type: ServiceType;
  ville: string;
  debut: string; // ISO 8601
  fin: string; // ISO 8601
  preferences?: string;
}

export interface DemandeDetail {
  demande: Demande;
  services: ServiceComplementaire[];
  carte?: Carte | null;
}

/** Contrat d'accès aux données : implémenté par Dataverse (production) et par un mock (démo locale). */
export interface Repository {
  getCurrentUser(): Promise<CurrentUser>;
  listMesDemandes(user: CurrentUser): Promise<Demande[]>;
  getDemande(id: string): Promise<DemandeDetail>;
  /** Crée ou met à jour la demande puis synchronise ses services (hôtel / véhicule). Retourne l'id. */
  saveDemande(user: CurrentUser, demande: Demande, services: ServiceComplementaire[]): Promise<string>;
  listMesCartes(user: CurrentUser): Promise<Carte[]>;
  createCarte(user: CurrentUser, carte: Carte): Promise<Carte>;
}
