import json
import datetime
import re
import os
from openai import OpenAI

# Load OPENAI_API_KEY from environment variable
OPENAI_API_KEY = os.getenv("OPENAI_API_KEY", "")

client = OpenAI(api_key=OPENAI_API_KEY)

def is_cybersecurity_related(prompt: str) -> bool:
    """
    Determines if a user prompt is related to cybersecurity.
    Returns True if the prompt is cybersecurity-related, False otherwise.
    """
    # List of cybersecurity-related keywords and phrases
    cybersecurity_keywords = [
        "security", "cyber", "threat", "vulnerability", "malware", "ransomware", 
        "phishing", "breach", "hack", "attack", "firewall", "encryption", "authentication",
        "authorization", "compliance", "HIPAA", "GDPR", "PCI DSS", "SOX", "ISO 27001",
        "NIST", "CIS", "intrusion", "detection", "prevention", "endpoint", "protection",
        "DLP", "data loss", "antivirus", "security operation", "SOC", "SIEM", "EDR",
        "MDR", "XDR", "zero trust", "VPN", "access control", "MFA", "2FA", "password",
        "secure", "incident response", "audit", "log", "monitor", "risk", "assessment",
        "penetration test", "pen test", "red team", "blue team", "CISO", "CSO",
        "security officer", "security analyst", "cybersecurity framework", "policy"
    ]
    
    # Convert prompt to lowercase for case-insensitive matching
    prompt_lower = prompt.lower()
    
    # Check if any cybersecurity keyword is in the prompt
    for keyword in cybersecurity_keywords:
        if keyword.lower() in prompt_lower:
            return True
    
    return False

def generate_ai_response(
    user_prompt: str,
    session_id: str,
    organization_type: str,
    your_role: str,
    organization_size: str,
    primary_security_focus: str,
    os_key: str,
    region: str = "us-east-1",
    budget_range: str = None,
    country: str = None,
    state: str = None
) -> str:
    """
    Generates dynamic JSON output based on user input and context.
    """
    try:
        # Validate if the prompt is cybersecurity-related
        if not is_cybersecurity_related(user_prompt):
            return json.dumps({
                "status": "error",
                "message": "I can only assist with cybersecurity-related inquiries. Please provide a question related to cybersecurity products, solutions, or best practices."
            }, indent=2)
            
        ts = datetime.datetime.now(datetime.timezone.utc).isoformat()

        # Dynamic system prompt — structure only, no fixed values
        system_prompt = f"""
You are a cybersecurity consultant. 
Your task is to recommend security products in **JSON only**, based on user input.

Structure the JSON exactly like this, but DO NOT hardcode any values:

{{
  "session_id": "{session_id}",
  "processing_timestamp": "{ts}",
  "product_search_output": {{
    "display_information": {{
      "confidence_score": {{
        "match_percentage": "integer 0-100",
        "priority_level": "High, Medium, or Low"
      }},
      "compliance_information": {{
        "compliance_names": ["list of applicable standards"],
        "regulatory_standards": ["list of applicable regulations"]
      }},
      "product_features": {{
        "key_features_list": ["list of features tailored to organization_type"],
        "specifications": ["technical specs based on os_key and organization_size"]
      }},
      "integrated_tools": {{
        "tool_names": ["recommended products aligned with primary_security_focus"],
        "product_integrations": ["how tools integrate with systems"]
      }},
      "product_object": {{
        "product_logo": {{
          "branding": "product name",
          "visual_representation": "URL to logo or placeholder"
        }}
      }}
    }},
    "json_file": {{
      "apis_consumption": {{
        "data_integration": "describe API integration",
        "data_retrieval": "describe how data is retrieved"
      }}
    }}
  }}
}}

Context:
- Organization Type: {organization_type}
- Role: {your_role}
- Organization Size: {organization_size}
- Security Focus: {primary_security_focus}
- OS: {os_key}
- Budget: {budget_range}
- Country: {country}
- State: {state}
- Region: {region}

User Prompt: {user_prompt}

Generate realistic, context-specific cybersecurity recommendations.
        """

        completion = client.chat.completions.create(
            model="gpt-4o-mini",
            response_format={"type": "json_object"},
            temperature=0.5,
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
        )

        raw_output = completion.choices[0].message.content

        try:
            parsed = json.loads(raw_output)
        except json.JSONDecodeError:
            parsed = {"raw_output": raw_output, "note": "Model returned non-JSON fallback"}

        parsed["processing_timestamp"] = ts

        return json.dumps({
            "status": "success",
            "message": "AI response successfully generated",
            "data": parsed
        }, indent=2)

    except Exception as e:
        return json.dumps({
            "status": "error",
            "message": f"Unexpected error: {str(e)}"
        }, indent=2)
