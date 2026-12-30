
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabase";

interface RequiredDocument {
    id: string;
    tamil: string;
    english: string;
}

type MessageType =
    | "missing_documents"
    | "certificate_ready"
    | "custom";

const REQUIRED_DOCUMENTS: RequiredDocument[] = [
    {
        id: "application_form",
        tamil: "பூரணமாக பூர்த்தி செய்யப்பட்ட விண்ணப்பப் படிவம்",
        english: "Duly completed application form",
    },
    {
        id: "nic_copy",
        tamil: "வியாபார உரிமையாளரின்/உரிமையாளர்களின் தேசிய அடையாள அட்டையின் உறுதிப்படுத்தப்பட்ட பிரதி",
        english: "Certified copy of the National Identity Card of the business owner(s)",
    },
    {
        id: "request_letter",
        tamil: "கிராம உத்தியோகத்தரால் உறுதிப்படுத்தப்பட்ட விண்ணப்பதாரியின் விண்ணப்பக் கடிதம்",
        english: "Applicant's request letter certified by the Grama Niladhari",
    },
    {
        id: "registration_fee",
        tamil: "பிரதேச சபையில் பணம் கட்டிய பற்றுச்சீட்டு",
        english: "Payment receipt for the fee paid to the Pradeshiya Sabha",
    },
    {
        id: "land_deed",
        tamil: "வியாபாரம் நடத்தப்படும் காணி உறுதியின் உறுதிப்படுத்தப்பட்ட போட்டோப் பிரதி",
        english: "Certified photocopy of the land deed of the premises where the business is conducted",
    },
    {
        id: "lease_agreement",
        tamil: "வியாபாரம் நடத்தப்படும் காணி தங்களுக்குரியது இல்லை எனின் காணி உறுதியின் போட்டோ பிரதியுடன் காணி உரிமையாளரின் சம்மதக் கடிதம் (வாடகை ஒப்பந்தம் / குத்தகை உடன்படிக்கை)",
        english: "If the business premises do not belong to the applicant, a photocopy of the land deed together with the land owner's consent letter (rental agreement / lease agreement)",
    },
    {
        id: "department_approval",
        tamil: "விசேட வியாபார முயற்சியாயின் தொடர்புடைய திணைக்கள அனுமதி (உணவு தொடர்பான வியாபார பதிவாக இருப்பின் சுகாதார வைத்திய அதிகாரியின் மருத்துவ அறிக்கை)",
        english: "Relevant departmental approval for special business activities (for food-related business registrations, a medical report from the Medical Officer of Health)",
    },
    {
        id: "local_authority_license",
        tamil: "வியாபார பெயர்ப்பலகையின் புகைப்படம்",
        english: "Photograph of the business nameboard",
    },
];

const normalizeMobileNumber = (value: string): string | null => {
    const digits = value.replace(/\D/g, "");

    if (/^07\d{8}$/.test(digits)) {
        return "+94" + digits.substring(1);
    }

    if (/^947\d{8}$/.test(digits)) {
        return "+" + digits;
    }

    return null;
};

const DocumentChecklist: React.FC = () => {
    const navigate = useNavigate();

    const [messageType, setMessageType] =
        useState<MessageType>("missing_documents");

    const [missingDocumentIds, setMissingDocumentIds] =
        useState<string[]>([]);

    const [mobileNumber, setMobileNumber] = useState("");
    const [customMessage, setCustomMessage] = useState("");
    const [smsMessage, setSmsMessage] = useState("");
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [loading, setLoading] = useState(false);
    const [copied, setCopied] = useState(false);

    const [activeTab, setActiveTab] = useState("back");

    // Change to true only after configuring Mobitel SMS gateway.
    const MOBITEL_SMS_ENABLED = false;

    // --------------------------------------------------
    // STYLES
    // --------------------------------------------------

    const pageStyle: React.CSSProperties = {
        minHeight: "100vh",
        background: "#e9d2db",
        padding: "0",
        margin: "0",
        width: "100%",
        fontFamily: "Arial, sans-serif",
        boxSizing: "border-box",
        display: "flex",
        flexDirection: "column",
    };

    const containerStyle: React.CSSProperties = {
        width: "100%",
        maxWidth: "1000px",
        margin: "25px auto",
        backgroundColor: "#FFFFFF",
        borderRadius: "12px",
        padding: "25px",
        boxShadow: "0 3px 12px rgba(0,0,0,0.08)",
        boxSizing: "border-box",
    };

    const headingStyle: React.CSSProperties = {
        color: "#713247",
        fontSize: "23px",
        fontWeight: "bold",
        marginBottom: "8px",
        textAlign: "center",
    };

    const sectionStyle: React.CSSProperties = {
        border: "1px solid #E5D4DB",
        borderRadius: "9px",
        padding: "18px",
        marginTop: "20px",
        backgroundColor: "#FFFFFF",
    };

    const sectionTitleStyle: React.CSSProperties = {
        color: "#713247",
        fontSize: "17px",
        fontWeight: "bold",
        marginBottom: "15px",
    };

    const inputStyle: React.CSSProperties = {
        width: "100%",
        padding: "11px 12px",
        border: "1px solid #CDB9C1",
        borderRadius: "6px",
        fontSize: "14px",
        boxSizing: "border-box",
        outlineColor: "#713247",
    };

    const primaryButtonStyle: React.CSSProperties = {
        backgroundColor: "#713247",
        color: "#FFFFFF",
        border: "none",
        padding: "11px 20px",
        borderRadius: "6px",
        cursor: "pointer",
        fontSize: "14px",
        fontWeight: "bold",
    };

    const secondaryButtonStyle: React.CSSProperties = {
        backgroundColor: "#FFFFFF",
        color: "#713247",
        border: "1px solid #713247",
        padding: "9px 15px",
        borderRadius: "6px",
        cursor: "pointer",
        fontSize: "13px",
        fontWeight: "bold",
    };

    const radioStyle: React.CSSProperties = {
        width: "14px",
        height: "14px",
        marginTop: "3px",
        flexShrink: 0,
        accentColor: "#713247",
        cursor: "pointer",
    };

    // --------------------------------------------------
    // NAVIGATION TABS
    // --------------------------------------------------

    const navigationTabs = [
        {
            id: "back",
            label: "← Back to Dashboard",
        },
        {
            id: "sent-messages",
            label: "View Sent Messages",
        },
    ];

    const handleTabClick = (tabId: string) => {
        setActiveTab(tabId);

        if (tabId === "sent-messages") {
            navigate("/sent-sms-history");
        } else if (tabId === "back") {
            navigate(-1);
        }
    };

    // --------------------------------------------------
    // DOCUMENT SELECTION
    // --------------------------------------------------

    const handleDocumentChange = (documentId: string) => {
        setMissingDocumentIds((previous) =>
            previous.includes(documentId)
                ? previous.filter((id) => id !== documentId)
                : [...previous, documentId]
        );

        setError("");
        setSuccess("");
        setCopied(false);
    };

    const handleSelectAll = () => {
        setMissingDocumentIds(
            REQUIRED_DOCUMENTS.map((document) => document.id)
        );

        setError("");
        setSuccess("");
        setCopied(false);
    };

    const handleClearAll = () => {
        setMissingDocumentIds([]);
        setError("");
        setSuccess("");
        setCopied(false);
    };

    const selectedMissingDocuments = useMemo(
        () =>
            REQUIRED_DOCUMENTS.filter((document) =>
                missingDocumentIds.includes(document.id)
            ),
        [missingDocumentIds]
    );

    // --------------------------------------------------
    // MISSING DOCUMENT MESSAGE
    // --------------------------------------------------

    const missingDocumentsMessage = useMemo(() => {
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
            `எனவே, மேற்குறிப்பிட்ட ஆவணங்களை மண்முனை மேற்கு பிரதேச செயலகத்தின் நிர்வாகக் கிளையில் சமர்ப்பிக்கவும்.\n\n` +
            `--------------------------------\n\n` +
            `Dear Applicant,\n\n` +
            `The following documents are required for your Business Name Registration application:\n\n` +
            `${englishList}\n\n` +
            `Please submit the above documents to the Admin Branch, Manmunai West Divisional Secretariat.\n\n` +
            `Thank you.`
        );
    }, [selectedMissingDocuments]);

    // --------------------------------------------------
    // CERTIFICATE READY MESSAGE
    // --------------------------------------------------

    const certificateReadyMessage =
        `மதிப்பிற்குரிய விண்ணப்பதாரருக்கு,\n\n` +
        `தங்களின் வியாபாரப் பெயர் பதிவுச் சான்றிதழ் தயாராக உள்ளது என்பதை மகிழ்ச்சியுடன் அறியத்தருகின்றோம்.\n\n` +
        `தயவுசெய்து மண்முனை மேற்கு பிரதேச செயலகத்தின் நிர்வாகக் கிளைக்கு வருகை தந்து தங்களின் வியாபாரப் பெயர் பதிவுச் சான்றிதழைப் பெற்றுக்கொள்ளவும்.\n\n` +
        `நன்றி.\n\n` +
        `--------------------------------\n\n` +
        `Dear Applicant,\n\n` +
        `We are pleased to inform you that your Business Registration Certificate is ready.\n\n` +
        `You may now collect your certificate from the Admin Branch at Manmunai West Divisional Secretariat.\n\n` +
        `Thank you.`;

    // --------------------------------------------------
    // GENERATE MESSAGE
    // --------------------------------------------------

    const generatedMessage = useMemo(() => {
        switch (messageType) {
            case "missing_documents":
                return missingDocumentsMessage;

            case "certificate_ready":
                return certificateReadyMessage;

            case "custom":
                return customMessage;

            default:
                return "";
        }
    }, [
        messageType,
        missingDocumentsMessage,
        customMessage,
    ]);

    useEffect(() => {
        setSmsMessage(generatedMessage);
        setCopied(false);
        setError("");
        setSuccess("");
    }, [generatedMessage]);

    // --------------------------------------------------
    // CHANGE MESSAGE TYPE
    // --------------------------------------------------

    const handleMessageTypeChange = (type: MessageType) => {
        setMessageType(type);
        setError("");
        setSuccess("");
        setCopied(false);
    };

    // --------------------------------------------------
    // COPY SMS
    // --------------------------------------------------

    const handleCopySMS = async () => {
        setError("");
        setSuccess("");

        const normalizedMobile =
            normalizeMobileNumber(mobileNumber);

        if (!normalizedMobile) {
            setError(
                "Please enter a valid mobile number. Example: 0771234567."
            );
            return;
        }

        if (!smsMessage.trim()) {
            setError("Please prepare a message before copying.");
            return;
        }

        if (
            messageType === "missing_documents" &&
            missingDocumentIds.length === 0
        ) {
            setError(
                "Please select at least one missing document."
            );
            return;
        }

        if (
            messageType === "custom" &&
            !customMessage.trim()
        ) {
            setError("Please enter your custom message.");
            return;
        }

        try {
            await navigator.clipboard.writeText(smsMessage);

            setCopied(true);

            setSuccess(
                "Message copied successfully. You can now paste it into your SMS application."
            );
        } catch (err) {
            console.error(err);
            setError("Unable to copy the message.");
        }
    };

    // --------------------------------------------------
    // SEND SMS THROUGH MOBITEL
    // --------------------------------------------------

    const handleSendSMS = async () => {
        setError("");
        setSuccess("");

        const normalizedMobile =
            normalizeMobileNumber(mobileNumber);

        if (!normalizedMobile) {
            setError(
                "Please enter a valid mobile number. Example: 0771234567."
            );
            return;
        }

        if (!smsMessage.trim()) {
            setError("Please prepare a message before sending.");
            return;
        }

        if (
            messageType === "missing_documents" &&
            missingDocumentIds.length === 0
        ) {
            setError("Please select the missing documents.");
            return;
        }

        if (
            messageType === "custom" &&
            !customMessage.trim()
        ) {
            setError("Please enter your custom message.");
            return;
        }

        if (!MOBITEL_SMS_ENABLED) {
            setError("SMS gateway is not configured yet.");
            return;
        }

        try {
            setLoading(true);

            const { data, error: functionError } =
                await supabase.functions.invoke(
                    "send-mobitel-sms",
                    {
                        body: {
                            mobile_number: normalizedMobile,
                            message: smsMessage,
                            message_type: messageType,
                            missing_documents:
                                messageType === "missing_documents"
                                    ? missingDocumentIds
                                    : [],
                        },
                    }
                );

            if (functionError) {
                throw functionError;
            }

            if (!data || data.success !== true) {
                throw new Error(
                    data?.message ||
                    "SMS sending was not confirmed."
                );
            }

            const {
                data: { user },
            } = await supabase.auth.getUser();

            const { error: historyError } = await supabase
                .from("sms_notifications")
                .insert([
                    {
                        recipient_mobile: normalizedMobile,
                        notification_type: messageType,
                        message_content: smsMessage,
                        delivery_status: "sent",
                        gateway_message_id:
                            data?.message_id ||
                            data?.messageId ||
                            null,
                        sent_by: user?.id ?? null,
                    },
                ]);

            if (historyError) {
                console.error(
                    "SMS history saving error:",
                    historyError
                );

                setSuccess(
                    "SMS was sent successfully, but the history record could not be saved."
                );

                return;
            }

            setSuccess(
                "SMS successfully sent to the applicant."
            );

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

    // --------------------------------------------------
    // PAGE UI
    // --------------------------------------------------

    return (
        <div style={pageStyle}>

            {/* HEADER */}

            <header
                className="bnr-header"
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
                            style={{
                                width: "72px",
                                height: "72px",
                                objectFit: "contain",
                            }}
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

                    <div
                        className="bnr-header-text"
                        style={{ flex: 1 }}
                    >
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

            {/* NAVIGATION TABS */}

            <div
                style={{
                    position: "sticky",
                    top: 0,
                    zIndex: 1000,
                    display: "flex",
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                    width: "100%",
                    backgroundColor: "#C9A227",
                    overflowX: "auto",
                    boxSizing: "border-box",
                }}
            >
                {navigationTabs.map((tab) => (
                    <button
                        key={tab.id}
                        type="button"
                        onClick={() => handleTabClick(tab.id)}
                        style={{
                            flex: "1 0 auto",
                            minWidth: "max-content",
                            backgroundColor:
                                activeTab === tab.id
                                    ? "#cca0a0"
                                    : "#C9A227",
                            color:
                                activeTab === tab.id
                                    ? "#713247"
                                    : "#542337",
                            border: "none",
                            borderRadius: "5px",
                            padding: "15px 18px",
                            fontSize: "14px",
                            fontWeight: 900,
                            cursor: "pointer",
                            fontFamily: "Arial, Helvetica, sans-serif",
                            whiteSpace: "nowrap",
                            transition: "all 0.2s ease",
                            outline: "none",
                        }}
                        onMouseEnter={(e) => {
                            if (activeTab !== tab.id) {
                                e.currentTarget.style.backgroundColor =
                                    "#713247";
                                e.currentTarget.style.color = "#FFFFFF";
                            }
                        }}
                        onMouseLeave={(e) => {
                            e.currentTarget.style.backgroundColor =
                                activeTab === tab.id
                                    ? "#cca0a0"
                                    : "#C9A227";

                            e.currentTarget.style.color =
                                activeTab === tab.id
                                    ? "#713247"
                                    : "#542337";
                        }}
                    >
                        {tab.label}
                    </button>
                ))}
            </div>

            {/* MAIN CONTENT */}

            <main style={{ flex: 1 }}>
                <div style={containerStyle}>

                    <h2 style={headingStyle}>
                        Document Checklist & SMS Notification
                    </h2>

                    <p
                        style={{
                            color: "#666",
                            fontSize: "14px",
                            marginTop: "5px",
                            textAlign: "center",
                        }}
                    >
                        Select the required SMS notification type
                    </p>

                    <p
                        style={{
                            color: "#666",
                            fontSize: "12px",
                            marginTop: "5px",
                            textAlign: "center",
                        }}
                    >
                        தேவையான குறுஞ்செய்தி அறிவித்தல் வகையைத் தெரிவுசெய்க
                    </p>

                    {/* MOBILE NUMBER */}

                    <div style={sectionStyle}>
                        <h3 style={sectionTitleStyle}>
                            Applicant Mobile Number
                        </h3>

                        <input
                            type="tel"
                            value={mobileNumber}
                            onChange={(e) => {
                                setMobileNumber(e.target.value);
                                setError("");
                                setSuccess("");
                            }}
                            placeholder="0771234567 or +94771234567"
                            style={inputStyle}
                        />
                    </div>

                    {/* SELECT SMS TYPE */}

                    <div style={sectionStyle}>
                        <h3 style={sectionTitleStyle}>
                            Select SMS Notification Type
                        </h3>

                        <div
                            style={{
                                display: "flex",
                                flexDirection: "column",
                                gap: "15px",
                            }}
                        >
                            <label
                                style={{
                                    display: "flex",
                                    alignItems: "flex-start",
                                    gap: "10px",
                                    cursor: "pointer",
                                    color: "#333",
                                    fontSize: "14px",
                                }}
                            >
                                <input
                                    type="radio"
                                    name="messageType"
                                    checked={messageType === "missing_documents"}
                                    onChange={() =>
                                        handleMessageTypeChange("missing_documents")
                                    }
                                    style={radioStyle}
                                />

                                <span>
                                    <strong>
                                        Missing Documents Notification
                                    </strong>

                                    <br />

                                    <span style={{ color: "#777", fontSize: "13px" }}>
                                        ஆவணங்கள் குறைபாடு தொடர்பான அறிவித்தல்
                                    </span>
                                </span>
                            </label>

                            <label
                                style={{
                                    display: "flex",
                                    alignItems: "flex-start",
                                    gap: "10px",
                                    cursor: "pointer",
                                    color: "#333",
                                    fontSize: "14px",
                                }}
                            >
                                <input
                                    type="radio"
                                    name="messageType"
                                    checked={messageType === "certificate_ready"}
                                    onChange={() =>
                                        handleMessageTypeChange("certificate_ready")
                                    }
                                    style={radioStyle}
                                />

                                <span>
                                    <strong>
                                        Business Registration Certificate Ready
                                    </strong>

                                    <br />

                                    <span style={{ color: "#777", fontSize: "13px" }}>
                                        வியாபாரப் பெயர் பதிவுச் சான்றிதழ் தயாராக உள்ளது
                                    </span>
                                </span>
                            </label>

                            <label
                                style={{
                                    display: "flex",
                                    alignItems: "flex-start",
                                    gap: "10px",
                                    cursor: "pointer",
                                    color: "#333",
                                    fontSize: "14px",
                                }}
                            >
                                <input
                                    type="radio"
                                    name="messageType"
                                    checked={messageType === "custom"}
                                    onChange={() =>
                                        handleMessageTypeChange("custom")
                                    }
                                    style={radioStyle}
                                />

                                <span>
                                    <strong>Custom SMS Message</strong>

                                    <br />

                                    <span style={{ color: "#777", fontSize: "13px" }}>
                                        தனிப்பயன் குறுஞ்செய்தி
                                    </span>
                                </span>
                            </label>
                        </div>
                    </div>

                    {/* MISSING DOCUMENT CHECKLIST */}

                    {messageType === "missing_documents" && (
                        <div style={sectionStyle}>
                            <h3 style={sectionTitleStyle}>
                                Select Missing Documents
                            </h3>

                            <p
                                style={{
                                    fontSize: "13px",
                                    color: "#666",
                                    marginTop: "-5px",
                                }}
                            >
                                விண்ணப்பதாரர் சமர்ப்பிக்காத ஆவணங்களை தெரிவுசெய்க
                            </p>

                            <div
                                style={{
                                    display: "flex",
                                    gap: "10px",
                                    flexWrap: "wrap",
                                    marginBottom: "15px",
                                }}
                            >
                                <button
                                    type="button"
                                    onClick={handleSelectAll}
                                    style={secondaryButtonStyle}
                                >
                                    Select All
                                </button>

                                <button
                                    type="button"
                                    onClick={handleClearAll}
                                    style={secondaryButtonStyle}
                                >
                                    Clear All
                                </button>
                            </div>

                            <div
                                style={{
                                    display: "flex",
                                    flexDirection: "column",
                                    gap: "13px",
                                }}
                            >
                                {REQUIRED_DOCUMENTS.map((document, index) => (
                                    <label
                                        key={document.id}
                                        style={{
                                            display: "flex",
                                            alignItems: "flex-start",
                                            gap: "10px",
                                            padding: "12px",
                                            border: "1px solid #E5D4DB",
                                            borderRadius: "7px",
                                            backgroundColor:
                                                missingDocumentIds.includes(document.id)
                                                    ? "#F9F0F3"
                                                    : "#FFFFFF",
                                            cursor: "pointer",
                                        }}
                                    >
                                        <input
                                            type="checkbox"
                                            checked={missingDocumentIds.includes(document.id)}
                                            onChange={() =>
                                                handleDocumentChange(document.id)
                                            }
                                            style={{
                                                width: "19px",
                                                height: "19px",
                                                marginTop: "3px",
                                                flexShrink: 0,
                                                accentColor: "#713247",
                                                cursor: "pointer",
                                            }}
                                        />

                                        <span
                                            style={{
                                                fontSize: "14px",
                                                color: "#333",
                                                lineHeight: "1.6",
                                            }}
                                        >
                                            <strong>
                                                {index + 1}. {document.tamil}
                                            </strong>

                                            <br />

                                            <span
                                                style={{
                                                    color: "#666",
                                                    fontSize: "13px",
                                                }}
                                            >
                                                {document.english}
                                            </span>
                                        </span>
                                    </label>
                                ))}
                            </div>

                            <p
                                style={{
                                    color: "#713247",
                                    fontSize: "13px",
                                    fontWeight: "bold",
                                    marginBottom: 0,
                                }}
                            >
                                Selected documents: {missingDocumentIds.length}
                            </p>
                        </div>
                    )}

                    {/* CUSTOM MESSAGE */}

                    {messageType === "custom" && (
                        <div style={sectionStyle}>
                            <h3 style={sectionTitleStyle}>
                                Enter Custom SMS Message
                            </h3>

                            <textarea
                                value={customMessage}
                                onChange={(e) => {
                                    setCustomMessage(e.target.value);
                                    setError("");
                                }}
                                placeholder="Enter your message..."
                                rows={7}
                                style={{
                                    ...inputStyle,
                                    resize: "vertical",
                                    lineHeight: "1.6",
                                }}
                            />
                        </div>
                    )}

                    {/* SMS PREVIEW */}

                    <div style={sectionStyle}>
                        <h3 style={sectionTitleStyle}>
                            SMS Message Preview
                        </h3>

                        <p
                            style={{
                                color: "#666",
                                fontSize: "13px",
                                marginTop: "-5px",
                            }}
                        >
                            You can edit the message before copying or sending.
                        </p>

                        <textarea
                            value={smsMessage}
                            onChange={(e) => {
                                setSmsMessage(e.target.value);
                                setCopied(false);
                                setError("");
                                setSuccess("");
                            }}
                            rows={16}
                            placeholder="Your SMS message will appear here..."
                            style={{
                                ...inputStyle,
                                resize: "vertical",
                                lineHeight: "1.6",
                                fontSize: "14px",
                                backgroundColor: "#FAF7F8",
                            }}
                        />

                        <p
                            style={{
                                textAlign: "right",
                                color: "#777",
                                fontSize: "12px",
                                marginBottom: 0,
                            }}
                        >
                            Characters: {smsMessage.length}
                        </p>
                    </div>

                    {/* ERROR */}

                    {error && (
                        <div
                            style={{
                                marginTop: "18px",
                                padding: "12px",
                                backgroundColor: "#FDECEC",
                                color: "#B42318",
                                border: "1px solid #F5B7B1",
                                borderRadius: "6px",
                                fontSize: "13px",
                            }}
                        >
                            {error}
                        </div>
                    )}

                    {/* SUCCESS */}

                    {success && (
                        <div
                            style={{
                                marginTop: "18px",
                                padding: "12px",
                                backgroundColor: "#EAF7EE",
                                color: "#247A3D",
                                border: "1px solid #B7DFC1",
                                borderRadius: "6px",
                                fontSize: "13px",
                            }}
                        >
                            {success}
                        </div>
                    )}

                    {/* ACTION BUTTONS */}

                    <div
                        style={{
                            display: "flex",
                            gap: "12px",
                            flexWrap: "wrap",
                            marginTop: "22px",
                            justifyContent: "flex-end",
                        }}
                    >
                        <button
                            type="button"
                            onClick={handleCopySMS}
                            style={secondaryButtonStyle}
                        >
                            {copied ? "Copied!" : "Copy Message"}
                        </button>

                        <button
                            type="button"
                            onClick={handleSendSMS}
                            disabled={loading}
                            style={{
                                ...primaryButtonStyle,
                                opacity: loading ? 0.6 : 1,
                                cursor: loading ? "not-allowed" : "pointer",
                            }}
                        >
                            {loading ? "Sending..." : "Send SMS"}
                        </button>
                    </div>

                    {/* GATEWAY STATUS */}

                    <div
                        style={{
                            marginTop: "20px",
                            padding: "12px",
                            backgroundColor: "#FFF8E8",
                            border: "1px solid #E8D39B",
                            borderRadius: "6px",
                            color: "#765A17",
                            fontSize: "12px",
                            lineHeight: "1.6",
                        }}
                    >
                        <strong>
                            SMS gateway is not configured yet.
                        </strong>
                    </div>

                </div>
            </main>

            {/* FOOTER */}

            <footer
                className="review-screen-footer no-print"
                style={{
                    background: "linear-gradient(135deg, #542337, #3F1B29)",
                    borderTop: "3px solid #C9A227",
                    color: "#FFFFFF",
                    textAlign: "center",
                    padding: "22px 20px",
                    width: "100%",
                    boxSizing: "border-box",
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

                <div
                    style={{
                        fontSize: "15px",
                        fontWeight: 700,
                        marginBottom: "5px",
                    }}
                >
                    Divisional Secretariat - Manmunai West
                </div>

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

                <div
                    style={{
                        fontSize: "11px",
                        opacity: 0.9,
                    }}
                >
                    © Divisional Secretariat Manmunai West
                </div>
            </footer>

            {/* RESPONSIVE HEADER */}

            <style>
                {`
                    @media screen and (max-width: 700px) {
                        .bnr-header {
                            padding: 14px 12px !important;
                        }

                        .bnr-header-inner {
                            flex-wrap: wrap !important;
                            justify-content: center !important;
                            gap: 12px !important;
                        }

                        .bnr-government-logo,
                        .bnr-office-logo {
                            width: 62px !important;
                            height: 62px !important;
                        }

                        .bnr-header-text {
                            flex-basis: 100% !important;
                            text-align: center !important;
                        }

                        .bnr-header-text div:first-child {
                            font-size: 17px !important;
                        }

                        .bnr-header-text div:nth-child(2) {
                            font-size: 13px !important;
                        }

                        .bnr-header-text div:nth-child(3) {
                            font-size: 16px !important;
                        }

                        .bnr-header-text div:nth-child(4) {
                            font-size: 11px !important;
                        }
                    }
                `}
            </style>

        </div>
    );
};

export default DocumentChecklist;
