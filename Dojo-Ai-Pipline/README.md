# dojo_product_search_micro_service
This is a secure, modular FastAPI microservice that integrates with OpenAI using LangChain. It supports request validation, secret key authentication, domain checks, and AI-powered responses.

## Project Setup

**1. Install Dependencies**

Before running the app, make sure you have Python 3.10+ and pip installed.

Install all required packages using:

  **pip install -r requirements.txt**

  ## Run the Project

  Launch the FastAPI server using Uvicorn and run this command in the terminal.

  **uvicorn main:app --reload --port 6000**

  --reload: Enables live reloading on code changes (for development)
  
  --port 6000: Runs the app on http://localhost:6000
  
 ## How to Use

 **Test with Postman**

 Send a POST request to:
 
**Required Headers**

 {
  "secret_key": "<your-encoded-secret-key>",
  "Content-Type": "application/json"
}

**Encoded Key for Testing**

 ENCODED_KEY = "WGEyUHExVXpFcll3MDhGYjd0NE5HbFZjTTlLZFFqSGI="
**Sample JSON Body**

{
  "organization_type": "Education",
  "your_role": "Security Analyst",
  "organization_size": "100-200",
  "primary_security_focus": "Cloud Security",
  "user_prompt": "What are common cybersecurity risks in schools?"
}



  

  
# product-search-microservice
