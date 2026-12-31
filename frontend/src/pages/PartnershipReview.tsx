import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { supabase } from "../lib/supabase";

/*
 * Partnership BR Certificate Review
 *
 * IMPORTANT:
 * This page currently uses the existing "registrations" Edge Function.
 * Its get_one action must return the main registration row with a
 * "partners" array (the current Edge Function does this by reading
 * partnership_partners). If you move partnership main records to a
 * separate partnership_registrations table, update the Edge Function
 * get_one and submit actions before using this page with that table.
 */

const REGISTRATION_PREFIX = "DS/MW/ADM/BR/";

interface Partner {
  id?: number | string;
  partner_no?: number | string;
  individual_name?: string | null;
  individualName?: string | null;
  former_name?: string | null;
  formerName?: string | null;
  nationality?: string | null;
  nationality_origin?: string | null;
  nationalityOrigin?: string | null;
  residence?: string | null;
  other_occupation?: string | null;
  otherOccupation?: string | null;
  nic?: string | null;
}

interface PartnershipRegistration {
  id: number;
  registration_type?: string | null;
  status?: string | null;
  registration_no?: string | null;
  registrationNo?: string | null;
  business_name?: string | null;
  businessName?: string | null;
  business_nature?: string | null;
  businessNature?: string | null;
  principal_place?: string | null;
  principalPlace?: string | null;
  commencement_date?: string | null;
  commencementDate?: string | null;
  other_business_names?: string | null;
  otherBusinessNames?: string | null;
  gn_division?: string | null;
  submitted_at?: string | null;
  created_at?: string | null;
  partners?: Partner[];
}

function value(
  obj: Record<string, unknown> | Partner | PartnershipRegistration,
  ...keys: string[]
): string {
  const record = obj as unknown as Record<string, unknown>;
  for (const key of keys) {
    const v = record[key];
    if (v !== undefined && v !== null && String(v).trim() !== "") {
      return String(v);
    }
  }
  return "";
}

function ordinal(day: number): string {
  if (day >= 11 && day <= 13) return `${day}th`;
  const suffix = day % 10 === 1 ? "st" : day % 10 === 2 ? "nd" : day % 10 === 3 ? "rd" : "th";
  return `${day}${suffix}`;
}

function formatEnglishDate(input: string): string {
  if (!input) return "";
  const d = new Date(`${input.substring(0, 10)}T00:00:00`);
  if (Number.isNaN(d.getTime())) return input;
  return `${ordinal(d.getDate())} of ${d.toLocaleDateString("en-GB", { month: "long" })} ${d.getFullYear()}`;
}

function tamilMonth(month: number): string {
  const months: Record<number, string> = {
    1: "ஜனவரி", 2: "பெப்ரவரி", 3: "மார்ச்", 4: "ஏப்ரல்",
    5: "மே", 6: "ஜூன்", 7: "ஜூலை", 8: "ஆகஸ்ட்",
    9: "செப்டம்பர்", 10: "ஒக்டோபர்", 11: "நவம்பர்", 12: "டிசம்பர்",
  };
  return months[month] || "";
}

function formatTamilDate(input: string): string {
  if (!input) return "";
  const d = new Date(`${input.substring(0, 10)}T00:00:00`);
  if (Number.isNaN(d.getTime())) return "";
  return `${d.getFullYear()}ம் ஆண்டு ${tamilMonth(d.getMonth() + 1)} மாதம் ${d.getDate()}ம்`;
}

function PartnershipReview() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const certificateRef = useRef<HTMLDivElement>(null);

  const [registration, setRegistration] = useState<PartnershipRegistration | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [certificateDate, setCertificateDate] = useState("");
  const [announcedDate, setAnnouncedDate] = useState("");
  const [certificateNumber, setCertificateNumber] = useState("");
  const [registrationNumberEntry, setRegistrationNumberEntry] = useState("");

  const [amendmentPanelOpen, setAmendmentPanelOpen] = useState(false);
  const [changeNotifiedDate, setChangeNotifiedDate] = useState("");
  const [savingAmendment, setSavingAmendment] = useState(false);

  useEffect(() => {
    let active = true;

    const load = async () => {
      if (!id) {
        setError("Partnership registration ID was not found.");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError("");

        const { data, error: invokeError } = await supabase.functions.invoke("registrations", {
          method: "POST",
          body: { action: "get_one", id },
        });

        if (invokeError) throw new Error(invokeError.message);
        if (data?.error) throw new Error(data.error);

        // Current Edge Function returns { ...registration, partners: [...] }.
        const row = (data?.registration ?? data) as PartnershipRegistration;
        if (!row?.id) throw new Error("Partnership registration data was not found.");

        if (active) {
          setRegistration(row);
          const savedNo = row.registration_no || row.registrationNo || "";
          setRegistrationNumberEntry(
            savedNo.startsWith(REGISTRATION_PREFIX)
              ? savedNo.slice(REGISTRATION_PREFIX.length)
              : savedNo
          );
          const initialDate = row.submitted_at || row.created_at || new Date().toISOString();
          setCertificateDate(initialDate.substring(0, 10));
        }
      } catch (e) {
        console.error("Load Partnership Registration Error:", e);
        if (active) setError(e instanceof Error ? e.message : "Unable to load partnership registration.");
      } finally {
        if (active) setLoading(false);
      }
    };

    load();
    return () => { active = false; };
  }, [id]);

  useEffect(() => {
    const loadAmendments = async () => {
      if (!id) return;
      try {
        const { data, error: invokeError } = await supabase.functions.invoke("registrations", {
          method: "POST",
          body: { action: "get_amendments", id },
        });
        if (invokeError) throw invokeError;
        if (data?.error) throw new Error(data.error);
        if (Array.isArray(data) && data.length > 0) {
          setChangeNotifiedDate(data[0].notified_date || "");
        }
      } catch (e) {
        console.error("Load Partnership Amendments Error:", e);
      }
    };
    loadAmendments();
  }, [id]);

  const handleEdit = () => {
    if (!id) return;
    if (registration?.status?.toUpperCase() !== "DRAFT") {
      alert("This partnership registration has already been submitted. Editing is not allowed.");
      return;
    }
    navigate(`/partnership/edit/${id}`);
  };

  const handleConfirmSubmission = async () => {
    if (!certificateNumber.trim()) {
      alert("Please enter the certificate number.");
      return;
    }
    if (!certificateDate) {
      alert("Please select the certificate date.");
      return;
    }
    if (!registrationNumberEntry.trim()) {
      alert("Please enter the registration number.");
      return;
    }
    if (!id) {
      alert("Partnership registration ID was not found.");
      return;
    }

    const registrationNo = REGISTRATION_PREFIX + registrationNumberEntry.trim();
    if (!window.confirm("Are you sure that all partnership registration details are correct?\n\nAfter confirmation, this registration will be submitted.")) {
      return;
    }

    try {
      setSubmitting(true);
      const { data, error: invokeError } = await supabase.functions.invoke("registrations", {
        method: "POST",
        body: {
          action: "submit",
          id: Number(id),
          registration_no: registrationNo,
        },
      });

      if (invokeError) {
        let message = invokeError.message;
        if (invokeError.context) {
          try {
            const body = await invokeError.context.clone().json();
            message = body.error || body.message || message;
          } catch {
            // Keep the original error message.
          }
        }
        throw new Error(message);
      }
      if (data?.error) throw new Error(data.error);

      setRegistration((previous) => previous ? {
        ...previous,
        ...(data?.registration || {}),
        registration_no: data?.registration?.registration_no || registrationNo,
        status: "SUBMITTED",
      } : previous);
      alert("Partnership registration submitted successfully.");
    } catch (e) {
      console.error("Submit Partnership Registration Error:", e);
      alert(e instanceof Error ? e.message : "Unable to submit partnership registration.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveAmendment = async () => {
    if (!id) {
      alert("Partnership registration ID was not found.");
      return;
    }
    if (!changeNotifiedDate) {
      alert("Please select அறிவிக்கப்பட்ட திகதி.");
      return;
    }
    if (registration?.status?.toUpperCase() !== "SUBMITTED") {
      alert("Only submitted BR certificates can be amended.");
      return;
    }
    if (!window.confirm("Do you want to save this BR amendment notification date?")) return;

    try {
      setSavingAmendment(true);
      const { data, error: invokeError } = await supabase.functions.invoke("registrations", {
        method: "POST",
        body: {
          action: "save_amendment",
          registration_id: Number(id),
          notified_date: changeNotifiedDate,
        },
      });
      if (invokeError) throw new Error(invokeError.message);
      if (data?.error) throw new Error(data.error);
      alert("BR amendment notification saved successfully.");
      setAmendmentPanelOpen(false);
    } catch (e) {
      console.error("Save Partnership Amendment Error:", e);
      alert(e instanceof Error ? e.message : "Unable to save amendment notification.");
    } finally {
      setSavingAmendment(false);
    }
  };

  if (loading) {
    return <div style={pageStyle}><div style={messageCardStyle}>Loading partnership registration...</div></div>;
  }

  if (error || !registration) {
    return (
      <div style={pageStyle}>
        <div style={messageCardStyle}>
          <h2 style={{ color: "#8B0000" }}>Unable to Load Partnership Registration</h2>
          <p>{error || "Partnership registration data was not found."}</p>
          <button type="button" onClick={() => navigate("/dashboard")} style={dashboardButtonStyle}>
            ← Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  const partners = Array.isArray(registration.partners) ? registration.partners : [];
  const businessName = value(registration, "business_name", "businessName");
  const businessNature = value(registration, "business_nature", "businessNature");
  const principalPlace = value(registration, "principal_place", "principalPlace");
  const commencementDate = value(registration, "commencement_date", "commencementDate");
  const otherBusinessNames = value(registration, "other_business_names", "otherBusinessNames");

  const savedRegistrationNo = registration.registration_no || registration.registrationNo || "";
  const savedSuffix = savedRegistrationNo.startsWith(REGISTRATION_PREFIX)
    ? savedRegistrationNo.slice(REGISTRATION_PREFIX.length)
    : savedRegistrationNo;
  const registrationNumberForCertificate = registrationNumberEntry.trim() || savedSuffix;

  const englishCertificateDate = formatEnglishDate(certificateDate);
  const tamilCertificateDate = formatTamilDate(certificateDate);
  const englishAnnouncedDate = announcedDate ? formatEnglishDate(announcedDate) : "-";
  const tamilAnnouncedDate = announcedDate ? formatTamilDate(announcedDate) : "-";
  const statusSubmitted = registration.status?.toUpperCase() === "SUBMITTED";

  return (
    <div style={pageStyle}>
      <header className="no-print" style={headerStyle}>
        <div style={headerInnerStyle}>
          <img src="/images/government-logo.png" alt="Government of Sri Lanka" style={headerLogoStyle} />
          <img src="/images/office_logo.jpg" alt="Manmunai West Divisional Secretariat" style={headerLogoStyle} />
          <div style={{ flex: 1 }}>
            <div style={tamilOfficeStyle}>மண்முனை மேற்கு பிரதேச செயலகம்</div>
            <div style={sinhalaOfficeStyle}>මන්මුනේ බටහිර ප්‍රාදේශීය ලේකම් කාර්යාලය</div>
            <div style={englishOfficeStyle}>Manmunai West Divisional Secretariat</div>
            <div style={portalTitleStyle}>BUSINESS NAME REGISTRATION · BNR PORTAL</div>
          </div>
        </div>
      </header>

      <nav className="review-tabs no-print">
        <button type="button" className="review-tab dashboard-tab" onClick={() => navigate("/dashboard")}>← Back to Dashboard</button>
        {registration.status?.toUpperCase() === "DRAFT" && (
          <button type="button" className="review-tab edit-tab" onClick={handleEdit}>✎ Edit Partnership</button>
        )}
        <button type="button" className="review-tab print-tab" onClick={() => window.print()}>🖨 Print / Download PDF</button>
        {!statusSubmitted && (
          <button type="button" className="review-tab confirm-tab" onClick={handleConfirmSubmission} disabled={submitting}>
            {submitting ? "Submitting..." : "✓ Confirm & Submit"}
          </button>
        )}
        {statusSubmitted && <div className="review-tab submitted-tab">✓ SUBMITTED</div>}
        {statusSubmitted && (
          <>
            <button
              type="button"
              className="review-tab amendment-tab"
              onClick={() => {
                setAmendmentPanelOpen(!amendmentPanelOpen);
                if (!amendmentPanelOpen) {
                  setChangeNotifiedDate(new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Colombo" }));
                }
              }}
            >
              ✎ BR Amendments
            </button>
            {amendmentPanelOpen && (
              <button type="button" className="review-tab amended-records-tab" onClick={handleSaveAmendment} disabled={savingAmendment}>
                {savingAmendment ? "Submitting..." : "Submit to Amended BR Records"}
              </button>
            )}
          </>
        )}
      </nav>

      {amendmentPanelOpen && statusSubmitted && (
        <div className="no-print" style={amendmentPanelStyle}>
          <label htmlFor="change-notified-date">CHANGE NOTIFIED ON / அறிவிக்கப்பட்ட திகதி</label>
          <input
            id="change-notified-date"
            type="date"
            value={changeNotifiedDate}
            onChange={(e) => setChangeNotifiedDate(e.target.value)}
            style={dateInputStyle}
          />
        </div>
      )}

      <div className="no-print" style={reviewTitleContainerStyle}>
        <h1 style={reviewTitleStyle}>Partnership Business Registration Review</h1>
        <p style={reviewSubtitleStyle}>
          பதிவை உறுதிப்படுத்துவதற்கு முன், அனைத்து தகவல்களையும் கவனமாகச் சரிபார்க்கவும்.
        </p>
      </div>

      <section className="no-print" style={datePanelStyle}>
        <label style={dateLabelStyle} htmlFor="certificate-date">பதிவு செய்யப்பட்ட திகதி</label>
        <input id="certificate-date" type="date" value={certificateDate} onChange={(e) => setCertificateDate(e.target.value)} style={dateInputStyle} />

        <label style={dateLabelStyle} htmlFor="announced-date">அறிவிக்கப்பட்ட திகதி</label>
        <input id="announced-date" type="date" value={announcedDate} onChange={(e) => setAnnouncedDate(e.target.value)} style={dateInputStyle} />

        <label style={dateLabelStyle} htmlFor="certificate-number">சான்றிதழ் இலக்கம்</label>
        <input id="certificate-number" type="text" value={certificateNumber} onChange={(e) => setCertificateNumber(e.target.value)} style={dateInputStyle} />

        <label style={dateLabelStyle} htmlFor="registration-number">பதிவு இலக்கம்</label>
        <div style={{ display: "flex", width: "100%", maxWidth: 400 }}>
          <span style={prefixStyle}>DS/MW/ADM/BR/</span>
          <input
            id="registration-number"
            type="text"
            value={registrationNumberEntry}
            onChange={(e) => setRegistrationNumberEntry(e.target.value)}
            style={{ ...dateInputStyle, flex: 1, minWidth: 0, borderRadius: "0 6px 6px 0" }}
          />
        </div>
      </section>

      <main className="certificate-page-wrapper" style={certificateWrapperStyle}>
        <div ref={certificateRef} className="certificate" style={certificateStyle}>
          <div style={certificateHeadingStyle}>
            <div className="tamil-font" style={tamilTitleStyle}>வியாபாரத் தாபனத்தின் பதிவுச் சான்றுப் பத்திரம்</div>
            <div style={englishTitleStyle}>Business Names Ordinance (CAP: 149)</div>
            <div style={mainTitleStyle}>CERTIFICATE OF REGISTRATION OF A FIRM</div>
          </div>

          <div style={certificateNoStyle}>
            <strong>No. of Certificate:</strong><br />
            <strong>DS/MW/ADM/BR/{registrationNumberForCertificate || "-"}</strong>
          </div>

          <div className="tamil-font" style={tamilCertificateParagraphStyle}>
            {tamilCertificateDate || "-"} திகதியன்று{" "}
            <strong>DS/MW/ADM/BR/{registrationNumberForCertificate || "-"}</strong>{" "}
            ம் இலக்கத்தின் கீழ் மண்முனை மேற்கு பிரதேச செயலக நிருவாகப் பிரிவின் வியாபாரப் பெயர் பதிவாளர் அலுவலகத்தில் பதிவு செய்யப்பட்ட வியாபார நிறுவனத்தின் விவரங்கள் பின்வருமாறு அத்தாட்சிப்படுத்தப்படுகின்றன.
          </div>

          <p style={englishCertificateParagraphStyle}>
            I certify that the following statement, made in pursuance of the Business Names Ordinance (Chapter 149), was registered in the Office of the Registrar of Business Names for the Administrative District of Batticaloa, Manmunai West Division under number{" "}
            <strong>DS/MW/ADM/BR/{registrationNumberForCertificate || "-"}</strong>{" "}
            on the <strong>{englishCertificateDate || "-"}</strong>.
          </p>

          {/* Firm information: the first five particulars in the sample certificate. */}
          <table style={firmDetailsTableStyle}>
            <tbody>
              <tr>
                <td style={firmNoCell}>1.</td>
                <td style={firmLabelCell}>
                  <div className="tamil-font">வியாபாரப் பெயர்</div>
                  <div>The Business Name</div>
                </td>
                <td style={firmValueCell}>{businessName || "NIL"}</td>
                <td style={firmNoCell}>2.</td>
                <td style={firmLabelCell}>
                  <div className="tamil-font">வியாபாரத்தின் பொதுத் தன்மை</div>
                  <div>The General Nature of Business</div>
                </td>
                <td style={firmValueCell}>{businessNature || "NIL"}</td>
              </tr>
              <tr>
                <td style={firmNoCell}>3.</td>
                <td style={firmLabelCell}>
                  <div className="tamil-font">வியாபாரம் நடாத்தப்படும் பிரதான இடம்</div>
                  <div>The Principal Place of Business</div>
                </td>
                <td style={firmValueCell}>{principalPlace || "NIL"}</td>
                <td style={firmNoCell}>4.</td>
                <td style={firmLabelCell}>
                  <div className="tamil-font">வியாபாரம் தொடங்கப்பட்ட திகதி</div>
                  <div>Date of Commencement of Business</div>
                </td>
                <td style={firmValueCell}>{commencementDate || "NIL"}</td>
              </tr>
              <tr>
                <td style={firmNoCell}>5.</td>
                <td style={firmLabelCell}>
                  <div className="tamil-font">வேறு வியாபாரப் பெயர் அல்லது பெயர்கள்</div>
                  <div>Any other Business Name(s)</div>
                </td>
                <td style={firmValueCell} colSpan={4}>{otherBusinessNames || "NIL"}</td>
              </tr>
            </tbody>
          </table>

          {/* Partner particulars: six columns matching the uploaded firm certificate. */}
          <table style={partnerTableStyle}>
            <thead>
              <tr>
                <th style={partnerHeaderCell}>
                  <div>6</div>
                  <div className="tamil-font">தற்போதைய முழுப் பெயர்</div>
                  <div>The present Name (in full) of every individual who is a Partner in the Firm</div>
                </th>
                <th style={partnerHeaderCell}>
                  <div>7</div>
                  <div className="tamil-font">முந்திய பெயர்</div>
                  <div>Any former Name of every individual Partner</div>
                </th>
                <th style={partnerHeaderCell}>
                  <div>8</div>
                  <div className="tamil-font">சொந்த தேசம்</div>
                  <div>The Nationality of every Partner in the Firm</div>
                </th>
                <th style={partnerHeaderCell}>
                  <div>9</div>
                  <div className="tamil-font">பிறந்த பொழுது கொண்டிருந்த சொந்த தேசம்</div>
                  <div>The Nationality of origin of every Partner</div>
                </th>
                <th style={partnerHeaderCell}>
                  <div>10</div>
                  <div className="tamil-font">வழக்கமான வசிப்பிடம்</div>
                  <div>The Usual Residence of every individual Partner</div>
                </th>
                <th style={partnerHeaderCell}>
                  <div>11</div>
                  <div className="tamil-font">வேறு தொழில்</div>
                  <div>The other Business occupation (if any) of every individual Partner</div>
                </th>
              </tr>
            </thead>
            <tbody>
              {partners.length > 0 ? partners.map((partner, index) => (
                <tr key={partner.id ?? `${partner.partner_no ?? index}-${index}`}>
                  <td style={partnerValueCell}>
                    <strong>{index + 1}. {value(partner, "individual_name", "individualName") || "NIL"}</strong>
                    {value(partner, "nic") && <div style={{ marginTop: 5 }}> (NIC: {value(partner, "nic")})</div>}
                  </td>
                  <td style={partnerValueCell}>{value(partner, "former_name", "formerName") || "NIL"}</td>
                  <td style={partnerValueCell}>{value(partner, "nationality") || "NIL"}</td>
                  <td style={partnerValueCell}>{value(partner, "nationality_origin", "nationalityOrigin") || "NIL"}</td>
                  <td style={partnerValueCell}>{value(partner, "residence") || "NIL"}</td>
                  <td style={partnerValueCell}>{value(partner, "other_occupation", "otherOccupation") || "NIL"}</td>
                </tr>
              )) : (
                <tr>
                  <td style={partnerValueCell} colSpan={6}>
                    No partner details were returned by the server. Please check the partnership partner records.
                  </td>
                </tr>
              )}
            </tbody>
          </table>

          <div className="tamil-font" style={certificateFooterTamilStyle}>
            மாவட்ட வியாபாரப் பெயர்ப்பதிவாளர் அலுவலகம், பிரதேச செயலகம், மண்முனை மேற்கு{" "}
            <strong>{tamilAnnouncedDate}</strong> திகதியிடப்பட்டது.
          </div>
          <div style={certificateFooterEnglishStyle}>
            Office of the Registrar of Business Names for the Administrative District of Batticaloa, Manmunai West Division. Dated on{" "}
            <strong>{englishAnnouncedDate}</strong>.
          </div>

          {changeNotifiedDate && (
            <div style={changeNoticeStyle}>
              CHANGE NOTIFIED ON: {changeNotifiedDate.replace(/-/g, ".")}
            </div>
          )}

          <div style={signatureAreaStyle}>
            <div>
              <div>Prepared by:</div>
              <br /><br />
              <div>Checked by:</div>
            </div>
            <div style={{ textAlign: "right" }}>
              <br /><br />
              <div className="tamil-font">பிரதேச செயலாளர் /</div>
              <div>Divisional Secretary</div>
            </div>
          </div>

          <div style={copyToStyle}>
            <strong>Copy to:</strong>
            <div style={{ marginLeft: 48 }}>
              1. Commissioner General, Department of Inland Revenue, Colombo-2<br />
              2. Commissioner, Department of Inland Revenue, Batticaloa<br />
              3. Asst. Commissioner of Labour, District Office, Batticaloa
            </div>
          </div>
        </div>
      </main>

      <footer className="no-print" style={screenFooterStyle}>
        <div style={footerLogoRowStyle}>
          <img src="/images/government-logo.png" alt="Government Logo" style={footerLogoStyle} />
          <img src="/images/office_logo.jpg" alt="Office Logo" style={footerLogoStyle} />
        </div>
        <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 5 }}>Divisional Secretariat - Manmunai West</div>
        <div style={{ fontSize: 12, marginBottom: 4 }}>Developed by <strong style={{ color: "#D4AF37" }}>ICT Unit</strong></div>
        <div style={{ fontSize: 11 }}>© Divisional Secretariat Manmunai West</div>
      </footer>

      <style>{`
        @font-face {
          font-family: "Kalaham";
          src: url("/fonts/Kalaham.ttf") format("truetype");
          font-display: swap;
        }
        @font-face {
          font-family: "Kushpoo";
          src: url("/fonts/Kushpoo.ttf") format("truetype");
          font-display: swap;
        }
        .tamil-font { font-family: "Kushpoo", "Kalaham", serif; }
        .review-tabs {
          display:flex; width:100%; margin:0; padding:0; gap:0;
          box-sizing:border-box; flex-wrap:wrap; align-items:stretch;
        }
        .review-tab {
          flex:1 1 0; min-width:0; padding:15px 18px; border:0;
          border-radius:5px 5px 0 0; font:900 14px Arial, sans-serif;
          text-align:center; cursor:pointer; display:flex; align-items:center;
          justify-content:center; box-sizing:border-box;
        }
        .dashboard-tab { background:#cca0a0; color:#713247; }
        .edit-tab { background:#f16338; color:#fff; }
        .print-tab { background:#453271; color:#fff; }
        .confirm-tab { background:#713247; color:#fff; }
        .submitted-tab { background:#2e7d32; color:#fff; cursor:default; }
        .amendment-tab { background:#c9a227; color:#fff; }
        .amended-records-tab { background:#1d8a13; color:#fff; }
        .review-tab:disabled { opacity:.6; cursor:not-allowed; }
        @media screen and (max-width:900px) {
          .review-tab { flex:1 1 200px; }
          .certificate-page-wrapper { justify-content:flex-start !important; }
        }
        @media print {
          @page { size:A4 landscape; margin:8mm; }
          html, body { margin:0 !important; padding:0 !important; background:#fff !important; }
          body * { visibility:hidden; }
          .certificate-page-wrapper, .certificate-page-wrapper * { visibility:visible; }
          .certificate-page-wrapper {
            position:absolute; left:0; top:0; width:100%; margin:0 !important;
            padding:0 !important; overflow:visible !important;
          }
          .certificate {
            width:100% !important; min-height:0 !important; margin:0 !important;
            padding:0 !important; border:0 !important; box-shadow:none !important;
          }
          .no-print { display:none !important; }
          table { page-break-inside:auto; }
          tr { page-break-inside:avoid; page-break-after:auto; }
          .certificate { -webkit-print-color-adjust:exact; print-color-adjust:exact; }
        }
      `}</style>
    </div>
  );
}

const pageStyle: CSSProperties = {
  minHeight: "100vh",
  background: "#e9d2db",
  fontFamily: "Arial, Helvetica, sans-serif",
};

const messageCardStyle: CSSProperties = {
  width: "90%", maxWidth: 600, margin: "80px auto", padding: 40,
  background: "#fff", borderRadius: 12, border: "1px solid #D4AF37",
  textAlign: "center",
};

const dashboardButtonStyle: CSSProperties = {
  border: 0, borderRadius: 6, padding: "10px 17px",
  background: "#883737", color: "#fff", fontSize: 14, fontWeight: 600,
  cursor: "pointer",
};

const headerStyle: CSSProperties = {
  background: "linear-gradient(135deg, #542337 0%, #713247 55%, #3F1B29 100%)",
  borderBottom: "3px solid #C9A227",
  padding: "18px 25px",
};

const headerInnerStyle: CSSProperties = {
  maxWidth: 1200, margin: "0 auto", display: "flex",
  alignItems: "center", gap: 22,
};

const headerLogoStyle: CSSProperties = {
  width: 82, height: 82, objectFit: "contain",
  background: "#fff", border: "2px solid #C9A227",
  borderRadius: "50%", padding: 4, boxSizing: "border-box",
};

const tamilOfficeStyle: CSSProperties = { color: "#fff", fontWeight: 700, fontSize: 19 };
const sinhalaOfficeStyle: CSSProperties = { color: "#D4AF37", fontWeight: 700, fontSize: 16, marginTop: 2 };
const englishOfficeStyle: CSSProperties = { color: "#fff", fontWeight: 700, fontSize: 18, marginTop: 2 };
const portalTitleStyle: CSSProperties = { color: "#D4AF37", fontWeight: 600, fontSize: 13, marginTop: 5 };

const reviewTitleContainerStyle: CSSProperties = { textAlign: "center", padding: "20px 20px 12px" };
const reviewTitleStyle: CSSProperties = { margin: 0, color: "#713247", fontSize: 25 };
const reviewSubtitleStyle: CSSProperties = { margin: "7px 0 0", color: "#666", fontSize: 14 };

const datePanelStyle: CSSProperties = {
  width: "100%", maxWidth: 420, margin: "0 auto 15px", padding: 15,
  boxSizing: "border-box", background: "#D4AF37", border: "1px solid #fff",
  borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center",
  gap: 12, flexWrap: "wrap",
};
const dateLabelStyle: CSSProperties = { fontSize: 14, fontWeight: 700, color: "#542337", textAlign: "center" };
const dateInputStyle: CSSProperties = {
  width: "100%", maxWidth: 400, boxSizing: "border-box", padding: "9px 12px",
  border: "1px solid #C9A227", borderRadius: 6, fontSize: 14,
  color: "#333", background: "#fff",
};
const prefixStyle: CSSProperties = {
  padding: "9px 10px", background: "#f0e4e8", border: "1px solid #C9A227",
  borderRight: 0, borderRadius: "6px 0 0 6px", fontSize: 13,
  fontWeight: 700, color: "#542337", whiteSpace: "nowrap",
};
const amendmentPanelStyle: CSSProperties = {
  display: "flex", alignItems: "center", justifyContent: "center",
  flexWrap: "wrap", gap: 12, padding: 12, background: "#fff",
};

const certificateWrapperStyle: CSSProperties = {
  width: "100%", display: "flex", justifyContent: "center",
  padding: "20px 15px 40px", boxSizing: "border-box", overflowX: "auto",
};
const certificateStyle: CSSProperties = {
  width: "1123px", minHeight: "794px", background: "#fff",
  boxSizing: "border-box", padding: "25px 32px", color: "#000",
  fontFamily: '"Times New Roman", serif', fontSize: 11, lineHeight: 1.2,
};
const certificateHeadingStyle: CSSProperties = { textAlign: "center", paddingRight: 160, marginBottom: 10 };
const tamilTitleStyle: CSSProperties = { fontSize: 15, fontWeight: 700, lineHeight: 1.1 };
const englishTitleStyle: CSSProperties = { fontSize: 17, fontWeight: 700, lineHeight: 1.1 };
const mainTitleStyle: CSSProperties = { fontSize: 17, fontWeight: 800, lineHeight: 1.15, marginTop: 3 };
const certificateNoStyle: CSSProperties = {
  position: "relative", marginTop: -50, marginLeft: "auto", width: 150,
  textAlign: "left", fontSize: 11, lineHeight: 1.5, minHeight: 35,
};
const tamilCertificateParagraphStyle: CSSProperties = {
  fontSize: 10, lineHeight: 1.35, textAlign: "justify", margin: "12px 0 6px",
};
const englishCertificateParagraphStyle: CSSProperties = {
  fontSize: 11, lineHeight: 1.35, textAlign: "justify", margin: "5px 0 8px",
};

const borderCell: CSSProperties = {
  border: "1px solid #000", padding: "5px 6px", verticalAlign: "top",
  overflowWrap: "anywhere",
};
const firmDetailsTableStyle: CSSProperties = {
  width: "100%", borderCollapse: "collapse", tableLayout: "fixed",
  fontSize: 10, marginTop: 6,
};
const firmNoCell: CSSProperties = { ...borderCell, width: "3%", textAlign: "center", fontWeight: 700 };
const firmLabelCell: CSSProperties = { ...borderCell, width: "17%", fontSize: 9, lineHeight: 1.2 };
const firmValueCell: CSSProperties = { ...borderCell, width: "30%", fontWeight: 700, textTransform: "uppercase" };

const partnerTableStyle: CSSProperties = {
  width: "100%", borderCollapse: "collapse", tableLayout: "fixed",
  fontSize: 10, marginTop: 8,
};
const partnerHeaderCell: CSSProperties = {
  ...borderCell, width: "16.66%", textAlign: "center",
  fontWeight: 700, fontSize: 9, lineHeight: 1.15, height: 95,
};
const partnerValueCell: CSSProperties = {
  ...borderCell, width: "16.66%", fontWeight: 600,
  fontSize: 10, lineHeight: 1.25, textTransform: "uppercase",
};

const certificateFooterTamilStyle: CSSProperties = {
  marginTop: 8, fontSize: 10, lineHeight: 1.35,
};
const certificateFooterEnglishStyle: CSSProperties = {
  marginTop: 5, fontSize: 10, lineHeight: 1.35,
};
const changeNoticeStyle: CSSProperties = {
  marginTop: 8, fontWeight: 700, fontSize: 11,
};
const signatureAreaStyle: CSSProperties = {
  display: "grid", gridTemplateColumns: "1fr 1fr",
  gap: 40, marginTop: 15, fontSize: 10,
};
const copyToStyle: CSSProperties = { marginTop: 12, fontSize: 9, lineHeight: 1.35 };

const screenFooterStyle: CSSProperties = {
  background: "linear-gradient(135deg, #542337, #3F1B29)",
  borderTop: "3px solid #C9A227", color: "#fff",
  textAlign: "center", padding: "22px 20px",
};
const footerLogoRowStyle: CSSProperties = {
  display: "flex", justifyContent: "center", alignItems: "center",
  gap: 18, marginBottom: 10,
};
const footerLogoStyle: CSSProperties = {
  width: 64, height: 64, objectFit: "contain", background: "#fff",
  border: "3px solid #D4AF37", borderRadius: "50%", padding: 5,
  boxSizing: "border-box",
};

export default PartnershipReview;
