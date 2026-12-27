import { User } from "./User";
import { postRegister } from "../endpoints/auth/register_with_password_POST.schema";
import { postLogin } from "../endpoints/auth/login_with_password_POST.schema";

export async function registerInstaAccount(username: string, password: string): Promise<User> {
  const result = await postRegister({ username, password });
  return { ...result.user, username };
}

export async function loginInstaAccount(username: string, password: string): Promise<User> {
  const result = await postLogin({ username, password });
  return { ...result.user, username };
}
