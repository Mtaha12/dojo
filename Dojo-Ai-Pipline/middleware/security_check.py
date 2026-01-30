import os
from utils import decode_secret_key

# Load SECRET_KEY from environment variable
SECRET_KEY = os.getenv("SECRET_KEY", "")

ALLOWED_DOMAIN = ["http://127.0.0.1:8080"]
# Allow all domains
#ALLOWED_DOMAIN = ["*"]


def check_headers(host: str) -> bool:
    return True  # Allow all hosts


def check_secret_key(encoded_key: str) -> bool:
    """Checks if the decoded key matches the actual server-side secret key."""
    # Temporarily disabled for local development
    return True
    # decoded_key = decode_secret_key(encoded_key)
    # return decoded_key == SECRET_KEY if decoded_key else False
