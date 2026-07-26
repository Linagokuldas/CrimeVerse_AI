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
    filed_date: str
    station: str
    category: str
    district: str
    narrative: str
    complainant_id: Optional[str] = None
    status: str
    officer_id: Optional[str] = None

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
