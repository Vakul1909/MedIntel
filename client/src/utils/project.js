/** Single source of truth for project identity and team credits. */
export const PROJECT = {
  name: 'MedIntel',
  title: 'MedIntel — AI-Powered Disease Prediction System',
  tagline: 'Intelligence for a Healthier Tomorrow.',
  heroTagline: 'Smarter Health Insights, Powered by AI.',
  category: 'College Minor Project',
  team: 'Team MedIntel',
};

export const TEAM = [
  { name: 'Vakul Mittal', initials: 'VM' },
  { name: 'Kartik Garg', initials: 'KG' },
  { name: 'Vaibhav Ahluwalia', initials: 'VA' },
  { name: 'Amay Kumar Tiwary', initials: 'AT' },
];

export const DISCLAIMER =
  'MedIntel is an educational machine-learning project and is not a medical diagnostic tool. Its predictions are not a substitute for professional medical evaluation. Please consult a qualified healthcare professional for medical advice.';

export const DISEASE_META = {
  diabetes: {
    key: 'diabetes',
    label: 'Diabetes',
    path: '/predict/diabetes',
    positive: 'Positive',
    negative: 'Negative',
    blurb: 'Eight routine clinical measurements, from glucose to BMI, classified as a positive or negative diabetes indication.',
  },
  cancer: {
    key: 'cancer',
    label: 'Breast Cancer',
    path: '/predict/cancer',
    positive: 'Malignant',
    negative: 'Benign',
    blurb: 'Thirty cell-nucleus measurements from a fine-needle aspirate image, classified as benign or malignant.',
  },
};
