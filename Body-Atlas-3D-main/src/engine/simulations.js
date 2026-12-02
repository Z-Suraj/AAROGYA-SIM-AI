import { ORGANS } from '../organs.js'

// Modular Educational Simulation Definitions.
// Every structureId is validated against ORGANS[organKey].model.structures at module load.
const RAW_SIMULATIONS = {
  heart: {
    id: 'sim-cardiovascular',
    organKey: 'heart',
    title: 'Cardiovascular Simulation',
    subtitle: 'Simplified Blood Flow & Valve Concept',
    source: 'BodyParts3D 4.0 / OrganUI Heart Reference · Simplified educational illustration',
    structures: [
      'right-atrium',
      'right-ventricle',
      'pulmonary-trunk',
      'left-atrium',
      'left-ventricle',
      'ascending-aorta',
      'aortic-arch',
      'left-coronary',
      'ventricular-wall',
    ],
    animation: {
      idleType: 'heartbeat',
      defaultSpeed: 1,
      normalMultiplier: 1,
      abnormalMultiplier: 1.4,
    },
    overlay: {
      type: 'flow-particles',
      defaultOpacity: 0.85,
      flowPaths: [
        {
          id: 'pulmonary-circuit',
          label: 'Deoxygenated circuit (SVC → RA → RV → Pulmonary trunk)',
          color: '#4f7aa0',
          nodes: ['superior-vena-cava', 'right-atrium', 'right-ventricle', 'pulmonary-trunk'],
        },
        {
          id: 'systemic-circuit',
          label: 'Oxygenated circuit (LA → LV → Ascending aorta → Aortic arch)',
          color: '#c24b3f',
          nodes: ['left-atrium', 'left-ventricle', 'ascending-aorta', 'aortic-arch'],
        },
      ],
      valveNode: 'ascending-aorta',
    },
    comparison: {
      normalLabel: 'Normal valve & flow',
      abnormalLabel: 'Illustrative valve narrowing',
      normalSummary: 'Simplified educational flow: venous blood enters the right atrium and ventricle toward the pulmonary trunk; oxygenated blood moves from the left atrium and ventricle into the ascending aorta.',
      abnormalSummary: 'Illustrative concept: narrowed outflow at the aortic valve region increases ventricular workload and alters forward flow velocity. Educational illustration only — not a validated physiological model.',
    },
  },

  lungs: {
    id: 'sim-respiratory',
    organKey: 'lungs',
    title: 'Respiratory Simulation',
    subtitle: 'Simplified Airflow & Airway Narrowing Concept',
    source: 'BodyParts3D 4.0 / OrganUI Lungs Reference · Simplified educational illustration',
    structures: [
      'FMA7394',
      'FMA26661',
      'FMA26662',
      'FMA7338',
      'FMA7374',
      'FMA7362',
    ],
    animation: {
      idleType: 'breath',
      defaultSpeed: 1,
      normalMultiplier: 1,
      abnormalMultiplier: 1.55,
    },
    overlay: {
      type: 'airway-flow',
      defaultOpacity: 0.85,
      flowPaths: [
        {
          id: 'right-airway',
          label: 'Right conducting airway (Trachea → Right bronchial tree → Apical)',
          color: '#6b95a3',
          nodes: ['FMA7394', 'FMA26661', 'FMA7338'],
        },
        {
          id: 'left-airway',
          label: 'Left conducting airway (Trachea → Left bronchial tree → Lingular)',
          color: '#6b95a3',
          nodes: ['FMA7394', 'FMA26662', 'FMA7374'],
        },
      ],
      narrowNodes: ['FMA26661', 'FMA26662'],
    },
    comparison: {
      normalLabel: 'Normal patent airway',
      abnormalLabel: 'Illustrative airway narrowing',
      normalSummary: 'Simplified educational ventilation: air enters through the trachea and branches evenly into the right and left bronchial trees during rhythmic inspiration and expiration.',
      abnormalSummary: 'Illustrative concept: bronchial constriction narrows the conducting lumen, increasing airway resistance and breathing effort. Educational illustration only.',
    },
  },

  brain: {
    id: 'sim-neurology',
    organKey: 'brain',
    title: 'Neurological Simulation',
    subtitle: 'Cortical Regions & Illustrative Overlay',
    source: 'BodyParts3D 4.0 / OrganUI Brain Reference · Fictional educational examples',
    structures: [
      'left-frontal',
      'left-temporal',
      'left-parietal',
      'left-occipital',
      'left-hippocampus',
      'cerebellum',
      'medulla',
    ],
    animation: {
      idleType: null,
      defaultSpeed: 1,
      normalMultiplier: 1,
      abnormalMultiplier: 1,
    },
    overlay: {
      type: 'focal-region',
      defaultOpacity: 0.65,
      defaultFocusStructure: 'left-frontal',
    },
    comparison: {
      normalLabel: 'Healthy reference anatomy',
      abnormalLabel: 'Illustrative region overlay',
      normalSummary: 'Reference neuroanatomy: select any cortical lobe, hippocampus, cerebellum, or brainstem structure to inspect its anatomical boundaries and educational role.',
      abnormalSummary: 'Illustrative educational overlay: highlights a selected region (e.g., left frontal or temporal lobe) to demonstrate functional localization. Never represents an actual MRI-derived tumor or patient diagnosis.',
    },
  },

  kidneys: {
    id: 'sim-renal',
    organKey: 'kidneys',
    title: 'Renal Simulation',
    subtitle: 'Illustrative Kidney Stone Concept',
    source: 'BodyParts3D 4.0 / OrganUI Kidneys Reference · Simplified educational illustration',
    structures: [
      'right-kidney',
      'left-kidney',
      'right-ureter',
      'left-ureter',
      'right-renal-artery',
      'left-renal-artery',
    ],
    animation: {
      idleType: null,
      defaultSpeed: 1,
      normalMultiplier: 1,
      abnormalMultiplier: 1,
    },
    overlay: {
      type: 'calculus',
      defaultOpacity: 0.85,
      targetNodes: ['right-kidney', 'right-ureter'],
    },
    comparison: {
      normalLabel: 'Normal urinary drainage',
      abnormalLabel: 'Illustrative kidney stone',
      normalSummary: 'Reference renal anatomy: paired kidneys filter blood supplied by the renal arteries and drain urine smoothly down the right and left ureters.',
      abnormalSummary: 'Illustrative concept: a small mineral deposit (calculus) at the renal-ureteral junction demonstrates where urinary outflow obstruction can occur. Educational illustration only.',
    },
  },

  liver: {
    id: 'sim-hepatic',
    organKey: 'liver',
    title: 'Hepatic Simulation',
    subtitle: 'Healthy vs. Illustrative Fatty Liver Concept',
    source: 'BodyParts3D 4.0 / OrganUI Liver Reference · Simplified educational illustration',
    structures: [
      'liver',
      'gallbladder',
      'portal',
      'hepatic-veins',
      'artery',
      'biliary',
      'cystic',
    ],
    animation: {
      idleType: null,
      defaultSpeed: 1,
      normalMultiplier: 1,
      abnormalMultiplier: 1,
    },
    overlay: {
      type: 'steatosis-tint',
      defaultOpacity: 0.75,
      targetStructure: 'liver',
      tintColor: '#c9a45c',
    },
    comparison: {
      normalLabel: 'Healthy reference liver',
      abnormalLabel: 'Illustrative fatty liver concept',
      normalSummary: 'Reference hepatic anatomy: the liver sits beneath the diaphragm with the portal vein, hepatic veins, hepatic artery, gallbladder, and biliary ducts.',
      abnormalSummary: 'Illustrative concept: controlled surface tint demonstrates lipid accumulation (steatosis) across hepatic parenchyma compared with healthy reference tissue. Educational illustration only.',
    },
  },
}

// Validate every structureId against the loaded organ-models.json manifest.
export const SIMULATIONS = Object.fromEntries(
  Object.entries(RAW_SIMULATIONS).map(([key, sim]) => {
    const validSet = new Set(ORGANS[key]?.model?.structures?.map((s) => s.id) ?? [])
    const validatedStructures = sim.structures.filter((id) => validSet.has(id))
    return [
      key,
      {
        ...sim,
        structures: validatedStructures,
        validated: validatedStructures.length > 0,
      },
    ]
  })
)

export const SIM_ORGAN_KEYS = Object.keys(SIMULATIONS)
export const hasSimulation = (organKey) => Boolean(SIMULATIONS[organKey]?.validated)
