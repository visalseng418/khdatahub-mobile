# KH DataHub — Mobile Application Specification (Expo + React Native)

> **Document Purpose:** This document serves as the master Product Requirements Document (PRD), Technical Architecture, and Implementation Blueprint for building the **mobile version** of KH DataHub using **Expo (React Native) + TypeScript**. It is structured so that any AI software engineer or developer can parse these specifications, understand the product domain, and implement the mobile application cleanly and systematically.

---

## 1. Project Context & Vision

### 1.1 What is KH DataHub?
**KH DataHub** (formerly KH-Datavault) is an open-access **dataset-sharing platform tailored specifically for Cambodia** — conceptually described as *"Kaggle, but for Cambodian data"*. 

In Cambodia, open public data is historically fragmented across one-off Google Drive links, ministry PDF reports, non-standardized spreadsheets, and academic dissertations with no centralized catalog, search, or version control. KH DataHub solves this by providing a unified, community-driven platform where students, researchers, tech professionals, and journalists can:
- **Discover** Cambodian datasets using full-text search, typo-tolerant search, category browsing, and tags.
- **Inspect** dataset schemas, row previews (first 100 rows), and per-column statistical profiles before downloading.
- **Download & Share** datasets with zero egress cost (powered by Cloudflare R2 presigned URLs).
- **Contribute & Version** datasets (CSV, JSON, XLSX, Parquet, ZIP, TXT) with automated schema inference.
- **Engage** via upvotes, bookmarks, and contributor profiles.

### 1.2 Why a Mobile Application?
While the existing web application (`React 19 + Vite`) caters to desktop researchers, mobile is the primary computing device for Cambodian students, university lecturers, and field analysts. The mobile app bridges critical use cases:
1. **On-the-go Discovery & Reference:** Instant access to Cambodian economic figures, census data, agricultural indices, or public health metrics during lectures, conferences, or field visits.
2. **Instant Sharing via Messaging Channels:** Direct integration with native share sheets (Telegram, Messenger, WhatsApp, Google Drive) — Telegram is the dominant communication and academic sharing tool in Cambodia.
3. **Offline Saved Datasets:** Students with intermittent mobile data connectivity can bookmark and inspect previously viewed dataset schemas and column distributions offline.
4. **Mobile File Contribution:** Direct dataset uploading from phone storage, cloud drives (Google Drive, iCloud, OneDrive), or field data collectors.

---

## 2. Target Mobile Tech Stack

The mobile application will be built as a standalone client inside a new `mobile/` directory within this repository (or a companion repository), communicating with the existing Express/PostgreSQL/Redis/R2 backend.

| Layer | Technology | Justification |
|---|---|---|
| **Framework** | **Expo SDK 51+ (Managed Workflow)** | Rapid cross-platform (iOS & Android) development with native modules accessible without manual Xcode/Android Studio configuration. |
| **Language** | **TypeScript 5.x** (Strict Mode) | Full type-safety shared with backend and `@shared` models. |
| **Routing / Navigation** | **Expo Router (v3+)** | File-based routing matching modern Next.js-style conventions. Deep linking, modals, and nested tabs work out of the box. |
| **Styling & Design System** | **NativeWind v4 (Tailwind CSS)** | Consistent styling mental model with the web app; rapid UI prototyping with responsive classes. |
| **Server State & Caching** | **TanStack Query (React Query v5)** | Declarative data fetching, auto-refetching, infinite scrolling pagination, and optimistic updates with automatic rollback. |
| **Client State** | **Zustand** | Lightweight global state for user session, active theme, and search filters. |
| **Auth & Secure Storage** | **`expo-secure-store`** + **`expo-auth-session`** | Hardware-backed encrypted storage for JWT tokens (iOS Keychain / Android Keystore); native Google OAuth redirection. |
| **File Operations** | **`expo-document-picker`** + **`expo-file-system`** + **`expo-sharing`** | Native file picking for uploads, direct background download of R2 presigned URLs, and system share sheets. |
| **Media / Photos** | **`expo-image-picker`** | Camera and photo library access for profile avatar and description screenshots. |
| **Data Visualization** | **`react-native-svg`** | Lightweight, high-performance rendering of histograms and column distribution bars. |
| **Haptic Feedback** | **`expo-haptics`** | Tactile confirmation on upvotes, bookmarks, pull-to-refresh, and downloads. |
| **Icons** | **`lucide-react-native`** | Clean, modern iconography matching the web application's visual language. |

---

## 3. System Architecture & Backend Contract

```
┌─────────────────────────────────────────────────────────────┐
│                   KH DataHub Mobile App                     │
│                (Expo + React Native + TS)                   │
└───────────────┬─────────────────────────────┬───────────────┘
                │                             │
    HTTP / REST (JSON)            Direct File Downloads
    Bearer JWT Tokens             Presigned URLs (Cloudflare R2)
                │                             │
                ▼                             ▼
┌───────────────────────────────┐  ┌───────────────────────────┐
│     Express API Backend       │  │       Cloudflare R2       │
│  (Port 5000 / Oracle VM)      │  │      Zero-Egress S3       │
├───────────────────────────────┤  └───────────────────────────┘
│ • PostgreSQL 16 (FTS + trgm)  │
│ • Redis 7 (Cache layer)       │
│ • In-Memory Trie Autocomplete │
└───────────────────────────────┘
```

### 3.1 Mobile vs. Web Authentication Adaptation
In the web SPA, authentication relies on:
1. Google OAuth redirecting to `/api/auth/google/callback`.
2. Backend setting an `HttpOnly`, `SameSite=Lax` cookie named `refresh_token`.
3. SPA frontend storing the 15-minute `accessToken` in memory.

**Mobile Implementation:**
Mobile browsers/apps have sandboxed cookie stores that can behave inconsistently across iOS and Android. The mobile app must adopt the **Standard Mobile Token Handshake**:
1. **OAuth Flow:** The app initiates Google Sign-In using `expo-auth-session` with the deep-link redirect `khdatahub://auth/callback` (or Expo proxy `https://auth.expo.io/@username/kh-datahub`).
2. **Token Storage:** Once authenticated, the server returns both `accessToken` (15 min) and `refreshToken` (7 days) in JSON format.
3. The mobile client stores both securely using `expo-secure-store`.
4. **API Requests:** Every request attaches `Authorization: Bearer <accessToken>`.
5. **Silent Refresh:** An Axios response interceptor intercepts `401 Unauthorized`, pauses incoming requests, calls `POST /api/auth/refresh` passing `{ refreshToken }`, writes the new tokens to `SecureStore`, and retries the original request.

> [!IMPORTANT]
> **Backend Compatibility Note for AI Builder:**
> If modifying the existing backend: ensure `POST /api/auth/refresh` accepts the refresh token from either the HTTP cookie **OR** a JSON body `{ refreshToken: string }`, and returns `{ accessToken: string, refreshToken?: string }` in the JSON response when requested by a mobile client.

### 3.2 Canonical API Endpoints Reference

All endpoints are mounted at `/api` (production URL: `https://kh-datahub.duckdns.org/api`):

| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `GET` | `/datasets` | Search/filter datasets (`?page=1&limit=10&search=&category=&sort=&tags=`) | Optional |
| `GET` | `/datasets/stats` | Platform statistics (total datasets, downloads, categories, contributors) | No |
| `GET` | `/datasets/suggest?q=term` | In-memory Trie autocomplete suggestions | No |
| `GET` | `/datasets/tags/popular` | Top 20 tags (real data + system fallback) | No |
| `GET` | `/datasets/categories/popular`| Top 5 categories by dataset count | No |
| `GET` | `/datasets/contributors/top` | Top 4 contributors | No |
| `GET` | `/datasets/:slug` | Full dataset metadata & preview payload | Optional |
| `GET` | `/datasets/:id/download` | Generates 15-min presigned R2 download URL | Optional |
| `GET` | `/datasets/:id/versions` | List past versions of the dataset | Optional |
| `POST` | `/datasets` | Multipart upload of new dataset file & metadata | Yes |
| `POST` | `/datasets/:id/upvote` | Toggle upvote (atomic counter update) | Yes |
| `POST` | `/datasets/:id/bookmark` | Toggle bookmark | Yes |
| `POST` | `/datasets/:id/archive` | Soft-delete dataset | Yes (Owner) |
| `POST` | `/datasets/:id/unarchive` | Restore archived dataset | Yes (Owner) |
| `POST` | `/datasets/:id/versions` | Upload new file version | Yes (Owner) |
| `PUT` | `/datasets/:id` | Update metadata (title, description, tags, visibility) | Yes (Owner) |
| `DELETE` | `/datasets/:id` | Permanently delete dataset and R2 files | Yes (Owner) |
| `GET` | `/users/me/datasets` | Current user's datasets with metrics | Yes |
| `GET` | `/users/me/bookmarks` | Current user's bookmarked datasets | Yes |
| `GET` | `/users/me/archived` | Current user's archived datasets | Yes |
| `PUT` | `/users/me` | Update name, bio, terms agreement | Yes |
| `POST` | `/users/me/avatar` | Upload profile avatar (multipart) | Yes |
| `DELETE` | `/users/me` | Delete account & cascade cleanups | Yes |
| `GET` | `/users/:id` | Public profile by UUID or username | No |

---

## 4. Mobile Navigation & Screen Architecture

The app uses **Expo Router** with a 5-tab Bottom Navigation structure and hierarchical Stack Modals.

```
app/
├── (auth)/
│   ├── login.tsx                 # Google Sign-in screen
│   └── onboarding.tsx            # Choose username & accept terms
├── (tabs)/
│   ├── _layout.tsx               # Bottom Tab Bar configuration
│   ├── index.tsx                 # [Tab 1] Explore / Home feed
│   ├── search.tsx                # [Tab 2] Search & Filter
│   ├── upload.tsx                # [Tab 3] Add Dataset (Quick Action)
│   ├── bookmarks.tsx             # [Tab 4] Saved / Offline Datasets
│   └── profile.tsx               # [Tab 5] Personal Dashboard & Settings
├── dataset/
│   ├── [slug].tsx                # Dataset Detail Screen
│   ├── preview-fullscreen.tsx    # Fullscreen landscape/portrait data table
│   └── edit.tsx                  # Edit dataset metadata
├── user/
│   └── [id].tsx                  # Public Contributor Profile
└── modals/
    ├── tag-picker.tsx            # Filterable Bottom Sheet Tag Picker
    ├── column-visibility.tsx     # Column selector for table preview
    └── filter-sheet.tsx          # Advanced search filter sheet
```

---

## 5. Screen-by-Screen Detailed Specifications

### 5.1 Tab 1: Explore / Home (`app/(tabs)/index.tsx`)
**Objective:** High-engagement landing feed showcasing the richness of Cambodian open data.

- **Header:**
  - KH DataHub logo with subtle Cambodian flag accent.
  - Active user avatar (taps to Profile) or "Sign In" button.
- **Platform Metrics Ribbon (Horizontal Scroll):**
  - Small stat pills: `X Datasets`, `Y Downloads`, `Z Contributors`.
- **Search Callout Bar:**
  - Tapping navigates immediately to Tab 2 (`search.tsx`) or activates an inline search overlay.
- **Popular Categories Carousel:**
  - Horizontal list of chips for the 13 canonical categories:
    `economics`, `health`, `education`, `environment`, `population`, `infrastructure`, `agriculture`, `technology`, `business`, `tourism`, `energy`, `labor`, `governance`.
  - Color-coded badges with dataset count pills.
  - Tapping a category applies the filter and transitions to search results.
- **Popular Tags Cloud:**
  - Horizontal scroll of top Cambodian tags (`phnom-penh`, `siem-reap`, `gdp`, `census`, etc.).
- **Dataset Feed List (`FlatList`):**
  - Sort segmented control: **Most Recent** | **Most Downloaded** | **Top Upvoted**.
  - **DatasetCard Component:**
    - Title (bold, 2-line max).
    - Category badge (colored pill) + File format badge (`CSV`, `JSON`, `XLSX`, etc.) + File size formatted (`MB/KB`).
    - Excerpt of description (stripped of HTML tags, 2-line clamp).
    - Author avatar + name + relative timestamp (`2 days ago`).
    - Interactive counters: Download count, Upvote count (tappable directly on card with optimistic update), Bookmark button.
  - **Interactions:**
    - Pull-to-refresh (`RefreshControl` triggering TanStack Query refetch).
    - Infinite scroll loading next page (`onEndReached`).
    - Shimmer skeleton loaders while fetching.

---

### 5.2 Tab 2: Search & Discovery (`app/(tabs)/search.tsx`)
**Objective:** Blazing fast, typo-tolerant search leveraging backend PostgreSQL FTS, Trigram similarity, and the Trie Autocomplete engine.

- **Instant Search Input:**
  - Clear button (`(X)`), microphone search button (optional), and Filter icon badge.
  - Debounced query trigger (250ms).
- **Autocomplete Suggestions Overlay:**
  - As user types, call `GET /api/datasets/suggest?q=...`.
  - Dropdown rendered directly under the search bar showing matching terms (titles/tags).
  - Tapping a suggestion fills the search bar and runs the search immediately.
- **Filter Sheet Trigger (`modals/filter-sheet.tsx`):**
  - **Categories:** Multi-select or single-select pills.
  - **File Formats:** Checkboxes (`CSV`, `JSON`, `XLSX`, `Parquet`, `ZIP`, `TXT`).
  - **Sorting:** Relevance (default if search query is present), Most Recent, Most Downloaded, Most Upvoted.
  - "Reset All" and "Apply Filters (N results)" sticky button.
- **Search Results State:**
  - Result count display (`Showing 24 datasets for "touris"`).
  - Empty state with friendly prompt and suggested popular tags if no matches found.

---

### 5.3 Dataset Detail Screen (`app/dataset/[slug].tsx`)
**Objective:** The core screen of the application. Replicates the web app's Kaggle-style two-column desktop detail view into an elegant, vertical mobile layout.

```
┌──────────────────────────────────────────────┐
│  < Back              [Bookmark] [Share] [···]│
├──────────────────────────────────────────────┤
│  [Agriculture] [CSV] [1.4 MB]                │
│  Cambodia Paddy Rice Production 2015-2023    │
│  Updated 3 days ago • by Sovannarith         │
├──────────────────────────────────────────────┤
│  [ ⬇ Download Dataset ]                      │
│  [ ▲ Upvote (42) ]      [ 🔖 Saved (18) ]    │
├──────────────────────────────────────────────┤
│  Segmented Tabs:                             │
│  [ About ]   [ Preview (100) ]   [ Versions ]│
├──────────────────────────────────────────────┤
│  About Tab:                                  │
│  • Rendered Rich HTML Description            │
│  • Tags list: #agriculture #rice #battambang │
│  • Contributor Info Card                     │
│                                              │
│  Preview Tab:                                │
│  • Toggle: [ Compact Table ] | [ Insights ]  │
│  • Horizontal scrolling data grid            │
│  • [ ⛶ Fullscreen Preview ]                  │
└──────────────────────────────────────────────┘
```

#### Detailed Sections:
1. **Top App Bar:**
   - Back arrow, Bookmark toggle button (with haptics), Native Share button (opens iOS/Android share sheet with dataset URL), Ellipsis menu for owner actions (Edit, Archive, Delete).
2. **Metadata Header:**
   - Category pill, Format pill, File size.
   - Title (full title, selectable).
   - Contributor row: Avatar, name (clickable to Contributor Profile), date, version badge (`v1`).
3. **Primary Action Bar (Sticky or prominent):**
   - **Download Button:** Full-width prominent button.
     - Triggers `GET /api/datasets/:id/download`.
     - Downloads file via `expo-file-system` with download progress bar.
     - Prompts user to "Save to Files" or "Open in App (Excel/Numbers/Drive)" via `expo-sharing`.
   - **Upvote Button:** Up arrow + count. Optimistic UI update with `expo-haptics`.
   - **Bookmark Button:** Saves to local bookmarks tab and server.
4. **Tab Switcher:**
   - **Tab A: About / Description:**
     - Rendered HTML using `react-native-render-html` (handling headings, paragraphs, lists, tables, bold/italic, embedded images).
     - Images tapped open in a pinch-to-zoom modal.
     - Tags Cloud: Tapping any tag navigates to Search with that tag pre-filtered.
     - License & Citation box: Provides quick BibTeX or APA citation string for academic papers.
   - **Tab B: Interactive Data Preview:**
     - Sub-segment control: **Compact Table** vs. **Column Insights**.
     - **Compact Table View:**
       - Two-way scrollable grid (horizontal + vertical).
       - Fixed first column (row index `1..100`).
       - Tapping a column header sorts ascending/descending.
       - "Columns (N of M)" button opens a bottom sheet to toggle visibility of wide tables.
       - "Fullscreen" icon opens `preview-fullscreen.tsx` which locks into landscape or expansive view.
     - **Column Insights View:**
       - Dropdown or horizontal swiper to choose column.
       - Inferred Type badge (`number`, `string`, `boolean`).
       - **Data Health Bar:** Stacked mini-bar showing `% Valid`, `% Mismatched`, `% Missing` (null/empty).
       - **Numeric Summary:** Mean, Standard Deviation, Min, 25%, Median, 75%, Max.
       - **Histogram:** Custom 10-bucket equal-width SVG bar chart rendered via `react-native-svg`.
       - **String Summary:** Top 5 distinct values with frequency counts and bar lengths.
   - **Tab C: Versions:**
     - Chronological timeline of file updates with changelog notes.
     - Historical version download button.

---

### 5.4 Tab 3: Upload & Contribute (`app/(tabs)/upload.tsx`)
**Objective:** Seamless mobile dataset publishing without requiring a desktop browser.

- **Step-by-Step Form:**
  1. **File Selection:**
     - Big dashed dropzone container: *"Tap to choose dataset file"*.
     - Invokes `expo-document-picker` restricted to MIME/extensions: `csv`, `json`, `xlsx`, `parquet`, `zip`, `txt`.
     - Displays selected file name, size, and auto-detects extension.
     - Validates size ≤ 500 MB.
     - Auto-populates Dataset Title from the file name (sanitized).
  2. **Metadata Input:**
     - **Title:** Text input (required, max 100 chars).
     - **Category:** Picker modal/dropdown with the 13 canonical categories.
     - **Tags:** Button *"Select Tags (max 5)"* opening the `modals/tag-picker.tsx` bottom sheet.
     - **Description:** Multi-line markdown/text editor (minimum 10 characters). Includes formatting helper bar (Bold, Italic, Bullets, Insert Image from `expo-image-picker`).
     - **Visibility:** Switch for **Public** (default) vs **Private**.
  3. **Submit Action:**
     - Sticky bottom button: *"Publish Dataset"*.
     - Shows modal with upload progress percentage (`0%..100%`) tracked via Axios `onUploadProgress`.
     - Handles errors (e.g., file too large, invalid format, network timeout) with friendly toasts.
     - On success: plays success haptic and navigates to the newly created dataset's detail screen.

---

### 5.5 Tab 4: Bookmarks / Offline Saved (`app/(tabs)/bookmarks.tsx`)
**Objective:** Quick-access personal library that works even when traveling in rural Cambodia with limited internet.

- **Dual-State Listing:**
  - Datasets bookmarked on the account.
  - Cached schemas and previews stored in local storage for instant offline viewing.
- **Card Actions:**
  - One-tap download or open downloaded file.
  - Swipe-to-remove bookmark with haptic confirmation.
  - Search filter within saved datasets.

---

### 5.6 Tab 5: Profile & Personal Dashboard (`app/(tabs)/profile.tsx`)
**Objective:** Personal metrics, contribution management, and account settings.

- **Profile Header:**
  - Avatar (tap to update via `expo-image-picker`).
  - Display Name, unique `@username`, and Bio.
  - Member since date.
- **Contribution Metrics Cards:**
  - Grid: `My Datasets`, `Total Downloads Received`, `Total Upvotes Received`.
- **My Datasets Segmented View:**
  - **Active Datasets:** List of datasets owned by the user.
    - Ellipsis menu: Edit Metadata, Upload New Version, Toggle Public/Private, Archive, Delete.
  - **Archived Datasets:** Soft-deleted datasets with "Restore" action.
- **Account Actions:**
  - Edit Profile screen (`app/profile/edit.tsx`): Change name, bio, avatar.
  - Terms of Service & Privacy Policy viewer.
  - Logout button (clears SecureStore and resets auth state).
  - **Danger Zone:** Delete Account with confirmation modal.

---

## 6. Mobile Data Preview: Deep Dive & Technical Algorithm

The dataset preview is KH DataHub's standout technical feature. Mobile screens are narrow (375px–430px), making tabular preview an engineering challenge that requires careful implementation.

### 6.1 Data Model
The backend returns `DatasetPreview` along with the dataset:
```typescript
export interface DatasetPreview {
  id: string;
  datasetId: string;
  headers: string[];                      // e.g. ["province", "year", "paddy_yield_ton"]
  rows: Record<string, unknown>[];        // Up to 100 preview rows
  columnTypes: Record<string, string>;    // "number" | "boolean" | "string"
  nullCounts: Record<string, number>;     // { "paddy_yield_ton": 3 }
}
```

### 6.2 Client-Side Statistics Calculation (`utils/preview-stats.ts`)
To minimize battery and CPU usage on mobile, compute statistics once when a column is selected using memoized pure functions:

#### Numeric Columns (Mean, Std Dev, Quantiles, Histogram):
```typescript
export function computeNumericStats(values: (number | null)[]) {
  const clean = values.filter((v): v is number => typeof v === 'number' && !isNaN(v));
  if (clean.length === 0) return null;

  clean.sort((a, b) => a - b);
  const n = clean.length;
  const min = clean[0];
  const max = clean[n - 1];
  const sum = clean.reduce((acc, val) => acc + val, 0);
  const mean = sum / n;
  
  const variance = clean.reduce((acc, val) => acc + Math.pow(val - mean, 2), 0) / n;
  const stdDev = Math.sqrt(variance);

  const p25 = clean[Math.floor(n * 0.25)];
  const median = clean[Math.floor(n * 0.5)];
  const p75 = clean[Math.floor(n * 0.75)];

  // Fixed 10-bucket histogram
  const bucketCount = 10;
  const bucketSize = (max - min) / bucketCount || 1;
  const buckets = Array.from({ length: bucketCount }, (_, i) => ({
    min: min + i * bucketSize,
    max: min + (i + 1) * bucketSize,
    count: 0,
  }));

  for (const val of clean) {
    const idx = Math.min(Math.floor((val - min) / bucketSize), bucketCount - 1);
    buckets[idx].count++;
  }

  return { min, max, mean, stdDev, p25, median, p75, buckets };
}
```

#### String Columns (Frequency Breakdown):
```typescript
export function computeStringStats(values: (string | null)[]) {
  const counts: Record<string, number> = {};
  let total = 0;

  for (const v of values) {
    if (v !== null && v !== undefined && v !== '') {
      counts[v] = (counts[v] || 0) + 1;
      total++;
    }
  }

  const sorted = Object.entries(counts)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 5)
    .map(([value, count]) => ({
      value,
      count,
      percentage: Math.round((count / total) * 100),
    }));

  return { totalDistinct: Object.keys(counts).length, topValues: sorted };
}
```

### 6.3 Mini SVG Histogram Component (`components/dataset/HistogramChart.tsx`)
Using `react-native-svg`:
- Render 10 vertical `<Rect>` elements inside a `<Svg height={80} width="100%">`.
- Height of each bar is normalized against `Math.max(...buckets.map(b => b.count))`.
- Color: Primary indigo/cyan theme accent (`#3B82F6` or `--primary`).
- Tooltip or value indicator showing bucket range and count on tap.

---

## 7. Native Device Capabilities Integration

### 7.1 File Download & Share Workflow (`utils/downloader.ts`)
```typescript
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as Haptics from 'expo-haptics';
import { api } from '@/api/client';

export async function downloadAndShareDataset(datasetId: string, defaultFileName: string) {
  try {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    
    // 1. Get presigned R2 URL from backend
    const { data } = await api.get<{ url: string; fileName: string }>(`/datasets/${datasetId}/download`);
    const fileName = data.fileName || defaultFileName;
    const localUri = `${FileSystem.documentDirectory}${fileName}`;

    // 2. Download directly to device storage
    const downloadRes = await FileSystem.downloadAsync(data.url, localUri);

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    // 3. Trigger native share sheet or open in default viewer
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(downloadRes.uri);
    }

    return downloadRes.uri;
  } catch (error) {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    throw error;
  }
}
```

### 7.2 Haptic Feedback Matrix
Tactile cues give the mobile app a polished, native feel:
- **Upvote Button:** `Haptics.impactAsync(ImpactFeedbackStyle.Medium)`
- **Bookmark Button:** `Haptics.impactAsync(ImpactFeedbackStyle.Light)`
- **Pull-to-refresh trigger:** `Haptics.impactAsync(ImpactFeedbackStyle.Light)`
- **Upload / Download Complete:** `Haptics.notificationAsync(NotificationFeedbackType.Success)`
- **Delete / Error Warning:** `Haptics.notificationAsync(NotificationFeedbackType.Warning)`

---

## 8. Directory Structure of the Mobile App

A clean, modular Expo Router folder structure matching the web app's architecture:

```
mobile/
├── app/                              # Expo Router file-based pages
│   ├── (auth)/
│   │   ├── login.tsx
│   │   └── onboarding.tsx
│   ├── (tabs)/
│   │   ├── _layout.tsx
│   │   ├── index.tsx                 # Explore feed
│   │   ├── search.tsx                # Search & Trie autocomplete
│   │   ├── upload.tsx                # Dataset creation
│   │   ├── bookmarks.tsx             # Saved datasets
│   │   └── profile.tsx               # User dashboard
│   ├── dataset/
│   │   ├── [slug].tsx                # Dataset detail
│   │   ├── preview-fullscreen.tsx    # Landscape table preview
│   │   └── edit.tsx                  # Edit metadata
│   ├── user/
│   │   └── [id].tsx                  # Public profile
│   ├── modals/
│   │   ├── tag-picker.tsx            # Categorized tag drawer
│   │   ├── filter-sheet.tsx          # Advanced search filter
│   │   └── column-visibility.tsx     # Table columns toggle
│   ├── _layout.tsx                   # Root layout (Providers, TanStack, Auth)
│   └── +not-found.tsx
├── src/
│   ├── api/                          # Axios API modules
│   │   ├── client.ts                 # Interceptors + Bearer token injection
│   │   ├── auth.api.ts
│   │   ├── datasets.api.ts
│   │   └── users.api.ts
│   ├── components/                   # Reusable UI components
│   │   ├── common/
│   │   │   ├── Button.tsx
│   │   │   ├── Input.tsx
│   │   │   ├── Badge.tsx
│   │   │   └── Skeleton.tsx
│   │   ├── dataset/
│   │   │   ├── DatasetCard.tsx
│   │   │   ├── DataPreviewTable.tsx
│   │   │   ├── DataPreviewColumns.tsx
│   │   │   ├── HistogramChart.tsx
│   │   │   └── VersionTimeline.tsx
│   │   └── search/
│   │       ├── SearchInput.tsx
│   │       └── AutocompleteDropdown.tsx
│   ├── constants/
│   │   ├── categories.ts             # 13 categories & brand colors
│   │   ├── formats.ts                # Supported file extensions
│   │   └── tags.ts                   # Curated Cambodian SYSTEM_TAGS
│   ├── hooks/                        # Custom React hooks
│   │   ├── useAuth.ts
│   │   ├── useUpvote.ts              # Optimistic upvote hook
│   │   ├── useBookmark.ts            # Optimistic bookmark hook
│   │   └── useDebounce.ts
│   ├── store/                        # Global state (Zustand)
│   │   └── auth.store.ts
│   ├── types/                        # Mobile-specific & shared types
│   │   └── index.ts
│   └── utils/                        # Helpers
│       ├── downloader.ts             # FileSystem + Sharing
│       ├── formatters.ts             # File size, date relative
│       ├── preview-stats.ts          # Histogram & numeric quantiles
│       └── secure-storage.ts         # Expo SecureStore wrappers
├── assets/                           # Logos, fonts, placeholder images
├── app.json                          # Expo configuration & deep linking
├── tailwind.config.js                # NativeWind Tailwind config
├── tsconfig.json
└── package.json
```

---

## 9. Phased Implementation Roadmap for AI / Developer

To execute this project methodically, follow these 6 sequential phases:

```
┌────────────────────────────────────────────────────────────────────────┐
│ Phase 1: Setup & Auth                                                  │
│ • Expo init (Expo Router + NativeWind + TypeScript)                    │
│ • SecureStore + Axios client with Bearer token interceptor             │
│ • Google OAuth flow via expo-auth-session + Onboarding screen          │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
┌───────────────────────────────────▼────────────────────────────────────┐
│ Phase 2: Navigation & Explore Feed                                     │
│ • Bottom Tabs (_layout.tsx)                                            │
│ • Explore screen with platform stats & popular categories carousel     │
│ • DatasetCard with FlatList, pull-to-refresh & infinite scroll         │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
┌───────────────────────────────────▼────────────────────────────────────┐
│ Phase 3: Search, Filter & Autocomplete                                 │
│ • Search bar with 250ms debounce                                       │
│ • In-memory Trie integration (/datasets/suggest) dropdown              │
│ • Filter sheet (category pills, format checkboxes, sort options)       │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
┌───────────────────────────────────▼────────────────────────────────────┐
│ Phase 4: Dataset Detail & Mobile Preview Engine                        │
│ • Dataset detail layout (Header, Action Bar, HTML reader)              │
│ • Optimistic Upvote & Bookmark mutations with Haptics                  │
│ • Two-way scrollable Compact Table + Column Visibility sheet           │
│ • Column Insights (Data Health bar + SVG 10-bucket histogram)          │
│ • Native file download & share sheet integration                       │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
┌───────────────────────────────────▼────────────────────────────────────┐
│ Phase 5: Upload Flow & Document Picker                                 │
│ • expo-document-picker integration (CSV, JSON, XLSX, Parquet, ZIP)    │
│ • Tag Picker Bottom Sheet (categorized Cambodian tags, max 5)          │
│ • Multipart upload progress tracker with cancellation support          │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
┌───────────────────────────────────▼────────────────────────────────────┐
│ Phase 6: Dashboard, Offline Bookmarks & Polish                         │
│ • Bookmarks offline cache                                              │
│ • Profile dashboard (My Datasets, Edit Profile, Danger Zone)           │
│ • Dark/Light theme polish & EAS build setup                            │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 10. Key Differences from Web Codebase (Quick Reference for AI)

When reading the existing web code (`frontend/src/`) and translating to mobile:

| Web Feature (`frontend/`) | Mobile Adaptation (`mobile/`) |
|---|---|
| `react-router-dom` (`<Routes>`, `<Route>`) | **Expo Router** file-based navigation (`app/`) |
| Tailwind HTML classes (`div`, `span`, `p`) | **NativeWind** (`View`, `Text`, `TouchableOpacity`, `Pressable`) |
| Browser cookies (`HttpOnly` refresh token) | **`expo-secure-store`** storing JWT Bearer tokens |
| HTML file `<input type="file">` / drag-and-drop | **`expo-document-picker`** native system picker |
| Browser download (`window.location.href = url`) | **`expo-file-system.downloadAsync`** + **`expo-sharing`** |
| Web TipTap rich-text editor | **`react-native-render-html`** for display; structured Markdown inputs for editing |
| `lucide-react` icons | **`lucide-react-native`** |
| Browser `document.cookie` / `localStorage` | **`AsyncStorage`** (preferences) & **`SecureStore`** (auth tokens) |
| Standard browser alerts/dialogs | Custom animated modals / `@gorhom/bottom-sheet` |

---

## 11. Definition of Done for Mobile MVP

An AI or human developer working on the mobile version should consider the MVP complete when:
- [ ] User can authenticate via Google OAuth or demo token on iOS/Android.
- [ ] Explore feed displays real datasets fetched from `https://kh-datahub.duckdns.org/api/datasets`.
- [ ] Search input queries the backend and displays suggestions from the in-memory Trie autocomplete.
- [ ] Dataset detail page renders metadata, rich description HTML, and the two preview modes (Compact Table and Column Insights with SVG histogram).
- [ ] Tapping "Download Dataset" saves the file to the mobile device and presents the native iOS/Android share sheet.
- [ ] User can upvote and bookmark datasets with immediate tactile feedback (haptics) and optimistic counter updates.
- [ ] User can pick a CSV/JSON file using `expo-document-picker` and publish it to KH DataHub with category and tags.
- [ ] User can view their own datasets, bookmarks, and profile stats in the Profile tab.
- [ ] App handles offline/flaky network states gracefully with toast notifications and cached bookmark data.
