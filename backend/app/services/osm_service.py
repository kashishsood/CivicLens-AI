import logging
import time
from typing import Dict, Tuple
import httpx
from app.config import settings

logger = logging.getLogger("civiclens.osm")

# Simple in-memory cache for lat, lon rounded to 3 decimal places (~100m grid)
_osm_cache: Dict[Tuple[float, float], float] = {}


def get_public_impact_score(lat: float, lon: float) -> float:
    """Queries OpenStreetMap Overpass API for nearby infrastructure within 200m.
    Returns impact score in [0.0, 1.0]. Falls back to 0.3 on error or timeout."""
    cache_key = (round(lat, 3), round(lon, 3))
    if cache_key in _osm_cache:
        return _osm_cache[cache_key]

    overpass_query = f"""
    [out:json][timeout:{int(settings.OSM_TIMEOUT_SECONDS)}];
    (
      node(around:200,{lat},{lon})["amenity"="hospital"];
      node(around:200,{lat},{lon})["amenity"="school"];
      node(around:200,{lat},{lon})["highway"="bus_stop"];
      way(around:200,{lat},{lon})["highway"~"primary|secondary|tertiary|trunk"];
    );
    out count;
    """

    try:
        response = httpx.post(
            settings.OSM_OVERPASS_URL,
            data={"data": overpass_query},
            timeout=settings.OSM_TIMEOUT_SECONDS,
        )
        if response.status_code == 200:
            data = response.json()
            elements = data.get("elements", [])
            count = len(elements)
            # Normalize impact count: 0 -> 0.2, 1-2 -> 0.5, 3-5 -> 0.8, 6+ -> 1.0
            if count == 0:
                score = 0.20
            elif count <= 2:
                score = 0.50
            elif count <= 5:
                score = 0.80
            else:
                score = 1.00
            
            _osm_cache[cache_key] = score
            return score
    except Exception as e:
        logger.warning("OSM Overpass query failed or timed out: %s. Using default fallback 0.3.", str(e))

    default_score = 0.30
    _osm_cache[cache_key] = default_score
    return default_score
