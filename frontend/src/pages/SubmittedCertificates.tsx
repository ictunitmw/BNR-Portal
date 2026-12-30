
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabase";

// ============================================================
// REGISTRATION INTERFACE
// ============================================================

interface Registration {
    id: number;
    status: string;
    registration_no?: string | null;
    registration_type?: string | null;
    business_name?: string | null;
    individual_name?: string | null;
    nic?: string | null;
    gn_division?: string | null;
    submitted_at?: string | null;
    created_at?: string | null;
}

// ============================================================
// SUBMITTED CERTIFICATES PAGE
// ============================================================

export default function SubmittedCertificates() {

    const navigate = useNavigate();

    const [registrations, setRegistrations] = useState<Registration[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [search, setSearch] = useState("");

    // ========================================================
    // PAGE STYLE
    // ========================================================

    const pageStyle: React.CSSProperties = {
        minHeight: "100vh",
        background: "#e9d2db",
        margin: 0,
        padding: 0,
        width: "100%",
        fontFamily: "Arial, sans-serif",
        boxSizing: "border-box",
    };

    // ========================================================
    // MAIN CONTENT CONTAINER
    // ========================================================

    const containerStyle: React.CSSProperties = {
        maxWidth: "1200px",
        margin: "25px auto",
        padding: "25px",
        backgroundColor: "#FFFFFF",
        borderRadius: "12px",
        boxShadow: "0 3px 12px rgba(0,0,0,0.08)",
        boxSizing: "border-box",
        width: "calc(100% - 40px)",
    };

    // ========================================================
    // PAGE HEADING
    // ========================================================

    const headingStyle: React.CSSProperties = {
        color: "#713247",
        fontSize: "23px",
        fontWeight: "bold",
        marginBottom: "8px",
        marginTop: 0,
    };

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
    // LOAD SUBMITTED REGISTRATIONS
    // ========================================================

    async function loadSubmittedRegistrations() {

        try {

            setLoading(true);
            setError("");

            const {
                data,
                error: functionError,
            } = await supabase.functions.invoke("registrations", {
                method: "GET",
            });

            if (functionError) {
                throw new Error(functionError.message);
            }

            if (data?.error) {
                throw new Error(data.error);
            }

            // Support an array response or an object
            // containing registrations.

            const rows = Array.isArray(data)
                ? data
                : Array.isArray(data?.registrations)
                    ? data.registrations
                    : [];

            const submitted = rows.filter(
                (item: Registration) =>
                    String(item.status || "").toUpperCase() === "SUBMITTED"
            );

            setRegistrations(submitted);

        } catch (err) {

            console.error(
                "Submitted certificates loading error:",
                err
            );

            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to load submitted BR certificates."
            );

        } finally {

            setLoading(false);

        }
    }

    // ========================================================
    // LOAD DATA WHEN PAGE OPENS
    // ========================================================

    useEffect(() => {
        loadSubmittedRegistrations();
    }, []);

    // ========================================================
    // SEARCH FILTER
    // ========================================================

    const filteredRegistrations = useMemo(() => {

        const keyword = search.trim().toLowerCase();

        if (!keyword) return registrations;

        return registrations.filter((item) => {

            const values = [
                item.registration_no,
                item.business_name,
                item.individual_name,
                item.nic,
                item.gn_division,
                item.registration_type,
            ];

            return values.some((value) =>
                String(value || "")
                    .toLowerCase()
                    .includes(keyword)
            );

        });

    }, [registrations, search]);

    // ========================================================
    // VIEW CERTIFICATE
    // ========================================================

    function viewCertificate(id: number) {
        navigate(`/registration/review/${id}`);
    }

    // ========================================================
    // DATE FORMAT
    // ========================================================

    function formatDate(date?: string | null) {

        if (!date) return "-";

        const parsed = new Date(date);

        if (Number.isNaN(parsed.getTime())) return "-";

        return parsed.toLocaleDateString("en-GB");

    }

    // ========================================================
    // TABLE CELL STYLE
    // ========================================================

    const cellStyle: React.CSSProperties = {
        padding: "12px 10px",
        border: "1px solid #E5D4DB",
        verticalAlign: "middle",
        color: "#333333",
    };

    // ========================================================
    // PAGE DISPLAY
    // ========================================================

    return (

        <div style={pageStyle}>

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
            {/* FULL WIDTH NAVIGATION TABS */}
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

                {/* BACK TO DASHBOARD TAB */}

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

                {/* REFRESH TAB */}

                <button
                    type="button"
                    onClick={loadSubmittedRegistrations}
                    disabled={loading}
                    style={{
                        ...navigationTabStyle,
                        backgroundColor: "#1d8a13",
                        color: "#FFFFFF",
                        opacity: loading ? 0.6 : 1,
                        cursor: loading ? "not-allowed" : "pointer",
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
            {/* PAGE CONTENT */}
            {/* ============================================== */}

            <div style={containerStyle}>

                {/* PAGE TITLE */}

                <div style={{ marginBottom: "20px" }}>

                    <h2 style={headingStyle}>
                        Submitted BR Certificates
                    </h2>

                    <p
                        style={{
                            color: "#777",
                            fontSize: "13px",
                            margin: 0,
                        }}
                    >
                        சமர்ப்பிக்கப்பட்ட வியாபாரப் பதிவுச் சான்றிதழ்கள்
                    </p>

                </div>

                {/* ========================================== */}
                {/* SUMMARY */}
                {/* ========================================== */}

                <div
                    style={{
                        backgroundColor: "#FAF4F6",
                        borderRadius: "8px",
                        padding: "18px 20px",
                        marginBottom: "20px",
                        border: "1px solid #E5D4DB",
                    }}
                >

                    <div
                        style={{
                            color: "#713247",
                            fontSize: "14px",
                            fontWeight: 600,
                            marginBottom: "8px",
                        }}
                    >
                        Total Submitted Certificates
                    </div>

                    <div
                        style={{
                            color: "#713247",
                            fontSize: "30px",
                            fontWeight: 700,
                        }}
                    >
                        {registrations.length}
                    </div>

                </div>

                {/* ========================================== */}
                {/* SEARCH */}
                {/* ========================================== */}

                <input
                    type="text"
                    placeholder="Search registration number, business name, NIC or GN division..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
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
                    Showing {filteredRegistrations.length} of {registrations.length} Submitted Certificates
                </div>

                {/* ========================================== */}
                {/* LOADING */}
                {/* ========================================== */}

                {loading && (

                    <p
                        style={{
                            textAlign: "center",
                            color: "#666",
                            padding: "25px",
                        }}
                    >
                        Loading submitted certificates...
                    </p>

                )}

                {/* ========================================== */}
                {/* ERROR */}
                {/* ========================================== */}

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
                                onClick={loadSubmittedRegistrations}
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

                {/* ========================================== */}
                {/* CERTIFICATES TABLE */}
                {/* ========================================== */}

                {!loading && !error && (

                    <div style={{ overflowX: "auto" }}>

                        <table
                            style={{
                                width: "100%",
                                borderCollapse: "collapse",
                                minWidth: "1050px",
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
                                        "Registration No.",
                                        "Business / Applicant Name",
                                        "Registration Type",
                                        "NIC",
                                        "GN Division",
                                        "Submitted Date",
                                        "Status",
                                        "Action",
                                    ].map((heading) => (

                                        <th
                                            key={heading}
                                            style={{
                                                padding: "13px 10px",
                                                textAlign: "left",
                                                border: "1px solid #E5D4DB",
                                                color: "#FFFFFF",
                                                whiteSpace: "nowrap",
                                            }}
                                        >
                                            {heading}
                                        </th>

                                    ))}

                                </tr>

                            </thead>

                            <tbody>

                                {filteredRegistrations.map((item, index) => (

                                    <tr
                                        key={item.id}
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

                                        {/* REGISTRATION NUMBER */}

                                        <td style={cellStyle}>
                                            <strong>
                                                {item.registration_no || `ID-${item.id}`}
                                            </strong>
                                        </td>

                                        {/* BUSINESS / APPLICANT NAME */}

                                        <td style={cellStyle}>
                                            {item.business_name || item.individual_name || "-"}
                                        </td>

                                        {/* REGISTRATION TYPE */}

                                        <td style={cellStyle}>
                                            {item.registration_type || "-"}
                                        </td>

                                        {/* NIC */}

                                        <td style={cellStyle}>
                                            {item.nic || "-"}
                                        </td>

                                        {/* GN DIVISION */}

                                        <td style={cellStyle}>
                                            {item.gn_division || "-"}
                                        </td>

                                        {/* SUBMITTED DATE */}

                                        <td style={cellStyle}>
                                            {formatDate(item.submitted_at)}
                                        </td>

                                        {/* STATUS */}

                                        <td style={cellStyle}>

                                            <span
                                                style={{
                                                    display: "inline-block",
                                                    padding: "5px 9px",
                                                    borderRadius: "5px",
                                                    backgroundColor: "#dcfce7",
                                                    color: "#166534",
                                                    fontSize: "11px",
                                                    fontWeight: 700,
                                                }}
                                            >
                                                SUBMITTED
                                            </span>

                                        </td>

                                        {/* ACTION */}

                                        <td style={cellStyle}>

                                            <button
                                                type="button"
                                                onClick={() => viewCertificate(item.id)}
                                                style={{
                                                    padding: "8px 12px",
                                                    backgroundColor: "#11b6b6",
                                                    color: "#FFFFFF",
                                                    border: "none",
                                                    borderRadius: "6px",
                                                    cursor: "pointer",
                                                    whiteSpace: "nowrap",
                                                    fontWeight: 600,
                                                }}
                                            >
                                                View Certificate
                                            </button>

                                        </td>

                                    </tr>

                                ))}

                            </tbody>

                        </table>

                        {/* NO RECORDS FOUND */}

                        {filteredRegistrations.length === 0 && (

                            <p
                                style={{
                                    textAlign: "center",
                                    padding: "30px",
                                    color: "#777",
                                }}
                            >
                                {registrations.length === 0
                                    ? "No submitted BR certificates found."
                                    : "No matching registrations found."}
                            </p>

                        )}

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

}
