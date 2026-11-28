"""
Geographic Information System (GIS) Normalization & Analytics Engine for CRIMEVERSE AI.
Supports hierarchical geocoding, multi-level precision, alias normalization,
and real database crime density mapping across Indian administrative boundaries.
"""

import re
from typing import Dict, Any, Optional, List, Tuple

# ---------------------------------------------------------------------------
# CANONICAL GEOGRAPHIC DATASET
# ---------------------------------------------------------------------------

# Major Indian Cities & Districts with verified coordinates
CITY_DISTRICT_DATABASE: Dict[str, Dict[str, Any]] = {
    # Tamil Nadu
    "coimbatore": {"canonical": "Coimbatore", "state": "Tamil Nadu", "type": "District / City", "lat": 11.0168, "lon": 76.9558},
    "chennai": {"canonical": "Chennai", "state": "Tamil Nadu", "type": "Metropolitan City", "lat": 13.0827, "lon": 80.2707},
    "madurai": {"canonical": "Madurai", "state": "Tamil Nadu", "type": "City / District", "lat": 9.9252, "lon": 78.1198},
    "salem": {"canonical": "Salem", "state": "Tamil Nadu", "type": "City / District", "lat": 11.6643, "lon": 78.1460},
    "tiruppur": {"canonical": "Tiruppur", "state": "Tamil Nadu", "type": "City / District", "lat": 11.1085, "lon": 77.3411},
    "trichy": {"canonical": "Tiruchirappalli", "state": "Tamil Nadu", "type": "City / District", "lat": 10.7905, "lon": 78.7047},
    "tiruchirappalli": {"canonical": "Tiruchirappalli", "state": "Tamil Nadu", "type": "City / District", "lat": 10.7905, "lon": 78.7047},
    "tirunelveli": {"canonical": "Tirunelveli", "state": "Tamil Nadu", "type": "City / District", "lat": 8.7139, "lon": 77.7567},
    "erode": {"canonical": "Erode", "state": "Tamil Nadu", "type": "City / District", "lat": 11.3410, "lon": 77.7172},
    "vellore": {"canonical": "Vellore", "state": "Tamil Nadu", "type": "City / District", "lat": 12.9165, "lon": 79.1325},

    # Karnataka
    "bengaluru": {"canonical": "Bengaluru", "state": "Karnataka", "type": "State Capital", "lat": 12.9716, "lon": 77.5946},
    "bangalore": {"canonical": "Bengaluru", "state": "Karnataka", "type": "State Capital", "lat": 12.9716, "lon": 77.5946},
    "mysuru": {"canonical": "Mysuru", "state": "Karnataka", "type": "City / District", "lat": 12.2958, "lon": 76.6394},
    "mysore": {"canonical": "Mysuru", "state": "Karnataka", "type": "City / District", "lat": 12.2958, "lon": 76.6394},
    "mangaluru": {"canonical": "Mangaluru", "state": "Karnataka", "type": "Port City", "lat": 12.9141, "lon": 74.8560},
    "mangalore": {"canonical": "Mangaluru", "state": "Karnataka", "type": "Port City", "lat": 12.9141, "lon": 74.8560},
    "hubballi": {"canonical": "Hubballi-Dharwad", "state": "Karnataka", "type": "City / District", "lat": 15.3647, "lon": 75.1240},
    "belagavi": {"canonical": "Belagavi", "state": "Karnataka", "type": "City / District", "lat": 15.8497, "lon": 74.4977},

    # Maharashtra
    "mumbai": {"canonical": "Mumbai", "state": "Maharashtra", "type": "Financial Capital", "lat": 19.0760, "lon": 72.8777},
    "bombay": {"canonical": "Mumbai", "state": "Maharashtra", "type": "Financial Capital", "lat": 19.0760, "lon": 72.8777},
    "pune": {"canonical": "Pune", "state": "Maharashtra", "type": "Metropolitan City", "lat": 18.5204, "lon": 73.8567},
    "nagpur": {"canonical": "Nagpur", "state": "Maharashtra", "type": "Winter Capital", "lat": 21.1458, "lon": 79.0882},
    "thane": {"canonical": "Thane", "state": "Maharashtra", "type": "City / District", "lat": 19.2183, "lon": 72.9781},
    "nashik": {"canonical": "Nashik", "state": "Maharashtra", "type": "City / District", "lat": 19.9975, "lon": 73.7898},
    "aurangabad": {"canonical": "Chhatrapati Sambhajinagar", "state": "Maharashtra", "type": "City / District", "lat": 19.8762, "lon": 75.3433},

    # Delhi NCT
    "delhi": {"canonical": "National Capital Territory of Delhi", "state": "Delhi", "type": "NCT", "lat": 28.7041, "lon": 77.1025},
    "new delhi": {"canonical": "New Delhi", "state": "Delhi", "type": "National Capital", "lat": 28.6139, "lon": 77.2090},
    "central delhi": {"canonical": "Central Delhi", "state": "Delhi", "type": "District", "lat": 28.6453, "lon": 77.2128},
    "south delhi": {"canonical": "South Delhi", "state": "Delhi", "type": "District", "lat": 28.5355, "lon": 77.2088},

    # Telangana & Andhra Pradesh
    "hyderabad": {"canonical": "Hyderabad", "state": "Telangana", "type": "State Capital", "lat": 17.3850, "lon": 78.4867},
    "visakhapatnam": {"canonical": "Visakhapatnam", "state": "Andhra Pradesh", "type": "Executive Capital", "lat": 17.6868, "lon": 83.2185},
    "vijayawada": {"canonical": "Vijayawada", "state": "Andhra Pradesh", "type": "City / District", "lat": 16.5062, "lon": 80.6480},
    "warangal": {"canonical": "Warangal", "state": "Telangana", "type": "City / District", "lat": 17.9689, "lon": 79.5941},

    # West Bengal
    "kolkata": {"canonical": "Kolkata", "state": "West Bengal", "type": "State Capital", "lat": 22.5726, "lon": 88.3639},
    "calcutta": {"canonical": "Kolkata", "state": "West Bengal", "type": "State Capital", "lat": 22.5726, "lon": 88.3639},
    "howrah": {"canonical": "Howrah", "state": "West Bengal", "type": "City / District", "lat": 22.5958, "lon": 88.2636},

    # Gujarat
    "ahmedabad": {"canonical": "Ahmedabad", "state": "Gujarat", "type": "Metropolitan City", "lat": 23.0225, "lon": 72.5714},
    "surat": {"canonical": "Surat", "state": "Gujarat", "type": "City / District", "lat": 21.1702, "lon": 72.8311},
    "vadodara": {"canonical": "Vadodara", "state": "Gujarat", "type": "City / District", "lat": 22.3072, "lon": 73.1812},
    "rajkot": {"canonical": "Rajkot", "state": "Gujarat", "type": "City / District", "lat": 22.3039, "lon": 70.8022},
    "gandhinagar": {"canonical": "Gandhinagar", "state": "Gujarat", "type": "State Capital", "lat": 23.2156, "lon": 72.6369},

    # Rajasthan
    "jaipur": {"canonical": "Jaipur", "state": "Rajasthan", "type": "State Capital", "lat": 26.9124, "lon": 75.7873},
    "jodhpur": {"canonical": "Jodhpur", "state": "Rajasthan", "type": "City / District", "lat": 26.2389, "lon": 73.0243},
    "udaipur": {"canonical": "Udaipur", "state": "Rajasthan", "type": "City / District", "lat": 24.5854, "lon": 73.7125},

    # Uttar Pradesh
    "lucknow": {"canonical": "Lucknow", "state": "Uttar Pradesh", "type": "State Capital", "lat": 26.8467, "lon": 80.9462},
    "kanpur": {"canonical": "Kanpur", "state": "Uttar Pradesh", "type": "Industrial City", "lat": 26.4499, "lon": 80.3319},
    "varanasi": {"canonical": "Varanasi", "state": "Uttar Pradesh", "type": "City / District", "lat": 25.3176, "lon": 82.9739},
    "agra": {"canonical": "Agra", "state": "Uttar Pradesh", "type": "City / District", "lat": 27.1767, "lon": 78.0081},
    "noida": {"canonical": "Noida", "state": "Uttar Pradesh", "type": "City / District", "lat": 28.5355, "lon": 77.3910},

    # Kerala
    "kochi": {"canonical": "Kochi", "state": "Kerala", "type": "Commercial City", "lat": 9.9312, "lon": 76.2673},
    "cochin": {"canonical": "Kochi", "state": "Kerala", "type": "Commercial City", "lat": 9.9312, "lon": 76.2673},
    "thiruvananthapuram": {"canonical": "Thiruvananthapuram", "state": "Kerala", "type": "State Capital", "lat": 8.5241, "lon": 76.9366},
    "trivandrum": {"canonical": "Thiruvananthapuram", "state": "Kerala", "type": "State Capital", "lat": 8.5241, "lon": 76.9366},
    "kozhikode": {"canonical": "Kozhikode", "state": "Kerala", "type": "City / District", "lat": 11.2588, "lon": 75.7804},

    # Other States & Capitals
    "chandigarh": {"canonical": "Chandigarh", "state": "Chandigarh", "type": "Union Territory Capital", "lat": 30.7333, "lon": 76.7794},
    "patna": {"canonical": "Patna", "state": "Bihar", "type": "State Capital", "lat": 25.5941, "lon": 85.1376},
    "bhopal": {"canonical": "Bhopal", "state": "Madhya Pradesh", "type": "State Capital", "lat": 23.2599, "lon": 77.4126},
    "indore": {"canonical": "Indore", "state": "Madhya Pradesh", "type": "Commercial City", "lat": 22.7196, "lon": 75.8577},
    "bhubaneswar": {"canonical": "Bhubaneswar", "state": "Odisha", "type": "State Capital", "lat": 20.2961, "lon": 85.8245},
    "guwahati": {"canonical": "Guwahati", "state": "Assam", "type": "Major Gateway City", "lat": 26.1445, "lon": 91.7362},
    "ranchi": {"canonical": "Ranchi", "state": "Jharkhand", "type": "State Capital", "lat": 23.3441, "lon": 85.3096},
    "raipur": {"canonical": "Raipur", "state": "Chhattisgarh", "type": "State Capital", "lat": 21.2514, "lon": 81.6296},
    "dehradun": {"canonical": "Dehradun", "state": "Uttarakhand", "type": "State Capital", "lat": 30.3165, "lon": 78.0322},
    "shimla": {"canonical": "Shimla", "state": "Himachal Pradesh", "type": "State Capital", "lat": 31.1048, "lon": 77.1734},
    "srinagar": {"canonical": "Srinagar", "state": "Jammu and Kashmir", "type": "Summer Capital", "lat": 34.0837, "lon": 74.7973},
    "jammu": {"canonical": "Jammu", "state": "Jammu and Kashmir", "type": "Winter Capital", "lat": 32.7266, "lon": 74.8570},
    "panaji": {"canonical": "Panaji", "state": "Goa", "type": "State Capital", "lat": 15.4909, "lon": 73.8278},
    "goa": {"canonical": "Goa", "state": "Goa", "type": "State", "lat": 15.2993, "lon": 74.1240},
    "puducherry": {"canonical": "Puducherry", "state": "Puducherry", "type": "UT Capital", "lat": 11.9416, "lon": 79.8083},
    "pondicherry": {"canonical": "Puducherry", "state": "Puducherry", "type": "UT Capital", "lat": 11.9416, "lon": 79.8083}
}

# Locality level definitions
LOCALITY_DATABASE: Dict[str, Dict[str, Any]] = {
    # Coimbatore Localities
    "rs puram": {"canonical": "R.S. Puram, Coimbatore", "city": "Coimbatore", "state": "Tamil Nadu", "lat": 11.0089, "lon": 76.9507},
    "r.s. puram": {"canonical": "R.S. Puram, Coimbatore", "city": "Coimbatore", "state": "Tamil Nadu", "lat": 11.0089, "lon": 76.9507},
    "gandhipuram": {"canonical": "Gandhipuram, Coimbatore", "city": "Coimbatore", "state": "Tamil Nadu", "lat": 11.0183, "lon": 76.9644},
    "peelamedu": {"canonical": "Peelamedu, Coimbatore", "city": "Coimbatore", "state": "Tamil Nadu", "lat": 11.0289, "lon": 77.0069},
    "saibaba colony": {"canonical": "Saibaba Colony, Coimbatore", "city": "Coimbatore", "state": "Tamil Nadu", "lat": 11.0264, "lon": 76.9427},
    "singanallur": {"canonical": "Singanallur, Coimbatore", "city": "Coimbatore", "state": "Tamil Nadu", "lat": 10.9996, "lon": 77.0266},
    "saravanampatti": {"canonical": "Saravanampatti, Coimbatore", "city": "Coimbatore", "state": "Tamil Nadu", "lat": 11.0805, "lon": 76.9959},

    # Bengaluru Localities
    "whitefield": {"canonical": "Whitefield, Bengaluru", "city": "Bengaluru", "state": "Karnataka", "lat": 12.9698, "lon": 77.7500},
    "koramangala": {"canonical": "Koramangala, Bengaluru", "city": "Bengaluru", "state": "Karnataka", "lat": 12.9352, "lon": 77.6245},
    "indiranagar": {"canonical": "Indiranagar, Bengaluru", "city": "Bengaluru", "state": "Karnataka", "lat": 12.9719, "lon": 77.6412},
    "jayanagar": {"canonical": "Jayanagar, Bengaluru", "city": "Bengaluru", "state": "Karnataka", "lat": 12.9308, "lon": 77.5838},
    "electronic city": {"canonical": "Electronic City, Bengaluru", "city": "Bengaluru", "state": "Karnataka", "lat": 12.8452, "lon": 77.6602},

    # Mumbai Localities
    "andheri": {"canonical": "Andheri, Mumbai", "city": "Mumbai", "state": "Maharashtra", "lat": 19.1136, "lon": 72.8697},
    "andheri west": {"canonical": "Andheri West, Mumbai", "city": "Mumbai", "state": "Maharashtra", "lat": 19.1364, "lon": 72.8296},
    "bandra": {"canonical": "Bandra, Mumbai", "city": "Mumbai", "state": "Maharashtra", "lat": 19.0596, "lon": 72.8295},
    "colaba": {"canonical": "Colaba, Mumbai", "city": "Mumbai", "state": "Maharashtra", "lat": 18.9067, "lon": 72.8147},

    # Delhi Localities
    "connaught place": {"canonical": "Connaught Place, New Delhi", "city": "New Delhi", "state": "Delhi", "lat": 28.6315, "lon": 77.2167},
    "hauz khas": {"canonical": "Hauz Khas, New Delhi", "city": "New Delhi", "state": "Delhi", "lat": 28.5494, "lon": 77.2001},
    "karol bagh": {"canonical": "Karol Bagh, New Delhi", "city": "New Delhi", "state": "Delhi", "lat": 28.6517, "lon": 77.1906},

    # Chennai Localities
    "t nagar": {"canonical": "T. Nagar, Chennai", "city": "Chennai", "state": "Tamil Nadu", "lat": 13.0418, "lon": 80.2341},
    "adyar": {"canonical": "Adyar, Chennai", "city": "Chennai", "state": "Tamil Nadu", "lat": 13.0012, "lon": 80.2565},
    "anna nagar": {"canonical": "Anna Nagar, Chennai", "city": "Chennai", "state": "Tamil Nadu", "lat": 13.0850, "lon": 80.2101}
}

# State Centroids for explicit fallback
STATE_CENTROIDS: Dict[str, Dict[str, Any]] = {
    "tamil nadu": {"canonical": "Tamil Nadu", "lat": 11.1271, "lon": 78.6569},
    "karnataka": {"canonical": "Karnataka", "lat": 15.3173, "lon": 75.7139},
    "maharashtra": {"canonical": "Maharashtra", "lat": 19.7515, "lon": 75.7139},
    "delhi": {"canonical": "National Capital Territory of Delhi", "lat": 28.7041, "lon": 77.1025},
    "kerala": {"canonical": "Kerala", "lat": 10.8505, "lon": 76.2711},
    "telangana": {"canonical": "Telangana", "lat": 18.1124, "lon": 79.0193},
    "andhra pradesh": {"canonical": "Andhra Pradesh", "lat": 15.9129, "lon": 79.7400},
    "uttar pradesh": {"canonical": "Uttar Pradesh", "lat": 26.8467, "lon": 80.9462},
    "west bengal": {"canonical": "West Bengal", "lat": 22.9868, "lon": 87.8550},
    "gujarat": {"canonical": "Gujarat", "lat": 22.2587, "lon": 71.1924},
    "rajasthan": {"canonical": "Rajasthan", "lat": 27.0238, "lon": 74.2179},
    "punjab": {"canonical": "Punjab", "lat": 31.1471, "lon": 75.3412},
    "haryana": {"canonical": "Haryana", "lat": 29.0588, "lon": 76.0856},
    "bihar": {"canonical": "Bihar", "lat": 25.0961, "lon": 85.3131},
    "madhya pradesh": {"canonical": "Madhya Pradesh", "lat": 22.9734, "lon": 78.6569},
    "odisha": {"canonical": "Odisha", "lat": 20.9517, "lon": 85.0985},
    "assam": {"canonical": "Assam", "lat": 26.2006, "lon": 92.9376},
    "jharkhand": {"canonical": "Jharkhand", "lat": 23.6102, "lon": 85.2799},
    "chhattisgarh": {"canonical": "Chhattisgarh", "lat": 21.2787, "lon": 81.8661},
    "uttarakhand": {"canonical": "Uttarakhand", "lat": 30.0668, "lon": 79.0193},
    "himachal pradesh": {"canonical": "Himachal Pradesh", "lat": 31.1048, "lon": 77.1734},
    "goa": {"canonical": "Goa", "lat": 15.2993, "lon": 74.1240},
    "jammu and kashmir": {"canonical": "Jammu and Kashmir", "lat": 33.7782, "lon": 76.5762},
    "ladakh": {"canonical": "Ladakh", "lat": 34.1526, "lon": 77.5771},
    "puducherry": {"canonical": "Puducherry", "lat": 11.9416, "lon": 79.8083},
    "chandigarh": {"canonical": "Chandigarh", "lat": 30.7333, "lon": 76.7794}
}


def normalize_location_string(raw_query: Optional[str]) -> Tuple[str, Optional[Dict[str, Any]]]:
    """
    Normalizes a geographic query, matching aliases and resolving verified coordinates.
    Returns: (normalized_name, metadata_or_none)
    """
    if not raw_query:
        return ("Unknown Location", None)

    clean = raw_query.strip().lower()
    clean = re.sub(r'[\r\n\t]+', ' ', clean)
    clean = re.sub(r'\s+', ' ', clean)

    # 1. Check Locality match
    if clean in LOCALITY_DATABASE:
        loc = LOCALITY_DATABASE[clean]
        return (loc["canonical"], {
            "name": loc["canonical"],
            "state": loc["state"],
            "city": loc["city"],
            "type": "Locality",
            "precision": "Locality",
            "lat": loc["lat"],
            "lon": loc["lon"],
            "is_fallback": False
        })

    for l_key, loc in LOCALITY_DATABASE.items():
        if l_key in clean or clean in l_key:
            return (loc["canonical"], {
                "name": loc["canonical"],
                "state": loc["state"],
                "city": loc["city"],
                "type": "Locality",
                "precision": "Locality",
                "lat": loc["lat"],
                "lon": loc["lon"],
                "is_fallback": False
            })

    # 2. Check City / District match
    if clean in CITY_DISTRICT_DATABASE:
        city = CITY_DISTRICT_DATABASE[clean]
        return (f"{city['canonical']}, {city['state']}", {
            "name": city["canonical"],
            "state": city["state"],
            "type": city["type"],
            "precision": "City",
            "lat": city["lat"],
            "lon": city["lon"],
            "is_fallback": False
        })

    # Check substring or comma-separated components (e.g. "RS Puram, Coimbatore")
    parts = [p.strip() for p in clean.split(",") if p.strip()]
    for p in parts:
        if p in CITY_DISTRICT_DATABASE:
            city = CITY_DISTRICT_DATABASE[p]
            return (f"{city['canonical']}, {city['state']}", {
                "name": city["canonical"],
                "state": city["state"],
                "type": city["type"],
                "precision": "City",
                "lat": city["lat"],
                "lon": city["lon"],
                "is_fallback": False
            })

    # 3. Check State-level Centroid (explicit fallback)
    if clean in STATE_CENTROIDS:
        st = STATE_CENTROIDS[clean]
        return (st["canonical"], {
            "name": st["canonical"],
            "state": st["canonical"],
            "type": "State Centroid",
            "precision": "State (Centroid Fallback)",
            "lat": st["lat"],
            "lon": st["lon"],
            "is_fallback": True
        })

    for s_key, st in STATE_CENTROIDS.items():
        if s_key in clean:
            return (st["canonical"], {
                "name": st["canonical"],
                "state": st["canonical"],
                "type": "State Centroid",
                "precision": "State (Centroid Fallback)",
                "lat": st["lat"],
                "lon": st["lon"],
                "is_fallback": True
            })

    # 4. Unknown: Never invent coordinates
    return (raw_query.title(), {
        "name": raw_query.title(),
        "state": "Unknown",
        "type": "Unresolved Location",
        "precision": "Unknown",
        "lat": None,
        "lon": None,
        "is_fallback": False
    })


def resolve_fir_location(fir_record: Any) -> Dict[str, Any]:
    """
    Applies strict priority order:
    1. Incident location coordinates
    2. Police station district
    3. State fallback
    4. Unknown (strictly unplotted)
    """
    raw_loc = getattr(fir_record, "incident_location", None) or getattr(fir_record, "district", None) or getattr(fir_record, "station", None)
    canon_name, meta = normalize_location_string(raw_loc)
    
    if not meta or meta["lat"] is None:
        return {
            "location_name": canon_name,
            "precision": "Unknown",
            "lat": None,
            "lon": None,
            "is_plottable": False,
            "source_field": "incident_location" if getattr(fir_record, "incident_location", None) else "district"
        }

    return {
        "location_name": canon_name,
        "state": meta["state"],
        "precision": meta["precision"],
        "lat": meta["lat"],
        "lon": meta["lon"],
        "is_plottable": True,
        "is_fallback": meta["is_fallback"],
        "source_field": "incident_location" if getattr(fir_record, "incident_location", None) else "district"
    }


def compute_gis_crime_analytics(db, filters: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
    """
    Calculates crime density, crime points, and region summaries strictly from actual database FIRs and Cases.
    """
    try:
        import models
    except ImportError:
        from backend import models

    filters = filters or {}
    category_filter = filters.get("category")
    status_filter = filters.get("status")
    station_filter = filters.get("station")

    all_firs = db.query(models.FIR).all()
    all_cases = db.query(models.Case).all()

    # Apply filters
    filtered_firs = []
    for f in all_firs:
        if category_filter and category_filter != "All" and f.category != category_filter:
            continue
        if status_filter and status_filter != "All" and f.status != status_filter:
            continue
        if station_filter and station_filter != "All" and f.station != station_filter:
            continue
        filtered_firs.append(f)

    # Crime points & region aggregates
    plotted_points = []
    unlocated_firs = []
    region_map: Dict[str, Dict[str, Any]] = {}
    category_distribution: Dict[str, int] = {}
    monthly_trends: Dict[str, int] = {}

    for f in filtered_firs:
        loc_res = resolve_fir_location(f)
        cat = f.category or "Other"
        category_distribution[cat] = category_distribution.get(cat, 0) + 1

        fdate = f.filed_date or f.occurrence_date or "2026-11"
        month_key = fdate[:7]
        monthly_trends[month_key] = monthly_trends.get(month_key, 0) + 1

        if not loc_res["is_plottable"]:
            unlocated_firs.append({
                "fir_id": f.id,
                "fir_number": f.fir_number,
                "category": f.category,
                "station": f.station,
                "raw_location": f.incident_location or f.district
            })
            continue

        point_id = f"pt_{f.id}"
        pt = {
            "id": point_id,
            "fir_id": f.id,
            "fir_number": f.fir_number or f.id,
            "case_id": f.case_id,
            "category": f.category,
            "status": f.status,
            "station": f.station,
            "location_name": loc_res["location_name"],
            "precision": loc_res["precision"],
            "lat": loc_res["lat"],
            "lon": loc_res["lon"],
            "is_fallback": loc_res["is_fallback"],
            "incident_date": f.occurrence_date or f.filed_date,
            "filed_date": f.filed_date
        }
        plotted_points.append(pt)

        # Region grouping
        r_name = loc_res["location_name"]
        if r_name not in region_map:
            region_map[r_name] = {
                "region_id": r_name.lower().replace(" ", "_").replace(",", ""),
                "region_name": r_name,
                "state": loc_res.get("state", "India"),
                "precision": loc_res["precision"],
                "lat": loc_res["lat"],
                "lon": loc_res["lon"],
                "fir_count": 0,
                "case_count": 0,
                "categories": {},
                "fir_ids": [],
                "case_ids": set(),
                "stations": set()
            }
        
        rm = region_map[r_name]
        rm["fir_count"] += 1
        rm["fir_ids"].append(f.id)
        if f.station:
            rm["stations"].add(f.station)
        if f.case_id:
            rm["case_ids"].add(f.case_id)
        rm["categories"][cat] = rm["categories"].get(cat, 0) + 1

    # Finalize regions
    region_list = []
    for rm in region_map.values():
        rm["case_count"] = len(rm["case_ids"])
        rm["case_ids"] = list(rm["case_ids"])
        rm["stations"] = list(rm["stations"])
        region_list.append(rm)

    region_list.sort(key=lambda r: r["fir_count"], reverse=True)

    return {
        "status": "success",
        "summary": {
            "total_firs_analyzed": len(filtered_firs),
            "plotted_firs_count": len(plotted_points),
            "unlocated_firs_count": len(unlocated_firs),
            "total_regions_mapped": len(region_list),
            "total_cases_linked": sum(r["case_count"] for r in region_list)
        },
        "regions": region_list,
        "crime_points": plotted_points,
        "unlocated_records": unlocated_firs,
        "category_distribution": category_distribution,
        "monthly_trends": dict(sorted(monthly_trends.items()))
    }
