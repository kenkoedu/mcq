import type { User } from "@supabase/supabase-js";

export interface UserData {
  uid: string;
  email?: string;
  role: "user" | "admin";
  createdAt?: number;
  displayName?: string;
}

const decodeBase64Url = (value: string): string | null => {
  try {
    const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");

    if (typeof atob !== "function") return null;
    return atob(padded);
  } catch {
    return null;
  }
};

const getJwtBody = (
  accessToken: string | null | undefined,
): Record<string, unknown> | null => {
  if (!accessToken) return null;

  const [, payload] = accessToken.split(".");
  if (!payload) return null;

  const decodedPayload = decodeBase64Url(payload);
  if (!decodedPayload) return null;

  try {
    return JSON.parse(decodedPayload) as Record<string, unknown>;
  } catch {
    return null;
  }
};

export const getRoleFromAccessToken = (
  accessToken: string | null | undefined,
): string | null => {
  const body = getJwtBody(accessToken);
  if (!body) return null;

  return typeof body.user_role === "string" ? body.user_role : null;
};

const toRole = (accessToken: string | null | undefined): "user" | "admin" => {
  const userRole = getRoleFromAccessToken(accessToken);
  return userRole === "admin" ? "admin" : "user";
};

export const extractUserData = (
  user: User | null,
  accessToken?: string | null,
): UserData | null => {
  if (!user) return null;

  return {
    uid: user.id,
    email: user.email,
    role: toRole(accessToken),
    displayName:
      (user.user_metadata?.full_name as string | undefined) ??
      (user.user_metadata?.name as string | undefined),
    createdAt: user.created_at ? Date.parse(user.created_at) : undefined,
  };
};

export const isAdmin = (userData: UserData | null): boolean =>
  userData?.role === "admin";
