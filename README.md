# CivicLens AI — Intelligent Infrastructure Monitoring & Complaint Prioritization System

CivicLens AI is a production-quality, full-stack municipal infrastructure monitoring platform. Citizens upload photos of civic hazards (potholes, garbage, damaged roads, broken streetlights, waterlogging) with GPS location and descriptions. The system uses computer vision to detect issue types, estimates severity, identifies duplicates using native Python similarity embeddings, calculates a priority score (0–100), and presents ranked complaints, heatmaps, and analytics to municipal authorities.

---

## 🏗 System Architecture Diagram

```mermaid
graph TD
    User[Citizen Mobile / Desktop] -->|1. Upload Photo + GPS| Gateway[Vite React Frontend]
    Gateway -->|2. REST API Request| API[FastAPI Backend]
    API -->|3. Exif Strip & Resize| Detector[YOLOv11 Object Detector]
    Detector -->|4. Detections & Bboxes| Severity[Severity Estimator]
    API -->|5. Extract Optional ResNet18 + pHash| Embed[Embeddings Extractor]
    API -->|6. Bounding Box & Haversine Distance Check| SQLite[(SQLite)]
    SQLite -->|7. Candidate Complaints| DupEngine[Duplicate Detection Engine]
    Embed --> DupEngine
    API -->|8. Overpass Proximity API| OSM[OSM Overpass Integration]
    Severity & OSM & SQLite --> Priority[Priority Scoring Engine]
    Priority -->|9. Store Ranked Record| SQLite
    Authority[Authority Dashboard] -->|10. View Ranked Queue & Heatmap| API
```

---

## 🚀 Quickstart

Designed specifically for Windows environments running natively **WITHOUT Docker or PostgreSQL**, strictly maintaining minimal performance dependencies on standard desktop installations.

### Prerequisites
- **Python 3.11 or 3.12** installed and added to `PATH`.
- **Node.js LTS** installed and added to `PATH`.

> [!TIP]
> **Windows Execution Policies**: If PowerShell refuses to run the scripts, open PowerShell as admin once and run `Set-ExecutionPolicy -Scope Process Bypass` and run again.

### 1-Click Launch

1. **Setup Environment** (Run Once)
`.\setup.ps1`
This automatically handles Virtual Environment creation, SQLite database creation, CPU-only ML packages downloading, Demo Data Seeding, and Web Frontend `npm install`.

2. **Run Everything**
`.\run-all.ps1`
This starts both the React Frontend and the FastAPI Backend securely in detached Windows background processes.

Access the applications in your browser:
- **Frontend Portal**: [http://localhost:3000](http://localhost:3000)
- **FastAPI OpenAPI Swagger**: [http://localhost:8000/docs](http://localhost:8000/docs)

---

## 🔑 Demo Seed Accounts

The background SQLite database automatically seeds 60+ realistic complaints targeting Ludhiana, India. These showcase clustering rules, mock deduplication combinations and priority escalations.

| Role | Email | Password | Permissions |
| :--- | :--- | :--- | :--- |
| **Citizen 1** | `citizen1@example.com` | `citizen123` | Submit issues, track personal complaint status timeline |
| **Citizen 2** | `citizen2@example.com` | `citizen123` | Submit issues, view report updates |
| **Authority Officer** | `officer1@civiclens.gov` | `officer123` | View priority queue, heatmap, assign crew, resolve issues |
| **Inspector** | `officer2@civiclens.gov` | `officer123` | Inspect bounding boxes, update status history |
| **Administrator** | `admin@civiclens.gov` | `admin123` | Full system access |

---

## 🧠 ML Model Training & Weight Swapping

By default, the AI falls back safely to lightweight detector heuristics via the `DEMO_MODE=true` environment flag while labeling inferences "unverified".

To fine-tune or swap a heavier object detection model manually:
1. Drop the updated model file in `backend/models/best.pt`.
2. Disable the demo behavior in your `.env`:
   ```env
   DEMO_MODE=false
   ```
3. (Optional) Turn on Deep Pytorch ResNet Model Extraction by enabling `USE_DEEP_EMBEDDINGS=true`.
4. Restart the backend via `.\run-backend.ps1`.

---

## ☁️ Modifying Database (Transition to PostGIS)

Although pre-configured to SQLite (`sqlite:///./civiclens.db`), the system interacts with raw SQL engines purely via Python's flexible ORM, ensuring an identical behavior when jumping to high availability architectures like PostgreSQL.

> [!IMPORTANT]
> If transitioning back to a raw Postgres Instance, `geoalchemy2` must be re-added into your backend's Python environment dependencies. 

---

## 🛡 Troubleshooting & Disk Minimization

- **Drive Limits**: PyTorch-CPU (`~1GB`) and Node configurations (`~130MB`) represent the maximum bulk limitations configured out-of-the-box. Space savings are achieved actively via OpenCV raw matrix histograms over HuggingFace `sentence-transformer` layers. Further pruning is possible by deleting older models from pip module cache locally on system drives.
- **Port Configurations**: Ensure port 8000 (Backend) and port 3000 (Frontend) are unoccupied.
