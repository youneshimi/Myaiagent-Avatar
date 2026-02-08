from abc import ABC, abstractmethod
from typing import Any, Dict


class Tool(ABC):
    """Base interface for tools."""

    @property
    @abstractmethod
    def name(self) -> str:
        """Tool name (must be unique)."""
        pass

    @property
    @abstractmethod
    def description(self) -> str:
        """Tool description for LLM/selection."""
        pass

    @property
    @abstractmethod
    def input_schema(self) -> Dict[str, Any]:
        """JSON schema for tool input parameters."""
        pass

    @abstractmethod
    async def run(self, payload: Dict[str, Any], context: Dict[str, Any]) -> str:
        """
        Execute the tool.
        
        Args:
            payload: Tool input parameters (validated against input_schema)
            context: Additional context (e.g., session_id, user_message)
        
        Returns:
            Tool result as string
        """
        pass
