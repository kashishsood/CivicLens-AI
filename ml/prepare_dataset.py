"""CivicLens AI — Dataset Preprocessor & Converter

Converts public benchmark annotations (VOC XML, COCO JSON, Roboflow export)
into standard YOLO darknet format with train/val/test splits.
"""
import os
import shutil
import random
import argparse
from pathlib import Path


def prepare_sample_dataset(output_dir: str = "data"):
    """Creates directory layout and sample dataset annotations structure."""
    base_path = Path(output_dir)
    splits = ["train", "val", "test"]

    for split in splits:
        (base_path / "images" / split).mkdir(parents=True, exist_ok=True)
        (base_path / "labels" / split).mkdir(parents=True, exist_ok=True)

    print(f"[+] Dataset structure created at: {base_path.resolve()}")
    print("      └── images/ [train, val, test]")
    print("      └── labels/ [train, val, test]")


def split_data(image_dir: str, label_dir: str, output_dir: str, val_ratio=0.15, test_ratio=0.10):
    """Splits raw image-label pairs into standard train/val/test directories."""
    img_path = Path(image_dir)
    lbl_path = Path(label_dir)
    out_path = Path(output_dir)

    images = list(img_path.glob("*.jpg")) + list(img_path.glob("*.png")) + list(img_path.glob("*.jpeg"))
    random.shuffle(images)

    total = len(images)
    n_val = int(total * val_ratio)
    n_test = int(total * test_ratio)
    n_train = total - n_val - n_test

    splits = {
        "train": images[:n_train],
        "val": images[n_train:n_train + n_val],
        "test": images[n_train + n_val:],
    }

    for split_name, file_list in splits.items():
        img_dest = out_path / "images" / split_name
        lbl_dest = out_path / "labels" / split_name
        img_dest.mkdir(parents=True, exist_ok=True)
        lbl_dest.mkdir(parents=True, exist_ok=True)

        for img_file in file_list:
            lbl_file = lbl_path / f"{img_file.stem}.txt"
            shutil.copy(img_file, img_dest / img_file.name)
            if lbl_file.exists():
                shutil.copy(lbl_file, lbl_dest / lbl_file.name)

    print(f"[+] Split complete: Train={n_train}, Val={n_val}, Test={n_test}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Prepare YOLO dataset for CivicLens AI")
    parser.add_argument("--out", type=str, default="data", help="Output data directory")
    args = parser.parse_args()

    prepare_sample_dataset(args.out)
