from typing import Dict, List, Optional

from app.services.tools.base import Tool


class ToolRegistry:
    """Registry for available tools."""

    def __init__(self):
        self._tools: Dict[str, Tool] = {}

    def register(self, tool: Tool) -> None:
        """Register a tool."""
        if tool.name in self._tools:
            raise ValueError(f"Tool '{tool.name}' is already registered")
        self._tools[tool.name] = tool

    def get(self, name: str) -> Optional[Tool]:
        """Get a tool by name."""
        return self._tools.get(name)

    def list_all(self) -> List[Dict[str, any]]:
        """List all registered tools with their metadata."""
        return [
            {
                "name": tool.name,
                "description": tool.description,
                "input_schema": tool.input_schema,
            }
            for tool in self._tools.values()
        ]

    def get_all(self) -> Dict[str, Tool]:
        """Get all tools."""
        return self._tools.copy()


# Global registry instance
registry = ToolRegistry()
