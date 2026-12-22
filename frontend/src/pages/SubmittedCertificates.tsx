
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabase";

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

export default function SubmittedCertificates() {
  const navigate = useNavigate();

  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    loadSubmittedRegistrations();
  }, []);

  async function loadSubmittedRegistrations() {
    try {
      setLoading(true);
      setError("");

      const { data, error: functionError } =
        await supabase.functions.invoke("registrations", {
          method: "GET",
        });

      if (functionError) {
        throw new Error(functionError.message);
      }

      if (data?.error) {
        throw new Error(data.error);
      }

      // Support an array response or an object containing registrations.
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
      console.error("Submitted certificates loading error:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load submitted BR certificates."
      );
    } finally {
      setLoading(false);
    }
  }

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
        String(value || "").toLowerCase().includes(keyword)
      );
    });
  }, [registrations, search]);

  function viewCertificate(id: number) {
    navigate(`/registration/review/${id}`);
  }

  function formatDate(date?: string | null) {
    if (!date) return "-";

    const parsed = new Date(date);

    if (Number.isNaN(parsed.getTime())) return "-";

    return parsed.toLocaleDateString("en-GB");
  }

  return (
    <div style={styles.page}>
      <div style={styles.header}>
        <div>
          <h1 style={styles.heading}>Submitted BR Certificates</h1>
          <p style={styles.subtitle}>
            View confirmed and submitted Business Name Registrations.
          </p>
        </div>

        <button
          type="button"
          style={styles.backButton}
          onClick={() => navigate("/dashboard")}
        >
          ← Back to Dashboard
        </button>
      </div>

      <div style={styles.summary}>
        <div>
          <div style={styles.summaryLabel}>
            Total Submitted Certificates
          </div>
          <div style={styles.summaryNumber}>
            {registrations.length}
          </div>
        </div>
      </div>

      <div style={styles.content}>
        <div style={styles.toolbar}>
          <input
            type="text"
            placeholder="Search registration number, business name, NIC or GN division..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={styles.searchInput}
          />

          <button
            type="button"
            onClick={loadSubmittedRegistrations}
            style={styles.refreshButton}
          >
            ↻ Refresh
          </button>
        </div>

        {loading ? (
          <div style={styles.message}>Loading submitted certificates...</div>
        ) : error ? (
          <div style={styles.error}>
            {error}
            <button
              type="button"
              onClick={loadSubmittedRegistrations}
              style={styles.retryButton}
            >
              Try Again
            </button>
          </div>
        ) : filteredRegistrations.length === 0 ? (
          <div style={styles.message}>
            {registrations.length === 0
              ? "No submitted BR certificates found."
              : "No matching registrations found."}
          </div>
        ) : (
          <div style={styles.tableWrapper}>
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.th}>No.</th>
                  <th style={styles.th}>Registration No.</th>
                  <th style={styles.th}>Business / Applicant Name</th>
                  <th style={styles.th}>Registration Type</th>
                  <th style={styles.th}>NIC</th>
                  <th style={styles.th}>GN Division</th>
                  <th style={styles.th}>Submitted Date</th>
                  <th style={styles.th}>Status</th>
                  <th style={styles.th}>Action</th>
                </tr>
              </thead>

              <tbody>
                {filteredRegistrations.map((item, index) => (
                  <tr key={item.id}>
                    <td style={styles.td}>{index + 1}</td>

                    <td style={styles.td}>
                      {item.registration_no || `ID-${item.id}`}
                    </td>

                    <td style={styles.td}>
                      {item.business_name || item.individual_name || "-"}
                    </td>

                    <td style={styles.td}>
                      {item.registration_type || "-"}
                    </td>

                    <td style={styles.td}>{item.nic || "-"}</td>

                    <td style={styles.td}>
                      {item.gn_division || "-"}
                    </td>

                    <td style={styles.td}>
                      {formatDate(item.submitted_at)}
                    </td>

                    <td style={styles.td}>
                      <span style={styles.status}>
                        SUBMITTED
                      </span>
                    </td>

                    <td style={styles.td}>
                      <button
                        type="button"
                        onClick={() => viewCertificate(item.id)}
                        style={styles.viewButton}
                      >
                        View Certificate
                      </button>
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
}

const styles: Record<string, React.CSSProperties> = {
  page: {
    minHeight: "100vh",
    padding: "28px",
    background: "#f1f5f9",
    fontFamily: "Arial, sans-serif",
    color: "#1e293b",
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "16px",
    marginBottom: "24px",
  },
  heading: {
    margin: 0,
    fontSize: "26px",
    fontWeight: 700,
    color: "#075B3A",
  },
  subtitle: {
    marginTop: "8px",
    marginBottom: 0,
    color: "#64748b",
    fontSize: "14px",
  },
  backButton: {
    padding: "10px 16px",
    border: "1px solid #cbd5e1",
    borderRadius: "7px",
    background: "#ffffff",
    color: "#334155",
    cursor: "pointer",
    fontWeight: 600,
  },
  summary: {
    background: "#ffffff",
    borderRadius: "10px",
    padding: "20px",
    marginBottom: "20px",
    border: "1px solid #e2e8f0",
  },
  summaryLabel: {
    color: "#64748b",
    fontSize: "14px",
    marginBottom: "8px",
  },
  summaryNumber: {
    color: "#075B3A",
    fontSize: "30px",
    fontWeight: 700,
  },
  content: {
    background: "#ffffff",
    borderRadius: "10px",
    padding: "20px",
    border: "1px solid #e2e8f0",
  },
  toolbar: {
    display: "flex",
    gap: "10px",
    flexWrap: "wrap",
    marginBottom: "20px",
  },
  searchInput: {
    flex: 1,
    minWidth: "240px",
    padding: "11px 13px",
    border: "1px solid #cbd5e1",
    borderRadius: "7px",
    fontSize: "14px",
  },
  refreshButton: {
    padding: "10px 16px",
    background: "#075B3A",
    color: "#ffffff",
    border: "none",
    borderRadius: "7px",
    cursor: "pointer",
    fontWeight: 600,
  },
  message: {
    padding: "35px 15px",
    textAlign: "center",
    color: "#64748b",
  },
  error: {
    padding: "25px",
    textAlign: "center",
    color: "#b91c1c",
  },
  retryButton: {
    display: "block",
    margin: "15px auto 0",
    padding: "9px 16px",
    background: "#075B3A",
    color: "#ffffff",
    border: 0,
    borderRadius: "6px",
    cursor: "pointer",
  },
  tableWrapper: {
    width: "100%",
    overflowX: "auto",
  },
  table: {
    width: "100%",
    borderCollapse: "collapse",
    minWidth: "1050px",
    fontSize: "13px",
  },
  th: {
    padding: "13px 10px",
    background: "#075B3A",
    color: "#ffffff",
    textAlign: "left",
    whiteSpace: "nowrap",
  },
  td: {
    padding: "12px 10px",
    borderBottom: "1px solid #e2e8f0",
    verticalAlign: "middle",
  },
  status: {
    display: "inline-block",
    padding: "5px 9px",
    borderRadius: "5px",
    background: "#dcfce7",
    color: "#166534",
    fontSize: "11px",
    fontWeight: 700,
  },
  viewButton: {
    padding: "8px 12px",
    background: "#087447",
    color: "#ffffff",
    border: "none",
    borderRadius: "6px",
    cursor: "pointer",
    whiteSpace: "nowrap",
    fontWeight: 600,
  },
};
