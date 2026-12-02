<div align="center">

# AAROGYA SIM AI

### Intelligence Meets Human Anatomy.

**AI-Powered Immersive Medical Education & Simulation Platform**

![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![Three.js](https://img.shields.io/badge/Three.js-3D-000000?style=for-the-badge&logo=threedotjs)
![Gemini](https://img.shields.io/badge/Gemini-Artificial_Intelligence-4285F4?style=for-the-badge&logo=google)
![Vite](https://img.shields.io/badge/Vite-Frontend-646CFF?style=for-the-badge&logo=vite)
![Healthcare](https://img.shields.io/badge/Healthcare-Innovation-00875A?style=for-the-badge)
![Status](https://img.shields.io/badge/Status-Prototype-orange?style=for-the-badge)

**Explore · Visualize · Understand · Learn**

<img src="./docs/screenshots/overview-light.jpg" width="100%" alt="Interactive anatomical workspace">

*Reference anatomy workspace inherited from Body Atlas 3D.*

</div>

---

## Overview

AAROGYA SIM AI is an immersive medical education prototype that combines artificial intelligence, interactive 3D anatomy, educational disease simulations, virtual patient scenarios, medical report visualization and adaptive learning.

The platform aims to transform complex medical information into interactive anatomical learning experiences.

Unlike a conventional anatomy atlas, AAROGYA SIM AI introduces an interconnected educational intelligence layer over an existing 3D anatomical foundation.

---

## Project Vision

```mermaid
flowchart LR
    A["Traditional Medical Education"] --> B["AAROGYA SIM AI"]
    B --> C["Interactive 3D Anatomy"]
    B --> D["Artificial Intelligence"]
    B --> E["Educational Simulation"]
    B --> F["Adaptive Learning"]

    C --> G["Immersive Medical Education"]
    D --> G
    E --> G
    F --> G

    style B fill:#626b4d,color:#ffffff
    style G fill:#e8e3d5,color:#25251f
```

---

## Project Gallery

### Immersive Anatomical Workspace

| Light Environment | Dark Environment |
| :---: | :---: |
| ![Light Mode](./docs/screenshots/overview-light.jpg) | ![Dark Mode](./docs/screenshots/overview-dark.jpg) |

### Advanced Anatomical Visualization

| X-Ray Visualization | Exploded Anatomy |
| :---: | :---: |
| ![X-Ray](./docs/screenshots/xray.jpg) | ![Exploded View](./docs/screenshots/exploded.jpg) |

### Interactive Organ Exploration

| Cardiovascular Anatomy | Neurological Anatomy |
| :---: | :---: |
| ![Heart](./docs/screenshots/heart-structure.jpg) | ![Brain](./docs/screenshots/brain-dark.jpg) |

### Anatomical Reference Models

| Female Anatomy | Muscular System |
| :---: | :---: |
| ![Female Anatomy](./docs/screenshots/female.jpg) | ![Muscular System](./docs/screenshots/female-muscles.jpg) |

### Precision Exploration

| Anatomical Focus | Layer Opacity |
| :---: | :---: |
| ![Focus Mode](./docs/screenshots/focus-mode.jpg) | ![Opacity Control](./docs/screenshots/opacity.jpg) |

### Educational Experience

| Anatomy Quiz | Anatomical Search |
| :---: | :---: |
| ![Quiz](./docs/screenshots/quiz.jpg) | ![Search](./docs/screenshots/search-dark.jpg) |

The gallery above contains existing reference screenshots from the Body Atlas 3D foundation. Updated screenshots of AAROGYA SIM AI's additional modules will be included after feature verification.

---

## Core Innovations

| Innovation | Description |
| :--- | :--- |
| Disease Simulation Engine | Interactive educational disease visualizations |
| Virtual Patient Intelligence | Fictional case-based medical learning |
| Case-to-3D Engine | Medical terminology mapped to reference anatomy |
| Report-to-3D Visualizer | Anatomical references extracted from educational reports |
| AI Medical Mentor | Context-aware anatomical learning assistance |
| Voice-to-3D Intelligence | Natural-language anatomical navigation |
| Adaptive Assessment | Performance-based educational recommendations |
| Learning Analytics | Individual educational progress tracking |

---

## Innovation Ecosystem

```mermaid
flowchart TD
    A["AAROGYA SIM AI"]

    A --> B["Anatomical Intelligence"]
    A --> C["Educational Simulation"]
    A --> D["AI Assistance"]
    A --> E["Adaptive Learning"]

    B --> B1["3D Anatomy Explorer"]
    B --> B2["Case-to-3D Mapping"]
    B --> B3["Report-to-3D Mapping"]

    C --> C1["Disease Visualization"]
    C --> C2["Virtual Patients"]

    D --> D1["AI Medical Mentor"]
    D --> D2["Voice-to-3D Control"]

    E --> E1["Interactive Assessment"]
    E --> E2["Learning Analytics"]
    E --> E3["Personalized Revision"]

    style A fill:#626b4d,color:#ffffff
    style B fill:#e8e3d5,color:#25251f
    style C fill:#e8e3d5,color:#25251f
    style D fill:#e8e3d5,color:#25251f
    style E fill:#e8e3d5,color:#25251f
```

---

## 01 — Interactive Disease Simulation Engine

The simulation module is designed to explain selected medical concepts through animated anatomical reference models.

### Simulation Workflow

```mermaid
flowchart TD
    A["Select Anatomical Organ"] --> B["Load Reference 3D Model"]
    B --> C["Select Educational Condition"]
    C --> D["Load Simulation Parameters"]
    D --> E["Render Educational Overlays"]
    E --> F["Interactive Simulation"]

    F --> G["Play / Pause"]
    F --> H["Adjust Speed"]
    F --> I["Reset"]
    F --> J["Anatomical Explanation"]

    style F fill:#626b4d,color:#ffffff
```

### Educational Scope

- Cardiovascular concepts.
- Respiratory concepts.
- Neurological concepts.
- Normal and illustrative abnormal anatomy.
- Interactive animation controls.
- Anatomical highlighting.

These simulations are educational illustrations, not clinically validated disease models.

---

## 02 — Virtual Patient Intelligence

Structured fictional medical cases connect theoretical information with anatomical exploration.

```mermaid
flowchart TD
    A["Select Fictional Patient"] --> B["Read Educational Case"]
    B --> C["Identify Anatomical References"]
    C --> D["Case-to-3D Engine"]
    D --> E["Highlight Relevant Anatomy"]
    E --> F["Guided Educational Exploration"]
    F --> G["Interactive Assessment"]
    G --> H["Performance Feedback"]
    H --> I["Learning Recommendations"]

    style D fill:#626b4d,color:#ffffff
    style I fill:#e8e3d5,color:#25251f
```

The module is intended to strengthen anatomical understanding through guided learning rather than automated clinical diagnosis.

---

## 03 — Case-to-3D Intelligence

The anatomical mapping engine connects educational case terminology with validated anatomical structure identifiers.

```mermaid
flowchart TD
    A["Educational Medical Case"] --> B["Entity Extraction"]
    B --> C["Terminology Normalization"]
    C --> D["Anatomical Manifest Lookup"]
    D --> E{"Valid Structure?"}

    E -->|Yes| F["Validated Anatomical ID"]
    E -->|Ambiguous| G["Request Clarification"]
    E -->|No| H["Unmatched Reference"]

    F --> I["Select 3D Structure"]
    I --> J["Camera Focus"]
    J --> K["Anatomical Highlight"]

    style D fill:#626b4d,color:#ffffff
    style K fill:#e8e3d5,color:#25251f
```

### Design Principles

- Validated anatomical identifiers.
- Anatomical alias recognition.
- Laterality handling.
- Ambiguous reference detection.
- Safe handling of unmatched references.
- Existing viewer integration.

---

## 04 — Medical Report-to-3D Visualizer

The report visualization module is designed to connect documented anatomical references with interactive reference anatomy.

```mermaid
flowchart TD
    A["Educational PDF / Text Report"] --> B["Document Validation"]
    B --> C["Text Extraction"]
    C --> D["Anatomical Entity Recognition"]
    D --> E["Context and Negation Analysis"]
    E --> F["Anatomical Mapping"]

    F --> G{"Mapping Available?"}

    G -->|Yes| H["Reference Anatomy Highlight"]
    G -->|No| I["Unmatched Reference"]

    H --> J["Interactive 3D Visualization"]
    H --> K["Supporting Report Evidence"]

    style F fill:#626b4d,color:#ffffff
    style J fill:#e8e3d5,color:#25251f
```

### Important Limitations

This module does not perform raw MRI interpretation, tumor detection, patient-specific anatomical reconstruction or automated medical diagnosis.

Synthetic educational reports should be used for demonstrations.

---

## 05 — AI Medical Mentor

An educational AI assistant designed to understand the learner's current anatomical context.

```mermaid
sequenceDiagram
    participant U as Learner
    participant UI as Medical Mentor
    participant C as Anatomy Context
    participant API as Server API
    participant AI as Gemini
    participant V as 3D Viewer

    U->>UI: Ask an anatomical question
    UI->>C: Retrieve selected anatomy
    C-->>UI: Validated educational context
    UI->>API: Send educational request
    API->>AI: Generate explanation
    AI-->>API: Educational response
    API-->>UI: Return response
    UI->>V: Execute validated anatomy action
    UI-->>U: Text or voice explanation
```

### Example Commands

- Show me the human heart.
- Highlight the left ventricle.
- Explain the respiratory system.
- Focus on the brain.
- Open the heart simulation.

---

## 06 — Voice-to-3D Intelligence

Natural-language interaction with the anatomical workspace.

```mermaid
flowchart LR
    A["English Voice Input"] --> B["Speech Recognition"]
    B --> C["Command Interpretation"]
    C --> D["Validated Action Engine"]
    D --> E["3D Anatomy Viewer"]

    C --> F["Educational Explanation"]
    F --> G["Speech Synthesis"]

    style D fill:#626b4d,color:#ffffff
    style E fill:#e8e3d5,color:#25251f
```

### Intended Capabilities

- English voice commands.
- Anatomical structure selection.
- Camera focus.
- Organ exploration.
- Educational audio explanations.
- Professional male English voice preference.
- Text-based fallback.

Voice functionality depends on browser compatibility and available speech services.

---

## 07 — Adaptive Medical Learning

The adaptive learning architecture uses actual educational assessment performance to generate targeted recommendations.

```mermaid
flowchart TD
    A["Anatomical Assessment"] --> B["Answer Evaluation"]
    B --> C["Performance Analysis"]
    C --> D["Topic-Level Accuracy"]
    D --> E["Learning Gap Identification"]
    E --> F["Personalized Recommendation"]
    F --> G["Targeted Anatomy Practice"]
    G --> H["Reassessment"]
    H --> C

    style E fill:#626b4d,color:#ffffff
    style F fill:#e8e3d5,color:#25251f
```

---

## 08 — Learning Analytics

The learning analytics module is designed to transform learner activity into meaningful educational insights.

```mermaid
flowchart LR
    A["Quiz Results"] --> E["Learning Progress Engine"]
    B["Completed Cases"] --> E
    C["Anatomical Identification"] --> E
    D["Completed Lessons"] --> E

    E --> F["Topic Performance"]
    E --> G["Learning Dashboard"]
    E --> H["Revision Recommendations"]

    style E fill:#626b4d,color:#ffffff
```

Institutional demonstration statistics must be clearly distinguished from actual learner data.

---

## Complete System Architecture

```mermaid
flowchart TB
    U["Medical Learner"]

    subgraph FRONTEND["Interactive Frontend"]
        UI["React Workspace"]
        NAV["Navigation and Controls"]
        STATE["Zustand Application State"]
    end

    subgraph MODULES["Medical Education Modules"]
        DL["Disease Simulation"]
        VP["Virtual Patient Lab"]
        RV["Report Visualizer"]
        AM["AI Medical Mentor"]
        AS["Adaptive Assessment"]
    end

    subgraph INTELLIGENCE["Educational Intelligence Layer"]
        MAP["Anatomical Mapping Engine"]
        ACT["Validated AI Action Engine"]
        REP["Report Processing Engine"]
        ADP["Adaptive Learning Engine"]
        VOICE["Voice Engine"]
    end

    subgraph VISUAL["Immersive Visualization"]
        THREE["Three.js"]
        R3F["React Three Fiber"]
        MODEL["Anatomical Assets"]
        FX["Simulation Effects"]
    end

    subgraph SERVICES["Supporting Services"]
        API["Server-Side API"]
        GEMINI["Gemini AI"]
        LOCAL["Local Learning Storage"]
        ANALYTICS["Learning Analytics"]
    end

    U --> UI
    UI --> NAV
    UI --> STATE

    STATE --> DL
    STATE --> VP
    STATE --> RV
    STATE --> AM
    STATE --> AS

    DL --> FX
    VP --> MAP
    RV --> REP
    REP --> MAP
    AM --> ACT
    AM --> VOICE
    AS --> ADP

    MAP --> R3F
    ACT --> R3F
    FX --> R3F
    R3F --> THREE
    THREE --> MODEL

    AM --> API
    API --> GEMINI

    ADP --> LOCAL
    LOCAL --> ANALYTICS

    style UI fill:#626b4d,color:#ffffff
    style MAP fill:#626b4d,color:#ffffff
    style R3F fill:#626b4d,color:#ffffff
    style GEMINI fill:#e8e3d5,color:#25251f
```

This diagram describes the intended integrated architecture of the prototype.

---

## Technology Stack

<div align="center">

| Frontend | Visualization | Intelligence | Infrastructure |
| :---: | :---: | :---: | :---: |
| React | Three.js | Gemini AI | Node.js |
| Vite | React Three Fiber | Anatomical Mapping | GitHub |
| JavaScript | React Three Drei | Adaptive Engine | Vercel |
| CSS | WebGL | Web Speech API | Server API |
| Zustand | GLB Models | Validated AI Actions | Local Storage |

</div>

---

## Project Structure

```text
AAROGYA-SIM-AI/
└── Body-Atlas-3D-main/
    ├── api/
    │   └── mentor.js
    ├── server/
    │   └── gemini-proxy.mjs
    ├── public/
    │   ├── models/
    │   ├── organs/
    │   └── ATTRIBUTION.md
    ├── src/
    │   ├── data/
    │   │   ├── guidedTours.js
    │   │   ├── syntheticReports.js
    │   │   └── virtualPatients.json
    │   ├── engine/
    │   │   ├── adaptiveEngine.js
    │   │   ├── aiActionEngine.js
    │   │   ├── anatomyMapper.js
    │   │   ├── reportProcessor.js
    │   │   ├── simulations.js
    │   │   └── voiceEngine.js
    │   ├── modules/
    │   │   ├── AdaptiveAssessment.jsx
    │   │   ├── AiMentor.jsx
    │   │   ├── DiseaseLab.jsx
    │   │   ├── LearningDashboard.jsx
    │   │   ├── ReportVisualizer.jsx
    │   │   └── VirtualPatientLab.jsx
    │   ├── scene/
    │   ├── ui/
    │   ├── App.jsx
    │   ├── store.js
    │   └── styles.css
    ├── docs/
    │   ├── screenshots/
    │   └── FEATURE-VERIFICATION.md
    ├── scripts/
    ├── .env.example
    ├── package.json
    ├── vite.config.js
    ├── vercel.json
    └── README.md
```

---

## Installation

### Clone Repository

```bash
git clone https://github.com/Z-Suraj/AAROGYA-SIM-AI.git
```

### Navigate to Project

```bash
cd AAROGYA-SIM-AI/Body-Atlas-3D-main
```

### Install Dependencies

```bash
npm install
```

### Environment Configuration

Create a local `.env` file using `.env.example` as the reference.

Configure the required server-side Gemini API credentials.

Never expose API credentials in client-side code or commit them to GitHub.

### Start Development Server

```bash
npm run dev
```

Default development address:

```text
http://localhost:5180
```

### Production Build

```bash
npm run build
```

### Production Preview

```bash
npm run preview
```

---

## Target Audience

- Medical students.
- Nursing students.
- Paramedical trainees.
- Anatomy educators.
- Healthcare training institutions.
- Community healthcare training programs.
- Medical education researchers.

---

## Potential Healthcare and Educational Impact

```mermaid
flowchart TD
    A["AAROGYA SIM AI"] --> B["Accessible Medical Education"]
    A --> C["Interactive Anatomical Understanding"]
    A --> D["Personalized Learning"]
    A --> E["Digital Healthcare Training"]

    B --> F["Potential Educational Impact"]
    C --> F
    D --> F
    E --> F

    F --> G["SDG 3: Good Health and Well-Being"]
    F --> H["SDG 4: Quality Education"]
    F --> I["SDG 9: Innovation and Infrastructure"]

    style A fill:#626b4d,color:#ffffff
    style F fill:#e8e3d5,color:#25251f
```

These are intended outcomes. Educational effectiveness requires structured evaluation and expert review.

---

## Future Roadmap

- [ ] Expert-reviewed disease simulation library.
- [ ] Expanded fictional patient scenarios.
- [ ] Advanced anatomical entity mapping.
- [ ] Institutional learning management integration.
- [ ] Augmented and virtual reality exploration.
- [ ] Expanded offline educational resources.
- [ ] Collaborative medical learning.
- [ ] Educational effectiveness studies.

---

## Feature Verification

AAROGYA SIM AI is currently a development-stage prototype.

Refer to the feature verification documentation for implementation status, testing results and known limitations.

[View Feature Verification Report](./docs/FEATURE-VERIFICATION.md)

Production readiness requires functional testing, AI configuration, medical content review, security verification and appropriate software reuse permissions.

---

## Credits and Attribution

AAROGYA SIM AI extends the anatomical visualization foundation of [Body Atlas 3D](https://github.com/ImliStack/Body-Atlas-3D), developed by ImliStack.

Existing anatomical assets, reference screenshots and third-party resources retain their respective attribution and licensing requirements.

- [Anatomical Asset Attribution](./public/ATTRIBUTION.md)
- [Organ Model Attribution](./public/organs/ATTRIBUTION.md)

The additional development focuses on educational disease simulation, virtual patient learning, anatomical entity mapping, AI assistance, voice interaction and adaptive learning.

Software reuse and redistribution permissions must be verified before public distribution.

---

## Medical Disclaimer

AAROGYA SIM AI is an educational and research prototype.

It is not a certified medical device and must not be used for medical diagnosis, treatment decisions, emergency assistance or as a substitute for qualified healthcare professionals.

---

## Developer

<div align="center">

### Suraj Kumar Majhi

**Information Technology · Artificial Intelligence · Full-Stack Development**

Haldia Institute of Technology

[![GitHub](https://img.shields.io/badge/GitHub-Z--Suraj-181717?style=for-the-badge&logo=github)](https://github.com/Z-Suraj)

---

# AAROGYA SIM AI

### The Future of Medical Learning Is Interactive.

**Artificial Intelligence × Human Anatomy × Immersive Education**

</div>
