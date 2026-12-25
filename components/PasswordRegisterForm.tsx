import React, { useState } from "react";
import { useNavigate } from "react-router";
import * as z from "zod";
import {
  Form,
  FormControl,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
  useForm,
} from "./Form";
import { Input } from "./Input";
import { Button } from "./Button";
import { Spinner } from "./Spinner";
import styles from "./PasswordRegisterForm.module.css";
import { useAuth } from "../helpers/useAuth";
import {
  schema,
  postRegister,
} from "../endpoints/auth/register_with_password_POST.schema";

export type RegisterFormData = z.infer<typeof schema>;

interface PasswordRegisterFormProps {
  className?: string;
  defaultValues?: Partial<RegisterFormData>;
  language?: "fa" | "en";
}

export const PasswordRegisterForm: React.FC<PasswordRegisterFormProps> = ({
  className,
  defaultValues,
  language = "fa",
}) => {
  const tx = (fa: string, en: string) => language === "en" ? en : fa;
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { onLogin } = useAuth();
  const navigate = useNavigate();

  const form = useForm({
    schema,
    defaultValues: defaultValues || { username: "", password: "" },
  });

  const handleSubmit = async (data: RegisterFormData) => {
    setError(null);
    setIsLoading(true);
    try {
      const result = await postRegister(data);
      onLogin(result.user);
      navigate("/");
    } catch (err) {
      console.error("Registration error:", err);
      setError(
        err instanceof Error
          ? err.message
          : tx("ثبت‌نام ناموفق بود. دوباره تلاش کن.", "Registration failed. Please try again.")
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Form {...form}>
      {error && <div className={styles.errorMessage}>{error}</div>}
      <form
        onSubmit={form.handleSubmit((data) => handleSubmit(data as RegisterFormData))}
        className={`${styles.form} ${className || ""}`}
      >
        <FormItem name="username">
          <FormLabel>{tx("انتخاب نام کاربری عددی", "Choose a numeric username")}</FormLabel>
          <FormControl>
            <Input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={20}
              autoComplete="username"
              placeholder="مثلاً 123456"
              disabled={isLoading}
              value={form.values.username || ""}
              onChange={(e) =>
                form.setValues((prev: any) => ({
                  ...prev,
                  username: e.target.value.replace(/[^0-9]/g, "").slice(0, 20),
                }))
              }
            />
          </FormControl>
          <FormDescription>
            {tx("نام کاربری باید فقط شامل ۴ تا ۲۰ رقم باشد.", "Username must contain 4 to 20 digits only.")}
          </FormDescription>
          <FormMessage />
        </FormItem>

        <FormItem name="password">
          <FormLabel>{tx("رمز عبور", "Password")}</FormLabel>
          <FormControl>
            <Input
              type="password"
              placeholder="••••••••"
              autoComplete="new-password"
              disabled={isLoading}
              value={form.values.password || ""}
              onChange={(e) =>
                form.setValues((prev: any) => ({ ...prev, password: e.target.value }))
              }
            />
          </FormControl>
          <FormDescription>
            {tx("رمز عبور باید حداقل ۸ نویسه باشد.", "Password must be at least 8 characters.")}
          </FormDescription>
          <FormMessage />
        </FormItem>

        <Button type="submit" disabled={isLoading} className={styles.submitButton}>
          {isLoading ? (
            <>
              <Spinner size="sm" /> {tx("در حال ساخت حساب...", "Creating account...")}
            </>
          ) : (
            tx("ساخت حساب", "Create account")
          )}
        </Button>
      </form>
    </Form>
  );
};
