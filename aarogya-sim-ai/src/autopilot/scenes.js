/**
 * Configurable 11-scene presentation sequence for AAROGYA SIM AI Autopilot Mode.
 * Includes synchronized kinetic typography cues and 5-organ showcase metadata.
 */

export const ORGAN_KINETIC_META = {
  heart: { title: 'HEART', subtitle: 'The engine of circulation', latin: 'Cor' },
  brain: { title: 'BRAIN', subtitle: "The body's control center", latin: 'Encephalon' },
  lungs: { title: 'LUNGS', subtitle: 'Where oxygen meets life', latin: 'Pulmones' },
  liver: { title: 'LIVER', subtitle: 'Metabolism and regulation', latin: 'Hepar' },
  kidneys: { title: 'KIDNEYS', subtitle: 'Filtration and balance', latin: 'Renes' },
}

export const AUTOPILOT_SCENES = [
  {
    id: 'intro',
    number: '01',
    title: 'Introduction',
    module: 'explorer',
    requiresAtlasReady: false,
    kineticMode: 'stage',
    kineticCues: [
      { atMs: 0, kind: 'brand', lines: ['AAROGYA SIM AI'], accent: 'Intelligence Meets Human Anatomy.' },
      { atMs: 5200, kind: 'words', words: ['Interactive', 'Immersive', 'Medical Education'] },
    ],
    narration:
      'Welcome to AAROGYA SIM AI, where artificial intelligence meets human anatomy. Our platform transforms traditional medical education into an interactive and immersive learning experience.',
    highlightSelector: '.brand',
    estimatedMs: 11500,
    actions: [{ delayMs: 0, type: 'resetOverview' }],
  },
  {
    id: 'problem-solution',
    number: '02',
    title: 'Problem & Solution',
    module: 'explorer',
    requiresAtlasReady: true,
    kineticMode: 'problem-sequence',
    kineticCues: [
      { atMs: 0, kind: 'masked', top: 'BEYOND', bottom: 'STATIC TEXTBOOKS' },
      { atMs: 2400, kind: 'diagram', label: 'Flat 2D Diagrams' },
      { atMs: 4900, kind: 'fragments', words: ['Fragmented', 'Memorization'] },
      { atMs: 7400, kind: 'depth', label: 'Limited Spatial Understanding' },
      { atMs: 9700, kind: 'bridge', label: 'THERE IS A BETTER WAY TO LEARN.' },
      {
        atMs: 11800,
        kind: 'solution',
        keywords: ['Interactive 3D Anatomy', 'Live Simulations', 'AI Medical Mentor'],
        statNumber: 1400,
        statLabel: '+ Anatomical Structures',
      },
    ],
    narration:
      'Traditional medical education relies heavily on static textbooks and flat two-dimensional diagrams, making it difficult for students to visualize spatial relationships. AAROGYA SIM AI solves this by combining interactive three-dimensional anatomy with guided simulations and intelligent tutoring.',
    highlightSelector: '.stage',
    estimatedMs: 14500,
    actions: [{ delayMs: 200, type: 'setAutoRotate', value: true }],
  },
  {
    id: 'anatomy-explorer',
    number: '03',
    title: '3D Anatomy Explorer',
    module: 'explorer',
    requiresAtlasReady: true,
    kineticMode: 'floating-badge',
    kineticCues: [
      { atMs: 0, kind: 'badge', eyebrow: '03 · 3D Anatomy Explorer', headline: '12 Systems · 1,400+ Structures' },
    ],
    narration:
      'In the 3D Anatomy Explorer, learners can inspect over fourteen hundred structures across twelve body systems and explore high-detail organs.',
    highlightSelector: '.stage',
    estimatedMs: 8500,
    actions: [
      { delayMs: 0, type: 'setWorkspace', value: 'explorer' },
      { delayMs: 250, type: 'showSystem', value: 'cardiac' },
    ],
    organShowcase: [
      {
        organKey: 'heart',
        structureId: 'left-ventricle',
        narration:
          'First, the Heart. Its four muscular chambers—including the thick-walled left ventricle highlighted here—pump oxygenated blood throughout the entire body.',
        estimatedMs: 9500,
      },
      {
        organKey: 'brain',
        structureId: 'left-frontal',
        narration:
          'Next, the Brain. Containing roughly eighty-six billion neurons, its folded lobes—such as the left frontal lobe—coordinate cognition, movement, and vital autonomic control.',
        estimatedMs: 10000,
      },
      {
        organKey: 'lungs',
        structureId: 'FMA7338',
        narration:
          'The Lungs exchange oxygen and carbon dioxide across millions of alveoli, with distinct pulmonary segments supplying every breath.',
        estimatedMs: 9000,
      },
      {
        organKey: 'liver',
        structureId: 'portal',
        narration:
          'The Liver is the body’s metabolic center, receiving nutrient-rich blood through the portal vein to process proteins, produce bile, and clear toxins.',
        estimatedMs: 9500,
      },
      {
        organKey: 'kidneys',
        structureId: 'right-kidney',
        narration:
          'Finally, the Kidneys filter roughly one hundred and eighty liters of fluid daily, balancing electrolytes, blood pressure, and hydration.',
        estimatedMs: 9000,
      },
    ],
  },
  {
    id: 'disease-simulation',
    number: '04',
    title: 'Disease Simulation Lab',
    module: 'disease',
    requiresAtlasReady: true,
    kineticMode: 'floating-badge',
    kineticCues: [
      { atMs: 0, kind: 'badge', eyebrow: '04 · Disease Simulation Lab', headline: 'Interactive Pathophysiology' },
      { atMs: 4500, kind: 'badge', eyebrow: '04 · Live Parameters', headline: 'Normal vs. Altered State' },
    ],
    narration:
      'Next is the Disease Simulation Lab. Students can adjust educational physiological parameters and compare normal versus altered states directly on the three-dimensional organ, turning abstract pathophysiology into clear visual understanding.',
    highlightSelector: '.right',
    estimatedMs: 13500,
    actions: [
      { delayMs: 0, type: 'setWorkspace', value: 'disease' },
      { delayMs: 250, type: 'setDiseaseTab', value: 'respiratory' },
      { delayMs: 2200, type: 'setSimConfig', value: { severity: 0.72, speed: 1.25 } },
      { delayMs: 4800, type: 'selectStructure', value: 'FMA7338' },
    ],
  },
  {
    id: 'virtual-patient',
    number: '05',
    title: 'Virtual Patient Lab',
    module: 'patients',
    requiresAtlasReady: true,
    kineticMode: 'floating-badge',
    kineticCues: [
      { atMs: 0, kind: 'badge', eyebrow: '05 · Virtual Patient Lab', headline: 'Guided Clinical Reasoning' },
      { atMs: 4200, kind: 'badge', eyebrow: '05 · Case Progression', headline: 'History → 3D Anatomy' },
    ],
    narration:
      'Inside the Virtual Patient Lab, learners step through structured, fictional educational cases. Each stage connects clinical history and vitals to interactive three-dimensional anatomical identification, building reasoning skills safely.',
    highlightSelector: '.right',
    estimatedMs: 13500,
    actions: [
      { delayMs: 0, type: 'setWorkspace', value: 'patients' },
      { delayMs: 300, type: 'setCaseStep', value: 0 },
      { delayMs: 4200, type: 'setCaseStep', value: 1 },
    ],
  },
  {
    id: 'report-to-3d',
    number: '06',
    title: 'Report-to-3D',
    module: 'reports',
    requiresAtlasReady: true,
    kineticMode: 'floating-badge',
    kineticCues: [
      { atMs: 0, kind: 'badge', eyebrow: '06 · Report-to-3D', headline: 'Terminology → 3D Mapping' },
      { atMs: 4500, kind: 'badge', eyebrow: '06 · Reference Model', headline: 'Matched Structure Highlighted' },
    ],
    narration:
      'Our Report-to-3D module maps structured terms from a fictional sample report directly onto reference anatomical models. It highlights matched structures in context to help students connect written terminology with spatial anatomy.',
    highlightSelector: '.right',
    estimatedMs: 13500,
    actions: [
      { delayMs: 0, type: 'setWorkspace', value: 'reports' },
      { delayMs: 2000, type: 'focusReportFirstMatch' },
    ],
  },
  {
    id: 'ai-mentor',
    number: '07',
    title: 'AI Medical Mentor',
    module: 'mentor',
    requiresAtlasReady: true,
    kineticMode: 'floating-badge',
    kineticCues: [
      { atMs: 0, kind: 'badge', eyebrow: '07 · AI Medical Mentor', headline: 'Contextual 3D Guidance' },
      { atMs: 4500, kind: 'badge', eyebrow: '07 · Synchronized AI', headline: 'Automated 3D Focus' },
    ],
    narration:
      'Meet the AI Medical Mentor. Learners can ask questions naturally and receive clear educational explanations paired with automatic three-dimensional focus, while our animated mentor icon responds in sync with activity.',
    highlightSelector: '.mentor-icon-btn',
    estimatedMs: 13000,
    actions: [
      { delayMs: 0, type: 'openMentor', value: true },
      { delayMs: 1000, type: 'triggerMentorDemo', value: 'Show me the human brain' },
    ],
  },
  {
    id: 'voice-interaction',
    number: '08',
    title: 'Voice Interaction',
    module: 'mentor',
    requiresAtlasReady: true,
    kineticMode: 'floating-badge',
    kineticCues: [
      { atMs: 0, kind: 'badge', eyebrow: '08 · Voice Interaction', headline: 'Hands-Free Study Commands' },
      { atMs: 4000, kind: 'badge', eyebrow: '08 · Deterministic Action', headline: 'Ascending Aorta Focused' },
    ],
    narration:
      'AAROGYA SIM AI also supports hands-free voice commands during study. Here, a demonstration command highlights the ascending aorta directly on the three-dimensional model without requiring manual clicks.',
    highlightSelector: '.right',
    estimatedMs: 12000,
    actions: [
      { delayMs: 0, type: 'openMentor', value: true },
      { delayMs: 1000, type: 'triggerMentorDemo', value: 'Highlight the ascending aorta' },
    ],
  },
  {
    id: 'adaptive-assessment',
    number: '09',
    title: 'Adaptive Assessment',
    module: 'assessment',
    requiresAtlasReady: true,
    kineticMode: 'floating-badge',
    kineticCues: [
      { atMs: 0, kind: 'badge', eyebrow: '09 · Adaptive Assessment', headline: '3D Identification & Feedback' },
    ],
    narration:
      'Adaptive Assessment reinforces retention with interactive three-dimensional structure identification and conceptual questions, providing immediate educational feedback tailored to each topic.',
    highlightSelector: '.right',
    estimatedMs: 12000,
    actions: [
      { delayMs: 0, type: 'openMentor', value: false },
      { delayMs: 150, type: 'setWorkspace', value: 'assessment' },
    ],
  },
  {
    id: 'learning-analytics',
    number: '10',
    title: 'Learning Analytics',
    module: 'analytics',
    requiresAtlasReady: false,
    kineticMode: 'floating-badge',
    kineticCues: [
      { atMs: 0, kind: 'badge', eyebrow: '10 · Learning Analytics', headline: 'Mastery & Study Pathways' },
      { atMs: 4000, kind: 'badge', eyebrow: '10 · Demo Data', headline: 'Progress Visualization' },
    ],
    narration:
      'Finally, Learning Analytics tracks topic mastery, explored structures, and study pathways—presented here with clearly labeled demonstration data so educators and students can monitor progress at a glance.',
    highlightSelector: '.right',
    estimatedMs: 12000,
    actions: [
      { delayMs: 0, type: 'openMentor', value: false },
      { delayMs: 150, type: 'setWorkspace', value: 'analytics' },
      { delayMs: 900, type: 'clickInstitutionalDemo' },
    ],
  },
  {
    id: 'conclusion',
    number: '11',
    title: 'Conclusion',
    module: 'explorer',
    requiresAtlasReady: false,
    kineticMode: 'stage',
    kineticCues: [
      { atMs: 0, kind: 'words', words: ['Interactive Anatomy', 'Artificial Intelligence', 'Immersive Simulations'] },
      { atMs: 6500, kind: 'brand', lines: ['AAROGYA SIM AI'], accent: 'Intelligence meets human anatomy.' },
    ],
    narration:
      'AAROGYA SIM AI brings interactive anatomy, artificial intelligence and immersive simulations together to make medical education more engaging, accessible and intuitive. AAROGYA SIM AI. Intelligence meets human anatomy.',
    highlightSelector: null,
    estimatedMs: 14000,
    actions: [
      { delayMs: 0, type: 'openMentor', value: false },
      { delayMs: 100, type: 'resetOverview' },
      { delayMs: 400, type: 'setAutoRotate', value: true },
    ],
  },
]
