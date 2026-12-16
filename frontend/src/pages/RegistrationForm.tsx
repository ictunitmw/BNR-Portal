import { useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";

// =========================================================
// API URL
// =========================================================

const API_URL = "http://localhost:5000/api/registrations";

// =========================================================
// SAFE JSON PARSER
// Prevents "Unexpected token '<'" when the backend returns
// an HTML 404 page instead of JSON.
// =========================================================

async function parseJsonSafe(response: Response) {
  const text = await response.text();

  try {
    return JSON.parse(text);
  } catch {
    throw new Error(
      `Server returned non-JSON (HTTP ${response.status}).\n\n` +
        `URL: ${response.url}\n\n` +
        `This usually means the backend route does not exist ` +
        `or the API server is not running on the expected port.`
    );
  }
}

// =========================================================
// INDIVIDUAL BNR FORM DATA
// =========================================================

interface RegistrationFormData {
  businessName: string;
  businessNature: string;
  principalPlace: string;
  commencementDate: string;
  otherBusinessNames: string;
  individualName: string;
  formerName: string;
  nationality: string;
  nationalityOrigin: string;
  residence: string;
  otherOccupation: string;

  // OFFICE PROCESSING
  nic: string;
  contactNumber: string;
  gnDivision: string;
}

// =========================================================
// PARTNERSHIP PARTNER DATA
// =========================================================

interface PartnershipPartner {
  id: string;
  individualName: string;
  formerName: string;
  nationality: string;
  nationalityOrigin: string;
  residence: string;
  otherOccupation: string;
}

// =========================================================
// PARTNERSHIP BNR FORM DATA
// =========================================================

interface PartnershipFormData {
  businessName: string;
  businessNature: string;
  principalPlace: string;
  commencementDate: string;
  otherBusinessNames: string;

  partners: PartnershipPartner[];

  contactNumber: string;
  gnDivision: string;
}

// =========================================================
// SELECTED FILE
// =========================================================

interface SelectedFile {
  id: string;
  file: File;
}

// =========================================================
// CREATE NEW PARTNER
// =========================================================

function createPartner(): PartnershipPartner {
  return {
    id:
      Date.now().toString() +
      "-" +
      Math.random().toString(36).substring(2),

    individualName: "",
    formerName: "",
    nationality: "Sri Lanka",
    nationalityOrigin: "",
    residence: "",
    otherOccupation: "",
  };
}

// =========================================================
// EMPTY INDIVIDUAL FORM
// =========================================================

function createEmptyIndividualForm(): RegistrationFormData {
  return {
    businessName: "",
    businessNature: "",
    principalPlace: "",
    commencementDate: "",
    otherBusinessNames: "",
    individualName: "",
    formerName: "",
    nationality: "Sri Lanka",
    nationalityOrigin: "",
    residence: "",
    otherOccupation: "",
    nic: "",
    contactNumber: "",
    gnDivision: "",
  };
}

// =========================================================
// EMPTY PARTNERSHIP FORM
// =========================================================

function createEmptyPartnershipForm(): PartnershipFormData {
  return {
    businessName: "",
    businessNature: "",
    principalPlace: "",
    commencementDate: "",
    otherBusinessNames: "",

    partners: [createPartner()],

    contactNumber: "",
    gnDivision: "",
  };
}

// =========================================================
// MAIN COMPONENT
// =========================================================

export default function RegistrationForm() {
  // =======================================================
  // GET ID FROM /registration/edit/:id
  // =======================================================

  const { id: editId } = useParams<{ id: string }>();

  // =======================================================
  // ACTIVE FORM
  // =======================================================

  const [activeForm, setActiveForm] = useState<"individual" | "partnership">(
    "individual"
  );

  // =======================================================
  // FILE INPUT
  // =======================================================

  const fileInputRef = useRef<HTMLInputElement>(null);

  // =======================================================
  // INDIVIDUAL FORM DATA
  // =======================================================

  const [form, setForm] = useState<RegistrationFormData>(
    createEmptyIndividualForm()
  );

  // =======================================================
  // PARTNERSHIP FORM DATA
  // =======================================================

  const [partnershipForm, setPartnershipForm] = useState<PartnershipFormData>(
    createEmptyPartnershipForm()
  );

  // =======================================================
  // FILES
  // =======================================================

  const [files, setFiles] = useState<SelectedFile[]>([]);

  // =======================================================
  // SAVING STATE
  // =======================================================

  const [saving, setSaving] = useState(false);

  // =======================================================
  // LOADING EXISTING DRAFT
  // =======================================================

  const [loadingDraft, setLoadingDraft] = useState(false);

  // =======================================================
  // DRAFT ID
  //
  // null  = new registration
  // value = existing draft
  // =======================================================

  const [draftId, setDraftId] = useState<string | null>(editId || null);

  // =======================================================
  // LOAD EXISTING DRAFT
  // =======================================================

  useEffect(() => {
    if (!editId) return;
    loadDraft(editId);
  }, [editId]);

  // =======================================================
  // LOAD DRAFT FROM BACKEND
  // =======================================================

  async function loadDraft(registrationId: string) {
    try {
      setLoadingDraft(true);

      const response = await fetch(`${API_URL}/${registrationId}`);
      const result = await parseJsonSafe(response); // ✅ safe parse

      if (!response.ok) {
        throw new Error(result.message || "Unable to load registration.");
      }

      // ---------------------------------------------------
      // DO NOT ALLOW EDITING SUBMITTED RECORD
      // ---------------------------------------------------

      const status = String(result.status || "").toUpperCase();

      if (status === "SUBMITTED") {
        alert(
          "This registration has already been submitted and cannot be edited."
        );
        window.location.href = `/registration/review/${registrationId}`;
        return;
      }

      setDraftId(String(result.id ?? registrationId));

      // ---------------------------------------------------
      // DETERMINE REGISTRATION TYPE
      // ---------------------------------------------------

      const registrationType = String(
        result.registration_type ?? result.registrationType ?? "INDIVIDUAL"
      ).toUpperCase();

      // ===================================================
      // INDIVIDUAL
      // ===================================================

      if (registrationType === "INDIVIDUAL") {
        setActiveForm("individual");

        setForm({
          businessName: result.business_name ?? result.businessName ?? "",
          businessNature: result.business_nature ?? result.businessNature ?? "",
          principalPlace: result.principal_place ?? result.principalPlace ?? "",
          commencementDate:
            result.commencement_date ?? result.commencementDate ?? "",
          otherBusinessNames:
            result.other_business_names ?? result.otherBusinessNames ?? "",
          individualName:
            result.individual_name ?? result.individualName ?? "",
          formerName: result.former_name ?? result.formerName ?? "",
          nationality: result.nationality ?? "Sri Lankan",
          nationalityOrigin:
            result.nationality_origin ?? result.nationalityOrigin ?? "",
          residence: result.residence ?? "",
          otherOccupation:
            result.other_occupation ?? result.otherOccupation ?? "",
          nic: result.nic ?? "",
          contactNumber: result.contact_number ?? result.contactNumber ?? "",
          gnDivision: result.gn_division ?? result.gnDivision ?? "",
        });
      }

      // ===================================================
      // PARTNERSHIP
      // ===================================================

      if (registrationType === "PARTNERSHIP") {
        setActiveForm("partnership");

        const backendPartners = Array.isArray(result.partners)
          ? result.partners
          : [];

        const loadedPartners: PartnershipPartner[] =
          backendPartners.length > 0
            ? backendPartners.map((partner: any) => ({
                id: String(partner.id ?? Date.now() + Math.random()),
                individualName:
                  partner.individual_name ?? partner.individualName ?? "",
                formerName: partner.former_name ?? partner.formerName ?? "",
                nationality: partner.nationality ?? "Sri Lankan",
                nationalityOrigin:
                  partner.nationality_origin ??
                  partner.nationalityOrigin ??
                  "",
                residence: partner.residence ?? "",
                otherOccupation:
                  partner.other_occupation ?? partner.otherOccupation ?? "",
              }))
            : [createPartner()];

        setPartnershipForm({
          businessName: result.business_name ?? result.businessName ?? "",
          businessNature: result.business_nature ?? result.businessNature ?? "",
          principalPlace: result.principal_place ?? result.principalPlace ?? "",
          commencementDate:
            result.commencement_date ?? result.commencementDate ?? "",
          otherBusinessNames:
            result.other_business_names ?? result.otherBusinessNames ?? "",
          partners: loadedPartners,
          contactNumber: result.contact_number ?? result.contactNumber ?? "",
          gnDivision: result.gn_division ?? result.gnDivision ?? "",
        });
      }
    } catch (error) {
      console.error("Load draft error:", error);
      alert(
        error instanceof Error ? error.message : "Failed to load the draft."
      );
    } finally {
      setLoadingDraft(false);
    }
  }

  // =========================================================
  // UPDATE INDIVIDUAL FIELD
  // =========================================================

  function updateField(field: keyof RegistrationFormData, value: string) {
    setForm((previous) => ({ ...previous, [field]: value }));
  }

  // =========================================================
  // UPDATE PARTNERSHIP BUSINESS FIELD
  // =========================================================

  function updatePartnershipField(
    field:
      | "businessName"
      | "businessNature"
      | "principalPlace"
      | "commencementDate"
      | "otherBusinessNames"
      | "contactNumber"
      | "gnDivision",
    value: string
  ) {
    setPartnershipForm((previous) => ({ ...previous, [field]: value }));
  }

  // =========================================================
  // UPDATE PARTNER FIELD
  // =========================================================

  function updatePartnerField(
    partnerId: string,
    field: keyof Omit<PartnershipPartner, "id">,
    value: string
  ) {
    setPartnershipForm((previous) => ({
      ...previous,
      partners: previous.partners.map((partner) =>
        partner.id === partnerId ? { ...partner, [field]: value } : partner
      ),
    }));
  }

  // =========================================================
  // ADD PARTNER
  // =========================================================

  function addPartner() {
    setPartnershipForm((previous) => ({
      ...previous,
      partners: [...previous.partners, createPartner()],
    }));
  }

  // =========================================================
  // REMOVE PARTNER
  // =========================================================

  function removePartner(partnerId: string) {
    if (partnershipForm.partners.length <= 1) {
      alert("At least one partner is required.");
      return;
    }

    setPartnershipForm((previous) => ({
      ...previous,
      partners: previous.partners.filter((p) => p.id !== partnerId),
    }));
  }

  // =========================================================
  // CHANGE ACTIVE FORM
  // =========================================================

  function changeActiveForm(formType: "individual" | "partnership") {
    // Switching type on a new form starts a new registration.
    if (!editId) {
      setDraftId(null);
    }
    setActiveForm(formType);
  }

  // =========================================================
  // FILE UPLOAD
  // =========================================================

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const selectedFiles = Array.from(event.target.files || []);

    const validFiles = selectedFiles.filter((file) => {
      const allowedTypes = ["application/pdf", "image/jpeg", "image/png"];
      const maxSize = 4 * 1024 * 1024;

      if (!allowedTypes.includes(file.type)) {
        alert(
          `${file.name} is not supported.\n\nPlease select PDF, JPG or PNG files.`
        );
        return false;
      }

      if (file.size > maxSize) {
        alert(`${file.name} is larger than 4 MB.`);
        return false;
      }

      return true;
    });

    const newFiles: SelectedFile[] = validFiles.map((file) => ({
      id: file.name + "-" + file.size + "-" + Date.now() + "-" + Math.random(),
      file,
    }));

    setFiles((previous) => [...previous, ...newFiles]);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  // =========================================================
  // REMOVE FILE
  // =========================================================

  function removeFile(id: string) {
    setFiles((previous) => previous.filter((item) => item.id !== id));
  }

  // =========================================================
  // VALIDATE INDIVIDUAL FORM
  // =========================================================

  function validateIndividualForm() {
    if (!form.businessName.trim()) {
      alert("Please enter the Business Name.");
      return false;
    }
    if (!form.businessNature.trim()) {
      alert("Please enter the General Nature of the Business.");
      return false;
    }
    if (!form.principalPlace.trim()) {
      alert("Please enter the Principal Place of the Business.");
      return false;
    }
    if (!form.commencementDate.trim()) {
      alert("Please enter the Date of Commencement.");
      return false;
    }
    if (!form.individualName.trim()) {
      alert("Please enter the Present Name of the Individual.");
      return false;
    }
    if (!form.nationality.trim()) {
      alert("Please enter the Nationality of the Individual.");
      return false;
    }
    if (!form.residence.trim()) {
      alert("Please enter the Usual Residence of the Individual.");
      return false;
    }
    if (!form.nic.trim()) {
      alert("Please enter the NIC number.");
      return false;
    }
    if (!form.contactNumber.trim()) {
      alert("Please enter the Contact Number.");
      return false;
    }
    if (!form.gnDivision) {
      alert("Please select the GN Division.");
      return false;
    }
    return true;
  }

  // =========================================================
  // VALIDATE PARTNERSHIP FORM
  // =========================================================

  function validatePartnershipForm() {
    if (!partnershipForm.businessName.trim()) {
      alert("Please enter the Business Name.");
      return false;
    }
    if (!partnershipForm.businessNature.trim()) {
      alert("Please enter the General Nature of the Business.");
      return false;
    }
    if (!partnershipForm.principalPlace.trim()) {
      alert("Please enter the Principal Place of the Business.");
      return false;
    }
    if (!partnershipForm.commencementDate.trim()) {
      alert("Please enter the Date of Commencement.");
      return false;
    }
    if (partnershipForm.partners.length === 0) {
      alert("Please add at least one partner.");
      return false;
    }

    for (let index = 0; index < partnershipForm.partners.length; index++) {
      const partner = partnershipForm.partners[index];
      if (!partner.individualName.trim()) {
        alert(`Please enter the Present Name of Partner ${index + 1}.`);
        return false;
      }
      if (!partner.nationality.trim()) {
        alert(`Please enter the Nationality of Partner ${index + 1}.`);
        return false;
      }
      if (!partner.residence.trim()) {
        alert(`Please enter the Usual Residence of Partner ${index + 1}.`);
        return false;
      }
    }

    if (!partnershipForm.contactNumber.trim()) {
      alert("Please enter the Contact Number.");
      return false;
    }
    if (!partnershipForm.gnDivision) {
      alert("Please select the GN Division.");
      return false;
    }
    return true;
  }

  // =========================================================
  // CREATE PAYLOAD
  // =========================================================

  function createPayload() {
    if (activeForm === "individual") {
      return {
        registrationType: "INDIVIDUAL",
        businessName: form.businessName,
        businessNature: form.businessNature,
        principalPlace: form.principalPlace,
        commencementDate: form.commencementDate,
        otherBusinessNames: form.otherBusinessNames,
        individualName: form.individualName,
        formerName: form.formerName,
        nationality: form.nationality,
        nationalityOrigin: form.nationalityOrigin,
        residence: form.residence,
        otherOccupation: form.otherOccupation,
        nic: form.nic,
        contactNumber: form.contactNumber,
        gnDivision: form.gnDivision,
        partners: [],
      };
    }

    return {
      registrationType: "PARTNERSHIP",
      businessName: partnershipForm.businessName,
      businessNature: partnershipForm.businessNature,
      principalPlace: partnershipForm.principalPlace,
      commencementDate: partnershipForm.commencementDate,
      otherBusinessNames: partnershipForm.otherBusinessNames,
      contactNumber: partnershipForm.contactNumber,
      gnDivision: partnershipForm.gnDivision,
      partners: partnershipForm.partners.map((partner) => ({
        individualName: partner.individualName,
        formerName: partner.formerName,
        nationality: partner.nationality,
        nationalityOrigin: partner.nationalityOrigin,
        residence: partner.residence,
        otherOccupation: partner.otherOccupation,
      })),
    };
  }

  // =========================================================
  // SAVE DRAFT
  //
  // NEW DRAFT    → POST  /api/registrations/draft
  // EXISTING     → PUT   /api/registrations/draft/:id   ← ✅ FIXED
  // =========================================================

  async function saveDraft() {
    try {
      setSaving(true);

      const payload = createPayload();
      const isExisting = Boolean(draftId); // capture BEFORE setState

      let response: Response;

      if (isExisting) {
        // ✅ FIXED: /draft/:id
        response = await fetch(`${API_URL}/draft/${draftId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      } else {
        response = await fetch(`${API_URL}/draft`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      }

      const result = await parseJsonSafe(response); // ✅ safe parse

      if (!response.ok) {
        throw new Error(result.message || "Unable to save draft.");
      }

      if (result.id) {
        setDraftId(String(result.id));
      }

      if (isExisting) {
        alert(
          activeForm === "individual"
            ? "Individual BNR draft updated successfully."
            : "Partnership BNR draft updated successfully."
        );
      } else {
        alert(
          activeForm === "individual"
            ? `Individual BNR draft saved successfully.\n\nDraft ID: ${result.id}`
            : `Partnership BNR draft saved successfully.\n\nDraft ID: ${result.id}`
        );
      }
    } catch (error) {
      console.error("Save Draft Error:", error);
      alert(
        error instanceof Error
          ? error.message
          : "Failed to save draft.\n\nPlease make sure the backend server is running."
      );
    } finally {
      setSaving(false);
    }
  }

  // =========================================================
  // SUBMIT REGISTRATION
  //
  // Step 1 — persist the form:
  //   Existing → PUT  /api/registrations/draft/:id
  //   New      → POST /api/registrations/draft
  //
  // Step 2 — submit & generate registration number:
  //   POST /api/registrations/:id/submit
  //
  // Step 3 — redirect to review page
  // =========================================================

  async function submitRegistration() {
    const isValid =
      activeForm === "individual"
        ? validateIndividualForm()
        : validatePartnershipForm();

    if (!isValid) return;

    try {
      setSaving(true);

      const payload = createPayload();
      let targetId = draftId;

      // =====================================================
      // STEP 1 — SAVE / UPDATE DRAFT
      // =====================================================

      if (draftId) {
        // ✅ FIXED: /draft/:id
        const updateRes = await fetch(`${API_URL}/draft/${draftId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const updateJson = await parseJsonSafe(updateRes);

        if (!updateRes.ok) {
          throw new Error(
            updateJson.message || "Unable to save registration for review."
          );
        }
      } else {
        const createRes = await fetch(`${API_URL}/draft`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const createJson = await parseJsonSafe(createRes);

        if (!createRes.ok) {
          throw new Error(
            createJson.message || "Unable to save registration for review."
          );
        }
        if (!createJson.id) {
          throw new Error(
            "Registration ID was not returned by the server."
          );
        }
        targetId = String(createJson.id);
        setDraftId(targetId);
      }

      if (!targetId) {
        throw new Error("Registration ID was not returned by the server.");
      }

      // =====================================================
      // STEP 2 — SUBMIT THE DRAFT (generates registration no.)
      // =====================================================

      const submitRes = await fetch(`${API_URL}/${targetId}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });
      const submitJson = await parseJsonSafe(submitRes);

      if (!submitRes.ok) {
        throw new Error(
          submitJson.message || "Unable to submit registration."
        );
      }

      // =====================================================
      // STEP 3 — GO TO REVIEW PAGE
      // =====================================================

      window.location.href = `/registration/review/${targetId}`;
    } catch (error) {
      console.error("Submit Registration Review Error:", error);
      alert(
        error instanceof Error
          ? error.message
          : "Unable to open the registration review."
      );
    } finally {
      setSaving(false);
    }
  }

  // =========================================================
  // LOADING SCREEN
  // =========================================================

  if (loadingDraft) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#F7F8F3",
          color: "#075B3A",
          fontFamily:
            '"Noto Sans Tamil", "Latha", "Segoe UI", Arial, sans-serif',
          fontSize: "18px",
          fontWeight: 600,
        }}
      >
        Loading draft...
      </div>
    );
  }

  // =========================================================
  // RETURN UI — UNCHANGED
  // =========================================================

  return (
    <div
      className="bnr-page"
      style={{
        backgroundColor: "#F7F8F3",
        color: "#173B2A",
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
      }}
    >
      {/* =====================================================
          GOVERNMENT HEADER
      ====================================================== */}

      <header
        className="bnr-header"
        style={{
          background:
            "linear-gradient(135deg, #075B3A 0%, #087447 55%, #06452E 100%)",
          borderBottom: "3px solid #C9A227",
          padding: "18px 25px",
        }}
      >
        <div
          className="bnr-header-inner"
          style={{
            maxWidth: "1200px",
            margin: "0 auto",
            display: "flex",
            alignItems: "center",
            gap: "22px",
          }}
        >
          <div
            className="bnr-government-logo"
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
              style={{ width: "72px", height: "72px", objectFit: "contain" }}
              onError={(event) => {
                event.currentTarget.style.display = "none";
              }}
            />
          </div>

          <div
            className="bnr-office-logo"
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
              alt="Manmunai West Divisional Secretariat"
              style={{
                width: "100%",
                height: "100%",
                objectFit: "contain",
                objectPosition: "center",
                borderRadius: "50%",
                display: "block",
                transform: "scale(2.1)",
              }}
              onError={(event) => {
                event.currentTarget.style.display = "none";
              }}
            />
          </div>

          <div className="bnr-header-text" style={{ flex: 1 }}>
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
        </div>
      </header>

      {/* =====================================================
          PAGE CONTENT
      ====================================================== */}

      <main
        className="bnr-container"
        style={{
          maxWidth: "1200px",
          width: "100%",
          margin: "0 auto",
          padding: "20px 20px 40px",
          flex: 1,
          boxSizing: "border-box",
        }}
      >
        {/* =================================================
            NAVIGATION TABS
        ================================================== */}

        <div
          className="bnr-tabs"
          style={{
            display: "flex",
            justifyContent: "center",
            alignItems: "stretch",
            gap: "12px",
            marginBottom: "18px",
          }}
        >
          <button
            type="button"
            onClick={() => changeActiveForm("individual")}
            style={{
              backgroundColor:
                activeForm === "individual" ? "#087447" : "#FFFFFF",
              color: activeForm === "individual" ? "#FFFFFF" : "#075B3A",
              border:
                activeForm === "individual"
                  ? "1px solid #087447"
                  : "1px solid #D8D8D8",
              borderRadius: "8px",
              minWidth: "260px",
              padding: "11px 22px",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              textAlign: "center",
              gap: "3px",
              boxShadow: "0 2px 6px rgba(0, 0, 0, 0.12)",
              cursor: "pointer",
              transition: "all 0.2s ease",
              textDecoration: "none",
            }}
          >
            <span style={{ fontWeight: 700, fontSize: "15px" }}>
              Individual BNR
            </span>
            <span style={{ fontWeight: 600, fontSize: "13px" }}>
              தனியார் வியாபாரப் பெயர் பதிவு
            </span>
          </button>

          <button
            type="button"
            onClick={() => changeActiveForm("partnership")}
            style={{
              backgroundColor:
                activeForm === "partnership" ? "#087447" : "#FFFFFF",
              color: activeForm === "partnership" ? "#FFFFFF" : "#075B3A",
              border:
                activeForm === "partnership"
                  ? "1px solid #087447"
                  : "1px solid #D8D8D8",
              borderRadius: "8px",
              minWidth: "260px",
              padding: "11px 22px",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              textAlign: "center",
              gap: "3px",
              boxShadow: "0 2px 6px rgba(0, 0, 0, 0.08)",
              cursor: "pointer",
              transition: "all 0.2s ease",
              textDecoration: "none",
            }}
          >
            <span style={{ fontWeight: 700, fontSize: "15px" }}>
              Partnership BNR
            </span>
            <span style={{ fontWeight: 600, fontSize: "13px" }}>
              கூட்டு வியாபார பெயர் பதிவு
            </span>
          </button>
        </div>

        {/* =================================================
            FORM CARD
        ================================================== */}

        <section
          className="bnr-form-wrapper"
          style={{
            backgroundColor: "#FFFFFF",
            border: "1px solid #E0E0E0",
            borderTop: "4px solid #C9A227",
            borderRadius: "10px",
            overflow: "hidden",
          }}
        >
          {/* =================================================
              INDIVIDUAL FORM
          ================================================== */}

          {activeForm === "individual" && (
            <>
              <div
                style={{
                  backgroundColor: "#FFFFFF",
                  padding: "18px 30px 12px",
                  textAlign: "center",
                }}
              >
                <h1
                  style={{
                    color: "#000000",
                    margin: "0 0 5px 0",
                    fontWeight: 700,
                    fontSize: "23px",
                  }}
                >
                  தனிப்பட்டவரின் வியாபார பதிவு செய்தல் விண்ணப்பம்
                </h1>
                <h2
                  style={{
                    color: "#000000",
                    margin: "0",
                    fontWeight: 700,
                    paddingBottom: "10px",
                    borderBottom: "2px solid #000000",
                    fontSize: "16px",
                  }}
                >
                  APPLICATION FOR BUSINESS REGISTRATION BY AN INDIVIDUAL
                </h2>
              </div>

              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  submitRegistration();
                }}
              >
                <div className="bnr-field">
                  <div className="question-label">
                    <span className="field-number">1.</span>
                    <div className="question-text">
                      <div className="label-tamil">வியாபாரப் பெயர்</div>
                      <div className="label-english">The Business Name</div>
                    </div>
                  </div>
                  <input
                    type="text"
                    value={form.businessName}
                    onChange={(event) =>
                      updateField("businessName", event.target.value)
                    }
                  />
                </div>

                <div className="bnr-field">
                  <div className="question-label">
                    <span className="field-number">2.</span>
                    <div className="question-text">
                      <div className="label-tamil">
                        வியாபாரத்தின் பொதுத் தன்மை
                      </div>
                      <div className="label-english">
                        The General Nature of the Business
                      </div>
                    </div>
                  </div>
                  <input
                    type="text"
                    value={form.businessNature}
                    onChange={(event) =>
                      updateField("businessNature", event.target.value)
                    }
                  />
                </div>

                <div className="bnr-field">
                  <div className="question-label">
                    <span className="field-number">3.</span>
                    <div className="question-text">
                      <div className="label-tamil">
                        வியாபாரம் நடாத்தப்படும் பிரதான இடம்
                      </div>
                      <div className="label-english">
                        The Principal Place of the Business
                      </div>
                    </div>
                  </div>
                  <input
                    type="text"
                    value={form.principalPlace}
                    onChange={(event) =>
                      updateField("principalPlace", event.target.value)
                    }
                  />
                </div>

                <div className="bnr-field">
                  <div className="question-label">
                    <span className="field-number">4.</span>
                    <div className="question-text">
                      <div className="label-tamil">
                        1918 ஆம் ஆண்டு நவம்பர் மாதம் 7ம் திகதிக்குப் பின் குறித்த
                        வியாபாரம் தொடங்கப்பட்டதாயின் அவ்வாறு தொடங்கப்பட்ட திகதி
                      </div>
                      <div className="label-english">
                        The Date of commencement of the Business, if the
                        Business was Commenced after November 7, 1918
                      </div>
                    </div>
                  </div>
                  <input
                    type="text"
                    placeholder="dd / mm / yyyy"
                    value={form.commencementDate}
                    onChange={(event) =>
                      updateField("commencementDate", event.target.value)
                    }
                  />
                </div>

                <div className="bnr-field">
                  <div className="question-label">
                    <span className="field-number">5.</span>
                    <div className="question-text">
                      <div className="label-tamil">
                        குறித்த வியாபாரத்திற்கு வேறு பெயர் அல்லது பெயர்கள்
                        உண்டானால் அவை
                      </div>
                      <div className="label-english">
                        Any Other Business Name or Names under which the
                        Business is Carried on
                      </div>
                    </div>
                  </div>
                  <input
                    type="text"
                    value={form.otherBusinessNames}
                    onChange={(event) =>
                      updateField("otherBusinessNames", event.target.value)
                    }
                  />
                </div>

                <div className="bnr-field">
                  <div className="question-label">
                    <span className="field-number">6.</span>
                    <div className="question-text">
                      <div className="label-tamil">
                        தனிப்பட்டவரின் தற்போதைய (முழுப்) பெயர்
                      </div>
                      <div className="label-english">
                        The Present Name (in full) of the Individual
                      </div>
                    </div>
                  </div>
                  <input
                    type="text"
                    value={form.individualName}
                    onChange={(event) =>
                      updateField("individualName", event.target.value)
                    }
                  />
                </div>

                <div className="bnr-field">
                  <div className="question-label">
                    <span className="field-number">7.</span>
                    <div className="question-text">
                      <div className="label-tamil">
                        தனிப்பட்டவரின் முந்திய பெயர் ஏதும் உண்டானால் அம் முழுப்
                        பெயர்
                      </div>
                      <div className="label-english">
                        Any former Name (in full) of the Individual
                      </div>
                    </div>
                  </div>
                  <input
                    type="text"
                    value={form.formerName}
                    onChange={(event) =>
                      updateField("formerName", event.target.value)
                    }
                  />
                </div>

                <div className="bnr-field">
                  <div className="question-label">
                    <span className="field-number">8.</span>
                    <div className="question-text">
                      <div className="label-tamil">
                        தனிப்பட்டவரின் சொந்த தேசம்
                      </div>
                      <div className="label-english">
                        The Nationality of the Individual
                      </div>
                    </div>
                  </div>
                  <input
                    type="text"
                    value={form.nationality}
                    onChange={(event) =>
                      updateField("nationality", event.target.value)
                    }
                  />
                </div>

                <div className="bnr-field">
                  <div className="question-label">
                    <span className="field-number">9.</span>
                    <div className="question-text">
                      <div className="label-tamil">
                        தனிப்பட்டவர் தற்போது கொண்டுள்ள சொந்த தேசம் வேறானால் பிறந்த
                        பொழுது கொண்டுள்ள சொந்த தேசம்
                      </div>
                      <div className="label-english">
                        The Nationality of Origin of the Individual, if not the
                        same as present Nationality
                      </div>
                    </div>
                  </div>
                  <input
                    type="text"
                    value={form.nationalityOrigin}
                    onChange={(event) =>
                      updateField("nationalityOrigin", event.target.value)
                    }
                  />
                </div>

                <div className="bnr-field">
                  <div className="question-label">
                    <span className="field-number">10.</span>
                    <div className="question-text">
                      <div className="label-tamil">
                        தனிப்பட்டவரின் வழக்கமான வசிப்பிடம்
                      </div>
                      <div className="label-english">
                        The Usual Residence of the Individual
                      </div>
                    </div>
                  </div>
                  <input
                    type="text"
                    value={form.residence}
                    onChange={(event) =>
                      updateField("residence", event.target.value)
                    }
                  />
                </div>

                <div className="bnr-field">
                  <div className="question-label">
                    <span className="field-number">11.</span>
                    <div className="question-text">
                      <div className="label-tamil">
                        தனிப்பட்டவருக்கு வேறு தொழில் (ஏதும் உண்டானால்) அது
                      </div>
                      <div className="label-english">
                        The other Business occupation (if any) of the Individual
                      </div>
                    </div>
                  </div>
                  <input
                    type="text"
                    value={form.otherOccupation}
                    onChange={(event) =>
                      updateField("otherOccupation", event.target.value)
                    }
                  />
                </div>

                <div
                  className="office-processing"
                  style={{
                    margin: "20px 30px",
                    padding: "16px",
                    backgroundColor: "#FFFFFF",
                    border: "1px solid #E0E0E0",
                    borderRadius: "10px",
                  }}
                >
                  <h6
                    style={{
                      color: "#000000",
                      marginTop: 0,
                      marginBottom: "10px",
                    }}
                  >
                    For office processing — please also provide:
                  </h6>

                  <div
                    className="office-grid"
                    style={{
                      display: "grid",
                      gridTemplateColumns: "1fr 1fr",
                      gap: "15px",
                    }}
                  >
                    <div className="office-field">
                      <label>
                        <span
                          style={{
                            display: "block",
                            marginTop: "2px",
                            fontWeight: 500,
                          }}
                        >
                          NATIONAL ID (NIC)
                        </span>
                      </label>
                      <input
                        type="text"
                        placeholder="NIC number"
                        value={form.nic}
                        onChange={(event) =>
                          updateField("nic", event.target.value)
                        }
                      />
                    </div>

                    <div className="office-field">
                      <label>
                        <span
                          style={{
                            display: "block",
                            marginTop: "2px",
                            fontWeight: 500,
                          }}
                        >
                          CONTACT NUMBER
                        </span>
                      </label>
                      <input
                        type="tel"
                        placeholder="07X XXX XXXX"
                        value={form.contactNumber}
                        onChange={(event) =>
                          updateField("contactNumber", event.target.value)
                        }
                      />
                    </div>

                    <div className="office-field">
                      <label>
                        <span
                          style={{
                            display: "block",
                            marginTop: "2px",
                            fontWeight: 500,
                          }}
                        >
                          GN DIVISION
                        </span>
                      </label>
                      <select
                        value={form.gnDivision}
                        onChange={(event) =>
                          updateField("gnDivision", event.target.value)
                        }
                      >
                        <option value="">Select GN Division</option>
                        <option value="ஆயித்தியமலை தெற்கு">ஆயித்தியமலை தெற்கு</option>
                        <option value="ஆயித்தியமலை வடக்கு">ஆயித்தியமலை வடக்கு</option>
                        <option value="இலுப்படிச்சேனை">இலுப்படிச்சேனை</option>
                        <option value="உன்னிச்சை">உன்னிச்சை</option>
                        <option value="கன்னங்குடா">கன்னங்குடா</option>
                        <option value="கரவெட்டி">கரவெட்டி</option>
                        <option value="கரையாக்கந்தீவு">கரையாக்கந்தீவு</option>
                        <option value="காஞ்சிரங்குடா">காஞ்சிரங்குடா</option>
                        <option value="குறிஞ்சாமுனை">குறிஞ்சாமுனை</option>
                        <option value="கொத்தியாபுலை">கொத்தியாபுலை</option>
                        <option value="நாவற்காடு">நாவற்காடு</option>
                        <option value="பாவற்கொடிச்சேனை">பாவற்கொடிச்சேனை</option>
                        <option value="புதுமண்டபத்தடி">புதுமண்டபத்தடி</option>
                        <option value="மகிழவட்டவான்">மகிழவட்டவான்</option>
                        <option value="மண்டபத்தடி">மண்டபத்தடி</option>
                        <option value="வவுணதீவு">வவுணதீவு</option>
                        <option value="விளாவெட்டுவான்">விளாவெட்டுவான்</option>
                        <option value="பன்சேனை">பன்சேனை</option>
                        <option value="காந்திநகர்">காந்திநகர்</option>
                        <option value="பருத்திச்சேனை">பருத்திச்சேனை</option>
                        <option value="ஈச்சந்தீவு">ஈச்சந்தீவு</option>
                        <option value="நரிப்புல்தோட்டம்">நரிப்புல்தோட்டம்</option>
                        <option value="நெடியமடு">நெடியமடு</option>
                        <option value="மண்கிக்கட்டு">மண்கிக்கட்டு</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div
                  className="documents-section"
                  style={{
                    margin: "10px 30px",
                    padding: "16px",
                    backgroundColor: "#FFFFFF",
                    border: "1px solid #E0E0E0",
                    borderRadius: "10px",
                  }}
                >
                  <p style={{ color: "#555555" }}>
                    SUPPORTING DOCUMENTS (NIC copy, lease / deed, photos — PDF
                    or images)
                  </p>

                  <div
                    className="upload-area"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <div className="upload-icon">⬆</div>
                    <strong>Click or drag files here</strong>
                    <span>PDF, JPG or PNG · up to 4 MB each</span>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png"
                      multiple
                      hidden
                      onChange={handleFileChange}
                    />
                  </div>

                  {files.length > 0 && (
                    <div className="selected-files">
                      {files.map((item) => (
                        <div key={item.id} className="selected-file">
                          <span>📄 {item.file.name}</span>
                          <button
                            type="button"
                            onClick={() => removeFile(item.id)}
                          >
                            Remove
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="bnr-submit-area">
                  <button
                    type="button"
                    onClick={saveDraft}
                    disabled={saving}
                    className="draft-button"
                  >
                    {saving
                      ? "Saving..."
                      : draftId
                      ? "Update Draft"
                      : "Save Draft"}
                  </button>

                  <button
                    type="submit"
                    disabled={saving}
                    className="submit-button"
                  >
                    {saving ? "Processing..." : "Submit Request"}
                  </button>
                </div>
              </form>
            </>
          )}

          {/* =================================================
              PARTNERSHIP FORM
          ================================================== */}

          {activeForm === "partnership" && (
            <>
              <div
                style={{
                  backgroundColor: "#FFFFFF",
                  padding: "18px 30px 12px",
                  textAlign: "center",
                }}
              >
                <h1
                  style={{
                    color: "#000000",
                    margin: "0 0 5px 0",
                    fontWeight: 700,
                    fontSize: "23px",
                  }}
                >
                  கூட்டு வியாபார பதிவு செய்தல் விண்ணப்பம்
                </h1>
                <h2
                  style={{
                    color: "#000000",
                    margin: "0",
                    fontWeight: 700,
                    paddingBottom: "10px",
                    borderBottom: "2px solid #000000",
                    fontSize: "16px",
                  }}
                >
                  APPLICATION FOR PARTNERSHIP BUSINESS REGISTRATION
                </h2>
              </div>

              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  submitRegistration();
                }}
              >
                <div className="bnr-field">
                  <div className="question-label">
                    <span className="field-number">1.</span>
                    <div className="question-text">
                      <div className="label-tamil">வியாபாரப் பெயர்</div>
                      <div className="label-english">The Business Name</div>
                    </div>
                  </div>
                  <input
                    type="text"
                    value={partnershipForm.businessName}
                    onChange={(event) =>
                      updatePartnershipField("businessName", event.target.value)
                    }
                  />
                </div>

                <div className="bnr-field">
                  <div className="question-label">
                    <span className="field-number">2.</span>
                    <div className="question-text">
                      <div className="label-tamil">
                        வியாபாரத்தின் பொதுத் தன்மை
                      </div>
                      <div className="label-english">
                        The General Nature of the Business
                      </div>
                    </div>
                  </div>
                  <input
                    type="text"
                    value={partnershipForm.businessNature}
                    onChange={(event) =>
                      updatePartnershipField(
                        "businessNature",
                        event.target.value
                      )
                    }
                  />
                </div>

                <div className="bnr-field">
                  <div className="question-label">
                    <span className="field-number">3.</span>
                    <div className="question-text">
                      <div className="label-tamil">
                        வியாபாரம் நடாத்தப்படும் பிரதான இடம்
                      </div>
                      <div className="label-english">
                        The Principal Place of the Business
                      </div>
                    </div>
                  </div>
                  <input
                    type="text"
                    value={partnershipForm.principalPlace}
                    onChange={(event) =>
                      updatePartnershipField(
                        "principalPlace",
                        event.target.value
                      )
                    }
                  />
                </div>

                <div className="bnr-field">
                  <div className="question-label">
                    <span className="field-number">4.</span>
                    <div className="question-text">
                      <div className="label-tamil">
                        1918 ஆம் ஆண்டு நவம்பர் 7ம் திகதிக்குப் பின்
                        தொடங்கப்பட்டாயின் அத் திகதி
                      </div>
                      <div className="label-english">
                        The Date of Commencement of the Business, if commenced
                        after November 7, 1918
                      </div>
                    </div>
                  </div>
                  <input
                    type="text"
                    placeholder="dd / mm / yyyy"
                    value={partnershipForm.commencementDate}
                    onChange={(event) =>
                      updatePartnershipField(
                        "commencementDate",
                        event.target.value
                      )
                    }
                  />
                </div>

                <div className="bnr-field">
                  <div className="question-label">
                    <span className="field-number">5.</span>
                    <div className="question-text">
                      <div className="label-tamil">
                        குறித்த வியாபாரத்திற்கு வேறு பெயர் அல்லது பெயர்கள்
                        உண்டானால் அவை
                      </div>
                      <div className="label-english">
                        Any other Business Name or Names under which the
                        Business is carried on
                      </div>
                    </div>
                  </div>
                  <input
                    type="text"
                    value={partnershipForm.otherBusinessNames}
                    onChange={(event) =>
                      updatePartnershipField(
                        "otherBusinessNames",
                        event.target.value
                      )
                    }
                  />
                </div>

                <div className="partners-heading">
                  <center>
                    <h3>Partners of the Partnership</h3>
                    <p>
                      Add details for each individual partner in the firm
                      (fields 6-11 for every partner).
                    </p>
                  </center>
                </div>

                {partnershipForm.partners.map((partner, partnerIndex) => (
                  <div key={partner.id} className="partner-card">
                    <div className="partner-header">
                      <strong>
                        <center>Partner {partnerIndex + 1}</center>
                      </strong>

                      {partnershipForm.partners.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removePartner(partner.id)}
                          className="remove-partner-button"
                        >
                          Remove Partner
                        </button>
                      )}
                    </div>

                    <div className="bnr-field">
                      <div className="question-label">
                        <span className="field-number">6.</span>
                        <div className="question-text">
                          <div className="label-tamil">
                            தனிப்பட்டவரின் தற்போதைய (முழுப்) பெயர்
                          </div>
                          <div className="label-english">
                            Present Name (in full)
                          </div>
                        </div>
                      </div>
                      <input
                        type="text"
                        value={partner.individualName}
                        onChange={(event) =>
                          updatePartnerField(
                            partner.id,
                            "individualName",
                            event.target.value
                          )
                        }
                      />
                    </div>

                    <div className="bnr-field">
                      <div className="question-label">
                        <span className="field-number">7.</span>
                        <div className="question-text">
                          <div className="label-tamil">
                            முந்திய பெயர் ஏதும் உண்டானால்
                          </div>
                          <div className="label-english">
                            Any former Name (in full)
                          </div>
                        </div>
                      </div>
                      <input
                        type="text"
                        value={partner.formerName}
                        onChange={(event) =>
                          updatePartnerField(
                            partner.id,
                            "formerName",
                            event.target.value
                          )
                        }
                      />
                    </div>

                    <div className="bnr-field">
                      <div className="question-label">
                        <span className="field-number">8.</span>
                        <div className="question-text">
                          <div className="label-tamil">சொந்த தேசம்</div>
                          <div className="label-english">Nationality</div>
                        </div>
                      </div>
                      <input
                        type="text"
                        value={partner.nationality}
                        onChange={(event) =>
                          updatePartnerField(
                            partner.id,
                            "nationality",
                            event.target.value
                          )
                        }
                      />
                    </div>

                    <div className="bnr-field">
                      <div className="question-label">
                        <span className="field-number">9.</span>
                        <div className="question-text">
                          <div className="label-tamil">
                            பிறந்த சொந்த தேசம் (வேறானால்)
                          </div>
                          <div className="label-english">
                            Nationality of Origin (If Different)
                          </div>
                        </div>
                      </div>
                      <input
                        type="text"
                        value={partner.nationalityOrigin}
                        onChange={(event) =>
                          updatePartnerField(
                            partner.id,
                            "nationalityOrigin",
                            event.target.value
                          )
                        }
                      />
                    </div>

                    <div className="bnr-field">
                      <div className="question-label">
                        <span className="field-number">10.</span>
                        <div className="question-text">
                          <div className="label-tamil">
                            வழக்கமான வசிப்பிடம்
                          </div>
                          <div className="label-english">
                            The Usual Residence
                          </div>
                        </div>
                      </div>
                      <input
                        type="text"
                        value={partner.residence}
                        onChange={(event) =>
                          updatePartnerField(
                            partner.id,
                            "residence",
                            event.target.value
                          )
                        }
                      />
                    </div>

                    <div className="bnr-field">
                      <div className="question-label">
                        <span className="field-number">11.</span>
                        <div className="question-text">
                          <div className="label-tamil">
                            வேறு தொழில் (ஏதும் உண்டானால்)
                          </div>
                          <div className="label-english">
                            Other Business occupation (if any)
                          </div>
                        </div>
                      </div>
                      <input
                        type="text"
                        value={partner.otherOccupation}
                        onChange={(event) =>
                          updatePartnerField(
                            partner.id,
                            "otherOccupation",
                            event.target.value
                          )
                        }
                      />
                    </div>
                  </div>
                ))}

                <div
                  className="add-partner-area"
                  style={{
                    display: "flex",
                    justifyContent: "flex-start",
                    margin: "10px 30px 30px",
                  }}
                >
                  <button
                    type="button"
                    onClick={addPartner}
                    className="add-partner-button"
                  >
                    + Add Partner
                  </button>
                </div>

                <div
                  className="office-processing"
                  style={{
                    margin: "20px 30px",
                    padding: "16px",
                    backgroundColor: "#FFFFFF",
                    border: "1px solid #E0E0E0",
                    borderRadius: "10px",
                  }}
                >
                  <h6
                    style={{
                      color: "#000000",
                      marginTop: 0,
                      marginBottom: "10px",
                    }}
                  >
                    For office processing — please also provide:
                  </h6>

                  <div
                    className="office-grid"
                    style={{
                      display: "grid",
                      gridTemplateColumns: "1fr 1fr",
                      gap: "15px",
                    }}
                  >
                    <div className="office-field">
                      <label>
                        <span
                          style={{
                            display: "block",
                            marginTop: "2px",
                            fontWeight: 500,
                          }}
                        >
                          CONTACT NUMBER
                        </span>
                      </label>
                      <input
                        type="tel"
                        placeholder="07X XXX XXXX"
                        value={partnershipForm.contactNumber}
                        onChange={(event) =>
                          updatePartnershipField(
                            "contactNumber",
                            event.target.value
                          )
                        }
                      />
                    </div>

                    <div className="office-field">
                      <label>
                        <span
                          style={{
                            display: "block",
                            marginTop: "2px",
                            fontWeight: 500,
                          }}
                        >
                          GN DIVISION
                        </span>
                      </label>
                      <select
                        value={partnershipForm.gnDivision}
                        onChange={(event) =>
                          updatePartnershipField(
                            "gnDivision",
                            event.target.value
                          )
                        }
                      >
                        <option value="">Select GN Division</option>
                        <option value="Vavunathivu">Vavunathivu</option>
                        <option value="Kokkaddicholai">Kokkaddicholai</option>
                        <option value="Puthukudiyiruppu">Puthukudiyiruppu</option>
                        <option value="Mahiladithivu">Mahiladithivu</option>
                        <option value="Katchikodithivu">Katchikodithivu</option>
                        <option value="Panichankerni">Panichankerni</option>
                        <option value="Kandiah Puram">Kandiah Puram</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div
                  className="documents-section"
                  style={{
                    margin: "10px 30px",
                    padding: "16px",
                    backgroundColor: "#FFFFFF",
                    border: "1px solid #E0E0E0",
                    borderRadius: "10px",
                  }}
                >
                  <p style={{ color: "#555555" }}>
                    SUPPORTING DOCUMENTS (NIC copies of partners, partnership
                    agreement, photos — PDF or images)
                  </p>

                  <div
                    className="upload-area"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <div className="upload-icon">⬆</div>
                    <strong>Click or drag files here</strong>
                    <span>PDF, JPG or PNG · up to 4 MB each</span>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png"
                      multiple
                      hidden
                      onChange={handleFileChange}
                    />
                  </div>

                  {files.length > 0 && (
                    <div className="selected-files">
                      {files.map((item) => (
                        <div key={item.id} className="selected-file">
                          <span>📄 {item.file.name}</span>
                          <button
                            type="button"
                            onClick={() => removeFile(item.id)}
                          >
                            Remove
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="bnr-submit-area">
                  <button
                    type="button"
                    onClick={saveDraft}
                    disabled={saving}
                    className="draft-button"
                  >
                    {saving
                      ? "Saving..."
                      : draftId
                      ? "Update Draft"
                      : "Save Draft"}
                  </button>

                  <button
                    type="submit"
                    disabled={saving}
                    className="submit-button"
                  >
                    {saving
                      ? "Processing..."
                      : "Submit Partnership Registration"}
                  </button>
                </div>
              </form>
            </>
          )}
        </section>
      </main>

      {/* =====================================================
          FOOTER
      ====================================================== */}

      <footer
        style={{
          background: "linear-gradient(135deg, #075B3A, #06452E)",
          borderTop: "3px solid #C9A227",
          color: "#FFFFFF",
          textAlign: "center",
          padding: "22px 20px",
          width: "100%",
          boxSizing: "border-box",
          flexShrink: 0,
        }}
      >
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

        <div
          style={{
            fontSize: "15px",
            fontWeight: 700,
            marginBottom: "5px",
          }}
        >
          Divisional Secretariat - Manmunai West
        </div>

        <div style={{ fontSize: "12px", marginBottom: "4px" }}>
          Developed by{" "}
          <span style={{ color: "#D4AF37", fontWeight: 700 }}>ICT Unit</span>
        </div>

        <div style={{ fontSize: "11px", opacity: 0.9 }}>
          © Divisional Secretariat Manmunai West
        </div>
      </footer>

      {/* =====================================================
          PAGE CSS — UNCHANGED
      ====================================================== */}

      <style>{`
        * { box-sizing: border-box; }

        .bnr-page {
          font-family:
            "Noto Sans Tamil",
            "Latha",
            "Segoe UI",
            Arial,
            sans-serif;
        }

        .bnr-tabs button {
          outline: none;
          text-decoration: none;
        }

        .bnr-tabs button:hover {
          transform: translateY(-1px);
        }

        .bnr-tabs button:focus {
          outline: none;
          box-shadow: 0 0 0 3px rgba(8, 116, 71, 0.15);
        }

        .bnr-field {
          display: grid;
          grid-template-columns:
            minmax(400px, 1fr)
            minmax(350px, 1fr);
          gap: 25px;
          align-items: center;
          min-height: 78px;
          width: calc(100% - 60px);
          margin: 0 30px;
          padding: 10px 0;
          border-bottom: 1px solid #B8B8B8;
        }

        .question-label {
          display: grid;
          grid-template-columns: 34px 1fr;
          column-gap: 7px;
          align-items: start;
          min-width: 0;
        }

        .field-number {
          color: #173B2A;
          font-size: 16px;
          font-weight: 700;
          line-height: 1.35;
          text-align: left;
        }

        .question-text { min-width: 0; }

        .label-tamil {
          color: #202020;
          font-size: 15px;
          font-weight: 500;
          line-height: 1.3;
          margin: 0;
          padding: 0;
        }

        .label-english {
          color: #686868;
          font-size: 12.5px;
          font-weight: 500;
          line-height: 1.2;
          margin: 1px 0 0 0;
          padding: 0;
        }

        .bnr-field input,
        .office-field input,
        .office-field select {
          width: 100%;
          height: 44px;
          padding: 0 12px;
          background: #F7F5EF;
          border: 1px solid #D7D4CB;
          border-radius: 6px;
          color: #222222;
          font-size: 14px;
          outline: none;
          transition:
            border-color 0.2s ease,
            box-shadow 0.2s ease,
            background-color 0.2s ease;
        }

        .bnr-field input:focus,
        .office-field input:focus,
        .office-field select:focus {
          background: #FFFFFF;
          border-color: #087447;
          box-shadow: 0 0 0 3px rgba(8, 116, 71, 0.10);
        }

        .bnr-field input::placeholder,
        .office-field input::placeholder {
          color: #888888;
        }

        .office-field {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        .office-field label { color: #222222; }
        .office-field select { cursor: pointer; }

        .partners-heading {
          padding: 18px 30px 12px;
          background: #F7F8F3;
          border-bottom: 1px solid #D8D8D8;
          text-align: left;
        }

        .partners-heading h3 {
          margin: 0 0 4px 0;
          color: #075B3A;
          font-size: 18px;
          font-weight: 700;
        }

        .partners-heading p {
          margin: 0;
          color: #666666;
          font-size: 13px;
        }

        .partner-card {
          margin: 22px 30px 28px;
          padding: 0 24px 24px;
          background: #FFFFFF;
          border-top: 1px solid #E2E2E2;
          border-right: 1px solid #E2E2E2;
          border-bottom: 1px solid #E2E2E2;
          border-left: 4px solid #C9A227;
          border-radius: 12px;
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
          box-sizing: border-box;
        }

        .partner-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 10px 30px;
          border-bottom: 1px solid #D8D8D8;
        }

        .partner-header strong {
          color: #075B3A;
          font-size: 16px;
        }

        .remove-partner-button {
          border: 1px solid #B3261E;
          background: #FFFFFF;
          color: #B3261E;
          border-radius: 6px;
          padding: 6px 12px;
          cursor: pointer;
          font-weight: 600;
        }

        .remove-partner-button:hover { background: #FFF3F2; }

        .add-partner-area {
          display: flex;
          justify-content: center;
          padding: 18px 30px;
        }

        .add-partner-button {
          background: #FFFFFF;
          color: #075B3A;
          border: 2px solid #087447;
          border-radius: 7px;
          padding: 10px 25px;
          font-weight: 700;
          cursor: pointer;
          font-size: 14px;
        }

        .add-partner-button:hover { background: #F2F8F4; }

        .upload-area {
          border: 2px dashed #C9A227;
          background: #F8FAF6;
          padding: 25px;
          border-radius: 8px;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          gap: 6px;
        }

        .upload-area:hover { background: #F1F7F2; }

        .upload-icon {
          color: #087447;
          font-size: 28px;
        }

        .upload-area strong { color: #075B3A; }
        .upload-area span { color: #666666; font-size: 13px; }

        .selected-files {
          margin-top: 15px;
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .selected-file {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 10px 12px;
          background: #F5F5F5;
          border-radius: 6px;
        }

        .selected-file button {
          border: none;
          background: transparent;
          color: #B3261E;
          cursor: pointer;
          font-weight: 600;
        }

        .bnr-submit-area {
          display: flex;
          justify-content: flex-end;
          gap: 12px;
          padding: 18px 30px;
          background: #F7F8F3;
          border-top: 1px solid #E0E0E0;
        }

        .draft-button {
          background: #FFFFFF;
          color: #075B3A;
          border: 2px solid #C9A227;
          border-radius: 7px;
          padding: 11px 22px;
          font-weight: 700;
          cursor: pointer;
        }

        .draft-button:hover { background: #FFFDF5; }

        .submit-button {
          background: #087447;
          color: #FFFFFF;
          border: 2px solid #C9A227;
          border-radius: 7px;
          padding: 11px 25px;
          font-weight: 700;
          cursor: pointer;
        }

        .submit-button:hover { background: #075B3A; }

        .draft-button:disabled,
        .submit-button:disabled {
          cursor: not-allowed;
          opacity: 0.65;
        }

        @media (max-width: 850px) {
          .bnr-header-inner { flex-wrap: wrap; }

          .bnr-field {
            grid-template-columns: 1fr;
            gap: 10px;
            padding: 10px 20px;
            min-height: auto;
          }

          .office-grid { grid-template-columns: 1fr !important; }
          .bnr-tabs { flex-direction: column; }
          .bnr-tabs button { width: 100%; }
          .partner-header { padding: 10px 20px; }
        }

        @media (max-width: 600px) {
          .bnr-container { padding: 12px 10px 25px !important; }
          .bnr-header { padding: 12px !important; }

          .bnr-header-inner {
            flex-direction: column;
            text-align: center;
          }

          .bnr-government-logo,
          .bnr-office-logo {
            width: 70px !important;
            height: 70px !important;
          }

          .bnr-field { padding: 10px 16px; }

          .question-label {
            grid-template-columns: 30px 1fr;
            column-gap: 6px;
          }

          .label-tamil { font-size: 14px; }
          .label-english { font-size: 12px; }

          .bnr-field input,
          .office-field input,
          .office-field select { height: 42px; }

          .bnr-submit-area { flex-direction: column; }
          .bnr-submit-area button { width: 100%; }
          .partners-heading { padding: 15px 16px 10px; }
          .partner-header { padding: 10px 16px; }

          .selected-file {
            flex-direction: column;
            align-items: flex-start;
            gap: 8px;
          }
        }
      `}</style>
    </div>
  );
}