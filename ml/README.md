# CivicLens AI — Machine Learning Subproject

This directory contains the dataset preparation, training, evaluation, and export scripts for the CivicLens AI computer vision detector based on **Ultralytics YOLOv11**.

## Target Classes
1. `pothole` (class index 0)
2. `road_crack` (class index 1)
3. `garbage` (class index 2)
4. `damaged_streetlight` (class index 3)
5. `drainage_issue` (class index 4)

## Dataset Preparation
To convert external dataset annotations (VOC, COCO, Roboflow) into YOLO format:
```bash
python prepare_dataset.py --out data
```

## Model Training
Train the model locally or on a GPU instance:
```bash
python train_yolo.py --data dataset.yaml --model yolo11n.pt --epochs 80 --batch 16
```
Upon training completion, `train_yolo.py` automatically copies the resulting `best.pt` file into `../backend/models/best.pt`.

## Model Evaluation
Compute mAP50, mAP50-95, and precision/recall metrics:
```bash
python evaluate.py --weights ../backend/models/best.pt --data dataset.yaml
```

## Google Colab GPU Training
You can also run GPU acceleration via Google Colab using `CivicLens_YOLOv11_Training.ipynb`.
