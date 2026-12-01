"""CivicLens AI — YOLOv11 Model Training Script

Fine-tunes YOLOv11 on 5 infrastructure hazard classes using Ultralytics framework.
Automatically exports trained weights to backend/models/best.pt upon completion.
"""
import os
import shutil
import argparse
from ultralytics import YOLO


def train_civiclens_yolo(
    data_yaml: str = "dataset.yaml",
    base_model: str = "yolo11n.pt",
    epochs: int = 80,
    imgsz: int = 640,
    batch: int = 16,
    export_dir: str = "../backend/models",
):
    print("=" * 70)
    print(f"   CIVICLENS AI — YOLOV11 TRAINING PIPELINE")
    print(f"   Config: {data_yaml} | Base Model: {base_model} | Epochs: {epochs}")
    print("=" * 70)

    # Initialize YOLOv11 model
    model = YOLO(base_model)

    # Train with augmentations optimized for outdoor infrastructure photos
    results = model.train(
        data=data_yaml,
        epochs=epochs,
        imgsz=imgsz,
        batch=batch,
        workers=4,
        hsv_h=0.015,  # Hue augmentation
        hsv_s=0.7,    # Saturation augmentation
        hsv_v=0.4,    # Value/brightness augmentation
        degrees=10.0, # Rotation range
        translate=0.1,
        scale=0.5,
        mosaic=1.0,   # Mosaic augmentation
        mixup=0.1,
        project="runs/detect",
        name="civiclens_yolo11",
        exist_ok=True,
    )

    best_weights = "runs/detect/civiclens_yolo11/weights/best.pt"
    if os.path.exists(best_weights):
        os.makedirs(export_dir, exist_ok=True)
        dest = os.path.join(export_dir, "best.pt")
        shutil.copy(best_weights, dest)
        print(f"\n[+] Successfully exported best model weights to: {dest}")
    else:
        print("\n[-] Training finished but best.pt weights were not found.")

    return results


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Train YOLOv11 model for CivicLens AI")
    parser.add_argument("--data", type=str, default="dataset.yaml", help="Path to dataset.yaml")
    parser.add_argument("--model", type=str, default="yolo11n.pt", help="Base model weights")
    parser.add_argument("--epochs", type=int, default=80, help="Number of training epochs")
    parser.add_argument("--batch", type=int, default=16, help="Batch size")
    args = parser.parse_args()

    train_civiclens_yolo(data_yaml=args.data, base_model=args.model, epochs=args.epochs, batch=args.batch)
