# KH DataHub Mobile

Mobile client for **KH DataHub**, Cambodia's open data portal, built with Expo and React Native for **ICT 304 — Mobile App Cross-Platform Development II** (American University of Phnom Penh).

## Project Overview

KH DataHub Mobile gives researchers, developers, students, journalists, and NGOs fast mobile access to Cambodia's open datasets. Users can discover, search, filter, preview, download, and upload datasets directly from iOS and Android devices, as well as manage their contributor profiles and saved bookmarks.

### Target Users
- **Researchers & Students:** Discover and inspect structured datasets for academic studies and theses.
- **Developers & Data Analysts:** Browse schemas, preview rows, and download CSV/JSON datasets on the go.
- **Journalists & NGOs:** Access public-interest datasets and upload community-contributed data.

## Implemented MVP Features

- **Authentication & Session Management:** Email/password sign-in, account registration, OAuth deep-link authentication (`expo-web-browser`, `expo-auth-session`, `expo-linking`), and persistent token storage via `expo-secure-store`.
- **Home & Discovery Feed:** Featured datasets, category browsing, and platform statistics backed by TanStack React Query.
- **Search & Multi-Filter Modal:** Real-time dataset search with pagination (`useInfiniteQuery`) and a filter modal for narrowing results by category, file format, and sort order.
- **Dataset Details & Preview:** Full dataset metadata, schema/table row preview, direct file download, and bookmark toggling.
- **Dataset Upload:** Native file selection via `expo-document-picker` with metadata entry and upload feedback.
- **User & Contributor Profiles:** Personal profile, uploaded/saved datasets, and public contributor profile pages (`user/[id]`).
- **Mobile-First UX:** File-based navigation with Expo Router, haptic feedback (`expo-haptics`), and non-blocking toast notifications (`<Toast />`).

## Tech Stack

| Category | Technology |
| --- | --- |
| Framework | Expo (`~58.0.25`), React Native (`0.88.1`), React (`19.3.0`) |
| Routing | Expo Router (`~58.0.31`) |
| State Management | Zustand (`^5.1.0`) |
| Server State & Caching | TanStack React Query (`^5.107.1`) |
| HTTP Client | Axios (`^1.21.1`) |
| Storage & Native APIs | `expo-secure-store`, `expo-document-picker`, `expo-web-browser`, `expo-auth-session`, `expo-linking`, `expo-haptics` |
| Icons | `lucide-react-native` |

## Project Structure

```text
src/
├── app/                 # Expo Router screens and navigators
│   ├── _layout.tsx      # Root layout & providers
│   ├── (auth)/          # Sign-in and registration screens
│   ├── (tabs)/          # Main tab navigator (Home, Search, Upload, Profile)
│   ├── dataset/[slug].tsx
│   └── user/[id].tsx
├── api/                 # Axios client and API service modules
│   └── client.ts        # Base URL & Metro LAN hostUri resolution, auth interceptors
├── components/          # Reusable UI components (e.g. common/Toast.tsx)
├── store/               # Zustand stores (e.g. auth.store.ts)
└── utils/               # Helpers (e.g. secure-storage.ts)
```

## Setup Instructions

### Prerequisites
- Node.js (LTS) and npm
- [Expo Go](https://expo.dev/go) on iOS/Android, or Xcode / Android Studio for local simulators
- Running KH DataHub backend API accessible over your local network or public URL

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/visalseng418/khdatahub-mobile.git
   cd khdatahub-mobile
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**

   Create a `.env` file in the project root with your backend API endpoint:
   ```env
   BACKEND_ENDPOINT=http://localhost:8000
   EXPO_PUBLIC_BACKEND_ENDPOINT=http://localhost:8000
   EXPO_PUBLIC_API_URL=http://localhost:8000
   ```
   > **Note:** In development, `src/api/client.ts` resolves the Metro `hostUri` LAN IP automatically when running on a physical device over Wi-Fi so `localhost` endpoints can reach your local backend server.

4. **Start the Expo development server**
   ```bash
   npx expo start -c
   ```
   Scan the QR code with Expo Go, or press `i` for iOS Simulator / `a` for Android Emulator.

### Verification Commands

```bash
npx tsc --noEmit   # TypeScript typecheck
npx expo lint      # ESLint check
```
