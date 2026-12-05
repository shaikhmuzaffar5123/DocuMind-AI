import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  FileText,
  MessageSquare,
  CalendarDays,
  Layers,
  ArrowLeft,
  Bot,
  User,
} from "lucide-react";
import API from "../services/api";

function DocumentDetails() {
  const { documentId } = useParams();
  const navigate = useNavigate();

  const [document, setDocument] = useState(null);
  const [chatHistory, setChatHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDetails = async () => {
      try {
        const [detailsResponse, historyResponse] = await Promise.all([
          API.get(`/documents/${documentId}`),
          API.get(`/chat-history/${documentId}`),
        ]);

        setDocument(detailsResponse.data);
        setChatHistory(historyResponse.data);
      } catch (error) {
        console.error("Document details error:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchDetails();
  }, [documentId]);

  if (loading) {
    return <div className="dashboard-content">Loading document details...</div>;
  }

  if (!document) {
    return <div className="dashboard-content">Document not found.</div>;
  }

  const uploadedDate = document.uploaded_at
    ? new Date(document.uploaded_at).toLocaleString()
    : "Not available";

  return (
    <div className="dashboard-content document-details-page">

      <section className="welcome-section">
        <div>
          <button
            className="view-all-btn"
            onClick={() => navigate("/documents")}
          >
            <ArrowLeft size={16} /> Back to Documents
          </button>

          <h1>{document.filename}</h1>
          <p>Document overview and conversation history</p>
        </div>
      </section>

      <div className="details-stats-grid">

        <div className="details-stat-card">
          <FileText size={24} />
          <p>Total Pages</p>
          <h2>{document.total_pages}</h2>
        </div>

        <div className="details-stat-card">
          <MessageSquare size={24} />
          <p>Total Questions</p>
          <h2>{document.total_questions}</h2>
        </div>

        <div className="details-stat-card">
          <Layers size={24} />
          <p>Conversations</p>
          <h2>{chatHistory.length}</h2>
        </div>

        <div className="details-stat-card">
          <CalendarDays size={24} />
          <p>Upload Date</p>
          <h2 className="details-date">{uploadedDate}</h2>
        </div>

      </div>

      <section className="documents-section details-info-section">
        <h2>PDF Information</h2>

        <div className="details-info-row">
          <span>File Name</span>
          <strong>{document.filename}</strong>
        </div>

        <div className="details-info-row">
          <span>Document ID</span>
          <strong>{document.document_id}</strong>
        </div>

        <div className="details-info-row">
          <span>Total Pages</span>
          <strong>{document.total_pages} Pages</strong>
        </div>

        <div className="details-info-row">
          <span>Uploaded At</span>
          <strong>{uploadedDate}</strong>
        </div>

        <button
          className="document-chat-btn"
          onClick={() => {
            localStorage.setItem("documind_document_id", documentId);
            navigate("/chat");
          }}
        >
          <MessageSquare size={16} /> Chat with this PDF
        </button>
      </section>

      <section className="documents-section details-history-section">
        <div className="section-heading">
          <div>
            <h2>Chat History</h2>
            <p>Your previous conversations with this PDF</p>
          </div>
        </div>

        {chatHistory.length === 0 ? (
          <div className="empty-state">
            <MessageSquare size={32} />
            <h3>No conversations yet</h3>
            <p>Start chatting with this PDF to see your history here.</p>
          </div>
        ) : (
          <div className="details-chat-history">
            {chatHistory.map((chat, index) => (
              <div className="details-chat-item" key={index}>
                <div className="details-chat-question">
                  <User size={18} />
                  <div>
                    <strong>Your Question</strong>
                    <p>{chat.question}</p>
                  </div>
                </div>

                <div className="details-chat-answer">
                  <Bot size={18} />
                  <div>
                    <strong>DocuMind AI</strong>
                    <p>{chat.answer}</p>
                    {chat.source_pages?.length > 0 && (
                      <small>
                        Sources: {chat.source_pages.map((page) => `Page ${page}`).join(", ")}
                      </small>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

    </div>
  );
}

export default DocumentDetails;
