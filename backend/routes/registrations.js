// ============================================================
// registrations.js  (FULL CORRECTED FILE)
// ============================================================

const express = require("express");
const router = express.Router();

const pool = require("../config/database");


// ============================================================
// HELPER — GENERATE REGISTRATION NUMBER
// ============================================================

function generateRegistrationNumber(id, type) {
    const prefix =
        type === "PARTNERSHIP"
            ? "PBNR"
            : "IBNR";

    const year = new Date().getFullYear();

    return `${prefix}-${year}-${String(id).padStart(6, "0")}`;
}


// ============================================================
// HELPER — NORMALIZE REGISTRATION TYPE
// ============================================================

function normalizeRegistrationType(type) {
    if (!type) {
        return "INDIVIDUAL";
    }

    const value = String(type).toUpperCase();

    if (value === "PARTNERSHIP") {
        return "PARTNERSHIP";
    }

    return "INDIVIDUAL";
}


// ============================================================
// HELPER — NORMALIZE DATE INPUT
//
// 🔧 FIXED: The UI shows "dd / mm / yyyy".
// PostgreSQL only accepts "YYYY-MM-DD" for a `date` column.
// This helper accepts:
//   - YYYY-MM-DD          → returned as-is
//   - dd/mm/yyyy          → converted
//   - dd-mm-yyyy          → converted
//   - dd.mm.yyyy          → converted
//   - empty / null / ""   → returns null
// Anything unparseable → returns null (caller must validate).
// ============================================================

function normalizeDateForDb(value) {
    if (value === null || value === undefined) {
        return null;
    }

    const trimmed = String(value).trim();

    if (trimmed === "") {
        return null;
    }

    // Already YYYY-MM-DD
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
        return trimmed;
    }

    // dd/mm/yyyy, dd-mm-yyyy, dd.mm.yyyy
    const match = trimmed.match(
        /^(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{4})$/
    );

    if (match) {
        const day = match[1].padStart(2, "0");
        const month = match[2].padStart(2, "0");
        const year = match[3];
        return `${year}-${month}-${day}`;
    }

    // Fallback — let Postgres try (e.g. ISO string with time)
    return trimmed;
}


// ============================================================
// HELPER — VALIDATE SUBMISSION
// ============================================================

function validateSubmission(data, partners = []) {

    const errors = [];

    const registrationType =
        normalizeRegistrationType(
            data.registrationType ||
            data.registration_type
        );

    // ========================================================
    // COMMON REQUIRED FIELDS
    // ========================================================

    if (!data.businessName?.trim()) {
        errors.push("Business name is required.");
    }

    if (!data.businessNature?.trim()) {
        errors.push("Business nature is required.");
    }

    if (!data.principalPlace?.trim()) {
        errors.push("Principal place is required.");
    }

    if (!data.commencementDate) {
        errors.push("Commencement date is required.");
    }

    if (!data.contactNumber?.trim()) {
        errors.push("Contact number is required.");
    }

    if (!data.gnDivision?.trim()) {
        errors.push("GN division is required.");
    }

    // ========================================================
    // INDIVIDUAL VALIDATION
    // ========================================================

    if (registrationType === "INDIVIDUAL") {

        if (!data.individualName?.trim()) {
            errors.push("Individual name is required.");
        }

        if (!data.nationality?.trim()) {
            errors.push("Nationality is required.");
        }

        if (!data.residence?.trim()) {
            errors.push("Residence is required.");
        }

        if (!data.nic?.trim()) {
            errors.push("NIC is required.");
        }
    }

    // ========================================================
    // PARTNERSHIP VALIDATION
    // ========================================================

    if (registrationType === "PARTNERSHIP") {

        if (
            !Array.isArray(partners) ||
            partners.length === 0
        ) {
            errors.push(
                "At least one partner is required."
            );
        } else {

            partners.forEach((partner, index) => {

                if (
                    !partner.individualName?.trim() &&
                    !partner.individual_name?.trim()
                ) {
                    errors.push(
                        `Partner ${index + 1}: Individual name is required.`
                    );
                }

                if (!partner.nationality?.trim()) {
                    errors.push(
                        `Partner ${index + 1}: Nationality is required.`
                    );
                }

                if (!partner.residence?.trim()) {
                    errors.push(
                        `Partner ${index + 1}: Residence is required.`
                    );
                }
            });
        }
    }

    return errors;
}


// ============================================================
// GET ALL REGISTRATIONS
// ============================================================

router.get("/", async (req, res) => {

    try {

        const result = await pool.query(
            `
            SELECT
                id,
                registration_no,
                registration_type,
                business_name,
                business_nature,
                principal_place,
                residence,
                commencement_date,
                individual_name,
                nic,
                contact_number,
                gn_division,
                status,
                created_at,
                updated_at,
                submitted_at
            FROM registrations
            ORDER BY created_at DESC
            `
        );

        res.json(result.rows);

    } catch (error) {

        console.error(
            "GET registrations error:",
            error
        );

        res.status(500).json({
            message:
                "Failed to load registrations.",
            error: error.message
        });
    }
});


// ============================================================
// GET ALL DRAFTS
// IMPORTANT: THIS MUST COME BEFORE /:id
// ============================================================

router.get("/drafts", async (req, res) => {

    try {

        const result = await pool.query(
            `
            SELECT
                id,
                registration_no,
                registration_type,
                business_name,
                business_nature,
                status,
                created_at,
                updated_at
            FROM registrations
            WHERE status = 'DRAFT'
            ORDER BY updated_at DESC
            `
        );

        res.json(result.rows);

    } catch (error) {

        console.error(
            "GET drafts error:",
            error
        );

        res.status(500).json({
            message:
                "Failed to load drafts.",
            error: error.message
        });
    }
});


// ============================================================
// GET SINGLE REGISTRATION
// ============================================================

router.get("/:id", async (req, res) => {

    const registrationId =
        Number(req.params.id);

    if (!Number.isInteger(registrationId)) {

        return res.status(400).json({
            message:
                "Invalid registration ID."
        });
    }

    try {

        // ====================================================
        // GET REGISTRATION
        // ====================================================

        const registrationResult =
            await pool.query(
                `
                SELECT *
                FROM registrations
                WHERE id = $1
                `,
                [registrationId]
            );

        if (
            registrationResult.rows.length === 0
        ) {

            return res.status(404).json({
                message:
                    "Registration not found."
            });
        }

        const registration =
            registrationResult.rows[0];

        // ====================================================
        // GET PARTNERS
        // ====================================================

        let partners = [];

        if (
            registration.registration_type ===
            "PARTNERSHIP"
        ) {

            const partnerResult =
                await pool.query(
                    `
                    SELECT
                        id,
                        partner_no,
                        individual_name,
                        former_name,
                        nationality,
                        nationality_origin,
                        residence,
                        other_occupation,
                        created_at,
                        updated_at
                    FROM partnership_partners
                    WHERE registration_id = $1
                    ORDER BY partner_no
                    `,
                    [registrationId]
                );

            partners =
                partnerResult.rows;
        }

        // ====================================================
        // GET DOCUMENTS
        // ====================================================

        const documentResult =
            await pool.query(
                `
                SELECT
                    id,
                    original_name,
                    stored_name,
                    file_path,
                    mime_type,
                    file_size,
                    created_at
                FROM registration_documents
                WHERE registration_id = $1
                ORDER BY created_at
                `,
                [registrationId]
            );

        // ====================================================
        // RESPONSE
        // ====================================================

        res.json({

            ...registration,

            partners,

            documents:
                documentResult.rows

        });

    } catch (error) {

        console.error(
            "GET single registration error:",
            error
        );

        res.status(500).json({
            message:
                "Failed to load registration.",
            error: error.message
        });
    }
});


// ============================================================
// CREATE NEW DRAFT
// ============================================================

router.post("/draft", async (req, res) => {

    const data = req.body || {};

    const registrationType =
        normalizeRegistrationType(
            data.registrationType
        );

    const {
        businessName = "",
        businessNature = "",
        principalPlace = "",
        commencementDate = "",
        otherBusinessNames = "",

        individualName = "",
        formerName = "",
        nationality = "",
        nationalityOrigin = "",
        residence = "",
        otherOccupation = "",

        nic = "",
        contactNumber = "",
        gnDivision = "",

        partners = []

    } = data;

    // 🔧 FIXED: normalize date before passing to Postgres
    const normalizedCommencementDate =
        normalizeDateForDb(commencementDate);

    const client =
        await pool.connect();

    try {

        await client.query("BEGIN");

        // ====================================================
        // CREATE MAIN REGISTRATION
        // ====================================================

        const registrationResult =
            await client.query(
                `
                INSERT INTO registrations
                (
                    registration_type,
                    status,
                    business_name,
                    business_nature,
                    principal_place,
                    commencement_date,
                    other_business_names,
                    individual_name,
                    former_name,
                    nationality,
                    nationality_origin,
                    residence,
                    other_occupation,
                    nic,
                    contact_number,
                    gn_division
                )
                VALUES
                (
                    $1,
                    'DRAFT',
                    $2,
                    $3,
                    $4,
                    $5,
                    $6,
                    $7,
                    $8,
                    $9,
                    $10,
                    $11,
                    $12,
                    $13,
                    $14,
                    $15
                )
                RETURNING *
                `,
                [
                    registrationType,
                    businessName,
                    businessNature,
                    principalPlace,
                    normalizedCommencementDate,   // 🔧 FIXED
                    otherBusinessNames,
                    individualName,
                    formerName,
                    nationality,
                    nationalityOrigin,
                    residence,
                    otherOccupation,
                    nic,
                    contactNumber,
                    gnDivision
                ]
            );

        const registration =
            registrationResult.rows[0];

        // ====================================================
        // SAVE PARTNERS
        // ====================================================

        if (
            registrationType ===
            "PARTNERSHIP"
            &&
            Array.isArray(partners)
        ) {

            for (
                let i = 0;
                i < partners.length;
                i++
            ) {

                const partner =
                    partners[i];

                await client.query(
                    `
                    INSERT INTO partnership_partners
                    (
                        registration_id,
                        partner_no,
                        individual_name,
                        former_name,
                        nationality,
                        nationality_origin,
                        residence,
                        other_occupation
                    )
                    VALUES
                    (
                        $1,
                        $2,
                        $3,
                        $4,
                        $5,
                        $6,
                        $7,
                        $8
                    )
                    `,
                    [
                        registration.id,
                        i + 1,
                        partner.individualName ||
                        partner.individual_name ||
                        "",
                        partner.formerName ||
                        partner.former_name ||
                        "",
                        partner.nationality ||
                        "",
                        partner.nationalityOrigin ||
                        partner.nationality_origin ||
                        "",
                        partner.residence ||
                        "",
                        partner.otherOccupation ||
                        partner.other_occupation ||
                        ""
                    ]
                );
            }
        }

        await client.query("COMMIT");

        res.status(201).json({

            success: true,

            id:
                Number(registration.id),

            status:
                registration.status,

            registrationType:
                registration.registration_type,

            registrationNo:
                registration.registration_no || null,

            message:
                "Draft saved successfully."

        });

    } catch (error) {

        await client.query("ROLLBACK");

        console.error(
            "SAVE DRAFT ERROR:",
            error
        );

        res.status(500).json({
            message:
                "Failed to save draft.",
            error:
                error.message
        });

    } finally {

        client.release();
    }
});


// ============================================================
// UPDATE EXISTING DRAFT
// ============================================================

router.put("/draft/:id", async (req, res) => {

    const registrationId =
        Number(req.params.id);

    if (!Number.isInteger(registrationId)) {

        return res.status(400).json({
            message:
                "Invalid registration ID."
        });
    }

    const data = req.body || {};

    const registrationType =
        normalizeRegistrationType(
            data.registrationType
        );

    // 🔧 FIXED: normalize date
    const normalizedCommencementDate =
        normalizeDateForDb(data.commencementDate);

    const client =
        await pool.connect();

    try {

        await client.query("BEGIN");

        // ====================================================
        // FIND EXISTING REGISTRATION
        // ====================================================

        const existingResult =
            await client.query(
                `
                SELECT *
                FROM registrations
                WHERE id = $1
                FOR UPDATE
                `,
                [registrationId]
            );

        if (
            existingResult.rows.length === 0
        ) {

            await client.query("ROLLBACK");

            return res.status(404).json({
                message:
                    "Registration not found."
            });
        }

        const existing =
            existingResult.rows[0];

        // ====================================================
        // PREVENT EDITING SUBMITTED RECORD
        // ====================================================

        if (
            existing.status !==
            "DRAFT"
        ) {

            await client.query("ROLLBACK");

            return res.status(403).json({
                message:
                    "This registration has already been submitted and cannot be edited."
            });
        }

        // ====================================================
        // UPDATE MAIN REGISTRATION
        // ====================================================

        await client.query(
            `
            UPDATE registrations
            SET
                registration_type = $1,
                business_name = $2,
                business_nature = $3,
                principal_place = $4,
                commencement_date = $5,
                other_business_names = $6,
                individual_name = $7,
                former_name = $8,
                nationality = $9,
                nationality_origin = $10,
                residence = $11,
                other_occupation = $12,
                nic = $13,
                contact_number = $14,
                gn_division = $15,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = $16
            `,
            [
                registrationType,
                data.businessName || "",
                data.businessNature || "",
                data.principalPlace || "",
                normalizedCommencementDate,   // 🔧 FIXED
                data.otherBusinessNames || "",
                data.individualName || "",
                data.formerName || "",
                data.nationality || "",
                data.nationalityOrigin || "",
                data.residence || "",
                data.otherOccupation || "",
                data.nic || "",
                data.contactNumber || "",
                data.gnDivision || "",
                registrationId
            ]
        );

        // ====================================================
        // HANDLE PARTNERS
        // ====================================================

        if (
            registrationType ===
            "PARTNERSHIP"
        ) {

            // Delete old partner rows
            await client.query(
                `
                DELETE FROM partnership_partners
                WHERE registration_id = $1
                `,
                [registrationId]
            );

            const partners =
                Array.isArray(
                    data.partners
                )
                    ? data.partners
                    : [];

            // Insert current partners
            for (
                let i = 0;
                i < partners.length;
                i++
            ) {

                const partner =
                    partners[i];

                await client.query(
                    `
                    INSERT INTO partnership_partners
                    (
                        registration_id,
                        partner_no,
                        individual_name,
                        former_name,
                        nationality,
                        nationality_origin,
                        residence,
                        other_occupation
                    )
                    VALUES
                    (
                        $1,
                        $2,
                        $3,
                        $4,
                        $5,
                        $6,
                        $7,
                        $8
                    )
                    `,
                    [
                        registrationId,
                        i + 1,
                        partner.individualName ||
                        partner.individual_name ||
                        "",
                        partner.formerName ||
                        partner.former_name ||
                        "",
                        partner.nationality ||
                        "",
                        partner.nationalityOrigin ||
                        partner.nationality_origin ||
                        "",
                        partner.residence ||
                        "",
                        partner.otherOccupation ||
                        partner.other_occupation ||
                        ""
                    ]
                );
            }

        } else {

            // If changed from Partnership to Individual,
            // remove old partners.
            await client.query(
                `
                DELETE FROM partnership_partners
                WHERE registration_id = $1
                `,
                [registrationId]
            );
        }

        await client.query("COMMIT");

        res.json({

            success: true,

            id:
                registrationId,

            status:
                "DRAFT",

            message:
                "Draft updated successfully."

        });

    } catch (error) {

        await client.query("ROLLBACK");

        console.error(
            "UPDATE DRAFT ERROR:",
            error
        );

        res.status(500).json({
            message:
                "Failed to update draft.",
            error:
                error.message
        });

    } finally {

        client.release();
    }
});


// ============================================================
// SUBMIT NEW REGISTRATION DIRECTLY
// ============================================================

router.post("/", async (req, res) => {

    const data = req.body || {};

    const registrationType =
        normalizeRegistrationType(
            data.registrationType
        );

    const partners =
        Array.isArray(data.partners)
            ? data.partners
            : [];

    // ========================================================
    // VALIDATION
    // ========================================================

    const errors =
        validateSubmission(
            data,
            partners
        );

    if (errors.length > 0) {

        return res.status(400).json({
            message:
                "Please complete all required fields.",
            errors
        });
    }

    // 🔧 FIXED: normalize date
    const normalizedCommencementDate =
        normalizeDateForDb(data.commencementDate);

    const client =
        await pool.connect();

    try {

        await client.query("BEGIN");

        // ====================================================
        // CREATE SUBMITTED REGISTRATION
        // ====================================================

        const result =
            await client.query(
                `
                INSERT INTO registrations
                (
                    registration_type,
                    status,
                    business_name,
                    business_nature,
                    principal_place,
                    commencement_date,
                    other_business_names,
                    individual_name,
                    former_name,
                    nationality,
                    nationality_origin,
                    residence,
                    other_occupation,
                    nic,
                    contact_number,
                    gn_division,
                    submitted_at
                )
                VALUES
                (
                    $1,
                    'SUBMITTED',
                    $2,
                    $3,
                    $4,
                    $5,
                    $6,
                    $7,
                    $8,
                    $9,
                    $10,
                    $11,
                    $12,
                    $13,
                    $14,
                    $15,
                    CURRENT_TIMESTAMP
                )
                RETURNING *
                `,
                [
                    registrationType,
                    data.businessName,
                    data.businessNature,
                    data.principalPlace,
                    normalizedCommencementDate,   // 🔧 FIXED
                    data.otherBusinessNames || "",
                    data.individualName || "",
                    data.formerName || "",
                    data.nationality || "",
                    data.nationalityOrigin || "",
                    data.residence || "",
                    data.otherOccupation || "",
                    data.nic || "",
                    data.contactNumber,
                    data.gnDivision
                ]
            );

        const registration =
            result.rows[0];

        // ====================================================
        // GENERATE REGISTRATION NUMBER
        // ====================================================

        const registrationNumber =
            generateRegistrationNumber(
                Number(registration.id),
                registrationType
            );

        await client.query(
            `
            UPDATE registrations
            SET registration_no = $1
            WHERE id = $2
            `,
            [
                registrationNumber,
                registration.id
            ]
        );

        // ====================================================
        // SAVE PARTNERS
        // ====================================================

        if (
            registrationType ===
            "PARTNERSHIP"
        ) {

            for (
                let i = 0;
                i < partners.length;
                i++
            ) {

                const partner =
                    partners[i];

                await client.query(
                    `
                    INSERT INTO partnership_partners
                    (
                        registration_id,
                        partner_no,
                        individual_name,
                        former_name,
                        nationality,
                        nationality_origin,
                        residence,
                        other_occupation
                    )
                    VALUES
                    (
                        $1,
                        $2,
                        $3,
                        $4,
                        $5,
                        $6,
                        $7,
                        $8
                    )
                    `,
                    [
                        registration.id,
                        i + 1,
                        partner.individualName ||
                        "",
                        partner.formerName ||
                        "",
                        partner.nationality ||
                        "",
                        partner.nationalityOrigin ||
                        "",
                        partner.residence ||
                        "",
                        partner.otherOccupation ||
                        ""
                    ]
                );
            }
        }

        await client.query("COMMIT");

        res.status(201).json({

            success: true,

            id:
                Number(registration.id),

            registrationNumber,

            status:
                "SUBMITTED",

            registrationType,

            message:
                "Registration submitted successfully and is now locked."

        });

    } catch (error) {

        await client.query("ROLLBACK");

        console.error(
            "SUBMIT REGISTRATION ERROR:",
            error
        );

        res.status(500).json({
            message:
                "Failed to submit registration.",
            error:
                error.message
        });

    } finally {

        client.release();
    }
});


// ============================================================
// SUBMIT EXISTING DRAFT
// ============================================================

router.post("/:id/submit", async (req, res) => {

    const registrationId =
        Number(req.params.id);

    if (!Number.isInteger(registrationId)) {

        return res.status(400).json({
            message:
                "Invalid registration ID."
        });
    }

    const client =
        await pool.connect();

    try {

        await client.query("BEGIN");

        // ====================================================
        // LOCK REGISTRATION
        // ====================================================

        const result =
            await client.query(
                `
                SELECT *
                FROM registrations
                WHERE id = $1
                FOR UPDATE
                `,
                [registrationId]
            );

        if (
            result.rows.length === 0
        ) {

            await client.query("ROLLBACK");

            return res.status(404).json({
                message:
                    "Registration not found."
            });
        }

        const registration =
            result.rows[0];

        // ====================================================
        // CHECK STATUS
        // ====================================================

        if (
            registration.status !==
            "DRAFT"
        ) {

            await client.query("ROLLBACK");

            return res.status(403).json({
                message:
                    "This registration has already been submitted and cannot be submitted again."
            });
        }

        // ====================================================
        // GET PARTNERS
        // ====================================================

        let partners = [];

        if (
            registration.registration_type ===
            "PARTNERSHIP"
        ) {

            const partnerResult =
                await client.query(
                    `
                    SELECT *
                    FROM partnership_partners
                    WHERE registration_id = $1
                    ORDER BY partner_no
                    `,
                    [registrationId]
                );

            partners =
                partnerResult.rows;
        }

        // ====================================================
        // VALIDATE DRAFT
        // ====================================================

        const validationData = {

            registrationType:
                registration.registration_type,

            businessName:
                registration.business_name,

            businessNature:
                registration.business_nature,

            principalPlace:
                registration.principal_place,

            commencementDate:
                registration.commencement_date,

            individualName:
                registration.individual_name,

            nationality:
                registration.nationality,

            residence:
                registration.residence,

            nic:
                registration.nic,

            contactNumber:
                registration.contact_number,

            gnDivision:
                registration.gn_division
        };

        const validationErrors =
            validateSubmission(
                validationData,
                partners.map((partner) => ({
                    individualName:
                        partner.individual_name,

                    formerName:
                        partner.former_name,

                    nationality:
                        partner.nationality,

                    nationalityOrigin:
                        partner.nationality_origin,

                    residence:
                        partner.residence,

                    otherOccupation:
                        partner.other_occupation
                }))
            );

        if (
            validationErrors.length > 0
        ) {

            await client.query("ROLLBACK");

            return res.status(400).json({
                message:
                    "Please complete all required fields before submitting.",
                errors:
                    validationErrors
            });
        }

        // ====================================================
        // GENERATE REGISTRATION NUMBER
        // ====================================================

        const registrationNumber =
            generateRegistrationNumber(
                registrationId,
                registration.registration_type
            );

        // ====================================================
        // CHANGE DRAFT → SUBMITTED
        // ====================================================

        const updateResult =
            await client.query(
                `
                UPDATE registrations
                SET
                    status = 'SUBMITTED',
                    registration_no = $1,
                    submitted_at = CURRENT_TIMESTAMP,
                    updated_at = CURRENT_TIMESTAMP
                WHERE id = $2
                AND status = 'DRAFT'
                RETURNING *
                `,
                [
                    registrationNumber,
                    registrationId
                ]
            );

        if (
            updateResult.rows.length === 0
        ) {

            await client.query("ROLLBACK");

            return res.status(409).json({
                message:
                    "Registration could not be submitted."
            });
        }

        await client.query("COMMIT");

        res.json({

            success: true,

            id:
                registrationId,

            registrationNumber,

            status:
                "SUBMITTED",

            message:
                "Registration submitted successfully. It is now locked and cannot be edited."

        });

    } catch (error) {

        await client.query("ROLLBACK");

        console.error(
            "SUBMIT DRAFT ERROR:",
            error
        );

        res.status(500).json({
            message:
                "Failed to submit registration.",
            error:
                error.message
        });

    } finally {

        client.release();
    }
});


// ============================================================
// DELETE DRAFT
// 🔧 FIXED: also delete partners and documents inside a
// transaction, so the request never fails on a foreign key
// constraint even if ON DELETE CASCADE isn't set.
// ============================================================

router.delete("/:id", async (req, res) => {

    const registrationId =
        Number(req.params.id);

    if (!Number.isInteger(registrationId)) {

        return res.status(400).json({
            message:
                "Invalid registration ID."
        });
    }

    const client =
        await pool.connect();

    try {

        await client.query("BEGIN");

        // Check it's a draft (row lock so no race with submit)
        const existing =
            await client.query(
                `
                SELECT id, status
                FROM registrations
                WHERE id = $1
                FOR UPDATE
                `,
                [registrationId]
            );

        if (existing.rows.length === 0) {

            await client.query("ROLLBACK");

            return res.status(404).json({
                message:
                    "Registration not found."
            });
        }

        if (
            existing.rows[0].status !==
            "DRAFT"
        ) {

            await client.query("ROLLBACK");

            return res.status(403).json({
                message:
                    "Only draft registrations can be deleted."
            });
        }

        // 🔧 FIXED: cascade delete dependents first
        await client.query(
            `DELETE FROM partnership_partners WHERE registration_id = $1`,
            [registrationId]
        );

        await client.query(
            `DELETE FROM registration_documents WHERE registration_id = $1`,
            [registrationId]
        );

        await client.query(
            `DELETE FROM registrations WHERE id = $1`,
            [registrationId]
        );

        await client.query("COMMIT");

        res.json({
            success: true,
            message:
                "Draft deleted successfully."
        });

    } catch (error) {

        await client.query("ROLLBACK");

        console.error(
            "DELETE DRAFT ERROR:",
            error
        );

        res.status(500).json({
            message:
                "Failed to delete draft.",
            error:
                error.message
        });

    } finally {

        client.release();
    }
});


module.exports = router;