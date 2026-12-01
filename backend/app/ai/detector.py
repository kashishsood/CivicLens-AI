import io
import os
import logging
from typing import Dict, List, Optional, Tuple, Any
from PIL import Image, ImageOps, ExifTags
import numpy as np
from app.config import settings

logger = logging.getLogger("civiclens.detector")

# Class mapping from YOLO trained/standard names to CivicLens issue types
CLASS_MAPPING = {
    "pothole": "pothole",
    "crack": "road_crack",
    "road_crack": "road_crack",
    "garbage": "garbage",
    "trash": "garbage",
    "waste": "garbage",
    "streetlight": "damaged_streetlight",
    "damaged_streetlight": "damaged_streetlight",
    "drain": "drainage_issue",
    "drainage": "drainage_issue",
    "drainage_issue": "drainage_issue",
    "waterlogging": "drainage_issue",
}


class ObjectDetector:
    _instance: Optional["ObjectDetector"] = None

    def __new__(cls):
        if cls._instance is None:
            cls._instance = super(ObjectDetector, cls).__new__(cls)
            cls._instance._model = None
            cls._instance._load_model()
        return cls._instance

    def _load_model(self):
        self._using_fallback = False
        try:
            from ultralytics import YOLO

            model_path = settings.MODEL_PATH
            if not os.path.exists(model_path):
                logger.warning(
                    "Primary YOLO model weights not found at %s. Falling back to %s",
                    model_path,
                    settings.FALLBACK_MODEL_PATH,
                )
                model_path = settings.FALLBACK_MODEL_PATH
                self._using_fallback = True

            logger.info("Loading YOLO model from %s on CPU...", model_path)
            self._model = YOLO(model_path)
            logger.info("YOLO model loaded successfully.")
        except Exception as e:
            logger.error("Failed to load YOLO model: %s. Using heuristic fallback detector.", str(e))
            self._model = None
            self._using_fallback = True

    def validate_and_preprocess_image(
        self, image_bytes: bytes, max_dim: int = 1280
    ) -> Tuple[Image.Image, Optional[Tuple[float, float]]]:
        """Validates image format/size, extracts EXIF GPS if available, strips EXIF, and resizes."""
        if len(image_bytes) > 10 * 1024 * 1024:
            raise ValueError("File size exceeds maximum allowed threshold of 10MB")

        try:
            img = Image.open(io.BytesIO(image_bytes))
            img.verify()
            img = Image.open(io.BytesIO(image_bytes))
        except Exception as e:
            raise ValueError(f"Invalid image format or corrupted file: {str(e)}")

        if img.format and img.format.upper() not in ["JPEG", "JPG", "PNG", "WEBP"]:
            raise ValueError(f"Unsupported image format: {img.format}. Must be JPEG, PNG, or WebP.")

        # Extract EXIF GPS coordinates if present
        exif_gps = self._extract_exif_gps(img)

        # Transpose according to EXIF orientation and convert to RGB
        try:
            img = ImageOps.exif_transpose(img)
        except Exception:
            pass

        img = img.convert("RGB")

        # Resize if dimensions exceed max_dim
        width, height = img.size
        if max(width, height) > max_dim:
            scale = max_dim / float(max(width, height))
            new_size = (int(width * scale), int(height * scale))
            img = img.resize(new_size, Image.Resampling.LANCZOS)

        return img, exif_gps

    def _extract_exif_gps(self, img: Image.Image) -> Optional[Tuple[float, float]]:
        """Extracts latitude and longitude from image EXIF metadata if available."""
        try:
            exif = img._getexif()
            if not exif:
                return None

            gps_info = {}
            for tag, value in exif.items():
                decoded = ExifTags.TAGS.get(tag, tag)
                if decoded == "GPSInfo":
                    for g_tag in value:
                        g_decoded = ExifTags.GPSTAGS.get(g_tag, g_tag)
                        gps_info[g_decoded] = value[g_tag]

            if not gps_info:
                return None

            def _convert_to_degrees(value):
                d = float(value[0])
                m = float(value[1])
                s = float(value[2])
                return d + (m / 60.0) + (s / 3600.0)

            lat = _convert_to_degrees(gps_info["GPSLatitude"])
            if gps_info.get("GPSLatitudeRef", "N") != "N":
                lat = -lat

            lon = _convert_to_degrees(gps_info["GPSLongitude"])
            if gps_info.get("GPSLongitudeRef", "E") != "E":
                lon = -lon

            return (lat, lon)
        except Exception:
            return None

    def detect(self, img: Image.Image) -> Tuple[str, float, List[Dict[str, Any]]]:
        """Runs detection on PIL Image and returns (primary_issue_type, detection_confidence, detections_list)."""
        width, height = img.size
        image_area = float(width * height)

        detections = []
        if self._model is not None:
            try:
                results = self._model.predict(
                    source=img,
                    conf=settings.CONFIDENCE_THRESHOLD,
                    verbose=False,
                    device="cpu",
                )
                for r in results:
                    boxes = r.boxes
                    for box in boxes:
                        cls_id = int(box.cls[0].item())
                        raw_name = r.names.get(cls_id, "unknown").lower()
                        mapped_name = CLASS_MAPPING.get(raw_name, "other")
                        conf = float(box.conf[0].item())

                        xyxy = box.xyxy[0].tolist()
                        x1, y1, x2, y2 = [float(val) for val in xyxy]
                        box_width = max(0.0, x2 - x1)
                        box_height = max(0.0, y2 - y1)
                        bbox_area = box_width * box_height
                        area_ratio = min(1.0, bbox_area / image_area)

                        detections.append({
                            "class_name": mapped_name,
                            "confidence": round(conf, 4),
                            "bbox": [round(x1, 2), round(y1, 2), round(x2, 2), round(y2, 2)],
                            "area_ratio": round(area_ratio, 4),
                        })
            except Exception as e:
                logger.error("Error during model prediction: %s", str(e))

        if not detections:
            logger.info("No detections found above threshold %.2f. Flagging as unverified.", settings.CONFIDENCE_THRESHOLD)
            return "unverified", 0.0, []

        # Find primary issue class with highest (confidence * area_ratio)
        primary_det = max(detections, key=lambda d: d["confidence"] * (d["area_ratio"] + 0.1))
        primary_issue_type = primary_det["class_name"]

        if settings.DEMO_MODE and self._using_fallback:
            primary_issue_type = "unverified"
            for d in detections:
                d["class_name"] = "unverified"

        # Normalize issue class name if not in standard dictionary
        if primary_issue_type not in settings.CLASS_BASE_RISK:
            primary_issue_type = "unverified"

        avg_conf = np.mean([d["confidence"] for d in detections if d["class_name"] == primary_issue_type])
        if np.isnan(avg_conf):
            avg_conf = 0.0

        return primary_issue_type, float(avg_conf), detections


detector_instance = ObjectDetector()
