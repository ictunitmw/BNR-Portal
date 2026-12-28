import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";

import { useNavigate, useParams } from "react-router-dom";
import jsPDF from "jspdf";
import { supabase } from "../lib/supabase";
// ============================================================
// API
// ============================================================



// ============================================================
// REGISTRATION INTERFACE
// ============================================================

interface Registration {
  id: number;

  registration_type?: string | null;
  registrationType?: string | null;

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

  contact_number?: string | null;
  contactNumber?: string | null;

  gn_division?: string | null;
  gnDivision?: string | null;

  created_at?: string | null;
  updated_at?: string | null;
  submitted_at?: string | null;
  
}

// ============================================================
// HELPER FUNCTION
// ============================================================

function getValue(
  registration: Registration,
  snakeCase: keyof Registration,
  camelCase?: keyof Registration
): string {
  const value1 = registration[snakeCase];

  if (value1 !== undefined && value1 !== null) {
    return String(value1);
  }

  if (camelCase) {
    const value2 = registration[camelCase];

    if (value2 !== undefined && value2 !== null) {
      return String(value2);
    }
  }

  return "";
}

// ============================================================
// ORDINAL NUMBER
// ============================================================

function getOrdinal(day: number): string {
  if (day >= 11 && day <= 13) {
    return `${day}th`;
  }

  switch (day % 10) {
    case 1:
      return `${day}st`;

    case 2:
      return `${day}nd`;

    case 3:
      return `${day}rd`;

    default:
      return `${day}th`;
  }
}

// ============================================================
// LONG ENGLISH DATE
// Example: 18th of August 2026
// ============================================================

function formatLongEnglishDate(dateValue: string): string {
  if (!dateValue) {
    return "";
  }

  const date = new Date(dateValue);

  if (Number.isNaN(date.getTime())) {
    return dateValue;
  }

  const day = getOrdinal(date.getDate());

  const month = date.toLocaleDateString("en-GB", {
    month: "long",
  });

  const year = date.getFullYear();

  return `${day} of ${month} ${year}`;
}

// ============================================================
// TAMIL MONTH CONVERSION
// ============================================================

function getTamilMonth(month: number): string {
  const tamilMonths: Record<number, string> = {
    1: "ஜனவரி",
    2: "பெப்ரவரி",
    3: "மார்ச்",
    4: "ஏப்ரல்",
    5: "மே",
    6: "ஜூன்",
    7: "ஜூலை",
    8: "ஆகஸ்ட்",
    9: "செப்டம்பர்",
    10: "ஒக்டோபர்",
    11: "நவம்பர்",
    12: "டிசம்பர்",
  };

  return tamilMonths[month] || "";
}

// ============================================================
// TAMIL CERTIFICATE DATE
// Example:
// 2026ம் ஆண்டு ஆகஸ்ட் மாதம் 18ம் திகதியன்று
// ============================================================

function formatTamilCertificateDate(
  dateValue: string
): string {
  if (!dateValue) {
    return "";
  }

  const date = new Date(dateValue);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  const year = date.getFullYear();

  const month = getTamilMonth(
    date.getMonth() + 1
  );

  const day = date.getDate();

  return `${year}ம் ஆண்டு ${month} மாதம் ${day}ம்`;
}

// ============================================================
// REGISTRATION REVIEW
// ============================================================

function RegistrationReview() {
  const { id } = useParams<{ id: string }>();

  const navigate = useNavigate();

  const certificateRef = useRef<HTMLDivElement>(null);

  const [registration, setRegistration] =
    useState<Registration | null>(null);

  const [loading, setLoading] =
    useState<boolean>(true);

  const [error, setError] =
    useState<string>("");

  const [submitting, setSubmitting] =
    useState<boolean>(false);

  const [downloading, setDownloading] =
    useState<boolean>(false);

  

  // ==========================================================
  // CERTIFICATE DATE STATE
  // ==========================================================

  const [certificateDate, setCertificateDate] =
    useState<string>("");

  const [announcedDate, setAnnouncedDate] = useState("");
  // ==========================================================
// BR AMENDMENT STATE
// ==========================================================

const [amendmentPanelOpen, setAmendmentPanelOpen] =
  useState(false);

const [changeNotifiedDate, setChangeNotifiedDate] =
  useState("");

const [savingAmendment, setSavingAmendment] =
  useState(false);

  const [certificateNumber, setCertificateNumber] =
    useState<string>("");
    

  // ==========================================================
  // பதிவு இலக்கம்  ← NEW STATE
  // (Registration number entry — shown next to DS/MW/ADM/BR/)
  // ==========================================================

  const [registrationNumberEntry, setRegistrationNumberEntry] =
    useState<string>("");

  // ==========================================================
  // LOAD REGISTRATION
  // ==========================================================

  useEffect(() => {
    const loadRegistration = async () => {
      if (!id) {
        setError("Registration ID was not found.");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError("");

        const { data: result, error: functionError } =
  await supabase.functions.invoke("registrations", {
    method: "POST",
    body: {
      action: "get_one",
      id: id,
    },
  });

if (functionError) {
  throw new Error(functionError.message);
}

if (result?.error) {
  throw new Error(result.error);
}

const data: Registration = result?.registration ?? result;

        if (!data || !data.id) {
          throw new Error(
            "Registration data was not found."
          );
        }

        setRegistration(data);

        // ======================================================
        // SET INITIAL CERTIFICATE DATE
        // ======================================================

        const initialCertificateDate =
          data.submitted_at ||
          data.created_at ||
          new Date().toISOString();

        setCertificateDate(
          initialCertificateDate.substring(0, 10)
        );
      } catch (err) {
        console.error(
          "Load Registration Error:",
          err
        );

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load registration."
        );
      } finally {
        setLoading(false);
      }
    };

    loadRegistration();
  }, [id]);

  // ==========================================================
// LOAD EXISTING BR AMENDMENT NOTIFICATIONS
// ==========================================================

useEffect(() => {
  const loadAmendments = async () => {
    if (!id) return;

    try {
      const { data, error } =
        await supabase.functions.invoke("registrations", {
          method: "POST",
          body: {
            action: "get_amendments",
            id: id,
          },
        });

      if (error) throw error;

      if (data?.error) {
        throw new Error(data.error);
      }

      if (Array.isArray(data) && data.length > 0) {
        // Latest notification date
        setChangeNotifiedDate(
          data[0].notified_date || ""
        );
      } else {
        setChangeNotifiedDate("");
      }
    } catch (err) {
      console.error("Load Amendments Error:", err);
    }
  };

  loadAmendments();
}, [id]);

// ==========================================================
// SAVE BR AMENDMENT NOTIFICATION
// ==========================================================

const handleSaveAmendment = async () => {
  if (!id) {
    alert("Registration ID was not found.");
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

  const confirmed = window.confirm(
    "Do you want to save this BR amendment notification date?"
  );

  if (!confirmed) return;

  try {
    setSavingAmendment(true);

    const { data, error } =
      await supabase.functions.invoke("registrations", {
        method: "POST",
        body: {
  action: "save_amendment",
  registration_id: Number(id),
  notified_date: announcedDate,
},
      });

    if (error) throw error;

    if (data?.error) {
      throw new Error(data.error);
    }

    alert("BR amendment notification saved successfully.");

    setAmendmentPanelOpen(false);

   } catch (err: any) {
  console.error("Save Amendment Error:", err);

  if (err?.context) {
    try {
      const response = await err.context.clone().json();

      console.error("Supabase Error Details:", response);

      alert(
        "Amendment Error: " +
        (response.error || response.message || JSON.stringify(response))
      );
    } catch {
      alert("Amendment Error: " + err.message);
    }
  } else {
    alert("Amendment Error: " + err.message);
  }
}finally {
    setSavingAmendment(false);
  }
};

  // ==========================================================
  // EDIT REGISTRATION
  // ==========================================================

  const handleEdit = () => {
  if (!id) return;

  if (registration?.status?.toUpperCase() !== "DRAFT") {
    alert("This registration has already been submitted. Editing is not allowed.");
    return;
  }

  navigate(`/registration/edit/${id}`);
};

  // ==========================================================
  // CONFIRM / FINAL SUBMISSION
  // ==========================================================

  const handleConfirmSubmission = async () => {
    if (!certificateNumber.trim()) {
      alert("Please enter the certificate number.");
      return;
    }

    if (!certificateDate) {
      alert("Please select the certificate date.");
      return;
    }

    if (!id) {
      alert(
        "Registration ID was not found."
      );

      return;
    }

    const confirmed = window.confirm(
      "Are you sure that all registration details are correct?\n\n" +
        "After confirmation, this registration will be submitted."
    );

    if (!confirmed) {
      return;
    }

    try {
      setSubmitting(true);

      const { data: result, error: functionError } =
  await supabase.functions.invoke("registrations", {
    method: "POST",
    body: {
      action: "submit",
      id: id,
    },
  });

if (functionError) {
  throw new Error(functionError.message);
}

if (result?.error) {
  throw new Error(result.error);
}

      alert(
        "Registration submitted successfully."
      );

      setRegistration((previous) => {
        if (!previous) {
          return previous;
        }

        return {
          ...previous,
          status: "SUBMITTED",
        };
      });
    } catch (err) {
      console.error(
        "Submit Registration Error:",
        err
      );

      alert(
        err instanceof Error
          ? err.message
          : "Unable to submit registration."
      );
    } finally {
      setSubmitting(false);
    }
  };

  // ==========================================================
  // PRINT
  // ==========================================================

  const handlePrint = () => {
    window.print();
  };

  // ==========================================================
  // DOWNLOAD PDF
  // ==========================================================

  const handleDownloadPDF = async () => {
    if (!certificateRef.current) {
      alert(
        "Certificate could not be prepared."
      );

      return;
    }

    if (!registration) {
      alert(
        "Registration data is not available."
      );

      return;
    }

    try {
      setDownloading(true);

      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
      });

      await pdf.html(
        certificateRef.current,
        {
          margin: [8, 8, 8, 8],

          autoPaging: "text",

          html2canvas: {
            scale: 1.5,
            useCORS: true,
            logging: false,
          },

          callback: (doc: jsPDF) => {
            const registrationNumber =
              getValue(
                registration,
                "registration_no",
                "registrationNo"
              );

            const safeNumber =
              registrationNumber
                .replace(
                  /[^a-zA-Z0-9-_]/g,
                  "_"
                )
                .trim();

            const fileName = safeNumber
              ? `Business_Registration_${safeNumber}.pdf`
              : `Business_Registration_${
                  id || "registration"
                }.pdf`;

            doc.save(fileName);
          },
        }
      );
    } catch (err) {
      console.error(
        "PDF Download Error:",
        err
      );

      alert(
        "Unable to generate the PDF.\n\n" +
          "If Tamil text is not displayed correctly in the downloaded PDF, please use Print → Save as PDF."
      );
    } finally {
      setDownloading(false);
    }
  };

  // ==========================================================
  // LOADING SCREEN
  // ==========================================================

  if (loading) {
    return (
      <div style={pageStyle}>
        <div style={messageCardStyle}>
          <div style={loadingSpinnerStyle}>
            Loading registration...
          </div>
        </div>
      </div>
    );
  }

  // ==========================================================
  // ERROR SCREEN
  // ==========================================================

  if (error || !registration) {
    return (
      <div style={pageStyle}>
        <div style={messageCardStyle}>
          <h2 style={errorTitleStyle}>
            Unable to Load Registration
          </h2>

          <p style={errorTextStyle}>
            {error ||
              "Registration data was not found."}
          </p>

          <button
            type="button"
            onClick={() =>
              navigate("/dashboard")
            }
            style={primaryButtonStyle}
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  // ==========================================================
  // REGISTRATION DATA
  // ==========================================================

  const businessName =
    getValue(
      registration,
      "business_name",
      "businessName"
    );

  const businessNature =
    getValue(
      registration,
      "business_nature",
      "businessNature"
    );

  const principalPlace =
    getValue(
      registration,
      "principal_place",
      "principalPlace"
    );

  const commencementDate =
    getValue(
      registration,
      "commencement_date",
      "commencementDate"
    );

  const otherBusinessNames =
    getValue(
      registration,
      "other_business_names",
      "otherBusinessNames"
    );

  const individualName =
    getValue(
      registration,
      "individual_name",
      "individualName"
    );

  const formerName =
    getValue(
      registration,
      "former_name",
      "formerName"
    );

  const nationality =
    getValue(
      registration,
      "nationality"
    );

  const nationalityOrigin =
    getValue(
      registration,
      "nationality_origin",
      "nationalityOrigin"
    );

  const residence =
    getValue(
      registration,
      "residence"
    );

  const otherOccupation =
    getValue(
      registration,
      "other_occupation",
      "otherOccupation"
    );

  const nic =
    getValue(
      registration,
      "nic"
    );

  // ==========================================================
  // REGISTRATION NUMBER USED ON CERTIFICATE
  // Prefer the entered பதிவு இலக்கம்; fall back to DB.
  // ==========================================================

  const registrationNumberForCertificate =
    registrationNumberEntry.trim() ||
    getValue(
      registration,
      "registration_no",
      "registrationNo"
    );

  // ==========================================================
  // CERTIFICATE DATE
  // ==========================================================

  const englishCertificateDate =
    certificateDate
      ? formatLongEnglishDate(
          certificateDate
        )
      : "";

  const tamilCertificateDate =
    certificateDate
      ? formatTamilCertificateDate(
          certificateDate
        )
      : "";

  const formatEnglishAnnouncedDate = (date: string) => {
    if (!date) return "-";

    const dateObj = new Date(date + "T00:00:00");

    const day = dateObj.getDate();

    const getOrdinal = (day: number) => {
      if (day >= 11 && day <= 13) return "th";

      switch (day % 10) {
        case 1:
          return "st";
        case 2:
          return "nd";
        case 3:
          return "rd";
        default:
          return "th";
      }
    };

    const month = dateObj.toLocaleDateString("en-US", {
      month: "long",
    });

    const year = dateObj.getFullYear();

    return `${day}${getOrdinal(day)} of ${month} ${year}`;
  };

  const tamilAnnouncedDate = announcedDate
    ? formatTamilCertificateDate(announcedDate)
    : "-";

  const englishAnnouncedDate = announcedDate
    ? formatEnglishAnnouncedDate(announcedDate)
    : "-";
    // ==========================================================
// BR AMENDMENT NOTIFICATION DATE FORMATTING
// ==========================================================



  // ==========================================================
  // RENDER
  // ==========================================================

  return (
    <div style={pageStyle}>

      {/* ====================================================
          TOP HEADER
          ==================================================== */}

      <header
        className="bnr-header"
        style={{
          background:
  "linear-gradient(135deg, #542337 0%, #713247 55%, #3F1B29 100%)",

          borderBottom:
            "3px solid #C9A227",

          padding:
            "18px 25px",
        }}
      >
        <div
          className="bnr-header-inner"
          style={{
            maxWidth:
              "1200px",

            margin:
              "0 auto",

            display:
              "flex",

            alignItems:
              "center",

            gap:
              "22px",
          }}
        >

          {/* GOVERNMENT LOGO */}

          <div
            className="bnr-government-logo"
            style={{
              width:
                "82px",

              height:
                "82px",

              display:
                "flex",

              alignItems:
                "center",

              justifyContent:
                "center",

              backgroundColor:
                "#FFFFFF",

              borderRadius:
                "50%",

              border:
                "2px solid #C9A227",

              overflow:
                "hidden",

              flexShrink:
                0,
            }}
          >
            <img
              src="/images/government-logo.png"
              alt="Government of Sri Lanka"
              style={{
                width:
                  "72px",

                height:
                  "72px",

                objectFit:
                  "contain",
              }}
              onError={(
                event
              ) => {
                event.currentTarget.style.display =
                  "none";
              }}
            />
          </div>

          {/* MANMUNAI WEST OFFICE LOGO */}

          <div
            className="bnr-office-logo"
            style={{
              width:
                "82px",

              height:
                "82px",

              display:
                "flex",

              alignItems:
                "center",

              justifyContent:
                "center",

              backgroundColor:
                "#FFFFFF",

              borderRadius:
                "50%",

              border:
                "2px solid #C9A227",

              overflow:
                "hidden",

              flexShrink:
                0,
            }}
          >
            <img
              src="/images/office_logo.jpg"
              alt="Manmunai West Divisional Secretariat"
              style={{
                width:
                  "100%",

                height:
                  "100%",

                objectFit:
                  "contain",

                objectPosition:
                  "center",

                borderRadius:
                  "50%",

                display:
                  "block",

                transform:
                  "scale(2.1)",
              }}
              onError={(
                event
              ) => {
                event.currentTarget.style.display =
                  "none";
              }}
            />
          </div>

          {/* HEADER TEXT */}

          <div
            className="bnr-header-text"
            style={{
              flex:
                1,
            }}
          >
            <div
              style={{
                color:
                  "#FFFFFF",

                fontWeight:
                  700,

                fontSize:
                  "19px",
              }}
            >
              மண்முனை மேற்கு பிரதேச செயலகம்
            </div>

            <div
              style={{
                color:
                  "#D4AF37",

                fontWeight:
                  700,

                fontSize:
                  "16px",

                marginTop:
                  "2px",
              }}
            >
              මන්මුනේ බටහිර ප්‍රාදේශීය ලේකම් කාර්යාලය
            </div>

            <div
              style={{
                color:
                  "#FFFFFF",

                fontWeight:
                  700,

                fontSize:
                  "18px",

                marginTop:
                  "2px",
              }}
            >
              Manmunai West Divisional Secretariat
            </div>

            <div
              style={{
                color:
                  "#D4AF37",

                marginTop:
                  "5px",

                fontWeight:
                  600,

                fontSize:
                  "13px",
              }}
            >
              BUSINESS NAME REGISTRATION · BNR PORTAL
            </div>
          </div>
        </div>
      </header>

      {/* ====================================================
          ACTION BAR
          ==================================================== */}

      <div
        className="review-action-bar no-print"
        style={actionBarStyle}
      >

        <button
          type="button"
          onClick={() =>
            navigate("/dashboard")
          }
          style={secondaryButtonStyle}
        >
          ← Dashboard
        </button>

        {registration.status?.toUpperCase() === "DRAFT" && (
  <button
    type="button"
    onClick={handleEdit}
    style={editButtonStyle}
  >
    ✎ Edit Registration
  </button>
)}

        <button
          type="button"
          onClick={handlePrint}
          style={secondaryButtonStyle}
        >
          🖨 Print
        </button>

        <button
          type="button"
          onClick={handleDownloadPDF}
          disabled={downloading}
          style={{
            ...pdfButtonStyle,
            opacity: downloading ? 0.6 : 1,
            cursor: downloading
              ? "not-allowed"
              : "pointer",
          }}
        >
          {downloading
            ? "Generating PDF..."
            : "↓ Download PDF"}
        </button>

        {registration.status !==
          "SUBMITTED" && (
          <button
            type="button"
            onClick={
              handleConfirmSubmission
            }
            disabled={submitting}
            style={{
              ...confirmButtonStyle,
              opacity: submitting ? 0.6 : 1,
              cursor: submitting
                ? "not-allowed"
                : "pointer",
            }}
          >
            {submitting
              ? "Submitting..."
              : "✓ Confirm & Submit"}
          </button>
        )}

        {registration.status ===
          "SUBMITTED" && (
          <div
            style={
              submittedBadgeStyle
            }
          >
            ✓ SUBMITTED
          </div>
        )}
        {registration.status?.toUpperCase() === "SUBMITTED" && (
  <>
    <button
      type="button"
      onClick={() => {
        setAmendmentPanelOpen(true);

        setChangeNotifiedDate(
          new Date().toLocaleDateString("en-CA", {
            timeZone: "Asia/Colombo",
          })
        );
      }}
      style={{
        ...baseButtonStyle,
        background: "#C9A227",
        color: "#FFFFFF",
      }}
    >
      ✎ BR Amendments
    </button>

    {amendmentPanelOpen && (
      <button
        type="button"
        onClick={handleSaveAmendment}
        disabled={savingAmendment || !changeNotifiedDate}
        style={{
          ...baseButtonStyle,
          background: "#713247",
          color: "#FFFFFF",
          opacity: savingAmendment ? 0.6 : 1,
        }}
      >
        {savingAmendment
          ? "Submitting..."
          : "Submit to Amended BR Records"}
      </button>
    )}
  </>
)}

            
          </div>
        
      

      {/* ====================================================
          REVIEW TITLE
          ==================================================== */}


      {/* ====================================================
          REVIEW TITLE
          ==================================================== */}

      <div
        className="no-print"
        style={
          reviewTitleContainerStyle
        }
      >
        <h1 style={reviewTitleStyle}>
          Business Registration Review
        </h1>

        
      </div>

      {/* ====================================================
          CERTIFICATE DATE PICKER
          ==================================================== */}

      <div
        className="no-print"
        style={certificateDatePickerContainerStyle}
      >
        <label
          htmlFor="certificate-date"
          style={certificateDateLabelStyle}
        >
          பதிவு செய்யப்பட்ட  திகதி
        </label>

        <input
          id="certificate-date"
          type="date"
          value={certificateDate}
          onChange={(event) =>
            setCertificateDate(
              event.target.value
            )
          }
          style={certificateDateInputStyle}


          
        />
        <label
  htmlFor="announced-date"
  style={certificateDateLabelStyle}
>
  அறிவிக்கப்பட்ட திகதி
</label>

<input
  id="announced-date"
  type="date"
  value={announcedDate}
  onChange={(event) =>
    setAnnouncedDate(event.target.value)
  }
  style={certificateDateInputStyle}
/>

        {/* ============================================
            சான்றிதழ் இலக்கம்  (existing)
            ============================================ */}

        <label
          htmlFor="certificate-number"
          style={certificateDateLabelStyle}
        >
          சான்றிதழ் இலக்கம்
        </label>

        <input
          id="certificate-number"
          type="text"
          value={certificateNumber}
          onChange={(e) => setCertificateNumber(e.target.value)}
          placeholder=""
          style={certificateDateInputStyle}
        />

        {/* ============================================
            பதிவு இலக்கம்  (NEW — same style/textbox)
            Shown on the certificate next to DS/MW/ADM/BR/
            Accepts only digits and "/"
            ============================================ */}

        <label
          htmlFor="registration-number"
          style={certificateDateLabelStyle}
        >
          பதிவு இலக்கம்
        </label>

        <input
          id="registration-number"
          type="text"
          inputMode="numeric"
          value={registrationNumberEntry}
          onChange={(e) => {
            const filtered = e.target.value.replace(/[^0-9/]/g, "");
            setRegistrationNumberEntry(filtered);
          }}
          onKeyDown={(e) => {
            const allowedKeys = [
              "Backspace", "Delete", "ArrowLeft", "ArrowRight",
              "Tab", "Home", "End", "Enter",
            ];
            if (allowedKeys.includes(e.key)) return;
            if (/^[0-9/]$/.test(e.key)) return;
            e.preventDefault();
          }}
          onPaste={(e) => {
            const text =
              (e.clipboardData || (window as any).clipboardData).getData("text");
            if (!/^[0-9/]*$/.test(text)) {
              e.preventDefault();
            }
          }}
          placeholder=""
          style={certificateDateInputStyle}
        />

        <div
          style={certificateDatePreviewStyle}
        >
          
          
        </div>
      </div>

      <div>
        <p
          style={
            reviewSubtitleStyle
          }
        >
          <strong>
            பதிவை உறுதிப்படுத்துவதற்கு முன்,
            அனைத்து தகவல்களையும் கவனமாகச் சரிபார்க்கவும்.
          </strong>
        </p>
      </div>

      {/* ====================================================
          CERTIFICATE
          ==================================================== */}

      <main
        className="certificate-page-wrapper"
        style={
          certificateWrapperStyle
        }
      >
        <div
          ref={certificateRef}
          className="certificate"
          style={certificateStyle}
        >

          {/* ==================================================
              CERTIFICATE HEADER
              ================================================== */}

          <div
            style={
              certificateHeaderStyle
            }
          >

            {/* TOP TAMIL HEADING - KALAHAM */}

            <div
              style={
                certificateTamilTitleStyle
              }
            >
              வியாபார பெயர்க் கட்டளைச் சட்டம் (அத்:149)
            </div>

            {/* ENGLISH HEADING - TIMES NEW ROMAN */}

            <div
              style={
                certificateEnglishTitleStyle
              }
            >
              Business Name/ Ordinance (CAP: 149)
            </div>

            {/* MAIN ENGLISH TITLE - TIMES NEW ROMAN */}

            <div
              style={
                certificateMainTitleStyle
              }
            >
              Certificate of Registration of an Individual
            </div>

            {/* CERTIFICATE NUMBER */}

            <div
              style={certificateNumberStyle}
            >
              <div
                style={
                  certificateNumberLabelStyle
                }
              >
                <span>
                  <strong>சான்றுப்பத்திர இல.</strong></span><span
                  style={
                    englishTextStyle
                  }
                ><strong>/CertificateNo: </strong><span>{" "}</span>
                </span>
                <strong
                style={
                  englishTextStyle
                }
              >
                {certificateNumber || "-"}
              </strong>
              </div>

              
            </div>

          </div>

          {/* ==================================================
              TAMIL CERTIFICATION
              ================================================== */}

          <div
            style={
              tamilParagraphStyle
            }
          >
            <p>
              <strong>
                {tamilCertificateDate || "-"}
              </strong>{" "}<strong>திகதியன்று</strong>{" "}
              <span style={englishTextStyle}>
                <strong>
                  DS/MW/ADM/BR/{registrationNumberForCertificate || "-"}
                </strong>
              </span>
              ம் இலக்கத்தின் கீழ்
              மண்முனை மேற்கு பிரதேச செயலக நிருவாக
              பிரதேச வியாபார பெயர் பதிவாளர் அலுவலகத்திற்கு
              வியாபார பெயர்க் கட்டளைச் சட்டத்(அத்) தின்படி
              அளிக்கப்பட்டுள்ள மேல்வரும் அறிக்கை பதிவு
              செய்யப்பட்டதென இத்தால் நான்
              அத்தாட்சிப்படுத்துகின்றேன்.
            </p>

          </div>

          {/* ==================================================
              ENGLISH CERTIFICATION
              ================================================== */}

          <div
            style={
              englishParagraphStyle
            }
          >

            <p>
              I hereby certify that the following
              statement made in pursuance of the
              Business Names Ordinance (cap:149)
              was registered in the Office of the
              Registrar of Business Names for the
              Divisional Secretariat, Vavunathivu
              Administrative Division, under number{" "}
              <strong>
                DS/MW/ADM/BR/{registrationNumberForCertificate || "-"}
              </strong>
              {" "}on the{" "}
              <strong>
                {englishCertificateDate || "-"}
              </strong>
              .
            </p>

          </div>

          {/* ==================================================
              REGISTRATION TABLE
              ================================================== */}

          <table
            style={
              certificateTableStyle
            }
          >
            <tbody>

              {/* =================================================
                  1. BUSINESS NAME
                  ================================================= */}

              <tr>

                <td
                  style={
                    numberCellStyle
                  }
                >
                  1.
                </td>

                <td
                  style={
                    bilingualLabelCellStyle
                  }
                >
                  <div
                    style={
                      tamilLabelStyle
                    }
                  >
                    வியாபாரப் பெயர்
                  </div>

                  <div
                    style={
                      englishLabelStyle
                    }
                  >
                    The Business Name
                  </div>
                </td>

                <td
                  style={
                    valueCellStyle
                  }
                >
                  {businessName || "NIL"}
                </td>

              </tr>

              {/* =================================================
                  2. GENERAL NATURE
                  ================================================= */}

              <tr>

                <td
                  style={
                    numberCellStyle
                  }
                >
                  2.
                </td>

                <td
                  style={
                    bilingualLabelCellStyle
                  }
                >
                  <div
                    style={
                      tamilLabelStyle
                    }
                  >
                    வியாபாரத்தின் பொதுத் தன்மை
                  </div>

                  <div
                    style={
                      englishLabelStyle
                    }
                  >
                    The General Nature of the Business
                  </div>
                </td>

                <td
                  style={
                    valueCellStyle
                  }
                >
                  {businessNature || "NIL"}
                </td>

              </tr>

              {/* =================================================
                  3. PRINCIPAL PLACE
                  ================================================= */}

              <tr>

                <td
                  style={
                    numberCellStyle
                  }
                >
                  3.
                </td>

                <td
                  style={
                    bilingualLabelCellStyle
                  }
                >
                  <div
                    style={
                      tamilLabelStyle
                    }
                  >
                    வியாபாரம் நடாத்தப்படும் பிரதான இடம்
                  </div>

                  <div
                    style={
                      englishLabelStyle
                    }
                  >
                    The Principal Place of the Business
                  </div>
                </td>

                <td
                  style={
                    valueCellStyle
                  }
                >
                  {principalPlace || "NIL"}
                </td>

              </tr>

              {/* =================================================
                  4. COMMENCEMENT DATE
                  ================================================= */}

              <tr>

                <td
                  style={
                    numberCellStyle
                  }
                >
                  4.
                </td>

                <td
                  style={
                    bilingualLabelCellStyle
                  }
                >
                  <div
                    style={
                      tamilLabelStyle
                    }
                  >
                    1918 ஆம் ஆண்டு நவம்பர் 7ம்
                    திகதிக்குப் பின் குறித்த வியாபாரம்
                    தொடங்கப்பட்டதாயின் அவ்வாறு
                    தொடங்கப்பட்ட திகதி
                  </div>

                  <div
                    style={
                      englishLabelStyle
                    }
                  >
                    The date of commencement of the
                    Business, if the Business was
                    Commenced after November 7, 1918
                  </div>
                </td>

                <td
                  style={
                    valueCellStyle
                  }
                >
                  {commencementDate || "NIL"}
                </td>

              </tr>

              {/* =================================================
                  5. OTHER BUSINESS NAME
                  ================================================= */}

              <tr>

                <td
                  style={
                    numberCellStyle
                  }
                >
                  5.
                </td>

                <td
                  style={
                    bilingualLabelCellStyle
                  }
                >
                  <div
                    style={
                      tamilLabelStyle
                    }
                  >
                    குறித்த வியாபாரத்திற்கு வேறு பெயர்
                    அல்லது பெயர்கள் உண்டானால் அவை
                  </div>

                  <div
                    style={
                      englishLabelStyle
                    }
                  >
                    Any other Business Name or Names
                    under which the Business is carried on
                  </div>
                </td>

                <td
                  style={
                    valueCellStyle
                  }
                >
                  {otherBusinessNames || "NIL"}
                </td>

              </tr>

              {/* =================================================
                  6. PRESENT NAME
                  ================================================= */}

              <tr>

                <td
                  style={
                    numberCellStyle
                  }
                >
                  6.
                </td>

                <td
                  style={
                    bilingualLabelCellStyle
                  }
                >
                  <div
                    style={
                      tamilLabelStyle
                    }
                  >
                    தனிப்பட்டவரின் தற்போதைய
                    (முழுப்) பெயர்
                  </div>

                  <div
                    style={
                      englishLabelStyle
                    }
                  >
                    The present Name (in full) of the
                    Individual
                  </div>
                </td>

                <td
                  style={
                    valueCellStyle
                  }
                >
                  <div
                    style={
                      englishValueStyle
                    }
                  >
                    {individualName || "NIL"}
                  </div>

                  <div
                    style={
                      nicContainerStyle
                    }
                  >
                    <strong
                      style={
                        englishTextStyle
                      }
                    >
                      (NIC NO -
                    </strong>{" "}
                    <span
                      style={
                        englishTextStyle
                      }
                    >
                      {nic || "NIL"}
                    </span>

                    <strong
                      style={
                        englishTextStyle
                      }
                    >
                      )
                    </strong>
                    
                  </div>
                </td>

              </tr>

              {/* =================================================
                  7. FORMER NAME
                  ================================================= */}

              <tr>

                <td
                  style={
                    numberCellStyle
                  }
                >
                  7.
                </td>

                <td
                  style={
                    bilingualLabelCellStyle
                  }
                >
                  <div
                    style={
                      tamilLabelStyle
                    }
                  >
                    தனிப்பட்டவரின் முந்தியபெயர்
                    ஏதும் உண்டானால் அம் முழுப் பெயர்
                  </div>

                  <div
                    style={
                      englishLabelStyle
                    }
                  >
                    Any former Name (in full) of the
                    Individual
                  </div>
                </td>

                <td
                  style={
                    valueCellStyle
                  }
                >
                  {formerName || "NIL"}
                </td>

              </tr>

              {/* =================================================
                  8. NATIONALITY
                  ================================================= */}

              <tr>

                <td
                  style={
                    numberCellStyle
                  }
                >
                  8.
                </td>

                <td
                  style={
                    bilingualLabelCellStyle
                  }
                >
                  <div
                    style={
                      tamilLabelStyle
                    }
                  >
                    தனிப்பட்டவரின் சொந்த தேசம்
                  </div>

                  <div
                    style={
                      englishLabelStyle
                    }
                  >
                    The Nationality of the Individual
                  </div>
                </td>

                <td
                  style={
                    valueCellStyle
                  }
                >
                  {nationality || "NIL"}
                </td>

              </tr>

              {/* =================================================
                  9. NATIONALITY OF ORIGIN
                  ================================================= */}

              <tr>

                <td
                  style={
                    numberCellStyle
                  }
                >
                  9.
                </td>

                <td
                  style={
                    bilingualLabelCellStyle
                  }
                >
                  <div
                    style={
                      tamilLabelStyle
                    }
                  >
                    தனிப்பட்டவர் தற்போது கொண்டுள்ள
                    சொந்தத் தேசம் வேறானால் பிறந்த
                    பொழுது கொண்டுள்ள சொந்தத் தேசம்
                  </div>

                  <div
                    style={
                      englishLabelStyle
                    }
                  >
                    The Nationality of origin of the
                    Individual, if not the same as the
                    present Nationality
                  </div>
                </td>

                <td
                  style={
                    valueCellStyle
                  }
                >
                  {nationalityOrigin || "NIL"}
                </td>

              </tr>

              {/* =================================================
                  10. USUAL RESIDENCE
                  ================================================= */}

              <tr>

                <td
                  style={
                    numberCellStyle
                  }
                >
                  10.
                </td>

                <td
                  style={
                    bilingualLabelCellStyle
                  }
                >
                  <div
                    style={
                      tamilLabelStyle
                    }
                  >
                    தனிப்பட்டவரின் வழக்கமான
                    வசிப்பிடம்
                  </div>

                  <div
                    style={
                      englishLabelStyle
                    }
                  >
                    The usual Residence of the
                    Individual
                  </div>
                </td>

                <td
                  style={
                    valueCellStyle
                  }
                >
                  {residence || "NIL"}
                </td>

              </tr>

              {/* =================================================
                  11. OTHER BUSINESS OCCUPATION
                  ================================================= */}

              <tr>

                <td
                  style={
                    numberCellStyle
                  }
                >
                  11.
                </td>

                <td
                  style={
                    bilingualLabelCellStyle
                  }
                >
                  <div
                    style={
                      tamilLabelStyle
                    }
                  >
                    தனிப்பட்டவருக்கு வேறு தொழில்
                    (ஏதும் உண்டானால்) அது
                  </div>

                  <div
                    style={
                      englishLabelStyle
                    }
                  >
                    The other Business occupation
                    (if any) of the Individual
                  </div>
                </td>

                <td
                  style={
                    valueCellStyle
                  }
                >
                  {otherOccupation || "NIL"}
                </td>

              </tr>

            </tbody>
          </table>

          {/* ==================================================
              FOOTER CERTIFICATION
              ================================================== */}

          <div
            style={
              tamilFooterParagraphStyle
            }
          >
            மாவட்ட வியாபாரப் பெயர்ப்பதிவாளர்
            அலுவலகம்<span style={englishTextStyle}>,</span> பிரதேச செயலகம்<span style={englishTextStyle}>,</span>
            {" "}மண்முனை மேற்கு{" "}
            <strong>
               {tamilAnnouncedDate}
            </strong>{" "}
        
            திகதியிடப்பட்டது.
          </div>

          <div
            style={
              englishFooterParagraphStyle
            }
          >
            Office of the Registrar of Business Names
            for the Divisional Secretariat, Manmunai
            West, Vavunathivu.
            
            Dated on{" "}
            <strong>
              {englishAnnouncedDate}
            </strong>
            .
          </div>
          {/* ==================================================
    BR AMENDMENT NOTIFICATION
    ================================================== */}

{changeNotifiedDate && (
  <div
    style={{
      marginTop: "12px",
      marginBottom: "12px",
      fontSize: "13px",
      fontWeight: 900,
      lineHeight: 1.8,
      fontFamily:
        "Times New Roman",
    }}
  >
    <div>
      CHANGE NOTIFIED ON: {announcedDate.replace(/-/g, ".")}
    </div>

    
  </div>
)}

          {/* ==================================================
              SIGNATURE AREA
              ================================================== */}

          <div
            style={
              signatureAreaStyle
            }
          >

            <div>

              

              <span
                style={
                  englishTextStyle
                }
              >
                Prepared by:
                </span> <br /><br></br>
                <span
                style={
                  englishTextStyle
                }
              >
                Checked by:
              </span>
              

            </div>
            

            <div>

              

              

              <br /><br />

              <span
                style={
                  tamilFooterTextStyle
                }
              >
                பெயர்ப்பதிவாளர்<span style={englishTextStyle}>/</span>
              </span>

              <span
                style={
                  englishTextStyle
                }
              >
                Registrar of Business Names
              </span>

            </div>

          </div>

          {/* ==================================================
              COPY TO
              ================================================== */}

          {/* ==================================================
    COPY TO
    ================================================== */}

<div
  style={{
    ...copyToStyle,
    textAlign: "left",
  }}
>
  <div
    style={{
      display: "flex",
      alignItems: "flex-start",
    }}
  >
    {/* Copy to: */}
    <strong
      style={{
        ...englishTextStyle,
        width: "45px",
        flexShrink: 0,
      }}
    >
      Copy to:
    </strong>

    {/* 1st item */}
    <span
      style={{
        ...englishTextStyle,
        display: "block",
      }}
    >
      <strong>
        1. Commissioner General, Department of Inland Revenue, Colombo-2

        <br />

        2. Commissioner, Department of Inland Revenue, Batticaloa

        <br />

        3. Asst. Commissioner of Labour, District Office, Batticaloa
      </strong>
    </span>
  </div>
</div>

</div>
</main>

      {/* ====================================================
          FOOTER
          ==================================================== */}

      <footer
        className="review-screen-footer no-print"
        style={screenFooterStyle}
      >

        <div
          style={
            footerLogoRowStyle
          }
        >

          <img
            src="/images/government-logo.png"
            alt="Government Logo"
            style={
              footerGovernmentLogoStyle
            }
          />

          <img
            src="/images/office_logo.jpg"
            alt="Office Logo"
            style={
              footerOfficeLogoStyle
            }
          />

        </div>

        <div
          style={
            footerOfficeNameStyle
          }
        >
          Divisional Secretariat - Manmunai West
        </div>

        <div
          style={
            footerDevelopedStyle
          }
        >
          Developed by{" "}
          <span
            style={footerICTStyle}
          >
            ICT Unit
          </span>
        </div>

        <div
          style={
            footerCopyrightStyle
          }
        >
          © Divisional Secretariat Manmunai West
        </div>

      </footer>

      {/* ====================================================
          FONT + PRINT CSS
          ==================================================== */}

      <style>
        {`

          /* ==================================================
             LOCAL TAMIL FONTS
             ================================================== */

          @font-face {
            font-family: "Kalaham";
            src: url("/fonts/Kalaham.ttf") format("truetype");
            font-weight: normal;
            font-style: normal;
            font-display: swap;
          }

          @font-face {
            font-family: "Kushpoo";
            src: url("/fonts/Kushpoo.ttf") format("truetype");
            font-weight: normal;
            font-style: normal;
            font-display: swap;
          }


          /* ==================================================
             PRINT
             ================================================== */

          @media print {

            @page {
              size: A4 portrait;
              margin: 0;
            }

            html,
            body {
              margin: 0 !important;
              padding: 0 !important;
              background: white !important;
            }

            body * {
              visibility: hidden;
            }

            .certificate-page-wrapper,
            .certificate-page-wrapper * {
              visibility: visible;
            }

            .certificate-page-wrapper {
              position: absolute;
              left: 0;
              top: 0;
              width: 100%;
              margin: 0 !important;
              padding: 0 !important;
              background: white !important;
            }

            .certificate {
              width: 100% !important;
              min-height: 0 !important;
              margin: 0 !important;
              padding: 10mm !important;
              border: none !important;
              box-shadow: none !important;
              box-sizing: border-box !important;
            }

            .no-print,
            .review-screen-header,
            .review-screen-footer,
            .review-action-bar {
              display: none !important;
            }

            table {
              page-break-inside: auto;
            }

            tr {
              page-break-inside: avoid;
              page-break-after: auto;
            }

            td {
              page-break-inside: avoid;
            }

            /* Preserve local fonts when printing */

            .certificate {
              -webkit-print-color-adjust: exact;
              print-color-adjust: exact;
            }
          }


          /* ==================================================
             SCREEN RESPONSIVE
             ================================================== */

          @media screen and (max-width: 900px) {

            .review-action-bar {
              flex-wrap: wrap !important;
            }

            .certificate {
              transform: none !important;
              width: 100% !important;
            }
          }

        `}
      </style>

    </div>
  );
}

// ============================================================
// PAGE STYLES
// ============================================================

const pageStyle: CSSProperties = {
  minHeight: "100vh",
  background: "#e9d2db",
  fontFamily:
    "Arial, Helvetica, sans-serif",
};

// ============================================================
// MESSAGE CARD
// ============================================================

const messageCardStyle: CSSProperties = {
  width: "90%",
  maxWidth: "600px",
  margin: "80px auto",
  padding: "40px",
  background: "#FFFFFF",
  borderRadius: "12px",
  border: "1px solid #D4AF37",
  boxShadow:
    "0 4px 15px rgba(0,0,0,0.08)",
  textAlign: "center",
};

const loadingSpinnerStyle: CSSProperties = {
  fontSize: "18px",
  color: "#713247",
  fontWeight: 600,
};

const errorTitleStyle: CSSProperties = {
  color: "#8B0000",
  marginBottom: "12px",
};

const errorTextStyle: CSSProperties = {
  color: "#555",
  marginBottom: "25px",
};

// ============================================================
// ACTION BAR
// ============================================================

const actionBarStyle: CSSProperties = {
  width: "100%",
  boxSizing: "border-box",
  padding: "14px 24px",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  gap: "10px",
  flexWrap: "wrap",
  background: "#e9d2db",
  
};

const baseButtonStyle: CSSProperties = {
  border: "none",
  borderRadius: "6px",
  padding: "10px 17px",
  fontSize: "14px",
  fontWeight: 600,
  cursor: "pointer",
  fontFamily:
    "Arial, Helvetica, sans-serif",
};

const primaryButtonStyle: CSSProperties = {
  ...baseButtonStyle,
  background: "#713247",
  color: "#FFFFFF",
};

const secondaryButtonStyle: CSSProperties = {
  ...baseButtonStyle,
  background: "#EEEEEE",
  color: "#333333",
  border: "1px solid #CCCCCC",
};

const editButtonStyle: CSSProperties = {
  ...baseButtonStyle,
  background: "#C9A227",
  color: "#FFFFFF",
};

const pdfButtonStyle: CSSProperties = {
  ...baseButtonStyle,
  background: "#542337",
  color: "#FFFFFF",
};

const confirmButtonStyle: CSSProperties = {
  ...baseButtonStyle,
  background: "#713247",
  color: "#FFFFFF",
};

const submittedBadgeStyle: CSSProperties = {
  padding: "10px 17px",
  borderRadius: "6px",
  background: "#E6F4EA",
  color: "#2E7D32",
  border: "1px solid #75B798",
  fontWeight: 700,
  fontSize: "14px",
};

// ============================================================
// REVIEW TITLE
// ============================================================

const reviewTitleContainerStyle: CSSProperties = {
  textAlign: "center",
  padding: "20px 20px 12px",
};

const reviewTitleStyle: CSSProperties = {
  margin: 0,
  color: "#713247",
  fontSize: "25px",
};

const reviewSubtitleStyle: CSSProperties = {
  margin: "7px 0 0 0",
  color: "#666",
  fontSize: "14px",
  alignItems: "center",
  textAlign: "center",
};

// ============================================================
// CERTIFICATE DATE PICKER
// ============================================================

const certificateDatePickerContainerStyle: CSSProperties = {
  width: "100%",
  maxWidth: "400px",
  margin: "0 auto 15px",
  padding: "15px 20px",
  boxSizing: "border-box",
  background: "#D4AF37",
  border: "1px solid #FFFFFF",
  borderRadius: "8px",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  gap: "15px",
  flexWrap: "wrap",
  boxShadow:
    "0 2px 6px rgba(0,0,0,0.05)",
};

const certificateDateLabelStyle: CSSProperties = {
  fontFamily: "Arial, Helvetica, sans-serif",
  fontSize: "14px",
  fontWeight: 700,
  color: "#542337",
  textAlign: "center",
};

const certificateDateInputStyle: CSSProperties = {
  padding: "9px 12px",
  border: "1px solid #C9A227",
  borderRadius: "6px",
  fontFamily:
    "Arial, Helvetica, sans-serif",
  fontSize: "14px",
  color: "#333333",
  background: "#FFFFFF",
  cursor: "pointer",
};

const certificateDatePreviewStyle: CSSProperties = {
  flex: 1,
  minWidth: "280px",
  fontSize: "13px",
  color: "#444444",
};

// ============================================================
// CERTIFICATE WRAPPER
// ============================================================

const certificateWrapperStyle: CSSProperties = {
  width: "100%",
  display: "flex",
  justifyContent: "center",
  padding: "20px 15px 40px",
  boxSizing: "border-box",
  overflowX: "auto",
};

// ============================================================
// CERTIFICATE
// ============================================================

const certificateStyle: CSSProperties = {
  width: "794px",
  minHeight: "1123px",
  background: "#FFFFFF",
  boxSizing: "border-box",
  padding: "38px 42px",
  color: "#000000",

  /*
   * Default certificate font is Times New Roman.
   * Individual Tamil elements override this with
   * Kalaham or Kushpoo.
   */

  fontFamily:
    '"Times New Roman", serif',

  fontSize: "12px",
  lineHeight: 1.25,

  boxShadow:
    "none",

  border:
    "none",
};

// ============================================================
// CERTIFICATE HEADER
// ============================================================

const certificateHeaderStyle: CSSProperties = {
  textAlign: "center",
  marginBottom: "18px",
};

// ============================================================
// TOP TAMIL HEADING
// KALAHAM
// ============================================================

const certificateTamilTitleStyle: CSSProperties = {
  fontFamily:
    "Kalaham",

  fontSize:
    "15px",

  fontWeight:
    950,

  marginBottom:
    "1px",

  lineHeight:
    1.05,
};

// ============================================================
// ENGLISH HEADING
// TIMES NEW ROMAN
// ============================================================

const certificateEnglishTitleStyle: CSSProperties = {
  fontFamily:
    '"Times New Roman"',

  fontSize:
    "18px",

  fontWeight:
    700,

  marginBottom:
    "1px",

  lineHeight:
    1.05,
};

// ============================================================
// MAIN ENGLISH TITLE
// TIMES NEW ROMAN
// NO UNDERLINE
// ============================================================

const certificateMainTitleStyle: CSSProperties = {
  fontFamily:
    '"Times New Roman", Times, serif',

  fontSize:
    "13px",

  fontWeight:
    700,

  textDecoration:
    "none",

  marginBottom:
    "14px",

  lineHeight:
    1.0,
};

// ============================================================
// CERTIFICATE NUMBER
// ============================================================

const certificateNumberStyle: CSSProperties = {
  textAlign:
    "center",

  fontSize:
    "14px",

  lineHeight:
    1.0,

  marginTop:
    "4px"
};

const certificateNumberLabelStyle: CSSProperties = {
  fontFamily:
    '"Kushpoo"',

  fontSize:
    "12px",

  lineHeight:
    1.0,
};

// ============================================================
// ENGLISH TEXT
// TIMES NEW ROMAN
// ============================================================

const englishTextStyle: CSSProperties = {
  fontFamily: '"Times New Roman", Times, serif',
  fontSize: "inherit",
};

// ============================================================
// TAMIL PARAGRAPH
// KUSHPOO
// ============================================================

const tamilParagraphStyle: CSSProperties = {
  fontFamily:
    '"Kushpoo"',

  textAlign:
    "justify",

  marginBottom:
    "12px",

  fontSize:
    "10px",

  lineHeight:
    1.2,
};

const tamilFooterTextStyle: CSSProperties = {
  fontFamily:
    '"Kushpoo"',

  fontSize:
    "inherit",
};

// ============================================================
// ENGLISH PARAGRAPH
// TIMES NEW ROMAN
// ============================================================

const englishParagraphStyle: CSSProperties = {
  fontFamily:
    '"Times New Roman", Times, serif',

  textAlign:
    "justify",

  marginBottom:
    "12px",

  fontSize:
    "12px",

  lineHeight:
    1.4,
};

// ============================================================
// REGISTRATION TABLE
// ============================================================

const certificateTableStyle: CSSProperties = {
  width: "100%",
  borderCollapse: "collapse",
  tableLayout: "fixed",
  marginTop: "10px",
  fontSize: "11px",
};

const tableBorder =
  "1px solid #000000";

// ============================================================
// NUMBER CELL
// ============================================================

const numberCellStyle: CSSProperties = {
  width: "2%",

  borderTop:
    tableBorder,

  borderBottom:
    tableBorder,

  borderLeft:
    "none",

  borderRight:
    "none",

  padding:
    "0px 4px",

  verticalAlign:
    "top",

  textAlign:
    "left",

  fontWeight:
    700,

  fontFamily:
    '"Times New Roman", Times, serif',
};

// ============================================================
// BILINGUAL LABEL CELL
// ============================================================

const bilingualLabelCellStyle: CSSProperties = {
  width: "40%",

  borderTop:
    tableBorder,

  borderBottom:
    tableBorder,

  borderLeft:
    "none",

  borderRight:
    tableBorder,

  padding:
    "4px 6px",

  verticalAlign:
    "top",
};

// ============================================================
// VALUE CELL
// ============================================================

const valueCellStyle: CSSProperties = {
  width: "55%",

  borderTop:
    tableBorder,

  borderBottom:
    tableBorder,

  borderLeft:
    "none",

  borderRight:
    "none",

  padding:
    "4px 6px",

  verticalAlign:
    "top",

  fontWeight:
    990,

  textTransform:
    "uppercase",

  wordBreak:
    "break-word",

  fontFamily:
    '"Times New Roman", Times, serif',
};

// ============================================================
// TAMIL LABEL
// KUSHPOO
// ============================================================

const tamilLabelStyle: CSSProperties = {
  fontFamily:
    '"Kushpoo"',

  fontSize:
    "10px",

  fontWeight:
    500,

  lineHeight:
    1.05,

  marginBottom:
    "3px",
};

// ============================================================
// ENGLISH LABEL
// TIMES NEW ROMAN
// ============================================================

const englishLabelStyle: CSSProperties = {
  fontFamily:
    '"Times New Roman", Times, serif',

  fontSize:
    "11px",

  fontWeight:
    500,

  lineHeight:
    1.05,
};

// ============================================================
// ENGLISH VALUE
// TIMES NEW ROMAN
// ============================================================

const englishValueStyle: CSSProperties = {
  fontFamily:
    '"Times New Roman", Times, serif',

  fontSize:
    "12px",

  fontWeight:
    600,

  lineHeight:
    1.35,
};

// ============================================================
// NIC
// ============================================================

const nicContainerStyle: CSSProperties = {
  marginTop:
    "9px",

  fontSize:
    "12px",

  textTransform:
    "none",

  fontFamily:
    '"Times New Roman"',
};

// ============================================================
// TAMIL FOOTER PARAGRAPH
// KUSHPOO
// ============================================================

const tamilFooterParagraphStyle: CSSProperties = {
  marginTop:
    "20px",

  textAlign:
    "justify",

  fontFamily:
    "Kushpoo",

  fontSize:
    "10px",

  lineHeight:
    1.4,
};

// ============================================================
// ENGLISH FOOTER PARAGRAPH
// TIMES NEW ROMAN
// ============================================================

const englishFooterParagraphStyle: CSSProperties = {
  marginTop:
    "20px",

  textAlign:
    "justify",

  fontFamily:
    '"Times New Roman", Times, serif',

  fontSize:
    "12px",

  lineHeight:
    1.4,
};

// ============================================================
// SIGNATURE AREA
// ============================================================

const signatureAreaStyle: CSSProperties = {
  display:
    "grid",

  gridTemplateColumns:
    "1fr 1fr",

  gap:
    "80px",

  marginTop:
    "25px",

  fontFamily:
    '"Times New Roman"',
};



// ============================================================
// COPY TO
// ============================================================

const copyToStyle: CSSProperties = {
  marginTop:
    "18px",

  fontSize:
    "10.5px",

  lineHeight:
    1.4,

  fontFamily:
    '"Times New Roman"',
};

// ============================================================
// SCREEN FOOTER
// ============================================================

const screenFooterStyle: CSSProperties = {
  background:
    "linear-gradient(135deg, #542337, #3F1B29)",
  borderTop: "3px solid #C9A227",
  color: "#FFFFFF",
  textAlign: "center",
  padding: "22px 20px",
};

const footerLogoRowStyle: CSSProperties = {
  display:
    "flex",

  justifyContent:
    "center",

  alignItems:
    "center",

  gap:
    "18px",

  marginBottom:
    "10px",
};

const footerGovernmentLogoStyle: CSSProperties = {
  width:
    "64px",

  height:
    "64px",

  objectFit:
    "contain",

  backgroundColor:
    "#FFFFFF",

  border:
    "3px solid #D4AF37",

  borderRadius:
    "50%",

  padding:
    "6px",

  boxSizing:
    "border-box",
};

const footerOfficeLogoStyle: CSSProperties = {
  width:
    "64px",

  height:
    "64px",

  objectFit:
    "cover",

  borderRadius:
    "50%",

  border:
    "3px solid #D4AF37",

  boxSizing:
    "border-box",
};

const footerOfficeNameStyle: CSSProperties = {
  fontSize:
    "15px",

  fontWeight:
    700,

  marginBottom:
    "5px",
};

const footerDevelopedStyle: CSSProperties = {
  fontSize:
    "12px",

  marginBottom:
    "4px",
};

const footerICTStyle: CSSProperties = {
  color:
    "#D4AF37",

  fontWeight:
    700,
};

const footerCopyrightStyle: CSSProperties = {
  fontSize:
    "11px",

  opacity:
    0.9,
};

// ============================================================
// EXPORT
// ============================================================

export default RegistrationReview;