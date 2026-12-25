import { User } from "./User";

export const ACCOUNT_AUTH_URL =
  "https://lbnprwqtfimzurfhmkir.supabase.co/functions/v1/account-auth";

export type AccountAuthPayload = {
  user?: {
    id?: number | string;
    username?: string | null;
    email?: string | null;
    display_name?: string | null;
    displayName?: string | null;
    avatar_url?: string | null;
    avatarUrl?: string | null;
    role?: string | null;
  };
  token?: string;
  error?: string;
  message?: string;
};

export function getStoredAccountToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem("insta_as_session_token");
}

export function clearStoredAccountToken(): void {
  if (typeof window !== "undefined") {
    window.localStorage.removeItem("insta_as_session_token");
  }
}

export async function callAccountAuth(
  body: Record<string, unknown>,
  token?: string | null
): Promise<AccountAuthPayload> {
  const response = await fetch(ACCOUNT_AUTH_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
    cache: "no-store",
  });

  const payload = (await response.json().catch(() => ({}))) as AccountAuthPayload;
  if (!response.ok) {
    throw new Error(payload.error || payload.message || "درخواست ورود ناموفق بود.");
  }
  return payload;
}

export function mapAccountAuthUser(raw: AccountAuthPayload["user"], fallbackUsername = ""): User {
  if (!raw || raw.id === undefined || raw.id === null) {
    throw new Error("اطلاعات حساب از سرور کامل دریافت نشد.");
  }

  const username = raw.username || fallbackUsername;
  return {
    id: Number(raw.id),
    email: raw.email || (username ? `${username}@insta-as.local` : ""),
    displayName: raw.display_name || raw.displayName || username || "INSTA AS User",
    avatarUrl: raw.avatar_url || raw.avatarUrl || null,
    role: raw.role === "admin" ? "admin" : "user",
  };
}
