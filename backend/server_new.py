from fastapi import FastAPI, APIRouter, UploadFile, File, HTTPException
from fastapi.responses import JSONResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, Dict
import uuid
from datetime import datetime, timezone

# Import document processing and AI services
from document_processor import extract_text_from_document, get_document_summary
from ai_service import ai_analyzer

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Collections
documents_collection = db.documents
chats_collection = db.chats

# Create the main app
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")


# Define Models
class Document(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    filename: str
    file_size: int
    content_type: str
    extracted_text: str
    text_preview: str
    upload_date: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    analysis: Optional[Dict] = None


class DocumentUploadResponse(BaseModel):
    id: str
    filename: str
    file_size: int
    message: str


class AnalysisRequest(BaseModel):
    document_id: str


class ChatMessage(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    document_id: str
    role: str  # 'user' or 'assistant'
    content: str
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class ChatRequest(BaseModel):
    document_id: str
    question: str


class ChatResponse(BaseModel):
    answer: str
    timestamp: datetime


# Routes
@api_router.get("/")
async def root():
    return {"message": "AI Document Intelligence Platform API"}


@api_router.get("/health")
async def health_check():
    return {"status": "healthy", "service": "AI Document Intelligence Platform"}


@api_router.post("/documents/upload", response_model=DocumentUploadResponse)
async def upload_document(file: UploadFile = File(...)):
    """Upload and process a document (PDF, DOCX, TXT)."""
    try:
        # Validate file type
        allowed_extensions = ['.pdf', '.docx', '.txt']
        file_ext = os.path.splitext(file.filename)[1].lower()
        
        if file_ext not in allowed_extensions:
            raise HTTPException(
                status_code=400, 
                detail=f"Unsupported file type. Allowed: {', '.join(allowed_extensions)}"
            )
        
        # Read file content
        file_content = await file.read()
        file_size = len(file_content)
        
        # Validate file size (max 10MB)
        max_size = 10 * 1024 * 1024  # 10MB
        if file_size > max_size:
            raise HTTPException(
                status_code=400,
                detail="File too large. Maximum size is 10MB"
            )
        
        # Extract text from document
        try:
            extracted_text = extract_text_from_document(file_content, file.filename)
        except ValueError as e:
            raise HTTPException(status_code=400, detail=str(e))
        
        if not extracted_text or len(extracted_text.strip()) < 10:
            raise HTTPException(
                status_code=400,
                detail="Could not extract meaningful text from document"
            )
        
        # Create document record
        document = Document(
            filename=file.filename,
            file_size=file_size,
            content_type=file.content_type or 'application/octet-stream',
            extracted_text=extracted_text,
            text_preview=get_document_summary(extracted_text, 300)
        )
        
        # Save to database
        doc_dict = document.model_dump()
        doc_dict['upload_date'] = doc_dict['upload_date'].isoformat()
        
        await documents_collection.insert_one(doc_dict)
        
        return DocumentUploadResponse(
            id=document.id,
            filename=document.filename,
            file_size=document.file_size,
            message="Document uploaded and processed successfully"
        )
        
    except HTTPException:
        raise
    except Exception as e:
        logging.error(f"Error uploading document: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to upload document: {str(e)}")


@api_router.get("/documents", response_model=List[Document])
async def list_documents():
    """Get all uploaded documents."""
    try:
        documents = await documents_collection.find({}, {"_id": 0}).to_list(1000)
        
        # Convert ISO string timestamps back to datetime objects
        for doc in documents:
            if isinstance(doc.get('upload_date'), str):
                doc['upload_date'] = datetime.fromisoformat(doc['upload_date'])
        
        return documents
    except Exception as e:
        logging.error(f"Error fetching documents: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to fetch documents")


@api_router.get("/documents/{document_id}", response_model=Document)
async def get_document(document_id: str):
    """Get a specific document by ID."""
    try:
        doc = await documents_collection.find_one({"id": document_id}, {"_id": 0})
        
        if not doc:
            raise HTTPException(status_code=404, detail="Document not found")
        
        # Convert ISO string timestamp back to datetime
        if isinstance(doc.get('upload_date'), str):
            doc['upload_date'] = datetime.fromisoformat(doc['upload_date'])
        
        return doc
    except HTTPException:
        raise
    except Exception as e:
        logging.error(f"Error fetching document: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to fetch document")


@api_router.post("/documents/{document_id}/analyze")
async def analyze_document(document_id: str):
    """Analyze a document using AI to extract insights."""
    try:
        # Get document
        doc = await documents_collection.find_one({"id": document_id}, {"_id": 0})
        
        if not doc:
            raise HTTPException(status_code=404, detail="Document not found")
        
        # Check if already analyzed
        if doc.get('analysis'):
            return {
                "message": "Document already analyzed",
                "analysis": doc['analysis']
            }
        
        # Perform AI analysis
        analysis_result = await ai_analyzer.analyze_document(
            doc['extracted_text'],
            doc['filename']
        )
        
        # Update document with analysis
        await documents_collection.update_one(
            {"id": document_id},
            {"$set": {"analysis": analysis_result}}
        )
        
        return {
            "message": "Document analyzed successfully",
            "analysis": analysis_result
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logging.error(f"Error analyzing document: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to analyze document: {str(e)}")


@api_router.post("/documents/{document_id}/chat", response_model=ChatResponse)
async def chat_with_document(document_id: str, request: ChatRequest):
    """Ask questions about a document."""
    try:
        # Validate document_id matches request
        if document_id != request.document_id:
            raise HTTPException(status_code=400, detail="Document ID mismatch")
        
        # Get document
        doc = await documents_collection.find_one({"id": document_id}, {"_id": 0})
        
        if not doc:
            raise HTTPException(status_code=404, detail="Document not found")
        
        # Get chat history for context
        chat_history_docs = await chats_collection.find(
            {"document_id": document_id}
        ).sort("timestamp", -1).limit(10).to_list(10)
        
        # Convert to list of dicts
        chat_history = [
            {"role": msg['role'], "content": msg['content']}
            for msg in reversed(chat_history_docs)
        ]
        
        # Get AI response
        answer = await ai_analyzer.chat_with_document(
            doc['extracted_text'],
            request.question,
            doc['filename'],
            chat_history
        )
        
        # Save user message
        user_message = ChatMessage(
            document_id=document_id,
            role='user',
            content=request.question
        )
        user_msg_dict = user_message.model_dump()
        user_msg_dict['timestamp'] = user_msg_dict['timestamp'].isoformat()
        await chats_collection.insert_one(user_msg_dict)
        
        # Save assistant message
        assistant_message = ChatMessage(
            document_id=document_id,
            role='assistant',
            content=answer
        )
        assistant_msg_dict = assistant_message.model_dump()
        assistant_msg_dict['timestamp'] = assistant_msg_dict['timestamp'].isoformat()
        await chats_collection.insert_one(assistant_msg_dict)
        
        return ChatResponse(
            answer=answer,
            timestamp=assistant_message.timestamp
        )
        
    except HTTPException:
        raise
    except Exception as e:
        logging.error(f"Error in document chat: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to process chat: {str(e)}")


@api_router.get("/documents/{document_id}/chat/history")
async def get_chat_history(document_id: str):
    """Get chat history for a document."""
    try:
        # Verify document exists
        doc = await documents_collection.find_one({"id": document_id}, {"_id": 0})
        if not doc:
            raise HTTPException(status_code=404, detail="Document not found")
        
        # Get chat history
        chat_messages = await chats_collection.find(
            {"document_id": document_id},
            {"_id": 0}
        ).sort("timestamp", 1).to_list(1000)
        
        # Convert timestamps
        for msg in chat_messages:
            if isinstance(msg.get('timestamp'), str):
                msg['timestamp'] = datetime.fromisoformat(msg['timestamp'])
        
        return {"messages": chat_messages}
        
    except HTTPException:
        raise
    except Exception as e:
        logging.error(f"Error fetching chat history: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to fetch chat history")


@api_router.delete("/documents/{document_id}")
async def delete_document(document_id: str):
    """Delete a document and its chat history."""
    try:
        # Delete document
        result = await documents_collection.delete_one({"id": document_id})
        
        if result.deleted_count == 0:
            raise HTTPException(status_code=404, detail="Document not found")
        
        # Delete associated chat messages
        await chats_collection.delete_many({"document_id": document_id})
        
        return {"message": "Document deleted successfully"}
        
    except HTTPException:
        raise
    except Exception as e:
        logging.error(f"Error deleting document: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to delete document")


# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
