
import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import API from "../services/api";

function ForgotPassword() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;

    const timer = setTimeout(() => {
      setCooldown((prev) => prev - 1);
    }, 1000);

    return () => clearTimeout(timer);
  }, [cooldown]);

  const handleSubmit = async (event) => {
    event.preventDefault();

    try {
      setLoading(true);
      setMessage("");

      await API.post("/forgot-password", {
        email,
      });

      navigate("/verify-otp", {
        state: { email },
      });
    } catch (error) {
      const detail = error.response?.data?.detail;

      if (error.response?.status === 429) {
        const seconds = Number(detail?.match(/\d+/)?.[0]) || 60;
        setCooldown(seconds);
      }

      setMessage(
        detail || "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1>Forgot Password?</h1>

        <p>
          Enter your registered email address.
          We will send you an OTP.
        </p>

        <form onSubmit={handleSubmit}>
          <input
            type="email"
            placeholder="Email Address"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />

          <button
            type="submit"
            disabled={loading || cooldown > 0}
          >
            {loading
              ? "Sending OTP..."
              : cooldown > 0
                ? `Try again in ${cooldown}s`
                : "Send OTP"}
          </button>
        </form>

        {message && <p>{message}</p>}

        <p>
          Remember your password? <Link to="/login">Login</Link>
        </p>
      </div>
    </div>
  );
}

export default ForgotPassword;
