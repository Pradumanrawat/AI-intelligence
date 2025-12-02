"""AI service for document analysis using Emergent LLM integration."""

import os
from dotenv import load_dotenv
from emergentintegrations.llm.chat import LlmChat, UserMessage
from typing import Dict, List
import json

# Load environment variables
load_dotenv()

# Get API key with fallback
EMERGENT_LLM_KEY = os.getenv('EMERGENT_LLM_KEY', '')

if not EMERGENT_LLM_KEY:
    raise ValueError("EMERGENT_LLM_KEY not found in environment variables")


class AIDocumentAnalyzer:
    """AI-powered document analyzer using OpenAI GPT."""
    
    def __init__(self):
        self.model = "gpt-4o-mini"
        self.provider = "openai"
    
    async def analyze_document(self, document_text: str, document_name: str) -> Dict[str, any]:
        """
        Analyze document and extract key insights.
        
        Args:
            document_text: Full text content of the document
            document_name: Name of the document
            
        Returns:
            Dictionary with analysis results
        """
        # Create a chat instance for document analysis
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"analysis_{document_name}",
            system_message="You are an expert document analyzer. Analyze documents and provide structured insights."
        ).with_model(self.provider, self.model)
        
        # Create analysis prompt
        analysis_prompt = f"""Analyze the following document and provide a comprehensive analysis in JSON format:

Document: {document_name}

Content:
{document_text[:8000]}  # Limit content to avoid token limits

Please provide the analysis in the following JSON structure:
{{
    "summary": "A concise 2-3 sentence summary of the document",
    "key_points": ["point 1", "point 2", "point 3", "point 4", "point 5"],
    "main_topics": ["topic 1", "topic 2", "topic 3"],
    "entities": ["entity 1", "entity 2", "entity 3"],
    "sentiment": "positive/neutral/negative",
    "document_type": "type of document (e.g., report, article, contract, etc.)",
    "complexity": "easy/medium/complex"
}}

Respond ONLY with valid JSON, no additional text."""
        
        user_message = UserMessage(text=analysis_prompt)
        response = await chat.send_message(user_message)
        
        # Parse JSON response
        try:
            # Clean response and parse JSON
            response_text = response.strip()
            if response_text.startswith("```json"):
                response_text = response_text[7:]
            if response_text.startswith("```"):
                response_text = response_text[3:]
            if response_text.endswith("```"):
                response_text = response_text[:-3]
            
            analysis_result = json.loads(response_text.strip())
            return analysis_result
        except json.JSONDecodeError:
            # Fallback: return raw response in a structured format
            return {
                "summary": response[:500],
                "key_points": ["Analysis completed"],
                "main_topics": ["Document Analysis"],
                "entities": [],
                "sentiment": "neutral",
                "document_type": "unknown",
                "complexity": "medium"
            }
    
    async def chat_with_document(
        self, 
        document_text: str, 
        question: str, 
        document_name: str,
        chat_history: List[Dict[str, str]] = None
    ) -> str:
        """
        Answer questions about a document using AI.
        
        Args:
            document_text: Full text content of the document
            question: User's question about the document
            document_name: Name of the document
            chat_history: Previous chat messages (optional)
            
        Returns:
            AI-generated answer
        """
        # Create a chat instance
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"chat_{document_name}",
            system_message=f"""You are a helpful AI assistant that answers questions about documents. 
You have access to the document "{document_name}". 
Answer questions accurately based on the document content. 
If information is not in the document, clearly state that."""
        ).with_model(self.provider, self.model)
        
        # Build context with document
        context = f"""Document: {document_name}

Content:
{document_text[:10000]}  # Limit to avoid token limits

---

"""
        
        # Add chat history if available
        if chat_history:
            for msg in chat_history[-5:]:  # Last 5 messages for context
                role = msg.get('role', 'user')
                content = msg.get('content', '')
                context += f"{role.capitalize()}: {content}\n"
        
        # Add current question
        full_prompt = f"{context}\nUser: {question}\n\nAnswer based on the document content:"
        
        user_message = UserMessage(text=full_prompt)
        response = await chat.send_message(user_message)
        
        return response


# Create a singleton instance
ai_analyzer = AIDocumentAnalyzer()
