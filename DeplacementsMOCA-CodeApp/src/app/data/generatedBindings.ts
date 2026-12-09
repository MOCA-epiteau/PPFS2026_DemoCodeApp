// ---------------------------------------------------------------------------
// Point unique de liaison avec les services générés par le CLI Power Apps :
//   pa app add data-source --connector dataverse --table modep_demandedeplacement
//   pa app add data-source --connector dataverse --table modep_carteabonnement
//   pa app add data-source --connector dataverse --table modep_servicecomplementaire
// Si le CLI génère des noms de fichiers/classes différents, ajustez UNIQUEMENT les
// trois imports ci-dessous (regardez le contenu de src/generated/services/).
// ---------------------------------------------------------------------------
import { Modep_demandedeplacementsService } from '../../generated/services/Modep_demandedeplacementsService';
import { Modep_carteabonnementsService } from '../../generated/services/Modep_carteabonnementsService';
import { Modep_servicecomplementairesService } from '../../generated/services/Modep_servicecomplementairesService';

export interface OperationResult<T> {
  success: boolean;
  data: T;
  error?: unknown;
}

export interface GetAllOptions {
  select?: string[];
  filter?: string;
  orderBy?: string[];
  top?: number;
  expand?: string[];
}

/** Forme commune des services générés (create / get / getAll / update / delete). */
export interface CrudService {
  create(record: Record<string, unknown>): Promise<OperationResult<Record<string, unknown>>>;
  get(id: string, options?: GetAllOptions): Promise<OperationResult<Record<string, unknown>>>;
  getAll(options?: GetAllOptions): Promise<OperationResult<Record<string, unknown>[]>>;
  update(id: string, changes: Record<string, unknown>): Promise<OperationResult<unknown>>;
  delete(id: string): Promise<unknown>;
}

export const DemandeService = Modep_demandedeplacementsService as unknown as CrudService;
export const CarteService = Modep_carteabonnementsService as unknown as CrudService;
export const ServiceCompService = Modep_servicecomplementairesService as unknown as CrudService;
