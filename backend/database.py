import os
from sqlalchemy import create_engine, inspect, text
from sqlalchemy.orm import sessionmaker

BASE_DIR = os.path.dirname(os.path.abspath(__file__))


def _resolve_database_url() -> str:
    """Resolve production PostgreSQL/disk SQLite URL or fall back to local crimeverse.db."""
    db_url = os.getenv("DATABASE_URL", "").strip()
    if db_url:
        # Render and Heroku sometimes expose postgres:// which SQLAlchemy 2.x rejects.
        if db_url.startswith("postgres://"):
            db_url = "postgresql://" + db_url[len("postgres://"):]
        return db_url

    sqlite_path = os.getenv("SQLITE_DB_PATH", "").strip()
    if sqlite_path:
        parent = os.path.dirname(os.path.abspath(sqlite_path))
        if parent:
            os.makedirs(parent, exist_ok=True)
        return f"sqlite:///{sqlite_path}"

    default_db_file = os.path.join(BASE_DIR, "crimeverse.db")
    return f"sqlite:///{default_db_file}"


SQLALCHEMY_DATABASE_URL = _resolve_database_url()
IS_SQLITE = SQLALCHEMY_DATABASE_URL.startswith("sqlite")

engine_kwargs = {"pool_pre_ping": True}
if IS_SQLITE:
    engine_kwargs["connect_args"] = {"check_same_thread": False}

engine = create_engine(SQLALCHEMY_DATABASE_URL, **engine_kwargs)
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
    inspector = inspect(engine)
    if not inspector.has_table("firs"):
        return
    existing = {col["name"] for col in inspector.get_columns("firs")}
    with engine.begin() as conn:
        for col_name, col_type in new_cols:
            if col_name not in existing:
                conn.execute(text(f"ALTER TABLE firs ADD COLUMN {col_name} {col_type}"))
