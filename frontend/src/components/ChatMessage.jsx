
import { Bot, User, FileText } from "lucide-react";

function ChatMessage({ message, isAI = false, sourcePages = [] }) {
  return (
    <div className={`chat-message ${isAI ? "ai-message" : "user-message"}`}>
      <div className="message-avatar">
        {isAI ? <Bot size={19} /> : <User size={19} />}
      </div>

      <div className="message-body">
        <strong>{isAI ? "DocuMind AI" : "You"}</strong>
        <p>{message}</p>

        {isAI && sourcePages.length > 0 && (
          <div className="source-pages">
            <FileText size={15} />
            Sources: {sourcePages.map((page) => `Page ${page}`).join(", ")}
          </div>
        )}
      </div>
    </div>
  );
}

export default ChatMessage;
