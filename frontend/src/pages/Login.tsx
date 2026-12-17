
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabase";

const Login: React.FC = () => {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const navigate = useNavigate();

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();

        setError("");

        if (!email.trim() || !password.trim()) {
            setError("Please enter your email and password.");
            return;
        }

        setLoading(true);

        try {
            const { data, error: loginError } =
                await supabase.auth.signInWithPassword({
                    email: email.trim(),
                    password,
                });

            if (loginError) {
                throw loginError;
            }

            if (!data.session) {
                throw new Error("Login session could not be created.");
                const { data: functionData, error: functionError } =
    await supabase.functions.invoke("registrations", {
        method: "GET",
    });

console.log("BNR Function Response:", functionData);
console.log("BNR Function Error:", functionError);
            }

            // Keep the email available for the existing Dashboard display.
            localStorage.setItem("username", email.trim());

            // Supabase automatically saves the authentication session.
            navigate("/dashboard", { replace: true });
        } catch (err) {
            console.error("Login error:", err);
            setError(
                "Login failed. Please check your email and password."
            );
        } finally {
            setLoading(false);
        }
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
                            margin: 0,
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

                <form onSubmit={handleLogin}>
                    <div style={{ marginBottom: "18px" }}>
                        <label
                            htmlFor="email"
                            style={{
                                display: "block",
                                marginBottom: "7px",
                                color: "#333",
                                fontWeight: 600,
                                fontSize: "14px",
                            }}
                        >
                            Email Address
                        </label>

                        <input
                            id="email"
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="Enter your staff email"
                            autoComplete="username"
                            required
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
                            required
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

                    {error && (
                        <div
                            role="alert"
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

                    <button
                        type="submit"
                        disabled={loading}
                        style={{
                            width: "100%",
                            padding: "13px",
                            border: "none",
                            borderRadius: "6px",
                            backgroundColor: loading ? "#6b8f7e" : "#075B3A",
                            color: "#ffffff",
                            fontSize: "16px",
                            fontWeight: 600,
                            cursor: loading ? "not-allowed" : "pointer",
                        }}
                    >
                        {loading ? "Signing in..." : "Login"}
                    </button>
                </form>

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
