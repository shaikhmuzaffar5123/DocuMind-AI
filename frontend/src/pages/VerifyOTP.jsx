
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import API from "../services/api";

function VerifyOTP() {
  const location = useLocation();
  const navigate = useNavigate();

  const email = location.state?.email || "";

  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();

    try {
      setLoading(true);
      setMessage("");

      await API.post("/verify-otp", {
        email,
        otp,
      });

      navigate("/reset-password", {
        state: { email, otp },
      });
    } catch (error) {
      setMessage(
        error.response?.data?.detail ||
        "OTP verification failed."
      );
    } finally {
      setLoading(false);
    }
  };

  if (!email) {
    return (
      <div className="auth-page">
        <div className="auth-card">
          <h1>Email Missing</h1>
          <p>Please request a new OTP.</p>
          <Link to="/forgot-password">Try Again</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1>Verify OTP</h1>

        <p>Enter the 6-digit OTP sent to your email.</p>

        <form onSubmit={handleSubmit}>
          <input
            type="text"
            placeholder="Enter 6-digit OTP"
            value={otp}
            onChange={(event) =>
              setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))
            }
            maxLength={6}
            inputMode="numeric"
            required
          />

          <button
            type="submit"
            disabled={loading || otp.length !== 6}
          >
            {loading ? "Verifying..." : "Verify OTP"}
          </button>
        </form>

        {message && <p>{message}</p>}

        <p>
          <Link to="/forgot-password">Request another OTP</Link>
        </p>
      </div>
    </div>
  );
}

export default VerifyOTP;
