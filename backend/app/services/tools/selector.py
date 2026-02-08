import re
from typing import Dict, Optional, Tuple

from app.services.tools.registry import registry


def detect_tool_call(user_text: str) -> Optional[Tuple[str, Dict[str, any]]]:
    """
    Deterministic rule-based tool selection (Phase 2).
    
    Rules:
    - If message contains "time" -> call get_time
    - If message contains "add" and numbers -> call calculator_add
    
    Returns:
        Tuple of (tool_name, payload) or None
    """
    user_text_lower = user_text.lower()
    
    # Rule 1: get_time
    if "time" in user_text_lower:
        return ("get_time", {})
    
    # Rule 2: calculator_add
    if "add" in user_text_lower:
        # Extract numbers from the message
        numbers = re.findall(r'-?\d+\.?\d*', user_text)
        if len(numbers) >= 2:
            try:
                a = float(numbers[0])
                b = float(numbers[1])
                return ("calculator_add", {"a": a, "b": b})
            except ValueError:
                pass
    
    return None


async def execute_tool_call(
    tool_name: str, payload: Dict[str, any], context: Dict[str, any]
) -> str:
    """
    Execute a tool call.
    
    Args:
        tool_name: Name of the tool to call
        payload: Tool input parameters
        context: Additional context (session_id, user_message, etc.)
    
    Returns:
        Tool result as string
    """
    tool = registry.get(tool_name)
    if not tool:
        return f"Error: Tool '{tool_name}' not found"
    
    try:
        result = await tool.run(payload, context)
        return result
    except Exception as e:
        return f"Error executing tool '{tool_name}': {str(e)}"
