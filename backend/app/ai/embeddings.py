import logging
from typing import List, Tuple
from PIL import Image
import imagehash
import numpy as np
import cv2
from app.config import settings

# Only import torch if deep embeddings might be used (though usually safe to import)

logger = logging.getLogger("civiclens.embeddings")


class VisualEmbeddingExtractor:
    _instance = None

    def __new__(cls):
        if cls._instance is None:
            cls._instance = super(VisualEmbeddingExtractor, cls).__new__(cls)
            cls._instance._init_model()
        return cls._instance

    def _init_model(self):
        self.model = None
        if not settings.USE_DEEP_EMBEDDINGS:
            logger.info("USE_DEEP_EMBEDDINGS is false. Using lightweight HSV histograms.")
            return

        try:
            import torch
            import torchvision.transforms as transforms
            import torchvision.models as models
            resnet = models.resnet18(weights=models.ResNet18_Weights.DEFAULT)
            self.model = torch.nn.Sequential(*list(resnet.children())[:-1])
            self.model.eval()

            self.transform = transforms.Compose([
                transforms.Resize((224, 224)),
                transforms.ToTensor(),
                transforms.Normalize(
                    mean=[0.485, 0.456, 0.406],
                    std=[0.229, 0.224, 0.225],
                ),
            ])
            logger.info("ResNet18 embedding extractor initialized.")
        except Exception as e:
            logger.error("Error initializing ResNet embedding model: %s", str(e))
            self.model = None

    def extract_hsv_histogram(self, img: Image.Image) -> List[float]:
        try:
            cv_img = cv2.cvtColor(np.array(img.convert('RGB')), cv2.COLOR_RGB2BGR)
            hsv = cv2.cvtColor(cv_img, cv2.COLOR_BGR2HSV)
            hist = cv2.calcHist([hsv], [0, 1], None, [50, 60], [0, 180, 0, 256])
            cv2.normalize(hist, hist, alpha=0, beta=1, norm_type=cv2.NORM_MINMAX)
            return [round(float(x), 4) for x in hist.flatten()]
        except Exception as e:
            logger.error("Failed to extract HSV histogram: %s", str(e))
            return []

    def extract_embedding(self, img: Image.Image) -> List[float]:
        """Extracts normalized 512-dimensional feature embedding vector or HSV histogram."""
        if not settings.USE_DEEP_EMBEDDINGS or self.model is None:
            return self.extract_hsv_histogram(img)

        try:
            import torch
            tensor = self.transform(img.convert("RGB")).unsqueeze(0)
            with torch.no_grad():
                features = self.model(tensor)
                vec = features.squeeze().numpy()
                norm = np.linalg.norm(vec)
                if norm > 0:
                    vec = vec / norm
                return [round(float(x), 6) for x in vec]
        except Exception as e:
            logger.error("Failed to extract visual embedding: %s", str(e))
            return self.extract_hsv_histogram(img)

    def extract_phash(self, img: Image.Image) -> str:
        """Extracts 64-bit perceptual hash (pHash) as a hex string."""
        try:
            h = imagehash.phash(img.convert("RGB"))
            return str(h)
        except Exception as e:
            logger.error("Failed to compute pHash: %s", str(e))
            return "0" * 16


embedding_extractor = VisualEmbeddingExtractor()


def compute_embedding_similarity(vec1: List[float], vec2: List[float]) -> float:
    """Computes cosine similarity for ResNet or Correlation for Histograms."""
    if not vec1 or not vec2 or len(vec1) != len(vec2):
        return 0.0

    arr1 = np.array(vec1, dtype=np.float32)
    arr2 = np.array(vec2, dtype=np.float32)

    if not settings.USE_DEEP_EMBEDDINGS:
        return float(cv2.compareHist(arr1, arr2, cv2.HISTCMP_CORREL))

    norm1 = np.linalg.norm(arr1)
    norm2 = np.linalg.norm(arr2)

    if norm1 == 0 or norm2 == 0:
        return 0.0

    return float(np.dot(arr1, arr2) / (norm1 * norm2))


def compute_phash_distance(hash1_str: str, hash2_str: str) -> int:
    """Computes Hamming distance between two pHash strings."""
    try:
        h1 = imagehash.hex_to_hash(hash1_str)
        h2 = imagehash.hex_to_hash(hash2_str)
        return int(h1 - h2)
    except Exception:
        return 999
