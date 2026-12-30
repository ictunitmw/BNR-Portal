
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabase";

interface SMSRecord {
    id: string;
    recipient_mobile: string;
    notification_type: string;
    message_content: string;
    sent_at: string;
    delivery_status: string;
}

const SentSMSHistory: React.FC = () => {
    const navigate = useNavigate();

    const [records, setRecords] = useState<SMSRecord[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [search, setSearch] = useState("");

    // PAGE STYLE

    const pageStyle: React.CSSProperties = {
        minHeight: "100vh",
        background: "#e9d2db",
        margin: 0,
        padding: 0,
        width: "100%",
        fontFamily: "Arial, sans-serif",
        boxSizing: "border-box",
    };

    // MAIN CONTENT CONTAINER

    const containerStyle: React.CSSProperties = {
        maxWidth: "1100px",
        margin: "25px auto",
        padding: "25px",
        backgroundColor: "#FFFFFF",
        borderRadius: "12px",
        boxShadow: "0 3px 12px rgba(0,0,0,0.08)",
    };

    // PAGE HEADING

    const headingStyle: React.CSSProperties = {
        color: "#713247",
        fontSize: "23px",
        fontWeight: "bold",
        marginBottom: "8px",
    };

    // NAVIGATION TAB STYLE

    const navigationTabStyle: React.CSSProperties = {
        flex: "1 1 0",
        minWidth: 0,
        padding: "15px 18px",
        border: "none",
        borderRadius: "5px 5px 0 0",
        fontSize: "14px",
        fontWeight: 900,
        textAlign: "center",
        cursor: "pointer",
        transition: "all 0.2s ease",
    };

    // FETCH SMS HISTORY

    const fetchHistory = async () => {
        try {
            setLoading(true);
            setError("");

            const {
                data: { user },
                error: authError,
            } = await supabase.auth.getUser();

            if (authError || !user) {
                throw new Error(
                    "Please log in to view sent SMS history."
                );
            }

            const { data, error: fetchError } = await supabase
                .from("sms_notifications")
                .select(
                    "id, recipient_mobile, notification_type, message_content, sent_at, delivery_status"
                )
                .order("sent_at", { ascending: false });

            if (fetchError) {
                throw fetchError;
            }

            setRecords((data || []) as SMSRecord[]);

        } catch (err) {
            console.error("SMS history error:", err);

            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to load SMS history."
            );

        } finally {
            setLoading(false);
        }
    };

    // LOAD HISTORY WHEN PAGE OPENS

    useEffect(() => {
        fetchHistory();
    }, []);

    // NOTIFICATION CATEGORY

    const getCategoryName = (type: string) => {
        switch (type) {
            case "missing_documents":
                return {
                    english: "Missing Documents Notification",
                    tamil: "ஆவணங்கள் குறைபாடு தொடர்பான அறிவித்தல்",
                };

            case "certificate_ready":
                return {
                    english: "Certificate Ready Notification",
                    tamil: "சான்றிதழ் தயாராக உள்ளது",
                };

            case "custom":
                return {
                    english: "Custom SMS Message",
                    tamil: "தனிப்பயன் குறுஞ்செய்தி",
                };

            default:
                return {
                    english: type,
                    tamil: "",
                };
        }
    };

    // DATE FORMAT

    const formatDate = (dateValue: string) => {
        return new Date(dateValue).toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
        });
    };

    // TIME FORMAT

    const formatTime = (dateValue: string) => {
        return new Date(dateValue).toLocaleTimeString("en-LK", {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
            hour12: true,
        });
    };

    // SEARCH FILTER

    const filteredRecords = records.filter((record) => {
        const searchValue = search.toLowerCase();

        const category = getCategoryName(
            record.notification_type
        );

        return (
            record.recipient_mobile
                .toLowerCase()
                .includes(searchValue) ||

            category.english.toLowerCase()
                .includes(searchValue) ||

            category.tamil.includes(search)
        );
    });

    return (
        <div style={pageStyle}>

            {/* ====================================== */}
            {/* OFFICE HEADER */}
            {/* ====================================== */}

            <header
                style={{
                    background:
                        "linear-gradient(135deg, #542337 0%, #713247 55%, #3F1B29 100%)",
                    borderBottom: "3px solid #C9A227",
                    padding: "18px 25px",
                    width: "100%",
                    boxSizing: "border-box",
                }}
            >
                <div
                    style={{
                        maxWidth: "1200px",
                        margin: "0 auto",
                        display: "flex",
                        alignItems: "center",
                        gap: "22px",
                    }}
                >

                    {/* GOVERNMENT LOGO */}

                    <div
                        style={{
                            width: "82px",
                            height: "82px",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            backgroundColor: "#FFFFFF",
                            borderRadius: "50%",
                            border: "2px solid #C9A227",
                            overflow: "hidden",
                            flexShrink: 0,
                        }}
                    >
                        <img
                            src="/images/government-logo.png"
                            alt="Government of Sri Lanka"
                            style={{
                                width: "72px",
                                height: "72px",
                                objectFit: "contain",
                            }}
                        />
                    </div>

                    {/* OFFICE LOGO */}

                    <div
                        style={{
                            width: "82px",
                            height: "82px",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            backgroundColor: "#FFFFFF",
                            borderRadius: "50%",
                            border: "2px solid #C9A227",
                            overflow: "hidden",
                            flexShrink: 0,
                        }}
                    >
                        <img
                            src="/images/office_logo.jpg"
                            alt="Manmunai West Office"
                            style={{
                                width: "100%",
                                height: "100%",
                                objectFit: "contain",
                                borderRadius: "50%",
                                transform: "scale(2.1)",
                            }}
                        />
                    </div>

                    {/* OFFICE NAME */}

                    <div style={{ flex: 1 }}>

                        <div
                            style={{
                                color: "#FFFFFF",
                                fontWeight: 700,
                                fontSize: "19px",
                            }}
                        >
                            மண்முனை மேற்கு பிரதேச செயலகம்
                        </div>

                        <div
                            style={{
                                color: "#D4AF37",
                                fontWeight: 700,
                                fontSize: "16px",
                                marginTop: "2px",
                            }}
                        >
                            මන්මුනේ බටහිර ප්‍රාදේශීය ලේකම් කාර්යාලය
                        </div>

                        <div
                            style={{
                                color: "#FFFFFF",
                                fontWeight: 700,
                                fontSize: "18px",
                                marginTop: "2px",
                            }}
                        >
                            Manmunai West Divisional Secretariat
                        </div>

                        <div
                            style={{
                                color: "#D4AF37",
                                marginTop: "5px",
                                fontWeight: 600,
                                fontSize: "13px",
                            }}
                        >
                            BUSINESS NAME REGISTRATION · BNR PORTAL
                        </div>

                    </div>
                </div>
            </header>

            {/* ====================================== */}
            {/* FULL WIDTH NAVIGATION TABS */}
            {/* DIRECTLY UNDER OFFICE HEADER */}
            {/* ====================================== */}

            <div
                style={{
                    display: "flex",
                    width: "100%",
                    margin: 0,
                    padding: 0,
                    gap: 0,
                    boxSizing: "border-box",
                }}
            >

                {/* BACK TAB */}

                <button
                    type="button"
                    onClick={() => navigate(-1)}
                    style={{
                        ...navigationTabStyle,
                        backgroundColor: "#cca0a0",
                        color: "#713247",
                    }}
                    onMouseEnter={(e) => {
                        e.currentTarget.style.backgroundColor = "#b98591";
                    }}
                    onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor = "#cca0a0";
                    }}
                >
                    ← Back
                </button>

                {/* REFRESH HISTORY TAB */}

                <button
                    type="button"
                    onClick={fetchHistory}
                    disabled={loading}
                    style={{
                        ...navigationTabStyle,
                        backgroundColor: "#1d8a13",
                        color: "#542337",
                        opacity: loading ? 0.6 : 1,
                        cursor: loading
                            ? "not-allowed"
                            : "pointer",
                    }}
                    onMouseEnter={(e) => {
                        if (!loading) {
                            e.currentTarget.style.backgroundColor = "#1d8a13";
                        }
                    }}
                    onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor = "#1d8a13";
                    }}
                >
                    ↻ Refresh History
                </button>

            </div>

            {/* ====================================== */}
            {/* PAGE CONTENT */}
            {/* ====================================== */}

            <div style={containerStyle}>

                {/* PAGE TITLE */}

                <div style={{ marginBottom: "20px" }}>

                    <h2 style={headingStyle}>
                        Sent SMS History
                    </h2>

                    <p
                        style={{
                            color: "#777",
                            fontSize: "13px",
                            margin: 0,
                        }}
                    >
                        அனுப்பப்பட்ட குறுஞ்செய்திகளின் விபரங்கள்
                    </p>

                </div>

                {/* SEARCH */}

                <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search by mobile number or notification category..."
                    style={{
                        width: "100%",
                        padding: "12px",
                        border: "1px solid #CDB9C1",
                        borderRadius: "6px",
                        fontSize: "14px",
                        boxSizing: "border-box",
                        marginBottom: "18px",
                    }}
                />

                {/* RECORD COUNT */}

                <div
                    style={{
                        color: "#713247",
                        fontWeight: "bold",
                        fontSize: "14px",
                        marginBottom: "15px",
                    }}
                >
                    Total Sent Messages: {filteredRecords.length}
                </div>

                {/* LOADING */}

                {loading && (
                    <p
                        style={{
                            textAlign: "center",
                            color: "#666",
                        }}
                    >
                        Loading sent messages...
                    </p>
                )}

                {/* ERROR */}

                {!loading && error && (
                    <div
                        style={{
                            padding: "14px",
                            backgroundColor: "#FDECEC",
                            color: "#B42318",
                            borderRadius: "6px",
                            marginBottom: "15px",
                        }}
                    >
                        {error}

                        <div style={{ marginTop: "12px" }}>
                            <button
                                type="button"
                                onClick={fetchHistory}
                                disabled={loading}
                                style={{
                                    backgroundColor: "#713247",
                                    color: "#FFFFFF",
                                    border: "none",
                                    padding: "10px 18px",
                                    borderRadius: "6px",
                                    cursor: "pointer",
                                    fontSize: "14px",
                                    fontWeight: "bold",
                                }}
                            >
                                Try Again
                            </button>
                        </div>
                    </div>
                )}

                {/* ====================================== */}
                {/* SMS HISTORY TABLE */}
                {/* ====================================== */}

                {!loading && !error && (
                    <div style={{ overflowX: "auto" }}>

                        <table
                            style={{
                                width: "100%",
                                borderCollapse: "collapse",
                                minWidth: "750px",
                                fontSize: "13px",
                            }}
                        >
                            <thead>
                                <tr
                                    style={{
                                        backgroundColor: "#713247",
                                        color: "#FFFFFF",
                                    }}
                                >
                                    {[
                                        "No.",
                                        "Applicant Mobile Number",
                                        "Notification Category",
                                        "Date",
                                        "Time",
                                        "Status",
                                    ].map((heading) => (
                                        <th
                                            key={heading}
                                            style={{
                                                padding: "13px 10px",
                                                textAlign: "left",
                                                border: "1px solid #E5D4DB",
                                                color: "white",
                                            }}
                                        >
                                            {heading}
                                        </th>
                                    ))}
                                </tr>
                            </thead>

                            <tbody>

                                {filteredRecords.map((record, index) => {
                                    const category = getCategoryName(
                                        record.notification_type
                                    );

                                    return (
                                        <tr
                                            key={record.id}
                                            style={{
                                                backgroundColor:
                                                    index % 2 === 0
                                                        ? "#FFFFFF"
                                                        : "#FAF4F6",
                                            }}
                                        >

                                            {/* NUMBER */}

                                            <td style={cellStyle}>
                                                {index + 1}
                                            </td>

                                            {/* MOBILE NUMBER */}

                                            <td style={cellStyle}>
                                                <strong>
                                                    {record.recipient_mobile}
                                                </strong>
                                            </td>

                                            {/* NOTIFICATION CATEGORY */}

                                            <td style={cellStyle}>
                                                <strong>
                                                    {category.english}
                                                </strong>

                                                <br />

                                                <span
                                                    style={{
                                                        color: "#777",
                                                        fontSize: "12px",
                                                    }}
                                                >
                                                    {category.tamil}
                                                </span>
                                            </td>

                                            {/* DATE */}

                                            <td style={cellStyle}>
                                                {formatDate(record.sent_at)}
                                            </td>

                                            {/* TIME */}

                                            <td style={cellStyle}>
                                                {formatTime(record.sent_at)}
                                            </td>

                                            {/* STATUS */}

                                            <td style={cellStyle}>
                                                <span
                                                    style={{
                                                        color:
                                                            record.delivery_status === "sent"
                                                                ? "#247A3D"
                                                                : "#B42318",
                                                        fontWeight: "bold",
                                                    }}
                                                >
                                                    {record.delivery_status}
                                                </span>
                                            </td>

                                        </tr>
                                    );
                                })}

                            </tbody>
                        </table>

                        {/* NO RECORDS FOUND */}

                        {filteredRecords.length === 0 && (
                            <p
                                style={{
                                    textAlign: "center",
                                    padding: "30px",
                                    color: "#777",
                                }}
                            >
                                No sent SMS records found.
                            </p>
                        )}

                    </div>
                )}

            </div>

            {/* ====================================== */}
            {/* OFFICE FOOTER */}
            {/* ====================================== */}

            <footer
                style={{
                    background:
                        "linear-gradient(135deg, #542337, #3F1B29)",
                    borderTop: "3px solid #C9A227",
                    color: "#FFFFFF",
                    textAlign: "center",
                    padding: "22px 20px",
                    width: "100%",
                    boxSizing: "border-box",
                }}
            >

                {/* FOOTER LOGOS */}

                <div
                    style={{
                        display: "flex",
                        justifyContent: "center",
                        alignItems: "center",
                        gap: "18px",
                        marginBottom: "10px",
                    }}
                >

                    <img
                        src="/images/government-logo.png"
                        alt="Government Logo"
                        style={{
                            width: "64px",
                            height: "64px",
                            objectFit: "contain",
                            backgroundColor: "#FFFFFF",
                            border: "3px solid #D4AF37",
                            borderRadius: "50%",
                            padding: "6px",
                            boxSizing: "border-box",
                        }}
                    />

                    <img
                        src="/images/office_logo.jpg"
                        alt="Office Logo"
                        style={{
                            width: "64px",
                            height: "64px",
                            objectFit: "cover",
                            borderRadius: "50%",
                            border: "3px solid #D4AF37",
                            boxSizing: "border-box",
                        }}
                    />

                </div>

                {/* OFFICE NAME */}

                <div
                    style={{
                        fontSize: "15px",
                        fontWeight: 700,
                        marginBottom: "5px",
                    }}
                >
                    Divisional Secretariat - Manmunai West
                </div>

                {/* DEVELOPED BY */}

                <div
                    style={{
                        fontSize: "12px",
                        marginBottom: "4px",
                    }}
                >
                    Developed by{" "}
                    <span
                        style={{
                            color: "#D4AF37",
                            fontWeight: 700,
                        }}
                    >
                        ICT Unit
                    </span>
                </div>

                {/* COPYRIGHT */}

                <div
                    style={{
                        fontSize: "11px",
                        opacity: 0.9,
                    }}
                >
                    © Divisional Secretariat Manmunai West
                </div>

            </footer>

        </div>
    );
};

// ======================================
// TABLE CELL STYLE
// ======================================

const cellStyle: React.CSSProperties = {
    padding: "12px 10px",
    border: "1px solid #E5D4DB",
    verticalAlign: "top",
    color: "#333333",
};

export default SentSMSHistory;
