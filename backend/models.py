from sqlalchemy import Column, Integer, String, Boolean, JSON, Text
from sqlalchemy.orm import declarative_base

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

class User(Base):
    __tablename__ = "users"
    id            = Column(String, primary_key=True, index=True)
    person_id     = Column(String, nullable=True)
    username      = Column(String, unique=True, index=True)
    password_hash = Column(String)
    station       = Column(String, nullable=True)
    role          = Column(String, nullable=True)
    active        = Column(Boolean, default=True)
    created_at    = Column(String, nullable=True)

class FIR(Base):
    __tablename__   = "firs"
    id              = Column(String, primary_key=True, index=True)
    filed_date      = Column(String, nullable=True)
    station         = Column(String, nullable=True)
    category        = Column(String, nullable=True)
    district        = Column(String, nullable=True)
    narrative       = Column(Text, nullable=True)
    complainant_id  = Column(String, nullable=True)
    status          = Column(String, nullable=True)
    officer_id      = Column(String, nullable=True)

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

class FinancialRecord(Base):
    __tablename__   = "financial_records"
    id              = Column(String, primary_key=True, index=True)
    person_id       = Column(String, nullable=True)
    account_number  = Column(String, nullable=True)
    amount          = Column(Integer, nullable=True)
    reason          = Column(String, nullable=True)
    risk            = Column(String, nullable=True)
    date            = Column(String, nullable=True)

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
