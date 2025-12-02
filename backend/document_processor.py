"""Document processing utilities for extracting text from various file formats."""

import io
from pypdf import PdfReader
from docx import Document
from typing import Optional


def extract_text_from_pdf(file_content: bytes) -> str:
    """Extract text from PDF file."""
    try:
        pdf_file = io.BytesIO(file_content)
        reader = PdfReader(pdf_file)
        text = ""
        for page in reader.pages:
            text += page.extract_text() + "\n"
        return text.strip()
    except Exception as e:
        raise ValueError(f"Failed to extract text from PDF: {str(e)}")


def extract_text_from_docx(file_content: bytes) -> str:
    """Extract text from DOCX file."""
    try:
        docx_file = io.BytesIO(file_content)
        doc = Document(docx_file)
        text = "\n".join([paragraph.text for paragraph in doc.paragraphs])
        return text.strip()
    except Exception as e:
        raise ValueError(f"Failed to extract text from DOCX: {str(e)}")


def extract_text_from_txt(file_content: bytes) -> str:
    """Extract text from TXT file."""
    try:
        return file_content.decode('utf-8').strip()
    except UnicodeDecodeError:
        # Try with different encoding
        try:
            return file_content.decode('latin-1').strip()
        except Exception as e:
            raise ValueError(f"Failed to decode text file: {str(e)}")


def extract_text_from_document(file_content: bytes, filename: str) -> str:
    """
    Extract text from document based on file extension.
    
    Args:
        file_content: Binary content of the file
        filename: Name of the file with extension
        
    Returns:
        Extracted text content
    """
    filename_lower = filename.lower()
    
    if filename_lower.endswith('.pdf'):
        return extract_text_from_pdf(file_content)
    elif filename_lower.endswith('.docx'):
        return extract_text_from_docx(file_content)
    elif filename_lower.endswith('.txt'):
        return extract_text_from_txt(file_content)
    else:
        raise ValueError(f"Unsupported file format: {filename}. Supported formats: PDF, DOCX, TXT")


def get_document_summary(text: str, max_chars: int = 500) -> str:
    """Get a brief summary of the document text."""
    if len(text) <= max_chars:
        return text
    return text[:max_chars] + "..."
