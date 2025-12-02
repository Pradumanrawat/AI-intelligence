import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { documentsApi } from "@/api/documentsApi";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { toast } from "sonner";
import {
  ArrowLeft,
  FileText,
  Brain,
  MessageSquare,
  Sparkles,
  Send,
  Loader2,
  Trash2,
  AlertCircle,
} from "lucide-react";

const DocumentDetailPage = () => {
  const { documentId } = useParams();
  const navigate = useNavigate();
  const [document, setDocument] = useState(null);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [chatMessages, setChatMessages] = useState([]);
  const [question, setQuestion] = useState("");
  const [sending, setSending] = useState(false);
  const chatEndRef = useRef(null);

  useEffect(() => {
    fetchDocument();
    fetchChatHistory();
  }, [documentId]);

  useEffect(() => {
    scrollToBottom();
  }, [chatMessages]);

  const scrollToBottom = () => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const fetchDocument = async () => {
    try {
      setLoading(true);
      const doc = await documentsApi.getDocument(documentId);
      setDocument(doc);
    } catch (error) {
      toast.error("Failed to fetch document");
      console.error(error);
      navigate("/");
    } finally {
      setLoading(false);
    }
  };

  const fetchChatHistory = async () => {
    try {
      const history = await documentsApi.getChatHistory(documentId);
      setChatMessages(history.messages || []);
    } catch (error) {
      console.error("Failed to fetch chat history:", error);
    }
  };

  const handleAnalyze = async () => {
    try {
      setAnalyzing(true);
      toast.loading("Analyzing document with AI...");
      
      const result = await documentsApi.analyzeDocument(documentId);
      
      toast.success("Document analyzed successfully!");
      
      // Update document with analysis
      setDocument((prev) => ({
        ...prev,
        analysis: result.analysis,
      }));
    } catch (error) {
      const errorMsg = error.response?.data?.detail || "Failed to analyze document";
      toast.error(errorMsg);
      console.error(error);
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!question.trim() || sending) return;

    const userQuestion = question.trim();
    setQuestion("");

    try {
      setSending(true);

      // Add user message to chat immediately
      const userMessage = {
        role: "user",
        content: userQuestion,
        timestamp: new Date().toISOString(),
      };
      setChatMessages((prev) => [...prev, userMessage]);

      // Send to API
      const response = await documentsApi.chatWithDocument(documentId, userQuestion);

      // Add assistant response
      const assistantMessage = {
        role: "assistant",
        content: response.answer,
        timestamp: response.timestamp,
      };
      setChatMessages((prev) => [...prev, assistantMessage]);
    } catch (error) {
      const errorMsg = error.response?.data?.detail || "Failed to send message";
      toast.error(errorMsg);
      console.error(error);
    } finally {
      setSending(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm("Are you sure you want to delete this document?")) {
      return;
    }

    try {
      await documentsApi.deleteDocument(documentId);
      toast.success("Document deleted successfully");
      navigate("/");
    } catch (error) {
      toast.error("Failed to delete document");
      console.error(error);
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatFileSize = (bytes) => {
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / (1024 * 1024)).toFixed(1) + " MB";
  };

  if (loading) {
    return (
      <div className="min-h-screen">
        <header className="bg-white/80 backdrop-blur-sm border-b border-slate-200">
          <div className="container mx-auto px-4 py-6">
            <Skeleton className="h-8 w-64" />
          </div>
        </header>
        <main className="container mx-auto px-4 py-8">
          <Skeleton className="h-96 w-full" />
        </main>
      </div>
    );
  }

  if (!document) {
    return null;
  }

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-sm border-b border-slate-200 sticky top-0 z-10">
        <div className="container mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate("/")}
                data-testid="back-button"
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back
              </Button>
              <Separator orientation="vertical" className="h-8" />
              <div className="flex items-center gap-3">
                <div className="bg-blue-100 p-2 rounded-lg">
                  <FileText className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <h1 className="text-xl font-bold text-slate-800">{document.filename}</h1>
                  <p className="text-sm text-slate-600">
                    {formatFileSize(document.file_size)} • {formatDate(document.upload_date)}
                  </p>
                </div>
              </div>
            </div>
            <Button
              variant="destructive"
              size="sm"
              onClick={handleDelete}
              data-testid="delete-button"
            >
              <Trash2 className="h-4 w-4 mr-2" />
              Delete
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <Tabs defaultValue="content" className="w-full">
          <TabsList className="grid w-full grid-cols-3 mb-8">
            <TabsTrigger value="content" data-testid="tab-content">
              <FileText className="h-4 w-4 mr-2" />
              Content
            </TabsTrigger>
            <TabsTrigger value="analysis" data-testid="tab-analysis">
              <Sparkles className="h-4 w-4 mr-2" />
              AI Analysis
            </TabsTrigger>
            <TabsTrigger value="chat" data-testid="tab-chat">
              <MessageSquare className="h-4 w-4 mr-2" />
              Chat
            </TabsTrigger>
          </TabsList>

          {/* Content Tab */}
          <TabsContent value="content" data-testid="content-tab">
            <Card>
              <CardHeader>
                <CardTitle>Document Content</CardTitle>
                <CardDescription>Extracted text from your document</CardDescription>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-[600px] w-full rounded-md border p-4">
                  <pre className="text-sm whitespace-pre-wrap font-sans text-slate-700">
                    {document.extracted_text}
                  </pre>
                </ScrollArea>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Analysis Tab */}
          <TabsContent value="analysis" data-testid="analysis-tab">
            {!document.analysis ? (
              <Card>
                <CardContent className="pt-6">
                  <div className="text-center py-12">
                    <div className="bg-blue-100 p-4 rounded-full w-fit mx-auto mb-4">
                      <Brain className="h-12 w-12 text-blue-600" />
                    </div>
                    <h3 className="text-xl font-semibold mb-2">Analyze this document</h3>
                    <p className="text-slate-600 mb-6">
                      Get AI-powered insights including summary, key points, topics, and more
                    </p>
                    <Button
                      onClick={handleAnalyze}
                      disabled={analyzing}
                      size="lg"
                      className="bg-gradient-to-r from-blue-600 to-indigo-600"
                      data-testid="analyze-button"
                    >
                      {analyzing ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          Analyzing...
                        </>
                      ) : (
                        <>
                          <Sparkles className="h-4 w-4 mr-2" />
                          Analyze Document
                        </>
                      )}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-6">
                {/* Summary */}
                <Card data-testid="analysis-summary">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Sparkles className="h-5 w-5 text-blue-600" />
                      Summary
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-slate-700">{document.analysis.summary}</p>
                  </CardContent>
                </Card>

                {/* Metadata */}
                <div className="grid md:grid-cols-3 gap-4">
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-sm">Document Type</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <Badge variant="outline" className="text-base">
                        {document.analysis.document_type}
                      </Badge>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-sm">Sentiment</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <Badge
                        className={
                          document.analysis.sentiment === "positive"
                            ? "bg-green-100 text-green-700"
                            : document.analysis.sentiment === "negative"
                            ? "bg-red-100 text-red-700"
                            : "bg-gray-100 text-gray-700"
                        }
                      >
                        {document.analysis.sentiment}
                      </Badge>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-sm">Complexity</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <Badge variant="secondary" className="text-base">
                        {document.analysis.complexity}
                      </Badge>
                    </CardContent>
                  </Card>
                </div>

                {/* Key Points */}
                <Card data-testid="analysis-key-points">
                  <CardHeader>
                    <CardTitle>Key Points</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-2">
                      {document.analysis.key_points.map((point, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span className="text-blue-600 font-bold mt-1">•</span>
                          <span className="text-slate-700">{point}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>

                {/* Main Topics */}
                <Card data-testid="analysis-topics">
                  <CardHeader>
                    <CardTitle>Main Topics</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-wrap gap-2">
                      {document.analysis.main_topics.map((topic, idx) => (
                        <Badge key={idx} variant="secondary">
                          {topic}
                        </Badge>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                {/* Entities */}
                {document.analysis.entities && document.analysis.entities.length > 0 && (
                  <Card data-testid="analysis-entities">
                    <CardHeader>
                      <CardTitle>Key Entities</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="flex flex-wrap gap-2">
                        {document.analysis.entities.map((entity, idx) => (
                          <Badge key={idx} className="bg-indigo-100 text-indigo-700">
                            {entity}
                          </Badge>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>
            )}
          </TabsContent>

          {/* Chat Tab */}
          <TabsContent value="chat" data-testid="chat-tab">
            <Card className="h-[700px] flex flex-col">
              <CardHeader>
                <CardTitle>Chat with Document</CardTitle>
                <CardDescription>
                  Ask questions and get answers based on document content
                </CardDescription>
              </CardHeader>
              <CardContent className="flex-1 flex flex-col p-0">
                <ScrollArea className="flex-1 px-6" data-testid="chat-messages">
                  <div className="space-y-4 py-4">
                    {chatMessages.length === 0 ? (
                      <div className="text-center py-12">
                        <div className="bg-purple-100 p-4 rounded-full w-fit mx-auto mb-4">
                          <MessageSquare className="h-12 w-12 text-purple-600" />
                        </div>
                        <h3 className="text-lg font-semibold mb-2">Start a conversation</h3>
                        <p className="text-slate-600">Ask any question about this document</p>
                      </div>
                    ) : (
                      chatMessages.map((msg, idx) => (
                        <div
                          key={idx}
                          className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                          data-testid={`chat-message-${msg.role}`}
                        >
                          <div
                            className={`max-w-[80%] rounded-lg p-4 ${
                              msg.role === "user"
                                ? "bg-blue-600 text-white"
                                : "bg-slate-100 text-slate-800"
                            }`}
                          >
                            <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                            <p
                              className={`text-xs mt-2 ${
                                msg.role === "user" ? "text-blue-100" : "text-slate-500"
                              }`}
                            >
                              {formatDate(msg.timestamp)}
                            </p>
                          </div>
                        </div>
                      ))
                    )}
                    <div ref={chatEndRef} />
                  </div>
                </ScrollArea>

                <div className="border-t p-4">
                  <form onSubmit={handleSendMessage} className="flex gap-2">
                    <Input
                      placeholder="Ask a question about this document..."
                      value={question}
                      onChange={(e) => setQuestion(e.target.value)}
                      disabled={sending}
                      className="flex-1"
                      data-testid="chat-input"
                    />
                    <Button
                      type="submit"
                      disabled={sending || !question.trim()}
                      data-testid="send-button"
                    >
                      {sending ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Send className="h-4 w-4" />
                      )}
                    </Button>
                  </form>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
};

export default DocumentDetailPage;
