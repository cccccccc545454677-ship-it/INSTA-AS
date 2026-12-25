import { z } from "zod";
import { User } from "../../helpers/User";
import {
  callAccountAuth,
  mapAccountAuthUser,
} from "../../helpers/supabaseAccountAuth";

export const schema = z.object({
  username: z
    .string()
    .regex(/^[0-9]{4,20}$/, "نام کاربری باید ۴ تا ۲۰ رقم باشد"),
  password: z.string().min(1, "رمز عبور را وارد کن"),
});

export type OutputType = {
  user: User;
};

export const postLogin = async (
  body: z.infer<typeof schema>,
  _init?: RequestInit
): Promise<OutputType> => {
  const validatedInput = schema.parse(body);
  const result = await callAccountAuth({
    action: "login",
    username: validatedInput.username,
    password: validatedInput.password,
  });

  if (!result.token || !result.user) {
    throw new Error(result.error || "ورود انجام نشد. دوباره تلاش کن.");
  }

  if (typeof window !== "undefined") {
    window.localStorage.setItem("insta_as_session_token", result.token);
  }

  return {
    user: mapAccountAuthUser(result.user, validatedInput.username),
  };
};
