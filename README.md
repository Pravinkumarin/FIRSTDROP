# FirstDrop

Voluntary emergency blood donor coordination platform built with **Next.js (App Router)**, **React Context API**, **Tailwind CSS**, REST API routes, and **Google Gemini AI**.

**Live deployment:** [Open FirstDrop](https://firstdrop-sexh-bxp5sbju7-pravinkumarin.vercel.app/)

## The Problem
During blood emergencies, hospitals and families rely on messy WhatsApp forwards that:
- Lack verification (outdated forwards, missing hospital names, wrong numbers)
- Spam hundreds of ineligible people (wrong blood group or still in cooldown)
- Waste critical minutes making manual calls

At the same time, **paying donors cash for blood is illegal in India** (*Common Cause v. Union of India*, 1996, National Blood Policy) and unsafe per WHO guidelines. FirstDrop keeps donation strictly voluntary and sustains itself through **hospital/blood-bank coordination software and campus/CSR blood-drive management** — never by selling blood or paying donors.

## Key Features
- **Live Emergency Requests Board (`/`, `/requests`)** — Create, search, filter (status, blood group, city), edit, verify, fulfill, and delete requests.
- **Request Detail & Smart Donor Ranking (`/requests/[id]`)** — Strictly computes medical ABO/Rh compatibility in code, ranks eligible nearby donors (preserving rare `O-` reserves when exact matches exist), and generates a clean, zero-spam outreach alert.
- **Clean a WhatsApp Forward (`/parse`)** — Paste messy forwarded text to extract structured request fields, detect missing verification details, and flag illegal payment wording or chain-forward patterns before publishing.
- **Voluntary Donor Directory (`/donors`)** — Full CRUD with automatic NBTC cooldown calculation (90 days men, 120 days women) and pause/resume availability toggles.
- **Hospital Desk & Stock (`/hospital`)** — Real-time 8-group blood inventory management with low-stock warnings and the transparent legal revenue model.

## Tech Stack
- **Frontend:** Next.js 15 (App Router), React 19, Tailwind CSS v4, Lucide Icons
- **State Management:** React Hooks (`useState`, `useEffect`, `useMemo`, `useCallback`) + React Context API (`BloodContext`)
- **Backend / APIs:** Next.js Route Handlers (`/api/requests`, `/api/donors`, `/api/inventory`, `/api/ai/parse-message`, `/api/ai/rank-donors`)
- **AI:** Google Gemini REST API (`gemini-2.5-flash`) with deterministic fallback parser/ranker when no API key is configured

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Configure environment variables:
   ```bash
   cp .env.example .env.local
   ```
   Add your **Google Gemini API key** to `.env.local`:
   ```env
   GEMINI_API_KEY=your_actual_key_here
   ```
   *(Never commit `.env.local` to GitHub. Without a key, the app still runs cleanly using its built-in smart fallback parser and deterministic medical ranker.)*

3. Run the dev server:
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000`.

## Deployment (Vercel)
1. Push this repo to GitHub (confirm `.env.local` is ignored).
2. Import the repo in Vercel.
3. Add `GEMINI_API_KEY` in Vercel → Project Settings → Environment Variables.
4. Deploy.
