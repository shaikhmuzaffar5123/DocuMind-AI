import {
  Brain,
  LayoutDashboard,
  MessageSquare,
  Files,
  Settings,
  Plus,
  PanelLeftClose,
} from "lucide-react";
import { Link } from "react-router-dom";
function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <div className="brand-icon">
          <Brain size={24} />
        </div>
        <div className="brand-name">
          <h2>DocuMind AI</h2>
          <span>Smart PDF Assistant</span>
        </div>
      </div>

      <button className="new-chat-btn">
        <Plus size={18} />
        New Chat
      </button>

      <nav className="sidebar-nav">
        <p className="nav-label">MENU</p>

        <Link to="/" className="nav-item active">
          <LayoutDashboard size={19} />
          Dashboard
        </Link>

        <Link to="/chat" className="nav-item">
          <MessageSquare size={19} />
          AI Chat
        </Link>

        <Link to="/documents" className="nav-item">
          <Files size={19} />
          My Documents
        </Link>

        <p className="nav-label settings-label">PREFERENCES</p>

        <a href="#" className="nav-item">
          <Settings size={19} />
          Settings
        </a>
      </nav>

      <div className="sidebar-bottom">
        <div className="user-avatar">M</div>
        <div className="user-info">
          <strong>My Account</strong>
          <span>Free Plan</span>
        </div>
        <PanelLeftClose size={18} className="collapse-icon" />
      </div>
    </aside>
  );
}

export default Sidebar;
