import { useState, useEffect } from "react";
import { Send, Bot, FileText, Loader2 } from "lucide-react";
import API from "../services/api";
import ChatMessage from "../components/ChatMessage";

function Chat() {
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);

  const documentId = localStorage.getItem("documind_document_id");
  useEffect(() => {
    const loadChatHistory = async () => {
      if (!documentId) return;

      try {
        const response = await API.get(`/chat-history/${documentId}`);

        const historyMessages = response.data.flatMap((chat) => [
          {
            message: chat.question,
            isAI: false,
          },
          {
            message: chat.answer,
            isAI: true,
            sourcePages: chat.source_pages || [],
          },
        ]);

        setMessages(historyMessages);
      } catch (error) {
        console.error("Chat history error:", error);
      }
    };

    loadChatHistory();
  }, [documentId]);
  const handleSend = async (event) => {
    event.preventDefault();

    if (!question.trim() || loading) return;

    if (!documentId) {
      alert("Please upload a PDF first.");
      return;
    }

    const currentQuestion = question.trim();

    setMessages((prev) => [...prev, { message: currentQuestion, isAI: false }]);

    setQuestion("");
    setLoading(true);

    try {
      const response = await API.post("/ask-question", {
        document_id: documentId,
        question: currentQuestion,
      });

      setMessages((prev) => [
        ...prev,
        {
          message: response.data.answer,
          isAI: true,
          sourcePages: response.data.source_pages || [],
        },
      ]);
    } catch (error) {
      console.error("Chat error:", error);

      setMessages((prev) => [
        ...prev,
        {
          message:
            error.response?.data?.detail ||
            "Sorry, something went wrong. Please try again.",
          isAI: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="dashboard-content">
      <section className="welcome-section">
        <div>
          <span className="welcome-tag">
            <Bot size={14} /> AI DOCUMENT ASSISTANT
          </span>
          <h1>Chat with your PDF</h1>
          <p>Ask questions and get answers from your uploaded document.</p>
        </div>
      </section>

      <section className="documents-section">
        <div className="section-heading">
          <div>
            <h2>
              <FileText size={19} /> Document Chat
            </h2>
            <p>Ask anything about your PDF.</p>
          </div>
        </div>

        <div className="chat-container">
          {messages.length === 0 && (
            <div className="empty-state">
              <Bot size={35} />
              <h3>Start a conversation</h3>
              <p>Ask your first question about the uploaded PDF.</p>
            </div>
          )}

          {messages.map((msg, index) => (
            <ChatMessage
              key={index}
              message={msg.message}
              isAI={msg.isAI}
              sourcePages={msg.sourcePages || []}
            />
          ))}

          {loading && (
            <div className="loading-message">
              <Loader2 size={18} />
              DocuMind AI is thinking...
            </div>
          )}
        </div>

        <form className="chat-input-form" onSubmit={handleSend}>
          <input
            type="text"
            placeholder="Ask something about your PDF..."
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            disabled={loading}
          />

          <button type="submit" disabled={loading || !question.trim()}>
            <Send size={18} />
            Send
          </button>
        </form>
      </section>
    </div>
  );
}

export default Chat;
