import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { FileText, MessageSquare, RefreshCw, Trash2, Info } from "lucide-react";
import API from "../services/api";

function MyDocuments() {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const searchTerm = searchParams.get("search") || "";

  const filteredDocuments = documents.filter((doc) =>
    doc.filename.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  const fetchDocuments = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await API.get("/documents");
      setDocuments(response.data);
    } catch (err) {
      console.error("Documents error:", err);
      setError("Unable to load documents. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (documentId) => {
    const confirmed = window.confirm(
      "Are you sure you want to permanently delete this PDF?",
    );

    if (!confirmed) return;

    try {
      await API.delete(`/documents/${documentId}`);

      setDocuments((prev) =>
        prev.filter((doc) => doc.document_id !== documentId),
      );

      alert("Document deleted successfully!");
    } catch (error) {
      console.error("Delete error:", error);
      alert(error.response?.data?.detail || "Unable to delete document.");
    }
  };

  useEffect(() => {
    fetchDocuments();
  }, []);

  const openChat = (documentId) => {
    localStorage.setItem("documind_document_id", documentId);
    navigate("/chat");
  };

  return (
    <div className="dashboard-content">
      <section className="welcome-section">
        <div>
          <span className="welcome-tag">
            <FileText size={14} /> DOCUMENT LIBRARY
          </span>
          <h1>My Documents</h1>
          <p>Manage your uploaded PDF documents.</p>
        </div>

        <button className="upload-btn" onClick={fetchDocuments}>
          <RefreshCw size={17} /> Refresh
        </button>
      </section>

      <section className="documents-section">
        <div className="section-heading">
          <div>
            <h2>Uploaded PDFs ({documents.length})</h2>
            <p>Your documents stored in DocuMind AI.</p>
          </div>
        </div>

        {loading && <p>Loading documents...</p>}

        {error && <p>{error}</p>}

        {!loading && !error && filteredDocuments.length === 0 && (
          <div className="empty-state">
            <FileText size={35} />
            <h3>
              {searchTerm ? "No matching documents" : "No documents found"}
            </h3>
            <p>
              {searchTerm
                ? `No PDFs found for "${searchTerm}".`
                : "Upload your first PDF to get started."}
            </p>
          </div>
        )}

        {!loading && !error && documents.length > 0 && (
          <div className="my-documents-grid">
            {filteredDocuments.map((doc) => (
              <div className="my-document-card" key={doc.document_id}>
                <div className="my-document-icon">
                  <FileText size={25} />
                </div>

                <h3>{doc.filename}</h3>
                <p>{doc.total_pages} pages</p>
                <button
                  className="document-chat-btn"
                  onClick={() => navigate(`/documents/${doc.document_id}`)}
                >
                  <Info size={16} /> View Details
                </button>
                <button
                  onClick={() => openChat(doc.document_id)}
                  className="document-chat-btn"
                >
                  <MessageSquare size={16} />
                  Chat with PDF
                </button>
                <button
                  className="document-delete-btn"
                  onClick={() => handleDelete(doc.document_id)}
                >
                  <Trash2 size={16} />
                  Delete Document
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default MyDocuments;
