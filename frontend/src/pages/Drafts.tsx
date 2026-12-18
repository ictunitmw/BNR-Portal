
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabase";


interface Draft {
  id: number;
  registration_no: string | null;
  registration_type: string | null;
  business_name: string | null;
  business_nature: string | null;
  status: string;
  created_at: string;
  updated_at: string;
}

async function parseJsonSafe(response: Response) {
  const text = await response.text();

  try {
    return JSON.parse(text);
  } catch {
    throw new Error(
      `Server returned non-JSON (HTTP ${response.status}). Check that the backend is running.`
    );
  }
}

function Drafts() {
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const navigate = useNavigate();

  // =========================================================
  // LOAD DRAFTS
  // =========================================================

  async function loadDrafts() {
  try {
    setLoading(true);
    setError(null);

    const { data, error: functionError } =
      await supabase.functions.invoke("registrations", {
        method: "POST",
        body: {
          action: "get_drafts",
        },
      });

    if (functionError) {
      throw new Error(functionError.message);
    }

    if (data?.error) {
      throw new Error(data.error);
    }

    setDrafts(Array.isArray(data) ? data : []);

  } catch (err) {
    setError(
      err instanceof Error ? err.message : "Failed to load drafts."
    );
  } finally {
    setLoading(false);
  }
}

  useEffect(() => {
    loadDrafts();
  }, []);

  // =========================================================
  // DELETE DRAFT
  // =========================================================

  async function deleteDraft(id: number) {
  if (!window.confirm("Delete this draft? This cannot be undone.")) {
    return;
  }

  try {
    const { data, error: functionError } =
      await supabase.functions.invoke("registrations", {
        method: "POST",
        body: {
          action: "delete_draft",
          id: id,
        },
      });

    if (functionError) {
      throw new Error(functionError.message);
    }

    if (data?.error) {
      throw new Error(data.error);
    }

    setDrafts((prev) => prev.filter((draft) => draft.id !== id));

    alert("Draft deleted successfully.");

  } catch (err) {
    alert(
      err instanceof Error ? err.message : "Failed to delete draft."
    );
  }
}

  // =========================================================
  // FORMAT DATE
  // =========================================================

  function formatDate(value: string | null | undefined) {
    if (!value) return "—";

    const d = new Date(value);

    if (isNaN(d.getTime())) return "—";

    return d.toLocaleString();
  }

  // =========================================================
  // RENDER
  // =========================================================

  return (
    <div
      style={{
        padding: "30px",
        fontFamily: "system-ui, Arial, sans-serif",
      }}
    >
      <h1 style={{ color: "#713247", marginBottom: "8px" }}>
        Draft Registrations
      </h1>

      <p style={{ color: "#555", marginTop: 0 }}>
        Saved registration forms that have not yet been submitted.
      </p>

      <div
        style={{
          display: "flex",
          gap: "10px",
          marginBottom: "20px",
        }}
      >
        <Link to="/registration/new">
          <button
            style={{
              background: "#713247",
              color: "#FFF",
              border: "2px solid #C9A227",
              borderRadius: "7px",
              padding: "10px 20px",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            + New Registration
          </button>
        </Link>

        <button
          type="button"
          onClick={loadDrafts}
          disabled={loading}
          style={{
            background: "#FFFFFF",
            color: "#713247",
            border: "2px solid #C9A227",
            borderRadius: "7px",
            padding: "10px 20px",
            fontWeight: 700,
            cursor: loading ? "not-allowed" : "pointer",
            opacity: loading ? 0.6 : 1,
          }}
        >
          {loading ? "Loading..." : "Refresh"}
        </button>
      </div>

      {error && (
        <div
          style={{
            background: "#FFF3F2",
            border: "1px solid #B3261E",
            color: "#B3261E",
            padding: "12px 16px",
            borderRadius: "8px",
            marginBottom: "20px",
          }}
        >
          {error}
        </div>
      )}

      {loading && !drafts.length && (
        <p style={{ color: "#666" }}>Loading drafts...</p>
      )}

      {!loading && !error && drafts.length === 0 && (
        <p style={{ color: "#666" }}>
          No draft registrations available.
        </p>
      )}

      {drafts.length > 0 && (
        <table
          style={{
            width: "100%",
            borderCollapse: "collapse",
            background: "#FFFFFF",
            border: "1px solid #E0E0E0",
            borderRadius: "10px",
            overflow: "hidden",
          }}
        >
          <thead>
            <tr
              style={{
                background: "#F7EEF1",
                textAlign: "left",
              }}
            >
              <th style={thStyle}>#</th>
              <th style={thStyle}>Type</th>
              <th style={thStyle}>Business Name</th>
              <th style={thStyle}>Nature</th>
              <th style={thStyle}>Last Updated</th>
              <th style={thStyle}>Actions</th>
            </tr>
          </thead>

          <tbody>
            {drafts.map((draft, index) => (
              <tr
                key={draft.id}
                style={{
                  borderTop: "1px solid #E5E5E5",
                }}
              >
                <td style={tdStyle}>{index + 1}</td>

                <td style={tdStyle}>
                  {draft.registration_type || "—"}
                </td>

                <td style={tdStyle}>
                  {draft.business_name || "—"}
                </td>

                <td style={tdStyle}>
                  {draft.business_nature || "—"}
                </td>

                <td style={tdStyle}>
                  {formatDate(draft.updated_at)}
                </td>

                <td style={tdStyle}>
                  <button
                    type="button"
                    onClick={() =>
                      navigate(`/registration/edit/${draft.id}`)
                    }
                    style={{
                      marginRight: "8px",
                      background: "#713247",
                      color: "#FFF",
                      border: "none",
                      borderRadius: "6px",
                      padding: "6px 12px",
                      cursor: "pointer",
                      fontWeight: 600,
                    }}
                  >
                    Continue
                  </button>

                  <button
                    type="button"
                    onClick={() => deleteDraft(draft.id)}
                    style={{
                      background: "#FFFFFF",
                      color: "#B3261E",
                      border: "1px solid #B3261E",
                      borderRadius: "6px",
                      padding: "6px 12px",
                      cursor: "pointer",
                      fontWeight: 600,
                    }}
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

const thStyle: React.CSSProperties = {
  padding: "12px 14px",
  fontSize: "13px",
  fontWeight: 700,
  color: "#713247",
};

const tdStyle: React.CSSProperties = {
  padding: "10px 14px",
  fontSize: "14px",
  color: "#222",
  verticalAlign: "middle",
};

export default Drafts;
