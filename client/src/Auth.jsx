
import { useState } from "react";
import {
  BookOpen,
  Mail,
  Lock,
  User,
  Eye,
  EyeOff
} from "lucide-react";

function Auth({ onLogin }) {
  const [isRegister, setIsRegister] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: ""
  });

  const API_URL = `${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/auth`;

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");
    setLoading(true);

    try {
      const endpoint = isRegister ? "register" : "login";

      const requestBody = isRegister
        ? {
            name: form.name.trim(),
            email: form.email.trim(),
            password: form.password
          }
        : {
            email: form.email.trim(),
            password: form.password
          };

      const response = await fetch(`${API_URL}/${endpoint}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(requestBody)
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Something went wrong.");
      }

      if (isRegister) {
        setSuccess("Registration successful! Please login.");

        setForm({
          name: "",
          email: form.email,
          password: ""
        });

        setIsRegister(false);
      } else {
        const user = data.user;

        if (!user) {
          throw new Error("User details not received from server.");
        }

        const userId = user.id || user._id;

        if (!userId) {
          throw new Error("User ID not received from server.");
        }

        if (!data.token) {
          throw new Error(
            "Login successful, but authentication token was not received."
          );
        }

        localStorage.setItem("studyUserId", userId);
        localStorage.setItem("studyUser", JSON.stringify(user));
        localStorage.setItem("studyToken", data.token);

        onLogin(user);
      }
    } catch (err) {
      console.error("Authentication Error:", err);

      if (err instanceof TypeError) {
        setError(
          "Unable to connect to the server. Please check whether your backend is running on port 5000."
        );
      } else {
        setError(err.message || "Unable to connect to server.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <div style={styles.logo}>
          <BookOpen size={30} />
        </div>

        <h1 style={styles.title}>StudySpace</h1>

        <p style={styles.subtitle}>
          Your personal smart study planner
        </p>

        <h2 style={styles.heading}>
          {isRegister ? "Create Account" : "Welcome Back!"}
        </h2>

        <p style={styles.description}>
          {isRegister
            ? "Create your account and start planning."
            : "Login to continue your learning journey."}
        </p>

        {error && <div style={styles.error}>{error}</div>}

        {success && <div style={styles.success}>{success}</div>}

        <form onSubmit={handleSubmit}>
          {isRegister && (
            <div style={styles.inputBox}>
              <User size={19} />

              <input
                type="text"
                placeholder="Full Name"
                value={form.name}
                onChange={(e) =>
                  setForm({ ...form, name: e.target.value })
                }
                required
              />
            </div>
          )}

          <div style={styles.inputBox}>
            <Mail size={19} />

            <input
              type="email"
              placeholder="Email Address"
              value={form.email}
              onChange={(e) =>
                setForm({ ...form, email: e.target.value })
              }
              required
            />
          </div>

          <div style={styles.inputBox}>
            <Lock size={19} />

            <input
              type={showPassword ? "text" : "password"}
              placeholder="Password"
              value={form.password}
              onChange={(e) =>
                setForm({ ...form, password: e.target.value })
              }
              minLength={6}
              required
            />

            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              style={styles.eyeButton}
            >
              {showPassword ? (
                <EyeOff size={19} />
              ) : (
                <Eye size={19} />
              )}
            </button>
          </div>

          <button
            type="submit"
            style={{
              ...styles.button,
              opacity: loading ? 0.7 : 1,
              cursor: loading ? "not-allowed" : "pointer"
            }}
            disabled={loading}
          >
            {loading
              ? "Please wait..."
              : isRegister
                ? "Create Account"
                : "Login"}
          </button>
        </form>

        <p style={styles.switchText}>
          {isRegister
            ? "Already have an account?"
            : "Don't have an account?"}

          <span
            style={styles.switchButton}
            onClick={() => {
              setIsRegister(!isRegister);
              setError("");
              setSuccess("");
            }}
          >
            {isRegister ? " Login" : " Register"}
          </span>
        </p>

        <p style={styles.footer}>
          Made with ♥ for your success
        </p>
      </div>
    </div>
  );
}

const styles = {
  container: {
    minHeight: "100vh",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    background: "linear-gradient(135deg, #f5edff, #eee5fa, #fdf5ff)",
    padding: "20px",
    fontFamily: "Arial, sans-serif"
  },

  card: {
    width: "100%",
    maxWidth: "430px",
    background: "#ffffff",
    padding: "40px",
    borderRadius: "22px",
    boxShadow: "0 15px 45px rgba(120, 75, 170, 0.13)",
    textAlign: "center"
  },

  logo: {
    width: "65px",
    height: "65px",
    margin: "0 auto 15px",
    borderRadius: "18px",
    background: "#f0e5ff",
    color: "#9061c5",
    display: "flex",
    justifyContent: "center",
    alignItems: "center"
  },

  title: {
    color: "#45345e",
    fontSize: "28px",
    margin: "8px 0"
  },

  subtitle: {
    color: "#999",
    fontSize: "13px",
    marginBottom: "30px"
  },

  heading: {
    color: "#45345e",
    fontSize: "25px",
    marginBottom: "8px"
  },

  description: {
    color: "#999",
    fontSize: "14px",
    marginBottom: "25px"
  },

  inputBox: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
    border: "1px solid #e7def0",
    borderRadius: "11px",
    padding: "0 14px",
    marginBottom: "17px",
    height: "52px",
    color: "#9871c4"
  },

  button: {
    width: "100%",
    padding: "15px",
    background: "linear-gradient(135deg, #a77bd3, #8053b5)",
    color: "white",
    border: "none",
    borderRadius: "11px",
    fontSize: "16px",
    fontWeight: "bold",
    cursor: "pointer",
    marginTop: "12px"
  },

  eyeButton: {
    border: "none",
    background: "transparent",
    color: "#9871c4",
    cursor: "pointer",
    display: "flex"
  },

  switchText: {
    marginTop: "25px",
    fontSize: "14px",
    color: "#777"
  },

  switchButton: {
    color: "#9061c5",
    fontWeight: "bold",
    cursor: "pointer"
  },

  error: {
    background: "#fff0f0",
    color: "#d44",
    padding: "10px",
    borderRadius: "8px",
    marginBottom: "15px",
    fontSize: "13px"
  },

  success: {
    background: "#eaf9ef",
    color: "#25834a",
    padding: "10px",
    borderRadius: "8px",
    marginBottom: "15px",
    fontSize: "13px"
  },

  footer: {
    color: "#aaa",
    fontSize: "12px",
    marginTop: "30px"
  }
};

export default Auth;
