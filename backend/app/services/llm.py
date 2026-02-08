from typing import Dict, Optional, Tuple

from app.config import settings
from app.services.tools.selector import detect_tool_call, execute_tool_call


async def get_llm_reply(
    user_text: str, context: Optional[Dict[str, any]] = None
) -> Tuple[str, Optional[str], Optional[str]]:
    """
    Get LLM reply with optional tool calling.
    
    Returns:
        Tuple of (reply_text, tool_name, tool_result)
        tool_name and tool_result are None if no tool was called
    """
    context = context or {}
    
    # Phase 2: Check if a tool should be called
    tool_call = detect_tool_call(user_text)
    
    if tool_call:
        tool_name, tool_payload = tool_call
        tool_result = await execute_tool_call(tool_name, tool_payload, context)
        
        # Generate reply that includes tool result
        if not settings.openai_api_key:
            # Mock response with tool result
            reply_text = f"I used the {tool_name} tool. Result: {tool_result}"
        else:
            # Phase 3+: Real LLM with tool result
            reply_text = f"I used the {tool_name} tool. Result: {tool_result}"
        
        return reply_text, tool_name, tool_result
    
    # No tool call, regular reply
    if not settings.openai_api_key:
        return f"Echo: {user_text}", None, None
    
    # Phase 3+: Real LLM integration
    return f"Echo: {user_text}", None, None
