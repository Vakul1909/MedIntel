/**
 * Feature names accepted by each model, in training order. Express uses these to
 * whitelist keys and check types before forwarding; the Flask service performs the
 * detailed medical range validation (single source of truth: the model metadata).
 */
const CANCER_BASES = [
  'radius', 'texture', 'perimeter', 'area', 'smoothness',
  'compactness', 'concavity', 'concave points', 'symmetry', 'fractal_dimension',
];

export const FEATURES = {
  diabetes: [
    'Pregnancies', 'Glucose', 'BloodPressure', 'SkinThickness',
    'Insulin', 'BMI', 'DiabetesPedigreeFunction', 'Age',
  ],
  cancer: [
    ...CANCER_BASES.map((b) => `${b}_mean`),
    ...CANCER_BASES.map((b) => `${b}_se`),
    ...CANCER_BASES.map((b) => `${b}_worst`),
  ],
};

export const OPTIONAL_FEATURES = { diabetes: ['SkinThickness', 'Insulin'], cancer: [] };
