
 // ============================================================
 // GOVERNMENT HEADER
 // Shared by RegistrationForm and Dashboard
 // Manmunai West Divisional Secretariat
 // ============================================================

export default function GovernmentHeader() {
  return (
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

        {/* =====================================================
            GOVERNMENT LOGO
        ====================================================== */}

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
            onError={(event) => {
              event.currentTarget.style.display =
                "none";
            }}
          />
        </div>

        {/* =====================================================
            MANMUNAI WEST OFFICE LOGO
        ====================================================== */}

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
            onError={(event) => {
              event.currentTarget.style.display =
                "none";
            }}
          />
        </div>

        {/* =====================================================
            HEADER TEXT
        ====================================================== */}

        <div
          className="bnr-header-text"
          style={{
            flex:
              1,
          }}
        >

          {/* TAMIL */}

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

          {/* SINHALA */}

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

          {/* ENGLISH */}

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

          {/* BNR PORTAL */}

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
  );
}
