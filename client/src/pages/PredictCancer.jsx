import PredictionForm from '../components/prediction/PredictionForm';
import { Page, PageHeader } from '../components/ui';

export default function PredictCancer() {
  return (
    <Page>
      <PageHeader
        title="Breast cancer prediction"
        text="Enter all 30 features measured from a digitised fine-needle aspirate (FNA) image of a breast mass. The model classifies the sample as benign or malignant. Hover the help icon next to any field for its meaning and typical range."
      />
      <PredictionForm disease="cancer" layout="grouped" />
    </Page>
  );
}
