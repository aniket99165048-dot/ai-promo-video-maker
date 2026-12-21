# PromoForge Studio — Free AI Promo Video Maker (Remotion + Browser Editor)

A modular, watermark-free promotional video creation studio built with **React, TypeScript, Vite, Tailwind CSS, Remotion, IndexedDB, Web Audio API, HTML5 Canvas, and FFmpeg.wasm**, paired with an optional **Local Processing Engine** (`localhost:4848`) for local Remotion CLI rendering and open-source AI lip-sync (**Wav2Lip** / **SadTalker**).

---

## 1. Architecture (Two-Part Free Design)

Static web hosts (Vercel, Netlify, GitHub Pages) cannot run heavy PyTorch GPU models or unrestricted server-side FFmpeg. PromoForge cleanly separates responsibilities:

1. **Free Static Browser App (`/src`)** — Deployable to Vercel, Netlify, or GitHub Pages at $0 cost:
   - Full multi-track timeline editor, Remotion Player live preview, IndexedDB project/asset autosave, JSON import/export, Script-to-Video auto-generator, 12+ cinematic background presets, animated overlays/cards, Web Audio waveform + ducking mixer, and watermark-free Browser Export (HTML5 Canvas + Web Audio + FFmpeg.wasm).
2. **Optional Local Processing Engine (`/local-engine`)** — Runs on your own Windows/macOS/Linux machine:
   - Exposes `http://localhost:4848` API for native **Remotion CLI H.264/AAC rendering**, **Wav2Lip** video lip-sync, and **SadTalker** photo-to-talking-presenter generation with optional NVIDIA CUDA acceleration.
   - The browser studio works completely standalone when the local engine is offline.

---

## 2. Open-Source & License Audit

| Component | License / Usage Terms | Notes |
| :--- | :--- | :--- |
| React, Vite, Tailwind CSS, Lucide, idb, Express | MIT | Free for personal & commercial use. |
| FFmpeg / FFmpeg.wasm | LGPL / GPL (depends on codec build) | `libx264` builds are GPL; review compliance if redistributing binaries. |
| Remotion (`remotion`, `@remotion/player`, `@remotion/cli`) | Remotion Free License | Free for individuals and companies/teams of up to 3 people. Larger companies require a paid Remotion Company License. |
| Wav2Lip | Research / Non-Commercial Weight Restriction | Check upstream Wav2Lip repository license before commercial deployment. |
| SadTalker | Apache-2.0 (code) / Model Weight Terms | Review upstream checkpoint licenses before commercial use. |
| Music & SFX | User-Supplied | No copyrighted music is bundled. Import CC0/royalty-free MP3/WAV files. |

---

## 3. Installation & Running Locally

### Prerequisites
- **Node.js 20+** (`node -v`)
- **FFmpeg** (optional, required only for Local Processing Engine)
- **Python 3.10+** (optional, required only for Wav2Lip / SadTalker)

### Windows (PowerShell)
```powershell
npm install
npm run typecheck
npm run dev
```
Optional Local Engine (in a second terminal):
```powershell
cd local-engine
npm install
npm start
```

### macOS (Terminal)
```bash
brew install node ffmpeg
npm install
npm run typecheck
npm run dev
```
Optional Local Engine:
```bash
cd local-engine && npm install && npm start
```

### Linux (Ubuntu / Debian)
```bash
sudo apt update && sudo apt install -y nodejs npm ffmpeg python3 python3-pip
npm install
npm run typecheck
npm run dev
```
Optional Local Engine:
```bash
cd local-engine && npm install && npm start
```

### Production Build & Remotion CLI Test
```bash
npm run build
npm run remotion:studio
```

---

## 4. Optional AI Lip-Sync Setup (Wav2Lip & SadTalker)

> **Important:** Static photos are explicitly labeled as `Static Photo (Not AI Video)` in the UI. Genuine talking-head lip-sync requires installing open-source model checkpoints locally (or importing a pre-generated presenter video).

1. Create `local-engine/models/`.
2. For **Wav2Lip**: clone the official Wav2Lip repo into `local-engine/models/Wav2Lip`, install its Python requirements, and place `wav2lip_gan.pth` into `local-engine/models/Wav2Lip/checkpoints/`.
3. For **SadTalker**: clone the official SadTalker repo into `local-engine/models/SadTalker` and download its checkpoints per upstream instructions.
4. Restart `npm start` inside `local-engine/` and click **Browser Mode / Local Engine** in the top bar to reconnect.

---

## 5. Free Frontend Deployment & Hosting Limits

### Vercel (Recommended — includes `vercel.json` COOP/COEP headers for FFmpeg.wasm)
```bash
npm i -g vercel
vercel --prod
```
*Free Hobby Tier Limits:* 100 GB bandwidth/month, static hosting only, personal/non-commercial use per Vercel Hobby terms.

### Netlify (includes `netlify.toml` COOP/COEP headers)
1. Push repository to GitHub.
2. Connect repo in Netlify → Build command: `npm run build` → Publish directory: `dist`.
*Free Starter Tier Limits:* 100 GB bandwidth/month, 300 build minutes/month.

### GitHub Pages (includes `.github/workflows/deploy.yml`)
1. Push to `main` branch on GitHub.
2. Enable **Settings → Pages → Source: GitHub Actions**.
*Free Tier Limits:* 1 GB repository/site soft limit, 100 GB bandwidth/month. Note: GitHub Pages does not allow custom `COOP/COEP` HTTP response headers natively, so browser export will gracefully fall back to WebM unless you use Vercel/Netlify or the Local Processing Engine.
