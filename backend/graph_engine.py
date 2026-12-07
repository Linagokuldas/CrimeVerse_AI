"""
Automatic Relationship Graph & Investigation Timeline Engine for CrimeVerse AI.
Derives nodes, edges, timeline events, and candidate document extractions
across FIRs, Cases, People, Evidence, and attached records.
"""

import re
import json
import uuid
import base64
import zlib
from datetime import datetime
from typing import List, Dict, Any, Optional, Set, Tuple
import networkx as nx

# ---------------------------------------------------------------------------
# ENTITY EXTRACTION PIPELINE
# ---------------------------------------------------------------------------

PHONE_REGEX = re.compile(r'(?:\+91[\s-]?)?[6-9]\d{9}\b')
EMAIL_REGEX = re.compile(r'\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b')
VEHICLE_REGEX = re.compile(r'\b(?:[A-Z]{2}[-\s]?[0-9]{1,2}[-\s]?[A-Z]{1,3}[-\s]?[0-9]{4})\b')
BANK_ACC_REGEX = re.compile(r'\b(?:A/C|Account|Acc|AC|a/c)[\s#:]*([0-9]{9,18})\b', re.IGNORECASE)
IFSC_REGEX = re.compile(r'\b([A-Z]{4}0[A-Z0-9]{6})\b')
DATE_ISO_REGEX = re.compile(r'\b\d{4}-\d{2}-\d{2}\b')
DATE_DMY_REGEX = re.compile(r'\b\d{1,2}[/-]\d{1,2}[/-]\d{2,4}\b')
FIR_REF_REGEX = re.compile(r'\b(?:FIR[/-][0-9A-Za-z/-]+|fir_[a-z0-9]+)\b', re.IGNORECASE)
CASE_REF_REGEX = re.compile(r'\b(?:CASE[/-][0-9A-Za-z/-]+|case_[a-z0-9]+)\b', re.IGNORECASE)

TITLE_NAME_REGEX = re.compile(r'\b(?:Mr\.|Ms\.|Mrs\.|Smt\.|Shri|Dr\.|Inspector|SI|Constable|Accused|Witness|Victim|Suspect)[\s:]+([A-Z][a-z]+(?:\s+[A-Z][a-z]+){1,3})\b')

def extract_text_from_file_data(file_data: Optional[str], file_mime: Optional[str], filename: Optional[str]) -> str:
    """Safely decode text from data URLs, base64 payloads, or raw text."""
    if not file_data:
        return ""
    
    raw_content = ""
    try:
        if file_data.startswith("data:"):
            # Format: data:<mime>;base64,<payload>
            parts = file_data.split(",", 1)
            if len(parts) == 2:
                b64_payload = parts[1]
                decoded_bytes = base64.b64decode(b64_payload)
                
                # Check for PDF magic bytes %PDF-
                if decoded_bytes.startswith(b'%PDF'):
                    raw_content = extract_text_from_pdf_bytes(decoded_bytes)
                else:
                    # Attempt utf-8 decode
                    try:
                        raw_content = decoded_bytes.decode('utf-8', errors='ignore')
                    except Exception:
                        raw_content = str(decoded_bytes[:2000])
        else:
            raw_content = file_data
    except Exception as e:
        raw_content = f"Error decoding file: {str(e)}"
    
    return raw_content

def extract_text_from_pdf_bytes(pdf_bytes: bytes) -> str:
    """Pure-Python stream and text block extractor for PDF documents without external deps."""
    extracted_text = []
    
    # 1. Look for uncompressed text blocks: BT ... ET
    bt_blocks = re.findall(b'BT(.*?)ET', pdf_bytes, re.DOTALL)
    for block in bt_blocks:
        # Extract text in parentheses (text) Tj or [(text)] TJ
        strings = re.findall(rb'\((.*?)\)\s*Tj', block)
        for s in strings:
            try:
                extracted_text.append(s.decode('utf-8', errors='ignore'))
            except Exception:
                pass
                
    # 2. Look for flate-compressed streams
    streams = re.findall(rb'stream[\r\n]+(.*?)[\r\n]+endstream', pdf_bytes, re.DOTALL)
    for st in streams:
        try:
            decompressed = zlib.decompress(st)
            strings = re.findall(rb'\((.*?)\)\s*Tj', decompressed)
            for s in strings:
                extracted_text.append(s.decode('utf-8', errors='ignore'))
        except Exception:
            continue
            
    if extracted_text:
        return " ".join(extracted_text)
    return pdf_bytes[:4000].decode('utf-8', errors='ignore')

def extract_entities_from_text(text: str, document_name: str = "Document") -> List[Dict[str, Any]]:
    """Scan unstructured text and extract candidate investigative entities with context and confidence."""
    if not text or len(text.strip()) < 3:
        return []
        
    candidates = []
    seen_values = set()
    
    # Phones
    for m in PHONE_REGEX.finditer(text):
        val = m.group(0).strip()
        if val not in seen_values:
            seen_values.add(val)
            start = max(0, m.start() - 40)
            end = min(len(text), m.end() + 40)
            candidates.append({
                "entity_type": "Phone Number",
                "entity_value": val,
                "context_text": text[start:end].replace("\n", " ").strip(),
                "char_start": m.start(),
                "char_end": m.end(),
                "confidence": 0.90,
                "review_status": "Candidate / Unreviewed",
                "document_name": document_name
            })
            
    # Emails
    for m in EMAIL_REGEX.finditer(text):
        val = m.group(0).strip()
        if val not in seen_values:
            seen_values.add(val)
            start = max(0, m.start() - 40)
            end = min(len(text), m.end() + 40)
            candidates.append({
                "entity_type": "Email",
                "entity_value": val,
                "context_text": text[start:end].replace("\n", " ").strip(),
                "char_start": m.start(),
                "char_end": m.end(),
                "confidence": 0.95,
                "review_status": "Candidate / Unreviewed",
                "document_name": document_name
            })

    # Vehicles
    for m in VEHICLE_REGEX.finditer(text):
        val = m.group(0).strip()
        if val not in seen_values and any(char.isdigit() for char in val):
            seen_values.add(val)
            start = max(0, m.start() - 40)
            end = min(len(text), m.end() + 40)
            candidates.append({
                "entity_type": "Vehicle Plate",
                "entity_value": val,
                "context_text": text[start:end].replace("\n", " ").strip(),
                "char_start": m.start(),
                "char_end": m.end(),
                "confidence": 0.88,
                "review_status": "Candidate / Unreviewed",
                "document_name": document_name
            })

    # Bank Accounts
    for m in BANK_ACC_REGEX.finditer(text):
        val = m.group(1).strip()
        if val not in seen_values:
            seen_values.add(val)
            start = max(0, m.start() - 40)
            end = min(len(text), m.end() + 40)
            candidates.append({
                "entity_type": "Bank Account",
                "entity_value": f"A/C {val}",
                "context_text": text[start:end].replace("\n", " ").strip(),
                "char_start": m.start(),
                "char_end": m.end(),
                "confidence": 0.85,
                "review_status": "Candidate / Unreviewed",
                "document_name": document_name
            })

    # Named Persons (with honorifics/roles)
    for m in TITLE_NAME_REGEX.finditer(text):
        val = m.group(1).strip()
        if val not in seen_values and len(val.split()) >= 2:
            seen_values.add(val)
            start = max(0, m.start() - 40)
            end = min(len(text), m.end() + 40)
            candidates.append({
                "entity_type": "Person Name",
                "entity_value": val,
                "context_text": text[start:end].replace("\n", " ").strip(),
                "char_start": m.start(),
                "char_end": m.end(),
                "confidence": 0.82,
                "review_status": "Candidate / Unreviewed",
                "document_name": document_name
            })

    # FIR References
    for m in FIR_REF_REGEX.finditer(text):
        val = m.group(0).strip()
        if val not in seen_values:
            seen_values.add(val)
            start = max(0, m.start() - 40)
            end = min(len(text), m.end() + 40)
            candidates.append({
                "entity_type": "FIR Reference",
                "entity_value": val,
                "context_text": text[start:end].replace("\n", " ").strip(),
                "char_start": m.start(),
                "char_end": m.end(),
                "confidence": 0.95,
                "review_status": "Candidate / Unreviewed",
                "document_name": document_name
            })

    # Case References
    for m in CASE_REF_REGEX.finditer(text):
        val = m.group(0).strip()
        if val not in seen_values:
            seen_values.add(val)
            start = max(0, m.start() - 40)
            end = min(len(text), m.end() + 40)
            candidates.append({
                "entity_type": "Case Reference",
                "entity_value": val,
                "context_text": text[start:end].replace("\n", " ").strip(),
                "char_start": m.start(),
                "char_end": m.end(),
                "confidence": 0.95,
                "review_status": "Candidate / Unreviewed",
                "document_name": document_name
            })

    return candidates


# ---------------------------------------------------------------------------
# GRAPH & TIMELINE BUILDER
# ---------------------------------------------------------------------------

def generate_investigation_graph_and_timeline(
    db,
    selected_case_ids: Optional[List[str]] = None,
    selected_fir_ids: Optional[List[str]] = None,
    scope: str = "custom",
    filters: Optional[Dict[str, Any]] = None,
    current_user_station: Optional[str] = None
) -> Dict[str, Any]:
    """
    Core graph construction function.
    Collects records, derives verified and candidate links, constructs synchronized timeline,
    and returns full payload.
    """
    try:
        import models
    except ImportError:
        from backend import models

    selected_case_ids = list(selected_case_ids or [])
    selected_fir_ids = list(selected_fir_ids or [])
    filters = filters or {}

    # 1. Resolve Scope
    all_cases = db.query(models.Case).all()
    all_firs = db.query(models.FIR).all()
    all_persons = {p.id: p for p in db.query(models.Person).all()}
    all_evidence = db.query(models.Evidence).all()
    all_victims = db.query(models.VictimSupportRecord).all()
    all_witnesses = db.query(models.WitnessRecord).all()
    all_rels = db.query(models.Relationship).all()
    all_reports = db.query(models.IntelligenceReport).all()

    # Build bidirectional Case <-> FIR map (supports both Case.linked_fir_ids and FIR.case_id)
    case_to_firs: Dict[str, Set[str]] = {c.id: set(c.linked_fir_ids or []) for c in all_cases}
    fir_to_cases: Dict[str, Set[str]] = {}
    for c in all_cases:
        for fid in (c.linked_fir_ids or []):
            fir_to_cases.setdefault(fid, set()).add(c.id)
    for f in all_firs:
        if f.case_id:
            fir_to_cases.setdefault(f.id, set()).add(f.case_id)
            if f.case_id in case_to_firs:
                case_to_firs[f.case_id].add(f.id)

    person_filter_ids = set(filters.get("person_ids") or [])

    # Scope resolution:
    if scope == "all" or (not selected_case_ids and not selected_fir_ids and not person_filter_ids):
        target_cases = list(all_cases)
        target_firs = list(all_firs)
    else:
        case_set = set(selected_case_ids)
        fir_set = set(selected_fir_ids)

        # Include Cases & FIRs directly linked to selected individuals
        if person_filter_ids:
            for c in all_cases:
                if (
                    c.officer_id in person_filter_ids
                    or any(sid in person_filter_ids for sid in (c.suspect_ids or []))
                    or any(vid in person_filter_ids for vid in (c.victim_ids or []))
                    or any(wid in person_filter_ids for wid in (c.witness_ids or []))
                ):
                    case_set.add(c.id)
            for f in all_firs:
                if f.complainant_id in person_filter_ids or f.officer_id in person_filter_ids:
                    fir_set.add(f.id)
            for v in all_victims:
                if v.person_id in person_filter_ids:
                    if v.case_id: case_set.add(v.case_id)
                    if v.fir_id: fir_set.add(v.fir_id)
            for w in all_witnesses:
                if w.person_id in person_filter_ids:
                    if w.case_id: case_set.add(w.case_id)
                    if w.fir_id: fir_set.add(w.fir_id)
            for rep in all_reports:
                if rep.person_id in person_filter_ids:
                    if rep.case_id: case_set.add(rep.case_id)
                    if rep.fir_id: fir_set.add(rep.fir_id)

        # Cross-include FIRs linked to chosen cases
        for cid in list(case_set):
            for fid in case_to_firs.get(cid, set()):
                fir_set.add(fid)

        # Cross-include Cases linked to chosen FIRs
        for fid in list(fir_set):
            for cid in fir_to_cases.get(fid, set()):
                case_set.add(cid)

        target_cases = [c for c in all_cases if c.id in case_set]
        target_firs = [f for f in all_firs if f.id in fir_set]

    # Optional Station, Category, Status & Date Filters
    station_filter = filters.get("station")
    if station_filter and station_filter != "All":
        target_cases = [c for c in target_cases if c.station == station_filter]
        target_firs = [f for f in target_firs if f.station == station_filter]

    category_filter = filters.get("category")
    if category_filter and category_filter != "All":
        target_cases = [c for c in target_cases if c.category == category_filter]
        target_firs = [f for f in target_firs if f.category == category_filter]

    status_filter = filters.get("status")
    if status_filter and status_filter != "All":
        target_cases = [c for c in target_cases if c.status == status_filter]
        target_firs = [f for f in target_firs if (f.investigation_status == status_filter or f.status == status_filter)]

    start_date_filter = (filters.get("start_date") or "").strip()
    end_date_filter = (filters.get("end_date") or "").strip()
    if start_date_filter or end_date_filter:
        def _in_date_window(dt_val: Optional[str]) -> bool:
            if not dt_val:
                return True
            d_part = str(dt_val).strip()[:10]
            if start_date_filter and d_part < start_date_filter:
                return False
            if end_date_filter and d_part > end_date_filter:
                return False
            return True
        target_firs = [f for f in target_firs if _in_date_window(f.occurrence_date or f.filed_date)]
        target_cases = [c for c in target_cases if _in_date_window(c.incident_date or c.created_at)]

    target_case_ids = {c.id for c in target_cases}
    target_fir_ids = {f.id for f in target_firs}

    # 2. Collect Involved People, Evidence, and Locations
    nodes_map: Dict[str, Dict[str, Any]] = {}
    edges_list: List[Dict[str, Any]] = []
    timeline_events: List[Dict[str, Any]] = []
    sources_catalog: Dict[str, Dict[str, Any]] = {}
    edge_keys: Set[Tuple[str, str, str]] = set()

    def add_node(node_id: str, label: str, node_type: str, category: str, details: Dict[str, Any]):
        if node_id not in nodes_map:
            nodes_map[node_id] = {
                "id": node_id,
                "label": label,
                "type": node_type,
                "category": category,
                "details": details,
                "linked_case_ids": set(),
                "linked_fir_ids": set(),
                "degree": 0
            }

    def add_edge(
        src: str,
        tgt: str,
        rel_type: str,
        src_type: str,
        tgt_type: str,
        source_doc_type: str,
        source_id: str,
        source_title: str,
        source_excerpt: str = "",
        confidence: float = 1.0,
        verification_status: str = "Verified",
        is_cross: bool = False,
        relationship_tier: Optional[str] = None
    ):
        if not src or not tgt or src == tgt:
            return
        rel_type_filter = (filters.get("relationship_type") or "").strip()
        if rel_type_filter and rel_type_filter != "All":
            if rel_type_filter.lower() not in (rel_type or "").lower() and rel_type_filter.lower() != (relationship_tier or "").lower():
                return

        edge_key = (src, tgt, rel_type)
        rev_key = (tgt, src, rel_type)
        if edge_key in edge_keys or rev_key in edge_keys:
            return
        edge_keys.add(edge_key)

        eff_tier = relationship_tier
        if not eff_tier:
            if verification_status != "Verified":
                eff_tier = "AI-Extracted"
            elif any(k in (source_doc_type or "").lower() for k in ("witness", "statement", "report", "victim")):
                eff_tier = "Alleged"
            else:
                eff_tier = "Confirmed"

        edge_id = f"rel_{src}_{tgt}_{uuid.uuid4().hex[:6]}"
        edges_list.append({
            "id": edge_id,
            "source": src,
            "target": tgt,
            "source_type": src_type,
            "target_type": tgt_type,
            "relationship_type": rel_type,
            "relationship_tier": eff_tier,
            "source_document_type": source_doc_type,
            "source_id": source_id,
            "source_title": source_title,
            "source_excerpt": source_excerpt,
            "confidence": confidence,
            "verification_status": verification_status,
            "is_cross_case": is_cross,
            "created_at": datetime.utcnow().strftime("%Y-%m-%d %H:%M")
        })

        # Register in sources catalog
        sources_catalog[edge_id] = {
            "source_id": source_id,
            "source_type": source_doc_type,
            "source_title": source_title,
            "excerpt": source_excerpt,
            "confidence": confidence,
            "verification_status": verification_status,
            "relationship_tier": eff_tier,
        }

    # Add Case Nodes & Case Timeline Events
    for c in target_cases:
        add_node(
            node_id=c.id,
            label=f"{c.id}: {c.title[:24]}..." if len(c.title or "") > 24 else (c.title or c.id),
            node_type="Case",
            category=c.category or "General",
            details={
                "title": c.title,
                "status": c.status,
                "priority": c.priority,
                "station": c.station,
                "district": c.district,
                "officer_id": c.officer_id,
                "created_at": c.created_at,
                "description": c.description
            }
        )
        nodes_map[c.id]["linked_case_ids"].add(c.id)

        # Timeline Event: Case Opened
        if c.created_at:
            timeline_events.append({
                "id": f"evt_case_{c.id}",
                "title": f"Investigation Case Opened: {c.title or c.id}",
                "category": "Case Opened",
                "event_date": c.created_at[:10],
                "event_time": c.created_at[11:16] if len(c.created_at) > 15 else "09:00",
                "date_type": "Exact Case Creation Date",
                "description": f"Formal investigation registered under {c.priority or 'Standard'} priority at {c.station or 'Headquarters'}.",
                "related_case_id": c.id,
                "related_person_id": c.officer_id,
                "source_record": f"Case Record {c.id}",
                "verification_status": "Verified",
                "is_date_conflict": False
            })

        # Assigned Officer
        if c.officer_id and c.officer_id in all_persons:
            off = all_persons[c.officer_id]
            add_node(
                node_id=off.id,
                label=off.full_name,
                node_type="Person",
                category="Investigating Officer",
                details={"full_name": off.full_name, "station": off.station, "role": "Investigating Officer"}
            )
            nodes_map[off.id]["linked_case_ids"].add(c.id)
            add_edge(
                src=off.id,
                tgt=c.id,
                rel_type="Assigned Investigating Officer",
                src_type="Person",
                tgt_type="Case",
                source_doc_type="Case Assignment",
                source_id=c.id,
                source_title=f"Case {c.id} Docket"
            )

    # Add FIR Nodes & Timeline Events
    for f in target_firs:
        fir_label = f.fir_number or f.id
        add_node(
            node_id=f.id,
            label=fir_label,
            node_type="FIR",
            category=f.category or "Incident",
            details={
                "fir_number": f.fir_number,
                "category": f.category,
                "station": f.station,
                "district": f.district,
                "filed_date": f.filed_date,
                "occurrence_date": f.occurrence_date,
                "narrative": f.narrative,
                "case_id": f.case_id
            }
        )
        nodes_map[f.id]["linked_fir_ids"].add(f.id)
        linked_cases_for_fir = fir_to_cases.get(f.id, set()).intersection(target_case_ids)
        for cid in linked_cases_for_fir:
            nodes_map[f.id]["linked_case_ids"].add(cid)
            add_edge(
                src=f.id,
                tgt=cid,
                rel_type="FIR Opened into Investigation Case",
                src_type="FIR",
                tgt_type="Case",
                source_doc_type="Statutory Legal Linkage",
                source_id=f.id,
                source_title=f"FIR Registration {f.fir_number or f.id}",
                relationship_tier="Confirmed"
            )

        # Timeline Event: Incident Occurrence (Distinguished from filing date!)
        incident_dt = f.occurrence_date or f.filed_date
        if incident_dt:
            timeline_events.append({
                "id": f"evt_inc_{f.id}",
                "title": f"Crime Incident: {f.category} reported",
                "category": "Incident Occurrence",
                "event_date": incident_dt[:10],
                "event_time": incident_dt[11:16] if len(incident_dt) > 15 else "00:00",
                "date_type": "Incident Occurrence Date",
                "description": f"Incident occurred at {f.incident_location or f.district or 'jurisdiction'}. Narrative: {f.narrative[:150] if f.narrative else 'N/A'}...",
                "related_fir_id": f.id,
                "related_case_id": f.case_id,
                "source_record": f"FIR Record {f.fir_number or f.id}",
                "verification_status": "Verified",
                "is_date_conflict": False
            })

        # Timeline Event: FIR Registration
        if f.filed_date and f.filed_date != incident_dt:
            timeline_events.append({
                "id": f"evt_fir_{f.id}",
                "title": f"Statutory FIR Filed: {f.fir_number or f.id}",
                "category": "FIR Filed",
                "event_date": f.filed_date[:10],
                "event_time": f.filed_date[11:16] if len(f.filed_date) > 15 else "10:00",
                "date_type": "Filing Date",
                "description": f"FIR formally registered at {f.station or 'Police Station'} under category {f.category}.",
                "related_fir_id": f.id,
                "related_case_id": f.case_id,
                "source_record": f"FIR Record {f.fir_number or f.id}",
                "verification_status": "Verified",
                "is_date_conflict": False
            })

        # Complainant Link
        if f.complainant_id and f.complainant_id in all_persons:
            comp = all_persons[f.complainant_id]
            add_node(
                node_id=comp.id,
                label=comp.full_name,
                node_type="Person",
                category="Complainant",
                details={"full_name": comp.full_name, "phone": comp.phone, "station": comp.station}
            )
            nodes_map[comp.id]["linked_fir_ids"].add(f.id)
            if f.case_id:
                nodes_map[comp.id]["linked_case_ids"].add(f.case_id)
            add_edge(
                src=comp.id,
                tgt=f.id,
                rel_type="Complainant in FIR",
                src_type="Person",
                tgt_type="FIR",
                source_doc_type="FIR Record",
                source_id=f.id,
                source_title=f"FIR {f.fir_number or f.id}"
            )

        # Location Node
        loc_name = f.incident_location or f.district
        if loc_name:
            loc_id = f"loc_{loc_name.lower().replace(' ', '_')}"
            add_node(
                node_id=loc_id,
                label=loc_name,
                node_type="Location",
                category="Incident Location",
                details={"location_name": loc_name, "station": f.station, "district": f.district}
            )
            add_edge(
                src=f.id,
                tgt=loc_id,
                rel_type="Incident Location",
                src_type="FIR",
                tgt_type="Location",
                source_doc_type="FIR Crime Site",
                source_id=f.id,
                source_title=f"Incident site for FIR {f.fir_number or f.id}"
            )

    # 3. Associate Suspects, Victims, Witnesses with Cases
    for c in target_cases:
        # Suspects
        for sid in (c.suspect_ids or []):
            if sid in all_persons:
                p = all_persons[sid]
                add_node(
                    node_id=p.id,
                    label=p.full_name,
                    node_type="Person",
                    category=p.classification or "Suspect",
                    details={
                        "full_name": p.full_name,
                        "classification": p.classification or "Suspect",
                        "phone": p.phone,
                        "national_id": p.national_id,
                        "verification_status": p.verification_status
                    }
                )
                nodes_map[p.id]["linked_case_ids"].add(c.id)
                add_edge(
                    src=p.id,
                    tgt=c.id,
                    rel_type=f"{p.classification or 'Suspect'} in Case",
                    src_type="Person",
                    tgt_type="Case",
                    source_doc_type="Investigation Docket",
                    source_id=c.id,
                    source_title=f"Case {c.id} Chargesheet/Suspect Roll"
                )

        # Victims from Case victim_ids
        for vid in (c.victim_ids or []):
            if vid in all_persons:
                p = all_persons[vid]
                add_node(
                    node_id=p.id,
                    label=p.full_name,
                    node_type="Person",
                    category="Victim",
                    details={"full_name": p.full_name, "classification": "Victim", "phone": p.phone}
                )
                nodes_map[p.id]["linked_case_ids"].add(c.id)
                add_edge(
                    src=p.id,
                    tgt=c.id,
                    rel_type="Victim in Case",
                    src_type="Person",
                    tgt_type="Case",
                    source_doc_type="Investigation Docket",
                    source_id=c.id,
                    source_title=f"Case {c.id} Victim Register"
                )

        # Witnesses from Case witness_ids
        for wid in (c.witness_ids or []):
            if wid in all_persons:
                p = all_persons[wid]
                add_node(
                    node_id=p.id,
                    label=p.full_name,
                    node_type="Person",
                    category="Witness",
                    details={"full_name": p.full_name, "classification": "Witness", "phone": p.phone}
                )
                nodes_map[p.id]["linked_case_ids"].add(c.id)
                add_edge(
                    src=p.id,
                    tgt=c.id,
                    rel_type="Witness in Case",
                    src_type="Person",
                    tgt_type="Case",
                    source_doc_type="Witness Summons/Testimony",
                    source_id=c.id,
                    source_title=f"Case {c.id} Witness List"
                )

    # 4. Integrate Victim Support Records (Timeline & Referrals)
    for v in all_victims:
        if (v.case_id and v.case_id in target_case_ids) or (v.fir_id and v.fir_id in target_fir_ids):
            if v.person_id in all_persons:
                p = all_persons[v.person_id]
                add_node(
                    node_id=p.id,
                    label=p.full_name,
                    node_type="Person",
                    category="Victim",
                    details={"full_name": p.full_name, "classification": "Victim"}
                )
                if v.case_id:
                    nodes_map[p.id]["linked_case_ids"].add(v.case_id)
                    add_edge(
                        src=p.id,
                        tgt=v.case_id,
                        rel_type=f"Victim ({v.incident_role or 'Primary'})",
                        src_type="Person",
                        tgt_type="Case",
                        source_doc_type="Victim Support System",
                        source_id=v.id,
                        source_title=f"Victim Support Record {v.id}",
                        source_excerpt=v.victim_statement or v.impact_assessment or ""
                    )

                # Timeline Event: Victim Statement & Assessment (real dates only)
                stmt_dt = (v.follow_up_date or v.created_at or "")[:10]
                if stmt_dt:
                    timeline_events.append({
                        "id": f"evt_vs_{v.id}",
                        "title": f"Victim Statement & Support: {p.full_name}",
                        "category": "Victim Statement",
                        "event_date": stmt_dt,
                        "event_time": "",
                        "date_type": "Statement Recording Date",
                        "description": f"Role: {v.incident_role}. Impact Assessment: {v.impact_assessment or 'Documented'}. Referrals: Legal={v.legal_assistance}, Medical={v.medical_assistance}.",
                        "related_person_id": p.id,
                        "related_case_id": v.case_id,
                        "related_fir_id": v.fir_id,
                        "source_record": f"Victim Support File {v.id}",
                        "verification_status": "Verified",
                        "is_date_conflict": False
                    })

    # 5. Integrate Witness Records (Timeline, Versioning & Court Dates)
    for w in all_witnesses:
        if (w.case_id and w.case_id in target_case_ids) or (w.fir_id and w.fir_id in target_fir_ids):
            if w.person_id in all_persons:
                p = all_persons[w.person_id]
                add_node(
                    node_id=p.id,
                    label=p.full_name,
                    node_type="Person",
                    category="Witness",
                    details={"full_name": p.full_name, "classification": "Witness"}
                )
                if w.case_id:
                    nodes_map[p.id]["linked_case_ids"].add(w.case_id)
                    add_edge(
                        src=p.id,
                        tgt=w.case_id,
                        rel_type=f"Witness ({w.witness_type or 'Eyewitness'})",
                        src_type="Person",
                        tgt_type="Case",
                        source_doc_type="Witness Recording System",
                        source_id=w.id,
                        source_title=f"Witness Record {w.id}",
                        source_excerpt=w.statement_text or ""
                    )

                # Timeline Event: Witness Statement (real dates only)
                stmt_dt = (w.statement_date or w.created_at or "")[:10]
                if stmt_dt:
                    timeline_events.append({
                        "id": f"evt_wit_{w.id}",
                        "title": f"Witness Testimony Recorded: {p.full_name}",
                        "category": "Witness Statement",
                        "event_date": stmt_dt,
                        "event_time": "",
                        "date_type": "Deposition Date",
                        "description": f"Type: {w.witness_type}. Ref: {w.statement_reference or 'N/A'}. Recorded by: {w.recording_officer or 'IO'}. Testimony excerpt: {w.statement_text[:120] if w.statement_text else 'N/A'}...",
                        "related_person_id": p.id,
                        "related_case_id": w.case_id,
                        "related_fir_id": w.fir_id,
                        "source_record": f"Witness Record {w.id}",
                        "verification_status": "Verified",
                        "is_date_conflict": False
                    })

                # Timeline Event: Court Appearance (if scheduled)
                if w.court_appearance_date:
                    timeline_events.append({
                        "id": f"evt_court_{w.id}",
                        "title": f"Court Hearing scheduled for {p.full_name}",
                        "category": "Court Appearance",
                        "event_date": w.court_appearance_date,
                        "event_time": "10:30",
                        "date_type": "Judicial Summons Date",
                        "description": f"Appearance scheduled at {w.court_name or 'District Court'}. Status: {w.availability_status or 'Scheduled'}.",
                        "related_person_id": p.id,
                        "related_case_id": w.case_id,
                        "source_record": f"Court Summons ({w.court_name})",
                        "verification_status": "Verified",
                        "is_date_conflict": False
                    })

    # 6. Integrate Evidence Records & Document Entity Extraction
    extracted_entities_list: List[Dict[str, Any]] = []

    for ev in all_evidence:
        if ev.case_id and ev.case_id in target_case_ids:
            ev_label = ev.filename or ev.id
            add_node(
                node_id=ev.id,
                label=ev_label,
                node_type="Evidence",
                category=ev.type or "Digital Evidence",
                details={
                    "filename": ev.filename,
                    "type": ev.type,
                    "uploaded_by": ev.uploaded_by,
                    "uploaded_at": ev.uploaded_at,
                    "notes": ev.notes,
                    "has_file": ev.has_file
                }
            )
            nodes_map[ev.id]["linked_case_ids"].add(ev.case_id)
            add_edge(
                src=ev.id,
                tgt=ev.case_id,
                rel_type="Logged Evidence in Case",
                src_type="Evidence",
                tgt_type="Case",
                source_doc_type="Digital Evidence Vault",
                source_id=ev.id,
                source_title=f"Evidence {ev.filename or ev.id}",
                source_excerpt=ev.notes or ""
            )

            # Timeline Event: Evidence Upload (Clearly labeled as Upload Date!)
            if ev.uploaded_at:
                timeline_events.append({
                    "id": f"evt_ev_{ev.id}",
                    "title": f"Digital Evidence Logged: {ev.filename or ev.id}",
                    "category": "Evidence Uploaded",
                    "event_date": ev.uploaded_at[:10],
                    "event_time": "15:30",
                    "date_type": "System Upload Date",
                    "description": f"Category: {ev.type}. Uploaded by {ev.uploaded_by or 'Investigating Officer'}. Note: System upload date is recorded separately from physical collection date.",
                    "related_evidence_id": ev.id,
                    "related_case_id": ev.case_id,
                    "source_record": f"Evidence Registry {ev.id}",
                    "verification_status": "Verified",
                    "is_date_conflict": False
                })

            # Process Document Text & Extract Candidate Entities
            doc_text = (ev.notes or "") + " "
            if ev.has_file and ev.file_data:
                doc_text += extract_text_from_file_data(ev.file_data, ev.file_mime, ev.filename)

            if len(doc_text.strip()) > 10:
                found_entities = extract_entities_from_text(doc_text, document_name=ev.filename or ev.id)
                for ent in found_entities:
                    ent["evidence_id"] = ev.id
                    ent["case_id"] = ev.case_id
                    extracted_entities_list.append(ent)

                    # Candidate Link generation:
                    # If extracted entity is a phone or vehicle or person name:
                    if ent["entity_type"] in ("Phone Number", "Vehicle Plate", "Bank Account"):
                        cand_id = f"ent_{ent['entity_type'][:3].lower()}_{ent['entity_value'].replace(' ', '_')}"
                        add_node(
                            node_id=cand_id,
                            label=f"{ent['entity_type']}: {ent['entity_value']}",
                            node_type="ExtractedEntity",
                            category=ent["entity_type"],
                            details={"value": ent["entity_value"], "source_evidence": ev.filename}
                        )
                        # Add candidate edge (distinct visually from verified!)
                        add_edge(
                            src=ev.id,
                            tgt=cand_id,
                            rel_type=f"Mentions {ent['entity_type']}",
                            src_type="Evidence",
                            tgt_type="ExtractedEntity",
                            source_doc_type="Document NLP Extraction",
                            source_id=ev.id,
                            source_title=f"Extracted from {ev.filename}",
                            source_excerpt=ent["context_text"],
                            confidence=ent["confidence"],
                            verification_status="Candidate / Unreviewed"
                        )

    # 7. Integrate Direct Person-to-Person Relationships & Verified Intelligence Reports
    for r in all_rels:
        if r.a in nodes_map and r.b in nodes_map:
            add_edge(
                src=r.a,
                tgt=r.b,
                rel_type=r.type or "Associate",
                src_type="Person",
                tgt_type="Person",
                source_doc_type="Direct Relationship Register",
                source_id=r.id,
                source_title="Police Intelligence Network",
                source_excerpt=r.note or "Verified database association",
                verification_status="Verified",
                relationship_tier="Confirmed"
            )

    for rep in all_reports:
        in_scope = (
            (rep.case_id and rep.case_id in target_case_ids)
            or (rep.fir_id and rep.fir_id in target_fir_ids)
            or (rep.person_id and rep.person_id in person_filter_ids)
        )
        if in_scope and rep.person_id and rep.person_id in all_persons:
            p = all_persons[rep.person_id]
            add_node(
                node_id=p.id,
                label=p.full_name,
                node_type="Person",
                category=p.classification or "Person of Interest",
                details={"full_name": p.full_name, "classification": p.classification or "POI"}
            )
            rep_tier = "Confirmed" if rep.verification_status == "Verified" else "Alleged"
            rep_vstat = "Verified" if rep.verification_status == "Verified" else "Candidate / Unreviewed"
            if rep.case_id and rep.case_id in nodes_map:
                nodes_map[p.id]["linked_case_ids"].add(rep.case_id)
                add_edge(
                    src=p.id,
                    tgt=rep.case_id,
                    rel_type=f"Intelligence Report ({rep.category or 'Field Intel'})",
                    src_type="Person",
                    tgt_type="Case",
                    source_doc_type="Intelligence Report",
                    source_id=rep.id,
                    source_title=f"Report {rep.report_number}: {rep.title}",
                    source_excerpt=(rep.description or "")[:180],
                    verification_status=rep_vstat,
                    relationship_tier=rep_tier
                )
            elif rep.fir_id and rep.fir_id in nodes_map:
                add_edge(
                    src=p.id,
                    tgt=rep.fir_id,
                    rel_type=f"Intelligence Report ({rep.category or 'Field Intel'})",
                    src_type="Person",
                    tgt_type="FIR",
                    source_doc_type="Intelligence Report",
                    source_id=rep.id,
                    source_title=f"Report {rep.report_number}: {rep.title}",
                    source_excerpt=(rep.description or "")[:180],
                    verification_status=rep_vstat,
                    relationship_tier=rep_tier
                )
            if rep.date_received or rep.created_at:
                rep_dt = (rep.date_received or rep.created_at)[:10]
                timeline_events.append({
                    "id": f"evt_rep_{rep.id}",
                    "title": f"Intelligence Report: {rep.title}",
                    "category": "Intelligence Report",
                    "event_date": rep_dt,
                    "event_time": "",
                    "date_type": "Report Date",
                    "description": (rep.description or "")[:180],
                    "related_person_id": p.id,
                    "related_case_id": rep.case_id,
                    "related_fir_id": rep.fir_id,
                    "source_record": f"Intel Report {rep.report_number}",
                    "verification_status": rep.verification_status or "Pending Verification",
                    "is_date_conflict": False
                })

    # 8. Cross-Case Analysis & Highlighting
    # Detect entities that appear across more than one selected case
    cross_case_entities: List[Dict[str, Any]] = []
    for nid, node in nodes_map.items():
        if len(node["linked_case_ids"]) > 1:
            node["is_cross_case"] = True
            cross_case_entities.append({
                "node_id": nid,
                "label": node["label"],
                "type": node["type"],
                "cases_count": len(node["linked_case_ids"]),
                "case_ids": list(node["linked_case_ids"])
            })

    # Flag edges as cross-case ONLY if an endpoint bridges multiple cases or connects two distinct cases
    for edge in edges_list:
        src_node = nodes_map.get(edge["source"])
        tgt_node = nodes_map.get(edge["target"])
        if src_node and tgt_node:
            combined_cases = src_node["linked_case_ids"] | tgt_node["linked_case_ids"]
            common_cases = src_node["linked_case_ids"] & tgt_node["linked_case_ids"]
            if len(combined_cases) > 1 and (len(src_node["linked_case_ids"]) > 1 or len(tgt_node["linked_case_ids"]) > 1 or not common_cases):
                edge["is_cross_case"] = True

    if start_date_filter or end_date_filter:
        timeline_events = [
            evt for evt in timeline_events
            if (not start_date_filter or (evt.get("event_date") or "") >= start_date_filter)
            and (not end_date_filter or (evt.get("event_date") or "") <= end_date_filter)
        ]

    # 9. NetworkX Graph Analysis (Degree Centrality & Layout Metrics)
    G = nx.Graph()
    for nid in nodes_map:
        G.add_node(nid)
    for e in edges_list:
        G.add_edge(e["source"], e["target"], rel=e["relationship_type"], status=e["verification_status"])

    degrees = dict(G.degree())
    for nid, d in degrees.items():
        if nid in nodes_map:
            nodes_map[nid]["degree"] = d

    # 10. Sort Timeline Events Chronologically
    timeline_events.sort(key=lambda x: (x.get("event_date") or "9999-99-99", x.get("event_time") or "00:00"))

    # Convert sets to lists in nodes_map for JSON serialization
    serialized_nodes = []
    for n in nodes_map.values():
        item = dict(n)
        item["linked_case_ids"] = list(item["linked_case_ids"])
        item["linked_fir_ids"] = list(item["linked_fir_ids"])
        serialized_nodes.append(item)

    # Compute Summary Metrics
    metrics = {
        "total_nodes": len(serialized_nodes),
        "total_edges": len(edges_list),
        "verified_edges": sum(1 for e in edges_list if e["verification_status"] == "Verified"),
        "candidate_edges": sum(1 for e in edges_list if e["verification_status"] != "Verified"),
        "cross_case_entities": len(cross_case_entities),
        "timeline_events_count": len(timeline_events),
        "cases_analyzed": len(target_cases),
        "firs_analyzed": len(target_firs),
        "extracted_entities_count": len(extracted_entities_list)
    }

    graph_id = f"grp_{uuid.uuid4().hex[:10]}"
    scope_title = (
        f"All Authorized Cases ({len(target_cases)})"
        if scope == "all"
        else f"{len(target_cases)} Case(s) & {len(target_firs)} FIR(s)"
    )

    return {
        "graph_id": graph_id,
        "scope_name": scope_title,
        "selected_case_ids": list(target_case_ids),
        "selected_fir_ids": list(target_fir_ids),
        "nodes": serialized_nodes,
        "edges": edges_list,
        "timeline": timeline_events,
        "sources": sources_catalog,
        "metrics": metrics,
        "cross_case_entities": cross_case_entities,
        "extracted_entities": extracted_entities_list[:50] # Top candidate extractions
    }
