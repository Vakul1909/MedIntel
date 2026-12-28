import mongoose from 'mongoose';

export const DISEASES = ['diabetes', 'cancer'];
export const DISEASE_LABELS = { diabetes: 'Diabetes', cancer: 'Breast Cancer' };

const predictionSchema = new mongoose.Schema(
  {
    disease: { type: String, enum: DISEASES, required: true },
    inputs: { type: mongoose.Schema.Types.Mixed, required: true },
    prediction: { type: String, required: true }, // Positive / Negative / Benign / Malignant
    predictionCode: { type: Number, enum: [0, 1], required: true }, // 1 = positive class
    probability: { type: Number, min: 0, max: 1 }, // probability of the predicted class (optional)
    positiveProbability: { type: Number, min: 0, max: 1 },
    modelInfo: {
      algorithm: { type: String },
      version: { type: String },
    },
  },
  { timestamps: true, minimize: false },
);

// History pages: newest first, optionally filtered by disease
predictionSchema.index({ createdAt: -1 });
predictionSchema.index({ disease: 1, createdAt: -1 });

predictionSchema.methods.toPublic = function toPublic({ includeInputs = true } = {}) {
  const o = {
    id: this._id.toString(),
    disease: this.disease,
    diseaseLabel: DISEASE_LABELS[this.disease],
    prediction: this.prediction,
    predictionCode: this.predictionCode,
    probability: this.probability ?? null,
    positiveProbability: this.positiveProbability ?? null,
    model: this.modelInfo,
    createdAt: this.createdAt,
  };
  if (includeInputs) o.inputs = this.inputs;
  return o;
};

export const Prediction = mongoose.models.Prediction || mongoose.model('Prediction', predictionSchema);
