from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
import logging
import json
import uvicorn

from middleware.security_check import check_headers, check_secret_key
from request.product_search_request import validate_all_fields
from request.get_product_tool_request import validate_multi_tool_payload

from response.response_functions import success, failed, unauthorized, forbidden, global_exception_error
from services.llama_model_integration import generate_ai_response
from db import search_multiple_categories
from utils import logger

app = FastAPI()
# CORS Configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

logger = logging.getLogger(__name__)

@app.post("/api/product-search")
async def generate_response(request: Request):
    try:
        # Step 1: Validate host header
        host = request.headers.get("host")
        if not check_headers(host):
            logger.warning(f"Unauthorized host access attempt: {host}")
            return JSONResponse(content=forbidden("Unauthorized host"), status_code=403)

        # Step 2: Validate secret key
        api_key = request.headers.get("secret_key")
        if not check_secret_key(api_key):
            logger.warning("Invalid secret key used")
            return JSONResponse(content=unauthorized("Invalid secret key"), status_code=401)

        # Step 3: Parse and validate request body
        body = await request.json()
        valid, message = validate_all_fields(body)
        if not valid:
            logger.warning(f"Validation failed: {message}")
            return JSONResponse(content=failed(message), status_code=400)

        # Step 4: Extract required fields
        session_id = body.get("session_id")
        os_key = body.get("os_key")
        if not session_id:
            logger.warning("Missing session_id")
            return JSONResponse(content=failed("session_id is required"), status_code=400)

        logger.info(f"Received prompt for session_id={session_id}, os_key={os_key}")

        # Step 5: Call AI integration
        ai_response = generate_ai_response(
            user_prompt=body.get("user_prompt"),
            session_id=session_id,
            organization_type=body.get("organization_type"),
            your_role=body.get("your_role"),
            organization_size=body.get("organization_size"),
            primary_security_focus=body.get("primary_security_focus"),
            os_key=os_key
        )

        # Step 6: Parse and handle AI response
        parsed = json.loads(ai_response)
        if isinstance(parsed, dict) and parsed.get("status") == "error":
            logger.error(f"AI Integration failed: {parsed.get('message')}")
            return JSONResponse(content=ai_response, status_code=500)

        # Step 7: Success response
        logger.info(f"AI response successfully generated for session_id={session_id}")
        return JSONResponse(content=success("AI response successfully generated", parsed), status_code=200)

    except Exception as e:
        logger.error(f"Unhandled exception: {str(e)}", exc_info=True)
        return JSONResponse(content=global_exception_error(str(e)), status_code=500)

@app.get("/api/status")
def get_status():
    return JSONResponse(content=success("Service is running"), status_code= 200)

@app.get("/")
def root():
    return {"message": "Welcome to the root route!"}


@app.post("/api/get-product-tools")
async def multi_tool_search(request: Request):
    try:
        api_key = request.headers.get("secret_key")
        if not check_secret_key(api_key):
            logger.warning("Invalid secret key used")
            return JSONResponse(content=unauthorized("Invalid secret key"), status_code=401)

        body = await request.json()

        # Validate incoming body
        valid, result = validate_multi_tool_payload(body)
        if not valid:
            logger.warning(f"Validation failed: {result}")
            return JSONResponse(content=failed("Invalid Payload"), status_code=400)

        # Access parsed and validated data
        categories_input = result.categories

        # Pass only cleaned data to search function
        results = search_multiple_categories([cat.dict() for cat in categories_input])

        if results is None:
            return JSONResponse(content=success(message="No matching tools found.", data=None), status_code=200)

        return JSONResponse(content=success(message="Tool search completed across categories.", data=results), status_code=200)

    except Exception as e:
        logger.error(f"Exception occurred: {str(e)}", exc_info=True)
        return JSONResponse(content=global_exception_error(str(e)), status_code=500)


if __name__ == "__main__":
    uvicorn.run("main:app", host="localhost", port=9000, reload=True)