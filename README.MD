# Restaurant App

Application complète de gestion et de commande en ligne pour plusieurs restaurants.

Le projet contient :

- une API REST Node.js/Express ;
- une base PostgreSQL gérée avec Prisma ;
- un tableau de bord administrateur pour chaque restaurant ;
- un tableau de bord super-administrateur ;
- une application mobile client ;
- une application mobile livreur

## Fonctionnalités

### Super-administrateur

- Gestion des restaurants et de leur statut ;
- Création et gestion des comptes administrateurs ;
- Création et gestion des comptes livreurs ;
- Consultation des commandes, clients, statistiques et commissions.

### Administrateur de restaurant

- Gestion des informations du restaurant ;
- Gestion des catégories et des plats ;
- Consultation et annulation des commandes.

### Client

- Consultation des restaurants et de leur menu ;
- Création de compte et connexion ;
- Gestion du panier ;
- Passage de commandes ;
- Suivi des commandes ;
- Paiement en ligne ou paiement à la livraison ;
- Modification du profil et récupération du mot de passe.

### Livreur

- Consultation des commandes disponibles ;
- Acceptation d'une livraison ;
- Mise à jour du statut de livraison ;
- Gestion du profil.

## Architecture

```text
Restaurant/
├── backend/                         # API Express + Prisma
│   ├── routes/                      # Auth, commandes, restaurants, etc.
│   ├── middleware/                  # Authentification et autorisations
│   ├── lib/                         # Services e-mail et commandes
│   ├── scripts/createSuperAdmin.js  # Création du super-administrateur
│   └── prisma/schema.prisma         # Modèle de données
├── Frontend/
│   ├── admin-dashboard/             # Tableau de bord React/Vite
│   └── superadmin-dashboard/        # Tableau de bord React/Vite
├── Mobile_App/
│   ├── client-app/                  # Application Expo client
│   └── driver-app/                  # Application Expo livreur
├── schemaSql.sql                    # Schéma PostgreSQL initial et données de test
└── image.png
```

## Technologies

- **Backend** : Node.js, Express 5, Prisma 6
- **Base de données** : PostgreSQL
- **Authentification** : JWT et bcrypt
- **E-mail** : Nodemailer/SMTP
- **Frontends web** : React 19, Vite, React Router, Axios
- **Applications mobiles** : Expo, React Native

## Prérequis

- Node.js 18 ou supérieur ;
- npm ;
- PostgreSQL ;
- Expo Go ou un émulateur Android/iOS pour les applications mobiles.

## Installation

### 1. Cloner le projet

```powershell
git clone https://github.com/sirinechebbi/Restaurant-app.git
cd Restaurant-app
```

### 2. Configurer PostgreSQL

Créer une base de données :

```sql
CREATE DATABASE restaurant_db;
```

Puis importer le schéma initial :

```powershell
psql -U postgres -d restaurant_db -f schemaSql.sql
```

Le script crée notamment les restaurants, catégories et plats de démonstration.

### 3. Configurer le backend

Créer un fichier `backend/.env` en vous inspirant de cette structure :

```env
DATABASE_URL="postgresql://postgres:MOT_DE_PASSE@localhost:5432/restaurant_db?schema=public"
JWT_SECRET="REMPLACER_PAR_UNE_CLE_LONGUE_ET_ALEATOIRE"
PORT=3000

SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_USER=votre_adresse@gmail.com
SMTP_PASS=votre_mot_de_passe_application
MAIL_FROM="Plateforme Restaurants <votre_adresse@gmail.com>"
```

> Pour Gmail, utilisez un **mot de passe d'application** et non le mot de passe normal du compte.
> Ne commitez jamais les identifiants SMTP, le secret JWT ou un fichier `.env` contenant de vraies valeurs.

Installer les dépendances :

```powershell
cd backend
npm install
npx prisma generate
```

Lancer le serveur :

```powershell
npm run dev
```

Le backend écoute par défaut sur `http://localhost:3000`.

### 4. Créer le super-administrateur

Dans le dossier `backend`, exécuter :

```powershell
node scripts/createSuperAdmin.js
```

Le compte créé par défaut est :

- Email : `superadmin@test.com`
- Mot de passe : `Admin123!`

Changez immédiatement ce mot de passe ou adaptez les valeurs du script avant utilisation.

### 5. Installer et lancer les applications web

Dans un nouveau terminal :

```powershell
cd Frontend/admin-dashboard
npm install
npm run dev
```

Dans un autre terminal :

```powershell
cd Frontend/superadmin-dashboard
npm install
npm run dev
```

Vite affiche dans le terminal les adresses locales, généralement :

- Admin : `http://localhost:5173` ;
- Super-admin : `http://localhost:5174`.

Les clients web utilisent actuellement `http://localhost:3000` comme adresse de l'API.

### 6. Installer et lancer les applications mobiles

Applications client :

```powershell
cd Mobile_App/client-app
npm install
npm start
```

Application livreur :

```powershell
cd Mobile_App/driver-app
npm install
npm start
```

Sur chaque téléphone physique, remplacer l'adresse dans :

- `Mobile_App/client-app/src/config.js` ;
- `Mobile_App/driver-app/src/config.js`.

Remplacez `192.168.100.9` par l'adresse IPv4 locale de l'ordinateur exécutant le backend :

```js
export const API_URL = 'http://ADRESSE_IP_LOCALE:3000';
```

L'ordinateur et le téléphone doivent être connectés au même réseau. Windows doit autoriser Node.js dans le pare-feu si nécessaire.

## Modèle de données

Principales entités :

- `restaurants` ;
- `users` : super-administrateur, administrateur, client et livreur ;
- `categories` ;
- `menu_items` ;
- `orders` ;
- `order_items` ;
- `payments` ;
- `password_resets`.

## Scripts utiles

### Backend

```powershell
cd backend
npm run dev
npx prisma generate
npx prisma studio
```

### Applications web

```powershell
npm run dev
npm run build
npm run lint
npm run preview
```

### Applications mobiles

```powershell
npx expo start 
```

## API

Principales catégories de routes :

| Préfixe | Utilisation |
|---|---|
| `/auth` | Inscription, connexion, profil et mot de passe |
| `/restaurants` | Restaurants publics et menus |
| `/orders` | Commandes du client |
| `/admin` | Gestion du restaurant |
| `/superadmin` | Administration globale |
| `/driver` | Livraison |

Toutes les routes protégées attendent un token JWT dans l'en-tête HTTP :

```text
Authorization: Bearer VOTRE_TOKEN
```

## Sécurité

- Utilisez des secrets JWT forts et uniques ;
- changez les identifiants de démonstration ;
- ne partagez pas les valeurs du fichier `.env` ;
- utilisez HTTPS en production ;
- configurez les accès CORS selon les domaines autorisés ;
- évitez d'exposer directement PostgreSQL sur Internet.

## Licence

Une licence est présente dans les applications mobiles. Consultez [Mobile_App/client-app/LICENSE](/Mobile_App/client-app/LICENSE) et [Mobile_App/driver-app/LICENSE](/Mobile_App/driver-app/LICENSE).