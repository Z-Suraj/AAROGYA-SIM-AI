export const GUIDED_TOURS = [
  {
    id: 'tour-heart',
    title: '01. Journey Through the Human Heart',
    organKey: 'heart',
    durationLabel: '6 stops',
    source: 'BodyParts3D 4.0 · OrganUI Heart Reference',
    steps: [
      {
        structureId: 'right-atrium',
        title: 'Right Atrium',
        explanation: 'Deoxygenated blood returning from the body via the venae cavae enters the right atrium before passing into the right ventricle.',
        checkpoint: {
          q: 'What type of blood enters the right atrium?',
          options: ['Oxygenated blood from lungs', 'Deoxygenated blood from the body'],
          answer: 1,
        },
      },
      {
        structureId: 'right-ventricle',
        title: 'Right Ventricular Cavity',
        explanation: 'The right ventricle pumps deoxygenated blood upward into the pulmonary trunk toward the lungs for gas exchange.',
      },
      {
        structureId: 'pulmonary-trunk',
        title: 'Pulmonary Trunk',
        explanation: 'The pulmonary trunk divides into the left and right pulmonary arteries, carrying blood to the lungs.',
      },
      {
        structureId: 'left-atrium',
        title: 'Left Atrium',
        explanation: 'Freshly oxygenated blood returns from the lungs into the left atrium.',
      },
      {
        structureId: 'left-ventricle',
        title: 'Left Ventricular Cavity',
        explanation: 'The thick-walled left ventricle generates high pressure to eject oxygenated blood into the systemic circulation.',
        checkpoint: {
          q: 'Why does the left ventricle have a thicker muscular wall?',
          options: ['It pumps blood to the entire body', 'It only pumps blood to the right atrium'],
          answer: 0,
        },
      },
      {
        structureId: 'ascending-aorta',
        title: 'Ascending Aorta',
        explanation: 'Oxygenated blood leaves the left ventricle through the aortic valve into the ascending aorta and systemic arteries.',
      },
    ],
  },
  {
    id: 'tour-lungs',
    title: '02. Understanding the Respiratory System',
    organKey: 'lungs',
    durationLabel: '5 stops',
    source: 'BodyParts3D 4.0 · OrganUI Lungs Reference',
    steps: [
      {
        structureId: 'FMA7394',
        title: 'Trachea',
        explanation: 'The trachea (windpipe) is reinforced by C-shaped cartilage rings that keep the central airway open during breathing.',
      },
      {
        structureId: 'FMA26661',
        title: 'Right Bronchial Tree',
        explanation: 'The right main bronchus is wider and more vertical, branching into the three lobes of the right lung.',
        checkpoint: {
          q: 'How many lobes does the right lung have?',
          options: ['Two lobes', 'Three lobes'],
          answer: 1,
        },
      },
      {
        structureId: 'FMA26662',
        title: 'Left Bronchial Tree',
        explanation: 'The left bronchial tree supplies the two lobes of the left lung, which leaves space for the heart.',
      },
      {
        structureId: 'FMA7338',
        title: 'Right Apical Segment',
        explanation: 'Located at the apex of the right upper lobe, this segment receives air from the superior lobar bronchus.',
      },
      {
        structureId: 'FMA7374',
        title: 'Superior Lingular Segment',
        explanation: 'Part of the lingula in the left upper lobe, positioned adjacent to the left border of the heart.',
      },
    ],
  },
  {
    id: 'tour-brain',
    title: '03. Exploring the Human Brain',
    organKey: 'brain',
    durationLabel: '6 stops',
    source: 'BodyParts3D 4.0 · OrganUI Brain Reference',
    steps: [
      {
        structureId: 'left-frontal',
        title: 'Left Frontal Lobe',
        explanation: 'The frontal lobe coordinates executive planning, voluntary motor control, and expressive speech production.',
      },
      {
        structureId: 'left-temporal',
        title: 'Left Temporal Lobe',
        explanation: 'Located laterally beneath the temple, the temporal lobe processes auditory signals and spoken language comprehension.',
        checkpoint: {
          q: 'Which lobe is primarily responsible for auditory processing?',
          options: ['Temporal lobe', 'Occipital lobe'],
          answer: 0,
        },
      },
      {
        structureId: 'left-parietal',
        title: 'Left Parietal Lobe',
        explanation: 'The parietal lobe integrates touch, temperature, proprioception, and spatial awareness.',
      },
      {
        structureId: 'left-occipital',
        title: 'Left Occipital Lobe',
        explanation: 'At the posterior pole of the cerebrum, the occipital lobe houses the primary visual cortex.',
      },
      {
        structureId: 'left-hippocampus',
        title: 'Left Hippocampus',
        explanation: 'Tucked deep inside the medial temporal lobe, the hippocampus is essential for consolidating new memories.',
      },
      {
        structureId: 'cerebellum',
        title: 'Cerebellum',
        explanation: 'Sitting beneath the occipital lobes, the cerebellum fine-tunes balance, posture, and smooth coordinated movement.',
      },
    ],
  },
]
