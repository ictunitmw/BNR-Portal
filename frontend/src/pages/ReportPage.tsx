import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabase";
import type { TDocumentDefinitions, Content } from "pdfmake/interfaces";
import pdfFonts from "../vfs_fonts_tamil";

// ============================================================
// TAMIL FONT REGISTRATION (applied inside handleDownloadPDF)
// ============================================================

const TAMIL_FONTS = {
  TamilFont: {
    normal: "NotoSansTamil-Regular.ttf",
    bold: "NotoSansTamil-Bold.ttf",
    italics: "NotoSansTamil-Regular.ttf",
    bolditalics: "NotoSansTamil-Bold.ttf",
  },
};

// ============================================================
// API
// ============================================================



// ============================================================
// REGISTRATION INTERFACE
// ============================================================

interface Registration {
  id: number;
  import_id?: number | string | null;
  registration_type?: string | null;
  status?: string | null;
  registration_no?: string | null;
  business_name?: string | null;
  business_nature?: string | null;
  principal_place?: string | null;
  commencement_date?: string | null;
  other_business_names?: string | null;
  individual_name?: string | null;
  former_name?: string | null;
  nationality?: string | null;
  nationality_origin?: string | null;
  residence?: string | null;
  other_occupation?: string | null;
  nic?: string | null;
  contact_number?: string | null;
  gn_division?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
  submitted_at?: string | null;
}

// ============================================================
// YEAR 2025 WHITELIST (must match Dashboard.tsx)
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
// YEAR 2026 — FORCED QUARTER 2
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
// YEAR 2026 — FORCED QUARTER 3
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
];

const FORCE_2026_Q3_SET = new Set(
  FORCE_2026_Q3_REGISTRATION_NUMBERS.map((n) => n.trim().toUpperCase())
);

// ============================================================
// CLASSIFIERS
// ============================================================

type YearClass = "2025" | "2026";
type QuarterClass = "Q1" | "Q2" | "Q3" | "Q4";

const classifyYear = (registrationNo: string | null | undefined): YearClass => {
  if (!registrationNo) return "2026";
  const key = String(registrationNo).trim().toUpperCase();
  return YEAR_2025_SET.has(key) ? "2025" : "2026";
};

const getRecordDate = (reg: Registration): Date | null => {
  const raw = reg.submitted_at || reg.created_at || reg.updated_at || null;
  if (!raw) return null;
  const d = new Date(raw);
  return isNaN(d.getTime()) ? null : d;
};

const classifyQuarter = (reg: Registration): QuarterClass => {
  if (reg.registration_no) {
    const key = String(reg.registration_no).trim().toUpperCase();
    if (FORCE_2026_Q2_SET.has(key)) return "Q2";
    if (FORCE_2026_Q3_SET.has(key)) return "Q3";
  }

  const date = getRecordDate(reg);
  if (!date) return "Q1";

  const month = date.getMonth();
  if (month >= 0 && month <= 2) return "Q1";
  if (month >= 3 && month <= 5) return "Q2";
  if (month >= 6 && month <= 8) return "Q3";
  return "Q4";
};

const QUARTER_LABEL: Record<QuarterClass, string> = {
  Q1: "காலாண்டு 1 (ஜனவரி - மார்ச்)",
  Q2: "காலாண்டு 2 (ஏப்ரல் - ஜூன்)",
  Q3: "காலாண்டு 3 (ஜூலை - செப்டம்பர்)",
  Q4: "காலாண்டு 4 (அக்டோபர் - டிசம்பர்)",
};

const QUARTER_ORDER: QuarterClass[] = ["Q1", "Q2", "Q3", "Q4"];

// ============================================================
// REPORT MODES
// ============================================================

type ReportMode = "quarterly" | "gn" | "yearly";

// ============================================================
// PDF HELPERS
// ============================================================

function buildPdfTable(rows: Registration[]): Content {
  const body: any[][] = [
    [
      { text: "#", style: "tableHeader" },
      { text: "GN Division", style: "tableHeader" },
      { text: "Name", style: "tableHeader" },
      { text: "NIC", style: "tableHeader" },
      { text: "Business Name", style: "tableHeader" },
      { text: "Reg. No", style: "tableHeader" },
      { text: "Date", style: "tableHeader" },
    ],
  ];

  rows.forEach((r, i) => {
    body.push([
      { text: String(i + 1), alignment: "center" },
      { text: r.gn_division || "-", alignment: "center" },
      { text: r.individual_name || "-" },
      { text: r.nic || "-", alignment: "center" },
      { text: r.business_name || "-" },
      {
        text: r.registration_no || "-",
        color: "#075B3A",
        bold: true,
        alignment: "center",
      },
      {
        text: (r.submitted_at || r.created_at || "").substring(0, 10) || "-",
        alignment: "center",
      },
    ]);
  });

  return {
    table: {
      headerRows: 1,
      widths: ["4%", "12%", "18%", "12%", "18%", "18%", "18%"],
      body,
    },
    layout: "lightHorizontalLines",
  };
}

// ============================================================
// COMPONENT
// ============================================================

export default function ReportsPage() {
  const navigate = useNavigate();
  const reportRef = useRef<HTMLDivElement>(null);

  const username = localStorage.getItem("username") || "User";

  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [downloading, setDownloading] = useState(false);

  const [selectedYear, setSelectedYear] = useState<YearClass>("2026");
  const [selectedGN, setSelectedGN] = useState<string>("ALL");
  const [mode, setMode] = useState<ReportMode>("quarterly");

  // ==========================================================
  // FETCH
  // ==========================================================

  
  // ==========================================================
  // FETCH REGISTRATIONS FROM SUPABASE
  // ==========================================================

  useEffect(() => {
    const load = async () => {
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
          "Production report records loaded:",
          data.length
        );

      } catch (err) {
        console.error("Report loading error:", err);

        setError(
          "Unable to load registration data from Supabase."
        );

      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);


  // ==========================================================
  // DERIVED
  // ==========================================================

  const availableGNs = useMemo(() => {
    const set = new Set<string>();
    registrations.forEach((r) => {
      if (r.gn_division) set.add(r.gn_division.trim());
    });
    return Array.from(set).sort();
  }, [registrations]);

  const filteredByYearGN = useMemo(() => {
    return registrations.filter((r) => {
      const y = classifyYear(r.registration_no);
      if (y !== selectedYear) return false;
      if (selectedGN !== "ALL" && (r.gn_division || "").trim() !== selectedGN)
        return false;
      return true;
    });
  }, [registrations, selectedYear, selectedGN]);

  const registrationsByQuarter = useMemo(() => {
    const acc: Record<QuarterClass, Registration[]> = {
      Q1: [],
      Q2: [],
      Q3: [],
      Q4: [],
    };
    filteredByYearGN.forEach((r) => {
      acc[classifyQuarter(r)].push(r);
    });
    return acc;
  }, [filteredByYearGN]);

  const gnGrouped = useMemo(() => {
    const map: Record<string, Registration[]> = {};
    filteredByYearGN.forEach((r) => {
      const key = (r.gn_division || "UNSPECIFIED").trim() || "UNSPECIFIED";
      if (!map[key]) map[key] = [];
      map[key].push(r);
    });

    const sortedKeys = Object.keys(map).sort();
    const orderedKeys =
      selectedGN !== "ALL"
        ? [
            ...sortedKeys.filter((k) => k === selectedGN),
            ...sortedKeys.filter((k) => k !== selectedGN),
          ]
        : sortedKeys;

    return orderedKeys.map((k) => ({ gn: k, items: map[k] }));
  }, [filteredByYearGN, selectedGN]);

  const yearlySummary = useMemo(() => {
    const map: Record<YearClass, number> = { "2025": 0, "2026": 0 };
    registrations.forEach((r) => {
      map[classifyYear(r.registration_no)] += 1;
    });
    return (["2025", "2026"] as YearClass[])
      .filter((y) => map[y] > 0)
      .map((y) => ({ year: y, count: map[y] }));
  }, [registrations]);

  // ==========================================================
  // PRINT & PDF
  // ==========================================================

  const handlePrint = () => window.print();

  const handleDownloadPDF = async () => {
    try {
      setDownloading(true);

      // ---- DYNAMIC IMPORT: load pdfmake at click time ----
      const pdfMakeModule = await import("pdfmake/build/pdfmake");
      const pdfMake: any = (pdfMakeModule as any).default ?? pdfMakeModule;

      // ---- THE FIX: pass the inner flat vfs map, not the wrapper ----
      const vfsMap = pdfFonts.pdfMake.vfs;

      if (typeof pdfMake.addVirtualFileSystem === "function") {
        // pdfmake v0.3+ expects { filename: base64 }
        pdfMake.addVirtualFileSystem(vfsMap);
      } else {
        // Fallback for older pdfmake builds
        pdfMake.vfs = vfsMap;
      }

      pdfMake.fonts = TAMIL_FONTS;

      // Debug: confirm fonts are actually in the VFS
      console.log(
        "[PDF] vfs keys:",
        Object.keys(pdfMake.vfs || {}),
        "| version:",
        pdfMake.version || "(unknown)"
      );

      const content: any[] = [];

      // Title block
      content.push({
        text: "Business Name Registration – Report",
        style: "reportTitle",
      });
      content.push({
        text: `Year: ${selectedYear}     GN Division: ${
          selectedGN === "ALL" ? "All" : selectedGN
        }`,
        style: "reportSubTitle",
      });
      content.push({
        text: `Generated on ${new Date().toLocaleString()}`,
        style: "reportDate",
      });

      // QUARTERLY
      if (mode === "quarterly") {
        QUARTER_ORDER.forEach((q) => {
          const rows = registrationsByQuarter[q];
          content.push({
            text: `${QUARTER_LABEL[q]} — ${rows.length} registration${
              rows.length !== 1 ? "s" : ""
            }`,
            style: "sectionHeading",
            pageBreak: "before",
          });
          if (rows.length === 0) {
            content.push({
              text: "No registrations in this quarter.",
              style: "emptyNote",
            });
          } else {
            content.push(buildPdfTable(rows));
          }
        });
      }

      // GN
      if (mode === "gn") {
        if (gnGrouped.length === 0) {
          content.push({
            text: "No registrations found.",
            style: "emptyNote",
          });
        } else {
          gnGrouped.forEach((group) => {
            content.push({
              text: `${group.gn} — ${group.items.length} registration${
                group.items.length !== 1 ? "s" : ""
              }`,
              style: "sectionHeading",
              pageBreak: "before",
            });
            content.push(buildPdfTable(group.items));
          });
        }
      }

      // YEARLY
      if (mode === "yearly") {
        const body: any[][] = [
          [
            { text: "Year", style: "tableHeader" },
            { text: "Total Registrations", style: "tableHeader" },
          ],
        ];
        yearlySummary.forEach((row) => {
          body.push([
            { text: String(row.year), bold: true },
            { text: String(row.count), alignment: "center" },
          ]);
        });
        content.push({
          table: { headerRows: 1, widths: ["30%", "70%"], body },
          layout: "lightHorizontalLines",
        });
      }

      const docDefinition: TDocumentDefinitions = {
        content,
        defaultStyle: {
          font: "TamilFont",
          fontSize: 9,
        },
        styles: {
          reportTitle: {
            fontSize: 16,
            bold: true,
            color: "#075B3A",
            alignment: "center",
            margin: [0, 0, 0, 6],
          },
          reportSubTitle: {
            fontSize: 11,
            alignment: "center",
            margin: [0, 0, 0, 4],
          },
          reportDate: {
            fontSize: 9,
            color: "#666",
            alignment: "center",
            margin: [0, 0, 0, 12],
          },
          sectionHeading: {
            fontSize: 12,
            bold: true,
            color: "#075B3A",
            margin: [0, 0, 0, 6],
          },
          emptyNote: {
            fontSize: 10,
            italics: true,
            color: "#777",
            margin: [0, 4, 0, 8],
          },
          tableHeader: {
            bold: true,
            fontSize: 9,
            color: "#FFFFFF",
            fillColor: "#075B3A",
            alignment: "center",
            margin: [2, 4, 2, 4],
          },
        },
        pageMargins: [20, 20, 20, 20],
      };

      pdfMake
        .createPdf(docDefinition)
        .download(`BNR_Report_${mode}_${selectedYear}.pdf`);
    } catch (err) {
      console.error("PDF generation error:", err);
      alert(
        "Unable to generate PDF. Check the browser console.\n\nIf Tamil text is still broken, use Print → Save as PDF."
      );
    } finally {
      setDownloading(false);
    }
  };

  // ==========================================================
  // RENDER
  // ==========================================================

  return (
    <div style={pageStyle}>
      {/* HEADER */}
      <header
        className="reports-header no-print"
        style={{
          background:
            "linear-gradient(135deg, #075B3A 0%, #087447 55%, #06452E 100%)",
          borderBottom: "3px solid #C9A227",
          padding: "18px 25px",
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
          <div style={headerLogoStyle}>
            <img
              src="/images/government-logo.png"
              alt="Government Logo"
              style={{ width: "72px", height: "72px", objectFit: "contain" }}
              onError={(e) => (e.currentTarget.style.display = "none")}
            />
          </div>
          <div style={headerLogoStyle}>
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
              onError={(e) => (e.currentTarget.style.display = "none")}
            />
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ color: "#FFFFFF", fontWeight: 700, fontSize: "19px" }}>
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
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "flex-end",
              gap: "8px",
            }}
          >
            <div style={{ color: "#ffffff", fontSize: "13px" }}>Logged in as</div>
            <div style={{ color: "#D4AF37", fontWeight: 700, fontSize: "15px" }}>
              {username}
            </div>
            <button
              onClick={() => {
                localStorage.removeItem("isLoggedIn");
                localStorage.removeItem("username");
                navigate("/");
              }}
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

      {/* ACTION BAR */}
      <div className="no-print" style={actionBarStyle}>
        <button onClick={() => navigate("/dashboard")} style={secondaryButtonStyle}>
          ← Dashboard
        </button>
        <button onClick={handlePrint} style={secondaryButtonStyle}>
          🖨 Print
        </button>
        <button
          onClick={handleDownloadPDF}
          disabled={downloading}
          style={{
            ...pdfButtonStyle,
            opacity: downloading ? 0.6 : 1,
            cursor: downloading ? "not-allowed" : "pointer",
          }}
        >
          {downloading ? "Generating PDF..." : "↓ Download PDF"}
        </button>
      </div>

      {/* FILTERS */}
      <div className="no-print" style={filtersWrapperStyle}>
        <div style={filterGroupStyle}>
          <label style={filterLabelStyle}>Year</label>
          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(e.target.value as YearClass)}
            style={filterInputStyle}
          >
            <option value="2025">2025</option>
            <option value="2026">2026</option>
          </select>
        </div>

        <div style={filterGroupStyle}>
          <label style={filterLabelStyle}>GN Division</label>
          <select
            value={selectedGN}
            onChange={(e) => setSelectedGN(e.target.value)}
            style={filterInputStyle}
          >
            <option value="ALL">All GN Divisions</option>
            {availableGNs.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        </div>

        <div style={filterGroupStyle}>
          <label style={filterLabelStyle}>Report Type</label>
          <select
            value={mode}
            onChange={(e) => setMode(e.target.value as ReportMode)}
            style={filterInputStyle}
          >
            <option value="quarterly">Quarterly Report</option>
            <option value="gn">GN Division Report</option>
            <option value="yearly">Yearly Summary</option>
          </select>
        </div>
      </div>

      {/* REPORT */}
      <main style={mainStyle}>
        <div ref={reportRef} className="report-print-area" style={reportAreaStyle}>
          <div style={{ textAlign: "center", marginBottom: "20px" }}>
            <div style={{ fontSize: "20px", fontWeight: 700, color: "#075B3A" }}>
              Business Name Registration – Report
            </div>
            <div style={{ fontSize: "14px", color: "#444", marginTop: "4px" }}>
              Year: <strong>{selectedYear}</strong> · GN Division:{" "}
              <strong>{selectedGN === "ALL" ? "All" : selectedGN}</strong> ·{" "}
              {mode === "quarterly" && "Quarterly Breakdown"}
              {mode === "gn" && "GN Division Breakdown"}
              {mode === "yearly" && "Yearly Summary"}
            </div>
            <div style={{ fontSize: "12px", color: "#666", marginTop: "2px" }}>
              Generated on {new Date().toLocaleString()}
            </div>
          </div>

          {loading && <div style={infoStyle}>Loading registrations…</div>}
          {error && <div style={errorStyle}>{error}</div>}

          {!loading && !error && mode === "quarterly" && (
            <>
              <div style={summaryGridStyle}>
                {QUARTER_ORDER.map((q) => (
                  <div key={q} style={summaryCardStyle}>
                    <div style={{ fontSize: "12px", color: "#666" }}>
                      {QUARTER_LABEL[q]}
                    </div>
                    <div
                      style={{
                        fontSize: "26px",
                        fontWeight: 700,
                        color: "#075B3A",
                      }}
                    >
                      {registrationsByQuarter[q].length}
                    </div>
                  </div>
                ))}
              </div>

              {QUARTER_ORDER.map((q) => {
                const rows = registrationsByQuarter[q];
                return (
                  <section key={q} style={{ marginTop: "25px" }}>
                    <h3 style={sectionHeadingStyle}>
                      {QUARTER_LABEL[q]} — {rows.length} registration
                      {rows.length !== 1 ? "s" : ""}
                    </h3>
                    {rows.length === 0 ? (
                      <div style={emptyStyle}>
                        No registrations in this quarter.
                      </div>
                    ) : (
                      <RegistrationTable items={rows} />
                    )}
                  </section>
                );
              })}
            </>
          )}

          {!loading && !error && mode === "gn" && (
            <>
              {gnGrouped.length === 0 ? (
                <div style={emptyStyle}>
                  No registrations found for {selectedYear}.
                </div>
              ) : (
                gnGrouped.map((group) => (
                  <section
                    key={group.gn}
                    style={{
                      marginTop: "20px",
                      ...(selectedGN !== "ALL" && group.gn === selectedGN
                        ? {
                            borderLeft: "4px solid #C9A227",
                            paddingLeft: "10px",
                          }
                        : {}),
                    }}
                  >
                    <h3 style={sectionHeadingStyle}>
                      {group.gn} — {group.items.length} registration
                      {group.items.length !== 1 ? "s" : ""}
                    </h3>
                    <RegistrationTable items={group.items} />
                  </section>
                ))
              )}
            </>
          )}

          {!loading && !error && mode === "yearly" && (
            <table style={tableStyle}>
              <thead>
                <tr>
                  <th style={{ ...thStyle, width: "30%" }}>Year</th>
                  <th style={thStyle}>Total Registrations</th>
                </tr>
              </thead>
              <tbody>
                {yearlySummary.length === 0 ? (
                  <tr>
                    <td colSpan={2} style={emptyStyle}>
                      No data available.
                    </td>
                  </tr>
                ) : (
                  yearlySummary.map((row) => (
                    <tr key={row.year}>
                      <td style={{ ...tdStyle, fontWeight: 700 }}>{row.year}</td>
                      <td style={{ ...tdStyle, textAlign: "center" }}>
                        {row.count}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>
      </main>

      {/* FOOTER */}
      <footer className="no-print" style={screenFooterStyle}>
        <div style={footerLogoRowStyle}>
          <img
            src="/images/government-logo.png"
            alt="Government Logo"
            style={footerGovernmentLogoStyle}
            onError={(e) => (e.currentTarget.style.display = "none")}
          />
          <img
            src="/images/office_logo.jpg"
            alt="Office Logo"
            style={footerOfficeLogoStyle}
            onError={(e) => (e.currentTarget.style.display = "none")}
          />
        </div>
        <div style={footerOfficeNameStyle}>
          Divisional Secretariat - Manmunai West
        </div>
        <div style={footerDevelopedStyle}>
          Developed by <span style={footerICTStyle}>ICT Unit</span>
        </div>
        <div style={footerCopyrightStyle}>
          © Divisional Secretariat Manmunai West
        </div>
      </footer>

      {/* PRINT CSS */}
      <style>
        {`
          @media print {
            @page { size: A4 portrait; margin: 12mm; }
            html, body { margin: 0 !important; padding: 0 !important; background: white !important; }
            body * { visibility: hidden; }
            .report-print-area, .report-print-area * { visibility: visible; }
            .report-print-area {
              position: absolute;
              left: 0;
              top: 0;
              width: 100%;
              padding: 0 !important;
              box-shadow: none !important;
              border: none !important;
            }
            .no-print { display: none !important; }
            .report-print-area table { page-break-inside: auto; }
            .report-print-area tr { page-break-inside: avoid; }
          }
        `}
      </style>
    </div>
  );
}

// ============================================================
// SUB-TABLE
// ============================================================

function RegistrationTable({ items }: { items: Registration[] }) {
  return (
    <div style={{ width: "100%", overflowX: "auto" }}>
      <table style={tableStyle}>
        <thead>
          <tr>
            <th style={{ ...thStyle, width: "5%" }}>#</th>
            <th style={{ ...thStyle, width: "12%" }}>GN Division</th>
            <th style={{ ...thStyle, width: "18%" }}>Name</th>
            <th style={{ ...thStyle, width: "12%" }}>NIC</th>
            <th style={{ ...thStyle, width: "18%" }}>Business Name</th>
            <th style={{ ...thStyle, width: "15%" }}>Reg. No</th>
            <th style={{ ...thStyle, width: "20%" }}>Date</th>
          </tr>
        </thead>
        <tbody>
          {items.map((r, i) => (
            <tr key={r.id}>
              <td style={{ ...tdStyle, textAlign: "center" }}>{i + 1}</td>
              <td style={{ ...tdStyle, textAlign: "center" }}>
                {r.gn_division || "-"}
              </td>
              <td style={tdStyle}>{r.individual_name || "-"}</td>
              <td style={{ ...tdStyle, textAlign: "center" }}>
                {r.nic || "-"}
              </td>
              <td style={tdStyle}>{r.business_name || "-"}</td>
              <td
                style={{
                  ...tdStyle,
                  textAlign: "center",
                  color: "#075B3A",
                  fontWeight: 600,
                }}
              >
                {r.registration_no || "-"}
              </td>
              <td style={{ ...tdStyle, textAlign: "center" }}>
                {(r.submitted_at || r.created_at || "").substring(0, 10) || "-"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ============================================================
// STYLES
// ============================================================

const pageStyle: CSSProperties = {
  minHeight: "100vh",
  background: "#F7F8F3",
  fontFamily: "Arial, Helvetica, sans-serif",
  display: "flex",
  flexDirection: "column",
};

const headerLogoStyle: CSSProperties = {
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
};

const actionBarStyle: CSSProperties = {
  width: "100%",
  boxSizing: "border-box",
  padding: "14px 24px",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  gap: "10px",
  flexWrap: "wrap",
  background: "#FFFFFF",
  borderBottom: "1px solid #DDD",
  boxShadow: "0 2px 6px rgba(0,0,0,0.05)",
};

const baseButtonStyle: CSSProperties = {
  border: "none",
  borderRadius: "6px",
  padding: "10px 17px",
  fontSize: "14px",
  fontWeight: 600,
  cursor: "pointer",
  fontFamily: "Arial, Helvetica, sans-serif",
};

const secondaryButtonStyle: CSSProperties = {
  ...baseButtonStyle,
  background: "#7B1E1E",
  color: "#FFFFFF",
};

const pdfButtonStyle: CSSProperties = {
  ...baseButtonStyle,
  background: "#7B1E1E",
  color: "#FFFFFF",
};

const filtersWrapperStyle: CSSProperties = {
  width: "100%",
  maxWidth: "1200px",
  margin: "18px auto 0",
  padding: "0 20px",
  display: "flex",
  gap: "18px",
  flexWrap: "wrap",
  alignItems: "flex-end",
  boxSizing: "border-box",
};

const filterGroupStyle: CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: "6px",
  minWidth: "200px",
};

const filterLabelStyle: CSSProperties = {
  fontSize: "12px",
  fontWeight: 700,
  color: "#075B3A",
};

const filterInputStyle: CSSProperties = {
  padding: "9px 12px",
  border: "1px solid #C9A227",
  borderRadius: "6px",
  background: "#FFFFFF",
  fontSize: "14px",
  color: "#333",
  fontFamily: "Arial, Helvetica, sans-serif",
};

const mainStyle: CSSProperties = {
  flex: 1,
  width: "100%",
  padding: "20px",
  boxSizing: "border-box",
};

const reportAreaStyle: CSSProperties = {
  width: "100%",
  maxWidth: "1200px",
  margin: "0 auto",
  background: "#FFFFFF",
  padding: "25px",
  borderRadius: "10px",
  boxShadow: "0 2px 8px rgba(0,0,0,0.08)",
  boxSizing: "border-box",
};

const summaryGridStyle: CSSProperties = {
  display: "grid",
  gridTemplateColumns: "repeat(4, 1fr)",
  gap: "12px",
  marginBottom: "10px",
};

const summaryCardStyle: CSSProperties = {
  background: "#F7F8F3",
  border: "1px solid #E0E0E0",
  borderLeft: "4px solid #C9A227",
  borderRadius: "6px",
  padding: "14px 16px",
};

const sectionHeadingStyle: CSSProperties = {
  margin: "0 0 10px 0",
  color: "#075B3A",
  fontSize: "16px",
  fontWeight: 700,
  borderBottom: "2px solid #C9A227",
  paddingBottom: "6px",
};

const tableStyle: CSSProperties = {
  width: "100%",
  borderCollapse: "collapse",
  fontSize: "12px",
  fontFamily: "Arial, Helvetica, sans-serif",
};

const thStyle: CSSProperties = {
  background: "#075B3A",
  color: "#D4AF37",
  padding: "9px 8px",
  textAlign: "center",
  fontWeight: 700,
  border: "1px solid #054A30",
  fontSize: "12px",
};

const tdStyle: CSSProperties = {
  padding: "7px 8px",
  border: "1px solid #E0E0E0",
  verticalAlign: "top",
  color: "#333",
};

const emptyStyle: CSSProperties = {
  padding: "20px",
  textAlign: "center",
  color: "#777",
  fontSize: "13px",
  background: "#FAFAFA",
  border: "1px dashed #CCC",
  borderRadius: "6px",
};

const infoStyle: CSSProperties = {
  textAlign: "center",
  padding: "40px",
  color: "#666",
  fontSize: "14px",
};

const errorStyle: CSSProperties = {
  background: "#fdecea",
  color: "#b71c1c",
  border: "1px solid #ef9a9a",
  padding: "12px",
  borderRadius: "6px",
  fontSize: "14px",
  margin: "10px 0",
};

const screenFooterStyle: CSSProperties = {
  background: "linear-gradient(135deg, #075B3A, #06452E)",
  borderTop: "3px solid #C9A227",
  color: "#FFFFFF",
  textAlign: "center",
  padding: "22px 20px",
};

const footerLogoRowStyle: CSSProperties = {
  display: "flex",
  justifyContent: "center",
  alignItems: "center",
  gap: "18px",
  marginBottom: "10px",
};

const footerGovernmentLogoStyle: CSSProperties = {
  width: "64px",
  height: "64px",
  objectFit: "contain",
  backgroundColor: "#FFFFFF",
  border: "3px solid #D4AF37",
  borderRadius: "50%",
  padding: "6px",
  boxSizing: "border-box",
};

const footerOfficeLogoStyle: CSSProperties = {
  width: "64px",
  height: "64px",
  objectFit: "cover",
  borderRadius: "50%",
  border: "3px solid #D4AF37",
  boxSizing: "border-box",
};

const footerOfficeNameStyle: CSSProperties = {
  fontSize: "15px",
  fontWeight: 700,
  marginBottom: "5px",
};

const footerDevelopedStyle: CSSProperties = {
  fontSize: "12px",
  marginBottom: "4px",
};

const footerICTStyle: CSSProperties = {
  color: "#D4AF37",
  fontWeight: 700,
};

const footerCopyrightStyle: CSSProperties = {
  fontSize: "11px",
  opacity: 0.9,
};