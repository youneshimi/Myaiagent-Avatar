from datetime import datetime
from typing import Any, Dict

from app.services.tools.base import Tool


class GetTimeTool(Tool):
    """Tool to get current server time."""

    @property
    def name(self) -> str:
        return "get_time"

    @property
    def description(self) -> str:
        return "Get the current server time"

    @property
    def input_schema(self) -> Dict[str, Any]:
        return {
            "type": "object",
            "properties": {},
            "required": [],
        }

    async def run(self, payload: Dict[str, Any], context: Dict[str, Any]) -> str:
        """Return current server time."""
        return datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S UTC")


class CalculatorAddTool(Tool):
    """Tool to add two numbers."""

    @property
    def name(self) -> str:
        return "calculator_add"

    @property
    def description(self) -> str:
        return "Add two numbers together"

    @property
    def input_schema(self) -> Dict[str, Any]:
        return {
            "type": "object",
            "properties": {
                "a": {
                    "type": "number",
                    "description": "First number",
                },
                "b": {
                    "type": "number",
                    "description": "Second number",
                },
            },
            "required": ["a", "b"],
        }

    async def run(self, payload: Dict[str, Any], context: Dict[str, Any]) -> str:
        """Add two numbers."""
        a = payload.get("a")
        b = payload.get("b")
        if a is None or b is None:
            return "Error: Missing required parameters 'a' and 'b'"
        try:
            result = float(a) + float(b)
            return str(result)
        except (ValueError, TypeError) as e:
            return f"Error: Invalid numbers - {str(e)}"
