import {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
} from "react";
import {
  loginUser,
  registerUser,
  logoutUser,
  getUserInfo,
  signInWithGoogle,
  deleteAccount as deleteAccountApi,
} from "../services/api";
import { supabase } from "../services/supabaseClient";
import type { AuthChangeEvent, Session } from "@supabase/supabase-js";

interface AuthContextType {
  user: User | null;
  loading: boolean;
  isAuthenticated: boolean;
  login: (
    email: string,
    password: string
  ) => Promise<{ success: boolean; message?: string }>;
  signup: (
    name: string,
    email: string,
    password: string
  ) => Promise<{ success: boolean; message?: string }>;
  logout: () => Promise<void>;
  loginWithGoogle: () => Promise<{ success: boolean; message?: string }>;
  updateProfile: (updates: Partial<User>) => void;
  refreshUser: () => Promise<void>;
  hasActiveSubscription: boolean;
  loadingSubscription: boolean;
  deleteAccount: () => Promise<{ success: boolean; message?: string }>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export interface User {
  id: string;
  name: string;
  email: string;
  profile_picture?: string;
  phone?: string;
  age?: number;
  gender?: string;
  marital_status?: string;
  about?: string;
  hasActiveSubscription?: boolean;
  subscription?: any;
  created_at?: string;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [hasActiveSubscription, setHasActiveSubscription] = useState(false);
  const [loadingSubscription, setLoadingSubscription] = useState(true);

  useEffect(() => {
    const initializeAuth = async () => {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (session?.user) {
          await fetchUserData();
          setIsAuthenticated(true);
        } else {
          setIsAuthenticated(false);
          setUser(null);
          setLoadingSubscription(false); // No user, no subscription to load
        }
      } catch (error) {
        console.error("Error initializing auth:", error);
        setIsAuthenticated(false);
        setUser(null);
        setLoadingSubscription(false);
      } finally {
        setLoading(false);
      }
    };

    initializeAuth();

    const {
      data: { subscription: authSubscription },
    } = supabase.auth.onAuthStateChange(
      async (event: AuthChangeEvent, session: Session | null) => {
        if (event === "SIGNED_IN" && session?.user) {
          fetchUserData().catch((e) =>
            console.error("fetchUserData error:", e)
          );
          setIsAuthenticated(true);
        } else if (event === "SIGNED_OUT") {
          setIsAuthenticated(false);
          setUser(null);
        }
      }
    );

    return () => {
      authSubscription.unsubscribe();
    };
  }, []);

  const fetchUserData = async () => {
    setLoadingSubscription(true);
    try {
      const result = await getUserInfo();
      if (result.success && result.data) {
        setUser({
          id: result.data.id,
          name: result.data.name || result.data.email,
          email: result.data.email,
          profile_picture: result.data.profile_picture,
          phone: result.data.phone,
          age: result.data.age,
          gender: result.data.gender,
          marital_status: result.data.marital_status,
          about: result.data.about,
          hasActiveSubscription: result.data.hasActiveSubscription,
          subscription: result.data.subscription,
          created_at: result.data.created_at,
        });
        setHasActiveSubscription(result.data.hasActiveSubscription);
      } else {
        setHasActiveSubscription(false);
      }
    } finally {
      setLoadingSubscription(false);
    }
  };

  const login = async (email: string, password: string) => {
    try {
      const result = await loginUser(email, password);

      if (result.success) {
        setIsAuthenticated(true);
        await fetchUserData();
        return { success: true };
      }

      return {
        success: false,
        message:
          result.message || "Login failed. Please check your credentials.",
      };
    } catch (error: any) {
      return {
        success: false,
        message: error.message || "An error occurred during login.",
      };
    }
  };

  const signup = async (name: string, email: string, password: string) => {
    try {
      const result = await registerUser(email, password, name);

      if (result.success) {
        if (result.requiresEmailConfirmation) {
          return {
            success: true,
            message:
              "Registration successful! Please check your email to verify your account.",
          };
        }
        await fetchUserData();
        return { success: true };
      }

      return {
        success: false,
        message: result.message || "Signup failed. Please try again.",
      };
    } catch (error: any) {
      return {
        success: false,
        message: error.message || "An error occurred during signup.",
      };
    }
  };

  const loginWithGoogle = async () => {
    try {
      const result = await signInWithGoogle();

      if (result.success) {
        return { success: true };
      }

      return {
        success: false,
        message: result.message || "Google sign-in failed.",
      };
    } catch (error: any) {
      return {
        success: false,
        message: error.message || "An error occurred during Google sign-in.",
      };
    }
  };

  const logout = async () => {
    try {
      await logoutUser();
      setUser(null);
      setIsAuthenticated(false);
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  const updateProfile = (updates: Partial<User>) => {
    if (user) {
      setUser({ ...user, ...updates });
    }
  };

  const refreshUser = async () => {
    await fetchUserData();
  };

  const deleteAccount = async () => {
    try {
      const result = await deleteAccountApi();
      if (result.success) {
        await logout();
      }
      return {
        success: result.success,
        message: result.message,
      };
    } catch (error: any) {
      return {
        success: false,
        message:
          error?.message ||
          "An unexpected error occurred while deleting account.",
      };
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated,
        login,
        signup,
        logout,
        loginWithGoogle,
        updateProfile,
        refreshUser,
        hasActiveSubscription,
        loadingSubscription,
        deleteAccount,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
