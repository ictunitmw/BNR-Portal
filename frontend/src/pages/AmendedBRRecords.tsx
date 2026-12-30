
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabase";

// ============================================================
// AMENDED RECORD INTERFACE
// ============================================================

interface AmendedRecord {
    id: number;
    registration_id: number;
    registration_no: string;
    notified_date: string;
}

// ============================================================
// AMENDED BR RECORDS PAGE
// ============================================================

const AmendedBRRecords: React.FC = () => {

    const navigate = useNavigate();

    const [records, setRecords] = useState<AmendedRecord[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    // ========================================================
    // FETCH AMENDED RECORDS
    // ========================================================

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

            if (functionError) {
                throw functionError;
            }

            if (!Array.isArray(data)) {
                throw new Error("Invalid amended records received");
            }

            setRecords(data);

        } catch (err) {

            console.error("Error fetching amended records:", err);

            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to load amended BR records. Please try again."
            );

        } finally {

            setLoading(false);

        }
    };

    // ========================================================
    // LOAD RECORDS WHEN PAGE OPENS
    // ========================================================

    useEffect(() => {
        fetchAmendedRecords();
    }, []);

    // ========================================================
    // NAVIGATION TAB STYLE
    // ========================================================

    const navigationTabStyle: React.CSSProperties = {
        flex: "1 1 0",
        minWidth: "0",
        padding: "15px 18px",
        border: "none",
        borderRadius: "5px 5px 0 0",
        fontSize: "14px",
        fontWeight: 900,
        textAlign: "center",
        cursor: "pointer",
        transition: "all 0.2s ease",
    };

    // ========================================================
    // TABLE HEADER STYLE
    // ========================================================

    const headerStyle: React.CSSProperties = {
        padding: "14px",
        backgroundColor: "#713247",
        color: "#D4AF37",
        textAlign: "center",
        fontSize: "14px",
        fontWeight: 700,
        borderRight: "1px solid rgba(255,255,255,0.18)",
        whiteSpace: "nowrap",
    };

    // ========================================================
    // TABLE CELL STYLE
    // ========================================================

    const cellStyle: React.CSSProperties = {
        padding: "13px",
        textAlign: "center",
        fontSize: "13px",
        borderBottom: "1px solid #e5e5e5",
    };

    // ========================================================
    // PAGE DISPLAY
    // ========================================================

    return (

        <div
            style={{
                minHeight: "100vh",
                backgroundColor: "#e9d2db",
                width: "100%",
                margin: 0,
                padding: 0,
                boxSizing: "border-box",
                fontFamily: "Arial, Helvetica, sans-serif",
            }}
        >

            {/* ============================================== */}
            {/* OFFICE HEADER */}
            {/* ============================================== */}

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
                        flexWrap: "wrap",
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

            {/* ============================================== */}
            {/* NAVIGATION TABS */}
            {/* ============================================== */}

            {/* ============================================== */}
{/* NAVIGATION TABS */}
{/* ============================================== */}

<div
    style={{
        display: "flex",
        width: "100%",
        margin: 0,
        padding: 0,
        gap: 0,
        boxSizing: "border-box",
        flexWrap: "wrap",
    }}
>

    {/* BACK TO DASHBOARD TAB - FIRST */}

    <button
        type="button"
        onClick={() => navigate("/dashboard")}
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
        ← Back to Dashboard
    </button>

    {/* REFRESH TAB - SECOND */}

    <button
        type="button"
        disabled={loading}
        onClick={() => {
            if (!loading) {
                fetchAmendedRecords();
            }
        }}
        style={{
            ...navigationTabStyle,
            backgroundColor: "#1d8a13",
            color: "#FFFFFF",
            opacity: loading ? 0.6 : 1,
            cursor: loading ? "wait" : "pointer",
        }}
        onMouseEnter={(e) => {
            if (!loading) {
                e.currentTarget.style.backgroundColor = "#176d10";
            }
        }}
        onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = "#1d8a13";
        }}
    >
        {loading ? "↻ Refreshing..." : "↻ Refresh"}
    </button>

</div>

            {/* ============================================== */}
            {/* MAIN CONTENT */}
            {/* ============================================== */}

            <div
                style={{
                    maxWidth: "1200px",
                    width: "calc(100% - 40px)",
                    margin: "25px auto",
                    backgroundColor: "#FFFFFF",
                    borderRadius: "10px",
                    padding: "25px",
                    boxShadow: "0 2px 8px rgba(0,0,0,0.10)",
                    boxSizing: "border-box",
                    borderTop: "4px solid #C9A227",
                }}
            >

                {/* PAGE TITLE */}

                <div
                    style={{
                        marginBottom: "25px",
                    }}
                >

                    <h1
                        style={{
                            color: "#713247",
                            fontSize: "25px",
                            margin: 0,
                            fontWeight: 700,
                        }}
                    >
                        Amended BR Records
                    </h1>

                    <p
                        style={{
                            color: "#777777",
                            fontSize: "13px",
                            marginTop: "7px",
                            marginBottom: 0,
                        }}
                    >
                        திருத்தப்பட்ட வியாபாரப் பதிவுகள்
                    </p>

                </div>

                {/* ========================================== */}
                {/* ERROR MESSAGE */}
                {/* ========================================== */}

                {error && (

                    <div
                        style={{
                            backgroundColor: "#fdecea",
                            color: "#b71c1c",
                            padding: "12px",
                            borderRadius: "6px",
                            marginBottom: "15px",
                            fontSize: "14px",
                        }}
                    >
                        {error}

                    </div>

                )}

                {/* ========================================== */}
                {/* LOADING MESSAGE */}
                {/* ========================================== */}

                {loading ? (

                    <div
                        style={{
                            textAlign: "center",
                            padding: "40px",
                            color: "#713247",
                            fontWeight: 600,
                        }}
                    >
                        Loading amended records...

                    </div>

                ) : records.length === 0 ? (

                    /* ====================================== */
                    /* NO RECORDS */
                    /* ====================================== */

                    <div
                        style={{
                            textAlign: "center",
                            padding: "40px",
                            color: "#777777",
                            backgroundColor: "#FAF4F6",
                            borderRadius: "8px",
                            border: "1px solid #E5D4DB",
                        }}
                    >
                        No amended BR records found.

                    </div>

                ) : (

                    /* ====================================== */
                    /* AMENDED RECORDS TABLE */
                    /* ====================================== */

                    <div
                        style={{
                            width: "100%",
                            overflowX: "auto",
                        }}
                    >

                        <table
                            style={{
                                width: "100%",
                                borderCollapse: "collapse",
                                minWidth: "550px",
                            }}
                        >

                            <thead>

                                <tr>

                                    <th style={headerStyle}>
                                        No.
                                    </th>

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
                                                    : "#F9F4F6",
                                        }}
                                    >

                                        {/* NUMBER */}

                                        <td style={cellStyle}>
                                            {index + 1}
                                        </td>

                                        {/* REGISTRATION NUMBER */}

                                        <td
                                            style={{
                                                ...cellStyle,
                                                color: "#713247",
                                                fontWeight: 700,
                                            }}
                                        >
                                            {record.registration_no || "-"}
                                        </td>

                                        {/* NOTIFIED DATE */}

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

                {/* RECORD COUNT */}

                {!loading && !error && (

                    <div
                        style={{
                            marginTop: "18px",
                            color: "#713247",
                            fontSize: "13px",
                            fontWeight: 600,
                            textAlign: "right",
                        }}
                    >
                        Total Amended Records: {records.length}

                    </div>

                )}

            </div>

            {/* ============================================== */}
            {/* OFFICE FOOTER */}
            {/* ============================================== */}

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
                    marginTop: "30px",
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

export default AmendedBRRecords;
