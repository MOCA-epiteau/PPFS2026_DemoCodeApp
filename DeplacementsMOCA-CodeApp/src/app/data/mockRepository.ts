// Données de démonstration (localStorage) : `npm run dev -- --mode mock` ou VITE_DATA_MODE=mock.
import type { Carte, Demande, Repository, ServiceComplementaire } from './types';
import { SERVICE_TYPE, STATUT, TRANSPORT } from './types';

const KEY = 'modep-mock-v1';
interface Db { demandes: Demande[]; cartes: Carte[]; services: ServiceComplementaire[] }
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2));
const inDays = (d: number, h = 8) => { const x = new Date(); x.setDate(x.getDate() + d); x.setHours(h, 0, 0, 0); return x.toISOString(); };

function seed(): Db {
  const c1: Carte = { id: uid(), nom: 'Carte Avantage SNCF', type: TRANSPORT.Train, numero: '29090109876543', expiration: inDays(200) };
  const c2: Carte = { id: uid(), nom: 'Flying Blue', type: TRANSPORT.Avion, numero: 'FB-1234567', expiration: inDays(400) };
  const d1: Demande = { id: uid(), objet: 'Power Platform French Summit', villeDepart: 'Nantes', villeArrivee: 'Paris', aller: inDays(6, 7), retour: inDays(7, 19), transport: TRANSPORT.Train, hotelRequis: true, vehiculeRequis: false, commentaires: 'Proche du lieu de l’événement si possible.', statut: STATUT.Soumise, carteId: c1.id, carteNom: c1.nom, createdOn: inDays(-3) };
  const d2: Demande = { id: uid(), objet: 'Atelier client – Toulouse', villeDepart: 'Paris', villeArrivee: 'Toulouse', aller: inDays(15, 9), retour: inDays(16, 18), transport: TRANSPORT.Avion, hotelRequis: true, vehiculeRequis: true, statut: STATUT.Brouillon, carteId: null, createdOn: inDays(-1) };
  const d3: Demande = { id: uid(), objet: 'Comité de pilotage – Lyon', villeDepart: 'Paris', villeArrivee: 'Lyon', aller: inDays(-20, 8), retour: inDays(-20, 20), transport: TRANSPORT.Train, hotelRequis: false, vehiculeRequis: false, statut: STATUT.Approuvee, createdOn: inDays(-30) };
  return {
    cartes: [c1, c2],
    demandes: [d1, d2, d3],
    services: [
      { id: uid(), demandeId: d1.id, type: SERVICE_TYPE.Hotel, ville: 'Paris', debut: inDays(6, 18), fin: inDays(7, 10), preferences: 'Chambre calme' },
      { id: uid(), demandeId: d2.id, type: SERVICE_TYPE.Hotel, ville: 'Toulouse', debut: inDays(15, 18), fin: inDays(16, 10) },
      { id: uid(), demandeId: d2.id, type: SERVICE_TYPE.Vehicule, ville: 'Toulouse', debut: inDays(15, 11), fin: inDays(16, 16), preferences: 'Citadine électrique' },
    ],
  };
}
const load = (): Db => { try { const raw = localStorage.getItem(KEY); if (raw) return JSON.parse(raw); } catch { /* ignore */ } const db = seed(); save(db); return db; };
const save = (db: Db) => localStorage.setItem(KEY, JSON.stringify(db));
const wait = <T,>(v: T) => new Promise<T>((r) => setTimeout(() => r(v), 150));

export const mockRepository: Repository = {
  getCurrentUser: () => wait({ id: 'mock-user', fullName: 'Utilisateur de démonstration' }),
  listMesDemandes: () => wait([...load().demandes].sort((a, b) => (b.createdOn ?? '').localeCompare(a.createdOn ?? ''))),
  async getDemande(id) {
    const db = load();
    const demande = db.demandes.find((d) => d.id === id);
    if (!demande) throw new Error('Demande introuvable');
    return wait({ demande, services: db.services.filter((s) => s.demandeId === id), carte: db.cartes.find((c) => c.id === demande.carteId) ?? null });
  },
  async saveDemande(_u, demande, services) {
    const db = load();
    const id = demande.id ?? uid();
    const carte = db.cartes.find((c) => c.id === demande.carteId);
    const rec: Demande = { ...demande, id, carteNom: carte?.nom ?? null, createdOn: demande.createdOn || new Date().toISOString(), modifiedOn: new Date().toISOString() };
    db.demandes = [...db.demandes.filter((d) => d.id !== id), rec];
    db.services = [...db.services.filter((s) => s.demandeId !== id), ...services.map((s) => ({ ...s, id: s.id ?? uid(), demandeId: id }))];
    save(db);
    return wait(id);
  },
  listMesCartes: () => wait(load().cartes),
  async createCarte(_u, carte) { const db = load(); const c = { ...carte, id: uid() }; db.cartes.push(c); save(db); return wait(c); },
};
