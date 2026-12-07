import os
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DB_FILE = os.path.join(BASE_DIR, "crimeverse.db")
SQLALCHEMY_DATABASE_URL = f"sqlite:///{DB_FILE}"

engine = create_engine(
    SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False}
)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def ensure_gis_schema():
    """Safely adds geospatial columns to existing firs table without touching stored records."""
    new_cols = [
        ("state", "TEXT"),
        ("city", "TEXT"),
        ("locality", "TEXT"),
        ("incident_time", "TEXT"),
        ("latitude", "REAL"),
        ("longitude", "REAL"),
        ("geo_precision", "TEXT"),
        ("geo_source", "TEXT"),
    ]
    with engine.begin() as conn:
        existing = {row[1] for row in conn.execute(text("PRAGMA table_info(firs)")).fetchall()}
        for col_name, col_type in new_cols:
            if col_name not in existing:
                conn.execute(text(f"ALTER TABLE firs ADD COLUMN {col_name} {col_type}"))
