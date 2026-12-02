# AAROGYA SIM AI

**Intelligence Meets Human Anatomy.**

An interactive 3D medical education and clinical learning simulation platform built on top of the open-source [Body Atlas 3D](https://github.com/ImliStack/Body-Atlas-3D) anatomy engine.

> **Educational Use Only.** AAROGYA SIM AI is strictly an educational and simulation platform. It is not a clinical diagnostic tool, does not perform patient-specific 3D reconstruction or medical image segmentation, and does not provide medical advice or treatment recommendations.

---

## Key Capabilities

1. **Anatomy Explorer (Original Body Atlas 3D)**
   - 2,234 selectable anatomical structures across 15 systems and 4 regions, male and female reference bodies, 14 detailed organ deep-dives with heartbeat and breathing animations, exploded views, X-ray mode, per-layer opacity, pinned labels, search (`/`), PNG export (`P`), light/dark themes (`T`), and offline PWA support.
2. **Disease Simulation Lab**
   - Native **Anatomy Mode | Simulation Mode** toggle inside organ deep-dives (`heart`, `lungs`, `brain`, `kidneys`, `liver`) with 3D blood-flow/airflow particles, valve & airway comparison indicators, focal brain region overlay, renal stone concept, and hepatic steatosis tint.
3. **Virtual Patient Lab & Case-to-3D Intelligence Engine**
   - Three 6-stage fictional training cases (Cardiovascular, Respiratory, Neurological) synchronized with deterministic manifest-validated entity mapping (`src/engine/anatomyMapper.js`), Intelligent Camera Director, clickable Anatomical Evidence Mapping, Type A MCQs, and Type B interactive 3D structure identification.
4. **Medical Report Visualizer**
   - Client-side PDF (`pdfjs-dist`, lazy-loaded) and text extraction, 5 synthetic demonstration reports, negation/context classification (positive, negative, historical, uncertain, unmatched), verbatim source evidence highlighting, and multilingual terminology explanations (English, Hindi, Bengali).
5. **Context-Aware AI Medical Mentor & Guided Tours**
   - Collapsible assistant aware of active system, organ, structure, simulation, case stage, and report finding; validated 10-type AI-to-3D action engine (`src/engine/aiActionEngine.js`), Web Speech API voice commands & TTS playback, 3 Guided Anatomy Tours, and secure server-side Gemini integration (`/api/mentor`) with clearly labelled offline curated fallback.
6. **Adaptive Learning Engine & Institutional Demo Analytics**
   - Local schema-v2 event tracking (`localStorage`), deterministic topic mastery classification, 3D Learning Progress Map overlay, 6-type interactive examination with Pre/Post assessment tracking, personalized learning pathways, printable/CSV/JSON report export, and a clearly separated **Synthetic Institutional Demonstration Data** view.

---

## Local Development

```bash
npm install
npm run dev        # http://localhost:5180
```

Optional live AI Medical Mentor proxy (in a second terminal, server-side only):

```bash
GEMINI_API_KEY=your_key_here npm run mentor
```

Validation & production build:

```bash
npm run validate
npm run build
npm run preview
```

---

## Vercel Deployment

The repository includes `vercel.json` and `api/mentor.js`:

- **Framework Preset**: Vite
- **Build Command**: `npm run build`
- **Output Directory**: `dist`
- **Environment Variable (Optional)**: `GEMINI_API_KEY` (set in Vercel Project Settings → Environment Variables; never exposed to frontend code).
- **Routing & Caching**: `/api/*` routes directly to Vercel Serverless Functions (`api/mentor.js`); `/sw.js` uses `no-cache` for safe PWA updates; `/models/*`, `/organs/*`, and `/assets/*` are cached as immutable static assets.

---

## Attribution & Licenses

| Source | Component | License |
|---|---|---|
| [Body Atlas 3D](https://github.com/ImliStack/Body-Atlas-3D) — ImliStack | Core 3D anatomy viewer & architecture | Open Source |
| [BodyParts3D 4.0](https://lifesciencedb.jp/bp3d/) — © DBCLS | Whole-body reference geometry & FMA concepts | CC BY 4.0 |
| [HuBMAP Female Reference v1.5](https://doi.org/10.48539/HBM352.BTSQ.586) — Browne & Schlehlein | Female reference body | CC BY 4.0 |
| [ashemag/human-atlas](https://github.com/ashemag/human-atlas) | Packed browser geometry | MIT code · CC BY 4.0 data |
| [OrganUI](https://github.com/organui) | 14 detailed organ models | MIT code · CC BY 4.0 / CC BY-SA |
| three.js, React Three Fiber, drei, postprocessing, three-mesh-bvh, pdfjs-dist | 3D rendering & PDF extraction | MIT / Apache-2.0 |

Full anatomical attributions are preserved in [`public/ATTRIBUTION.md`](public/ATTRIBUTION.md) and [`public/organs/ATTRIBUTION.md`](public/organs/ATTRIBUTION.md).
