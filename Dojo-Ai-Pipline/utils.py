
import random
import string

import base64
import logging

import logging

logging.basicConfig(
    filename='logs.log',
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s'
)

# Export the logger
logger = logging.getLogger(__name__)


def generate_random_key(length=32):
    characters = string.ascii_uppercase + string.digits
    return ''.join(random.choices(characters, k=length))

def encode_secret_key(secret_key: str) -> str:
    """Encodes a plain secret key into Base64 format."""
    try:
        key_bytes = secret_key.encode("ascii")
        base64_bytes = base64.b64encode(key_bytes)
        return base64_bytes.decode("ascii")
    except Exception as e:
        return f"Encoding failed: {str(e)}"

def decode_secret_key(encoded_key: str) -> str:
    """Decodes a Base64-encoded secret key back to plain text."""
    try:
        base64_bytes = encoded_key.encode("ascii")
        original_bytes = base64.b64decode(base64_bytes)
        return original_bytes.decode("ascii")
    except Exception:
        return None

#decoded = decode_secret_key(ENCODED_KEY)
#print(f"Decoded string: {decoded}")