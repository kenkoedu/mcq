import { useEffect } from "react";
import { useNavigate } from "react-router";
import { useAuth } from "~/contexts/AuthContext";

export function useRequireAuth(redirectTo = "/login") {
  const navigate = useNavigate();
  const { user, loading } = useAuth();

  useEffect(() => {
    if (!loading && !user) {
      navigate(redirectTo);
    }
  }, [loading, navigate, redirectTo, user]);

  return {
    user,
    authLoading: loading,
    isAuthenticated: !!user,
  };
}
