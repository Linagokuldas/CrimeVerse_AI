from fastapi import FastAPI, Depends, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
import database, models

models.Base.metadata.create_all(bind=database.engine)

app = FastAPI(title="Crimeverse AI API", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

def get_db():
    db = database.SessionLocal()
    try:
        yield db
    finally:
        db.close()

FIELD_MODEL_MAP = {
    "persons":       models.Person,
    "users":         models.User,
    "firs":          models.FIR,
    "cases":         models.Case,
    "evidence":      models.Evidence,
    "financial":     models.FinancialRecord,
    "relationships": models.Relationship,
    "auditLog":      models.AuditLog,
}

def safe_create(ModelClass, data: dict):
    """Create a ModelClass instance using only known columns, ignoring extra fields."""
    valid_cols = {c.key for c in ModelClass.__table__.columns}
    filtered = {k: v for k, v in data.items() if k in valid_cols}
    return ModelClass(**filtered)


@app.get("/api/all")
def get_all_data(db: Session = Depends(get_db)):
    def to_dict(obj):
        return {c.key: getattr(obj, c.key) for c in obj.__table__.columns}

    persons   = {p.id: to_dict(p) for p in db.query(models.Person).all()}
    users     = {u.id: to_dict(u) for u in db.query(models.User).all()}
    firs      = {f.id: to_dict(f) for f in db.query(models.FIR).all()}
    cases     = {c.id: to_dict(c) for c in db.query(models.Case).all()}
    evidence  = {e.id: to_dict(e) for e in db.query(models.Evidence).all()}
    financial = {f.id: to_dict(f) for f in db.query(models.FinancialRecord).all()}
    rels      = [to_dict(r) for r in db.query(models.Relationship).all()]
    audit     = [to_dict(a) for a in db.query(models.AuditLog).all()]
    regions   = [r.name for r in db.query(models.Region).all()]

    return {
        "persons": persons,
        "users": users,
        "firs": firs,
        "cases": cases,
        "evidence": evidence,
        "financial": financial,
        "relationships": rels,
        "auditLog": audit,
        "regions": regions,
        "alertsRead": [],
    }


@app.post("/api/save/{field}")
async def save_field(field: str, request: Request, db: Session = Depends(get_db)):
    payload = await request.json()
    # Simple pass-through fields
    if field == "regions":
        db.query(models.Region).delete()
        if isinstance(payload, list):
            for r_name in payload:
                db.add(models.Region(name=str(r_name)))
        db.commit()
        return {"status": "ok"}

    if field == "alertsRead":
        return {"status": "ok"}

    if field not in FIELD_MODEL_MAP:
        raise HTTPException(status_code=400, detail=f"Unknown field: {field}")

    ModelClass = FIELD_MODEL_MAP[field]

    # Delete all existing and replace (matches localStorage behaviour)
    db.query(ModelClass).delete()

    if isinstance(payload, dict):
        items = list(payload.values())
    elif isinstance(payload, list):
        items = payload
    else:
        db.commit()
        return {"status": "ok"}

    for item in items:
        if isinstance(item, dict):
            db.add(safe_create(ModelClass, item))

    db.commit()
    return {"status": "ok"}
