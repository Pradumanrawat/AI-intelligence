import { BrowserRouter, Routes, Route } from "react-router-dom";
import "@/App.css";
import { Toaster } from "@/components/ui/sonner";
import HomePage from "@/pages/HomePage";
import DocumentDetailPage from "@/pages/DocumentDetailPage";
import aichatbot from "./components/chatbot";
function App() {
  return (
    <div className="App min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/document/:documentId" element={<DocumentDetailPage />} />
        </Routes>
        <aichatbot />
      </BrowserRouter>
      <Toaster position="top-right" />
    </div>
  );
}

export default App;