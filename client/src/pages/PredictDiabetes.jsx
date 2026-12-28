import PredictionForm from '../components/prediction/PredictionForm';
import { Page, PageHeader } from '../components/ui';

export default function PredictDiabetes() {
  return (
    <Page>
      <PageHeader
        title="Diabetes prediction"
        text="Enter eight clinical measurements. The model classifies the input as positive or negative for diabetes and reports its probability. Skin thickness and insulin are optional; if left blank, the model fills them with the training-set median."
      />
      <PredictionForm disease="diabetes" />
    </Page>
  );
}
