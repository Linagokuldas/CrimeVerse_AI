"""
CRIMEVERSE AI — Authoritative GIS Normalization, Geocoding & Analytics Engine
- Uses verified GADM / geohacker India administrative boundary GeoJSON & centroids
- Enforces hierarchical location resolution:
  1. Verified GPS coordinates stored in DB (Exact Location)
  2. Locality / Street match or cached Nominatim OSM lookup (Locality Level)
  3. Canonical City gazetteer / cache (City Level)
  4. Authoritative District boundary centroid (District Level)
  5. Authoritative State boundary centroid (State Level)
  6. Unmapped (strictly excluded from plotted map pins, listed in Unmapped Records)
- Preserves alias normalization (e.g., Bangalore <-> Bengaluru, Bengaluru Urban)
- Never invents random coordinates or duplicates FIR counts
"""

import json
import os
import re
import uuid
from datetime import datetime
from typing import Any, Dict, List, Optional, Set, Tuple

GEO_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "geo")
STATES_GEO_PATH = os.path.join(GEO_DIR, "india_states_simplified.geojson")
DISTRICTS_GEO_PATH = os.path.join(GEO_DIR, "india_districts_simplified.geojson")
CENTROIDS_PATH = os.path.join(GEO_DIR, "india_centroids_index.json")

BOUNDARY_ATTRIBUTION = "India administrative boundaries via geohacker/india (GADM); Basemap © OpenStreetMap contributors / CARTO"

# India bounding box validation for stored GPS coordinates
INDIA_BBOX = (6.0, 67.5, 38.0, 98.0)  # min_lat, min_lon, max_lat, max_lon

# Open investigations statuses
CLOSED_STATUSES = {"closed", "cancelled", "disposed", "resolved"}

# Canonical alias maps so variations never split into duplicate markers
STATE_ALIASES: Dict[str, str] = {
    "orissa": "Odisha",
    "odisha": "Odisha",
    "uttaranchal": "Uttarakhand",
    "uttarakhand": "Uttarakhand",
    "pondicherry": "Puducherry",
    "puducherry": "Puducherry",
    "nct of delhi": "Delhi",
    "national capital territory of delhi": "Delhi",
    "new delhi": "Delhi",
    "delhi": "Delhi",
    "jammu & kashmir": "Jammu and Kashmir",
    "jammu and kashmir": "Jammu and Kashmir",
    "andaman & nicobar": "Andaman and Nicobar",
    "andaman and nicobar islands": "Andaman and Nicobar",
    "dadra & nagar haveli": "Dadra and Nagar Haveli",
    "daman & diu": "Daman and Diu",
    "telangana": "Telangana",
    "tamilnadu": "Tamil Nadu",
    "tamil nadu": "Tamil Nadu",
    "karnataka": "Karnataka",
    "maharashtra": "Maharashtra",
    "kerala": "Kerala",
    "andhra pradesh": "Andhra Pradesh",
    "west bengal": "West Bengal",
    "uttar pradesh": "Uttar Pradesh",
    "madhya pradesh": "Madhya Pradesh",
    "gujarat": "Gujarat",
    "rajasthan": "Rajasthan",
    "punjab": "Punjab",
    "haryana": "Haryana",
    "bihar": "Bihar",
    "jharkhand": "Jharkhand",
    "chhattisgarh": "Chhattisgarh",
    "assam": "Assam",
    "goa": "Goa",
    "himachal pradesh": "Himachal Pradesh",
    "chandigarh": "Chandigarh",
    "ladakh": "Ladakh",
}

DISTRICT_ALIASES: Dict[str, Tuple[str, str, str]] = {
    # alias_lower -> (canonical_city, canonical_district, canonical_state)
    "bangalore": ("Bengaluru", "Bengaluru Urban", "Karnataka"),
    "bengaluru": ("Bengaluru", "Bengaluru Urban", "Karnataka"),
    "bangalore urban": ("Bengaluru", "Bengaluru Urban", "Karnataka"),
    "bengaluru urban": ("Bengaluru", "Bengaluru Urban", "Karnataka"),
    "bangalore rural": ("Bengaluru", "Bengaluru Rural", "Karnataka"),
    "bengaluru rural": ("Bengaluru", "Bengaluru Rural", "Karnataka"),
    "mysore": ("Mysuru", "Mysuru", "Karnataka"),
    "mysuru": ("Mysuru", "Mysuru", "Karnataka"),
    "mangalore": ("Mangaluru", "Dakshina Kannada", "Karnataka"),
    "mangaluru": ("Mangaluru", "Dakshina Kannada", "Karnataka"),
    "belgaum": ("Belagavi", "Belagavi", "Karnataka"),
    "belagavi": ("Belagavi", "Belagavi", "Karnataka"),
    "bellary": ("Ballari", "Ballari", "Karnataka"),
    "ballari": ("Ballari", "Ballari", "Karnataka"),
    "gulbarga": ("Kalaburagi", "Kalaburagi", "Karnataka"),
    "kalaburagi": ("Kalaburagi", "Kalaburagi", "Karnataka"),
    "bijapur": ("Vijayapura", "Vijayapura", "Karnataka"),
    "vijayapura": ("Vijayapura", "Vijayapura", "Karnataka"),
    "shimoga": ("Shivamogga", "Shivamogga", "Karnataka"),
    "shivamogga": ("Shivamogga", "Shivamogga", "Karnataka"),
    "coimbatore": ("Coimbatore", "Coimbatore", "Tamil Nadu"),
    "chennai": ("Chennai", "Chennai", "Tamil Nadu"),
    "madras": ("Chennai", "Chennai", "Tamil Nadu"),
    "madurai": ("Madurai", "Madurai", "Tamil Nadu"),
    "salem": ("Salem", "Salem", "Tamil Nadu"),
    "tiruppur": ("Tiruppur", "Tiruppur", "Tamil Nadu"),
    "trichy": ("Tiruchirappalli", "Tiruchirappalli", "Tamil Nadu"),
    "tiruchirappalli": ("Tiruchirappalli", "Tiruchirappalli", "Tamil Nadu"),
    "mumbai": ("Mumbai", "Mumbai", "Maharashtra"),
    "bombay": ("Mumbai", "Mumbai", "Maharashtra"),
    "pune": ("Pune", "Pune", "Maharashtra"),
    "nagpur": ("Nagpur", "Nagpur", "Maharashtra"),
    "thane": ("Thane", "Thane", "Maharashtra"),
    "kolkata": ("Kolkata", "Kolkata", "West Bengal"),
    "calcutta": ("Kolkata", "Kolkata", "West Bengal"),
    "hyderabad": ("Hyderabad", "Hyderabad", "Telangana"),
    "cyberabad": ("Hyderabad", "Hyderabad", "Telangana"),
    "kochi": ("Kochi", "Ernakulam", "Kerala"),
    "cochin": ("Kochi", "Ernakulam", "Kerala"),
    "trivandrum": ("Thiruvananthapuram", "Thiruvananthapuram", "Kerala"),
    "thiruvananthapuram": ("Thiruvananthapuram", "Thiruvananthapuram", "Kerala"),
    "new delhi": ("New Delhi", "New Delhi", "Delhi"),
    "delhi": ("New Delhi", "Delhi", "Delhi"),
    "ahmedabad": ("Ahmedabad", "Ahmedabad", "Gujarat"),
    "jaipur": ("Jaipur", "Jaipur", "Rajasthan"),
    "lucknow": ("Lucknow", "Lucknow", "Uttar Pradesh"),
    "patna": ("Patna", "Patna", "Bihar"),
    "bhopal": ("Bhopal", "Bhopal", "Madhya Pradesh"),
    "indore": ("Indore", "Indore", "Madhya Pradesh"),
    "bhubaneswar": ("Bhubaneswar", "Khordha", "Odisha"),
    "guwahati": ("Guwahati", "Kamrup Metropolitan", "Assam"),
    "visakhapatnam": ("Visakhapatnam", "Visakhapatnam", "Andhra Pradesh"),
    "vijayawada": ("Vijayawada", "Krishna", "Andhra Pradesh"),
    "chandigarh": ("Chandigarh", "Chandigarh", "Chandigarh"),
}

LOCALITY_DATABASE: Dict[str, Dict[str, Any]] = {
    # Bengaluru Localities
    "100 feet road, indiranagar": {"canonical": "100 Feet Road, Indiranagar", "locality": "Indiranagar", "city": "Bengaluru", "district": "Bengaluru Urban", "state": "Karnataka", "lat": 12.9784, "lon": 77.6408},
    "indiranagar": {"canonical": "Indiranagar", "locality": "Indiranagar", "city": "Bengaluru", "district": "Bengaluru Urban", "state": "Karnataka", "lat": 12.9719, "lon": 77.6412},
    "whitefield": {"canonical": "Whitefield", "locality": "Whitefield", "city": "Bengaluru", "district": "Bengaluru Urban", "state": "Karnataka", "lat": 12.9698, "lon": 77.7500},
    "koramangala": {"canonical": "Koramangala", "locality": "Koramangala", "city": "Bengaluru", "district": "Bengaluru Urban", "state": "Karnataka", "lat": 12.9352, "lon": 77.6245},
    "jayanagar": {"canonical": "Jayanagar", "locality": "Jayanagar", "city": "Bengaluru", "district": "Bengaluru Urban", "state": "Karnataka", "lat": 12.9308, "lon": 77.5838},
    "electronic city": {"canonical": "Electronic City", "locality": "Electronic City", "city": "Bengaluru", "district": "Bengaluru Urban", "state": "Karnataka", "lat": 12.8452, "lon": 77.6602},
    "mg road": {"canonical": "MG Road", "locality": "MG Road", "city": "Bengaluru", "district": "Bengaluru Urban", "state": "Karnataka", "lat": 12.9756, "lon": 77.6066},
    # Coimbatore Localities
    "rs puram": {"canonical": "R.S. Puram", "locality": "R.S. Puram", "city": "Coimbatore", "district": "Coimbatore", "state": "Tamil Nadu", "lat": 11.0089, "lon": 76.9507},
    "r.s. puram": {"canonical": "R.S. Puram", "locality": "R.S. Puram", "city": "Coimbatore", "district": "Coimbatore", "state": "Tamil Nadu", "lat": 11.0089, "lon": 76.9507},
    "gandhipuram": {"canonical": "Gandhipuram", "locality": "Gandhipuram", "city": "Coimbatore", "district": "Coimbatore", "state": "Tamil Nadu", "lat": 11.0183, "lon": 76.9644},
    "peelamedu": {"canonical": "Peelamedu", "locality": "Peelamedu", "city": "Coimbatore", "district": "Coimbatore", "state": "Tamil Nadu", "lat": 11.0289, "lon": 77.0069},
    "saibaba colony": {"canonical": "Saibaba Colony", "locality": "Saibaba Colony", "city": "Coimbatore", "district": "Coimbatore", "state": "Tamil Nadu", "lat": 11.0264, "lon": 76.9427},
    "singanallur": {"canonical": "Singanallur", "locality": "Singanallur", "city": "Coimbatore", "district": "Coimbatore", "state": "Tamil Nadu", "lat": 10.9996, "lon": 77.0266},
    "saravanampatti": {"canonical": "Saravanampatti", "locality": "Saravanampatti", "city": "Coimbatore", "district": "Coimbatore", "state": "Tamil Nadu", "lat": 11.0805, "lon": 76.9959},
    # Chennai Localities
    "t nagar": {"canonical": "T. Nagar", "locality": "T. Nagar", "city": "Chennai", "district": "Chennai", "state": "Tamil Nadu", "lat": 13.0418, "lon": 80.2341},
    "t. nagar": {"canonical": "T. Nagar", "locality": "T. Nagar", "city": "Chennai", "district": "Chennai", "state": "Tamil Nadu", "lat": 13.0418, "lon": 80.2341},
    "adyar": {"canonical": "Adyar", "locality": "Adyar", "city": "Chennai", "district": "Chennai", "state": "Tamil Nadu", "lat": 13.0012, "lon": 80.2565},
    "anna nagar": {"canonical": "Anna Nagar", "locality": "Anna Nagar", "city": "Chennai", "district": "Chennai", "state": "Tamil Nadu", "lat": 13.0850, "lon": 80.2101},
    # Mumbai Localities
    "andheri west": {"canonical": "Andheri West", "locality": "Andheri West", "city": "Mumbai", "district": "Mumbai", "state": "Maharashtra", "lat": 19.1364, "lon": 72.8296},
    "andheri": {"canonical": "Andheri", "locality": "Andheri", "city": "Mumbai", "district": "Mumbai", "state": "Maharashtra", "lat": 19.1136, "lon": 72.8697},
    "bandra": {"canonical": "Bandra", "locality": "Bandra", "city": "Mumbai", "district": "Mumbai", "state": "Maharashtra", "lat": 19.0596, "lon": 72.8295},
    "colaba": {"canonical": "Colaba", "locality": "Colaba", "city": "Mumbai", "district": "Mumbai", "state": "Maharashtra", "lat": 18.9067, "lon": 72.8147},
    # Delhi Localities
    "connaught place": {"canonical": "Connaught Place", "locality": "Connaught Place", "city": "New Delhi", "district": "New Delhi", "state": "Delhi", "lat": 28.6315, "lon": 77.2167},
    "hauz khas": {"canonical": "Hauz Khas", "locality": "Hauz Khas", "city": "New Delhi", "district": "South Delhi", "state": "Delhi", "lat": 28.5494, "lon": 77.2001},
    "karol bagh": {"canonical": "Karol Bagh", "locality": "Karol Bagh", "city": "New Delhi", "district": "Central Delhi", "state": "Delhi", "lat": 28.6517, "lon": 77.1906},
}

CITY_COORDINATES: Dict[str, Tuple[float, float]] = {
    "bengaluru": (12.9716, 77.5946),
    "coimbatore": (11.0168, 76.9558),
    "chennai": (13.0827, 80.2707),
    "madurai": (9.9252, 78.1198),
    "salem": (11.6643, 78.1460),
    "tiruppur": (11.1085, 77.3411),
    "tiruchirappalli": (10.7905, 78.7047),
    "mysuru": (12.2958, 76.6394),
    "mangaluru": (12.9141, 74.8560),
    "belagavi": (15.8497, 74.4977),
    "mumbai": (19.0760, 72.8777),
    "pune": (18.5204, 73.8567),
    "nagpur": (21.1458, 79.0882),
    "thane": (19.2183, 72.9781),
    "kolkata": (22.5726, 88.3639),
    "hyderabad": (17.3850, 78.4867),
    "kochi": (9.9312, 76.2673),
    "thiruvananthapuram": (8.5241, 76.9366),
    "new delhi": (28.6139, 77.2090),
    "ahmedabad": (23.0225, 72.5714),
    "jaipur": (26.9124, 75.7873),
    "lucknow": (26.8467, 80.9462),
    "patna": (25.5941, 85.1376),
    "bhopal": (23.2599, 77.4126),
    "indore": (22.7196, 75.8577),
    "bhubaneswar": (20.2961, 85.8245),
    "guwahati": (26.1445, 91.7362),
    "visakhapatnam": (17.6868, 83.2185),
    "vijayawada": (16.5062, 80.6480),
    "chandigarh": (30.7333, 76.7794),
}

# In-memory boundary cache loaded lazily from backend/geo/*.json
_GEO_INDEX: Optional[Dict[str, Any]] = None
_STATES_GEOJSON: Optional[Dict[str, Any]] = None
_DISTRICTS_GEOJSON: Optional[Dict[str, Any]] = None


def _load_centroids_index() -> Dict[str, Any]:
    global _GEO_INDEX
    if _GEO_INDEX is not None:
        return _GEO_INDEX

    state_by_key: Dict[str, Dict[str, Any]] = {}
    dist_by_key: Dict[str, Dict[str, Any]] = {}
    states_list: List[Dict[str, Any]] = []
    districts_list: List[Dict[str, Any]] = []

    if os.path.exists(CENTROIDS_PATH):
        with open(CENTROIDS_PATH, "r", encoding="utf-8") as f:
            raw = json.load(f)
        for st in raw.get("states", []):
            name = st.get("NAME_1", "")
            norm = STATE_ALIASES.get(name.lower(), name)
            entry = {
                "name": norm,
                "gadm_name": name,
                "lat": st["centroid_lat"],
                "lon": st["centroid_lon"],
                "bbox": st["bbox"],
            }
            states_list.append(entry)
            state_by_key[name.lower()] = entry
            state_by_key[norm.lower()] = entry
            if st.get("VARNAME_1"):
                for v in str(st["VARNAME_1"]).split("|"):
                    if v.strip():
                        state_by_key[v.strip().lower()] = entry

        for dt in raw.get("districts", []):
            st_raw = dt.get("NAME_1", "")
            st_norm = STATE_ALIASES.get(st_raw.lower(), st_raw)
            d_raw = dt.get("NAME_2", "")
            d_norm = DISTRICT_ALIASES.get(d_raw.lower(), (None, d_raw, st_norm))[1]
            entry = {
                "name": d_norm,
                "gadm_name": d_raw,
                "state": st_norm,
                "gadm_state": st_raw,
                "lat": dt["centroid_lat"],
                "lon": dt["centroid_lon"],
                "bbox": dt["bbox"],
            }
            districts_list.append(entry)
            dist_by_key[d_raw.lower()] = entry
            dist_by_key[d_norm.lower()] = entry

    _GEO_INDEX = {
        "states": states_list,
        "districts": districts_list,
        "state_by_key": state_by_key,
        "dist_by_key": dist_by_key,
    }
    return _GEO_INDEX


def get_boundaries_geojson(level: str = "states", state_filter: Optional[str] = None) -> Dict[str, Any]:
    """Return cached simplified India GeoJSON boundaries with canonical state/district metadata."""
    global _STATES_GEOJSON, _DISTRICTS_GEOJSON
    if level == "states":
        if _STATES_GEOJSON is None:
            if os.path.exists(STATES_GEO_PATH):
                with open(STATES_GEO_PATH, "r", encoding="utf-8") as f:
                    _STATES_GEOJSON = json.load(f)
            else:
                _STATES_GEOJSON = {"type": "FeatureCollection", "features": []}
        return _STATES_GEOJSON

    if _DISTRICTS_GEOJSON is None:
        if os.path.exists(DISTRICTS_GEO_PATH):
            with open(DISTRICTS_GEO_PATH, "r", encoding="utf-8") as f:
                _DISTRICTS_GEOJSON = json.load(f)
        else:
            _DISTRICTS_GEOJSON = {"type": "FeatureCollection", "features": []}

    if not state_filter:
        return _DISTRICTS_GEOJSON

    st_clean = normalize_state_name(state_filter)
    st_low = (st_clean or state_filter).strip().lower()
    feats = [
        ft for ft in _DISTRICTS_GEOJSON.get("features", [])
        if normalize_state_name(ft.get("properties", {}).get("NAME_1", "")).lower() == st_low
        or (ft.get("properties", {}).get("NAME_1", "").strip().lower() == state_filter.strip().lower())
    ]
    return {
        "type": "FeatureCollection",
        "attribution": BOUNDARY_ATTRIBUTION,
        "features": feats,
    }


def _clean_text(raw: Optional[str]) -> str:
    if not raw:
        return ""
    s = re.sub(r"[\r\n\t]+", " ", str(raw)).strip()
    s = re.sub(r"\s+", " ", s)
    return s


def _strip_police_suffix(text: str) -> str:
    cleaned = re.sub(
        r"\b(police\s+station|city\s+police|cyber\s+police|crime\s+branch|commissionerate|state\s+police\s+hq|hq|ps)\b",
        " ",
        text,
        flags=re.IGNORECASE,
    )
    return re.sub(r"\s+", " ", cleaned).strip(" ,-")


def normalize_state_name(raw_state: Optional[str]) -> str:
    s = _clean_text(raw_state)
    if not s:
        return ""
    low = s.lower()
    if low in STATE_ALIASES:
        return STATE_ALIASES[low]
    idx = _load_centroids_index()
    if low in idx["state_by_key"]:
        return idx["state_by_key"][low]["name"]
    return s


def is_valid_india_coord(lat: Any, lon: Any) -> bool:
    try:
        la = float(lat)
        lo = float(lon)
    except (TypeError, ValueError):
        return False
    min_la, min_lo, max_la, max_lo = INDIA_BBOX
    return min_la <= la <= max_la and min_lo <= lo <= max_lo


def _lookup_cached_geocode(db, query_key: str):
    if db is None or not query_key:
        return None
    try:
        import models
    except ImportError:
        from backend import models
    return db.query(models.GeocodeCache).filter(models.GeocodeCache.query_key == query_key).first()


def _save_geocode_cache(db, query_key: str, res: Dict[str, Any]):
    if db is None or not query_key:
        return
    try:
        import models
    except ImportError:
        from backend import models
    existing = db.query(models.GeocodeCache).filter(models.GeocodeCache.query_key == query_key).first()
    if existing:
        return
    rec = models.GeocodeCache(
        id=f"geo_{uuid.uuid4().hex[:10]}",
        query_key=query_key,
        normalized_name=res.get("location_name"),
        state=res.get("state"),
        district=res.get("district"),
        city=res.get("city"),
        locality=res.get("locality"),
        latitude=res.get("lat"),
        longitude=res.get("lon"),
        precision=res.get("precision", "Unmapped"),
        source=res.get("source"),
        created_at=datetime.utcnow().isoformat(),
    )
    db.add(rec)
    try:
        db.commit()
    except Exception:
        db.rollback()


def _nominatim_geocode_sanitized(locality: str, city: str, district: str, state: str) -> Optional[Dict[str, Any]]:
    """
    Privacy-safe Nominatim query using administrative components only (never victim/person data).
    """
    parts = [p for p in [_strip_police_suffix(locality), _strip_police_suffix(city), _strip_police_suffix(district), normalize_state_name(state), "India"] if p]
    if len(parts) <= 1:
        return None
    q = ", ".join(dict.fromkeys(parts))
    try:
        import requests
        resp = requests.get(
            "https://nominatim.openstreetmap.org/search",
            params={"q": q, "format": "json", "countrycodes": "in", "limit": 1, "addressdetails": 1},
            headers={"User-Agent": "CrimeVerseAI-StatePoliceGIS/1.0"},
            timeout=5,
        )
        if resp.status_code != 200:
            return None
        items = resp.json()
        if not items:
            return None
        top = items[0]
        lat = float(top["lat"])
        lon = float(top["lon"])
        if not is_valid_india_coord(lat, lon):
            return None
        addr = top.get("address", {})
        st_name = normalize_state_name(addr.get("state") or state)
        dist_raw = addr.get("state_district") or addr.get("county") or district
        city_raw = addr.get("city") or addr.get("town") or addr.get("village") or city
        loc_raw = addr.get("suburb") or addr.get("neighbourhood") or addr.get("road") or locality
        precision = "Locality Level" if loc_raw else ("City Level" if city_raw else ("District Level" if dist_raw else "State Level"))
        return {
            "location_name": top.get("display_name", q).split(",")[0].strip(),
            "locality": loc_raw or None,
            "city": city_raw or None,
            "district": dist_raw or None,
            "state": st_name or None,
            "lat": round(lat, 6),
            "lon": round(lon, 6),
            "precision": precision,
            "source": "OpenStreetMap Nominatim",
            "is_plottable": True,
        }
    except Exception:
        return None


def resolve_location_hierarchy(
    *,
    latitude: Any = None,
    longitude: Any = None,
    incident_location: Optional[str] = None,
    locality: Optional[str] = None,
    city: Optional[str] = None,
    district: Optional[str] = None,
    state: Optional[str] = None,
    station: Optional[str] = None,
    db=None,
    allow_live_nominatim: bool = False,
) -> Dict[str, Any]:
    """
    Priority resolution:
    1. Verified GPS latitude & longitude
    2. Locality match / GeocodeCache
    3. Canonical City match
    4. District GeoJSON centroid
    5. State GeoJSON centroid
    6. Unmapped (never invented coordinates)
    """
    idx = _load_centroids_index()
    clean_state = normalize_state_name(state)
    clean_dist = _strip_police_suffix(_clean_text(district))
    clean_city = _strip_police_suffix(_clean_text(city))
    clean_loc = _clean_text(locality or incident_location)
    clean_station = _strip_police_suffix(_clean_text(station))

    # Helper to enrich missing city/district/state from district/city alias table
    def _infer_admin_fields(loc_txt: str, cty: str, dst: str, st: str):
        for candidate in [cty, dst, loc_txt, clean_station]:
            if not candidate:
                continue
            low = candidate.lower().strip()
            if low in DISTRICT_ALIASES:
                ac, ad, ast = DISTRICT_ALIASES[low]
                cty = cty or ac
                dst = dst or ad
                st = st or ast
        if dst and dst.lower() in DISTRICT_ALIASES:
            ac, ad, ast = DISTRICT_ALIASES[dst.lower()]
            cty = cty or ac
            dst = ad
            st = st or ast
        return cty, dst, normalize_state_name(st)

    inferred_city, inferred_dist, inferred_state = _infer_admin_fields(clean_loc, clean_city, clean_dist, clean_state)

    # Tier 1: Stored verified coordinates
    if is_valid_india_coord(latitude, longitude):
        label_name = clean_loc or inferred_city or inferred_dist or inferred_state or "Verified Coordinates"
        return {
            "location_name": label_name,
            "locality": clean_loc or None,
            "city": inferred_city or None,
            "district": inferred_dist or None,
            "state": inferred_state or "India",
            "lat": round(float(latitude), 6),
            "lon": round(float(longitude), 6),
            "precision": "Exact Location",
            "source": "Stored GPS Coordinates",
            "is_plottable": True,
            "is_approximate": False,
        }

    # Gather searchable strings in priority order
    search_tokens = []
    for raw in [clean_loc, clean_city, clean_dist, clean_station, clean_state]:
        if raw:
            search_tokens.append(raw.lower())
            for part in raw.split(","):
                p = _strip_police_suffix(part.strip().lower())
                if p:
                    search_tokens.append(p)

    # Tier 2: Locality Database match
    for tok in search_tokens:
        if tok in LOCALITY_DATABASE:
            loc = LOCALITY_DATABASE[tok]
            return {
                "location_name": f"{loc['canonical']}, {loc['city']}",
                "locality": loc["locality"],
                "city": loc["city"],
                "district": loc["district"],
                "state": loc["state"],
                "lat": loc["lat"],
                "lon": loc["lon"],
                "precision": "Locality Level",
                "source": "Police Locality Gazetteer",
                "is_plottable": True,
                "is_approximate": False,
            }
    for tok in search_tokens:
        for l_key, loc in LOCALITY_DATABASE.items():
            if len(tok) >= 4 and (l_key in tok or tok in l_key):
                return {
                    "location_name": f"{loc['canonical']}, {loc['city']}",
                    "locality": loc["locality"],
                    "city": loc["city"],
                    "district": loc["district"],
                    "state": loc["state"],
                    "lat": loc["lat"],
                    "lon": loc["lon"],
                    "precision": "Locality Level",
                    "source": "Police Locality Gazetteer",
                    "is_plottable": True,
                    "is_approximate": False,
                }

    # Check persistent SQLite GeocodeCache before falling back to City/District/Nominatim
    cache_key = "|".join([clean_loc.lower(), clean_city.lower(), clean_dist.lower(), clean_state.lower()])
    cached = _lookup_cached_geocode(db, cache_key)
    if cached and cached.precision != "Unmapped" and is_valid_india_coord(cached.latitude, cached.longitude):
        return {
            "location_name": cached.normalized_name or inferred_city or inferred_dist or inferred_state,
            "locality": cached.locality,
            "city": cached.city or inferred_city,
            "district": cached.district or inferred_dist,
            "state": cached.state or inferred_state,
            "lat": cached.latitude,
            "lon": cached.longitude,
            "precision": cached.precision,
            "source": cached.source or "Geocode Cache",
            "is_plottable": True,
            "is_approximate": cached.precision in ("District Level", "State Level"),
        }

    # Optional live Nominatim lookup (explicit geocode endpoint only, using non-PII admin strings)
    if allow_live_nominatim and not cached:
        nom = _nominatim_geocode_sanitized(clean_loc, inferred_city, inferred_dist, inferred_state)
        if nom:
            _save_geocode_cache(db, cache_key, nom)
            return {**nom, "is_approximate": nom["precision"] in ("District Level", "State Level")}

    # Tier 3: City Level match (normalize Bangalore -> Bengaluru, etc.)
    for tok in search_tokens:
        alias = DISTRICT_ALIASES.get(tok)
        city_name = alias[0] if alias else tok.title()
        dist_name = alias[1] if alias else (inferred_dist or city_name)
        st_name = alias[2] if alias else inferred_state
        c_key = city_name.lower()
        if c_key in CITY_COORDINATES:
            clat, clon = CITY_COORDINATES[c_key]
            return {
                "location_name": f"{city_name}, {st_name}" if st_name else city_name,
                "locality": None,
                "city": city_name,
                "district": dist_name,
                "state": st_name,
                "lat": clat,
                "lon": clon,
                "precision": "City Level",
                "source": "City Gazetteer",
                "is_plottable": True,
                "is_approximate": True,
            }

    # Tier 4: Authoritative GADM District Polygon Centroid
    for tok in search_tokens:
        lookup_key = tok
        if tok in DISTRICT_ALIASES:
            lookup_key = DISTRICT_ALIASES[tok][1].lower()
        # Try GADM reverse lookup (e.g., "bengaluru urban" -> "bangalore urban")
        gadm_candidates = [lookup_key, tok]
        if lookup_key == "bengaluru urban":
            gadm_candidates.append("bangalore urban")
        elif lookup_key == "bengaluru rural":
            gadm_candidates.append("bangalore rural")
        for gk in gadm_candidates:
            if gk in idx["dist_by_key"]:
                dt = idx["dist_by_key"][gk]
                d_norm = DISTRICT_ALIASES.get(dt["name"].lower(), (None, dt["name"], dt["state"]))[1]
                return {
                    "location_name": f"{d_norm}, {dt['state']}",
                    "locality": None,
                    "city": inferred_city or None,
                    "district": d_norm,
                    "state": dt["state"],
                    "lat": dt["lat"],
                    "lon": dt["lon"],
                    "precision": "District Level",
                    "source": "India District Boundary Centroid",
                    "is_plottable": True,
                    "is_approximate": True,
                }

    # Tier 5: Authoritative State Boundary Centroid
    for tok in search_tokens:
        st_canon = normalize_state_name(tok)
        st_entry = idx["state_by_key"].get(st_canon.lower()) or idx["state_by_key"].get(tok)
        if st_entry:
            return {
                "location_name": st_entry["name"],
                "locality": None,
                "city": None,
                "district": None,
                "state": st_entry["name"],
                "lat": st_entry["lat"],
                "lon": st_entry["lon"],
                "precision": "State Level",
                "source": "India State Boundary Centroid",
                "is_plottable": True,
                "is_approximate": True,
            }

    # Tier 6: Unmapped — never invent coordinates
    return {
        "location_name": clean_loc or clean_dist or clean_city or clean_state or "Unknown Location",
        "locality": clean_loc or None,
        "city": inferred_city or None,
        "district": inferred_dist or None,
        "state": inferred_state or None,
        "lat": None,
        "lon": None,
        "precision": "Unmapped",
        "source": "Unresolved",
        "is_plottable": False,
        "is_approximate": False,
    }


def normalize_location_string(raw_query: Optional[str]) -> Tuple[str, Optional[Dict[str, Any]]]:
    """
    Backward-compatible helper used by auth/station registration and location pickers.
    """
    if not raw_query:
        return ("Unknown Location", None)
    res = resolve_location_hierarchy(incident_location=raw_query, district=raw_query)
    if not res["is_plottable"]:
        return (raw_query.strip().title(), {
            "name": raw_query.strip().title(),
            "state": "Unknown",
            "type": "Unresolved Location",
            "precision": "Unmapped",
            "lat": None,
            "lon": None,
            "is_fallback": False,
        })
    return (res["location_name"], {
        "name": res["city"] or res["district"] or res["state"] or res["location_name"],
        "state": res["state"] or "India",
        "type": res["precision"],
        "precision": res["precision"],
        "lat": res["lat"],
        "lon": res["lon"],
        "is_fallback": res["is_approximate"],
    })


def resolve_fir_location(fir_record: Any, db=None) -> Dict[str, Any]:
    return resolve_location_hierarchy(
        latitude=getattr(fir_record, "latitude", None),
        longitude=getattr(fir_record, "longitude", None),
        incident_location=getattr(fir_record, "incident_location", None),
        locality=getattr(fir_record, "locality", None),
        city=getattr(fir_record, "city", None),
        district=getattr(fir_record, "district", None),
        state=getattr(fir_record, "state", None),
        station=getattr(fir_record, "station", None),
        db=db,
        allow_live_nominatim=False,
    )


def _extract_fir_date(fir_record: Any) -> str:
    raw = getattr(fir_record, "occurrence_date", None) or getattr(fir_record, "filed_date", None) or ""
    return str(raw).strip()[:10]


def _extract_fir_time(fir_record: Any) -> Optional[str]:
    t = getattr(fir_record, "incident_time", None)
    if t:
        return str(t).strip()
    rep = getattr(fir_record, "reported_date", None) or ""
    if " " in str(rep):
        return str(rep).split(" ", 1)[1].strip()[:8]
    return None


def _build_fir_to_cases_map(all_cases: List[Any]) -> Dict[str, List[Dict[str, Any]]]:
    mapping: Dict[str, List[Dict[str, Any]]] = {}
    for c in all_cases:
        linked_ids = getattr(c, "linked_fir_ids", None) or []
        if isinstance(linked_ids, str):
            try:
                linked_ids = json.loads(linked_ids)
            except Exception:
                linked_ids = []
        for fid in linked_ids:
            mapping.setdefault(fid, []).append({
                "case_id": c.id,
                "title": c.title,
                "status": c.status,
                "priority": c.priority,
            })
    return mapping


def _parse_bbox(bbox_str: Optional[str]) -> Optional[Tuple[float, float, float, float]]:
    if not bbox_str:
        return None
    parts = [p.strip() for p in bbox_str.split(",")]
    if len(parts) != 4:
        raise ValueError("Invalid bbox format. Expected 'min_lat,min_lon,max_lat,max_lon'.")
    vals = [float(p) for p in parts]
    if vals[0] > vals[2] or vals[1] > vals[3]:
        raise ValueError("Invalid bbox bounds: min values must be <= max values.")
    return (vals[0], vals[1], vals[2], vals[3])


def compute_gis_crime_analytics(
    db,
    filters: Optional[Dict[str, Any]] = None,
    mask_sensitive: bool = False,
) -> Dict[str, Any]:
    """
    Single source of truth for GIS KPI summary, plotted incidents, unmapped FIRs,
    state/district/city breakdowns, and heatmap weights strictly from database FIRs & Cases.
    """
    try:
        import models
    except ImportError:
        from backend import models

    filters = filters or {}
    state_f = (filters.get("state") or "").strip()
    district_f = (filters.get("district") or "").strip()
    city_f = (filters.get("city") or "").strip()
    category_f = (filters.get("category") or "").strip()
    status_f = (filters.get("status") or "").strip()
    fir_status_f = (filters.get("fir_status") or "").strip()
    inv_status_f = (filters.get("investigation_status") or "").strip()
    station_f = (filters.get("police_station") or filters.get("station") or "").strip()
    precision_f = (filters.get("precision") or "").strip()
    start_date = (filters.get("start_date") or "").strip()
    end_date = (filters.get("end_date") or "").strip()
    bbox = _parse_bbox(filters.get("bbox")) if filters.get("bbox") else None

    if start_date and end_date and start_date > end_date:
        raise ValueError("start_date cannot be after end_date.")

    all_firs = db.query(models.FIR).all()
    all_cases = db.query(models.Case).all()
    fir_to_cases = _build_fir_to_cases_map(all_cases)
    case_by_id = {c.id: c for c in all_cases}

    # Filter option inventories across all DB records
    opt_states: Set[str] = set()
    opt_districts: Set[str] = set()
    opt_cities: Set[str] = set()
    opt_categories: Set[str] = set()
    opt_stations: Set[str] = set()
    opt_statuses: Set[str] = set()

    seen_fir_ids: Set[str] = set()
    plotted_incidents: List[Dict[str, Any]] = []
    unmapped_records: List[Dict[str, Any]] = []
    region_map: Dict[str, Dict[str, Any]] = {}
    state_map: Dict[str, Dict[str, Any]] = {}
    district_map: Dict[str, Dict[str, Any]] = {}
    category_distribution: Dict[str, int] = {}
    investigation_status_distribution: Dict[str, int] = {}
    monthly_trends: Dict[str, int] = {}
    all_matched_cases: Set[str] = set()
    open_investigations = 0
    min_matched_date: Optional[str] = None
    max_matched_date: Optional[str] = None

    for f in all_firs:
        if f.id in seen_fir_ids:
            continue
        seen_fir_ids.add(f.id)

        loc = resolve_fir_location(f, db=db)
        f_state = normalize_state_name(f.state or loc.get("state") or "")
        f_dist = (f.district or loc.get("district") or "").strip()
        if f_dist.lower() in DISTRICT_ALIASES:
            f_dist = DISTRICT_ALIASES[f_dist.lower()][1]
        f_city = (f.city or loc.get("city") or "").strip()
        if f_city.lower() in DISTRICT_ALIASES:
            f_city = DISTRICT_ALIASES[f_city.lower()][0]

        f_cat = f.category or "Other"
        f_station = f.station or "Unspecified Station"
        f_inv_status = f.investigation_status or f.status or "Pending Assignment"
        f_reg_status = f.fir_status or "Registered"
        f_date = _extract_fir_date(f)
        f_time = _extract_fir_time(f)

        # Populate filter dropdown options
        if f_state and f_state != "Unknown": opt_states.add(f_state)
        if f_dist: opt_districts.add(f_dist)
        if f_city: opt_cities.add(f_city)
        if f_cat: opt_categories.add(f_cat)
        if f.station: opt_stations.add(f.station)
        if f_inv_status: opt_statuses.add(f_inv_status)

        # Apply query filters cumulatively
        if state_f and state_f.lower() != "all":
            if normalize_state_name(state_f).lower() != f_state.lower():
                continue
        if district_f and district_f.lower() != "all":
            d_target = DISTRICT_ALIASES.get(district_f.lower(), (None, district_f, None))[1]
            if d_target.lower() not in f_dist.lower() and f_dist.lower() not in d_target.lower():
                continue
        if city_f and city_f.lower() != "all":
            c_target = DISTRICT_ALIASES.get(city_f.lower(), (city_f, None, None))[0]
            if c_target.lower() not in f_city.lower() and f_city.lower() not in c_target.lower():
                continue
        if category_f and category_f.lower() != "all" and f_cat.lower() != category_f.lower():
            continue
        if station_f and station_f.lower() != "all" and station_f.lower() not in f_station.lower():
            continue
        if fir_status_f and fir_status_f.lower() != "all" and f_reg_status.lower() != fir_status_f.lower():
            continue
        if inv_status_f and inv_status_f.lower() != "all" and f_inv_status.lower() != inv_status_f.lower():
            continue
        if status_f and status_f.lower() != "all":
            if status_f.lower() not in (f_inv_status.lower(), f_reg_status.lower(), (f.status or "").lower()):
                continue
        if start_date and f_date and f_date < start_date:
            continue
        if end_date and f_date and f_date > end_date:
            continue
        if precision_f and precision_f.lower() != "all" and loc["precision"].lower() != precision_f.lower():
            continue

        # Linked cases via both fir.case_id & case.linked_fir_ids
        linked_cases_meta = list(fir_to_cases.get(f.id, []))
        if f.case_id and not any(lc["case_id"] == f.case_id for lc in linked_cases_meta):
            c_obj = case_by_id.get(f.case_id)
            linked_cases_meta.append({
                "case_id": f.case_id,
                "title": c_obj.title if c_obj else f.case_id,
                "status": c_obj.status if c_obj else None,
            })
        primary_case_id = linked_cases_meta[0]["case_id"] if linked_cases_meta else None
        for lc in linked_cases_meta:
            all_matched_cases.add(lc["case_id"])

        # Track date bounds and open investigation count strictly once per matched FIR
        if f_date:
            if min_matched_date is None or f_date < min_matched_date:
                min_matched_date = f_date
            if max_matched_date is None or f_date > max_matched_date:
                max_matched_date = f_date
        if f_inv_status.strip().lower() not in CLOSED_STATUSES:
            open_investigations += 1

        category_distribution[f_cat] = category_distribution.get(f_cat, 0) + 1
        investigation_status_distribution[f_inv_status] = investigation_status_distribution.get(f_inv_status, 0) + 1
        if f_date:
            monthly_trends[f_date[:7]] = monthly_trends.get(f_date[:7], 0) + 1

        # RBAC Location Masking for non-authorized viewers
        eff_lat = loc["lat"]
        eff_lon = loc["lon"]
        eff_precision = loc["precision"]
        eff_locality = loc.get("locality")
        eff_incident_location = f.incident_location

        if mask_sensitive and loc["is_plottable"]:
            if eff_precision in ("Exact Location", "Locality Level"):
                c_key = (f_city or "").lower()
                d_key = (f_dist or "").lower()
                idx = _load_centroids_index()
                if c_key in CITY_COORDINATES:
                    eff_lat, eff_lon = CITY_COORDINATES[c_key]
                    eff_precision = "City Level (Masked)"
                elif d_key in idx["dist_by_key"]:
                    eff_lat = idx["dist_by_key"][d_key]["lat"]
                    eff_lon = idx["dist_by_key"][d_key]["lon"]
                    eff_precision = "District Level (Masked)"
                eff_locality = None
                eff_incident_location = f_city or f_dist or f_state

        # Bounding box check applies to plottable points
        if bbox and loc["is_plottable"] and eff_lat is not None and eff_lon is not None:
            min_la, min_lo, max_la, max_lo = bbox
            if not (min_la <= eff_lat <= max_la and min_lo <= eff_lon <= max_lo):
                continue

        if not loc["is_plottable"]:
            unmapped_records.append({
                "fir_id": f.id,
                "fir_number": f.fir_number or f.id,
                "category": f_cat,
                "incident_date": f_date,
                "incident_time": f_time,
                "police_station": f_station,
                "district": f.district,
                "state": f.state,
                "incident_location": None if mask_sensitive else f.incident_location,
                "investigation_status": f_inv_status,
                "fir_status": f_reg_status,
                "case_id": primary_case_id,
                "precision": "Unmapped",
                "reason": "Location missing or unresolvable without inventing coordinates",
            })
            continue

        incident_obj = {
            "id": f.id,
            "fir_id": f.id,
            "fir_number": f.fir_number or f.id,
            "category": f_cat,
            "incident_date": f_date,
            "filed_date": f.filed_date,
            "incident_time": f_time,
            "state": f_state or "India",
            "district": f_dist or None,
            "city": f_city or None,
            "locality": eff_locality,
            "incident_location": eff_incident_location,
            "location_name": f"{eff_locality}, {f_city}" if eff_locality and f_city else (loc["location_name"]),
            "police_station": f_station,
            "latitude": eff_lat,
            "longitude": eff_lon,
            "precision": eff_precision,
            "source": loc["source"],
            "is_approximate": loc["is_approximate"],
            "investigation_status": f_inv_status,
            "fir_status": f_reg_status,
            "status": f_inv_status,
            "case_id": primary_case_id,
            "linked_cases": linked_cases_meta,
            "narrative": None if mask_sensitive else f.narrative,
        }
        plotted_incidents.append(incident_obj)

        # Region grouping (city/district aggregate key, normalized so Bangalore == Bengaluru)
        reg_label = (f"{f_city}, {f_state}" if f_city and f_state else (f"{f_dist}, {f_state}" if f_dist and f_state else loc["location_name"]))
        reg_id = re.sub(r"[^a-z0-9]+", "_", reg_label.lower()).strip("_")

        if reg_id not in region_map:
            # Representative coordinate for the region (city or district centroid)
            rep_lat, rep_lon = eff_lat, eff_lon
            if f_city and f_city.lower() in CITY_COORDINATES:
                rep_lat, rep_lon = CITY_COORDINATES[f_city.lower()]
            region_map[reg_id] = {
                "region_id": reg_id,
                "region_name": reg_label,
                "city": f_city or None,
                "district": f_dist or None,
                "state": f_state or "India",
                "precision": "City Level" if f_city else eff_precision,
                "lat": rep_lat,
                "lon": rep_lon,
                "fir_count": 0,
                "open_investigations": 0,
                "case_count": 0,
                "categories": {},
                "investigation_statuses": {},
                "fir_ids": [],
                "case_ids": set(),
                "stations": set(),
                "date_min": None,
                "date_max": None,
            }

        rm = region_map[reg_id]
        rm["fir_count"] += 1
        rm["fir_ids"].append(f.id)
        if f_inv_status.strip().lower() not in CLOSED_STATUSES:
            rm["open_investigations"] += 1
        if f_station:
            rm["stations"].add(f_station)
        for lc in linked_cases_meta:
            rm["case_ids"].add(lc["case_id"])
        rm["categories"][f_cat] = rm["categories"].get(f_cat, 0) + 1
        rm["investigation_statuses"][f_inv_status] = rm["investigation_statuses"].get(f_inv_status, 0) + 1
        if f_date:
            if not rm["date_min"] or f_date < rm["date_min"]: rm["date_min"] = f_date
            if not rm["date_max"] or f_date > rm["date_max"]: rm["date_max"] = f_date

        # State grouping
        if f_state and f_state != "Unknown":
            st_key = f_state.lower()
            if st_key not in state_map:
                idx = _load_centroids_index()
                st_info = idx["state_by_key"].get(st_key)
                state_map[st_key] = {
                    "state": f_state,
                    "lat": st_info["lat"] if st_info else eff_lat,
                    "lon": st_info["lon"] if st_info else eff_lon,
                    "bbox": st_info["bbox"] if st_info else None,
                    "fir_count": 0,
                    "case_ids": set(),
                    "open_investigations": 0,
                    "categories": {},
                    "stations": set(),
                }
            sm = state_map[st_key]
            sm["fir_count"] += 1
            if f_inv_status.strip().lower() not in CLOSED_STATUSES:
                sm["open_investigations"] += 1
            if f_station: sm["stations"].add(f_station)
            for lc in linked_cases_meta: sm["case_ids"].add(lc["case_id"])
            sm["categories"][f_cat] = sm["categories"].get(f_cat, 0) + 1

        # District grouping
        if f_dist:
            dk = f"{f_state.lower()}::{f_dist.lower()}"
            if dk not in district_map:
                idx = _load_centroids_index()
                d_key = f_dist.lower()
                if d_key == "bengaluru urban": d_key = "bangalore urban"
                dt_info = idx["dist_by_key"].get(d_key) or idx["dist_by_key"].get(f_dist.lower())
                district_map[dk] = {
                    "district": f_dist,
                    "state": f_state or "India",
                    "lat": dt_info["lat"] if dt_info else eff_lat,
                    "lon": dt_info["lon"] if dt_info else eff_lon,
                    "bbox": dt_info["bbox"] if dt_info else None,
                    "fir_count": 0,
                    "case_ids": set(),
                    "open_investigations": 0,
                    "categories": {},
                    "stations": set(),
                }
            dm = district_map[dk]
            dm["fir_count"] += 1
            if f_inv_status.strip().lower() not in CLOSED_STATUSES:
                dm["open_investigations"] += 1
            if f_station: dm["stations"].add(f_station)
            for lc in linked_cases_meta: dm["case_ids"].add(lc["case_id"])
            dm["categories"][f_cat] = dm["categories"].get(f_cat, 0) + 1

    # Density threshold calculation
    max_reg_count = max([r["fir_count"] for r in region_map.values()], default=0)
    high_threshold = max(3, int(max_reg_count * 0.6)) if max_reg_count >= 3 else 3
    medium_threshold = max(2, int(max_reg_count * 0.3)) if max_reg_count >= 2 else 2

    def _density_tier(cnt: int) -> str:
        if cnt >= high_threshold:
            return "high"
        if cnt >= medium_threshold:
            return "medium"
        return "low"

    regions_out: List[Dict[str, Any]] = []
    high_density_regions = 0
    for rm in region_map.values():
        tier = _density_tier(rm["fir_count"])
        if tier == "high":
            high_density_regions += 1
        regions_out.append({
            "region_id": rm["region_id"],
            "region_name": rm["region_name"],
            "city": rm["city"],
            "district": rm["district"],
            "state": rm["state"],
            "precision": rm["precision"],
            "lat": rm["lat"],
            "lon": rm["lon"],
            "fir_count": rm["fir_count"],
            "open_investigations": rm["open_investigations"],
            "case_count": len(rm["case_ids"]),
            "density_tier": tier,
            "categories": rm["categories"],
            "investigation_statuses": rm["investigation_statuses"],
            "fir_ids": rm["fir_ids"],
            "case_ids": sorted(rm["case_ids"]),
            "stations": sorted(rm["stations"]),
            "date_range": {"start": rm["date_min"], "end": rm["date_max"]},
        })
    regions_out.sort(key=lambda r: r["fir_count"], reverse=True)

    states_out = []
    for sm in state_map.values():
        states_out.append({
            "state": sm["state"],
            "lat": sm["lat"],
            "lon": sm["lon"],
            "bbox": sm["bbox"],
            "fir_count": sm["fir_count"],
            "case_count": len(sm["case_ids"]),
            "open_investigations": sm["open_investigations"],
            "density_tier": _density_tier(sm["fir_count"]),
            "categories": sm["categories"],
            "stations": sorted(sm["stations"]),
        })
    states_out.sort(key=lambda s: s["fir_count"], reverse=True)

    districts_out = []
    for dm in district_map.values():
        districts_out.append({
            "district": dm["district"],
            "state": dm["state"],
            "lat": dm["lat"],
            "lon": dm["lon"],
            "bbox": dm["bbox"],
            "fir_count": dm["fir_count"],
            "case_count": len(dm["case_ids"]),
            "open_investigations": dm["open_investigations"],
            "density_tier": _density_tier(dm["fir_count"]),
            "categories": dm["categories"],
            "stations": sorted(dm["stations"]),
        })
    districts_out.sort(key=lambda d: d["fir_count"], reverse=True)

    # Annotate plotted incidents with their region's density tier
    reg_tier_lookup = {r["region_id"]: r["density_tier"] for r in regions_out}
    for inc in plotted_incidents:
        reg_label = (f"{inc['city']}, {inc['state']}" if inc["city"] and inc["state"] else (f"{inc['district']}, {inc['state']}" if inc["district"] and inc["state"] else inc["location_name"]))
        rid = re.sub(r"[^a-z0-9]+", "_", reg_label.lower()).strip("_")
        inc["region_id"] = rid
        inc["density_tier"] = reg_tier_lookup.get(rid, "low")

    total_firs_matched = len(plotted_incidents) + len(unmapped_records)
    eff_start = start_date or min_matched_date
    eff_end = end_date or max_matched_date

    return {
        "status": "success",
        "attribution": BOUNDARY_ATTRIBUTION,
        "masked": mask_sensitive,
        "disclaimer": "Incident counts and heatmap weights reflect recorded FIRs within the selected reporting window and filters; density does not imply inherent regional danger.",
        "summary": {
            "total_firs": total_firs_matched,
            "total_firs_analyzed": total_firs_matched,
            "plotted_firs_count": len(plotted_incidents),
            "unmapped_locations": len(unmapped_records),
            "unlocated_firs_count": len(unmapped_records),
            "open_investigations": open_investigations,
            "high_density_regions": high_density_regions,
            "total_regions_mapped": len(regions_out),
            "total_cases_linked": len(all_matched_cases),
            "date_range": {"start": eff_start, "end": eff_end},
        },
        "filter_options": {
            "states": sorted(opt_states),
            "districts": sorted(opt_districts),
            "cities": sorted(opt_cities),
            "categories": sorted(opt_categories),
            "stations": sorted(opt_stations),
            "statuses": sorted(opt_statuses),
        },
        "regions": regions_out,
        "states": states_out,
        "districts": districts_out,
        "crime_points": plotted_incidents,
        "unmapped_records": unmapped_records,
        "unlocated_records": unmapped_records,
        "category_distribution": category_distribution,
        "investigation_status_distribution": investigation_status_distribution,
        "monthly_trends": dict(sorted(monthly_trends.items())),
    }
