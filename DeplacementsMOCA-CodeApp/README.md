# Demandes de déplacement – Power Apps Code App (MOCA)

Code App React/TypeScript (pas une Managed App) qui lit et écrit dans les tables Dataverse
de la solution **MOCA_Deplacement** (publisher **MODEP**, préfixe `modep`), environnement
« Emmanuel PITEAU » (org30cab840.crm17.dynamics.com).

Écrans : **Accueil** (mes demandes, indicateurs, filtres, recherche) · **Formulaire** (trajet
train/avion, carte d'abonnement facultative existante ou nouvelle, hôtel et/ou véhicule dans la
ville d'arrivée, commentaires, brouillon/soumission) · **Récapitulatif** (billet, carte, services,
bouton Modifier). Les demandes Approuvée/Refusée/Annulée sont en lecture seule.

## Contenu du dossier
Ce dossier contient **uniquement `src/`** à superposer sur le modèle officiel Vite des Code Apps :
- `src/App.tsx` – remplace celui du modèle
- `src/app/` – écrans, composants, styles, couche de données
  - `data/dataverseRepository.ts` – accès Dataverse (services générés + `getContext()`)
  - `data/generatedBindings.ts` – **seul fichier à ajuster** si les noms générés diffèrent
  - `data/mockRepository.ts` – données de démo (localStorage) pour tester sans Power Platform

Aucune dépendance npm supplémentaire (React + CSS pur, icônes SVG intégrées).

## Mise en route
```bash
npx degit github:microsoft/PowerAppsCodeApps/templates/vite deplacements-moca
cd deplacements-moca
npm install --global @microsoft/power-apps-cli
npm install
# copier ici le dossier src/ de ce livrable (écraser App.tsx)
pa app init --display-name "Demandes de déplacement" --environment-id <ID environnement Emmanuel PITEAU>
pa app add data-source --connector dataverse --table modep_demandedeplacement
pa app add data-source --connector dataverse --table modep_carteabonnement
pa app add data-source --connector dataverse --table modep_servicecomplementaire
```
Vérifiez ensuite les noms dans `src/generated/services/` et, si besoin, corrigez les 3 imports de
`src/app/data/generatedBindings.ts` (noms attendus : `Modep_demandedeplacementsService`,
`Modep_carteabonnementsService`, `Modep_servicecomplementairesService`).

```bash
pa app run          # test local (ouvrir l'URL « Local Play »)
npm run build && pa app push   # publication
```
Démo sans Dataverse : `npx vite --mode mock` (données fictives stockées dans le navigateur).

## Modèle Dataverse (vérifié)
| Table | Nom logique / Entity set | Colonnes clés |
|---|---|---|
| Demande de déplacement | `modep_demandedeplacement` / `modep_demandedeplacements` | `modep_name` (= Objet), `modep_demandeur` → systemuser, `modep_ville_depart`, `modep_ville_arrivee`, `modep_date_heure_aller`, `modep_date_heure_retour`, `modep_transport`, `modep_hotel_requis`, `modep_vehicule_requis`, `modep_commentaires`, `modep_statut_demande`, `modep_carte_abonnement` → carte |
| Carte d'abonnement | `modep_carteabonnement` / `modep_carteabonnements` | `modep_nom` (+ `modep_name`), `modep_titulaire` → systemuser, `modep_type_de_carte`, `modep_numero`, `modep_date_d_expiration_49741ea32217ef6f` |
| Service complémentaire | `modep_servicecomplementaire` / `modep_servicecomplementaires` | `modep_demande` → demande, `modep_type_de_service`, `modep_ville`, `modep_date_debut`, `modep_date_fin`, `modep_preferences` |

Choix : Transport/Type de carte Train 515300000, Avion 515300001 · Service Hôtel 515300000,
Véhicule 515300001 · Statut Brouillon 515300000, Soumise …001, Approuvée …002, Refusée …003, Annulée …004.

## Points d'attention
- Les utilisateurs de l'app ont besoin d'un **rôle de sécurité** avec droits sur les 3 tables
  (lecture/écriture au niveau utilisateur) – non créé.
- Les règles (retour > aller, carte obligatoire si choisie…) sont appliquées dans l'app seulement.
- Pour retirer une carte d'une demande, l'app envoie `modep_Carte_abonnement@odata.bind: null` :
  à vérifier sur l'environnement réel.
- Libellé du nom principal à renommer dans le portail si souhaité (« Demande de déplacement Name » → « Objet »).
