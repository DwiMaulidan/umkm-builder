
import {
  createContext,
  useContext,
  useState,
  useEffect,
} from "react";

import { supabase } from "../lib/supabase";
import { apiRequest } from "../services/api";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(null);
  const [user, setUser] = useState(null);
  const [business, setBusiness] = useState(null);

  const [loading, setLoading] = useState(false);
  const [authInitializing, setAuthInitializing] = useState(true);

  const clearSession = () => {
    localStorage.removeItem("umkm_token");
    localStorage.removeItem("umkm_user");
    localStorage.removeItem("umkm_business");

    setToken(null);
    setUser(null);
    setBusiness(null);
  };

  const loadProfile = async () => {
    const data = await apiRequest("/auth/me");
    const profile = data.user;

    const userData = {
      id: profile.userId,
      userId: profile.userId,
      name: profile.name,
      email: profile.email,
      role: profile.role,
    };

    const businessData = {
      id: profile.businessId,
      name: profile.businessName,
    };

    setUser(userData);
    setBusiness(businessData);

    localStorage.setItem("umkm_user", JSON.stringify(userData));
    localStorage.setItem("umkm_business", JSON.stringify(businessData));

    return {
      user: userData,
      business: businessData,
    };
  };

  // REFRESH PROFILE
  const refreshProfile = async () => {
    return await loadProfile();
  };

  // MEMULIHKAN SESSION
  useEffect(() => {
    let mounted = true;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return;

      setToken(session?.access_token || null);

      if (event === "SIGNED_OUT") {
        clearSession();
      }
    });

    const initializeAuth = async () => {
      try {
        const {
          data: { session },
          error,
        } = await supabase.auth.getSession();

        if (error) throw error;

        if (!mounted) return;

        if (!session) {
          clearSession();
          return;
        }

        setToken(session.access_token);
        await loadProfile();
      } catch (error) {
        console.error(
          "Session initialization failed:",
          error.message
        );

        if (mounted) {
          clearSession();
          await supabase.auth.signOut();
        }
      } finally {
        if (mounted) {
          setAuthInitializing(false);
        }
      }
    };

    initializeAuth();

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  // LOGIN
  const login = async (credentials) => {
    setLoading(true);

    try {
      const { data, error } =
        await supabase.auth.signInWithPassword({
          email: credentials.email,
          password: credentials.password,
        });

      if (error) throw error;

      if (!data.session) {
        throw new Error(
          "Login belum berhasil. Silakan konfirmasi email terlebih dahulu."
        );
      }

      setToken(data.session.access_token);

      const profile = await loadProfile();

      return {
        token: data.session.access_token,
        ...profile,
      };
    } finally {
      setLoading(false);
    }
  };

  // REGISTER
  const register = async (formData) => {
    setLoading(true);

    try {
      const { data, error } = await supabase.auth.signUp({
        email: formData.email.trim().toLowerCase(),
        password: formData.password,
        options: {
          data: {
            name: formData.name,
            business_name: formData.business_name,
          },
        },
      });

      if (error) throw error;

      if (!data.session) {
        return {
          needsEmailConfirmation: true,
          message:
            "Registrasi berhasil. Silakan periksa email untuk melakukan konfirmasi akun.",
        };
      }

      setToken(data.session.access_token);

      const profile = await loadProfile();

      return {
        token: data.session.access_token,
        ...profile,
        needsEmailConfirmation: false,
      };
    } finally {
      setLoading(false);
    }
  };

  // LOGOUT
  const logout = async () => {
    const { error } = await supabase.auth.signOut();

    if (error) throw error;

    clearSession();
  };

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        business,
        loading,
        authInitializing,
        isAuthenticated: Boolean(token),
        login,
        register,
        logout,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth harus digunakan di dalam AuthProvider"
    );
  }

  return context;
};
