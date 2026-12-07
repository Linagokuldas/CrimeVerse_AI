from pydantic import BaseModel
from typing import List, Optional, Any

class PersonBase(BaseModel):
    id: str
    full_name: str
    aliases: List[str] = []
    national_id: Optional[str] = None
    phone: Optional[str] = None
    address: Optional[str] = None
    dob: Optional[str] = None
    roles: List[str] = []
    notes: Optional[str] = None
    created_at: str
    # Intelligence extensions
    classification: Optional[str] = "Person of Interest"
    verification_status: Optional[str] = "Pending Verification"
    district: Optional[str] = None
    station: Optional[str] = None
    identifying_details: Optional[str] = None
    photo_url: Optional[str] = None
    registration_reason: Optional[str] = None
    intelligence_source: Optional[str] = None
    reporting_officer_id: Optional[str] = None
    case_associations: List[Any] = []
    fir_associations: List[Any] = []
    verification_history: List[Any] = []
    evidence_refs: List[str] = []

class PersonCreateRequest(BaseModel):
    id: Optional[str] = None
    full_name: str
    aliases: List[str] = []
    dob: Optional[str] = None
    phone: Optional[str] = None
    national_id: Optional[str] = None
    address: Optional[str] = None
    district: Optional[str] = None
    station: Optional[str] = None
    identifying_details: Optional[str] = None
    photo_url: Optional[str] = None
    classification: Optional[str] = "Person of Interest"
    verification_status: Optional[str] = "Pending Verification"
    registration_reason: Optional[str] = None
    intelligence_source: Optional[str] = "Officer observation"
    reporting_officer_id: Optional[str] = None
    related_fir_id: Optional[str] = None
    related_case_id: Optional[str] = None
    supporting_evidence_refs: List[str] = []
    notes: Optional[str] = None

class PersonUpdateRequest(BaseModel):
    full_name: Optional[str] = None
    aliases: Optional[List[str]] = None
    dob: Optional[str] = None
    phone: Optional[str] = None
    address: Optional[str] = None
    district: Optional[str] = None
    station: Optional[str] = None
    identifying_details: Optional[str] = None
    photo_url: Optional[str] = None
    notes: Optional[str] = None

class PersonVerifyRequest(BaseModel):
    verification_status: str
    classification: Optional[str] = None
    justification: str
    by_user: str = "Reviewer"
    court_record_ref: Optional[str] = None

class PersonLinkCaseRequest(BaseModel):
    case_id: str
    role: str = "suspect"
    reason: Optional[str] = None
    by_user: Optional[str] = "Investigator"

class PersonLinkFIRRequest(BaseModel):
    fir_id: str
    role: str = "suspect"
    reason: Optional[str] = None
    by_user: Optional[str] = "Investigator"

class IntelligenceReportBase(BaseModel):
    id: str
    report_number: str
    title: str
    category: Optional[str] = None
    description: Optional[str] = None
    source_type: Optional[str] = None
    source_reliability: Optional[str] = "B: Usually Reliable"
    info_credibility: Optional[str] = "2: Probably True"
    date_received: Optional[str] = None
    location: Optional[str] = None
    district: Optional[str] = None
    reporting_officer_id: Optional[str] = None
    person_id: Optional[str] = None
    fir_id: Optional[str] = None
    case_id: Optional[str] = None
    evidence_refs: List[str] = []
    verification_status: Optional[str] = "Pending Verification"
    review_notes: Optional[str] = None
    reviewed_by: Optional[str] = None
    reviewed_at: Optional[str] = None
    created_at: Optional[str] = None

class IntelligenceReportCreateRequest(BaseModel):
    title: str
    category: Optional[str] = "General Intelligence"
    description: str
    source_type: Optional[str] = "Officer observation"
    source_reliability: Optional[str] = "B: Usually Reliable"
    info_credibility: Optional[str] = "2: Probably True"
    date_received: Optional[str] = None
    location: Optional[str] = None
    district: Optional[str] = None
    reporting_officer_id: Optional[str] = None
    person_id: Optional[str] = None
    fir_id: Optional[str] = None
    case_id: Optional[str] = None
    evidence_refs: List[str] = []

class IntelligenceReportVerifyRequest(BaseModel):
    verification_status: str
    review_notes: str
    by_user: str = "Reviewer"

class VictimSupportBase(BaseModel):
    id: str
    person_id: str
    case_id: Optional[str] = None
    fir_id: Optional[str] = None
    support_status: Optional[str] = "Assessment Pending"
    incident_role: Optional[str] = "Direct Victim"
    victim_statement: Optional[str] = None
    impact_assessment: Optional[str] = None
    medical_assistance: Optional[bool] = False
    medical_notes: Optional[str] = None
    legal_assistance: Optional[bool] = False
    legal_notes: Optional[str] = None
    counselling_rehab: Optional[bool] = False
    counselling_notes: Optional[str] = None
    protection_requested: Optional[bool] = False
    protection_details: Optional[str] = None
    assigned_support_officer: Optional[str] = None
    follow_up_date: Optional[str] = None
    follow_up_notes: Optional[str] = None
    created_at: Optional[str] = None
    updated_at: Optional[str] = None

class VictimSupportCreateRequest(BaseModel):
    person_id: str
    case_id: Optional[str] = None
    fir_id: Optional[str] = None
    incident_role: Optional[str] = "Direct Victim"
    support_status: Optional[str] = "Assessment Pending"
    victim_statement: Optional[str] = None
    impact_assessment: Optional[str] = None
    medical_assistance: Optional[bool] = False
    medical_notes: Optional[str] = None
    legal_assistance: Optional[bool] = False
    legal_notes: Optional[str] = None
    counselling_rehab: Optional[bool] = False
    counselling_notes: Optional[str] = None
    protection_requested: Optional[bool] = False
    protection_details: Optional[str] = None
    assigned_support_officer: Optional[str] = None
    follow_up_date: Optional[str] = None

class VictimSupportUpdateRequest(BaseModel):
    support_status: Optional[str] = None
    incident_role: Optional[str] = None
    victim_statement: Optional[str] = None
    impact_assessment: Optional[str] = None
    medical_assistance: Optional[bool] = None
    medical_notes: Optional[str] = None
    legal_assistance: Optional[bool] = None
    legal_notes: Optional[str] = None
    counselling_rehab: Optional[bool] = None
    counselling_notes: Optional[str] = None
    protection_requested: Optional[bool] = None
    protection_details: Optional[str] = None
    assigned_support_officer: Optional[str] = None
    follow_up_date: Optional[str] = None
    follow_up_notes: Optional[str] = None

class WitnessRecordBase(BaseModel):
    id: str
    person_id: str
    case_id: Optional[str] = None
    fir_id: Optional[str] = None
    witness_status: Optional[str] = "Registered"
    witness_type: Optional[str] = "Eye Witness"
    statement_text: Optional[str] = None
    statement_date: Optional[str] = None
    statement_reference: Optional[str] = None
    recording_officer: Optional[str] = None
    statement_versions: List[Any] = []
    availability_status: Optional[str] = "Available"
    court_appearance_date: Optional[str] = None
    court_name: Optional[str] = None
    protection_required: Optional[bool] = False
    protection_notes: Optional[str] = None
    follow_up_date: Optional[str] = None
    created_at: Optional[str] = None
    updated_at: Optional[str] = None

class WitnessRecordCreateRequest(BaseModel):
    person_id: str
    case_id: Optional[str] = None
    fir_id: Optional[str] = None
    witness_status: Optional[str] = "Registered"
    witness_type: Optional[str] = "Eye Witness"
    statement_text: Optional[str] = None
    statement_date: Optional[str] = None
    statement_reference: Optional[str] = None
    recording_officer: Optional[str] = None
    availability_status: Optional[str] = "Available"
    court_appearance_date: Optional[str] = None
    court_name: Optional[str] = None
    protection_required: Optional[bool] = False
    protection_notes: Optional[str] = None
    follow_up_date: Optional[str] = None

class WitnessRecordUpdateRequest(BaseModel):
    witness_status: Optional[str] = None
    witness_type: Optional[str] = None
    statement_text: Optional[str] = None
    statement_date: Optional[str] = None
    statement_reference: Optional[str] = None
    recording_officer: Optional[str] = None
    availability_status: Optional[str] = None
    court_appearance_date: Optional[str] = None
    court_name: Optional[str] = None
    protection_required: Optional[bool] = None
    protection_notes: Optional[str] = None
    follow_up_date: Optional[str] = None

class UserBase(BaseModel):
    id: str
    person_id: str
    username: str
    password_hash: str
    station: Optional[str] = None
    role: str
    active: bool = True
    created_at: str

class FIRBase(BaseModel):
    id: str
    fir_number: Optional[str] = None
    filed_date: str
    occurrence_date: Optional[str] = None
    reported_date: Optional[str] = None
    station: str
    category: str
    district: str
    incident_location: Optional[str] = None
    narrative: str
    complainant_id: Optional[str] = None
    status: str
    fir_status: Optional[str] = "Registered"
    investigation_status: Optional[str] = "Pending Assignment"
    officer_id: Optional[str] = None
    case_id: Optional[str] = None
    state: Optional[str] = None
    city: Optional[str] = None
    locality: Optional[str] = None
    incident_time: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    geo_precision: Optional[str] = None
    geo_source: Optional[str] = None
    assignment_history: List[Any] = []
    status_history: List[Any] = []

class FIRCreateRequest(BaseModel):
    id: Optional[str] = None
    fir_number: Optional[str] = None
    category: str
    occurrence_date: Optional[str] = None
    reported_date: Optional[str] = None
    filed_date: Optional[str] = None
    station: str
    district: str
    incident_location: Optional[str] = None
    state: Optional[str] = None
    city: Optional[str] = None
    locality: Optional[str] = None
    incident_time: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    complainant_id: Optional[str] = None
    narrative: str
    officer_id: Optional[str] = None
    investigation_status: Optional[str] = "Pending Assignment"
    fir_status: Optional[str] = "Registered"

class FIRAssignRequest(BaseModel):
    officer_id: str
    reason: Optional[str] = "Assigned for investigation"
    by_user: Optional[str] = "Supervisor"

class FIRStatusUpdateRequest(BaseModel):
    status: Optional[str] = None
    fir_status: Optional[str] = None
    investigation_status: Optional[str] = None
    reason: str
    by_user: Optional[str] = "Officer"
    by_role: Optional[str] = "officer"

class FIROpenCaseRequest(BaseModel):
    title: Optional[str] = None
    priority: Optional[str] = "Medium"
    by_user: Optional[str] = "Officer"

class CaseBase(BaseModel):
    id: str
    title: str
    linked_fir_ids: List[str] = []
    suspect_ids: List[str] = []
    victim_ids: List[str] = []
    witness_ids: List[str] = []
    evidence_ids: List[str] = []
    status: str
    priority: str
    notes: List[Any] = []
    created_at: str
    category: Optional[str] = None
    incident_date: Optional[str] = None
    incident_location: Optional[str] = None
    station: Optional[str] = None
    district: Optional[str] = None
    description: Optional[str] = None
    officer_id: Optional[str] = None
    assigned_at: Optional[str] = None
    status_history: List[Any] = []
    assignment_history: List[Any] = []

class CaseCreateRequest(BaseModel):
    id: Optional[str] = None
    title: str
    category: Optional[str] = "General Crime"
    linked_fir_ids: List[str] = []
    incident_date: Optional[str] = None
    incident_location: Optional[str] = None
    station: Optional[str] = None
    district: Optional[str] = None
    description: Optional[str] = None
    priority: Optional[str] = "Medium"
    status: Optional[str] = "Registered"
    officer_id: Optional[str] = None
    victim_ids: List[str] = []
    suspect_ids: List[str] = []
    witness_ids: List[str] = []

class CaseAssignRequest(BaseModel):
    officer_id: str
    reason: Optional[str] = "Investigation assignment"
    by_user: Optional[str] = "Supervisor"

class CaseStatusUpdateRequest(BaseModel):
    status: str
    reason: str
    by_user: Optional[str] = "Officer"
    by_role: Optional[str] = "officer"

class CaseNoteRequest(BaseModel):
    text: str
    by_user: Optional[str] = "Investigator"

class EvidenceBase(BaseModel):
    id: str
    case_id: str
    type: str
    filename: str
    notes: str
    uploaded_by: str
    uploaded_at: str

class FinancialRecordBase(BaseModel):
    id: str
    person_id: str
    account_number: str
    amount: int
    reason: str
    risk: str
    date: str

class RelationshipBase(BaseModel):
    id: str
    a: str
    b: str
    type: str
    note: str

class AuditLogBase(BaseModel):
    id: str
    at: str
    action: str
    detail: str

class InitialDataResponse(BaseModel):
    persons: dict[str, PersonBase]
    users: dict[str, UserBase]
    firs: dict[str, FIRBase]
    cases: dict[str, CaseBase]
    evidence: dict[str, EvidenceBase]
    financial: dict[str, FinancialRecordBase]
    relationships: List[RelationshipBase]
    auditLog: List[AuditLogBase]
    regions: List[str]
    alertsRead: List[str]
    intelligence_reports: Optional[dict[str, Any]] = {}
    victim_support: Optional[dict[str, Any]] = {}
    witness_records: Optional[dict[str, Any]] = {}

# ---------------------------------------------------------------------------
# ML INFERENCE & UPLOAD SCHEMAS
# ---------------------------------------------------------------------------
class FraudPredictionRequest(BaseModel):
    transaction_id: Optional[str] = None
    step: Optional[float] = 1.0
    type: str  # TRANSFER, CASH_OUT, PAYMENT, DEBIT, CASH_IN
    amount: float
    oldbalanceOrg: float
    newbalanceOrig: Optional[float] = None
    oldbalanceDest: Optional[float] = 0.0
    newbalanceDest: Optional[float] = None
    model_name: Optional[str] = "random_forest"
    threshold: Optional[float] = None

class FraudPredictionResponse(BaseModel):
    transaction_id: str
    model_name: str
    is_fraud: bool
    fraud_probability: float
    risk_category: str
    threshold: float
    explanation: str
    disclaimer: Optional[str] = None
    features_used: dict
    timestamp: str

class FraudBatchPredictionRequest(BaseModel):
    transactions: List[dict]
    model_name: Optional[str] = "random_forest"
    threshold: Optional[float] = None

class CrimeClusterPredictRequest(BaseModel):
    state_name: Optional[str] = "Custom Region"
    CRIME_RATE_2016: float
    CRIME_CHANGE_PERCENT: float
    CRIME_VARIATION: float

class DatasetUploadResponse(BaseModel):
    status: str
    message: str
    entity_type: str
    records_count: int
    details: Optional[dict] = None

# ---------------------------------------------------------------------------
# AUTOMATIC RELATIONSHIP GRAPH & INVESTIGATION TIMELINE SCHEMAS
# ---------------------------------------------------------------------------
class GraphScopeRequest(BaseModel):
    fir_ids: Optional[List[str]] = []
    case_ids: Optional[List[str]] = []
    scope: Optional[str] = "custom" # "all", "custom", "fir", "case"
    filters: Optional[dict] = {}
    include_extracted: Optional[bool] = True
    user_station: Optional[str] = None
    user_role: Optional[str] = None

class RelationshipReviewRequest(BaseModel):
    action: str  # "verify", "reject", "flag"
    review_notes: Optional[str] = None
    reviewed_by: Optional[str] = "Investigating Officer"

class EntityExtractionRequest(BaseModel):
    text: Optional[str] = None
    evidence_id: Optional[str] = None
    case_id: Optional[str] = None
    fir_id: Optional[str] = None
    document_name: Optional[str] = "Document"

class GraphExportRequest(BaseModel):
    graph_id: str
    format: str = "summary"  # "csv", "json", "summary"

# ---------------------------------------------------------------------------
# GIS CRIME MAP, FINANCIAL CRIME & DIGITAL EVIDENCE SCHEMAS
# ---------------------------------------------------------------------------
class FinancialTransactionCreateRequest(BaseModel):
    transaction_id: Optional[str] = None
    transaction_date: Optional[str] = None
    type: str  # TRANSFER, CASH_OUT, PAYMENT, DEBIT, CASH_IN
    amount: float
    origin_account: Optional[str] = None
    destination_account: Optional[str] = None
    oldbalanceOrg: float
    newbalanceOrig: Optional[float] = None
    oldbalanceDest: Optional[float] = 0.0
    newbalanceDest: Optional[float] = None
    model_name: Optional[str] = "random_forest"
    threshold: Optional[float] = 0.5
    linked_case_id: Optional[str] = None
    linked_fir_id: Optional[str] = None
    notes: Optional[str] = None

class TransactionReviewRequest(BaseModel):
    review_status: str  # "Pending Review", "Under Investigation", "Escalated", "Cleared", "Closed"
    assigned_officer: Optional[str] = None
    notes: Optional[str] = None
    linked_case_id: Optional[str] = None
    reviewed_by: Optional[str] = "Investigating Officer"

class CustodyTransferRequest(BaseModel):
    new_custodian: str
    reason: str
    notes: Optional[str] = None
    officer_id: Optional[str] = "Investigating Officer"

class GISFilterRequest(BaseModel):
    category: Optional[str] = None
    status: Optional[str] = None
    station: Optional[str] = None
    state: Optional[str] = None
    district: Optional[str] = None
    city: Optional[str] = None
    date_from: Optional[str] = None
    date_to: Optional[str] = None


class GISGeocodeRequest(BaseModel):
    query: Optional[str] = None
    locality: Optional[str] = None
    city: Optional[str] = None
    district: Optional[str] = None
    state: Optional[str] = None
    fir_id: Optional[str] = None
    allow_live_nominatim: Optional[bool] = False

# ==============================================================================
# PHASE 20: AUTHENTICATION & USER MANAGEMENT SCHEMAS
# ==============================================================================
class UserRegisterRequest(BaseModel):
    full_name: str
    badge_number: Optional[str] = None
    email: str
    station: Optional[str] = None
    username: str
    password: str
    confirm_password: Optional[str] = None
    phone: Optional[str] = None
    designation: Optional[str] = None

class UserLoginRequest(BaseModel):
    username_or_email: str
    password: str
    remember_me: Optional[bool] = False

class PasswordStrengthCheckRequest(BaseModel):
    password: str
    username: Optional[str] = ""
    email: Optional[str] = ""

class ForgotPasswordRequest(BaseModel):
    email_or_username: str

class ResetPasswordRequest(BaseModel):
    token: str
    new_password: str
    confirm_password: Optional[str] = None

class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str
    confirm_password: Optional[str] = None

class UserRoleUpdateRequest(BaseModel):
    role: str

class UserStatusUpdateRequest(BaseModel):
    active: bool
    verification_status: Optional[str] = None

class GoogleAuthInitRequest(BaseModel):
    redirect_uri: Optional[str] = None

class GoogleAuthCallbackRequest(BaseModel):
    code: str
    state: str
    code_verifier: Optional[str] = None




