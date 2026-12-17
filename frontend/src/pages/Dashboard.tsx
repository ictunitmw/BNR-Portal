import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabase";
// ============================================================
// REGISTRATION DATA INTERFACE
// ============================================================

interface Registration {
    id: number;
    import_id: number | string | null;

    registration_type: string | null;
    status: string | null;
    registration_no: string | null;
    business_name: string | null;
    business_nature: string | null;
    principal_place: string | null;
    commencement_date: string | null;
    other_business_names: string | null;
    individual_name: string | null;
    former_name: string | null;
    nationality: string | null;
    nationality_origin: string | null;
    residence: string | null;
    other_occupation: string | null;
    nic: string | null;
    contact_number: string | null;
    gn_division: string | null;
    created_at: string | null;
    updated_at: string | null;
    submitted_at: string | null;
}

// ============================================================
// YEAR 2025 WHITELIST
// These are the ONLY registration numbers that belong to 2025.
// ============================================================

const YEAR_2025_REGISTRATION_NUMBERS: string[] = [
    "DS/MW/ADM/BR/2025/296",
    "DS/MW/ADM/BR/2025/301",
    "DS/MW/ADM/BR/2025/297",
    "DS/MW/ADM/BR/2025/303",
    "DS/MW/ADM/BR/2025/299",
    "DS/MW/ADM/BR/2025/304",
    "DS/MW/ADM/BR/2025/307",
    "DS/MW/ADM/BR/2025/308",
    "DS/MW/ADM/BR/2025/298",
    "DS/MW/ADM/BR/2025/310",
    "DS/MW/ADM/BR/2025/311",
    "DS/MW/ADM/BR/2025/312",
    "DS/MW/ADM/BR/2025/313",
    "DS/MW/ADM/BR/2025/306",
    "DS/MW/ADM/BR/2025/302",
    "DS/MW/ADM/BR/2025/315",
    "DS/MW/ADM/BR/2025/317",
    "DS/MW/ADM/BR/2025/321",
    "DS/MW/ADM/BR/2025/322",
    "DS/MW/ADM/BR/2025/319",
    "DS/MW/ADM/BR/2025/320",
    "DS/MW/ADM/BR/2025/323",
    "DS/MW/ADM/BR/2025/324",
    "DS/MW/ADM/BR/2025/325",
    "DS/MW/ADM/BR/2025/326",
    "DS/MW/ADM/BR/2025/327",
    "DS/MW/ADM/BR/2025/328",
    "DS/MW/ADM/BR/2025/329",
    "DS/MW/ADM/BR/2025/330",
    "DS/MW/ADM/BR/2025/331",
    "DS/MW/ADM/BR/2025/309",
    "DS/MW/ADM/BR/2025/314",
    
    
];

const YEAR_2025_SET = new Set(
    YEAR_2025_REGISTRATION_NUMBERS.map((n) => n.trim().toUpperCase())
);

// ============================================================
// YEAR 2026 — FORCED காலாண்டு 2 (MANUAL OVERRIDE)
// These registration numbers MUST be shown under காலாண்டு 2
// in 2026, regardless of their submitted/created date.
// ============================================================

const FORCE_2026_Q2_REGISTRATION_NUMBERS: string[] = [
    "DS/MW/ADM/BR/2025/332",
    "DS/MW/ADM/BR/2025/333",
    "DS/MW/ADM/BR/2025/334",
    "DS/MW/ADM/BR/2025/335",
    "DS/MW/ADM/BR/2025/336",
    "DS/MW/ADM/BR/2025/337",
    "DS/MW/ADM/BR/2025/338",
    "DS/MW/ADM/BR/2025/305",
    "DS/MW/ADM/BR/2025/340",
    "DS/MW/ADM/BR/2025/339",
    "DS/MW/ADM/BR/2025/341",
    "DS/MW/ADM/BR/2025/342",
    "DS/MW/ADM/BR/2025/343",
    "DS/MW/ADM/BR/2025/345",
    "DS/MW/ADM/BR/2025/344",
    "DS/MW/ADM/BR/2025/346",
    "DS/MW/ADM/BR/2025/347",
    "DS/MW/ADM/BR/2025/350",
    "DS/MW/ADM/BR/2025/351",
    "DS/MW/ADM/BR/2025/352",
];

const FORCE_2026_Q2_SET = new Set(
    FORCE_2026_Q2_REGISTRATION_NUMBERS.map((n) => n.trim().toUpperCase())
);

// ============================================================
// YEAR 2026 — FORCED காலாண்டு 3 (MANUAL OVERRIDE)
// These registration numbers MUST be shown under காலாண்டு 3
// in 2026, regardless of their submitted/created date.
//
// 👇 ADD YOUR காலாண்டு 3 NUMBERS HERE 👇
// ============================================================

const FORCE_2026_Q3_REGISTRATION_NUMBERS: string[] = [
     "DS/MW/ADM/BR/2025/353",
     "DS/MW/ADM/BR/2025/354",
     "DS/MW/ADM/BR/2025/355",
     "DS/MW/ADM/BR/2025/356",
     "DS/MW/ADM/BR/2025/357",
     "DS/MW/ADM/BR/2025/358",
     "DS/MW/ADM/BR/2025/359",
     "DS/MW/ADM/BR/2025/348",
     "DS/MW/ADM/BR/2025/360",
     "DS/MW/ADM/BR/2025/361",
     "DS/MW/ADM/BR/2025/362",
    // ...add as many as you need
];

const FORCE_2026_Q3_SET = new Set(
    FORCE_2026_Q3_REGISTRATION_NUMBERS.map((n) => n.trim().toUpperCase())
);

// ============================================================
// CLASSIFY A RECORD
// ============================================================

type YearClass = "2025" | "2026";
type QuarterClass = "Q1" | "Q2" | "Q3" | "Q4";

const classifyYear = (
    registrationNo: string | null | undefined
): YearClass => {
    if (!registrationNo) return "2026";

    const key = String(registrationNo).trim().toUpperCase();

    return YEAR_2025_SET.has(key) ? "2025" : "2026";
};

// ------------------------------------------------------------
// Pick the best date to determine the quarter:
//   1) submitted_at  → preferred (this is when the record was
//                      officially submitted)
//   2) created_at    → fallback
//   3) updated_at    → final fallback
// ------------------------------------------------------------
const getRecordDate = (reg: Registration): Date | null => {
    const raw =
        reg.submitted_at || reg.created_at || reg.updated_at || null;

    if (!raw) return null;

    const d = new Date(raw);
    return isNaN(d.getTime()) ? null : d;
};

// ------------------------------------------------------------
// Quarter determination:
//
//   1) FIRST — check the manual override lists:
//        • If in FORCE_2026_Q2_SET → return "Q2"
//        • If in FORCE_2026_Q3_SET → return "Q3"
//
//   2) OTHERWISE — use the month of the record's date:
//        Jan–Mar → Q1
//        Apr–Jun → Q2
//        Jul–Sep → Q3
//        Oct–Dec → Q4
//      If no date is available, default to Q1.
// ------------------------------------------------------------
const classifyQuarter = (reg: Registration): QuarterClass => {
    // -------- STEP 1: manual overrides --------
    if (reg.registration_no) {
        const key = String(reg.registration_no).trim().toUpperCase();

        if (FORCE_2026_Q2_SET.has(key)) {
            return "Q2";
        }

        if (FORCE_2026_Q3_SET.has(key)) {
            return "Q3";
        }
    }

    // -------- STEP 2: date-based classification --------
    const date = getRecordDate(reg);

    if (!date) return "Q1";

    const month = date.getMonth(); // 0 = January, 11 = December

    if (month >= 0 && month <= 2) return "Q1";
    if (month >= 3 && month <= 5) return "Q2";
    if (month >= 6 && month <= 8) return "Q3";
    return "Q4";
};

// Human readable labels for the quarters
const QUARTER_LABEL: Record<QuarterClass, string> = {
    Q1: "காலாண்டு 1 (ஜனவரி - மார்ச்)",
    Q2: "காலாண்டு 2 (ஏப்ரல் - ஜூன்)",
    Q3: "காலாண்டு 3 (ஜூலை - செப்டம்பர்)",
    Q4: "காலாண்டு 4 (அக்டோபர் - டிசம்பர்)",
};

// Order in which quarters are displayed
const QUARTER_ORDER: QuarterClass[] = ["Q1", "Q2", "Q3", "Q4"];

// ============================================================
// DASHBOARD COMPONENT
// ============================================================

const Dashboard: React.FC = () => {
    const navigate = useNavigate();

    // ========================================================
    // USER
    // ========================================================

    const username = localStorage.getItem("username") || "User";

    // ========================================================
    // STATES
    // ========================================================

    const [registrations, setRegistrations] = useState<Registration[]>([]);
    const [showRegistrations, setShowRegistrations] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [searchTerm, setSearchTerm] = useState("");
    const [selectedYear, setSelectedYear] = useState<string>("All");

    // ========================================================
    // FETCH REGISTRATIONS
    // ========================================================

    
    // ========================================================
    // FETCH REGISTRATIONS FROM SUPABASE
    // ========================================================

    const fetchRegistrations = async () => {
        try {
            setLoading(true);
            setError("");

            const { data, error: functionError } =
                await supabase.functions.invoke("registrations", {
                    method: "GET",
                });

            if (functionError) {
                console.error("Supabase Function Error:", functionError);
                throw functionError;
            }

            if (!Array.isArray(data)) {
                console.error("Unexpected response:", data);
                throw new Error("Invalid registration data received");
            }

            setRegistrations(data);

            console.log(
                "Production registrations loaded:",
                data.length
            );

        } catch (err) {
            console.error("Error fetching registrations:", err);

            setError(
                "Unable to load registration data. Please try again."
            );
        } finally {
            setLoading(false);
        }
    };



            

            
  

    // ========================================================
    // LOAD DATA
    // ========================================================

    useEffect(() => {
        fetchRegistrations();
    }, []);

    // ========================================================
    // VIEW REGISTRATIONS
    // ========================================================

    const handleViewRegistrations = () => {
        setShowRegistrations(true);
        fetchRegistrations();
    };

    // ========================================================
    // LOGOUT
    // ========================================================

    const handleLogout = () => {
        localStorage.removeItem("isLoggedIn");
        localStorage.removeItem("username");

        navigate("/");
    };

    // ========================================================
    // AVAILABLE YEARS
    // ========================================================

    const availableYears = ["2025", "2026"];

    // ========================================================
    // SEARCH + YEAR FILTER
    // ========================================================

    const filteredRegistrations = registrations.filter((registration) => {
        const year = classifyYear(registration.registration_no);

        if (selectedYear !== "All" && year !== selectedYear) {
            return false;
        }

        const search = searchTerm.toLowerCase().trim();
        if (!search) return true;

        return (
            String(registration.import_id ?? "")
                .toLowerCase()
                .includes(search) ||
            registration.gn_division?.toLowerCase().includes(search) ||
            registration.individual_name?.toLowerCase().includes(search) ||
            registration.nic?.toLowerCase().includes(search) ||
            registration.residence?.toLowerCase().includes(search) ||
            registration.principal_place?.toLowerCase().includes(search) ||
            registration.registration_no?.toLowerCase().includes(search) ||
            registration.business_nature?.toLowerCase().includes(search) ||
            registration.business_name?.toLowerCase().includes(search)
        );
    });

    // ========================================================
    // GROUP FILTERED REGISTRATIONS BY YEAR
    // ========================================================

    const registrationsByYear = filteredRegistrations.reduce<
        Record<string, Registration[]>
    >((acc, reg) => {
        const year = classifyYear(reg.registration_no);
        if (!acc[year]) acc[year] = [];
        acc[year].push(reg);
        return acc;
    }, {});

    // ========================================================
    // GROUP 2026 REGISTRATIONS BY QUARTER
    // ========================================================

    const registrations2026ByQuarter = (registrationsByYear["2026"] || []).reduce<
        Record<QuarterClass, Registration[]>
    >(
        (acc, reg) => {
            const q = classifyQuarter(reg);
            acc[q].push(reg);
            return acc;
        },
        { Q1: [], Q2: [], Q3: [], Q4: [] }
    );

    // 2025 first, then 2026
    const sortedYears = ["2025", "2026"].filter(
        (y) => registrationsByYear[y] && registrationsByYear[y].length > 0
    );

    // ========================================================
    // NEW REGISTRATION
    // ========================================================

    const handleNewRegistration = () => {
        navigate("/registration/new");
    };

    // ========================================================
    // REFRESH
    // ========================================================

    const handleRefresh = () => {
        fetchRegistrations();
    };

    // ========================================================
    // COUNTS (respect selected year)
    // ========================================================

    const summarySource = registrations.filter((r) => {
        const y = classifyYear(r.registration_no);
        if (selectedYear !== "All" && y !== selectedYear) return false;
        return true;
    });

    const totalRegistrations = summarySource.length;

    const submittedRegistrations = summarySource.filter(
        (registration) =>
            registration.status?.toLowerCase() === "submitted"
    ).length;

    const draftRegistrations = summarySource.filter(
        (registration) =>
            registration.status?.toLowerCase() === "draft"
    ).length;

    // ========================================================
    // COMMON TABLE HEADER STYLE
    // ========================================================

    const tableHeaderStyle: React.CSSProperties = {
        padding: "11px 7px",
        textAlign: "center",
        color: "#D4AF37",
        fontWeight: 700,
        fontSize: "13px",
        lineHeight: "1.35",
        verticalAlign: "middle",
        borderRight: "1px solid rgba(255,255,255,0.18)",
        whiteSpace: "normal",
        overflowWrap: "break-word",
    };

    // ========================================================
    // COMMON TABLE CELL STYLE
    // ========================================================

    const tableCellStyle: React.CSSProperties = {
        padding: "9px 7px",
        verticalAlign: "middle",
        fontSize: "12px",
        lineHeight: "1.35",
        overflowWrap: "break-word",
        wordBreak: "break-word",
    };

    // ========================================================
    // REUSABLE YEAR TABLE RENDERER
    // ========================================================

    const renderRegistrationTable = (rows: Registration[]) => (
        <div style={{ width: "100%", overflow: "hidden" }}>
            <table
                style={{
                    width: "100%",
                    maxWidth: "100%",
                    tableLayout: "fixed",
                    borderCollapse: "collapse",
                    fontFamily: "Arial, Helvetica, sans-serif",
                }}
            >
                <colgroup>
                    <col style={{ width: "6%" }} />
                    <col style={{ width: "12%" }} />
                    <col style={{ width: "13%" }} />
                    <col style={{ width: "9%" }} />
                    <col style={{ width: "12%" }} />
                    <col style={{ width: "12%" }} />
                    <col style={{ width: "15%" }} />
                    <col style={{ width: "10%" }} />
                    <col style={{ width: "11%" }} />
                </colgroup>

                <thead>
                    <tr style={{ backgroundColor: "#075B3A" }}>
                        <th style={tableHeaderStyle}>தொடர் இல</th>
                        <th style={tableHeaderStyle}>கிராம சேவகர் பிரிவு</th>
                        <th style={tableHeaderStyle}>பெயர்</th>
                        <th style={tableHeaderStyle}>தே.அ.அ</th>
                        <th style={tableHeaderStyle}>வசிப்பிடம்</th>
                        <th style={tableHeaderStyle}>வியாபார நிலையம்</th>
                        <th style={tableHeaderStyle}>
                            <div>வியாபார பதிவுச்சான்றிதழ் இலக்கம்</div>
                        </th>
                        <th style={tableHeaderStyle}>வியாபார தன்மை</th>
                        <th style={{ ...tableHeaderStyle, borderRight: "none" }}>
                            வியாபாரத்தின் பெயர்
                        </th>
                    </tr>
                </thead>

                <tbody>
                    {rows.map((registration, index) => (
                        <tr
                            key={registration.id}
                            style={{
                                borderBottom: "1px solid #e5e5e5",
                                backgroundColor:
                                    index % 2 === 0 ? "#ffffff" : "#F9FAF7",
                            }}
                        >
                            <td
                                style={{
                                    ...tableCellStyle,
                                    textAlign: "center",
                                    color: "#075B3A",
                                    fontWeight: 600,
                                }}
                            >
                                {registration.import_id ?? index + 1}
                            </td>
                            <td style={{ ...tableCellStyle, textAlign: "center" }}>
                                {registration.gn_division || "-"}
                            </td>
                            <td style={{ ...tableCellStyle, textAlign: "left" }}>
                                {registration.individual_name || "-"}
                            </td>
                            <td style={{ ...tableCellStyle, textAlign: "center" }}>
                                {registration.nic || "-"}
                            </td>
                            <td style={{ ...tableCellStyle, textAlign: "left" }}>
                                {registration.residence || "-"}
                            </td>
                            <td style={{ ...tableCellStyle, textAlign: "left" }}>
                                {registration.principal_place || "-"}
                            </td>
                            <td
                                style={{
                                    ...tableCellStyle,
                                    textAlign: "center",
                                    color: "#075B3A",
                                    fontWeight: 600,
                                }}
                            >
                                {registration.registration_no || "-"}
                            </td>
                            <td style={{ ...tableCellStyle, textAlign: "left" }}>
                                {registration.business_nature || "-"}
                            </td>
                            <td
                                style={{
                                    ...tableCellStyle,
                                    textAlign: "left",
                                    fontWeight: 600,
                                }}
                            >
                                {registration.business_name || "-"}
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );

    // ========================================================
    // REUSABLE SECTION HEADER
    // ========================================================

    const renderSectionHeader = (
        title: string,
        count: number,
        level: "year" | "quarter"
    ) => (
        <div
            style={{
                display: "flex",
                alignItems: "center",
                gap: "12px",
                backgroundColor: level === "year" ? "#F0F4EE" : "#FBF6E4",
                borderLeft: "5px solid #C9A227",
                padding: level === "year" ? "10px 16px" : "8px 16px",
                borderRadius: "6px 6px 0 0",
                borderBottom:
                    level === "year"
                        ? "2px solid #075B3A"
                        : "1px solid #C9A227",
            }}
        >
            <span
                style={{
                    color: "#075B3A",
                    fontSize: level === "year" ? "20px" : "16px",
                    fontWeight: 700,
                }}
            >
                {title}
            </span>

            <span
                style={{
                    backgroundColor: "#075B3A",
                    color: "#ffffff",
                    fontSize: "12px",
                    fontWeight: 700,
                    padding: "3px 10px",
                    borderRadius: "12px",
                }}
            >
                {count} record{count !== 1 ? "s" : ""}
            </span>
        </div>
    );

    // ========================================================
    // JSX
    // ========================================================

    return (
        <div
            style={{
                minHeight: "100vh",
                backgroundColor: "#F7F8F3",
                display: "flex",
                flexDirection: "column",
                fontFamily: "Arial, Helvetica, sans-serif",
                overflowX: "hidden",
            }}
        >
            {/* ==================================================
                HEADER
            ================================================== */}

            <header
                style={{
                    background:
                        "linear-gradient(135deg, #075B3A 0%, #087447 55%, #06452E 100%)",
                    borderBottom: "3px solid #C9A227",
                    padding: "28px 40px",
                }}
            >
                <div
                    style={{
                        width: "100%",
                        maxWidth: "1400px",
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
                            borderRadius: "50%",
                            backgroundColor: "#ffffff",
                            border: "2px solid #C9A227",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            flexShrink: 0,
                            overflow: "hidden",
                        }}
                    >
                        <img
                            src="/images/government-logo.png"
                            alt="Government Logo"
                            style={{
                                width: "72px",
                                height: "72px",
                                objectFit: "contain",
                            }}
                            onError={(e) => {
                                e.currentTarget.style.display = "none";
                            }}
                        />
                    </div>

                    {/* OFFICE LOGO */}

                    <div
                        style={{
                            width: "82px",
                            height: "82px",
                            borderRadius: "50%",
                            backgroundColor: "#ffffff",
                            border: "2px solid #C9A227",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            flexShrink: 0,
                            overflow: "hidden",
                        }}
                    >
                        <img
                            src="/images/office_logo.jpg"
                            alt="Office Logo"
                            style={{
                                width: "100%",
                                height: "100%",
                                objectFit: "contain",
                                borderRadius: "50%",
                                transform: "scale(2.1)",
                            }}
                            onError={(e) => {
                                e.currentTarget.style.display = "none";
                            }}
                        />
                    </div>

                    {/* HEADER TEXT */}

                    <div
                        style={{
                            flex: 1,
                            minWidth: 0,
                        }}
                    >
                        <div
                            style={{
                                color: "#ffffff",
                                fontSize: "19px",
                                fontWeight: 700,
                                marginBottom: "4px",
                            }}
                        >
                            மண்முனை மேற்கு பிரதேச செயலகம்
                        </div>

                        <div
                            style={{
                                color: "#D4AF37",
                                fontSize: "16px",
                                fontWeight: 700,
                                marginBottom: "4px",
                            }}
                        >
                            මන්මුනේ බටහිර ප්‍රාදේශීය ලේකම් කාර්යාලය
                        </div>

                        <div
                            style={{
                                color: "#ffffff",
                                fontSize: "18px",
                                fontWeight: 700,
                                marginBottom: "5px",
                            }}
                        >
                            Manmunai West Divisional Secretariat
                        </div>

                        <div
                            style={{
                                color: "#D4AF37",
                                fontSize: "13px",
                                fontWeight: 600,
                            }}
                        >
                            BUSINESS NAME REGISTRATION · BNR PORTAL
                        </div>
                    </div>

                    {/* USER SECTION */}

                    <div
                        style={{
                            display: "flex",
                            flexDirection: "column",
                            alignItems: "flex-end",
                            gap: "8px",
                            flexShrink: 0,
                        }}
                    >
                        <div
                            style={{
                                color: "#ffffff",
                                fontSize: "13px",
                            }}
                        >
                            Logged in as
                        </div>

                        <div
                            style={{
                                color: "#D4AF37",
                                fontWeight: 700,
                                fontSize: "15px",
                            }}
                        >
                            {username}
                        </div>

                        <button
                            onClick={handleLogout}
                            style={{
                                backgroundColor: "#ffffff",
                                color: "#075B3A",
                                border: "1px solid #C9A227",
                                borderRadius: "6px",
                                padding: "7px 16px",
                                fontSize: "13px",
                                fontWeight: 700,
                                cursor: "pointer",
                                fontFamily: "Arial, Helvetica, sans-serif",
                            }}
                        >
                            Logout
                        </button>
                    </div>
                </div>
            </header>

            {/* ==================================================
                MAIN CONTENT
            ================================================== */}

            <main
                style={{
                    width: "100%",
                    margin: "0 auto",
                    padding: "35px 30px",
                    boxSizing: "border-box",
                    flex: 1,
                }}
            >
                {/* ==================================================
                    PAGE TITLE
                ================================================== */}

                <div
                    style={{
                        width: "100%",
                        maxWidth: "1400px",
                        margin: "0 auto 25px auto",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        flexWrap: "wrap",
                        gap: "15px",
                    }}
                >
                    <h1
                        style={{
                            margin: 0,
                            color: "#075B3A",
                            fontSize: "28px",
                            fontWeight: 700,
                            fontFamily: "Arial, Helvetica, sans-serif",
                        }}
                    >
                        Business Registration Dashboard
                    </h1>

                    <div
                        style={{
                            display: "flex",
                            gap: "12px",
                            flexWrap: "wrap",
                        }}
                    >
                        <button
                            onClick={() => navigate("/reports")}
                            style={{
                                backgroundColor: "#075B3A",
                                color: "#ffffff",
                                border: "none",
                                borderRadius: "7px",
                                padding: "14px 24px",
                                fontSize: "16px",
                                fontWeight: 700,
                                cursor: "pointer",
                                boxShadow: "0 3px 8px rgba(0,0,0,0.15)",
                                fontFamily: "Arial, Helvetica, sans-serif",
                            }}
                        >
                            Reports
                        </button>

                        <button
                            onClick={handleNewRegistration}
                            style={{
                                backgroundColor: "#C9A227",
                                color: "#ffffff",
                                border: "none",
                                borderRadius: "7px",
                                padding: "14px 24px",
                                fontSize: "16px",
                                fontWeight: 700,
                                cursor: "pointer",
                                boxShadow: "0 3px 8px rgba(0,0,0,0.15)",
                                fontFamily: "Arial, Helvetica, sans-serif",
                            }}
                        >
                            + New Business Registration
                        </button>
                    </div>
                </div>

                {/* ==================================================
                    SUMMARY CARDS
                ================================================== */}

                <div
                    style={{
                        width: "100%",
                        maxWidth: "1400px",
                        margin: "0 auto",
                        display: "grid",
                        gridTemplateColumns: "repeat(3, 1fr)",
                        gap: "20px",
                        marginBottom: "15px",
                    }}
                >
                    {/* TOTAL */}

                    <div
                        style={{
                            backgroundColor: "#ffffff",
                            borderRadius: "10px",
                            padding: "22px",
                            borderLeft: "5px solid #075B3A",
                            boxShadow: "0 2px 8px rgba(0,0,0,0.08)",
                        }}
                    >
                        <div
                            style={{
                                color: "#666",
                                fontSize: "13px",
                                marginBottom: "8px",
                            }}
                        >
                            Total Registrations
                            {selectedYear !== "All" && ` (${selectedYear})`}
                        </div>

                        <div
                            style={{
                                color: "#075B3A",
                                fontSize: "30px",
                                fontWeight: 700,
                            }}
                        >
                            {totalRegistrations}
                        </div>
                    </div>

                    {/* SUBMITTED */}

                    <div
                        style={{
                            backgroundColor: "#ffffff",
                            borderRadius: "10px",
                            padding: "22px",
                            borderLeft: "5px solid #C9A227",
                            boxShadow: "0 2px 8px rgba(0,0,0,0.08)",
                        }}
                    >
                        <div
                            style={{
                                color: "#666",
                                fontSize: "13px",
                                marginBottom: "8px",
                            }}
                        >
                            Submitted
                        </div>

                        <div
                            style={{
                                color: "#C9A227",
                                fontSize: "30px",
                                fontWeight: 700,
                            }}
                        >
                            {submittedRegistrations}
                        </div>
                    </div>

                    {/* DRAFTS */}

                    <div
                        style={{
                            backgroundColor: "#ffffff",
                            borderRadius: "10px",
                            padding: "22px",
                            borderLeft: "5px solid #2E7D32",
                            boxShadow: "0 2px 8px rgba(0,0,0,0.08)",
                        }}
                    >
                        <div
                            style={{
                                color: "#666",
                                fontSize: "13px",
                                marginBottom: "8px",
                            }}
                        >
                            Drafts
                        </div>

                        <div
                            style={{
                                color: "#2E7D32",
                                fontSize: "30px",
                                fontWeight: 700,
                            }}
                        >
                            {draftRegistrations}
                        </div>
                    </div>
                </div>

                {/* ==================================================
                    VIEW REGISTRATIONS BUTTON
                ================================================== */}

                {!showRegistrations && (
                    <div
                        style={{
                            width: "100%",
                            maxWidth: "1400px",
                            margin: "0 auto 30px auto",
                            display: "flex",
                            justifyContent: "flex-end",
                        }}
                    >
                        <button
                            onClick={handleViewRegistrations}
                            style={{
                                backgroundColor: "#075B3A",
                                color: "#ffffff",
                                border: "1px solid #06452E",
                                borderRadius: "7px",
                                padding: "12px 22px",
                                fontSize: "14px",
                                fontWeight: 700,
                                cursor: "pointer",
                                boxShadow: "0 3px 8px rgba(0,0,0,0.12)",
                                fontFamily: "Arial, Helvetica, sans-serif",
                            }}
                        >
                            View Registrations
                        </button>
                    </div>
                )}

                {/* ==================================================
                    REGISTRATION LIST
                ================================================== */}

                {showRegistrations && (
                    <div
                        style={{
                            width: "100%",
                            margin: "0 auto",
                            backgroundColor: "#ffffff",
                            borderRadius: "10px",
                            padding: "20px 15px",
                            boxShadow: "0 2px 8px rgba(0,0,0,0.08)",
                            boxSizing: "border-box",
                        }}
                    >
                        {/* ==================================================
                            LIST HEADER + YEAR FILTER + SEARCH
                        ================================================== */}

                        <div
                            style={{
                                width: "100%",
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                                marginBottom: "18px",
                                gap: "15px",
                                flexWrap: "wrap",
                            }}
                        >
                            <h2
                                style={{
                                    margin: 0,
                                    color: "#075B3A",
                                    fontSize: "22px",
                                    fontWeight: 700,
                                }}
                            >
                                Business Registrations
                            </h2>

                            <div
                                style={{
                                    display: "flex",
                                    alignItems: "center",
                                    gap: "10px",
                                    marginLeft: "auto",
                                    flexWrap: "wrap",
                                }}
                            >
                                <button
                                    onClick={handleRefresh}
                                    style={{
                                        backgroundColor: "#075B3A",
                                        color: "#ffffff",
                                        border: "none",
                                        borderRadius: "6px",
                                        padding: "9px 14px",
                                        fontSize: "13px",
                                        fontWeight: 600,
                                        cursor: "pointer",
                                        whiteSpace: "nowrap",
                                        fontFamily:
                                            "Arial, Helvetica, sans-serif",
                                    }}
                                >
                                    Refresh
                                </button>

                                {/* YEAR FILTER */}

                                <select
                                    value={selectedYear}
                                    onChange={(e) =>
                                        setSelectedYear(e.target.value)
                                    }
                                    style={{
                                        padding: "9px 12px",
                                        border: "1px solid #d5d5d5",
                                        borderRadius: "6px",
                                        fontSize: "14px",
                                        outline: "none",
                                        fontFamily:
                                            "Arial, Helvetica, sans-serif",
                                        backgroundColor: "#ffffff",
                                        cursor: "pointer",
                                    }}
                                >
                                    <option value="All">All Years</option>
                                    {availableYears.map((year) => (
                                        <option key={year} value={year}>
                                            {year}
                                        </option>
                                    ))}
                                </select>

                                {/* SEARCH */}

                                <input
                                    type="text"
                                    placeholder="Search..."
                                    value={searchTerm}
                                    onChange={(e) =>
                                        setSearchTerm(e.target.value)
                                    }
                                    style={{
                                        width: "300px",
                                        boxSizing: "border-box",
                                        padding: "9px 12px",
                                        border: "1px solid #d5d5d5",
                                        borderRadius: "6px",
                                        fontSize: "14px",
                                        outline: "none",
                                        fontFamily:
                                            "Arial, Helvetica, sans-serif",
                                        backgroundColor: "#ffffff",
                                    }}
                                />
                            </div>
                        </div>

                        {/* ==================================================
                            ERROR
                        ================================================== */}

                        {error && (
                            <div
                                style={{
                                    backgroundColor: "#fdecea",
                                    color: "#b71c1c",
                                    border: "1px solid #ef9a9a",
                                    padding: "12px",
                                    borderRadius: "6px",
                                    marginBottom: "15px",
                                    fontSize: "14px",
                                }}
                            >
                                {error}
                            </div>
                        )}

                        {/* ==================================================
                            LOADING / DATA
                        ================================================== */}

                        {loading ? (
                            <div
                                style={{
                                    textAlign: "center",
                                    padding: "40px",
                                    color: "#666",
                                    fontSize: "14px",
                                }}
                            >
                                Loading registration data...
                            </div>
                        ) : filteredRegistrations.length === 0 ? (
                            <div
                                style={{
                                    textAlign: "center",
                                    padding: "40px",
                                    color: "#777",
                                    fontSize: "14px",
                                }}
                            >
                                No registration records found.
                            </div>
                        ) : (
                            /* ==================================================
                               GROUPED BY YEAR (2025 / 2026)
                               2026 IS FURTHER SPLIT BY QUARTER
                            ================================================== */

                            <div style={{ width: "100%" }}>
                                {sortedYears.map((year) => (
                                    <div
                                        key={year}
                                        style={{ marginBottom: "32px" }}
                                    >
                                        {/* YEAR HEADER BAR */}

                                        {renderSectionHeader(
                                            `Year ${year}`,
                                            registrationsByYear[year].length,
                                            "year"
                                        )}

                                        {/* ==================================================
                                            YEAR 2026 — SPLIT BY QUARTER
                                        ================================================== */}

                                        {year === "2026" ? (
                                            <div>
                                                {QUARTER_ORDER.map((q) => {
                                                    const rows =
                                                        registrations2026ByQuarter[
                                                            q
                                                        ];

                                                    if (
                                                        !rows ||
                                                        rows.length === 0
                                                    ) {
                                                        return null;
                                                    }

                                                    return (
                                                        <div
                                                            key={q}
                                                            style={{
                                                                marginTop:
                                                                    "14px",
                                                            }}
                                                        >
                                                            {renderSectionHeader(
                                                                QUARTER_LABEL[
                                                                    q
                                                                ],
                                                                rows.length,
                                                                "quarter"
                                                            )}
                                                            {renderRegistrationTable(
                                                                rows
                                                            )}
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        ) : (
                                            /* ==================================================
                                               YEAR 2025 — SINGLE TABLE
                                            ================================================== */
                                            renderRegistrationTable(
                                                registrationsByYear[year]
                                            )
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}
            </main>

            {/* ==================================================
                FOOTER
            ================================================== */}

            <footer
                style={{
                    background:
                        "linear-gradient(135deg, #075B3A, #06452E)",
                    borderTop: "3px solid #C9A227",
                    color: "#FFFFFF",
                    textAlign: "center",
                    padding: "22px 20px",
                    width: "100%",
                    boxSizing: "border-box",
                    flexShrink: 0,
                }}
            >
                {/* LOGOS */}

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
                        onError={(e) => {
                            e.currentTarget.style.display = "none";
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
                        onError={(e) => {
                            e.currentTarget.style.display = "none";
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

export default Dashboard;