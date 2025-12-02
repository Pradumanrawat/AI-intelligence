import axios from "axios";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export const documentsApi = {
  // Upload a document
  uploadDocument: async (file) => {
    const formData = new FormData();
    formData.append("file", file);
    
    const response = await axios.post(`${API}/documents/upload`, formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
    return response.data;
  },

  // Get all documents
  getAllDocuments: async () => {
    const response = await axios.get(`${API}/documents`);
    return response.data;
  },

  // Get single document
  getDocument: async (documentId) => {
    const response = await axios.get(`${API}/documents/${documentId}`);
    return response.data;
  },

  // Analyze document
  analyzeDocument: async (documentId) => {
    const response = await axios.post(`${API}/documents/${documentId}/analyze`);
    return response.data;
  },

  // Chat with document
  chatWithDocument: async (documentId, question) => {
    const response = await axios.post(`${API}/documents/${documentId}/chat`, {
      document_id: documentId,
      question: question,
    });
    return response.data;
  },

  // Get chat history
  getChatHistory: async (documentId) => {
    const response = await axios.get(`${API}/documents/${documentId}/chat/history`);
    return response.data;
  },

  // Delete document
  deleteDocument: async (documentId) => {
    const response = await axios.delete(`${API}/documents/${documentId}`);
    return response.data;
  },
};