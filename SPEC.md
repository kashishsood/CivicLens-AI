# CivicLens AI — System Specification

## Overview
CivicLens AI is an AI-powered municipal infrastructure monitoring and complaint prioritization system. It allows citizens to report civic issues (such as potholes, open drains, damaged streetlights, and accumulated garbage) and leverages computer vision and PostGIS geospatial AI to evaluate severity, detect duplicates, and dynamically rank complaints for municipal authorities.

## Core Features & AI Pipeline

### 1. Object Detection (YOLOv11)
- Model: Ultralytics YOLOv11 (`models/best.pt` with fallback to `yolo11n.pt`).
- Classes:
  - `pothole` (base risk: 0.80)
  - `road_crack` (base risk: 0.60)
  - `garbage` (base risk: 0.40)
  - `damaged_streetlight` (base risk: 0.50)
  - `drainage_issue` (base risk: 0.85)
- Fallback: If no objects detected, issue type is marked as `"unverified"` for manual review.

### 2. Explainable Severity Estimation
Formula:
$$\text{severity\_score} = 0.45 \cdot A_{\text{damage}} + 0.20 \cdot N_{\text{instances\_norm}} + 0.15 \cdot C_{\text{confidence}} + 0.20 \cdot R_{\text{base\_risk}}$$
Levels:
- **Low**: $< 0.25$
- **Medium**: $0.25 - 0.49$
- **High**: $0.50 - 0.74$
- **Critical**: $\ge 0.75$

### 3. Geospatial & Visual Duplicate Detection
Two-stage process:
1. **Spatial Filter**: PostGIS `ST_DWithin` geography check ($\le 50\text{m}$, same `issue_type`, active status, submitted within 30 days).
2. **Visual Filter**: Image embedding cosine similarity ($\ge 0.80$) OR pHash Hamming distance ($\le 10$).
3. **Probable Duplicate**: Same issue type within $15\text{m}$ even if images differ visually.

### 4. Dynamic Priority Scoring
Formula ($0 - 100$):
$$\text{priority\_score} = 100 \cdot (0.40 \cdot \text{severity} + 0.20 \cdot \text{public\_impact} + 0.20 \cdot \text{frequency} + 0.10 \cdot \text{age} + 0.10 \cdot \text{urgency})$$
- `public_impact`: OSM Overpass API proximity check ($200\text{m}$ radius to hospitals, schools, transit stops, major roads), cached with $0.30$ default fallback.
- `frequency`: $\min(\text{report\_count} / 10, 1.0)$
- `age`: $\min(\text{days\_open} / 14, 1.0)$
- `urgency`: Drainage ($1.0$), Streetlight ($0.9$), Pothole ($0.8$), Road Crack ($0.6$), Garbage ($0.5$).

## Data Models
- `users`: id, name, email, password_hash, role (`citizen` | `authority` | `admin`), created_at
- `complaints`: id, reporter_id, issue_type, description, image_path, location (Geography POINT 4326), address_text, severity_level, severity_score, priority_score, status (`submitted` | `verified` | `assigned` | `in_progress` | `resolved` | `rejected`), report_count, detection_confidence, image_embedding, image_phash, assigned_to, created_at, updated_at, resolved_at
- `complaint_reports`: id, complaint_id, reporter_id, image_path, description, created_at
- `detections`: id, complaint_id, class_name, confidence, bbox (x1, y1, x2, y2), area_ratio
- `status_history`: id, complaint_id, old_status, new_status, changed_by, note, created_at

## Architecture Overview
```mermaid
graph TD
    Client[Citizen Mobile / Web App] -->|Upload Photo + GPS| FastAPI[FastAPI Backend]
    FastAPI -->|Extract Exif & Validate| ImgProc[Image Processor]
    ImgProc -->|Inference| YOLO[YOLOv11 Object Detector]
    YOLO -->|Detections| Severity[Severity Estimator]
    ImgProc -->|ResNet18 + pHash| Embed[Embedding & Hash Extractor]
    FastAPI -->|ST_DWithin PostGIS| GeoDB[(PostgreSQL + PostGIS)]
    GeoDB -->|Spatial Candidates| DupEngine[Duplicate Detection Engine]
    Embed --> DupEngine
    FastAPI -->|OSM Overpass API| OSM[OSM Proximity Checker]
    Severity & OSM & GeoDB --> Priority[Priority Scoring Engine]
    Priority --> GeoDB
    Authority[Authority Dashboard] -->|View Queue / Heatmap / Analytics| FastAPI
```
