import React, { useState } from "react";
import { useNavigate } from "react-router-dom";

const Login: React.FC = () => {
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");

    const navigate = useNavigate();

    const handleLogin = (e: React.FormEvent) => {
        e.preventDefault();

        setError("");

        // Check empty fields
        if (!username.trim() || !password.trim()) {
            setError("Please enter username and password.");
            return;
        }

        /*
         * FRONTEND LOGIN
         * ----------------------------------------
         * At the moment this accepts any non-empty
         * username and password.
         *
         * Later you can connect this to your
         * PostgreSQL backend for real authentication.
         */

        // Save login status
        localStorage.setItem("isLoggedIn", "true");
        localStorage.setItem("username", username);

        // Go to Dashboard
        navigate("/dashboard");
    };

    return (
        <div
            style={{
                minHeight: "100vh",
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
                background:
                    "linear-gradient(135deg, #075B3A 0%, #087447 50%, #06452E 100%)",
                padding: "20px",
                boxSizing: "border-box",
            }}
        >
            <div
                style={{
                    width: "100%",
                    maxWidth: "420px",
                    padding: "35px",
                    backgroundColor: "#ffffff",
                    borderRadius: "12px",
                    boxShadow: "0 10px 35px rgba(0, 0, 0, 0.25)",
                    boxSizing: "border-box",
                    borderTop: "5px solid #C9A227",
                }}
            >
                {/* Logo / Header */}
                <div
                    style={{
                        textAlign: "center",
                        marginBottom: "25px",
                    }}
                >
                    <h1
                        style={{
                            margin: "0 0 10px 0",
                            color: "#075B3A",
                            fontSize: "26px",
                            fontWeight: 700,
                        }}
                    >
                        Business Registration System
                    </h1>

                    <p
                        style={{
                            margin: "0",
                            color: "#555",
                            fontSize: "15px",
                        }}
                    >
                        Manmunai West Divisional Secretariat
                    </p>

                    <p
                        style={{
                            marginTop: "8px",
                            color: "#C9A227",
                            fontSize: "13px",
                            fontWeight: 600,
                            letterSpacing: "0.5px",
                        }}
                    >
                        BUSINESS NAME REGISTRATION · BNR PORTAL
                    </p>
                </div>

                {/* Login Form */}
                <form onSubmit={handleLogin}>
                    {/* Username */}
                    <div style={{ marginBottom: "18px" }}>
                        <label
                            htmlFor="username"
                            style={{
                                display: "block",
                                marginBottom: "7px",
                                color: "#333",
                                fontWeight: 600,
                                fontSize: "14px",
                            }}
                        >
                            Username
                        </label>

                        <input
                            id="username"
                            type="text"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            placeholder="Enter username"
                            autoComplete="username"
                            style={{
                                width: "100%",
                                padding: "12px 14px",
                                border: "1px solid #ccc",
                                borderRadius: "6px",
                                fontSize: "15px",
                                outline: "none",
                                boxSizing: "border-box",
                            }}
                        />
                    </div>

                    {/* Password */}
                    <div style={{ marginBottom: "20px" }}>
                        <label
                            htmlFor="password"
                            style={{
                                display: "block",
                                marginBottom: "7px",
                                color: "#333",
                                fontWeight: 600,
                                fontSize: "14px",
                            }}
                        >
                            Password
                        </label>

                        <input
                            id="password"
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="Enter password"
                            autoComplete="current-password"
                            style={{
                                width: "100%",
                                padding: "12px 14px",
                                border: "1px solid #ccc",
                                borderRadius: "6px",
                                fontSize: "15px",
                                outline: "none",
                                boxSizing: "border-box",
                            }}
                        />
                    </div>

                    {/* Error */}
                    {error && (
                        <div
                            style={{
                                marginBottom: "18px",
                                padding: "10px 12px",
                                backgroundColor: "#fdecec",
                                color: "#b42318",
                                border: "1px solid #f5b5b5",
                                borderRadius: "6px",
                                fontSize: "14px",
                            }}
                        >
                            {error}
                        </div>
                    )}

                    {/* Login Button */}
                    <button
                        type="submit"
                        style={{
                            width: "100%",
                            padding: "13px",
                            border: "none",
                            borderRadius: "6px",
                            backgroundColor: "#075B3A",
                            color: "#ffffff",
                            fontSize: "16px",
                            fontWeight: 600,
                            cursor: "pointer",
                        }}
                    >
                        Login
                    </button>
                </form>

                {/* Footer */}
                <div
                    style={{
                        marginTop: "25px",
                        paddingTop: "15px",
                        borderTop: "1px solid #eee",
                        textAlign: "center",
                    }}
                >
                    <p
                        style={{
                            margin: 0,
                            fontSize: "12px",
                            color: "#777",
                        }}
                    >
                        ICT Unit · Divisional Secretariat Manmunai West
                    </p>
                </div>
            </div>
        </div>
    );
};

export default Login;