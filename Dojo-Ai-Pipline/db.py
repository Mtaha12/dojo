from pymongo import MongoClient

from response.response_functions import success, not_found

# MongoDB connection
client = MongoClient(
                    "mongodb+srv://alishba:alishba313@productcatalogue.wawxjhh.mongodb.net/",
                    tls=True,
                    tlsInsecure=True,  # This bypasses certificate validation
                    retryWrites=True,
                    connectTimeoutMS=30000,
                    socketTimeoutMS=30000,
                    serverSelectionTimeoutMS=30000,
                    maxPoolSize=10
                )
db = client["apollo_dojo_security_products"]
collection = db["products"]


def get_collection():
    """Returns the MongoDB collection for use in other files."""
    return collection


# Query with corrected collection reference
data = collection.find({"category.name": "productivity"})
#print("Total documents:", collection.count_documents({}))
# Print results
#for doc in data:
   # print(doc)

def search_multiple_categories(categories: list):
    if not categories:
        return None

    final_results = []

    for entry in categories:
        category_name = entry.get("category")
        requested_tools = entry.get("tools", [])

        # Fetch documents where any category name matches
        doc = collection.find_one({"categories.name": {"$regex": f"^{category_name}$", "$options": "i"}})

        if not doc:
            continue

        # Find the specific category inside the categories array
        matched_category = next(
            (cat for cat in doc.get("categories", []) if cat.get("name", "").lower() == category_name.lower()), None
        )

        if not matched_category:
            continue

        db_tools = {
            tool["name"].lower(): tool for tool in matched_category.get("tools", [])
        }

        matched_tools = []

        for tool_name in requested_tools[:3]:  # Limit to 3 tools per category
            t_lower = tool_name.lower()
            if t_lower in db_tools:
                matched_tools.append(db_tools[t_lower])

        if matched_tools:
            final_results.append({
                "category": category_name,
                "tools": matched_tools
            })

    return final_results if final_results else None
