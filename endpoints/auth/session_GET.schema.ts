import { z } from "zod";
import superjson from "superjson";
import { User } from "../../helpers/User";
import {
  callAccountAuth,
  clearStoredAccountToken,
  getStoredAccountToken,
  mapAccountAuthUser,
} from "../../helpers/supabaseAccountAuth";

export const schema = z.object({});

export type OutputType =
  | { user: User }
  | { error: string };

export const getSession = async (
  _body: z.infer<typeof schema> = {},
  init?: RequestInit
): Promise<OutputType> => {
  const token = getStoredAccountToken();

  if (token) {
    try {
      const result = await callAccountAuth({ action: "session" }, token);
      if (result.user) {
        return { user: mapAccountAuthUser(result.user) };
      }
    } catch {
      clearStoredAccountToken();
    }
  }

  // Keep the existing Google/Floot session path working.
  const response = await fetch(`/_api/auth/session`, {
    method: "GET",
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
    credentials: "include",
  });

  const text = await response.text();
  if (!response.ok) {
    try {
      return superjson.parse<OutputType>(text);
    } catch {
      return { error: "Not authenticated" };
    }
  }
  return superjson.parse<OutputType>(text);
};
