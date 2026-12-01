"""CivicLens AI — YOLOv11 Model Evaluation Script

Calculates validation metrics (mAP50, mAP50-95, precision, recall)
and generates confusion matrix for infrastructure detection.
"""
import argparse
from ultralytics import YOLO


def evaluate_model(weights_path: str, data_yaml: str = "dataset.yaml"):
    print("=" * 70)
    print(f"   CIVICLENS AI — MODEL EVALUATION")
    print(f"   Weights: {weights_path} | Config: {data_yaml}")
    print("=" * 70)

    model = YOLO(weights_path)
    metrics = model.val(data=data_yaml, split="val", project="runs/val", name="eval_results")

    print("\n--- PERFORMANCE METRICS ---")
    print(f"mAP@50:       {metrics.box.map50:.4f}")
    print(f"mAP@50-95:    {metrics.box.map:.4f}")
    print(f"Precision:    {metrics.box.mp:.4f}")
    print(f"Recall:       {metrics.box.mr:.4f}")
    print(f"Confusion Matrix saved to: runs/val/eval_results/confusion_matrix.png")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Evaluate YOLOv11 model")
    parser.add_argument("--weights", type=str, default="../backend/models/best.pt", help="Weights path")
    parser.add_argument("--data", type=str, default="dataset.yaml", help="Dataset config")
    args = parser.parse_args()

    evaluate_model(args.weights, args.data)
