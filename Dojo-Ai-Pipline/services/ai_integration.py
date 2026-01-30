import json
import datetime
import re
import os
from typing import Any, Dict
from langchain_openai import ChatOpenAI
from langchain_core.prompts import ChatPromptTemplate, MessagesPlaceholder
from langchain_core.runnables.history import RunnableWithMessageHistory
from langchain_core.chat_history import InMemoryChatMessageHistory
from langchain_openai import OpenAIEmbeddings
from langchain_community.vectorstores import FAISS
from langchain.schema import Document
from langchain.prompts import PromptTemplate
from langchain.chains import LLMChain
from langchain_openai import ChatOpenAI
from pymongo import MongoClient
from db import get_collection

# Load OPENAI_API_KEY from environment variable
OPENAI_API_KEY = os.getenv("OPENAI_API_KEY", "") 


# Fetch the cybersecurity stack data from MongoDB using the centralized function
collection = get_collection()  # Use the centralized MongoDB collection
CYBERSECURITY_STACK = collection.find_one()  # Assuming the entire stack is stored in one document
if not CYBERSECURITY_STACK or "categories" not in CYBERSECURITY_STACK:
    print("No valid data found in the stack.")
else:
    print("Valid data found.")



def build_vectorstore(stack) -> FAISS:
    if "categories" not in stack:
        print("No categories found in the stack.")
        return FAISS.from_documents([])  # Return an empty FAISS index
    docs = []
    for cat in stack["categories"]:
        if "tools" not in cat:
            print(f"No tools found in category: {cat.get('name', 'Unknown')}")
            continue
        for tool in cat["tools"]:
            text = f"{tool['name']}: {tool['description']}"
            docs.append(Document(
                page_content=text,
                metadata={
                    "tool": tool["name"],
                    "category": cat["name"]  # ← include category metadata
                }
            ))
    if not docs:
        print("No documents found to create a vector store.")
    embedder = OpenAIEmbeddings(openai_api_key=OPENAI_API_KEY)
    return FAISS.from_documents(docs, embedder)




VECTORSTORE = build_vectorstore(CYBERSECURITY_STACK)
RETRIEVER = VECTORSTORE.as_retriever(search_kwargs={"k": 12})



def clean_raw_response(raw: str) -> str:
    """Strip markdown/formatting and pull out the first JSON object in the LLM’s reply."""
    # 1) ```json { ... } ```
    m = re.search(r'```json\s*(\{.*?\})\s*```', raw, re.DOTALL)
    if m:
        return m.group(1)
    # 2) first { ... }
    m = re.search(r'(\{.*\})', raw, re.DOTALL)
    if m:
        return m.group(1)
    # 3) otherwise just strip stars and backticks
    s = re.sub(r"(?s)\*\*([^*]+)\*\*", r"\1", raw)
    s = re.sub(r"```json\s*", "", s)
    s = re.sub(r"\s*```", "", s)
    return s.strip()


SYSTEM_INSTRUCTION = (
    "You are an expert cybersecurity consultant. You MUST respond with ONLY a valid JSON object - no other text.\n\n"
    "ORGANIZATIONAL CONTEXT:\n"
    "- Session ID: {session_id}\n"
    "- Organization Type: {organization_type}\n"
    "- User Role: {your_role}\n"
    "- Organization Size: {organization_size}\n"
    "- Primary Security Focus: {primary_security_focus}\n"
    "- Operating System: {os_key}\n"
    "- AWS Region: {region}\n\n"
    "CRITICAL: You must tailor recommendations specifically for {organization_type} on {os_key}.\n\n"
    "TOOLS (retrieved by relevance):\n"
    "{tools_list}\n\n"
    "REQUIRED JSON FORMAT (ONLY this, no extra text):\n"
    "{{\n"
    '  "session_id": "{session_id}",\n'
    '  "processing_timestamp": "{processing_timestamp}",\n'
    '  "confidence_score": 90,\n'
    '  "organization_type": "{organization_type}",\n'
    '  "os_key": "{os_key}",\n'
    '  "recommendations": [ /* 3+ entries */ ],\n'
    '  "errors": [],\n'
    '  "next_steps": [],\n'
    '  "user_friendly_summary": "",\n'
    '  "compliance_frameworks": [],\n'
    '  "threat_landscape": {{}}\n'
    "}}\n\n"
    "REQUIREMENTS:\n"
    "- 3+ recommendations in different categories\n"
    "- All must support {os_key}\n"
    "- Must address {organization_type} needs\n"
    "- Include Terraform for {region}\n"
    "- Simple provisioner names\n"
    "- NO testing_scenarios, reasoning, or fallback_triggers\n\n"
    "USER REQUEST: {input}\n\n"
    "RESPOND WITH ONLY THE JSON OBJECT ABOVE."
)

prompt = ChatPromptTemplate.from_messages([
    ("system", SYSTEM_INSTRUCTION),
    MessagesPlaceholder(variable_name="history"),
    ("human", "{input}"),
])

llm = ChatOpenAI(openai_api_key=OPENAI_API_KEY, temperature=0, model_name="gpt-4")

_message_histories: Dict[str, InMemoryChatMessageHistory] = {}


def get_message_history(session_id: str) -> InMemoryChatMessageHistory:
    if session_id not in _message_histories:
        _message_histories[session_id] = InMemoryChatMessageHistory()
    return _message_histories[session_id]


chain = RunnableWithMessageHistory(
    prompt | llm,
    get_message_history,
    input_messages_key="input",
    history_messages_key="history",
)


def extract_json_block(raw: str) -> str:
    # Delegate to clean_raw_response
    return clean_raw_response(raw)


def _slug(text: str) -> str:
    """
    Turn “Foo Bar” → “foo_bar”, strip out anything
    that isn’t lowercase alphanumerics or underscore.
    """
    return re.sub(r"[^a-z0-9_]", "_", text.lower().replace(" ", "_"))


def get_compliance_requirements(org_type: str) -> list:
    compliance_map = {
        "Healthcare": ["HIPAA", "HITECH", "FDA_21_CFR_Part_11"],
        "Finance": ["PCI_DSS", "SOX", "GLBA", "FFIEC"],
        "Government": ["FedRAMP", "FISMA", "NIST_SP_800_53"],
        "Education": ["FERPA", "COPPA"],
        "Retail": ["PCI_DSS", "CCPA"],
        "Manufacturing": ["NIST_Cybersecurity_Framework", "ISO_27001"],
    }
    return compliance_map.get(org_type, ["ISO_27001"])


def get_vm_specs(org_type: str, org_size: str, tool_name: str) -> Dict[str, Any]:
    size_specs = {
        "1-50": {"base_cpu": 2, "base_memory": 4, "base_storage": 100},
        "51-100": {"base_cpu": 2, "base_memory": 8, "base_storage": 200},
        "100-200": {"base_cpu": 4, "base_memory": 16, "base_storage": 500},
        "200-500": {"base_cpu": 8, "base_memory": 32, "base_storage": 1000},
        "500+": {"base_cpu": 16, "base_memory": 64, "base_storage": 2000}
    }

    compliance_multiplier = {
        "Healthcare": 1.5,
        "Finance": 1.5,
        "Government": 2.0,
        "Education": 1.0,
        "Retail": 1.2,
        "Manufacturing": 1.0
    }

    tool_multiplier = {
        "wazuh": 1.2,
        "security_onion": 1.3,
        "alienvault_ossim": 1.2,
        "cryptomator": 1.0,
        "veracrypt": 1.0,
        "opendlp": 1.1,
        "keycloak": 1.2,
        "openldap": 1.1,
        "freeipa": 1.2,
        "default": 1.0
    }

    base = size_specs.get(org_size, size_specs["100-200"])
    comp_mult = compliance_multiplier.get(org_type, 1.0)
    tool_mult = tool_multiplier.get(_slug(tool_name), tool_multiplier["default"])

    final_cpu = max(2, int(base["base_cpu"] * comp_mult * tool_mult))
    final_memory = max(4, int(base["base_memory"] * comp_mult * tool_mult))
    final_storage = max(100, int(base["base_storage"] * comp_mult))

    if final_cpu <= 2 and final_memory <= 8:
        instance_type = "t3.medium"
        network_perf = "Up to 5 Gigabit"
    elif final_cpu <= 4 and final_memory <= 16:
        instance_type = "t3.large"
        network_perf = "Up to 5 Gigabit"
    elif final_cpu <= 8 and final_memory <= 32:
        instance_type = "t3.xlarge"
        network_perf = "Up to 5 Gigabit"
    elif final_cpu <= 16 and final_memory <= 64:
        instance_type = "t3.2xlarge"
        network_perf = "Up to 5 Gigabit"
    else:
        instance_type = "m5.4xlarge"
        network_perf = "Up to 10 Gigabit"

    return {
        "instance_type": instance_type,
        "cpu_cores": final_cpu,
        "memory_gb": final_memory,
        "storage_gb": final_storage,
        "network_performance": network_perf
    }


def patch_missing_fields(resp: Any, ts: str, organization_type: str, primary_security_focus: str, os_key: str,
                         organization_size: str, region: str = "us-east-1") -> Dict[str, Any]:
    if not isinstance(resp, dict):
        return {"status": "error", "message": f"Expected a dictionary, but got {type(resp).__name__}"}

    if not resp.get("processing_timestamp"):
        resp["processing_timestamp"] = ts

    if not resp.get("organization_type"):
        resp["organization_type"] = organization_type
    if not resp.get("os_key"):
        resp["os_key"] = os_key

    if resp.get("confidence_score") is None:
        resp["confidence_score"] = 85

    if not resp.get("compliance_frameworks"):
        compliance_map = {
            "Healthcare": ["HIPAA", "HITECH", "FDA 21 CFR Part 11", "GDPR"],
            "Education": ["FERPA", "COPPA", "GDPR", "State privacy laws"],
            "Finance": ["PCI-DSS", "SOX", "GLBA", "FFIEC guidelines", "GDPR"],
            "Government": ["FedRAMP", "FISMA", "NIST SP 800-53", "CJIS"],
            "Retail": ["PCI-DSS", "CCPA", "GDPR", "State breach notification laws"],
            "Manufacturing": ["NIST Cybersecurity Framework", "ISO 27001", "IEC 62443"]
        }
        resp["compliance_frameworks"] = compliance_map.get(organization_type, ["ISO 27001", "GDPR", "SOC 2"])

    if not resp.get("threat_landscape"):
        threat_map = {
            "Healthcare": {
                "mitigation_priority": "Data protection and medical device security"
            },
            "Education": {
                "mitigation_priority": "Student privacy and research data protection"
            },
            "Finance": {
                "mitigation_priority": "Transaction security and fraud prevention"
            },
            "Government": {
                "mitigation_priority": "Classified data protection and national security"
            },
            "Retail": {
                "mitigation_priority": "Customer data and payment security"
            },
            "Manufacturing": {
                "mitigation_priority": "Operational technology security and IP protection"
            }
        }

        os_vulnerabilities = {
            "windows": ["Windows-specific malware", "PowerShell abuse", "RDP vulnerabilities",
                        "Windows service exploits"],
            "mac": ["macOS-specific malware", "Privilege escalation", "Gatekeeper bypasses",
                    "Application vulnerabilities"],
            "linux": ["Container vulnerabilities", "Kernel exploits", "Package manager attacks", "SSH vulnerabilities"]
        }

        resp["threat_landscape"] = threat_map.get(organization_type, {
            "mitigation_priority": "General security posture improvement"
        })

        if "os_vulnerabilities" not in resp["threat_landscape"]:
            resp["threat_landscape"]["os_vulnerabilities"] = os_vulnerabilities.get(os_key.lower().split('_')[0],
                                                                                    ["OS-specific vulnerabilities"])

    if not resp.get("next_steps"):
        resp["next_steps"] = [
            f"Conduct {organization_type}-specific risk assessment and compliance gap analysis.",
            f"Evaluate current {os_key} security posture and patch management processes.",
            f"Engage with security vendors for {organization_type.lower()}-specific solutions.",
            f"Develop {organization_type} incident response plan with {os_key} considerations.",
            "Schedule staff training on industry-specific security threats and {os_key} security best practices."
        ]

    if not resp.get("user_friendly_summary"):
        resp["user_friendly_summary"] = (
            f"For {organization_type} organizations using {os_key}, start with industry-specific identity controls, "
            f"implement {os_key}-optimized endpoint protection, and ensure compliance with {organization_type} regulations. "
            "Follow the roadmap to systematically improve security without disrupting operations."
        )

    terraform_configs = {
        "wazuh": {
            "resource_type": "aws_instance",
            "module": "wazuh_siem_deployment",
            "variables": {
                "instance_type": "{instance_type}",
                "region": region,
                "os": os_key,
                "org_type": organization_type.lower(),
                "security_groups": ["wazuh_siem_sg", "endpoint_comm_sg"],
                "vm_specifications": {
                    "cpu_cores": "{cpu_cores}",
                    "memory_gb": "{memory_gb}",
                    "storage_gb": "{storage_gb}",
                    "network_performance": "{network_performance}"
                },
                "compliance_requirements": "{compliance_requirements}",
                "tags": {
                    "Environment": "production",
                    "Purpose": "siem",
                    "Organization": organization_type,
                    "OrganizationSize": organization_size,
                    "OS": os_key,
                    "Tool": "Wazuh",
                    "ComplianceLevel": "high" if organization_type in ["Healthcare", "Finance",
                                                                       "Government"] else "medium"
                }
            },
            "depends_on": [
                "aws_security_group.wazuh_siem_sg",
                "aws_vpc.main_vpc"
            ],
            "provisioners": [
                "install_wazuh_server",
                "configure_siem_policies",
                "setup_edr"
            ]
        },
        "security_onion": {
            "resource_type": "aws_instance",
            "module": "security_onion_nsm_deployment",
            "variables": {
                "instance_type": "{instance_type}",
                "region": region,
                "os": os_key,
                "org_type": organization_type.lower(),
                "security_groups": ["security_onion_sg", "network_monitoring_sg"],
                "vm_specifications": {
                    "cpu_cores": "{cpu_cores}",
                    "memory_gb": "{memory_gb}",
                    "storage_gb": "{storage_gb}",
                    "network_performance": "{network_performance}"
                },
                "compliance_requirements": "{compliance_requirements}",
                "tags": {
                    "Environment": "production",
                    "Purpose": "network_monitoring",
                    "Organization": organization_type,
                    "OrganizationSize": organization_size,
                    "OS": os_key,
                    "Tool": "Security Onion",
                    "ComplianceLevel": "high" if organization_type in ["Healthcare", "Finance",
                                                                       "Government"] else "medium"
                }
            },
            "depends_on": [
                "aws_security_group.security_onion_sg",
                "aws_vpc.main_vpc"
            ],
            "provisioners": [
                "install_security_onion",
                "configure_network_monitoring",
                "setup_elk_stack"
            ]
        },
        "alienvault_ossim": {
            "resource_type": "aws_instance",
            "module": "ossim_siem_deployment",
            "variables": {
                "instance_type": "{instance_type}",
                "region": region,
                "os": os_key,
                "org_type": organization_type.lower(),
                "security_groups": ["ossim_siem_sg", "threat_intel_sg"],
                "vm_specifications": {
                    "cpu_cores": "{cpu_cores}",
                    "memory_gb": "{memory_gb}",
                    "storage_gb": "{storage_gb}",
                    "network_performance": "{network_performance}"
                },
                "compliance_requirements": "{compliance_requirements}",
                "tags": {
                    "Environment": "production",
                    "Purpose": "siem",
                    "Organization": organization_type,
                    "OrganizationSize": organization_size,
                    "OS": os_key,
                    "Tool": "AlienVault OSSIM",
                    "ComplianceLevel": "high" if organization_type in ["Healthcare", "Finance",
                                                                       "Government"] else "medium"
                }
            },
            "depends_on": [
                "aws_security_group.ossim_siem_sg",
                "aws_vpc.main_vpc"
            ],
            "provisioners": [
                "install_ossim_server",
                "configure_threat_intel",
                "setup_event_correlation"
            ]
        },
        "cryptomator": {
            "resource_type": "aws_instance",
            "module": "cryptomator_encryption_deployment",
            "variables": {
                "instance_type": "{instance_type}",
                "region": region,
                "os": os_key,
                "org_type": organization_type.lower(),
                "security_groups": ["cryptomator_sg", "cloud_storage_sg"],
                "vm_specifications": {
                    "cpu_cores": "{cpu_cores}",
                    "memory_gb": "{memory_gb}",
                    "storage_gb": "{storage_gb}",
                    "network_performance": "{network_performance}"
                },
                "compliance_requirements": "{compliance_requirements}",
                "tags": {
                    "Environment": "production",
                    "Purpose": "data_encryption",
                    "Organization": organization_type,
                    "OrganizationSize": organization_size,
                    "OS": os_key,
                    "Tool": "Cryptomator",
                    "ComplianceLevel": "high" if organization_type in ["Healthcare", "Finance",
                                                                       "Government"] else "medium"
                }
            },
            "depends_on": [
                "aws_security_group.cryptomator_sg",
                "aws_vpc.main_vpc"
            ],
            "provisioners": [
                "install_cryptomator",
                "configure_cloud_encryption",
                "setup_vaults"
            ]
        },
        "veracrypt": {
            "resource_type": "aws_instance",
            "module": "veracrypt_encryption_deployment",
            "variables": {
                "instance_type": "{instance_type}",
                "region": region,
                "os": os_key,
                "org_type": organization_type.lower(),
                "security_groups": ["veracrypt_sg", "local_storage_sg"],
                "vm_specifications": {
                    "cpu_cores": "{cpu_cores}",
                    "memory_gb": "{memory_gb}",
                    "storage_gb": "{storage_gb}",
                    "network_performance": "{network_performance}"
                },
                "compliance_requirements": "{compliance_requirements}",
                "tags": {
                    "Environment": "production",
                    "Purpose": "data_encryption",
                    "Organization": organization_type,
                    "OrganizationSize": organization_size,
                    "OS": os_key,
                    "Tool": "VeraCrypt",
                    "ComplianceLevel": "high" if organization_type in ["Healthcare", "Finance",
                                                                       "Government"] else "medium"
                }
            },
            "depends_on": [
                "aws_security_group.veracrypt_sg",
                "aws_vpc.main_vpc"
            ],
            "provisioners": [
                "install_veracrypt",
                "configure_disk_encryption",
                "setup_hidden_volumes"
            ]
        },
        "opendlp": {
            "resource_type": "aws_instance",
            "module": "opendlp_dlp_deployment",
            "variables": {
                "instance_type": "{instance_type}",
                "region": region,
                "os": os_key,
                "org_type": organization_type.lower(),
                "security_groups": ["opendlp_sg", "dlp_monitoring_sg"],
                "vm_specifications": {
                    "cpu_cores": "{cpu_cores}",
                    "memory_gb": "{memory_gb}",
                    "storage_gb": "{storage_gb}",
                    "network_performance": "{network_performance}"
                },
                "compliance_requirements": "{compliance_requirements}",
                "tags": {
                    "Environment": "production",
                    "Purpose": "data_loss_prevention",
                    "Organization": organization_type,
                    "OrganizationSize": organization_size,
                    "OS": os_key,
                    "Tool": "OpenDLP",
                    "ComplianceLevel": "high" if organization_type in ["Healthcare", "Finance",
                                                                       "Government"] else "medium"
                }
            },
            "depends_on": [
                "aws_security_group.opendlp_sg",
                "aws_vpc.main_vpc"
            ],
            "provisioners": [
                "install_opendlp",
                "configure_dlp_policies",
                "setup_data_scanning"
            ]
        },
        "keycloak": {
            "resource_type": "aws_instance",
            "module": "keycloak_iam_deployment",
            "variables": {
                "instance_type": "{instance_type}",
                "region": region,
                "os": os_key,
                "org_type": organization_type.lower(),
                "security_groups": ["keycloak_sg", "iam_sg"],
                "vm_specifications": {
                    "cpu_cores": "{cpu_cores}",
                    "memory_gb": "{memory_gb}",
                    "storage_gb": "{storage_gb}",
                    "network_performance": "{network_performance}"
                },
                "compliance_requirements": "{compliance_requirements}",
                "tags": {
                    "Environment": "production",
                    "Purpose": "identity_management",
                    "Organization": organization_type,
                    "OrganizationSize": organization_size,
                    "OS": os_key,
                    "Tool": "Keycloak",
                    "ComplianceLevel": "high" if organization_type in ["Healthcare", "Finance",
                                                                       "Government"] else "medium"
                }
            },
            "depends_on": [
                "aws_security_group.keycloak_sg",
                "aws_vpc.main_vpc"
            ],
            "provisioners": [
                "install_keycloak",
                "configure_sso",
                "setup_mfa"
            ]
        },
        "openldap": {
            "resource_type": "aws_instance",
            "module": "openldap_iam_deployment",
            "variables": {
                "instance_type": "{instance_type}",
                "region": region,
                "os": os_key,
                "org_type": organization_type.lower(),
                "security_groups": ["openldap_sg", "iam_sg"],
                "vm_specifications": {
                    "cpu_cores": "{cpu_cores}",
                    "memory_gb": "{memory_gb}",
                    "storage_gb": "{storage_gb}",
                    "network_performance": "{network_performance}"
                },
                "compliance_requirements": "{compliance_requirements}",
                "tags": {
                    "Environment": "production",
                    "Purpose": "identity_management",
                    "Organization": organization_type,
                    "OrganizationSize": organization_size,
                    "OS": os_key,
                    "Tool": "OpenLDAP",
                    "ComplianceLevel": "high" if organization_type in ["Healthcare", "Finance",
                                                                       "Government"] else "medium"
                }
            },
            "depends_on": [
                "aws_security_group.openldap_sg",
                "aws_vpc.main_vpc"
            ],
            "provisioners": [
                "install_openldap",
                "configure_directory_services",
                "setup_tls"
            ]
        },
        "freeipa": {
            "resource_type": "aws_instance",
            "module": "freeipa_iam_deployment",
            "variables": {
                "instance_type": "{instance_type}",
                "region": region,
                "os": os_key,
                "org_type": organization_type.lower(),
                "security_groups": ["freeipa_sg", "iam_sg"],
                "vm_specifications": {
                    "cpu_cores": "{cpu_cores}",
                    "memory_gb": "{memory_gb}",
                    "storage_gb": "{storage_gb}",
                    "network_performance": "{network_performance}"
                },
                "compliance_requirements": "{compliance_requirements}",
                "tags": {
                    "Environment": "production",
                    "Purpose": "identity_management",
                    "Organization": organization_type,
                    "OrganizationSize": organization_size,
                    "OS": os_key,
                    "Tool": "FreeIPA",
                    "ComplianceLevel": "high" if organization_type in ["Healthcare", "Finance",
                                                                       "Government"] else "medium"
                }
            },
            "depends_on": [
                "aws_security_group.freeipa_sg",
                "aws_vpc.main_vpc"
            ],
            "provisioners": [
                "install_freeipa",
                "configure_rbac",
                "setup_kerberos"
            ]
        }
    }

    for rec in resp.get("recommendations", []):
        if isinstance(rec, dict):
            if not rec.get("os_key"):
                rec["os_key"] = os_key
            if not rec.get("organization_type"):
                rec["organization_type"] = organization_type

            if not rec.get("os_specific_features"):
                rec["os_specific_features"] = f"Optimized for {os_key} environment with native integration"
            if not rec.get("industry_specific_benefits"):
                rec[
                    "industry_specific_benefits"] = f"Addresses {organization_type} compliance and security requirements"

            tool_slug = _slug(rec.get("tool", "security_tool"))
            vm_specs = get_vm_specs(organization_type, organization_size, rec.get("tool", ""))
            compliance_reqs = get_compliance_requirements(organization_type)

            terraform_config = terraform_configs.get(tool_slug, {
                "resource_type": "aws_instance",
                "module": f"{tool_slug}_deployment",
                "variables": {
                    "instance_type": vm_specs["instance_type"],
                    "region": region,
                    "os": os_key,
                    "org_type": organization_type.lower(),
                    "security_groups": [f"{tool_slug}_sg"],
                    "vm_specifications": {
                        "cpu_cores": vm_specs["cpu_cores"],
                        "memory_gb": vm_specs["memory_gb"],
                        "storage_gb": vm_specs["storage_gb"],
                        "network_performance": vm_specs["network_performance"]
                    },
                    "compliance_requirements": compliance_reqs,
                    "tags": {
                        "Environment": "production",
                        "Purpose": "security",
                        "Organization": organization_type,
                        "OrganizationSize": organization_size,
                        "OS": os_key,
                        "Tool": rec.get("tool", "security_tool"),
                        "ComplianceLevel": "high" if organization_type in ["Healthcare", "Finance",
                                                                           "Government"] else "medium"
                    }
                },
                "depends_on": [
                    "aws_security_group.security_sg",
                    "aws_vpc.main_vpc"
                ],
                "provisioners": [
                    f"install_{tool_slug}_agent",
                    f"configure_{tool_slug}"
                ]
            })

            terraform_config["variables"]["instance_type"] = vm_specs["instance_type"]
            terraform_config["variables"]["vm_specifications"]["cpu_cores"] = vm_specs["cpu_cores"]
            terraform_config["variables"]["vm_specifications"]["memory_gb"] = vm_specs["memory_gb"]
            terraform_config["variables"]["vm_specifications"]["storage_gb"] = vm_specs["storage_gb"]
            terraform_config["variables"]["vm_specifications"]["network_performance"] = vm_specs["network_performance"]
            terraform_config["variables"]["compliance_requirements"] = compliance_reqs

            rec["terraform"] = terraform_config

    fields_to_remove = ["testing_scenarios", "reasoning", "fallback_triggers", "implementation_roadmap"]
    for field in fields_to_remove:
        if field in resp:
            del resp[field]

    return resp


OUTPUT_TEXT_SYSTEM_PROMPT = (
    "You are an expert cybersecurity consultant. You MUST respond with ONLY a valid HTML table format — no other text, explanations, markdown, or formatting.\n\n"

    "ORGANIZATIONAL CONTEXT:\n"
    "- Session ID: {session_id}\n"
    "- Organization Type: {organization_type}\n"
    "- User Role: {your_role}\n"
    "- Organization Size: {organization_size}\n"
    "- Primary Security Focus: {primary_security_focus}\n"
    "- Country: {country}\n"
    "- State: {state}\n"
    "- Budget Range: {budget_range}\n"
    "- AWS Region: {region}\n\n"

    "SPECIFIC REQUEST:\n"
    "Identify {primary_security_focus} tools from the {organization_type} industry, suitable for {organization_size} size deployments.\n\n"

    "REQUIRED OUTPUT FORMAT:\n"
    "Return **EXACTLY** this HTML structure:\n"
    "<table>\n"
    "  <tr><th>Product Name</th><th>Vendor</th><th>Key Features</th><th>Compliance Support</th><th>Pricing Tier</th></tr>\n"
    "  [Insert 5–7 tool rows that meet the requirements below]\n"
    "</table>\n\n"

    "RECOMMENDATION RULES:\n"
    "- Recommendations must be for the '{primary_security_focus}' category\n"
    "- Must align with the maturity level and scale of a {organization_size} organization\n"
    "- Recommendations should suit the needs of a {organization_type} industry organization\n"
    "- Each tool must offer meaningful compliance alignment for {organization_type} (e.g. HIPAA, PCI-DSS, etc.)\n"
    "- Return a maximum of 3 bullet points per tool under the 'Key Features' column (use HTML <ul><li>...</li></ul>)\n"
    "- Pricing Tier should be categorized as one of: Budget, Mid-Range, or Enterprise\n\n"

    "IMPORTANT:\n"
    "- DO NOT include a summary, explanation, or any text outside the <table>\n"
    "- DO NOT wrap the table in markdown or add any narrative\n"
    "- DO NOT add field labels — return the <table> ONLY\n"
    "- Your response will be parsed as pure HTML, so format must be exact\n"
)

output_text_prompt = ChatPromptTemplate.from_messages([
    ("system", OUTPUT_TEXT_SYSTEM_PROMPT),
    ("human", "{input}")
])

output_text_chain = output_text_prompt | ChatOpenAI(
    openai_api_key=OPENAI_API_KEY, temperature=0, model_name="gpt-4"
)


def generate_ai_response(
        user_prompt: str,
        session_id: str,
        organization_type: str,
        your_role: str,
        organization_size: str,
        primary_security_focus: str,
        os_key: str,
        budget_range: str,
        country: str,
        state: str,
        region: str = "us-east-1"
) -> str:
    # 1) Retrieve more docs
    # docs = RETRIEVER.get_relevant_documents(user_prompt)

    # 2) Group into buckets by category & priority
    # buckets: Dict[str, Dict[str, list]] = {}
    # for d in docs:
    #     cat = d.metadata.get("category", "General")
    #     prio = categorize_tool_by_priority(d.page_content, primary_security_focus)
    #     entry = {
    #         "name": d.metadata["tool"],
    #         "priority": prio,
    #         "description": d.page_content.split(":", 1)[1].strip()
    #     }
    #     buckets.setdefault(cat, {"High": [], "Medium": [], "Low": []})
    #     buckets[cat][prio].append(entry)

    # 3) Pick top 3 categories by total tool count
    # top_cats = sorted(
    #     buckets.items(),
    #     key=lambda x: sum(len(v) for v in x[1].values()),
    #     reverse=True
    # )[:3]

    # 4) For each, pick one tool per priority (or placeholder)
    # recommendations = []
    # for cat_name, prios in top_cats:
    #     tools = []
    #     for level in ["Low", "Medium", "High"]:
    #         if prios[level]:
    #             tools.append(prios[level][0])
    #         else:
    #             tools.append({
    #                 "name": f"(no {level}‑priority tool found)",
    #                 "priority": level,
    #                 "description": ""
    #             })
    #     recommendations.append({
    #         "category": cat_name,
    #         "tools": tools
    #     })

    # 5) Build response skeleton
    # ts = datetime.datetime.now(datetime.timezone.utc).isoformat()
    # resp = {
    #     "session_id": session_id,
    #     "processing_timestamp": ts,
    #     "confidence_score": 90,
    #     "organization_type": organization_type,
    #     "os_key": os_key,
    #     "recommendations": recommendations,
    #     "errors": [],
    #     "next_steps": [
    #         f"Use Terraform to deploy these tools in AWS {region}.",
    #         "Monitor logs and alerts regularly.",
    #         "Ensure encryption and compliance settings are in place."
    #     ],
    #     "user_friendly_summary": (
    #         "We’ve selected three key areas of focus, each with a low-, "
    #         "medium-, and high‑priority tool. Deploy via Terraform in us‑east‑1."
    #     ),
    #     "compliance_frameworks": get_compliance_requirements(organization_type),
    #     "threat_landscape": {
    #         "phishing": "High risk due to human factors.",
    #         "malware": "Medium risk from third‑party software.",
    #         "data_breach": "High risk for sensitive data."
    #     }
    # }

    # 6) Patch the structured response for consistency and completeness
    # patched = patch_missing_fields(resp, ts, organization_type, primary_security_focus, os_key, organization_size, region)

    # 7) Generate the HTML table using the output_text_chain
    output_text_response = output_text_chain.invoke({
        "input": user_prompt,
        "session_id": session_id,
        "organization_type": organization_type,
        "your_role": your_role,
        "organization_size": organization_size,
        "primary_security_focus": primary_security_focus,
        "os_key": os_key,
        "budget_range": budget_range,
        "country": country,
        "state": state,
        "region": region,
    })
    html_table = output_text_response.content.strip()

    # 8) Return both HTML and JSON output
    return json.dumps({
        "output_text": html_table,
        "output_technical": None
    }, indent=2)



# Set up the LLM model (this assumes you are using OpenAI's GPT model)
llm = ChatOpenAI(openai_api_key=OPENAI_API_KEY, temperature=0, model_name="gpt-4")

# Create a template that will ask the LLM to assign priority dynamically
priority_prompt = PromptTemplate(
    input_variables=["tool_description", "user_input"],
    template="""
    Based on the description of a tool and the user's needs, please classify the tool into one of the following priorities:
    - High: Critical, urgent, or highly impactful for the user's security needs.
    - Medium: Moderately important but not critical.
    - Low: Less important or suitable for general use.

    Here is the tool description:
    {tool_description}

    The user's request is:
    {user_input}

    Please assign one of the following priorities to this tool:
    High, Medium, Low.
    """
)

# Create the LLM chain that will use the prompt
priority_chain = LLMChain(llm=llm, prompt=priority_prompt)


def categorize_tool_by_priority(description: str, user_input: str) -> str:
    # Call the LLM to classify the priority dynamically
    priority = priority_chain.run(tool_description=description, user_input=user_input)
    return priority.strip()  # Clean up any extra whitespace
