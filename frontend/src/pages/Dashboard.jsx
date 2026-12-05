import {
  UploadCloud,
  FileText,
  MessageSquare,
  ArrowUpRight,
  Sparkles,
  Clock3,
  Plus,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useEffect, useState, useRef } from "react";
import API from "../services/api";
function Dashboard() {
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    total_documents: 0,
    total_questions: 0,
    recent_documents: [],
  });

  const [statsLoading, setStatsLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef(null);
  useEffect(() => {
    const fetchStats = async () => {
      try {
        const response = await API.get("/dashboard-stats");
        setStats(response.data);
      } catch (error) {
        console.error("Dashboard stats error:", error);
      } finally {
        setStatsLoading(false);
      }
    };

    fetchStats();
  }, []);
  const handleUpload = async (event) => {
    const file = event.target.files[0];

    if (!file) return;

    if (!file.name.toLowerCase().endsWith(".pdf")) {
      alert("Please select a PDF file.");
      return;
    }

    const formData = new FormData();
    formData.append("file", file);

    try {
      setUploading(true);

      const response = await API.post("/upload-pdf", formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });

      alert("PDF uploaded successfully!");

      const documentId = response.data.document_id;

      if (documentId) {
        localStorage.setItem("documind_document_id", documentId);
        console.log("Document ID saved:", documentId);
        const statsResponse = await API.get("/dashboard-stats");
        setStats(statsResponse.data);
      } else {
        console.error("Document ID missing:", response.data);
      }
    } catch (error) {
      console.error("Upload error:", error);
      alert(error.response?.data?.detail || "PDF upload failed.");
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  };
  return (
    <div className="dashboard-content">
      <section className="welcome-section">
        <div>
          <span className="welcome-tag">
            <Sparkles size={14} /> AI POWERED WORKSPACE
          </span>
          <h1>Welcome to DocuMind AI</h1>
          <p>Upload your documents and get instant answers with AI.</p>
        </div>

        <button
          className="upload-btn"
          onClick={() => fileInputRef.current.click()}
          disabled={uploading}
        >
          <UploadCloud size={18} />
          {uploading ? "Uploading..." : "Upload PDF"}
        </button>

        <input
          type="file"
          accept=".pdf,application/pdf"
          ref={fileInputRef}
          onChange={handleUpload}
          style={{ display: "none" }}
        />
      </section>

      <section className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon purple">
            <FileText size={21} />
          </div>
          <span>Total Documents</span>
          <h2>{statsLoading ? "..." : stats.total_documents}</h2>
          <small>Your uploaded PDFs</small>
        </div>

        <div className="stat-card">
          <div className="stat-icon blue">
            <MessageSquare size={21} />
          </div>
          <span>Total Questions</span>
          <h2>{statsLoading ? "..." : stats.total_questions}</h2>
          <small>Questions asked to AI</small>
        </div>

        <div className="stat-card">
          <div className="stat-icon green">
            <Clock3 size={21} />
          </div>
          <span>Recent Activity</span>
          <h2>{statsLoading ? "..." : stats.recent_documents.length}</h2>
          <small>Recent document uploads</small>
        </div>
      </section>

      <section className="documents-section">
        <div className="section-heading">
          <div>
            <h2>Recent Documents</h2>
            <p>Your recently uploaded PDF files</p>
          </div>

          <button
            className="view-all-btn"
            onClick={() => navigate("/documents")}
          >
            View all <ArrowUpRight size={16} />
          </button>
        </div>

        {statsLoading ? (
          <p>Loading recent documents...</p>
        ) : stats.recent_documents.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">
              <FileText size={32} />
            </div>

            <h3>No documents yet</h3>
            <p>Upload your first PDF and start chatting with your documents.</p>

            <button
              className="empty-upload-btn"
              onClick={() => fileInputRef.current.click()}
              disabled={uploading}
            >
              <Plus size={17} />
              {uploading ? "Uploading..." : "Upload your first PDF"}
            </button>
          </div>
        ) : (
          <div className="my-documents-grid">
            {stats.recent_documents.map((doc) => (
              <div className="my-document-card" key={doc.document_id}>
                <div className="my-document-icon">
                  <FileText size={25} />
                </div>

                <h3>{doc.filename}</h3>
                <p>{doc.total_pages} pages</p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default Dashboard;
