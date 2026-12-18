
import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabase";

// =====================================================
// DOCUMENT TYPE
// =====================================================

interface RequiredDocument {
    id: string;
    tamil: string;
    english: string;
}

// =====================================================
// REQUIRED DOCUMENTS
// =====================================================

const REQUIRED_DOCUMENTS: RequiredDocument[] = [
    {
        id: "request_letter",
        tamil: "கிராம உத்தியோகத்தரால் உறுதிப்படுத்தப்பட்ட கோரிக்கை கடிதம்.",
        english: "Request letter certified by the Grama Niladhari.",
    },
    {
        id: "application_form",
        tamil: "சரியாக பூரணப்படுத்தப்பட்ட விண்ணப்பப் படிவம் (Companies B19).",
        english: "Duly completed application form (Companies B19).",
    },
    {
        id: "nic_copy",
        tamil: "வியாபார உரிமையாளரின் தேசிய அடையாள அட்டையின் உறுதிப்படுத்தப்பட்ட பிரதி.",
        english: "Certified copy of the business owner's National Identity Card.",
    },
    {
        id: "land_deed",
        tamil: "வியாபார நிறுவனம் அமைந்துள்ள காணியின் உறுதிப்படுத்தப்பட்ட உறுதியின் போட்டோப் பிரதி.",
        english: "Certified photocopy of the deed of the land where the business is located.",
    },
    {
        id: "lease_agreement",
        tamil: "குத்தகை / வாடகை அடிப்படையில் பெற்றதாயின் சட்டரீதியான குத்தகை உடன்படிக்கை / வாடகை ஒப்பந்தத்தின் உறுதிப்படுத்தப்பட்ட பிரதி.",
        english: "Certified copy of the legal lease or rental agreement, if the premises are rented or leased.",
    },
    {
        id: "local_authority_license",
        tamil: "உள்ளூராட்சி சபையிடமிருந்து பெற்ற வருடாந்த அனுமதிப்பத்திரம்.",
        english: "Annual licence obtained from the Local Authority.",
    },
    {
        id: "department_approval",
        tamil: "விசேட வியாபார முயற்சியாயின் தொடர்புடைய திணைக்கள அனுமதி.",
        english: "Relevant departmental approval for special business activities, if applicable.",
    },
    {
        id: "registration_fee",
        tamil: "அனுமதிக்கப்பட்ட வியாபார பதிவுக் கட்டணம்.",
        english: "Prescribed business registration fee.",
    },
];

// =====================================================
// MOBILE NUMBER VALIDATION
// =====================================================

const normalizeMobileNumber = (value: string): string | null => {
    const digits = value.replace(/\D/g, "");

    // Example: 0771234567
    if (/^07\d{8}$/.test(digits)) {
        return "+94" + digits.substring(1);
    }

    // Example: 94771234567
    if (/^947\d{8}$/.test(digits)) {
        return "+" + digits;
    }

    return null;
};

// =====================================================
// MAIN COMPONENT
// =====================================================

const DocumentChecklist: React.FC = () => {
    const navigate = useNavigate();

    // Selected missing documents
    const [missingDocumentIds, setMissingDocumentIds] =
        useState<string[]>([]);

    // Applicant mobile number
    const [mobileNumber, setMobileNumber] = useState("");

    // Status
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [loading, setLoading] = useState(false);
    const [copied, setCopied] = useState(false);

    // SMS gateway is not purchased/configured yet.
    // Enable only after the Mobitel Edge Function is configured and tested.
    const MOBITEL_SMS_ENABLED = false;

    // =================================================
    // SELECT / DESELECT MISSING DOCUMENTS
    // =================================================

    const handleDocumentChange = (documentId: string) => {
        setMissingDocumentIds((previous) => {
            if (previous.includes(documentId)) {
                return previous.filter((id) => id !== documentId);
            }

            return [...previous, documentId];
        });

        setError("");
        setSuccess("");
        setCopied(false);
    };

    // =================================================
    // SELECT ALL / CLEAR ALL
    // =================================================

    const handleSelectAll = () => {
        setMissingDocumentIds(
            REQUIRED_DOCUMENTS.map((document) => document.id)
        );

        setError("");
        setSuccess("");
    };

    const handleClearAll = () => {
        setMissingDocumentIds([]);
        setError("");
        setSuccess("");
    };

    // =================================================
    // SELECTED DOCUMENTS
    // =================================================

    const selectedMissingDocuments = useMemo(
        () =>
            REQUIRED_DOCUMENTS.filter((document) =>
                missingDocumentIds.includes(document.id)
            ),
        [missingDocumentIds]
    );

    // =================================================
    // BILINGUAL SMS MESSAGE
    // =================================================

    const smsMessage = useMemo(() => {
        if (selectedMissingDocuments.length === 0) {
            return "";
        }

        const tamilList = selectedMissingDocuments
            .map(
                (document, index) =>
                    `${index + 1}. ${document.tamil}`
            )
            .join("\n");

        const englishList = selectedMissingDocuments
            .map(
                (document, index) =>
                    `${index + 1}. ${document.english}`
            )
            .join("\n");

        return (
            `மதிப்பிற்குரிய விண்ணப்பதாரருக்கு,\n\n` +
            `உங்கள் வியாபாரப் பெயர் பதிவுக்கான விண்ணப்பத்திற்கு பின்வரும் ஆவணங்கள் சமர்ப்பிக்கப்பட வேண்டியுள்ளது:\n\n` +
            `${tamilList}\n\n` +
            `எனவே, மேற்குறிப்பிட்ட ஆவணங்களை மண்முனை மேற்கு பிரதேச செயலகத்தின் நிர்வாகக் கிளையில் (Admin Branch) சமர்ப்பிக்கவும்.\n\n` +
            `------------------------------\n\n` +
            `Dear Applicant,\n\n` +
            `The following documents are required for your Business Name Registration application:\n\n` +
            `${englishList}\n\n` +
            `Please submit the above documents to the Admin Branch, Manmunai West Divisional Secretariat.\n\n` +
            `Thank you.`
        );
    }, [selectedMissingDocuments]);

    // =================================================
    // COPY SMS
    // =================================================

    const handleCopySMS = async () => {
        if (!smsMessage) {
            setError("Please select at least one missing document.");
            return;
        }

        const normalizedMobile = normalizeMobileNumber(mobileNumber);

        if (!normalizedMobile) {
            setError(
                "Please enter a valid Sri Lankan mobile number. Example: 0771234567."
            );
            return;
        }

        try {
            await navigator.clipboard.writeText(smsMessage);

            setCopied(true);
            setSuccess("Bilingual SMS message copied successfully.");
            setError("");
        } catch (err) {
            console.error(err);
            setError("Unable to copy SMS message.");
        }
    };

    // =================================================
    // SEND SMS THROUGH MOBITEL
    // =================================================

    const handleSendSMS = async () => {
        setError("");
        setSuccess("");

        const normalizedMobile = normalizeMobileNumber(mobileNumber);

        if (!normalizedMobile) {
            setError(
                "Please enter a valid Sri Lankan mobile number. Example: 0771234567."
            );
            return;
        }

        if (missingDocumentIds.length === 0) {
            setError("Please select the missing documents.");
            return;
        }

        if (!MOBITEL_SMS_ENABLED) {
            setError(
                "Mobitel SMS gateway is not configured yet. Please use Copy SMS Message until the office purchases and configures the service."
            );
            return;
        }

        try {
            setLoading(true);

            // This Edge Function must be implemented after
            // receiving the official Mobitel API documentation.

            const { data, error: functionError } =
                await supabase.functions.invoke("send-mobitel-sms", {
                    body: {
                        mobile_number: normalizedMobile,
                        message: smsMessage,
                        missing_documents: missingDocumentIds,
                    },
                });

            if (functionError) {
                throw functionError;
            }

            if (!data || data.success !== true) {
                throw new Error(
                    data?.message || "SMS sending was not confirmed."
                );
            }

            setSuccess("SMS request successfully processed.");
            setError("");
        } catch (err) {
            console.error("SMS sending error:", err);

            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to send SMS."
            );
        } finally {
            setLoading(false);
        }
    };

    // =================================================
    // STYLES
    // =================================================

    const primaryButton: React.CSSProperties = {
        backgroundColor: "#713247",
        color: "#ffffff",
        border: "none",
        borderRadius: "6px",
        padding: "12px 22px",
        fontSize: "14px",
        fontWeight: 700,
        cursor: "pointer",
    };

    const secondaryButton: React.CSSProperties = {
        backgroundColor: "#ffffff",
        color: "#713247",
        border: "1px solid #713247",
        borderRadius: "6px",
        padding: "10px 18px",
        fontSize: "13px",
        fontWeight: 700,
        cursor: "pointer",
    };

    // =================================================
    // PAGE DESIGN
    // =================================================

    return (
        <div
            style={{
                minHeight: "100vh",
                backgroundColor: "#F2E8EC",
                padding: "25px 15px",
                fontFamily: "Arial, Helvetica, sans-serif",
                boxSizing: "border-box",
            }}
        >
            <div
                style={{
                    maxWidth: "1000px",
                    margin: "0 auto",
                }}
            >
                {/* HEADER */}

                <div
                    style={{
                        backgroundColor: "#713247",
                        color: "#ffffff",
                        padding: "25px",
                        borderRadius: "10px 10px 0 0",
                        borderBottom: "4px solid #C9A227",
                    }}
                >
                    <button
                        onClick={() => navigate("/dashboard")}
                        style={{
                            backgroundColor: "#ffffff",
                            color: "#713247",
                            border: "none",
                            borderRadius: "5px",
                            padding: "9px 15px",
                            cursor: "pointer",
                            fontWeight: 700,
                            marginBottom: "15px",
                        }}
                    >
                        ← Back to Dashboard
                    </button>

                    <h1
                        style={{
                            margin: "5px 0",
                            fontSize: "25px",
                        }}
                    >
                        ஆவண சரிபார்ப்பு மற்றும் குறுஞ்செய்தி அறிவித்தல்
                    </h1>

                    <h2
                        style={{
                            margin: "8px 0",
                            fontSize: "19px",
                            fontWeight: 500,
                        }}
                    >
                        Document Checklist & SMS Notification
                    </h2>

                    <p style={{ marginBottom: 0, color: "#F4DDE5" }}>
                        Manmunai West Divisional Secretariat – Admin Branch
                    </p>
                </div>

                {/* CONTENT */}

                <div
                    style={{
                        backgroundColor: "#ffffff",
                        padding: "25px",
                        borderRadius: "0 0 10px 10px",
                    }}
                >
                    {/* ERROR */}

                    {error && (
                        <div
                            style={{
                                backgroundColor: "#FCE8E6",
                                color: "#A12622",
                                padding: "13px",
                                borderRadius: "6px",
                                marginBottom: "18px",
                                lineHeight: 1.5,
                            }}
                        >
                            {error}
                        </div>
                    )}

                    {/* SUCCESS */}

                    {success && (
                        <div
                            style={{
                                backgroundColor: "#E4F4E8",
                                color: "#236B35",
                                padding: "13px",
                                borderRadius: "6px",
                                marginBottom: "18px",
                            }}
                        >
                            {success}
                        </div>
                    )}

                    {/* DOCUMENT CHECKLIST */}

                    <div
                        style={{
                            border: "1px solid #e5e5e5",
                            borderRadius: "8px",
                            padding: "20px",
                        }}
                    >
                        <h2
                            style={{
                                color: "#713247",
                                marginTop: 0,
                            }}
                        >
                            1. தேவையான ஆவணங்கள்
                        </h2>

                        <h3
                            style={{
                                color: "#555555",
                                fontSize: "17px",
                                marginTop: 0,
                            }}
                        >
                            Required Documents Checklist
                        </h3>

                        <p style={{ color: "#666666", lineHeight: 1.6 }}>
                            கீழே உள்ள பெட்டிகளில் சமர்ப்பிக்கப்படாத ஆவணங்களைத்
                            தெரிவுசெய்க.
                            <br />
                            Select the documents that have NOT been submitted.
                        </p>

                        {/* SELECT ALL / CLEAR ALL */}

                        <div
                            style={{
                                display: "flex",
                                gap: "10px",
                                flexWrap: "wrap",
                                marginBottom: "18px",
                            }}
                        >
                            <button
                                onClick={handleSelectAll}
                                style={secondaryButton}
                            >
                                Select All Missing
                            </button>

                            <button
                                onClick={handleClearAll}
                                style={secondaryButton}
                            >
                                Clear Selection
                            </button>
                        </div>

                        {/* CHECKBOXES */}

                        {REQUIRED_DOCUMENTS.map((document, index) => {
                            const checked = missingDocumentIds.includes(
                                document.id
                            );

                            return (
                                <label
                                    key={document.id}
                                    style={{
                                        display: "flex",
                                        alignItems: "flex-start",
                                        gap: "13px",
                                        padding: "15px",
                                        marginBottom: "10px",
                                        borderRadius: "7px",
                                        border: checked
                                            ? "1px solid #C65B5B"
                                            : "1px solid #e2e2e2",
                                        backgroundColor: checked
                                            ? "#FFF0F0"
                                            : "#FAFAFA",
                                        cursor: "pointer",
                                    }}
                                >
                                    <input
                                        type="checkbox"
                                        checked={checked}
                                        onChange={() =>
                                            handleDocumentChange(document.id)
                                        }
                                        style={{
                                            width: "19px",
                                            height: "19px",
                                            marginTop: "3px",
                                            accentColor: "#A12622",
                                            flexShrink: 0,
                                        }}
                                    />

                                    <div>
                                        <strong
                                            style={{
                                                color: "#713247",
                                                display: "block",
                                                lineHeight: 1.6,
                                            }}
                                        >
                                            {index + 1}. {document.tamil}
                                        </strong>

                                        <span
                                            style={{
                                                display: "block",
                                                color: "#555555",
                                                fontSize: "14px",
                                                lineHeight: 1.6,
                                                marginTop: "5px",
                                            }}
                                        >
                                            {document.english}
                                        </span>

                                        <span
                                            style={{
                                                display: "inline-block",
                                                marginTop: "7px",
                                                fontSize: "12px",
                                                fontWeight: 700,
                                                color: checked
                                                    ? "#A12622"
                                                    : "#236B35",
                                            }}
                                        >
                                            {checked
                                                ? "MISSING / சமர்ப்பிக்கப்படவில்லை"
                                                : "NOT SELECTED"}
                                        </span>
                                    </div>
                                </label>
                            );
                        })}

                        {/* SUMMARY */}

                        <div
                            style={{
                                display: "flex",
                                justifyContent: "space-between",
                                flexWrap: "wrap",
                                gap: "12px",
                                backgroundColor: "#F8F3F5",
                                padding: "15px",
                                borderRadius: "6px",
                                marginTop: "18px",
                            }}
                        >
                            <strong style={{ color: "#713247" }}>
                                Total documents: {REQUIRED_DOCUMENTS.length}
                            </strong>

                            <strong style={{ color: "#A12622" }}>
                                Missing documents selected:{" "}
                                {missingDocumentIds.length}
                            </strong>
                        </div>
                    </div>

                    {/* SMS SECTION */}

                    <div
                        style={{
                            border: "1px solid #e5e5e5",
                            borderRadius: "8px",
                            padding: "20px",
                            marginTop: "22px",
                        }}
                    >
                        <h2
                            style={{
                                color: "#713247",
                                marginTop: 0,
                            }}
                        >
                            2. குறுஞ்செய்தி அறிவித்தல்
                        </h2>

                        <h3
                            style={{
                                color: "#555555",
                                fontSize: "17px",
                                marginTop: 0,
                            }}
                        >
                            SMS Notification
                        </h3>

                        {/* MOBILE NUMBER */}

                        <label
                            style={{
                                display: "block",
                                fontWeight: 700,
                                color: "#333333",
                                marginBottom: "8px",
                            }}
                        >
                            Applicant Mobile Number / விண்ணப்பதாரரின்
                            தொலைபேசி இலக்கம்
                        </label>

                        <input
                            type="tel"
                            value={mobileNumber}
                            onChange={(e) => {
                                setMobileNumber(e.target.value);
                                setError("");
                                setSuccess("");
                            }}
                            placeholder="0771234567"
                            maxLength={15}
                            style={{
                                width: "100%",
                                boxSizing: "border-box",
                                padding: "13px",
                                border: "1px solid #cccccc",
                                borderRadius: "6px",
                                fontSize: "16px",
                                outlineColor: "#713247",
                            }}
                        />

                        <p
                            style={{
                                color: "#777777",
                                fontSize: "12px",
                                marginTop: "7px",
                            }}
                        >
                            Accepted formats: 0771234567 or +94771234567
                        </p>

                        {mobileNumber.length > 0 && (
                            <p
                                style={{
                                    color: normalizeMobileNumber(mobileNumber)
                                        ? "#236B35"
                                        : "#A12622",
                                    fontSize: "13px",
                                    fontWeight: 700,
                                }}
                            >
                                {normalizeMobileNumber(mobileNumber)
                                    ? "Valid Sri Lankan mobile number"
                                    : "Invalid mobile number"}
                            </p>
                        )}

                        {/* SMS GATEWAY NOTICE */}

                        <div
                            style={{
                                backgroundColor: "#FFF5DC",
                                border: "1px solid #E5C76B",
                                padding: "14px",
                                borderRadius: "6px",
                                marginTop: "18px",
                                lineHeight: 1.6,
                            }}
                        >
                            

                            <p
                                style={{
                                    marginBottom: 0,
                                    color: "#765B12",
                                }}
                            >
                                The SMS gateway has not yet been
                                 configured.
                                
                            </p>
                        </div>

                        {/* SMS PREVIEW */}

                        <h3
                            style={{
                                color: "#713247",
                                marginTop: "22px",
                            }}
                        >
                            SMS Message Preview / குறுஞ்செய்தி முன்னோட்டம்
                        </h3>

                        {missingDocumentIds.length === 0 ? (
                            <div
                                style={{
                                    padding: "18px",
                                    backgroundColor: "#F5F5F5",
                                    borderRadius: "6px",
                                    color: "#666666",
                                }}
                            >
                                Please select at least one missing document
                                to generate the SMS message.
                            </div>
                        ) : (
                            <textarea
                                value={smsMessage}
                                readOnly
                                rows={15}
                                style={{
                                    width: "100%",
                                    boxSizing: "border-box",
                                    padding: "14px",
                                    border: "1px solid #cccccc",
                                    borderRadius: "6px",
                                    fontSize: "14px",
                                    lineHeight: 1.7,
                                    resize: "vertical",
                                    backgroundColor: "#FAFAFA",
                                }}
                            />
                        )}

                        {/* ACTION BUTTONS */}

                        <div
                            style={{
                                display: "flex",
                                flexWrap: "wrap",
                                gap: "12px",
                                marginTop: "18px",
                            }}
                        >
                            <button
                                onClick={handleCopySMS}
                                disabled={
                                    missingDocumentIds.length === 0 ||
                                    !normalizeMobileNumber(mobileNumber)
                                }
                                style={{
                                    ...primaryButton,
                                    backgroundColor: "#C9A227",
                                    opacity:
                                        missingDocumentIds.length > 0 &&
                                        normalizeMobileNumber(mobileNumber)
                                            ? 1
                                            : 0.5,
                                    cursor:
                                        missingDocumentIds.length > 0 &&
                                        normalizeMobileNumber(mobileNumber)
                                            ? "pointer"
                                            : "not-allowed",
                                }}
                            >
                                {copied ? "Copied ✓" : "Copy SMS Message"}
                            </button>

                            <button
                                onClick={handleSendSMS}
                                disabled={
                                    !MOBITEL_SMS_ENABLED ||
                                    loading ||
                                    missingDocumentIds.length === 0 ||
                                    !normalizeMobileNumber(mobileNumber)
                                }
                                style={{
                                    ...primaryButton,
                                    backgroundColor: "#713247",
                                    opacity:
                                        MOBITEL_SMS_ENABLED &&
                                        missingDocumentIds.length > 0 &&
                                        normalizeMobileNumber(mobileNumber)
                                            ? 1
                                            : 0.5,
                                    cursor: "not-allowed",
                                }}
                            >
                                {loading
                                    ? "Sending..."
                                    : "Send SMS"}
                            </button>
                        </div>
                    </div>

                    {/* FOOTER */}

                    <div
                        style={{
                            textAlign: "center",
                            color: "#777777",
                            fontSize: "12px",
                            marginTop: "25px",
                            paddingTop: "15px",
                            borderTop: "1px solid #eeeeee",
                        }}
                    >
                        Manmunai West Divisional Secretariat
                        <br />
                        Business Name Registration Portal
                    </div>
                </div>
            </div>
        </div>
    );
};

export default DocumentChecklist;
