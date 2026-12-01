from typing import Dict, Any, List, Optional, Tuple
from PIL import Image
from app.ai.detector import detector_instance
from app.ai.severity import calculate_severity
from app.ai.embeddings import embedding_extractor
from app.ai.priority import calculate_priority_score
from app.core.logging import logger


def analyze_complaint(
    image_bytes: bytes,
    lat: float,
    lon: float,
    description: Optional[str] = None,
) -> Dict[str, Any]:
    """Unified AI pipeline function that performs:
    1. Image preprocessing and EXIF GPS fallback extraction
    2. Object detection (YOLOv11) -> issue_type, confidence, detections
    3. Severity estimation -> severity_level, severity_score, explanation
    4. Embedding & pHash extraction -> ResNet18 feature vector & imagehash
    5. Priority scoring -> priority_score, priority_breakdown
    Returns structured analysis payload ready for saving or UI preview.
    """
    logger.info("Running CivicLens AI analysis pipeline for upload at (%.4f, %.4f)...", lat, lon)

    # 1. Validate & preprocess image
    pil_img, exif_gps = detector_instance.validate_and_preprocess_image(image_bytes)

    # If GPS wasn't provided or defaulted, use EXIF GPS if present
    final_lat, final_lon = lat, lon
    if exif_gps and (lat == 0.0 or lon == 0.0):
        final_lat, final_lon = exif_gps
        logger.info("Extracted EXIF GPS coordinates: (%.4f, %.4f)", final_lat, final_lon)

    # 2. Run object detection
    issue_type, confidence, detections = detector_instance.detect(pil_img)

    # 3. Severity estimation
    severity_level, severity_score, severity_explanation = calculate_severity(
        issue_type=issue_type,
        confidence=confidence,
        detections=detections,
    )

    # 4. Embeddings & pHash
    image_embedding = embedding_extractor.extract_embedding(pil_img)
    image_phash = embedding_extractor.extract_phash(pil_img)

    # 5. Initial Priority scoring (report_count=1, days_open=0)
    priority_score, priority_breakdown = calculate_priority_score(
        severity_score=severity_score,
        issue_type=issue_type,
        report_count=1,
        days_open=0.0,
        lat=final_lat,
        lon=final_lon,
    )

    return {
        "issue_type": issue_type,
        "detection_confidence": confidence,
        "detections": detections,
        "severity_level": severity_level,
        "severity_score": severity_score,
        "severity_explanation": severity_explanation,
        "image_embedding": image_embedding,
        "image_phash": image_phash,
        "priority_score": priority_score,
        "priority_breakdown": priority_breakdown,
        "lat": final_lat,
        "lon": final_lon,
        "pil_img": pil_img,
    }
