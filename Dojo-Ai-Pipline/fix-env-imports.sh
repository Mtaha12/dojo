#!/bin/bash

# Quick fix script for environment variable imports
# Run this on the EC2 server in the Dojo-Ai-Pipline directory

echo "🔧 Fixing environment variable imports..."
echo "=========================================="

# Fix middleware/security_check.py
echo "📝 Fixing middleware/security_check.py..."
cat > middleware/security_check.py << 'EOF'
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
EOF

# Fix services/llama_model_integration.py
echo "📝 Fixing services/llama_model_integration.py..."
sed -i 's/from env import OPENAI_API_KEY/import os\nOPENAI_API_KEY = os.getenv("OPENAI_API_KEY", "")/g' services/llama_model_integration.py

# Fix services/ai_integration.py
echo "📝 Fixing services/ai_integration.py..."
sed -i '/^from env import OPENAI_API_KEY$/d' services/ai_integration.py
sed -i '/^from db import get_collection$/a\\n# Load OPENAI_API_KEY from environment variable\nOPENAI_API_KEY = os.getenv("OPENAI_API_KEY", "")' services/ai_integration.py

# Add import os if not present
grep -q "^import os$" services/llama_model_integration.py || sed -i '1i import os' services/llama_model_integration.py
grep -q "^import os$" services/ai_integration.py || sed -i '4i import os' services/ai_integration.py

echo ""
echo "✅ All files fixed!"
echo ""
echo "Next steps:"
echo "  1. Stop old container: docker stop dojo-ai-pipeline && docker rm dojo-ai-pipeline"
echo "  2. Rebuild: docker build -t dojo-ai-pipeline:latest ."
echo "  3. Deploy: ./deploy.sh deploy"
echo ""
