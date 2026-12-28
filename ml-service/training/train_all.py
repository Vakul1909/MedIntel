import prepare_data
import train_cancer
import train_diabetes

if __name__ == "__main__":
    prepare_data.prepare_pima()
    prepare_data.prepare_wdbc()
    train_diabetes.main()
    train_cancer.main()
    print("\nAll models trained. Reports are in ml-service/evaluation/")
