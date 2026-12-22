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
    defaultValues: defaultValues || {
      email: "",
      password: "",
      displayName: "",
    },
  });

  const handleSubmit = async (data: z.infer<typeof schema>) => {
    setError(null);
    setIsLoading(true);

    try {
      const result = await postRegister(data);
      console.log("Registration successful for:", data.email);
      onLogin(result.user);
      navigate("/");
    } catch (err) {
      console.error("Registration error:", err);

      if (err instanceof Error) {
        const errorMessage = err.message;

        if (errorMessage.includes("Email already in use")) {
          setError(
            tx("این ایمیل قبلاً ثبت شده است. لطفاً وارد حساب شو.", "This email is already registered. Please try logging in instead.")
          );
        } else if (errorMessage.toLowerCase().includes("display name")) {
          setError(tx("لطفاً یک نام نمایشی معتبر وارد کن.", "Please provide a valid display name that isn't empty."));
        } else if (
          errorMessage.includes("display") ||
          errorMessage.includes("name")
        ) {
          setError(tx("نام نمایشی را بررسی کن: ", "Please check your display name: ") + errorMessage);
        } else {
          setError(errorMessage || tx("ثبت‌نام ناموفق بود. دوباره تلاش کن.", "Registration failed. Please try again."));
        }
      } else {
        console.log("Unknown error type:", err);
        setError(tx("ثبت‌نام ناموفق بود. دوباره تلاش کن.", "Registration failed. Please try again."));
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Form {...form}>
      {error && <div className={styles.errorMessage}>{error}</div>}
      <form
        onSubmit={form.handleSubmit((data) =>
          handleSubmit(data as z.infer<typeof schema>)
        )}
        className={`${styles.form} ${className || ""}`}
      >
        <FormItem name="email">
          <FormLabel>{tx("ایمیل", "Email")}</FormLabel>
          <FormControl>
            <Input
              placeholder="your@email.com"
              value={form.values.email || ""}
              onChange={(e) =>
                form.setValues((prev: any) => ({
                  ...prev,
                  email: e.target.value,
                }))
              }
            />
          </FormControl>
          <FormMessage />
        </FormItem>

        <FormItem name="displayName">
          <FormLabel>{tx("نام نمایشی", "Display Name")}</FormLabel>
          <FormControl>
            <Input
              id="register-display-name"
              placeholder={tx("نام شما", "Your Name")}
              value={form.values.displayName || ""}
              onChange={(e) =>
                form.setValues((prev: any) => ({
                  ...prev,
                  displayName: e.target.value,
                }))
              }
            />
          </FormControl>
          <FormDescription>
            {tx("استفاده از فاصله، شکلک و نویسه‌های ویژه مجاز است.", "Spaces, emojis, and special characters are all allowed")}
          </FormDescription>
          <FormMessage />
        </FormItem>

        <FormItem name="password">
          <FormLabel>{tx("رمز عبور", "Password")}</FormLabel>
          <FormControl>
            <Input
              type="password"
              placeholder="••••••••"
              value={form.values.password || ""}
              onChange={(e) =>
                form.setValues((prev: any) => ({
                  ...prev,
                  password: e.target.value,
                }))
              }
            />
          </FormControl>
          <FormDescription>
            {tx("حداقل ۸ نویسه، شامل حرف بزرگ، حرف کوچک و عدد", "At least 8 characters with uppercase, lowercase, and number")}
          </FormDescription>
          <FormMessage />
        </FormItem>

        <Button
          type="submit"
          disabled={isLoading}
          className={styles.submitButton}
        >
          {isLoading ? (
            <>
              <Spinner size="sm" /> {tx("در حال ساخت حساب...", "Creating Account...")}
            </>
          ) : (
            tx("ساخت حساب", "Create Account")
          )}
        </Button>
      </form>
    </Form>
  );
};
