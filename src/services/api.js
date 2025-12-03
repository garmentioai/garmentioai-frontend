// api.js
import { supabase } from "./supabaseClient";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

// Helper function to get auth token
const getAuthToken = async () => {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  return session?.access_token || null;
};
// Register User
export const registerUser = async (email, password, name) => {
  try {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          name,
        },
        emailRedirectTo: `${window.location.origin}/auth/confirm`,
      },
    });

    if (error) throw error;

    // Always require email confirmation
    // The user will need to verify their email before they can log in
    return {
      success: true,
      data,
      requiresEmailConfirmation: true,
    };
  } catch (error) {
    return { success: false, message: error.message };
  }
};

// Login User
export const loginUser = async (email, password) => {
  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      // Special handling for unverified emails
      if (error.message.includes("Email not confirmed")) {
        return {
          success: false,
          message:
            "Please verify your email before logging in. Check your inbox for a confirmation link.",
          emailNotConfirmed: true,
          userEmail: email,
        };
      }
      throw error;
    }

    // Check if the user's email has been confirmed
    if (!data.user.email_confirmed_at) {
      // Send another confirmation email
      await supabase.auth.resend({
        type: "signup",
        email: email,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/confirm`,
        },
      });

      return {
        success: false,
        message:
          "Please verify your email before logging in. A new confirmation link has been sent to your email.",
        emailNotConfirmed: true,
        userEmail: email,
      };
    }

    return { success: true, data };
  } catch (error) {
    return { success: false, message: error.message };
  }
};

// Google Sign In
export const signInWithGoogle = async () => {
  try {
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: "google",
    });

    if (error) throw error;
    return { success: true, data };
  } catch (error) {
    return { success: false, message: error.message };
  }
};

// Request Password Reset
export const requestPasswordReset = async (email) => {
  try {
    const { data, error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });

    if (error) throw error;
    return { success: true, data };
  } catch (error) {
    return { success: false, message: error.message };
  }
};

// Reset Password with New Password
export const resetPassword = async (newPassword) => {
  try {
    const { data, error } = await supabase.auth.updateUser({
      password: newPassword,
    });

    if (error) throw error;
    return { success: true, data };
  } catch (error) {
    return { success: false, message: error.message };
  }
};

// Get User Subscription Status
export const getUserSubscription = async (userId) => {
  try {
    const { data: subscription, error } = await supabase
      .from("subscriptions")
      .select("*, plans(*)")
      .eq("user_id", userId)
      .eq("status", "active")
      .maybeSingle();

    if (error) throw error;

    return {
      success: true,
      data: subscription,
      hasActiveSubscription: !!subscription,
      planDetails: subscription?.plans || null,
      expiresAt: subscription?.current_period_end || null,
    };
  } catch (error) {
    console.error("GetUserSubscription Error:", error);
    return {
      success: false,
      message: error.message,
      hasActiveSubscription: false,
      planDetails: null,
      expiresAt: null,
    };
  }
};

// Get User Info
export const getUserInfo = async () => {
  try {
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError) throw authError;
    if (!user) throw new Error("No user found");

    let { data: userData, error: userError } = await supabase
      .from("users")
      .select("*")
      .eq("id", user.id)
      .single();

    if (userError) {
      // If user doesn't exist in the users table, create a new record
      if (userError.code === "PGRST116") {
        const { data: newUser, error: createError } = await supabase
          .from("users")
          .insert([
            {
              id: user.id,
              name: user.user_metadata?.full_name || user.email,
              profile_picture: user.user_metadata?.avatar_url,
              email: user.user_metadata?.email || user.email,
            },
          ])
          .select()
          .single();

        if (createError) throw createError;
        userData = newUser;
      } else {
        throw userError;
      }
    }

    // Get subscription data
    const { data: subscriptionData, hasActiveSubscription } =
      await getUserSubscription(user.id);

    const combinedData = {
      ...user,
      ...userData,
      name: userData?.name || user.user_metadata?.full_name || user.email,
      profile_picture:
        userData?.profile_picture || user.user_metadata?.avatar_url,
      phone: userData?.phone || "",
      age: userData?.age || "",
      gender: userData?.gender || "Male",
      marital_status: userData?.marital_status || "Single",
      about: userData?.about || "",
      subscription: subscriptionData,
      hasActiveSubscription,
    };

    return { success: true, data: combinedData };
  } catch (error) {
    console.error("GetUserInfo Error:", error);
    return {
      success: false,
      message: error.message,
      // Ensure we return a serializable error object
      error: {
        message: error.message,
        code: error.code,
      },
    };
  }
};

// Logout
export const logoutUser = async () => {
  try {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    return { success: true };
  } catch (error) {
    return { success: false, message: error.message };
  }
};

// Delete Account and All Related Data
// Delete Account and All Related Data
export const deleteAccount = async () => {
  try {
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session) {
      throw new Error("No active session");
    }

    const { data, error } = await supabase.functions.invoke("delete-account", {
      headers: {
        Authorization: `Bearer ${session.access_token}`,
      },
    });

    if (error) throw error;
    if (data?.error) throw new Error(data.error);

    return { success: true };
  } catch (error) {
    console.error("DeleteAccount Error:", error);
    return { success: false, message: error.message };
  }
};

const uploadAvatar = async (file) => {
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!file) return { success: true, publicUrl: null };

    // List existing avatar files for the user
    const { data: existingFiles } = await supabase.storage
      .from("avatars")
      .list(user.id);

    // Delete existing avatar files
    if (existingFiles?.length > 0) {
      const filesToDelete = existingFiles.map((f) => `${user.id}/${f.name}`);
      const { error: deleteError } = await supabase.storage
        .from("avatars")
        .remove(filesToDelete);

      if (deleteError) throw deleteError;
    }

    // Generate a unique filename
    const fileExt = file.type.split("/")[1];
    const fileName = `${user.id}/avatar-${Date.now()}.${fileExt}`;

    // Upload the new file
    const { error: uploadError } = await supabase.storage
      .from("avatars")
      .upload(fileName, file, {
        cacheControl: "3600",
        upsert: true,
        contentType: file.type,
      });

    if (uploadError) throw uploadError;

    // Get the public URL
    const { data } = supabase.storage.from("avatars").getPublicUrl(fileName);

    return { success: true, publicUrl: data.publicUrl };
  } catch (error) {
    console.error("Upload error:", error);
    return { success: false, message: error.message };
  }
};

export const updateUserInfoApi = async (name, email, imageFile, userData) => {
  try {
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();
    if (authError) throw authError;

    let updateData = {
      name: userData.name,
      phone: userData.phone,
      age: userData.age,
      gender: userData.gender,
      marital_status: userData.marital_status, // Make sure we use the correct field name
      about: userData.about,
    };

    // Only handle image upload if a new image is provided
    if (imageFile) {
      const uploadResult = await uploadAvatar(imageFile);
      if (!uploadResult.success) throw new Error(uploadResult.message);
      if (uploadResult.publicUrl) {
        updateData.profile_picture = uploadResult.publicUrl;
      }
    }

    const { data, error } = await supabase
      .from("users")
      .update(updateData)
      .eq("id", user.id)
      .select()
      .single();

    if (error) throw error;
    return { success: true, data };
  } catch (error) {
    return { success: false, message: error.message };
  }
};

// Get All Conversations (Threads)
export const getAllConversations = async () => {
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) throw new Error("No user found");

    const { data, error } = await supabase
      .from("threads")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (error) throw error;
    return { success: true, data };
  } catch (error) {
    return { success: false, message: error.message };
  }
};

// Delete All Conversations (Threads)
export const deleteAllConversations = async () => {
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) throw new Error("No user found");

    const { error } = await supabase
      .from("threads")
      .delete()
      .eq("user_id", user.id);

    if (error) throw error;
    return { success: true };
  } catch (error) {
    return { success: false, message: error.message };
  }
};

// Get Conversation by ID (Get Messages by Thread ID)
export const getConversationById = async (id) => {
  try {
    const { data, error } = await supabase
      .from("messages")
      .select("*")
      .eq("thread_id", id)
      .order("created_at", { ascending: true });

    if (error) throw error;
    return { success: true, data };
  } catch (error) {
    return { success: false, message: error.message };
  }
};

// Delete Conversation by ID (Delete Thread)
export const deleteConversationById = async (id) => {
  try {
    const { error } = await supabase.from("threads").delete().eq("id", id);

    if (error) throw error;
    return { success: true };
  } catch (error) {
    return { success: false, message: error.message };
  }
};

// Update Conversation by ID (Update Thread Name)
export const updateConversationById = async (id, newName) => {
  try {
    const { data, error } = await supabase
      .from("threads")
      .update({ name: newName })
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;
    return { success: true, data };
  } catch (error) {
    return { success: false, message: error.message };
  }
};

// Create Conversation
export const createConversation = async (initialMessage) => {
  try {
    const threadName =
      initialMessage.length > 32
        ? `${initialMessage.slice(0, 32)}...`
        : initialMessage;

    const token = await getAuthToken();

    if (!token) {
      throw new Error("No authentication token available");
    }

    const response = await fetch(`${API_BASE_URL}/api/createthread`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",
      body: JSON.stringify({
        thread_name: threadName,
        access_token: token,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(
        `Error: ${response.status} - ${errorData.error || "Unknown error"}`
      );
    }

    const data = await response.json();
    return data.response || data;
  } catch (error) {
    console.error("createConversation error:", error);
    throw error;
  }
};

// send message to the conversation
export const sendMessageToConversation = async (threadId, message) => {
  const token = await getAuthToken();
  const resp = await fetch(`${API_BASE_URL}/api/sendmessage`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      thread_id: threadId,
      role: "user",
      content: message,
      access_token: token,
    }),
  });
  if (!resp.ok) {
    const err = await resp.json();
    throw new Error(err.error || "Failed to send message");
  }
  return resp.json();
};

// Stream assistant responses via Server-Sent Events
export const streamAssistant = async (threadId, onUpdate, onDone, onError) => {
  const token = await getAuthToken();
  const evtSource = new EventSource(
    `${API_BASE_URL}/api/stream?thread_id=${threadId}&access_token=${token}`,
    { withCredentials: true }
  );
  evtSource.onmessage = (e) => {
    if (e.data === "[DONE]") {
      evtSource.close();
      onDone();
    } else {
      const { content } = JSON.parse(e.data);
      onUpdate(content);
    }
  };
  evtSource.onerror = (err) => {
    evtSource.close();
    onError(err);
  };
  return () => evtSource.close();
};

// ============================================
// Stripe Payment Integration Functions
// ============================================

// Create Stripe Checkout Session
export const createCheckoutSession = async (
  planId,
  billingCycle = "monthly"
) => {
  try {
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session) {
      throw new Error("No active session");
    }

    const { data, error } = await supabase.functions.invoke(
      "create-checkout-session",
      {
        body: { planId, billingCycle },
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      }
    );

    if (error) throw error;

    return {
      success: true,
      data: data.session,
      url: data.session.url,
    };
  } catch (error) {
    console.error("CreateCheckoutSession Error:", error);
    return {
      success: false,
      message: error.message,
    };
  }
};

// Create Customer Portal Session
export const createCustomerPortalSession = async (customerId, returnUrl) => {
  try {
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session) {
      throw new Error("No active session");
    }

    const { data, error } = await supabase.functions.invoke(
      "create-customer-portal-session",
      {
        body: {
          customerId,
          returnUrl: returnUrl || window.location.origin,
        },
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      }
    );

    if (error) throw error;

    return {
      success: true,
      url: data.url,
    };
  } catch (error) {
    console.error("CreateCustomerPortalSession Error:", error);
    return {
      success: false,
      message: error.message,
    };
  }
};

// Get all available subscription plans
export const getSubscriptionPlans = async () => {
  try {
    const { data, error } = await supabase
      .from("plans")
      .select("*")
      .order("price_monthly", { ascending: true });

    if (error) throw error;

    return {
      success: true,
      data,
    };
  } catch (error) {
    console.error("GetSubscriptionPlans Error:", error);
    return {
      success: false,
      message: error.message,
      data: [],
    };
  }
};

// Cancel subscription
export const cancelSubscription = async (subscriptionId) => {
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      throw new Error("No user found");
    }

    // Get the subscription details to get the customer ID
    const { data: subscription, error: subError } = await supabase
      .from("subscriptions")
      .select("stripe_customer_id")
      .eq("stripe_subscription_id", subscriptionId)
      .eq("user_id", user.id)
      .single();

    if (subError) throw subError;

    if (!subscription) {
      throw new Error("Subscription not found");
    }

    // Redirect to customer portal to manage subscription
    const portalResult = await createCustomerPortalSession(
      subscription.stripe_customer_id,
      `${window.location.origin}/settings`
    );

    return portalResult;
  } catch (error) {
    console.error("CancelSubscription Error:", error);
    return {
      success: false,
      message: error.message,
    };
  }
};

// Get subscription details with plan information
export const getSubscriptionDetails = async (userId) => {
  try {
    const { data, error } = await supabase
      .from("subscriptions")
      .select(
        `
        *,
        plans (
          id,
          name,
          description,
          price_monthly,
          price_yearly,
          features
        )
      `
      )
      .eq("user_id", userId)
      .eq("status", "active")
      .maybeSingle();

    if (error) throw error;

    return {
      success: true,
      data,
      hasActiveSubscription: !!data,
    };
  } catch (error) {
    console.error("GetSubscriptionDetails Error:", error);
    return {
      success: false,
      message: error.message,
      hasActiveSubscription: false,
      data: null,
    };
  }
};
