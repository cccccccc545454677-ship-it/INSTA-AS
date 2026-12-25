import React, { useState } from "react";
import { z } from "zod";
import { useNavigate } from "react-router";
import {
  Form,
  FormControl,
  FormItem,
  FormLabel,
  FormMessage,
  useForm,
} from "./Form";
import { Input } from "./Input";
import { Button } from "./Button";
import { Spinner } from "./Spinner";
import styles from "./PasswordLoginForm.module.css";
import {
  schema,
  postLogin,
} from "../endpoints/auth/login_with_password_POST.schema";
import { useAuth } from "../helpers/useAuth";

export type LoginFormData = z.infer<typeof schema>;

interface PasswordLoginFormProps {
  className?: string;
  language?: "fa" | "en";
}

export const PasswordLoginForm: React.FC<PasswordLoginFormProps> = ({
  className,
  language = "fa",
}) => {
  const tx = (fa: string, en: string) => language === "en" ? en : fa;
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { onLogin } = useAuth();
  const navigate = useNavigate();

  const form = useForm({
    defaultValues: { username: "", password: "" },
    schema,
  });

  const handleSubmit = async (data: LoginFormData) => {
    setError(null);
    setIsLoading(true);
    try {
      const result = await postLogin(data);
      onLogin(result.user);
      setTimeout(() => navigate("/"), 200);
    } catch (err) {
      console.error("Login error:", err);
      setError(
        err instanceof Error
          ? err.message
          : tx("ورود ناموفق بود. دوباره تلاش کن.", "Login failed. Please try again.")
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(handleSubmit)}
        className={`${styles.form} ${className || ""}`}
      >
        {error && <div className={styles.errorMessage}>{error}</div>}

        <FormItem name="username">
          <FormLabel>{tx("نام کاربری عددی", "Numeric username")}</FormLabel>
          <FormControl>
            <Input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={20}
              autoComplete="username"
              placeholder="مثلاً 123456"
              disabled={isLoading}
              value={form.values.username}
              onChange={(e) =>
                form.setValues((prev) => ({
                  ...prev,
                  username: e.target.value.replace(/[^0-9]/g, "").slice(0, 20),
                }))
              }
            />
          </FormControl>
          <FormMessage />
        </FormItem>

        <FormItem name="password">
          <FormLabel>{tx("رمز عبور", "Password")}</FormLabel>
          <FormControl>
            <Input
              type="password"
              placeholder="••••••••"
              autoComplete="current-password"
              disabled={isLoading}
              value={form.values.password}
              onChange={(e) =>
                form.setValues((prev) => ({ ...prev, password: e.target.value }))
              }
            />
          </FormControl>
          <FormMessage />
        </FormItem>

        <Button type="submit" disabled={isLoading} className={styles.submitButton}>
          {isLoading ? (
            <span className={styles.loadingText}>
              <Spinner className={styles.spinner} size="sm" />
              {tx("در حال ورود...", "Logging in...")}
            </span>
          ) : (
            tx("ورود", "Log In")
          )}
        </Button>
      </form>
    </Form>
  );
};
