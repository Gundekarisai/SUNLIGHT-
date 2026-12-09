# RESQNET — Disaster Response & Missing-Person Recovery Platform

> **Every Missing Person Deserves to Be Found.**

RESQNET is a centralized disaster recovery and emergency coordination platform engineered to reconnect missing people with their families, verify rescued survivors in relief camps and hospitals, safeguard sensitive responder-only recovery records, and recover lost vehicles, documents, belongings, and pets.

---

## 1. Project Overview

During floods, earthquakes, cyclones, landslides, fires, and major accidents, fragmented spreadsheets and unverified social posts slow down family reunification. RESQNET provides a single, privacy-conscious, role-based command center connecting:
- Families searching for missing loved ones
- Good Samaritans & relief camp staff logging rescued individuals
- Verified emergency responders & administrators managing restricted identification workflows
- Volunteers coordinating shelter, transport, and medical verification tasks
- Citizens reporting or returning lost vehicles, documents, and belongings

---

## 2. Core Features

- **20 Complete Modules**: Public Landing, Login/Registration, Command Dashboard, Missing People Registry & Report Form, Found/Rescued Registry & Report Form, Restricted Responder-Only Recovery Vault, Lost & Found Assets/Vehicles Registry & Report Form, Unified Tabbed Search (People, Rescued, Vehicles, Belongings), Weighted Fuzzy Matching Engine, Disaster Event & Map Command, Volunteer & Task Dispatch, Notifications, Profile, Admin Verification & Audit Logs, Accessibility/Low-Bandwidth Settings, and About/Ethics.
- **Deterministic Weighted Fuzzy Matching + Optional Gemini AI Assistance**:
  - People matching across name similarity (Levenshtein + token overlap), age range, gender, physical features, clothing, scars/tattoos, location, and time window (`0–100%` confidence bands).
  - Vehicle & asset matching with exact and partial license plate matching (e.g., `AP09XY4821` or `4821`).
  - Optional server-side `@google/genai` assistance for non-biometric clothing/item description extraction — automatically falls back to deterministic rule-based matching if `GEMINI_API_KEY` is absent or quota is exceeded.
  - **Human-in-the-loop verification**: Automated scans never declare identity or perform facial recognition.
- **Strict Privacy & Security Architecture**:
  - Public reports isolate private reporter contacts (`reporterPhone`, `reporterEmail`) inside restricted `/private/contact` subcollections.
  - Unidentified deceased recovery records (`restrictedRecoveryCases`) and private storage photographs are strictly locked to verified responders and admins, with immutable audit logging (`auditLogs`).
  - Unverified users cannot escalate their own roles in Firestore.
- **Multilingual & Low-Bandwidth Ready**:
  - Instant switching between **English (`en`)**, **Telugu (`te`)**, and **Hindi (`hi`)**.
  - Client-side canvas image compression and a low-bandwidth UI toggle.
- **Guided Demo Mode**:
  - Clearly labeled `DEMO / SIMULATED` workspace with preloaded demo accounts (`Public`, `Volunteer`, `Verified Responder`, `Admin`) and two guided walkthroughs (Family Reunification & Motorcycle Plate `AP09XY4821`).

---

## 3. Tech Stack

- **Frontend**: React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide React
- **Backend / API**: Node.js + Express (`server.ts` on port 3000 for local/AI Studio) & Vercel Serverless Functions (`/api/*.ts`)
- **Database & Auth**: Firebase Authentication (Email/Password & Google Sign-In), Cloud Firestore (with strict `firestore.rules`), Firebase Storage (`storage.rules`)
- **AI Integration (Optional)**: `@google/genai` (server-side only via `/api/match`)

---

## 4. Local Development Setup

### Prerequisites
- Node.js `>= 20.x`
- npm `>= 10.x`

### Steps
```bash
git clone <your-repo-url>
cd resqnet
npm install
cp .env.example .env
# Populate .env (or leave empty to run immediately in Demo Mode)
npm run dev
```

Open `http://localhost:3000`.

Useful scripts:
- `npm run dev` — Starts Express + Vite SSR/SPA dev middleware on port `3000`
- `npm run build` — Builds production frontend bundle into `dist/`
- `npm run lint` — Runs `tsc --noEmit` across `/src`, `/api`, and `server.ts`
- `npx eslint firestore.rules` — Validates Firestore security rules

---

## 5. Firebase Project Creation

1. Go to the [Firebase Console](https://console.firebase.google.com/) and click **Add project**.
2. Enter a project name (e.g., `resqnet-prod`) and complete setup.
3. Click the **Web (`</>`)** icon under Project Overview to register a web app and copy the Firebase config values (`apiKey`, `authDomain`, `projectId`, `storageBucket`, `messagingSenderId`, `appId`).

---

## 6. Firebase Authentication Setup

1. In Firebase Console, open **Build -> Authentication -> Get started**.
2. Under **Sign-in method**, enable:
   - **Email/Password**
   - **Google** (configure a support email)
3. Under **Settings -> Authorized domains**, add your local domain (`localhost`) and your production Vercel domain (`your-app.vercel.app`).

---

## 7. Cloud Firestore Database Setup

1. Open **Build -> Firestore Database -> Create database**.
2. Choose **Production mode** and select your closest regional location.
3. Deploy the security rules from `/firestore.rules` (using Firebase CLI `firebase deploy --only firestore:rules` or by pasting `/firestore.rules` into the Console **Rules** tab).
   - Public collections (`missingPersons`, `foundPersons`, `lostAssets`, `foundAssets`, `disasters`, `potentialMatches`, `volunteers`, `responseTasks`)
   - Private contact subcollections (`/missingPersons/{id}/private/contact`, `/lostAssets/{id}/private/contact`)
   - Responder/Admin-only collections (`restrictedRecoveryCases`, `auditLogs`)
4. Review and test all rules in `/firestore.rules` before opening traffic to real users.

---

## 8. Firebase Storage Setup

1. Open **Build -> Storage -> Get started**.
2. Deploy `/storage.rules` so public rescue photos are restricted to safe image MIME types (`<= 5 MB`), and `/restricted-recovery/**` uploads/reads are restricted to verified responders and admins.

---

## 9. Gemini API Configuration (Optional)

RESQNET works 100% offline/without Gemini via deterministic matching, and optionally enhances item/clothing attribute matching when `GEMINI_API_KEY` is provided on the server:
1. Create an API key in [Google AI Studio](https://aistudio.google.com/apikey).
2. Set `GEMINI_API_KEY` as a **server-side secret** in `.env` or Vercel Environment Variables.
3. Never prefix `GEMINI_API_KEY` with `VITE_` — it is only accessed inside `/api/_lib/matching.ts`.

---

## 10. Environment Variables Setup

Create `.env` locally (see `.env.example`):

| Variable | Scope | Description |
| --- | --- | --- |
| `MONGODB_URI` | Server only | MongoDB Atlas connection string (`mongodb+srv://...`) |
| `MONGODB_DB_NAME` | Server only | MongoDB database name (defaults to `resqnet`) |
| `CLOUDINARY_CLOUD_NAME` | Server only | Cloudinary cloud name for image uploads |
| `CLOUDINARY_API_KEY` | Server only | Cloudinary API key (server-side only) |
| `CLOUDINARY_API_SECRET` | Server only | Cloudinary API secret (server-side only) |
| `GEMINI_API_KEY` | Server only | Optional Gemini API key for server-side text/image description extraction |
| `APP_URL` | Server / Build | Public deployment URL (e.g. `https://resqnet.vercel.app`) |
| `VITE_FIREBASE_API_KEY` | Client | Firebase Web API Key |
| `VITE_FIREBASE_AUTH_DOMAIN` | Client | Firebase Auth Domain (`<project>.firebaseapp.com`) |
| `VITE_FIREBASE_PROJECT_ID` | Client | Firebase Project ID |
| `VITE_FIREBASE_STORAGE_BUCKET` | Client | Firebase Storage Bucket |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | Client | Firebase Sender ID |
| `VITE_FIREBASE_APP_ID` | Client | Firebase Web App ID |
| `VITE_FIREBASE_DATABASE_ID` | Client | Named Firestore DB ID if not `(default)` |

---

## 11. GitHub Setup

```bash
git init
git add .
git commit -m "Initial RESQNET platform"
git branch -M main
git remote add origin https://github.com/<your-username>/<your-repo>.git
git push -u origin main
```

Verify `.gitignore` excludes `.env`, `node_modules/`, and `dist/`.

---

## 12. Vercel Deployment

1. Log in to [Vercel](https://vercel.com/) and click **Add New... -> Project**.
2. Import your GitHub repository.
3. Keep the framework preset as **Vite**:
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
4. Vercel automatically mounts `/api/*.ts` as serverless functions and uses `/vercel.json` to rewrite SPA routes (`/(?!api/).* -> /index.html`).
5. Click **Deploy**.

---

## 13. Adding Environment Variables in Vercel

1. In your Vercel project dashboard, go to **Settings -> Environment Variables**.
2. Add `GEMINI_API_KEY` (server-side) and all `VITE_FIREBASE_*` keys for **Production**, **Preview**, and **Development**.
3. Save all variables.

---

## 14. Redeploying

After updating environment variables or pushing changes:
- Push a commit to `main` (auto-triggers Vercel build), **or**
- Go to **Deployments -> ... -> Redeploy** in the Vercel dashboard (uncheck **Use existing Build Cache** when rotating `VITE_*` variables).

---

## 15. Troubleshooting Common Errors

- **Permission denied in Firestore**:
  - Ensure `firestore.rules` has been deployed to your active database (`VITE_FIREBASE_DATABASE_ID` or `(default)`).
  - Verify that the signed-in user document exists in `users/{uid}` and that privileged actions (`restrictedRecoveryCases`, `admin`) belong to an account with `verified: true` and `role: 'responder'` or `'admin'`.
- **Google Sign-In popup blocked or unauthorized domain**:
  - Add your Vercel URL (e.g., `resqnet.vercel.app`) under **Firebase Auth -> Settings -> Authorized domains**.
- **Gemini quota exhausted / missing key**:
  - No user action required — `/api/match` automatically falls back to deterministic matching and never blocks search or submissions.
- **SPA routes return 404 on refresh in Vercel**:
  - Verify `vercel.json` is committed at the repository root with the `/((?!api/).*)` rewrite rule.
