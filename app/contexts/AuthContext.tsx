import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import type { ReactNode } from "react";
import type {
  AuthChangeEvent,
  RealtimePostgresChangesPayload,
  Session,
  User,
} from "@supabase/supabase-js";
import { supabase } from "~/supabaseClient";
import {
  extractUserData,
  getRoleFromAccessToken,
  isAdmin as isAdminUser,
  type UserData,
} from "~/utils/userService";

interface AuthContextType {
  user: User | null;
  userData: UserData | null;
  loading: boolean;
  logout: () => Promise<void>;
  isAdmin: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

type UserRoleRow = Record<string, unknown>;

const readRoleFromRow = (
  row: UserRoleRow | null | undefined,
): string | null => {
  if (!row) return null;
  return typeof row.user_role === "string" ? row.user_role : null;
};

const readUserIdFromRow = (
  row: UserRoleRow | null | undefined,
): string | null => {
  if (!row) return null;

  const userId = row.user_id ?? row.uid;
  return typeof userId === "string" ? userId : null;
};

const clearSupabaseAuthStorage = () => {
  if (typeof window === "undefined") return;

  const removeMatchingKeys = (storage: Storage) => {
    const keysToRemove: string[] = [];

    for (let i = 0; i < storage.length; i += 1) {
      const key = storage.key(i);
      if (!key) continue;

      if (
        key.startsWith("sb-") ||
        key.includes("-auth-token") ||
        key.includes("supabase.auth.token")
      ) {
        keysToRemove.push(key);
      }
    }

    for (const key of keysToRemove) {
      storage.removeItem(key);
    }
  };

  removeMatchingKeys(window.localStorage);
  removeMatchingKeys(window.sessionStorage);
};

export const AuthProvider: React.FC<{ children: ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [userData, setUserData] = useState<UserData | null>(null);
  const [loading, setLoading] = useState(true);
  const [accessTokenRole, setAccessTokenRole] = useState<string | null>(null);

  const setAuthSession = (session: Session | null) => {
    const currentUser = session?.user ?? null;
    const currentAccessToken = session?.access_token ?? null;

    setUser(currentUser);
    setUserData(extractUserData(currentUser, currentAccessToken));
    setAccessTokenRole(getRoleFromAccessToken(currentAccessToken));
  };

  useEffect(() => {
    const hydrateSession = async () => {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();

        setAuthSession(session ?? null);
      } catch (err) {
        console.error("Error hydrating auth session:", err);
        setAuthSession(null);
      } finally {
        setLoading(false);
      }
    };

    void hydrateSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      (_event: AuthChangeEvent, session: Session | null) => {
        setAuthSession(session);
        setLoading(false);
      },
    );

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const logout = async () => {
    await supabase.auth.signOut();
    setAuthSession(null);
  };

  const forceLogoutAndClearSession = useCallback(async () => {
    try {
      await supabase.auth.signOut({ scope: "local" });
    } catch (err) {
      console.error("Error during forced logout:", err);
    } finally {
      clearSupabaseAuthStorage();
      setAuthSession(null);

      if (
        typeof window !== "undefined" &&
        window.location.pathname !== "/login"
      ) {
        window.location.assign("/login");
      }
    }
  }, []);

  useEffect(() => {
    if (!user?.id) return;

    const channel = supabase
      .channel(`user-roles-watch-${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "user_roles",
        },
        (payload: RealtimePostgresChangesPayload<UserRoleRow>) => {
          const previousUserId = readUserIdFromRow(payload.old);
          const nextUserId = readUserIdFromRow(payload.new);
          const belongsToCurrentUser =
            previousUserId === user.id || nextUserId === user.id;

          if (!belongsToCurrentUser) return;

          const previousRole = readRoleFromRow(payload.old);
          const nextRole = readRoleFromRow(payload.new);

          if (accessTokenRole && nextRole && accessTokenRole !== nextRole) {
            void forceLogoutAndClearSession();
            return;
          }

          if (previousRole && nextRole && previousRole !== nextRole) {
            void forceLogoutAndClearSession();
          }
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [accessTokenRole, forceLogoutAndClearSession, user?.id]);

  const isAdmin = isAdminUser(userData);

  return (
    <AuthContext.Provider value={{ user, userData, loading, logout, isAdmin }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
