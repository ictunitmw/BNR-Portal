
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
    // Support GET and POST
    if (req.method !== "GET" && req.method !== "POST") {
      return jsonResponse(
        { error: "Method not allowed" },
        405
      );
    }

    // Verify signed-in user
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

    const authClient = createClient(supabaseUrl, anonKey);

    const { data: userData, error: authError } =
      await authClient.auth.getUser(token);

    if (authError || !userData.user) {
      return jsonResponse(
        { error: "Invalid or expired session" },
        401
      );
    }

    // Server-side database client
    const adminClient = createClient(
      supabaseUrl,
      serviceRoleKey
    );

    // =====================================================
    // GET: Retrieve all registrations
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
    // POST: Read requested action
    // =====================================================

    const body = await req.json();
    const action = body.action;

    const registrationId = Number(body.id);

    // =====================================================
    // GET ONE REGISTRATION
    // =====================================================

    if (action === "get_one") {
      if (!Number.isSafeInteger(registrationId) || registrationId <= 0) {
        return jsonResponse({ error: "Invalid registration ID." }, 400);
      }

      const { data: registration, error } = await adminClient
        .from("registrations")
        .select("*")
        .eq("id", registrationId)
        .maybeSingle();

      if (error) throw error;

      if (!registration) {
        return jsonResponse({ error: "Registration not found." }, 404);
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
        return jsonResponse({ error: "Registration data is required." }, 400);
      }

      const { data, error } = await adminClient.rpc(
        "save_registration_draft",
        {
          p_registration_id: null,
          p_payload: body.payload,
        }
      );

      if (error) throw error;

      return jsonResponse({ id: data, message: "Draft created successfully." });
    }

    // =====================================================
    // UPDATE AN EXISTING DRAFT
    // =====================================================

    if (action === "update_draft") {
      if (!Number.isSafeInteger(registrationId) || registrationId <= 0) {
        return jsonResponse({ error: "Invalid registration ID." }, 400);
      }

      if (!body.payload) {
        return jsonResponse({ error: "Registration data is required." }, 400);
      }

      const { data, error } = await adminClient.rpc(
        "save_registration_draft",
        {
          p_registration_id: registrationId,
          p_payload: body.payload,
        }
      );

      if (error) throw error;

      return jsonResponse({ id: data, message: "Draft updated successfully." });
    }

    // =====================================================
    // SUBMIT REGISTRATION
    // =====================================================

    if (action === "submit") {
      if (!Number.isSafeInteger(registrationId) || registrationId <= 0) {
        return jsonResponse({ error: "Invalid registration ID." }, 400);
      }

      const { data, error } = await adminClient.rpc(
        "submit_registration",
        {
          p_registration_id: registrationId,
        }
      );

      if (error) throw error;

      return jsonResponse({
        id: data,
        message: "Registration submitted successfully.",
      });
    }

    // =====================================================
    // DELETE A DRAFT ONLY
    // =====================================================

    if (action === "delete_draft") {
      if (!Number.isSafeInteger(registrationId) || registrationId <= 0) {
        return jsonResponse({ error: "Invalid registration ID." }, 400);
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

    return jsonResponse(
      { error: `Unknown action: ${action}` },
      400
    );

  } catch (error) {
    console.error("Registration function error:", error);

    return jsonResponse(
      {
        error: error instanceof Error
          ? error.message
          : "Internal server error",
      },
      500
    );
  }
});
