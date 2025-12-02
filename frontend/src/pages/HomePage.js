import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { documentsApi } from "@/api/documentsApi";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { FileText, Upload, Brain, MessageSquare, Sparkles, Clock } from "lucide-react";

const HomePage = () => {
  const navigate = useNavigate();
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);

  useEffect(() => {
    fetchDocuments();
  }, []);

  const fetchDocuments = async () => {
    try {
      setLoading(true);
      const docs = await documentsApi.getAllDocuments();
      setDocuments(docs);
    } catch (error) {
      toast.error("Failed to fetch documents");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = async (file) => {
    if (!file) return;

    // Validate file type
    const allowedTypes = [".pdf", ".docx", ".txt"];
    const fileExt = file.name.substring(file.name.lastIndexOf(".")).toLowerCase();
    
    if (!allowedTypes.some(ext => fileExt === ext)) {
      toast.error("Please upload PDF, DOCX, or TXT files only");
      return;
    }

    // Validate file size (10MB)
    if (file.size > 10 * 1024 * 1024) {
      toast.error("File size must be less than 10MB");
      return;
    }

    try {
      setUploading(true);
      toast.loading("Uploading and processing document...");
      
      const result = await documentsApi.uploadDocument(file);
      
      toast.success(`${result.filename} uploaded successfully!`);
      fetchDocuments();
    } catch (error) {
      const errorMsg = error.response?.data?.detail || "Failed to upload document";
      toast.error(errorMsg);
      console.error(error);
    } finally {
      setUploading(false);
    }
  };

  const handleFileInputChange = (e) => {
    const file = e.target.files?.[0];
    if (file) handleFileUpload(file);
  };

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    const file = e.dataTransfer.files?.[0];
    if (file) handleFileUpload(file);
  };

  const formatFileSize = (bytes) => {
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / (1024 * 1024)).toFixed(1) + " MB";
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  };

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-sm border-b border-slate-200 sticky top-0 z-10">
        <div className="container mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-gradient-to-br from-blue-600 to-indigo-600 p-2 rounded-lg">
                <Brain className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                  AI Document Intelligence
                </h1>
                <p className="text-sm text-slate-600">Analyze and chat with your documents</p>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {/* Upload Section */}
        <Card className="mb-8 border-2 border-dashed hover:border-blue-400 transition-colors" data-testid="upload-section">
          <CardContent className="pt-6">
            <div
              className={`text-center py-12 rounded-lg transition-colors ${
                dragActive ? "bg-blue-50 border-blue-400" : "bg-slate-50"
              }`}
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
            >
              <div className="flex flex-col items-center gap-4">
                <div className="bg-blue-100 p-4 rounded-full">
                  <Upload className="h-10 w-10 text-blue-600" />
                </div>
                <div>
                  <h3 className="text-xl font-semibold mb-2">Upload Your Document</h3>
                  <p className="text-slate-600 mb-4">
                    Drag and drop or click to upload PDF, DOCX, or TXT files (Max 10MB)
                  </p>
                </div>
                <input
                  type="file"
                  id="file-upload"
                  className="hidden"
                  accept=".pdf,.docx,.txt"
                  onChange={handleFileInputChange}
                  disabled={uploading}
                />
                <Button
                  onClick={() => document.getElementById("file-upload").click()}
                  disabled={uploading}
                  size="lg"
                  className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
                  data-testid="upload-button"
                >
                  {uploading ? "Uploading..." : "Choose File"}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Features Section */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card className="border-blue-200 hover:shadow-lg transition-shadow">
            <CardHeader>
              <div className="bg-blue-100 p-3 rounded-lg w-fit mb-2">
                <FileText className="h-6 w-6 text-blue-600" />
              </div>
              <CardTitle className="text-lg">Document Processing</CardTitle>
              <CardDescription>
                Extract and analyze text from PDF, DOCX, and TXT files automatically
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="border-indigo-200 hover:shadow-lg transition-shadow">
            <CardHeader>
              <div className="bg-indigo-100 p-3 rounded-lg w-fit mb-2">
                <Sparkles className="h-6 w-6 text-indigo-600" />
              </div>
              <CardTitle className="text-lg">AI Analysis</CardTitle>
              <CardDescription>
                Get instant summaries, key points, topics, and sentiment analysis
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="border-purple-200 hover:shadow-lg transition-shadow">
            <CardHeader>
              <div className="bg-purple-100 p-3 rounded-lg w-fit mb-2">
                <MessageSquare className="h-6 w-6 text-purple-600" />
              </div>
              <CardTitle className="text-lg">Smart Q&A</CardTitle>
              <CardDescription>
                Ask questions and get accurate answers based on document content
              </CardDescription>
            </CardHeader>
          </Card>
        </div>

        {/* Documents List */}
        <div>
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-slate-800">Your Documents</h2>
            <Badge variant="secondary" className="text-sm">
              {documents.length} {documents.length === 1 ? "document" : "documents"}
            </Badge>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map((i) => (
                <Card key={i}>
                  <CardHeader>
                    <Skeleton className="h-6 w-3/4 mb-2" />
                    <Skeleton className="h-4 w-1/2" />
                  </CardHeader>
                  <CardContent>
                    <Skeleton className="h-20 w-full" />
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : documents.length === 0 ? (
            <Card className="text-center py-12" data-testid="no-documents">
              <CardContent>
                <div className="flex flex-col items-center gap-4">
                  <div className="bg-slate-100 p-4 rounded-full">
                    <FileText className="h-12 w-12 text-slate-400" />
                  </div>
                  <div>
                    <h3 className="text-xl font-semibold mb-2">No documents yet</h3>
                    <p className="text-slate-600">Upload your first document to get started</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" data-testid="documents-grid">
              {documents.map((doc) => (
                <Card
                  key={doc.id}
                  className="hover:shadow-lg transition-shadow cursor-pointer border-slate-200 hover:border-blue-300"
                  onClick={() => navigate(`/document/${doc.id}`)}
                  data-testid={`document-card-${doc.id}`}
                >
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <CardTitle className="text-lg mb-2 line-clamp-1">{doc.filename}</CardTitle>
                        <div className="flex items-center gap-2 text-sm text-slate-600">
                          <Clock className="h-4 w-4" />
                          {formatDate(doc.upload_date)}
                        </div>
                      </div>
                      <div className="bg-blue-100 p-2 rounded-lg">
                        <FileText className="h-5 w-5 text-blue-600" />
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-slate-600 line-clamp-3 mb-4">
                      {doc.text_preview || "Click to view and analyze"}
                    </p>
                    <div className="flex items-center justify-between">
                      <Badge variant="outline">{formatFileSize(doc.file_size)}</Badge>
                      {doc.analysis ? (
                        <Badge className="bg-green-100 text-green-700 hover:bg-green-100">
                          Analyzed
                        </Badge>
                      ) : (
                        <Badge variant="secondary">Not analyzed</Badge>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default HomePage;