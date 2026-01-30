from pydantic import BaseModel, Field, Extra, ValidationError
from typing import List



class CategoryInput(BaseModel):
    category: str = Field(..., min_length=1)
    tools: List[str] = Field(..., min_length=1)


class MultiCategoryRequest(BaseModel):
    categories: List[CategoryInput] = Field(..., min_length=1)


def validate_multi_tool_payload(data: dict):
    try:
        parsed = MultiCategoryRequest(**data)
        return True, parsed
    except ValidationError as e:
        return False, e.errors()








