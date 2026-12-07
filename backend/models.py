from sqlalchemy import Column, Integer, String, Boolean, JSON, Text, Float, DateTime, ForeignKey, UniqueConstraint
from sqlalchemy.orm import declarative_base
from datetime import datetime

Base = declarative_base()

class Person(Base):
    __tablename__ = "persons"
    id          = Column(String, primary_key=True, index=True)
    full_name   = Column(String, index=True)
    aliases     = Column(JSON, default=[])
    national_id = Column(String, nullable=True)
    phone       = Column(String, nullable=True)
    address     = Column(String, nullable=True)
    dob         = Column(String, nullable=True)
    roles       = Column(JSON, default=[])
    notes       = Column(String, nullable=True)
    created_at  = Column(String, nullable=True)
    # Criminal Intelligence & POI extensions
    classification        = Column(String, default="Person of Interest") # Person of Interest, Suspect, Accused, Convicted Person, Witness, Victim, Other Relevant Person
    verification_status   = Column(String, default="Pending Verification") # Pending Verification, Under Review, Verified, Rejected, Requires More Information
    district              = Column(String, nullable=True)
    station               = Column(String, nullable=True)
    identifying_details   = Column(Text, nullable=True)
    photo_url             = Column(String, nullable=True)
    registration_reason   = Column(Text, nullable=True)
    intelligence_source   = Column(String, nullable=True)
    reporting_officer_id  = Column(String, nullable=True)
    case_associations     = Column(JSON, default=[])
    fir_associations      = Column(JSON, default=[])
    verification_history  = Column(JSON, default=[])
    evidence_refs         = Column(JSON, default=[])

class IntelligenceReport(Base):
    __tablename__ = "intelligence_reports"
    id                  = Column(String, primary_key=True, index=True)
    report_number       = Column(String, unique=True, index=True)
    title               = Column(String, nullable=False)
    category            = Column(String, nullable=True)
    description         = Column(Text, nullable=True)
    source_type         = Column(String, nullable=True)
    source_reliability  = Column(String, nullable=True)
    info_credibility    = Column(String, nullable=True)
    date_received       = Column(String, nullable=True)
    location            = Column(String, nullable=True)
    district            = Column(String, nullable=True)
    reporting_officer_id = Column(String, nullable=True)
    person_id           = Column(String, nullable=True, index=True)
    fir_id              = Column(String, nullable=True)
    case_id             = Column(String, nullable=True)
    evidence_refs       = Column(JSON, default=[])
    verification_status = Column(String, default="Pending Verification")
    review_notes        = Column(Text, nullable=True)
    reviewed_by         = Column(String, nullable=True)
    reviewed_at         = Column(String, nullable=True)
    created_at          = Column(String, nullable=True)

class VictimSupportRecord(Base):
    __tablename__ = "victim_support_records"
    id                      = Column(String, primary_key=True, index=True)
    person_id               = Column(String, index=True, nullable=False)
    case_id                 = Column(String, nullable=True)
    fir_id                  = Column(String, nullable=True)
    support_status          = Column(String, default="Assessment Pending") # Not Assessed, Assessment Pending, Support Required, Referred, In Progress, Completed, Declined by Victim
    incident_role           = Column(String, default="Direct Victim") # Direct Victim, Complainant Victim, Next of Kin, Minor Dependent
    victim_statement        = Column(Text, nullable=True)
    impact_assessment       = Column(Text, nullable=True)
    medical_assistance      = Column(Boolean, default=False)
    medical_notes           = Column(Text, nullable=True)
    legal_assistance        = Column(Boolean, default=False)
    legal_notes             = Column(Text, nullable=True)
    counselling_rehab       = Column(Boolean, default=False)
    counselling_notes       = Column(Text, nullable=True)
    protection_requested    = Column(Boolean, default=False)
    protection_details      = Column(Text, nullable=True)
    assigned_support_officer = Column(String, nullable=True)
    follow_up_date          = Column(String, nullable=True)
    follow_up_notes         = Column(Text, nullable=True)
    created_at              = Column(String, nullable=True)
    updated_at              = Column(String, nullable=True)

class WitnessRecord(Base):
    __tablename__ = "witness_records"
    id                      = Column(String, primary_key=True, index=True)
    person_id               = Column(String, index=True, nullable=False)
    case_id                 = Column(String, nullable=True)
    fir_id                  = Column(String, nullable=True)
    witness_status          = Column(String, default="Registered") # Registered, Statement Pending, Statement Recorded, Under Review, Court Appearance Scheduled, Testimony Completed, Inactive
    witness_type            = Column(String, default="Eye Witness") # Eye Witness, Material Witness, Expert Witness, Character Witness, Other
    statement_text          = Column(Text, nullable=True)
    statement_date          = Column(String, nullable=True)
    statement_reference     = Column(String, nullable=True)
    recording_officer       = Column(String, nullable=True)
    statement_versions      = Column(JSON, default=[])
    availability_status     = Column(String, default="Available") # Available, Relocated, Untraceable, Hostile, Deceased
    court_appearance_date   = Column(String, nullable=True)
    court_name              = Column(String, nullable=True)
    protection_required     = Column(Boolean, default=False)
    protection_notes        = Column(Text, nullable=True)
    follow_up_date          = Column(String, nullable=True)
    created_at              = Column(String, nullable=True)
    updated_at              = Column(String, nullable=True)

class User(Base):
    __tablename__ = "users"
    id                    = Column(String, primary_key=True, index=True)
    person_id             = Column(String, nullable=True)
    username              = Column(String, unique=True, index=True)
    email                 = Column(String, unique=True, index=True, nullable=True)
    password_hash         = Column(String, nullable=True)
    full_name             = Column(String, nullable=True)
    badge_number          = Column(String, index=True, nullable=True)
    designation           = Column(String, nullable=True)
    phone                 = Column(String, nullable=True)
    station               = Column(String, nullable=True)
    station_region        = Column(String, nullable=True)
    role                  = Column(String, default="officer")
    active                = Column(Boolean, default=True)
    email_verified        = Column(Boolean, default=False)
    failed_login_attempts = Column(Integer, default=0)
    locked_until          = Column(DateTime, nullable=True)
    last_login_at         = Column(DateTime, nullable=True)
    created_at            = Column(String, nullable=True)
    updated_at            = Column(DateTime, nullable=True)

class OAuthIdentity(Base):
    __tablename__ = "oauth_identities"
    id               = Column(String, primary_key=True, index=True)
    user_id          = Column(String, ForeignKey("users.id"), index=True, nullable=False)
    provider         = Column(String, default="google", index=True, nullable=False)
    provider_subject = Column(String, index=True, nullable=False)
    provider_email   = Column(String, nullable=True)
    created_at       = Column(DateTime, default=datetime.utcnow)
    __table_args__   = (UniqueConstraint("provider", "provider_subject", name="uq_provider_subject"),)

class PasswordResetToken(Base):
    __tablename__ = "password_reset_tokens"
    id         = Column(String, primary_key=True, index=True)
    user_id    = Column(String, ForeignKey("users.id"), index=True, nullable=False)
    token_hash = Column(String, index=True, nullable=False)
    expires_at = Column(DateTime, nullable=False)
    used       = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)

class UserSession(Base):
    __tablename__ = "user_sessions"
    id                 = Column(String, primary_key=True, index=True)
    user_id            = Column(String, ForeignKey("users.id"), index=True, nullable=False)
    session_token_hash = Column(String, index=True, nullable=False)
    expires_at         = Column(DateTime, nullable=False)
    ip_address         = Column(String, nullable=True)
    user_agent         = Column(String, nullable=True)
    revoked            = Column(Boolean, default=False)
    created_at         = Column(DateTime, default=datetime.utcnow)

class FIR(Base):
    __tablename__   = "firs"
    id              = Column(String, primary_key=True, index=True)
    fir_number      = Column(String, nullable=True, index=True)
    filed_date      = Column(String, nullable=True)
    occurrence_date = Column(String, nullable=True)
    reported_date   = Column(String, nullable=True)
    station         = Column(String, nullable=True)
    category        = Column(String, nullable=True)
    district        = Column(String, nullable=True)
    incident_location = Column(String, nullable=True)
    narrative       = Column(Text, nullable=True)
    complainant_id  = Column(String, nullable=True)
    status          = Column(String, nullable=True)   # backward compatibility
    fir_status      = Column(String, nullable=True)   # Registered, Draft, Cancelled
    investigation_status = Column(String, nullable=True) # Pending Assignment, Assigned, Under Investigation, Chargesheet Filed, Closed
    officer_id      = Column(String, nullable=True)
    case_id         = Column(String, nullable=True)
    state           = Column(String, nullable=True, index=True)
    city            = Column(String, nullable=True, index=True)
    locality        = Column(String, nullable=True)
    incident_time   = Column(String, nullable=True)
    latitude        = Column(Float, nullable=True)
    longitude       = Column(Float, nullable=True)
    geo_precision   = Column(String, nullable=True)
    geo_source      = Column(String, nullable=True)
    assignment_history = Column(JSON, default=[])
    status_history  = Column(JSON, default=[])

class Case(Base):
    __tablename__   = "cases"
    id              = Column(String, primary_key=True, index=True)
    title           = Column(String, nullable=True)
    linked_fir_ids  = Column(JSON, default=[])
    suspect_ids     = Column(JSON, default=[])
    victim_ids      = Column(JSON, default=[])
    witness_ids     = Column(JSON, default=[])
    evidence_ids    = Column(JSON, default=[])
    status          = Column(String, nullable=True)
    priority        = Column(String, nullable=True)
    notes           = Column(JSON, default=[])
    created_at      = Column(String, nullable=True)
    # Investigation & Police Station context
    category        = Column(String, nullable=True)
    incident_date   = Column(String, nullable=True)
    incident_location = Column(String, nullable=True)
    station         = Column(String, nullable=True)
    district        = Column(String, nullable=True)
    description     = Column(Text, nullable=True)
    officer_id      = Column(String, nullable=True)
    assigned_at     = Column(String, nullable=True)
    status_history  = Column(JSON, default=[])
    assignment_history = Column(JSON, default=[])

class Evidence(Base):
    __tablename__  = "evidence"
    id             = Column(String, primary_key=True, index=True)
    case_id        = Column(String, nullable=True)
    type           = Column(String, nullable=True)
    filename       = Column(String, nullable=True)
    notes          = Column(Text, nullable=True)
    uploaded_by    = Column(String, nullable=True)
    uploaded_at    = Column(String, nullable=True)
    # Extended fields from frontend
    file_data      = Column(Text, nullable=True)       # base64 data URL
    file_mime      = Column(String, nullable=True)
    file_size      = Column(Integer, nullable=True)
    has_file       = Column(Boolean, default=False)
    custody_log    = Column(JSON, default=[])
    # Digital Evidence Management forensic extensions
    storage_path   = Column(String, nullable=True)     # secure vault path on disk
    sha256_hash    = Column(String, nullable=True, index=True) # 64-char hex SHA-256
    integrity_status = Column(String, default="Verified") # Verified, Integrity Failure (Tampered)
    last_verified_at = Column(String, nullable=True)
    collection_date  = Column(String, nullable=True)
    collection_location = Column(String, nullable=True)
    collected_by     = Column(String, nullable=True)
    received_by      = Column(String, nullable=True)
    related_fir_id   = Column(String, nullable=True, index=True)
    associated_person_id = Column(String, nullable=True, index=True)
    evidence_category = Column(String, default="Document")


class EvidenceCustodyLog(Base):
    __tablename__ = "evidence_custody_logs"
    id                  = Column(String, primary_key=True, index=True)
    evidence_id         = Column(String, nullable=False, index=True)
    action              = Column(String, nullable=False) # Collected, Received, Uploaded, Transferred, Accessed, Downloaded, Verified, Forensic Examination, Returned, Archived
    previous_custodian  = Column(String, nullable=True)
    new_custodian       = Column(String, nullable=True)
    officer_id          = Column(String, nullable=True)
    timestamp           = Column(String, nullable=False)
    reason              = Column(String, nullable=True)
    notes               = Column(Text, nullable=True)
    integrity_status    = Column(String, default="Verified")


class FinancialRecord(Base):
    __tablename__   = "financial_records"
    id              = Column(String, primary_key=True, index=True)
    person_id       = Column(String, nullable=True)
    account_number  = Column(String, nullable=True)
    amount          = Column(Float, nullable=True)
    reason          = Column(String, nullable=True)
    risk            = Column(String, nullable=True)
    date            = Column(String, nullable=True)
    # Extended Financial Crime & Fraud Intelligence fields
    transaction_id      = Column(String, nullable=True, index=True)
    transaction_date    = Column(String, nullable=True)
    transaction_type    = Column(String, default="TRANSFER") # TRANSFER, CASH_OUT, PAYMENT, DEBIT, CASH_IN
    origin_account      = Column(String, nullable=True)
    destination_account = Column(String, nullable=True)
    oldbalance_org      = Column(Float, default=0.0)
    newbalance_orig     = Column(Float, nullable=True)
    oldbalance_dest     = Column(Float, default=0.0)
    newbalance_dest     = Column(Float, nullable=True)
    step                = Column(Float, default=1.0)
    is_fraud_predicted  = Column(Boolean, default=False)
    fraud_probability   = Column(Float, default=0.0)
    risk_level          = Column(String, default="Low") # Low, Medium, High
    model_used          = Column(String, default="Random Forest")
    threshold_used      = Column(Float, default=0.5)
    explanation         = Column(Text, nullable=True)
    review_status       = Column(String, default="New") # New, Pending Review, Under Investigation, Escalated, Cleared, Closed
    assigned_officer    = Column(String, nullable=True)
    linked_case_id      = Column(String, nullable=True, index=True)
    linked_fir_id       = Column(String, nullable=True, index=True)
    notes               = Column(Text, nullable=True)
    reviewed_by         = Column(String, nullable=True)
    reviewed_at         = Column(String, nullable=True)
    created_at          = Column(String, nullable=True)

class Relationship(Base):
    __tablename__ = "relationships"
    id   = Column(String, primary_key=True, index=True)
    a    = Column(String, nullable=True)
    b    = Column(String, nullable=True)
    type = Column(String, nullable=True)
    note = Column(String, nullable=True)

class AuditLog(Base):
    __tablename__ = "audit_logs"
    id     = Column(String, primary_key=True, index=True)
    at     = Column(String, nullable=True)
    action = Column(String, nullable=True)
    detail = Column(String, nullable=True)

class Region(Base):
    __tablename__ = "regions"
    id   = Column(Integer, primary_key=True, index=True, autoincrement=True)
    name = Column(String, unique=True)


class GeocodeCache(Base):
    __tablename__   = "geocode_cache"
    id              = Column(String, primary_key=True, index=True)
    query_key       = Column(String, unique=True, index=True, nullable=False)
    normalized_name = Column(String, nullable=True)
    state           = Column(String, nullable=True)
    district        = Column(String, nullable=True)
    city            = Column(String, nullable=True)
    locality        = Column(String, nullable=True)
    latitude        = Column(Float, nullable=True)
    longitude       = Column(Float, nullable=True)
    precision       = Column(String, nullable=False, default="Unmapped")
    source          = Column(String, nullable=True)
    created_at      = Column(String, nullable=True)


class RelationshipGraphSnapshot(Base):
    __tablename__ = "relationship_graph_snapshots"
    id                    = Column(String, primary_key=True, index=True)
    scope_name            = Column(String, nullable=True)
    selected_case_ids     = Column(JSON, default=list)
    selected_fir_ids      = Column(JSON, default=list)
    filters               = Column(JSON, default=dict)
    node_count            = Column(Integer, default=0)
    edge_count            = Column(Integer, default=0)
    timeline_event_count  = Column(Integer, default=0)
    created_by            = Column(String, nullable=True)
    created_at            = Column(String, nullable=True)
    status                = Column(String, default="Active")


class InvestigationRelationship(Base):
    __tablename__ = "investigation_relationships"
    id                    = Column(String, primary_key=True, index=True)
    graph_id              = Column(String, nullable=True, index=True)
    source_node_id        = Column(String, nullable=False, index=True)
    source_node_type      = Column(String, nullable=False) # Person, FIR, Case, Evidence, Location, Organization
    target_node_id        = Column(String, nullable=False, index=True)
    target_node_type      = Column(String, nullable=False)
    relationship_type     = Column(String, nullable=False) # Suspect, Victim, Witness, Complainant, Evidence Link, Incident Location
    source_type           = Column(String, nullable=False) # Database Association, Document Extraction, Intelligence Report, Direct Input
    source_id             = Column(String, nullable=True)
    source_title          = Column(String, nullable=True)
    source_excerpt        = Column(Text, nullable=True)
    confidence_score      = Column(Float, default=1.0)
    verification_status   = Column(String, default="Verified") # Verified, Candidate / Unreviewed, Under Investigation, Rejected
    is_cross_case         = Column(Boolean, default=False)
    review_notes          = Column(Text, nullable=True)
    reviewed_by           = Column(String, nullable=True)
    reviewed_at           = Column(String, nullable=True)
    created_at            = Column(String, nullable=True)


class InvestigationTimelineEvent(Base):
    __tablename__ = "investigation_timeline_events"
    id                    = Column(String, primary_key=True, index=True)
    graph_id              = Column(String, nullable=True, index=True)
    title                 = Column(String, nullable=False)
    category              = Column(String, nullable=False) # Incident Occurrence, FIR Filed, Case Opened, etc.
    event_date            = Column(String, nullable=False, index=True)
    event_time            = Column(String, nullable=True)
    date_type             = Column(String, default="Exact Incident Date")
    description           = Column(Text, nullable=True)
    related_person_id     = Column(String, nullable=True, index=True)
    related_person_name   = Column(String, nullable=True)
    related_case_id       = Column(String, nullable=True, index=True)
    related_fir_id        = Column(String, nullable=True, index=True)
    related_evidence_id   = Column(String, nullable=True)
    source_record         = Column(String, nullable=True)
    source_doc_ref        = Column(String, nullable=True)
    verification_status   = Column(String, default="Verified")
    is_date_conflict      = Column(Boolean, default=False)
    conflict_details      = Column(String, nullable=True)
    created_at            = Column(String, nullable=True)


class ExtractedEntity(Base):
    __tablename__ = "extracted_entities"
    id                    = Column(String, primary_key=True, index=True)
    evidence_id           = Column(String, nullable=True, index=True)
    case_id               = Column(String, nullable=True, index=True)
    fir_id                = Column(String, nullable=True)
    document_name         = Column(String, nullable=False)
    entity_type           = Column(String, nullable=False) # Person Name, Alias, FIR Number, Case Number, Date, Location, Phone Number, Email, Vehicle Plate, Bank Account
    entity_value          = Column(String, nullable=False)
    context_text          = Column(Text, nullable=True)
    char_start            = Column(Integer, nullable=True)
    char_end              = Column(Integer, nullable=True)
    page_number           = Column(Integer, nullable=True)
    confidence            = Column(Float, default=0.85)
    review_status         = Column(String, default="Candidate") # Candidate, Verified, Rejected
    linked_database_id    = Column(String, nullable=True)
    created_at            = Column(String, nullable=True)
