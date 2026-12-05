from datetime import datetime, timedelta, timezone
import secrets
import hashlib
import hmac

from app.config import JWT_SECRET_KEY


def generate_otp():
    return str(secrets.randbelow(900000) + 100000)


def hash_otp(otp: str):
    return hmac.new(
        JWT_SECRET_KEY.encode(),
        otp.encode(),
        hashlib.sha256
    ).hexdigest()


def verify_otp(entered_otp: str, stored_hash: str):
    entered_hash = hash_otp(entered_otp)
    return hmac.compare_digest(entered_hash, stored_hash)



def get_otp_expiry():
    return datetime.now(timezone.utc) + timedelta(minutes=5)



def is_otp_expired(expiry_time):
    if expiry_time.tzinfo is None:
        expiry_time = expiry_time.replace(tzinfo=timezone.utc)

    return datetime.now(timezone.utc) > expiry_time
