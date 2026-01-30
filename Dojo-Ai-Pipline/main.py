from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
import logging
import json

import uvicorn

# --- Local Imports ---
from middleware.security_check import check_headers, check_secret_key
from request.product_search_request import validate_all_fields
from request.get_product_tool_request import validate_multi_tool_payload

from response.response_functions import success, failed, unauthorized, forbidden, global_exception_error
from services.llama_model_integration import generate_ai_response, is_cybersecurity_related  # ✅ <-- uses OpenAI JSON model now
from services.neo4j_client import get_neo4j_db, close_neo4j_db  # ✅ Neo4j integration
from db import search_multiple_categories
from utils import logger

# ---------------------------------------------------------------------
# APP CONFIGURATION
# ---------------------------------------------------------------------
app = FastAPI(title="Dojo AI Pipeline", version="2.0", description="OpenAI JSON Product Search API")

# CORS Configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------
# APPLICATION LIFECYCLE
# ---------------------------------------------------------------------
@app.on_event("startup")
async def startup_event():
    """Initialize services on startup"""
    try:
        neo4j_db = get_neo4j_db()
        if neo4j_db.test_connection():
            logger.info("✅ Neo4j connected successfully")
        else:
            logger.warning("⚠️  Neo4j connection test failed")
    except Exception as e:
        logger.error(f"❌ Neo4j startup error: {e}")

@app.on_event("shutdown")
async def shutdown_event():
    """Cleanup on shutdown"""
    logger.info("Shutting down services...")
    close_neo4j_db()

# ---------------------------------------------------------------------
# NEO4J PRODUCT ENDPOINTS
# ---------------------------------------------------------------------
@app.post("/api/neo4j/product-search")
async def neo4j_product_search(request: Request):
    """
    Search products from Neo4j database with AI-powered recommendations
    """
    try:
        # Validate API key
        api_key = request.headers.get("secret_key")
        if not check_secret_key(api_key):
            logger.warning("Invalid secret key used")
            return JSONResponse(content=unauthorized("Invalid secret key"), status_code=401)
        
        body = await request.json()
        prompt = body.get("prompt", body.get("user_prompt", ""))
        use_case = body.get("use_case", "")
        budget = body.get("budget", body.get("budget_range", "medium"))
        category = body.get("category", "")
        limit = body.get("limit", 10)
        
        if not prompt:
            return JSONResponse(
                content=failed("Prompt is required"),
                status_code=400
            )
        
        # Get Neo4j database
        neo4j_db = get_neo4j_db()
        
        # Search products
        products = neo4j_db.get_recommendations(
            user_prompt=prompt,
            budget=budget,
            use_case=use_case if use_case else None,
            limit=limit
        )
        
        if not products:
            return JSONResponse(
                content=success(
                    message="No products found matching your criteria. Try adjusting your search.",
                    data={"products": [], "total": 0}
                ),
                status_code=200
            )
        
        # Generate AI analysis of recommendations
        product_summaries = "\n".join([
            f"- {p['name']} by {p['vendor']} ({p['category']}): Rating {p['rating']}/5.0, ${p['price']}/{p['pricing_model']}"
            for p in products[:5]
        ])
        
        ai_analysis = f"""Based on your query "{prompt}", I recommend these cybersecurity products:

{product_summaries}

These products match your requirements and budget range."""
        
        response_data = {
            "products": products,
            "total": len(products),
            "ai_analysis": ai_analysis,
            "search_criteria": {
                "prompt": prompt,
                "use_case": use_case,
                "budget": budget,
                "category": category
            }
        }
        
        logger.info(f"✅ Found {len(products)} products for: {prompt}")
        return JSONResponse(
            content=success(
                message="Products found successfully",
                data=response_data
            ),
            status_code=200
        )
        
    except Exception as e:
        logger.error(f"Neo4j product search error: {str(e)}", exc_info=True)
        return JSONResponse(
            content=global_exception_error(str(e)),
            status_code=500
        )

@app.get("/api/neo4j/product/{product_id}")
async def get_product_details(product_id: str, request: Request):
    """Get full product details by ID"""
    try:
        api_key = request.headers.get("secret_key")
        if not check_secret_key(api_key):
            return JSONResponse(content=unauthorized("Invalid secret key"), status_code=401)
        
        neo4j_db = get_neo4j_db()
        product = neo4j_db.get_product_by_id(product_id)
        
        if not product:
            return JSONResponse(
                content=failed(f"Product {product_id} not found"),
                status_code=404
            )
        
        return JSONResponse(
            content=success(message="Product details retrieved", data=product),
            status_code=200
        )
        
    except Exception as e:
        logger.error(f"Get product error: {str(e)}", exc_info=True)
        return JSONResponse(
            content=global_exception_error(str(e)),
            status_code=500
        )

@app.get("/api/neo4j/categories")
async def get_categories(request: Request):
    """Get all product categories"""
    try:
        api_key = request.headers.get("secret_key")
        if not check_secret_key(api_key):
            return JSONResponse(content=unauthorized("Invalid secret key"), status_code=401)
        
        neo4j_db = get_neo4j_db()
        categories = neo4j_db.get_all_categories()
        
        return JSONResponse(
            content=success(message="Categories retrieved", data=categories),
            status_code=200
        )
        
    except Exception as e:
        logger.error(f"Get categories error: {str(e)}", exc_info=True)
        return JSONResponse(
            content=global_exception_error(str(e)),
            status_code=500
        )

@app.get("/api/neo4j/use-cases")
async def get_use_cases(request: Request):
    """Get all security use cases"""
    try:
        api_key = request.headers.get("secret_key")
        if not check_secret_key(api_key):
            return JSONResponse(content=unauthorized("Invalid secret key"), status_code=401)
        
        neo4j_db = get_neo4j_db()
        use_cases = neo4j_db.get_all_use_cases()
        
        return JSONResponse(
            content=success(message="Use cases retrieved", data=use_cases),
            status_code=200
        )
        
    except Exception as e:
        logger.error(f"Get use cases error: {str(e)}", exc_info=True)
        return JSONResponse(
            content=global_exception_error(str(e)),
            status_code=500
        )

@app.get("/api/neo4j/stats")
async def get_database_stats(request: Request):
    """Get Neo4j database statistics"""
    try:
        api_key = request.headers.get("secret_key")
        if not check_secret_key(api_key):
            return JSONResponse(content=unauthorized("Invalid secret key"), status_code=401)
        
        neo4j_db = get_neo4j_db()
        stats = neo4j_db.get_database_stats()
        
        return JSONResponse(
            content=success(message="Database stats retrieved", data=stats),
            status_code=200
        )
        
    except Exception as e:
        logger.error(f"Get stats error: {str(e)}", exc_info=True)
        return JSONResponse(
            content=global_exception_error(str(e)),
            status_code=500
        )

# ---------------------------------------------------------------------
# PRODUCT SEARCH ENDPOINT
# ---------------------------------------------------------------------
@app.post("/api/product-search")
async def generate_response(request: Request):
    """
    Main endpoint for generating product recommendations and structured JSON output.
    """
    try:
        # 1️⃣ Validate host header
        host = request.headers.get("host")
        if not check_headers(host):
            logger.warning(f"Unauthorized host access attempt: {host}")
            return JSONResponse(content=forbidden("Unauthorized host"), status_code=403)

        # 2️⃣ Validate API key
        api_key = request.headers.get("secret_key")
        if not check_secret_key(api_key):
            logger.warning("Invalid secret key used")
            return JSONResponse(content=unauthorized("Invalid secret key"), status_code=401)

        # 3️⃣ Parse and validate request body
        body = await request.json()
        valid, message = validate_all_fields(body)
        if not valid:
            logger.warning(f"Validation failed: {message}")
            return JSONResponse(content=failed(message), status_code=400)
            
        # 3️⃣-B Verify the prompt is cybersecurity-related
        user_prompt = body.get("user_prompt", "")
        if not is_cybersecurity_related(user_prompt):
            logger.warning(f"Non-cybersecurity prompt rejected: {user_prompt}")
            return JSONResponse(
                content=failed("I can only assist with cybersecurity-related inquiries. Please provide a question related to cybersecurity products, solutions, or best practices."), 
                status_code=400
            )

        # 4️⃣ Extract required fields
        session_id = body.get("session_id")
        os_key = body.get("operating_system")
        if not session_id:
            logger.warning("Missing session_id")
            return JSONResponse(content=failed("session_id is required"), status_code=400)

        logger.info(f"🧠 Received prompt for session_id={session_id}, os_key={os_key}")

        # 5️⃣ Call AI JSON generation (OpenAI)
        ai_response = generate_ai_response(
            user_prompt=body.get("user_prompt"),
            session_id=session_id,
            organization_type=body.get("organization_type"),
            your_role=body.get("your_role"),
            organization_size=body.get("organization_size"),
            primary_security_focus=body.get("primary_security_focus"),
            budget_range=body.get("budget_range"),
            country=body.get("country"),
            state=body.get("state"),
            os_key=os_key
        )

        # 6️⃣ Parse JSON result (guaranteed JSON from OpenAI)
        parsed = json.loads(ai_response)

        # Detect if AI failed gracefully
        if isinstance(parsed, dict) and parsed.get("status") == "error":
            logger.error(f"AI Integration failed: {parsed.get('message')}")
            return JSONResponse(content=parsed, status_code=500)

        # 7️⃣ Success
        logger.info(f"✅ AI response successfully generated for session_id={session_id}")
        return JSONResponse(content=parsed, status_code=200)

    except Exception as e:
        logger.error(f"💥 Unhandled exception: {str(e)}", exc_info=True)
        return JSONResponse(content=global_exception_error(str(e)), status_code=500)

# ---------------------------------------------------------------------
# UTILITY ENDPOINTS
# ---------------------------------------------------------------------
@app.get("/api/status")
def get_status():
    """Simple health-check endpoint."""
    return JSONResponse(content=success("Service is running"), status_code=200)

@app.get("/")
def root():
    """Root route"""
    return {"message": "Welcome to the Dojo AI Pipeline API"}

# ---------------------------------------------------------------------
# MULTI TOOL SEARCH ENDPOINT
# ---------------------------------------------------------------------
@app.post("/api/get-product-tools")
async def multi_tool_search(request: Request):
    """
    Allows searching across multiple product categories simultaneously.
    """
    try:
        api_key = request.headers.get("secret_key")
        if not check_secret_key(api_key):
            logger.warning("Invalid secret key used")
            return JSONResponse(content=unauthorized("Invalid secret key"), status_code=401)

        body = await request.json()

        valid, result = validate_multi_tool_payload(body)
        if not valid:
            logger.warning(f"Validation failed: {result}")
            return JSONResponse(content=failed("Invalid Payload"), status_code=400)

        categories_input = result.categories
        results = search_multiple_categories([cat.dict() for cat in categories_input])

        if results is None:
            return JSONResponse(content=success(message="No matching tools found.", data=None), status_code=200)

        return JSONResponse(content=success(message="Tool search completed across categories.", data=results), status_code=200)

    except Exception as e:
        logger.error(f"Exception occurred: {str(e)}", exc_info=True)
        return JSONResponse(content=global_exception_error(str(e)), status_code=500)


# ---------------------------------------------------------------------
# ENTRY POINT
# ---------------------------------------------------------------------
if __name__ == "__main__":
    import os
    host = os.getenv("HOST", "0.0.0.0")
    port = int(os.getenv("PORT", 6000))
    workers = int(os.getenv("WORKERS", 2))
    
    uvicorn.run("main:app", host=host, port=port, reload=False)
