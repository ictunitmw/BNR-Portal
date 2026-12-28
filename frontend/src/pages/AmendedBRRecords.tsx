
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabase";

interface AmendedRecord {
    id: number;
    registration_id: number;
    registration_no: string;
    notified_date: string;
}

const AmendedBRRecords: React.FC = () => {
    const navigate = useNavigate();

    const [records, setRecords] = useState<AmendedRecord[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const fetchAmendedRecords = async () => {
        try {
            setLoading(true);
            setError("");

            const { data, error: functionError } =
                await supabase.functions.invoke("registrations", {
                    method: "POST",
                    body: {
                        action: "get_amended_records",
                    },
                });

            if (functionError) throw functionError;

            if (!Array.isArray(data)) {
                throw new Error("Invalid amended records received");
            }

            setRecords(data);
        } catch (err) {
            console.error("Error fetching amended records:", err);
            setError("Unable to load amended BR records. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchAmendedRecords();
    }, []);

    const headerStyle: React.CSSProperties = {
        padding: "14px",
        backgroundColor: "#713247",
        color: "#D4AF37",
        textAlign: "center",
        fontSize: "14px",
        fontWeight: 700,
        borderRight: "1px solid rgba(255,255,255,0.18)",
    };

    const cellStyle: React.CSSProperties = {
        padding: "13px",
        textAlign: "center",
        fontSize: "13px",
        borderBottom: "1px solid #e5e5e5",
    };

    return (
        <div
            style={{
                minHeight: "100vh",
                backgroundColor: "#e9d2db",
                padding: "35px 25px",
                boxSizing: "border-box",
                fontFamily: "Arial, Helvetica, sans-serif",
            }}
        >
            <div
                style={{
                    maxWidth: "1200px",
                    margin: "0 auto",
                    backgroundColor: "#ffffff",
                    borderRadius: "10px",
                    padding: "25px",
                    boxShadow: "0 2px 8px rgba(0,0,0,0.10)",
                }}
            >
                <div
                    style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        flexWrap: "wrap",
                        gap: "12px",
                        marginBottom: "25px",
                    }}
                >
                    <h1
                        style={{
                            color: "#713247",
                            fontSize: "25px",
                            margin: 0,
                        }}
                    >
                        Amended BR Records
                    </h1>

                    <div style={{ display: "flex", gap: "10px" }}>
                        <button
                            type="button"
                            onClick={fetchAmendedRecords}
                            style={{
                                backgroundColor: "#C9A227",
                                color: "#ffffff",
                                border: "none",
                                borderRadius: "6px",
                                padding: "10px 18px",
                                fontWeight: 700,
                                cursor: "pointer",
                            }}
                        >
                            Refresh
                        </button>

                        <button
                            type="button"
                            onClick={() => navigate("/dashboard")}
                            style={{
                                backgroundColor: "#713247",
                                color: "#ffffff",
                                border: "none",
                                borderRadius: "6px",
                                padding: "10px 18px",
                                fontWeight: 700,
                                cursor: "pointer",
                            }}
                        >
                            Back to Dashboard
                        </button>
                    </div>
                </div>

                {error && (
                    <div
                        style={{
                            backgroundColor: "#fdecea",
                            color: "#b71c1c",
                            padding: "12px",
                            borderRadius: "6px",
                            marginBottom: "15px",
                        }}
                    >
                        {error}
                    </div>
                )}

                {loading ? (
                    <div style={{ textAlign: "center", padding: "40px" }}>
                        Loading amended records...
                    </div>
                ) : records.length === 0 ? (
                    <div
                        style={{
                            textAlign: "center",
                            padding: "40px",
                            color: "#777",
                        }}
                    >
                        No amended BR records found.
                    </div>
                ) : (
                    <div style={{ width: "100%", overflowX: "auto" }}>
                        <table
                            style={{
                                width: "100%",
                                borderCollapse: "collapse",
                                minWidth: "550px",
                            }}
                        >
                            <thead>
                                <tr>
                                    <th style={headerStyle}>No.</th>
                                    <th style={headerStyle}>
                                        Business Registration Number
                                    </th>
                                    <th style={headerStyle}>
                                        Change Notified Date
                                    </th>
                                </tr>
                            </thead>

                            <tbody>
                                {records.map((record, index) => (
                                    <tr
                                        key={record.id}
                                        style={{
                                            backgroundColor:
                                                index % 2 === 0
                                                    ? "#ffffff"
                                                    : "#F9FAF7",
                                        }}
                                    >
                                        <td style={cellStyle}>{index + 1}</td>

                                        <td
                                            style={{
                                                ...cellStyle,
                                                color: "#713247",
                                                fontWeight: 700,
                                            }}
                                        >
                                            {record.registration_no || "-"}
                                        </td>

                                        <td style={cellStyle}>
                                            {record.notified_date
                                                ? new Date(
                                                      record.notified_date +
                                                          "T00:00:00"
                                                  ).toLocaleDateString("en-GB")
                                                : "-"}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
};

export default AmendedBRRecords;
