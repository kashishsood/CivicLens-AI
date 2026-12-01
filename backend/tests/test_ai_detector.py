import pytest
from PIL import Image
from app.ai.detector import detector_instance


def test_image_validation_and_preprocessing(sample_image_bytes):
    pil_img, exif_gps = detector_instance.validate_and_preprocess_image(sample_image_bytes, max_dim=1280)
    assert isinstance(pil_img, Image.Image)
    assert max(pil_img.size) <= 1280


def test_detector_fallback_and_inference(sample_image_bytes):
    pil_img, _ = detector_instance.validate_and_preprocess_image(sample_image_bytes)
    issue_type, confidence, detections = detector_instance.detect(pil_img)

    assert isinstance(issue_type, str)
    assert 0.0 <= confidence <= 1.0
    assert isinstance(detections, list)


def test_invalid_image_raises():
    with pytest.raises(ValueError):
        detector_instance.validate_and_preprocess_image(b"invalid image bytes payload")
