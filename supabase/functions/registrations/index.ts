
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

function jsonResponse(data: unknown, status = 200) {
  return Response.json(data, {
    status,
    headers: corsHeaders,
  });
}

Deno.serve(async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    // =====================================================
    // CHECK REQUEST METHOD
    // =====================================================

    if (req.method !== "GET" && req.method !== "POST") {
      return jsonResponse(
        { error: "Method not allowed" },
        405
      );
    }

    // =====================================================
    // VERIFY SIGNED-IN USER
    // =====================================================

    const authHeader = req.headers.get("Authorization");

    if (!authHeader?.startsWith("Bearer ")) {
      return jsonResponse(
        { error: "Authentication required" },
        401
      );
    }

    const token = authHeader.substring(7);

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    const authClient = createClient(
      supabaseUrl,
      anonKey
    );

    const { data: userData, error: authError } =
      await authClient.auth.getUser(token);

    if (authError || !userData.user) {
      return jsonResponse(
        { error: "Invalid or expired session" },
        401
      );
    }

    // =====================================================
    // SERVER-SIDE DATABASE CLIENT
    // =====================================================

    const adminClient = createClient(
      supabaseUrl,
      serviceRoleKey
    );

    // =====================================================
    // GET: RETRIEVE ALL REGISTRATIONS
    // =====================================================

    if (req.method === "GET") {
      const { data, error } = await adminClient
        .from("registrations")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;

      return jsonResponse(data);
    }

    // =====================================================
    // POST: READ REQUESTED ACTION
    // =====================================================

    const body = await req.json();
    const action = body.action;

    const registrationId = Number(
      body.registration_id ?? body.id
    );

    // =====================================================
    // GET ALL AMENDMENTS FOR A REGISTRATION
    // =====================================================

    if (action === "get_amendments") {
      if (
        !Number.isSafeInteger(registrationId) ||
        registrationId <= 0
      ) {
        return jsonResponse(
          { error: "Invalid registration ID." },
          400
        );
      }

      const { data, error } = await adminClient
        .from("registration_amendments")
        .select("*")
        .eq("registration_id", registrationId)
        .order("notified_date", { ascending: false });

      if (error) throw error;

      return jsonResponse(data || []);
    }

    // =====================================================
    // GET ALL AMENDED BR RECORDS
    // =====================================================

    if (action === "get_amended_records") {
      const { data: amendments, error: amendmentError } =
        await adminClient
          .from("registration_amendments")
          .select("id, registration_id, notified_date")
          .order("notified_date", { ascending: false });

      if (amendmentError) throw amendmentError;

      if (!amendments || amendments.length === 0) {
        return jsonResponse([]);
      }

      const registrationIds = [
        ...new Set(
          amendments.map((item) => item.registration_id)
        ),
      ];

      const { data: registrations, error: registrationError } =
        await adminClient
          .from("registrations")
          .select("id, registration_no")
          .in("id", registrationIds);

      if (registrationError) throw registrationError;

      const registrationMap = new Map(
        (registrations || []).map((item) => [
          item.id,
          item.registration_no,
        ])
      );

      const result = amendments.map((item) => ({
        id: item.id,
        registration_id: item.registration_id,
        registration_no:
          registrationMap.get(item.registration_id) || "-",
        notified_date: item.notified_date,
      }));

      return jsonResponse(result);
    }

    // =====================================================
    // GET ONE REGISTRATION
    // =====================================================

    if (action === "get_one") {
      if (
        !Number.isSafeInteger(registrationId) ||
        registrationId <= 0
      ) {
        return jsonResponse(
          { error: "Invalid registration ID." },
          400
        );
      }

      const { data: registration, error } = await adminClient
        .from("registrations")
        .select("*")
        .eq("id", registrationId)
        .maybeSingle();

      if (error) throw error;

      if (!registration) {
        return jsonResponse(
          { error: "Registration not found." },
          404
        );
      }

      const { data: partners, error: partnerError } =
        await adminClient
          .from("partnership_partners")
          .select("*")
          .eq("registration_id", registrationId)
          .order("partner_no", { ascending: true });

      if (partnerError) throw partnerError;

      return jsonResponse({
        ...registration,
        partners: partners || [],
      });
    }

    // =====================================================
    // GET ALL DRAFTS
    // =====================================================

    if (action === "get_drafts") {
      const { data, error } = await adminClient
        .from("registrations")
        .select(
          "id, registration_no, registration_type, business_name, business_nature, status, created_at, updated_at"
        )
        .eq("status", "DRAFT")
        .order("updated_at", { ascending: false });

      if (error) throw error;

      return jsonResponse(data || []);
    }

    // =====================================================
    // CREATE A NEW DRAFT
    // =====================================================

    if (action === "create_draft") {
      if (!body.payload) {
        return jsonResponse(
          { error: "Registration data is required." },
          400
        );
      }

      const { data, error } = await adminClient.rpc(
        "save_registration_draft",
        {
          p_registration_id: null,
          p_payload: body.payload,
        }
      );

      if (error) throw error;

      return jsonResponse({
        id: data,
        message: "Draft created successfully.",
      });
    }

    // =====================================================
    // UPDATE AN EXISTING DRAFT
    // =====================================================

    if (action === "update_draft") {
      if (
        !Number.isSafeInteger(registrationId) ||
        registrationId <= 0
      ) {
        return jsonResponse(
          { error: "Invalid registration ID." },
          400
        );
      }

      if (!body.payload) {
        return jsonResponse(
          { error: "Registration data is required." },
          400
        );
      }

      const { data, error } = await adminClient.rpc(
        "save_registration_draft",
        {
          p_registration_id: registrationId,
          p_payload: body.payload,
        }
      );

      if (error) throw error;

      return jsonResponse({
        id: data,
        message: "Draft updated successfully.",
      });
    }

    // =====================================================
    // SUBMIT REGISTRATION
    // SAVE REGISTRATION NUMBER + FINAL SUBMISSION
    // =====================================================

    if (action === "submit") {
      if (
        !Number.isSafeInteger(registrationId) ||
        registrationId <= 0
      ) {
        return jsonResponse(
          { error: "Invalid registration ID." },
          400
        );
      }

      // Read registration number entered in Review page
      const registrationNo =
        typeof body.registration_no === "string"
          ? body.registration_no.trim()
          : "";

        // Validate registration number when provided
if (
  registrationNo &&
  !/^[A-Za-z0-9/-]+$/.test(registrationNo)
) {
  return jsonResponse(
    {
      error:
        "Registration number can contain only letters, numbers, / and -.",
    },
    400
  );
}

      

      // Confirm that registration exists
      const { data: existingRegistration, error: fetchError } =
        await adminClient
          .from("registrations")
          .select("id, status, registration_no")
          .eq("id", registrationId)
          .maybeSingle();

      if (fetchError) throw fetchError;

      if (!existingRegistration) {
        return jsonResponse(
          { error: "Registration not found." },
          404
        );
      }

      // Save the entered registration number before submission.
      // If the textbox is empty, retain the existing DB value.
      if (registrationNo) {
        const { error: updateError } = await adminClient
          .from("registrations")
          .update({
            registration_no: registrationNo,
          })
          .eq("id", registrationId);

        if (updateError) throw updateError;
      }

      // Run the existing PostgreSQL submission function
      const { data, error } = await adminClient.rpc(
        "submit_registration",
        {
          p_registration_id: registrationId,
        }
      );

      if (error) throw error;

      // Retrieve the final saved registration number
      const { data: submittedRegistration, error: readError } =
        await adminClient
          .from("registrations")
          .select("id, registration_no, status, submitted_at")
          .eq("id", registrationId)
          .single();

      if (readError) throw readError;

      return jsonResponse({
        id: data,
        message: "Registration submitted successfully.",
        registration: submittedRegistration,
      });
    }

    // =====================================================
    // DELETE A DRAFT ONLY
    // =====================================================

    if (action === "delete_draft") {
      if (
        !Number.isSafeInteger(registrationId) ||
        registrationId <= 0
      ) {
        return jsonResponse(
          { error: "Invalid registration ID." },
          400
        );
      }

      const { data, error } = await adminClient.rpc(
        "delete_registration_draft",
        {
          p_registration_id: registrationId,
        }
      );

      if (error) throw error;

      return jsonResponse({
        id: data,
        message: "Draft deleted successfully.",
      });
    }

    // =====================================================
    // SAVE BR AMENDMENT NOTIFICATION DATE
    // =====================================================

    if (action === "save_amendment") {
      if (
        !Number.isSafeInteger(registrationId) ||
        registrationId <= 0
      ) {
        return jsonResponse(
          { error: "Invalid registration ID." },
          400
        );
      }

      const notifiedDate = String(
        body.notified_date || ""
      );

      if (!/^\d{4}-\d{2}-\d{2}$/.test(notifiedDate)) {
        return jsonResponse(
          {
            error:
              "Please provide a valid notification date.",
          },
          400
        );
      }

      const parsedDate = new Date(
        `${notifiedDate}T00:00:00Z`
      );

      if (
        Number.isNaN(parsedDate.getTime()) ||
        parsedDate.toISOString().slice(0, 10) !== notifiedDate
      ) {
        return jsonResponse(
          { error: "Invalid notification date." },
          400
        );
      }

      const { data: registration, error: registrationError } =
        await adminClient
          .from("registrations")
          .select("id, status")
          .eq("id", registrationId)
          .maybeSingle();

      if (registrationError) throw registrationError;

      if (!registration) {
        return jsonResponse(
          { error: "Registration not found." },
          404
        );
      }

      if (
        registration.status?.toUpperCase() !== "SUBMITTED"
      ) {
        return jsonResponse(
          {
            error:
              "Only submitted registrations can have amendments.",
          },
          400
        );
      }

      const { data, error } = await adminClient
        .from("registration_amendments")
        .insert({
          registration_id: registrationId,
          notified_date: notifiedDate,
          created_by: userData.user.id,
        })
        .select()
        .single();

      if (error) throw error;

      return jsonResponse({
        message:
          "Amendment notification saved successfully.",
        amendment: data,
      });
    }

    // =====================================================
    // UNKNOWN ACTION
    // =====================================================

    return jsonResponse(
      { error: `Unknown action: ${action}` },
      400
    );

  } catch (error) {
    console.error(
      "Registration function error:",
      error
    );

    return jsonResponse(
      {
        error:
          error instanceof Error
            ? error.message
            : "Internal server error",
      },
      500
    );
  }
});
