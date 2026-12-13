# AgroVision AI - Smart Plant Disease Detection & Multilingual Advisory Platform

AgroVision AI is an AI-powered web application built with **Next.js 15**, **Tailwind CSS**, **Firebase**, and **Google Gemini** to help farmers, arborists, and gardeners detect plant and tree diseases from photos and get multilingual voice-enabled guidance.

## Key Features

- **AI Tree & Plant Disease Analyzer (`/detector`)**: Upload or capture a photo of leaves, bark, trunk, stems, or fruit for structured pathology analysis, severity scoring, organic and chemical remedies, and a 30-day care timeline.
- **Multilingual AI Chatbot (`/chatbot`)**: Ask farming, soil, pest, and tree-care questions with optional image attachments, speech-to-text input, and text-to-speech playback across supported languages.
- **Farmer Dashboard & History (`/dashboard`, `/history`)**: Track pathology scans, health index stats, and past advisor conversations stored per user in Cloud Firestore.
- **Resilient Free Gemini Model Fallback**: Uses the Gemini REST API directly with Zod schema validation and automatic model fallback (`gemini-3-flash-preview` -> `gemini-2.5-flash` -> `gemini-3.1-flash-lite-preview` -> `gemini-3.5-flash-lite` -> `gemini-flash-lite-latest`).

## Tech Stack

- **Framework**: Next.js 15 (App Router), React 19, TypeScript
- **Styling**: Tailwind CSS, Radix UI components
- **AI**: Google Gemini API (`v1beta/models/:generateContent`) + Zod validation
- **Auth & Database**: Firebase Authentication & Cloud Firestore

## Project Structure

```text
agrovision-ai/
├── public/                 # Static assets
├── src/
│   ├── ai/                 # Gemini REST client & server-action flows
│   ├── app/                # Next.js App Router pages (/, /detector, /chatbot, /dashboard, /history, /login, /signup, /profile, /settings, /about)
│   ├── components/         # UI components & layout (Navbar, Footer)
│   ├── firebase/           # Firebase initialization, providers, and Firestore hooks
│   ├── hooks/              # Auth and toast hooks
│   └── lib/                # Shared types, language list, utilities
├── firestore.rules         # Per-user Firestore security rules
├── next.config.ts          # Next.js configuration
├── .env.example            # Environment variable template (safe to commit)
└── package.json
```

---

## Complete Setup Guide

### Prerequisites

- **Node.js 20+** (tested on Node.js 26)
- **npm** (included with Node.js)
- A **Google AI Studio** account for a free Gemini API key
- A **Firebase** project for authentication and database persistence

> **Windows PowerShell note**: If PowerShell blocks `npm` due to execution policy (`npm.ps1 cannot be loaded`), run `npm.cmd` instead (for example `npm.cmd install` and `npm.cmd run dev`).

---

### 1. Clone the Repository & Install Dependencies

```bash
git clone https://github.com/yogi2828/agrovision-ai.git
cd agrovision-ai
npm install
```

### 2. Create Your Environment File

Copy `.env.example` to `.env` in the project root:

```bash
# macOS / Linux
cp .env.example .env

# Windows PowerShell
Copy-Item .env.example .env
```

> **Security note**: Never commit `.env` or paste API keys into source files. `.env` is ignored by `.gitignore`.

---

### 3. Set Up Gemini AI (Free Tier)

1. Go to [Google AI Studio](https://aistudio.google.com/apikey) and sign in with your Google account.
2. Click **Create API key** and copy the generated key.
3. Open `.env` and paste it as `GEMINI_API_KEY`:

```env
GEMINI_API_KEY=your_gemini_api_key_here
```

*(Optional)* If you have multiple keys for higher rate-limit resilience, you can also provide a comma-separated list in `GEMINI_API_KEYS=key1,key2`.

---

### 4. Set Up Firebase (Auth & Firestore)

1. Go to the [Firebase Console](https://console.firebase.google.com/) and click **Add project** (or select an existing project).
2. **Register a Web App**:
   - Click the Web icon (`</>`) on your project overview page.
   - Give the app a nickname (e.g., `agrovision-web`) and register it.
   - Copy the values from `firebaseConfig` into your `.env` file:

```env
NEXT_PUBLIC_FIREBASE_API_KEY=your_firebase_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project.firebasestorage.app
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
NEXT_PUBLIC_FIREBASE_APP_ID=your_app_id
NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID=your_measurement_id
```

3. **Enable Authentication**:
   - In the Firebase Console, open **Build -> Authentication -> Get started**.
   - Under **Sign-in method**, enable **Email/Password** and **Google**.
   - Under **Settings -> Authorized domains**, confirm `localhost` is listed (and add your production domain when deploying).
4. **Create Cloud Firestore & Apply Security Rules**:
   - Open **Build -> Firestore Database -> Create database** and choose your region.
   - Go to the **Rules** tab and paste the contents of `firestore.rules` from this repository (or deploy with `firebase deploy --only firestore:rules`), then click **Publish**.
   - These rules restrict `/users/{userId}`, `diseaseHistory`, and `chatHistory` so each signed-in user can only access their own records.

---

### 5. Run the Application Locally

Start the development server (configured on port **9002**):

```bash
npm run dev
```

Open in your browser:

```text
http://localhost:9002
```

### Other Useful Scripts

```bash
npm run typecheck   # Run TypeScript type checking
npm run build       # Build for production
npm run start       # Start the production server after building
```

---

## Author

**Yogendra Karri**
GitHub: [https://github.com/yogi2828](https://github.com/yogi2828)
