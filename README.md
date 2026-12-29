# Chime

A modern, WhatsApp-style messaging application initially focused on Sri Lankan users, built with **Expo + React Native + TypeScript** and **Expo Web (`react-native-web`)**.

> **Current Stage: Phase 1 — Frontend & Local Mock Layer**
> All authentication, chat history, media previews, privacy toggles, and Google Account backup states run locally via `AsyncStorage` behind clean service interfaces (`src/services/contracts.ts`). No backend or database is connected yet so Phase 1 can be previewed directly in a PC browser (`expo start --web`) while keeping the codebase ready for **Android `.apk`** builds and **Phase 2 (Supabase)**.

---

## Implemented Features (Phase 1)

### 1. Authentication & Onboarding
- **Sign In & Create Account:** Email, password, display name, and `@username` validation (`src/app/(auth)/login.tsx`, `src/app/(auth)/register.tsx`).
- **One-Click Demo Login:** Quick-fill button on the login screen for the seeded Sri Lankan demo account (`kavindu@chime.lk` / `chime123`).
- **Session Persistence:** Local account registration and login persistence via `AsyncStorage`.

### 2. Responsive Chats & 1-on-1 Messaging
- **Adaptive Layout:**
  - **PC / Wide Screens (`>= 768px`):** WhatsApp Web–style split view with the Chats sidebar on the left and the active 1-on-1 chat thread on the right (`src/app/(main)/index.tsx`).
  - **Mobile Screens:** Stack navigation to `src/app/(main)/chat/[id].tsx`.
- **Start New Chat:** Rounded Peach floating `+` button at the bottom-right opens `NewChatModal` to search contacts by display name or `@username`.
- **Interactive Mock Messaging:** Local contacts with Sri Lankan names/contexts, live `"typing..."` indicator, and simulated peer replies.
- **Long-Press Chat Actions:** Long-press any chat row to **Pin chat**, **Mute chat**, **Archive chat** (accessible via the **Archived Chats** toggle), or **Delete chat**.

### 3. Rich Message Interactions
- **Message Header Menu (`chevron-down`) & Long-Press:**
  - **Reply / Quote:** Reply to any text, photo, or voice message with a quoted snippet inside the bubble.
  - **Emoji Reactions:** Quick reactions (`❤️`, `😂`, `👍`, `😮`, `😢`, `🙏`) rendered as toggleable pills beneath bubbles.
  - **Copy Text:** Cross-platform copy via `expo-clipboard` with `"Copied"` feedback.
  - **Delete Message:** Prompt to **Delete for everyone** *(replaces own message with a deleted notice)* or **Delete for me** *(removes from your thread)*.
- **Mocked Voice Notes:** Tap the **Mic** button when the text box is empty to record with a live timer and animated waveform, and play/pause voice messages directly inside chat bubbles (`VoiceNotePlayer`).
- **Photo Upload Editor (`expo-image-picker` + `expo-image-manipulator` + `react-native-svg`):**
  - Pick photos from computer/gallery and customize before sending in `ImageEditorModal`:
    - **Crop & Rotate:** `Original`, `1:1`, `4:3`, `16:9` aspect presets + 90° rotation.
    - **Draw:** Freehand pen tool with 6 colors, 3 stroke widths (`S`/`M`/`L`), Undo, and Clear.
    - **Add Text:** Draggable text stickers with color options and optional dark backdrop.
    - **Send in HD:** Toggle high-resolution export (`HD` badge).
    - **One-Time Photo (View Once):** Toggle `(1)` so the photo can only be opened once before switching to `"Opened"`.
  - **Borderless Photo Bubbles & Lightbox:** Clean edge-to-edge photo bubbles and full-screen preview modal.

### 4. Profile, Privacy, Appearance & Google Backup
Accessible from the profile button or brand header on the home screen (`src/app/(main)/profile.tsx`):
- **Edit Profile:** Update display name, `@username`, bio, and avatar color (`EditProfileModal`).
- **Privacy:**
  - Toggle **Show Last Seen Time**, **Show Online Status**, and **Read Receipts**.
  - **Blocked Users List:** Block contacts via `BlockUserModal`, unblock from Privacy or directly inside a blocked chat thread.
- **Appearance:** Switch between **Light Peach** and **Dark Espresso** themes (colors matched to `assets/chime-logo.png`).
- **Chat Backup (Google Account UI):** Link/switch/disconnect a Google email, set auto-backup frequency (`Off`, `Daily`, `Weekly`, `Monthly`), toggle Wi-Fi-only backups, and trigger local backup snapshots.
- **Preferences & Sign Out:** Notification and Chime sound toggles, plus Sign Out.

---

## Tech Stack

- **Framework:** Expo (`~58.1.5`), React Native (`0.88.2`), React (`19.3.0`), TypeScript (`~6.0.3`)
- **Navigation:** `expo-router` (`~58.1.2`) with typed routes (`src/app/`)
- **Web Preview:** `react-native-web` (`^0.21.4`) + `react-dom`
- **Media & UI:** `expo-image-picker`, `expo-image-manipulator`, `react-native-svg`, `expo-linear-gradient`, `expo-clipboard`, `@expo/vector-icons`
- **Local Storage:** `@react-native-async-storage/async-storage`

---

## Project Structure

```text
assets/
  chime-logo.png          # Chime app logo
  icon.png
  favicon.png
src/
  app/                    # Expo Router screens only
    _layout.tsx           # Root providers + web scrollbar hiding
    (auth)/
      _layout.tsx
      login.tsx
      register.tsx
    (main)/
      _layout.tsx
      index.tsx           # Responsive Chats hub + split view + FAB
      profile.tsx         # Profile, Privacy, Appearance & Google Backup
      chat/[id].tsx       # Mobile 1-on-1 chat route
  components/             # Reusable UI & modals
  constants/theme.ts      # Peach Light & Dark color tokens
  context/                # AuthContext, ChatContext, ThemeContext
  services/
    contracts.ts          # IAuthService & IChatService interfaces
    mockAuthService.ts    # Phase 1 local auth implementation
    mockChatService.ts    # Phase 1 local chat, backup & block logic
    mockData.ts           # Seeded Sri Lankan contacts & chats
  types/chat.ts           # Domain & UI types
  utils/
    bakeImageWeb.ts       # Web canvas compositing for edited photos
    formatTime.ts         # Message, backup & duration formatters
```

---

## Getting Started

1. **Install dependencies:**
   ```powershell
   npm install
   ```

2. **Preview in your PC browser:**
   ```powershell
   npx expo start --web
   ```
   Or using the npm script:
   ```powershell
   npm run web
   ```

3. **Demo Credentials:**
   - **Email:** `kavindu@chime.lk`
   - **Password:** `chime123`
   *(Or click **Fill Demo Account (@kavindu)** on the Sign In screen, or create a new local account via **Create Account**.)*

4. **Typecheck & Lint:**
   ```powershell
   npx @expo/agent-cli typecheck
   npx @expo/agent-cli lint
   ```

---

## Roadmap — Phase 2 (Backend & Cloud Sync)

The frontend already programs against `IAuthService` and `IChatService` in `src/services/contracts.ts`. Phase 2 will plug in:
- **Supabase Auth** (Email / Google Sign-In)
- **Supabase Postgres + RLS** (profiles, conversations, messages, privacy & blocked users)
- **Supabase Realtime** (live 1-on-1 message delivery, typing indicators, presence/last-seen)
- **Supabase Storage** (avatars, HD photos, voice notes)
- **Google Drive OAuth Backup** (replacing the Phase 1 local Google Account backup simulation)
- **Android `.apk` Build** via EAS Build
