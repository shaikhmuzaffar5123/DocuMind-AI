import { Search, Bell, Sparkles, LogOut } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";

function Navbar() {
  const [searchTerm, setSearchTerm] = useState("");
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("documind_document_id");

    navigate("/login", { replace: true });
  };

  return (
    <header className="top-navbar">
      <div>
        <span className="breadcrumb">Workspace / </span>
        <strong>Dashboard</strong>
      </div>

      <div className="navbar-actions">
        <div className="search-box">
          <Search size={17} />
          <input
            type="text"
            placeholder="Search documents..."
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && searchTerm.trim()) {
                navigate(
                  `/documents?search=${encodeURIComponent(searchTerm.trim())}`
                );
              }
            }}
          />
        </div>

        <button className="icon-btn">
          <Bell size={19} />
        </button>

        <button className="upgrade-btn">
          <Sparkles size={16} />
          Upgrade
        </button>

        <button className="logout-btn" onClick={handleLogout}>
          <LogOut size={16} />
          Logout
        </button>
      </div>
    </header>
  );
}

export default Navbar;