# Holy Heart Christian Academy — Website & CMS

Official web application and built-in Content Management System (CMS) for **Holy Heart Christian Academy** (1957 Juan Luna Street, Tondo, Manila).

## Features

- **Public School Website**: Responsive landing site with editable school identity, hero banner, About / Academics / Admissions / Student Life sections, custom sections, campus gallery (photos, YouTube, and Facebook video cards), news & announcements stream, and an admissions inquiry form.
- **Built-In Staff Portal (`#/admin`)**:
  - Email/Password and Google authentication with administrator approval queue.
  - Role-based permissions (**Administrator** for full site, inquiries, analytics, team, and logs; **Moderator** for news & gallery updates).
  - Built-in **Analytics** (14-day website visitors, popular sections, admissions conversion funnel, and optional Google Analytics 4 support).
  - **Activity History Log** with automatic 30-day cleanup.
  - Direct **Cloudinary** browser photo uploads for static hosting, plus an internal Campus Library.
  - Staff Account Settings (display name, password update, and Admin Dark/Light mode).

## Tech Stack

- **Frontend**: React, TypeScript, Vite, Tailwind CSS
- **Backend / Database**: Firebase Authentication & Cloud Firestore (`firebase-applet-config.json`, `firestore.rules`)
- **Optional Local Server**: Express (`server.ts`) for local development and optional server-side `/api/upload`

## Getting Started

1. **Install dependencies**

   ```sh
   npm install
   ```

2. **Run locally**

   ```sh
   npm run dev
   ```

   Open `http://localhost:3000`. To access the staff CMS, go to `http://localhost:3000/#/admin`.

3. **Build for static hosting**

   ```sh
   npm run build
   ```

   The production bundle is generated in `dist/`.

## Deployment & Handover Setup

### 1. Hosting (Cloudflare Pages / Workers, Vercel, Netlify, or GitHub Pages)
- **Cloudflare Workers & Pages / Vercel / Netlify** *(Recommended for clean `.pages.dev` / `.vercel.app` or custom `.edu.ph` URLs)*:
  - Build command: `npm install && npm run build` (or `npm run build` on Cloudflare Pages)
  - Output directory: `dist`
  - If using **Cloudflare Workers Builds** and it fails looking for a lockfile (`npm ci` / `bun install --frozen-lockfile`), add build variable `SKIP_DEPENDENCY_INSTALL` = `true` under **Settings → Build → Variables and secrets** and set the build command to `npm install && npm run build`.
- **GitHub Pages**:
  - Included workflow: `.github/workflows/deploy.yml`
  - Enable **Settings → Pages → Source: GitHub Actions**.

### 2. Firebase Configuration
In the **Firebase Console** for the project configured in `firebase-applet-config.json`:
1. **Authentication → Sign-in method**: Ensure **Google** and **Email/Password** are enabled.
2. **Authentication → Settings → Authorized domains**: Add the live website domain (e.g., `hhca-tondo.pages.dev` or your custom `.edu.ph` domain).
3. **Firestore Rules**: Security rules are defined in `firestore.rules`.

### 3. Cloud Photo Uploads (Cloudinary)
1. Create a free Cloudinary account and create an **Unsigned** upload preset under **Settings → Upload → Upload presets**.
2. Sign in to `#/admin` as an **Administrator**, open **Site Identity & Settings**, enter your **Cloudinary Cloud Name** and **Upload Preset**, and save.
