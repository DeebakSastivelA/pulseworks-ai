import axios from "axios";
import { Link } from "react-router";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { useState } from "react";
import { z } from "zod";

const API_URL = `${import.meta.env.VITE_API_URL || "http://localhost:3000"}/api/auth`;

const registerSchema = z.object({
  name: z.string().trim().min(1, "Name is required."),
  email: z.string().trim().min(1, "Email is required.").email("Enter a valid email address."),
  password: z.string().min(8, "Password must be at least 8 characters."),
});

const Register = () => {
  const navigate = useNavigate();
  const [serverError, setServerError] = useState("");
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(registerSchema),
  });

  const onSubmit = async (formData) => {
    setServerError("");

    try {
      await axios.post(`${API_URL}/register`, formData);
      navigate("/login", {
        replace: true,
        state: { message: "Account created. Log in to continue." },
      });
    } catch (requestError) {
      setServerError(
        requestError.response?.data?.message ??
          "Unable to create your account. Check that the API server is running."
      );
    }
  };

  return (
    <main className="grid min-h-dvh place-items-center bg-[#fffaf0] px-4 py-6 font-sans text-[#29231d]">
      <section
        className="w-full max-w-[424px] rounded-[14px] border-2 border-[#e5d4ad] bg-white px-8 pt-9 pb-[18px] shadow-[0_12px_40px_rgba(89,55,18,0.08)] max-[420px]:px-[22px]"
        aria-labelledby="register-title"
      >
        <h1 className="mb-8 text-center text-[23px] leading-[1.3] font-bold text-[#1e3a8a]" id="register-title">
          PulseWorks AI
        </h1>
        {serverError && (
          <p className="mb-5 rounded-lg border border-blue-100 bg-blue-50 p-3 text-sm text-blue-700" role="alert">
            {serverError}
          </p>
        )}
        <form className="flex flex-col gap-[26px]" onSubmit={handleSubmit(onSubmit)} noValidate>
          <label className="flex flex-col gap-1 text-sm" htmlFor="register-name">
            <span>Name</span>
            <input
              id="register-name"
              type="text"
              placeholder="Your name"
              autoComplete="name"
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? "register-name-error" : undefined}
              className="h-11 w-full rounded-md border-2 border-[#dfd2ba] bg-white px-3 text-sm text-[#29231d] placeholder:text-[#8c8170] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c99a3b] aria-invalid:border-[#2563eb]"
              {...register("name")}
            />
            {errors.name && (
              <span className="text-[13px] leading-[1.4] text-[#2563eb]" id="register-name-error" role="alert">
                {errors.name.message}
              </span>
            )}
          </label>
          <label className="flex flex-col gap-1 text-sm" htmlFor="register-email">
            <span>Email</span>
            <input
              id="register-email"
              type="email"
              placeholder="name@college.edu"
              autoComplete="email"
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? "register-email-error" : undefined}
              className="h-11 w-full rounded-md border-2 border-[#dfd2ba] bg-white px-3 text-sm text-[#29231d] placeholder:text-[#8c8170] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c99a3b] aria-invalid:border-[#2563eb]"
              {...register("email")}
            />
            {errors.email && (
              <span className="text-[13px] leading-[1.4] text-[#2563eb]" id="register-email-error" role="alert">
                {errors.email.message}
              </span>
            )}
          </label>
          <label className="flex flex-col gap-1 text-sm" htmlFor="register-password">
            <span>Password</span>
            <input
              id="register-password"
              type="password"
              placeholder="**********"
              autoComplete="new-password"
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? "register-password-error" : undefined}
              className="h-11 w-full rounded-md border-2 border-[#dfd2ba] bg-white px-3 text-sm text-[#29231d] placeholder:text-[#8c8170] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c99a3b] aria-invalid:border-[#2563eb]"
              {...register("password")}
            />
            {errors.password && (
              <span className="text-[13px] leading-[1.4] text-[#2563eb]" id="register-password-error" role="alert">
                {errors.password.message}
              </span>
            )}
          </label>
          <button
            className="-mt-px min-h-[52px] rounded-lg bg-[#2563eb] text-[15px] font-bold text-white transition-colors duration-150 hover:bg-[#1e40af] active:translate-y-px focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[#c99a3b] disabled:cursor-not-allowed disabled:opacity-65 motion-reduce:transition-none"
            type="submit"
            disabled={isSubmitting}
          >
            {isSubmitting ? "Creating account..." : "Create workspace"}
          </button>
        </form>
        <p className="mt-[31px] mb-0 text-center text-sm leading-6 text-[#695c48]">
          Already have a workspace? <Link className="ml-1 font-semibold text-[#2563eb] no-underline hover:underline focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[#c99a3b]" to="/login">Log in</Link>
        </p>
      </section>
    </main>
  );
};

export default Register;