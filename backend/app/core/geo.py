import math
from typing import Tuple

def haversine_distance(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """
    Calculate the great circle distance in meters between two points 
    on the earth (specified in decimal degrees)
    """
    # Convert decimal degrees to radians
    lat1, lon1, lat2, lon2 = map(math.radians, [lat1, lon1, lat2, lon2])

    # Haversine formula
    dlon = lon2 - lon1
    dlat = lat2 - lat1
    a = math.sin(dlat/2)**2 + math.cos(lat1) * math.cos(lat2) * math.sin(dlon/2)**2
    c = 2 * math.asin(math.sqrt(a))
    r = 6371000 # Radius of earth in meters
    return c * r

def get_bounding_box(lat: float, lon: float, distance_meters: float) -> Tuple[float, float, float, float]:
    """
    Returns (min_lat, max_lat, min_lon, max_lon) bounding box for a given point and distance.
    Useful for filtering candidates quickly in SQL before applying precise haversine.
    """
    r = 6371000 # Earth radius in meters
    lat_rad = math.radians(lat)
    
    # max/min latitudes
    lat_delta = math.degrees(distance_meters / r)
    min_lat = lat - lat_delta
    max_lat = lat + lat_delta
    
    # max/min longitudes stringency changes closer to poles
    lon_delta = math.degrees(math.asin(math.sin(distance_meters / r) / math.cos(lat_rad)))
    min_lon = lon - lon_delta
    max_lon = lon + lon_delta
    
    return min_lat, max_lat, min_lon, max_lon
