// import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      {
        global: {
          headers: { Authorization: req.headers.get("Authorization")! },
        },
      }
    );

    const {
      data: { user },
    } = await supabaseClient.auth.getUser();

    if (!user) {
      throw new Error("User not found");
    }

    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    // Delete from public tables
    // Note: If you have ON DELETE CASCADE set up in your database,
    // deleting the user from auth.users might be enough.
    // However, to be safe and explicit, we delete related data here.
    
    // 1. Delete messages
    const { error: messagesError } = await supabaseAdmin
      .from("messages")
      .delete()
      .eq("user_id", user.id);
    if (messagesError) throw messagesError;

    // 2. Delete threads
    const { error: threadsError } = await supabaseAdmin
      .from("threads")
      .delete()
      .eq("user_id", user.id);
    if (threadsError) throw threadsError;

    // 3. Delete subscriptions
    const { error: subscriptionsError } = await supabaseAdmin
      .from("subscriptions")
      .delete()
      .eq("user_id", user.id);
    if (subscriptionsError) throw subscriptionsError;

    // 4. Delete from public.users
    const { error: publicUserError } = await supabaseAdmin
      .from("users")
      .delete()
      .eq("id", user.id);
    if (publicUserError) throw publicUserError;

    // 5. Delete from auth.users
    const { error: deleteUserError } = await supabaseAdmin.auth.admin.deleteUser(
      user.id
    );
    if (deleteUserError) throw deleteUserError;

    return new Response(JSON.stringify({ success: true }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 400,
    });
  }
});
