import pymongo

# MongoDB setup
client = pymongo.MongoClient("mongodb://localhost:27017")
db = client["Catalogue"]
collection = db["products"]

# File path
file_path = r"C:\Users\Latitude\Desktop\samurai\dojo_product_search_micro_service\formatted_productivity_data.txt"

def parse_txt_file(filepath):
    with open(filepath, 'r', encoding='utf-8') as file:
        lines = [line.strip() for line in file.readlines() if line.strip()]

    category = {}
    tools = []
    current_tool = {}
    section = None

    i = 0
    while i < len(lines):
        line = lines[i]

        if line.startswith("name:") and not category.get("name"):
            category["name"] = line.split(":", 1)[1].strip().strip('"')
        elif line.startswith("logo:") and not category.get("logo"):
            category["logo"] = line.split(":", 1)[1].strip().strip('"')
        elif line.startswith("tool"):
            if current_tool:
                tools.append(current_tool)
                current_tool = {}
            section = "tool"
        elif line.startswith("name:") and section == "tool":
            current_tool["name"] = line.split(":", 1)[1].strip().strip('"')
        elif line.startswith("logo:") and section == "tool":
            current_tool["logo"] = line.split(":", 1)[1].strip().strip('"')
        elif line.startswith("description:"):
            current_tool["description"] = line.split(":", 1)[1].strip().strip('"')
        elif line.startswith("features:"):
            section = "features"
            current_tool["features"] = []
        elif line.startswith("integrations:"):
            section = "integrations"
            current_tool["integration"] = []
        elif line.startswith("analytics:"):
            section = "analytics"
            current_tool["analytics"] = []
        elif section == "features":
            parts = [p.strip().strip('"') for p in line.split(",", 2)]
            if len(parts) == 3:
                current_tool["features"].append({
                    "title": parts[0],
                    "logo": parts[1],
                    "short_description": parts[2]
                })
        elif section == "integrations":
            parts = [p.strip().strip('"') for p in line.split(",", 2)]
            if len(parts) == 3:
                current_tool["integration"].append({
                    "name": parts[0],
                    "logo": parts[1],
                    "short_desc": parts[2]
                })
        elif section == "analytics":
            parts = [p.strip().strip('"') for p in line.split(",", 1)]
            if len(parts) == 2:
                current_tool["analytics"].append({
                    "name": parts[0],
                    "desc": parts[1]
                })
        i += 1

    if current_tool:
        tools.append(current_tool)

    # Final document structure
    document = {
        "category": {
            "name": category.get("name", ""),
            "logo": category.get("logo", ""),
            "tools": tools
        }
    }

    return document

# Process and insert into MongoDB
document = parse_txt_file(file_path)
if document and document.get("category", {}).get("tools"):
    result = collection.insert_one(document)
    print("Document inserted with _id:", result.inserted_id)
else:
    print("No valid data found in the file.")
