"""
CRIMEVERSE AI — Authentication & Cybersecurity Engine
Features:
- Argon2id cryptographic password hashing with automatic legacy upgrade
- Comprehensive password complexity policy & strength validator
- Session token generation & SHA-256 hashed storage (24h / 30d remember-me)
- Temporary rate-limit throttling (5 failures -> 5 min lock, no permanent lockout)
- Single-use hashed password reset tokens (15 min expiry)
- Google OAuth 2.0 / OpenID Connect PKCE flow & backend identity verification
"""

import os
import re
import hmac
import hashlib
import secrets
from datetime import datetime, timedelta, timezone
from typing import Optional, Tuple, Dict, Any

from argon2 import PasswordHasher, Type
from argon2.exceptions import VerifyMismatchError, InvalidHashError


def _load_backend_dotenv():
    """Loads key=value pairs from backend/.env into os.environ if not already set."""
    env_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), ".env")
    if not os.path.exists(env_path):
        return
    try:
        with open(env_path, "r", encoding="utf-8") as f:
            for raw_line in f:
                line = raw_line.strip()
                if not line or line.startswith("#") or "=" not in line:
                    continue
                k, v = line.split("=", 1)
                key = k.strip()
                val = v.strip().strip('"').strip("'")
                if key and val and not os.getenv(key):
                    os.environ[key] = val
    except Exception:
        pass


_load_backend_dotenv()

# ---------------------------------------------------------------------------
# Argon2id Hasher Configuration (OWASP Recommended)
# ---------------------------------------------------------------------------
ph = PasswordHasher(
    time_cost=2,
    memory_cost=65536,  # 64 MB
    parallelism=1,
    hash_len=32,
    type=Type.ID
)

# Common passwords blocklist (top predictable / easily guessed passwords)
COMMON_PASSWORDS_SET = {
    "password123!", "password1234!", "admin123456!", "police12345!",
    "qwertyuiop123!", "crimeverse123!", "welcome12345!", "letmein12345!",
    "iloveyou1234!", "changeme1234!", "123456789012!", "passw0rd1234!"
}

# ---------------------------------------------------------------------------
# Password Validation & Strength Policy
# ---------------------------------------------------------------------------
def evaluate_password_strength(password: str, username: str = "", email: str = "") -> Dict[str, Any]:
    """
    Evaluates password against strict policy:
    - Min 12, max 128 chars
    - 1 uppercase, 1 lowercase, 1 number, 1 special char
    - Must not contain username or email prefix (>= 3 chars)
    - Must not match common predictable passwords
    """
    p = password or ""
    u = (username or "").strip().lower()
    email_prefix = (email.split("@")[0] if "@" in email else "").strip().lower()

    has_min_len = 12 <= len(p) <= 128
    has_upper = bool(re.search(r'[A-Z]', p))
    has_lower = bool(re.search(r'[a-z]', p))
    has_number = bool(re.search(r'[0-9]', p))
    has_special = bool(re.search(r'[!@#$%^&*(),.?":{}|<>_\-+=\[\]\\/;~`\']', p))

    # User/Email prefix containment check
    no_username = True
    if len(u) >= 3 and u in p.lower():
        no_username = False

    no_email_prefix = True
    if len(email_prefix) >= 3 and email_prefix in p.lower():
        no_email_prefix = False

    # Common passwords check
    not_common = p.lower() not in COMMON_PASSWORDS_SET

    checklist = {
        "min_length": has_min_len,
        "uppercase": has_upper,
        "lowercase": has_lower,
        "number": has_number,
        "special_char": has_special,
        "no_username": no_username,
        "no_email_prefix": no_email_prefix,
        "not_common": not_common,
    }

    passed_count = sum(1 for v in checklist.values() if v)
    total_checks = len(checklist)

    # Calculate score & label
    if passed_count <= 4 or not has_min_len:
        score = 1
        label = "Weak"
    elif passed_count <= 6:
        score = 2
        label = "Fair"
    elif passed_count < total_checks:
        score = 3
        label = "Strong"
    else:
        score = 4
        label = "Very Strong"

    is_valid = all(checklist.values())

    # Build human readable failure message if invalid
    error_msg = None
    if not is_valid:
        if not has_min_len:
            error_msg = "Password must be between 12 and 128 characters in length."
        elif not has_upper:
            error_msg = "Password must contain at least one uppercase letter (A-Z)."
        elif not has_lower:
            error_msg = "Password must contain at least one lowercase letter (a-z)."
        elif not has_number:
            error_msg = "Password must contain at least one number (0-9)."
        elif not has_special:
            error_msg = "Password must contain at least one special character (!@#$%^&*...)."
        elif not no_username:
            error_msg = "Password must not contain your username."
        elif not no_email_prefix:
            error_msg = "Password must not contain your email prefix."
        elif not not_common:
            error_msg = "Password is too common or easily guessed. Choose a more unique passphrase."

    return {
        "is_valid": is_valid,
        "score": score,
        "label": label,
        "checklist": checklist,
        "error_message": error_msg
    }

# ---------------------------------------------------------------------------
# Password Hashing & Verification
# ---------------------------------------------------------------------------
def hash_password(plaintext: str) -> str:
    """Hashes a password with Argon2id."""
    return ph.hash(plaintext)

def verify_password(plaintext: str, stored_hash: Optional[str]) -> Tuple[bool, bool]:
    """
    Verifies plaintext against stored hash.
    Supports:
    1. Argon2id ($argon2id$...)
    2. Legacy weakHash (base64) for seamless migration of existing records
    Returns: (is_correct, needs_rehash)
    """
    if not stored_hash or not plaintext:
        return False, False

    # Check if stored_hash is Argon2
    if stored_hash.startswith("$argon2"):
        try:
            ph.verify(stored_hash, plaintext)
            needs_rehash = ph.check_needs_rehash(stored_hash)
            return True, needs_rehash
        except (VerifyMismatchError, InvalidHashError):
            return False, False

    # Check legacy base64 weakHash
    try:
        import base64
        legacy_encoded = base64.b64encode(plaintext.encode("utf-8")).decode("utf-8")
        if hmac.compare_digest(legacy_encoded, stored_hash):
            return True, True  # Valid legacy match, needs upgrade to Argon2id
    except Exception:
        pass

    return False, False

# ---------------------------------------------------------------------------
# Session Management
# ---------------------------------------------------------------------------
def generate_session_token() -> Tuple[str, str]:
    """Generates a cryptographically secure 256-bit URL-safe token and its SHA-256 hash."""
    raw_token = secrets.token_urlsafe(32)
    token_hash = hashlib.sha256(raw_token.encode("utf-8")).hexdigest()
    return raw_token, token_hash

def get_session_expiry(remember_me: bool = False) -> datetime:
    """Returns expiration datetime: 30 days if remember_me else 24 hours."""
    days = 30 if remember_me else 1
    return datetime.now(timezone.utc) + timedelta(days=days)

# ---------------------------------------------------------------------------
# Password Reset Tokens
# ---------------------------------------------------------------------------
def generate_reset_token() -> Tuple[str, str, datetime]:
    """Generates a single-use password reset token, its SHA-256 hash, and 15-minute expiration."""
    raw_token = secrets.token_urlsafe(32)
    token_hash = hashlib.sha256(raw_token.encode("utf-8")).hexdigest()
    expires_at = datetime.now(timezone.utc) + timedelta(minutes=15)
    return raw_token, token_hash, expires_at

# ---------------------------------------------------------------------------
# Rate Limiting & Lockout Engine
# ---------------------------------------------------------------------------
MAX_FAILED_ATTEMPTS = 5
LOCKOUT_MINUTES = 5

def is_account_locked(user) -> Tuple[bool, Optional[int]]:
    """Checks if user account is temporarily throttled."""
    if not getattr(user, "locked_until", None):
        return False, None
    now = datetime.now(timezone.utc)
    locked_until = user.locked_until
    if locked_until.tzinfo is None:
        locked_until = locked_until.replace(tzinfo=timezone.utc)
    if locked_until > now:
        remaining_seconds = int((locked_until - now).total_seconds())
        return True, remaining_seconds
    return False, None

def record_failed_attempt(user):
    """Increments failed login counter and applies temporary 5-min throttle if max exceeded."""
    user.failed_login_attempts = (getattr(user, "failed_login_attempts", 0) or 0) + 1
    if user.failed_login_attempts >= MAX_FAILED_ATTEMPTS:
        user.locked_until = datetime.now(timezone.utc) + timedelta(minutes=LOCKOUT_MINUTES)

def reset_failed_attempts(user):
    """Resets failed attempt counters upon successful login."""
    user.failed_login_attempts = 0
    user.locked_until = None
    user.last_login_at = datetime.now(timezone.utc)

# ---------------------------------------------------------------------------
# Google OAuth 2.0 / OpenID Connect & Production Environment Helpers
# ---------------------------------------------------------------------------
_EPHEMERAL_SECRET_KEY = secrets.token_urlsafe(32)


def get_secret_key() -> str:
    """Returns configured SECRET_KEY or an ephemeral per-process fallback in dev."""
    return os.getenv("SECRET_KEY", "").strip() or _EPHEMERAL_SECRET_KEY


def get_google_config() -> Dict[str, str]:
    """Retrieves Google OAuth and deployment URL settings from environment variables."""
    render_url = os.getenv("RENDER_EXTERNAL_URL", "").strip().rstrip("/")
    frontend_url = (os.getenv("FRONTEND_URL", "").strip() or render_url or "http://localhost:3000").rstrip("/")
    backend_url = (os.getenv("BACKEND_URL", "").strip() or render_url or "http://127.0.0.1:8000").rstrip("/")
    redirect_uri = os.getenv("GOOGLE_REDIRECT_URI", "").strip() or f"{backend_url}/api/auth/google/callback"
    return {
        "client_id": os.getenv("GOOGLE_CLIENT_ID", "").strip(),
        "client_secret": os.getenv("GOOGLE_CLIENT_SECRET", "").strip(),
        "redirect_uri": redirect_uri,
        "frontend_url": frontend_url,
        "backend_url": backend_url,
    }

def is_google_configured() -> bool:
    """Returns True if valid Google OAuth credentials are present in the environment."""
    cfg = get_google_config()
    return bool(cfg["client_id"] and cfg["client_secret"] and "placeholder" not in cfg["client_id"].lower())

def generate_pkce_pair() -> Tuple[str, str]:
    """Generates PKCE code_verifier and code_challenge (S256)."""
    import base64
    code_verifier = secrets.token_urlsafe(64)
    digest = hashlib.sha256(code_verifier.encode("utf-8")).digest()
    code_challenge = base64.urlsafe_b64encode(digest).decode("utf-8").replace("=", "")
    return code_verifier, code_challenge
