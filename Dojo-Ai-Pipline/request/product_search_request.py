from pydantic import BaseModel, Field, Extra, ValidationError
from typing import Optional, Tuple, Union, List


class ProductSearchRequest(BaseModel):
    # Required Fields
    organization_type: str = Field(..., min_length=1)
    your_role: str = Field(..., min_length=1)
    organization_size: str = Field(..., min_length=1)
    primary_security_focus: str = Field(..., min_length=1)
    user_prompt: str = Field(..., min_length=1)
    session_id: str = Field(..., min_length=1)
    operating_system: str = Field(..., description="Operating system key for the product search")

    # How to Define Optional Fields
    #organization_size: Optional[str] = None


def validate_all_fields(data: dict) -> Tuple[bool, Union[ProductSearchRequest, list]]:
    """
    Validates the incoming dictionary using ProductSearchRequest model.

    Returns:
        (True, parsed_model) if valid
        (False, error_list) if invalid
    """
    try:
        parsed = ProductSearchRequest(**data)
        return True, parsed
    except ValidationError as e:
        return False, e.errors()

