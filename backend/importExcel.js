const ExcelJS = require("exceljs");
const path = require("path");
const pool = require("./config/database");

const { baminiToUnicode } = require("sinhala-unicode-coverter");

// ============================================================
// EXCEL FILE
// ============================================================

const EXCEL_FILE = path.join(
  __dirname,
  "..",
  "data",
  "Business Registration.xlsx"
);

// ============================================================
// HELPER FUNCTIONS
// ============================================================

function cleanValue(value) {
  if (value === null || value === undefined) {
    return null;
  }

  if (typeof value === "object") {
    if (value.text) {
      return String(value.text).trim();
    }

    if (value.result !== undefined) {
      return String(value.result).trim();
    }
  }

  return String(value).trim();
}


// ------------------------------------------------------------
// Convert Bamini text to Unicode Tamil
// ------------------------------------------------------------

function convertBamini(value) {
  const text = cleanValue(value);

  if (!text) {
    return null;
  }

  try {
    return baminiToUnicode(text);
  } catch (error) {
    console.error("Bamini conversion error:", error);
    console.error("Original text:", text);

    // Keep original text instead of losing data
    return text;
  }
}


// ------------------------------------------------------------
// Convert values which should NOT be treated as Bamini
// ------------------------------------------------------------

function normalText(value) {
  const text = cleanValue(value);

  if (!text) {
    return null;
  }

  return text;
}


// ============================================================
// READ EXCEL
// ============================================================

async function readExcelFile() {
  const workbook = new ExcelJS.Workbook();

  console.log("");
  console.log("==============================================");
  console.log(" BUSINESS REGISTRATION EXCEL IMPORT");
  console.log("==============================================");
  console.log("");

  console.log("Excel file:");
  console.log(EXCEL_FILE);
  console.log("");

  await workbook.xlsx.readFile(EXCEL_FILE);

  console.log("Excel workbook opened successfully.");
  console.log("");

  const records = [];

  // ==========================================================
  // PROCESS EACH SHEET
  // ==========================================================

  for (const worksheet of workbook.worksheets) {
    console.log("----------------------------------------------");
    console.log(`Reading sheet: ${worksheet.name}`);
    console.log("----------------------------------------------");

    let sheetCount = 0;

    worksheet.eachRow((row, rowNumber) => {

      // ------------------------------------------------------
      // Column A contains serial number for actual records.
      //
      // Therefore we only import rows where column A
      // contains a number.
      // ------------------------------------------------------

      const serialNumber = row.getCell(1).value;

      if (
        serialNumber === null ||
        serialNumber === undefined ||
        serialNumber === ""
      ) {
        return;
      }

      const serialNumberText = String(serialNumber).trim();

      // Ignore titles / headings
      if (!/^\d+$/.test(serialNumberText)) {
        return;
      }

      // ------------------------------------------------------
      // Excel columns
      //
      // A = Serial number
      // B = GN Division
      // C = Individual Name
      // D = NIC
      // E = Residence
      // F = Business Place
      // G = Registration Number
      // H = Business Nature
      // I = Business Name
      // ------------------------------------------------------

      const gnDivision = convertBamini(row.getCell(2).value);

      const individualName = convertBamini(row.getCell(3).value);

      // NIC must NOT be Bamini converted
      const nic = normalText(row.getCell(4).value);

      const residence = convertBamini(row.getCell(5).value);

      const principalPlace = convertBamini(row.getCell(6).value);

      // Registration number contains English letters/numbers
      const registrationNo = normalText(row.getCell(7).value);

      const businessNature = convertBamini(row.getCell(8).value);

      const businessName = convertBamini(row.getCell(9).value);

      records.push({
        source_sheet: worksheet.name,
        source_row: rowNumber,

        registration_no: registrationNo,
        business_name: businessName,
        business_nature: businessNature,
        principal_place: principalPlace,

        // Old Excel does not contain this information
        commencement_date: null,
        other_business_names: null,

        individual_name: individualName,
        former_name: null,

        // Old Excel does not contain these fields
        nationality: null,
        nationality_origin: null,

        residence: residence,
        other_occupation: null,

        nic: nic,
        contact_number: null,

        gn_division: gnDivision,

        // Historical records
        registration_type: "individual",
        status: "submitted"
      });

      sheetCount++;
    });

    console.log(`Records found in ${worksheet.name}: ${sheetCount}`);
    console.log("");
  }

  return records;
}


// ============================================================
// INSERT INTO TEMPORARY DATABASE TABLE
// ============================================================

async function insertRecords(records) {

  console.log("");
  console.log("==============================================");
  console.log(" DATABASE IMPORT");
  console.log("==============================================");
  console.log("");

  console.log(`Total Excel records found: ${records.length}`);
  console.log("");

  // ----------------------------------------------------------
  // Clear previous temporary import.
  //
  // IMPORTANT:
  // This only clears excel_bnr_import.
  // It DOES NOT delete anything from registrations.
  // ----------------------------------------------------------

  await pool.query(`
    TRUNCATE TABLE excel_bnr_import
    RESTART IDENTITY
  `);

  console.log("Temporary import table cleared.");
  console.log("");

  let imported = 0;

  // ----------------------------------------------------------
  // Use transaction
  // ----------------------------------------------------------

  const client = await pool.connect();

  try {

    await client.query("BEGIN");

    for (const record of records) {

      await client.query(
        `
        INSERT INTO excel_bnr_import (
          source_sheet,
          source_row,

          registration_no,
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

          registration_type,
          status
        )
        VALUES (
          $1,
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
          $16,
          $17,

          $18,
          $19
        )
        `,
        [
          record.source_sheet,
          record.source_row,

          record.registration_no,
          record.business_name,
          record.business_nature,
          record.principal_place,
          record.commencement_date,
          record.other_business_names,

          record.individual_name,
          record.former_name,
          record.nationality,
          record.nationality_origin,
          record.residence,
          record.other_occupation,

          record.nic,
          record.contact_number,
          record.gn_division,

          record.registration_type,
          record.status
        ]
      );

      imported++;
    }

    await client.query("COMMIT");

    console.log("Database transaction completed.");
    console.log("");
    console.log(`Successfully imported: ${imported}`);
    console.log("");

  } catch (error) {

    await client.query("ROLLBACK");

    console.error("");
    console.error("IMPORT FAILED");
    console.error("----------------------------------------------");
    console.error(error);
    console.error("");

    throw error;

  } finally {
    client.release();
  }
}


// ============================================================
// CHECK IMPORTED RECORDS
// ============================================================

async function showImportSummary() {

  console.log("==============================================");
  console.log(" IMPORT SUMMARY");
  console.log("==============================================");
  console.log("");

  const countResult = await pool.query(`
    SELECT COUNT(*) AS total
    FROM excel_bnr_import
  `);

  console.log(
    `Total records in temporary table: ${countResult.rows[0].total}`
  );

  console.log("");

  const sheetResult = await pool.query(`
    SELECT
      source_sheet,
      COUNT(*) AS total
    FROM excel_bnr_import
    GROUP BY source_sheet
    ORDER BY source_sheet
  `);

  console.log("Records by sheet:");
  console.table(sheetResult.rows);

  console.log("");

  // ----------------------------------------------------------
  // Show first 10 records
  // ----------------------------------------------------------

  const sampleResult = await pool.query(`
    SELECT
      import_id,
      source_sheet,
      source_row,
      registration_no,
      business_name,
      individual_name,
      nic,
      gn_division
    FROM excel_bnr_import
    ORDER BY import_id
    LIMIT 10
  `);

  console.log("First 10 imported records:");
  console.table(sampleResult.rows);

  console.log("");

  // ----------------------------------------------------------
  // Duplicate registration numbers
  // ----------------------------------------------------------

  const duplicateResult = await pool.query(`
    SELECT
      registration_no,
      COUNT(*) AS count
    FROM excel_bnr_import
    WHERE registration_no IS NOT NULL
      AND registration_no <> ''
    GROUP BY registration_no
    HAVING COUNT(*) > 1
    ORDER BY registration_no
  `);

  console.log("Duplicate registration numbers:");

  if (duplicateResult.rows.length === 0) {
    console.log("No duplicate registration numbers found.");
  } else {
    console.table(duplicateResult.rows);
  }

  console.log("");

  // ----------------------------------------------------------
  // Missing important fields
  // ----------------------------------------------------------

  const missingResult = await pool.query(`
    SELECT
      COUNT(*) FILTER (
        WHERE registration_no IS NULL
        OR registration_no = ''
      ) AS missing_registration_no,

      COUNT(*) FILTER (
        WHERE business_name IS NULL
        OR business_name = ''
      ) AS missing_business_name,

      COUNT(*) FILTER (
        WHERE individual_name IS NULL
        OR individual_name = ''
      ) AS missing_individual_name,

      COUNT(*) FILTER (
        WHERE nic IS NULL
        OR nic = ''
      ) AS missing_nic
    FROM excel_bnr_import
  `);

  console.log("Missing important fields:");
  console.table(missingResult.rows);

  console.log("");
}


// ============================================================
// MAIN
// ============================================================

async function main() {

  try {

    const records = await readExcelFile();

    if (records.length === 0) {
      throw new Error(
        "No actual Excel records were found. Please check the Excel file."
      );
    }

    await insertRecords(records);

    await showImportSummary();

    console.log("==============================================");
    console.log(" IMPORT COMPLETED SUCCESSFULLY");
    console.log("==============================================");
    console.log("");

  } catch (error) {

    console.error("");
    console.error("==============================================");
    console.error(" IMPORT FAILED");
    console.error("==============================================");
    console.error("");

    console.error(error.message);

    console.error("");

  } finally {

    await pool.end();

  }
}


// ============================================================
// RUN
// ============================================================

main();