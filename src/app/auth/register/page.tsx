"use client";

import React, { useEffect, useRef, useState, Suspense } from "react";
import Image from "next/image";
import { Button, Link, TextField, Label, InputGroup } from "@heroui/react";
import {
  Eye,
  EyeOff,
  AtSign,
  Lock,
  User,
  Phone,
  Image as ImageIcon,
  Wallet,
  Briefcase,
  Check,
  ArrowRight,
  ShieldCheck,
  Upload,
  Loader2,
  X,
} from "lucide-react";
import { authClient } from "@/app/lib/auth-client";
import { toast } from "react-toastify";
import { useRouter, useSearchParams } from "next/navigation";
import { FcGoogle } from "react-icons/fc";
import {
  getDashboardPath,
  isDestinationAllowedForRole,
  sanitizeReturnTo,
} from "@/lib/navigation";

type RegisterRole = "customer" | "staff";

function FinovaMark() {
  return (
    <svg
      width="30"
      height="24"
      viewBox="0 0 32 26"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path d="M1 2.5C1 1.67 1.67 1 2.5 1H22.5L26 5.5H4.5L1 2.5Z" fill="#5EBFA2" />
      <path d="M4.5 7.5H25.5L29 12H8L4.5 7.5Z" fill="#7AD1B8" />
      <path d="M8 14H28L31 18.5H11L8 14Z" fill="#B5E5D6" />
      <path
        d="M11 20.5H27.5L30.5 25H14.5C13.2 25 11.9 24.3 11.3 23.1L11 20.5Z"
        fill="#F2BE42"
      />
    </svg>
  );
}

function validateImageUrl(rawUrl: string) {
  if (!rawUrl.trim()) return undefined;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: session, isPending } = authClient.useSession();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const rawRedirect =
    searchParams.get("returnTo") || searchParams.get("callbackUrl");
  const safeReturnTo = sanitizeReturnTo(rawRedirect);

  const [role, setRole] = useState<RegisterRole>("customer");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [image, setImage] = useState("");
  const [uploadedFileName, setUploadedFileName] = useState("");
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const [isConfirmVisible, setIsConfirmVisible] = useState(false);

  // Redirect already logged-in users away from /auth/register
  useEffect(() => {
    if (isPending || isLoading) return;
    if (session?.user) {
      const userRole = (session.user as { role?: string }).role;
      const target =
        safeReturnTo && isDestinationAllowedForRole(safeReturnTo, userRole)
          ? safeReturnTo
          : getDashboardPath(userRole);
      router.replace(target);
    }
  }, [isPending, isLoading, session, safeReturnTo, router]);

  const passwordRules = [
    { label: "6+ chars", met: password.length >= 6 },
    { label: "Uppercase", met: /[A-Z]/.test(password) },
    { label: "Lowercase", met: /[a-z]/.test(password) },
    { label: "Number", met: /[0-9]/.test(password) },
  ];

  const passwordsMatch =
    confirmPassword.length > 0 && password === confirmPassword;

  const validatePassword = (pass: string) => {
    if (pass.length < 6) return "Password must be at least 6 characters long.";
    if (!/[A-Z]/.test(pass)) {
      return "Password must contain at least one uppercase letter.";
    }
    if (!/[a-z]/.test(pass)) {
      return "Password must contain at least one lowercase letter.";
    }
    if (!/[0-9]/.test(pass)) {
      return "Password must contain at least one number.";
    }
    return null;
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Please select a valid image file (PNG, JPG, WEBP).");
      e.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image must be smaller than 5 MB.");
      e.target.value = "";
      return;
    }

    setUploadedFileName(file.name);
    setIsUploadingPhoto(true);

    const formData = new FormData();
    formData.append("image", file);

    try {
      const response = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      const data = (await response.json()) as {
        success?: boolean;
        message?: string;
        data?: { url?: string };
      };

      if (response.ok && data.success && data.data?.url) {
        setImage(data.data.url);
        toast.success("Profile photo uploaded!");
      } else {
        toast.error(data.message || "Photo upload failed.");
        setUploadedFileName("");
      }
    } catch {
      toast.error("Failed to upload the image.");
      setUploadedFileName("");
    } finally {
      setIsUploadingPhoto(false);
      e.target.value = "";
    }
  };

  const handleClearPhoto = () => {
    setImage("");
    setUploadedFileName("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();

    if (isUploadingPhoto) {
      toast.info("Please wait for your profile photo to finish uploading.");
      return;
    }

    if (!name.trim()) {
      toast.error("Full name is required.");
      return;
    }

    const cleanPhone = phone.trim();
    if (!/^[+\d\s()-]{7,20}$/.test(cleanPhone)) {
      toast.error("Please enter a valid phone number.");
      return;
    }

    const passwordError = validatePassword(password);
    if (passwordError) {
      toast.error(passwordError);
      return;
    }

    if (password !== confirmPassword) {
      toast.error("Passwords do not match.");
      return;
    }

    const safeImage = validateImageUrl(image);
    if (image.trim() && safeImage === null) {
      toast.error("Profile photo URL must start with http:// or https://");
      return;
    }

    const destination =
      safeReturnTo && isDestinationAllowedForRole(safeReturnTo, role)
        ? safeReturnTo
        : getDashboardPath(role);

    setIsLoading(true);
    try {
      const signUpPayload = {
        email: email.trim().toLowerCase(),
        password,
        name: name.trim(),
        role,
        image: safeImage,
        phone: cleanPhone,
        callbackURL: destination,
      };

      const { error } = await authClient.signUp.email(
        signUpPayload as Parameters<typeof authClient.signUp.email>[0]
      );

      if (error) {
        toast.error(error.message || "Registration failed.");
        setIsLoading(false);
      } else {
        toast.success(
          role === "staff"
            ? "Bank Staff account created!"
            : "Account created! Complete your KYC profile to open a bank account."
        );
        router.replace(destination);
        router.refresh();
      }
    } catch {
      toast.error("An unexpected error occurred during registration.");
      setIsLoading(false);
    }
  };

  const handleGoogleSignUp = async () => {
    setIsLoading(true);
    try {
      await authClient.signIn.social({
        provider: "google",
        callbackURL: safeReturnTo || "/dashboard/customer",
      });
    } catch {
      toast.error("Failed to sign up with Google.");
      setIsLoading(false);
    }
  };

  const loginHref = safeReturnTo
    ? `/auth/login?returnTo=${encodeURIComponent(safeReturnTo)}`
    : "/auth/login";

  const previewUrl = validateImageUrl(image);

  if (isPending || session?.user) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-[#EFF6F3] dark:bg-slate-950 text-[#1B2330] dark:text-slate-100 text-sm font-medium">
        Redirecting...
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-[#EFF6F3] dark:bg-slate-950 p-4 sm:p-6 transition-colors">
      <div className="w-full max-w-[520px] rounded-[28px] bg-white dark:bg-slate-900 border border-[#1B2330]/[0.08] dark:border-slate-800 shadow-[0_20px_50px_-16px_rgba(27,35,48,0.12)] overflow-hidden">
        <div className="h-1.5 w-full bg-gradient-to-r from-[#5EBFA2] via-[#88D8BE] to-[#F2BE42]" />

        <div className="p-7 sm:p-9">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <Link href="/" className="flex items-center gap-2.5">
              <FinovaMark />
              <span className="text-lg font-extrabold tracking-tight text-[#1B2330] dark:text-white">
                Finova
              </span>
            </Link>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#3C9E82] dark:text-[#88D8BE]">
              <ShieldCheck className="w-3.5 h-3.5" />
              New Profile
            </span>
          </div>

          <div className="mb-5">
            <h1 className="text-2xl sm:text-[26px] font-extrabold text-[#1B2330] dark:text-slate-100 tracking-tight">
              Create Banking Account
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Register as a Customer or Bank Staff member.
            </p>
          </div>

          <form onSubmit={handleRegister} className="flex flex-col gap-3.5">
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-[#1B2330]/80 dark:text-slate-300">
                Select Role
              </span>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setRole("customer")}
                  className={`relative flex items-start gap-2.5 rounded-xl border p-3.5 text-left transition-all cursor-pointer ${
                    role === "customer"
                      ? "border-[#5EBFA2] bg-[#EFF6F3]/80 dark:bg-emerald-950/40 ring-1 ring-[#5EBFA2]"
                      : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/80"
                  }`}
                >
                  <Wallet
                    className={`w-4 h-4 mt-0.5 shrink-0 ${
                      role === "customer" ? "text-[#3C9E82]" : "text-slate-400"
                    }`}
                  />
                  <div className="pr-4">
                    <p className="text-xs font-bold text-[#1B2330] dark:text-slate-100">
                      Customer
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug mt-0.5">
                      Accounts, transfers &amp; loans
                    </p>
                  </div>
                  {role === "customer" && (
                    <span className="absolute top-2.5 right-2.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#3C9E82] text-white">
                      <Check className="w-2.5 h-2.5" />
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setRole("staff")}
                  className={`relative flex items-start gap-2.5 rounded-xl border p-3.5 text-left transition-all cursor-pointer ${
                    role === "staff"
                      ? "border-[#5EBFA2] bg-[#EFF6F3]/80 dark:bg-emerald-950/40 ring-1 ring-[#5EBFA2]"
                      : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/80"
                  }`}
                >
                  <Briefcase
                    className={`w-4 h-4 mt-0.5 shrink-0 ${
                      role === "staff" ? "text-[#3C9E82]" : "text-slate-400"
                    }`}
                  />
                  <div className="pr-4">
                    <p className="text-xs font-bold text-[#1B2330] dark:text-slate-100">
                      Bank Staff
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug mt-0.5">
                      Customer &amp; teller review
                    </p>
                  </div>
                  {role === "staff" && (
                    <span className="absolute top-2.5 right-2.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#3C9E82] text-white">
                      <Check className="w-2.5 h-2.5" />
                    </span>
                  )}
                </button>
              </div>
            </div>

            <TextField
              isRequired
              aria-label="Full Name"
              value={name}
              onChange={setName}
              className="flex flex-col gap-1"
            >
              <Label className="text-xs font-semibold text-[#1B2330]/80 dark:text-slate-300">
                Full Name
              </Label>
              <InputGroup className="border border-slate-200 dark:border-slate-700 rounded-xl px-3 bg-[#EFF6F3]/45 dark:bg-slate-800 focus-within:border-[#5EBFA2] focus-within:bg-white dark:focus-within:bg-slate-900 focus-within:ring-2 focus-within:ring-[#5EBFA2]/20 transition-all">
                <InputGroup.Prefix>
                  <User className="text-slate-400" size={16} />
                </InputGroup.Prefix>
                <InputGroup.Input
                  aria-label="Full Name"
                  className="bg-transparent py-2.5 text-sm text-[#1B2330] dark:text-slate-100 outline-none placeholder:text-slate-400"
                  placeholder="Rahim Ahmed"
                />
              </InputGroup>
            </TextField>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <TextField
                isRequired
                type="email"
                aria-label="Email Address"
                value={email}
                onChange={setEmail}
                className="flex flex-col gap-1"
              >
                <Label className="text-xs font-semibold text-[#1B2330]/80 dark:text-slate-300">
                  Email Address
                </Label>
                <InputGroup className="border border-slate-200 dark:border-slate-700 rounded-xl px-3 bg-[#EFF6F3]/45 dark:bg-slate-800 focus-within:border-[#5EBFA2] focus-within:bg-white dark:focus-within:bg-slate-900 focus-within:ring-2 focus-within:ring-[#5EBFA2]/20 transition-all">
                  <InputGroup.Prefix>
                    <AtSign className="text-slate-400" size={15} />
                  </InputGroup.Prefix>
                  <InputGroup.Input
                    aria-label="Email Address"
                    className="bg-transparent py-2.5 text-sm text-[#1B2330] dark:text-slate-100 outline-none placeholder:text-slate-400"
                    placeholder="rahim@gmail.com"
                  />
                </InputGroup>
              </TextField>

              <TextField
                isRequired
                type="tel"
                aria-label="Phone Number"
                value={phone}
                onChange={setPhone}
                className="flex flex-col gap-1"
              >
                <Label className="text-xs font-semibold text-[#1B2330]/80 dark:text-slate-300">
                  Phone Number
                </Label>
                <InputGroup className="border border-slate-200 dark:border-slate-700 rounded-xl px-3 bg-[#EFF6F3]/45 dark:bg-slate-800 focus-within:border-[#5EBFA2] focus-within:bg-white dark:focus-within:bg-slate-900 focus-within:ring-2 focus-within:ring-[#5EBFA2]/20 transition-all">
                  <InputGroup.Prefix>
                    <Phone className="text-slate-400" size={15} />
                  </InputGroup.Prefix>
                  <InputGroup.Input
                    aria-label="Phone Number"
                    className="bg-transparent py-2.5 text-sm text-[#1B2330] dark:text-slate-100 outline-none placeholder:text-slate-400"
                    placeholder="017XXXXXXXX"
                  />
                </InputGroup>
              </TextField>
            </div>

            {/* Profile Photo: URL or Upload */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="register-photo-url"
                  className="text-xs font-semibold text-[#1B2330]/80 dark:text-slate-300"
                >
                  Profile Photo{" "}
                  <span className="text-slate-400 font-normal">(Optional)</span>
                </label>
                <span className="text-[10px] text-slate-400">
                  Paste URL or upload image
                </span>
              </div>

              <div className="flex items-center gap-2 border border-slate-200 dark:border-slate-700 rounded-xl px-3 bg-[#EFF6F3]/45 dark:bg-slate-800 focus-within:border-[#5EBFA2] focus-within:bg-white dark:focus-within:bg-slate-900 focus-within:ring-2 focus-within:ring-[#5EBFA2]/20 transition-all">
                <ImageIcon className="text-slate-400 shrink-0" size={16} />
                <input
                  id="register-photo-url"
                  type="text"
                  aria-label="Profile Photo URL"
                  value={image}
                  onChange={(e) => {
                    setImage(e.target.value);
                    setUploadedFileName("");
                  }}
                  placeholder="https://example.com/avatar.png"
                  className="w-full bg-transparent py-2.5 text-sm text-[#1B2330] dark:text-slate-100 outline-none placeholder:text-slate-400"
                />

                {image && (
                  <button
                    type="button"
                    onClick={handleClearPhoto}
                    aria-label="Clear profile photo"
                    className="rounded-md p-1 text-slate-400 hover:text-rose-500 cursor-pointer shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  onChange={handlePhotoUpload}
                  className="hidden"
                  id="register-photo-upload"
                />
                <label
                  htmlFor="register-photo-upload"
                  className={`inline-flex items-center gap-1 rounded-lg bg-[#EFF6F3] dark:bg-emerald-950/60 px-2.5 py-1 text-xs font-bold text-[#3C9E82] dark:text-[#88D8BE] hover:bg-[#88D8BE]/30 whitespace-nowrap shrink-0 transition-colors ${
                    isUploadingPhoto
                      ? "pointer-events-none opacity-60"
                      : "cursor-pointer"
                  }`}
                >
                  {isUploadingPhoto ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      Uploading...
                    </>
                  ) : (
                    <>
                      <Upload className="w-3.5 h-3.5" />
                      Upload
                    </>
                  )}
                </label>
              </div>

              {(previewUrl || uploadedFileName) && (
                <div className="flex items-center gap-2.5 rounded-xl bg-[#EFF6F3]/60 dark:bg-slate-800/70 px-3 py-2 text-xs">
                  {previewUrl && (
                    <Image
                      src={previewUrl}
                      alt="Profile photo preview"
                      width={32}
                      height={32}
                      unoptimized
                      className="h-8 w-8 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                    />
                  )}
                  <span className="truncate font-medium text-[#1B2330] dark:text-slate-200">
                    {uploadedFileName
                      ? `Uploaded: ${uploadedFileName}`
                      : "Photo URL ready"}
                  </span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <TextField
                isRequired
                type={isVisible ? "text" : "password"}
                aria-label="Password"
                value={password}
                onChange={setPassword}
                className="flex flex-col gap-1"
              >
                <Label className="text-xs font-semibold text-[#1B2330]/80 dark:text-slate-300">
                  Password
                </Label>
                <InputGroup className="border border-slate-200 dark:border-slate-700 rounded-xl px-3 bg-[#EFF6F3]/45 dark:bg-slate-800 focus-within:border-[#5EBFA2] focus-within:bg-white dark:focus-within:bg-slate-900 focus-within:ring-2 focus-within:ring-[#5EBFA2]/20 transition-all">
                  <InputGroup.Prefix>
                    <Lock className="text-slate-400" size={15} />
                  </InputGroup.Prefix>
                  <InputGroup.Input
                    aria-label="Password"
                    className="bg-transparent py-2.5 text-sm text-[#1B2330] dark:text-slate-100 outline-none placeholder:text-slate-400"
                    placeholder="Password"
                  />
                  <InputGroup.Suffix>
                    <button
                      type="button"
                      onClick={() => setIsVisible((v) => !v)}
                      aria-label="Toggle password visibility"
                      className="text-slate-400 hover:text-[#1B2330] dark:hover:text-slate-200 cursor-pointer"
                    >
                      {isVisible ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </InputGroup.Suffix>
                </InputGroup>
              </TextField>

              <TextField
                isRequired
                type={isConfirmVisible ? "text" : "password"}
                aria-label="Confirm Password"
                value={confirmPassword}
                onChange={setConfirmPassword}
                className="flex flex-col gap-1"
              >
                <Label className="text-xs font-semibold text-[#1B2330]/80 dark:text-slate-300">
                  Confirm Password
                </Label>
                <InputGroup
                  className={`border rounded-xl px-3 bg-[#EFF6F3]/45 dark:bg-slate-800 focus-within:bg-white dark:focus-within:bg-slate-900 focus-within:ring-2 transition-all ${
                    confirmPassword && !passwordsMatch
                      ? "border-rose-300 focus-within:border-rose-400 focus-within:ring-rose-200"
                      : "border-slate-200 dark:border-slate-700 focus-within:border-[#5EBFA2] focus-within:ring-[#5EBFA2]/20"
                  }`}
                >
                  <InputGroup.Prefix>
                    <Lock className="text-slate-400" size={15} />
                  </InputGroup.Prefix>
                  <InputGroup.Input
                    aria-label="Confirm Password"
                    className="bg-transparent py-2.5 text-sm text-[#1B2330] dark:text-slate-100 outline-none placeholder:text-slate-400"
                    placeholder="Repeat password"
                  />
                  <InputGroup.Suffix>
                    <button
                      type="button"
                      onClick={() => setIsConfirmVisible((v) => !v)}
                      aria-label="Toggle confirm password visibility"
                      className="text-slate-400 hover:text-[#1B2330] dark:hover:text-slate-200 cursor-pointer"
                    >
                      {isConfirmVisible ? (
                        <EyeOff size={15} />
                      ) : (
                        <Eye size={15} />
                      )}
                    </button>
                  </InputGroup.Suffix>
                </InputGroup>
              </TextField>
            </div>

            <div className="space-y-1">
              <div className="grid grid-cols-4 gap-1.5">
                {passwordRules.map((rule) => (
                  <div key={rule.label} className="space-y-1">
                    <div
                      className={`h-1 rounded-full transition-colors ${
                        rule.met
                          ? "bg-[#5EBFA2]"
                          : "bg-slate-200 dark:bg-slate-700"
                      }`}
                    />
                    <p
                      className={`text-[10px] font-medium ${
                        rule.met ? "text-[#3C9E82]" : "text-slate-400"
                      }`}
                    >
                      {rule.label}
                    </p>
                  </div>
                ))}
              </div>
              {confirmPassword.length > 0 && (
                <p
                  className={`text-[11px] font-medium ${
                    passwordsMatch ? "text-[#3C9E82]" : "text-rose-600"
                  }`}
                >
                  {passwordsMatch ? "Passwords match" : "Passwords do not match"}
                </p>
              )}
            </div>

            <Button
              type="submit"
              isDisabled={isLoading || isUploadingPhoto}
              className="w-full h-11 mt-1 rounded-full font-bold text-sm text-[#1B2330] bg-[#88D8BE] hover:bg-[#73CCB0] flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <span>
                {isLoading
                  ? "Creating Account..."
                  : `Create ${role === "staff" ? "Staff" : "Customer"} Account`}
              </span>
              {!isLoading && <ArrowRight className="w-4 h-4" />}
            </Button>

            <div className="relative flex items-center justify-center my-1">
              <div className="w-full border-t border-slate-200 dark:border-slate-800" />
              <span className="absolute bg-white dark:bg-slate-900 px-3 text-[11px] uppercase tracking-wider text-slate-400">
                or sign up with
              </span>
            </div>

            <Button
              type="button"
              isDisabled={isLoading || isUploadingPhoto}
              onPress={handleGoogleSignUp}
              className="w-full h-11 rounded-xl font-semibold text-sm bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[#1B2330] dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <FcGoogle size={20} />
              <span>Continue with Google</span>
            </Button>

            <p className="text-center text-xs text-slate-500 dark:text-slate-400 mt-1">
              Already have a Finova account?{" "}
              <Link
                href={loginHref}
                className="text-[#3C9E82] font-bold hover:underline"
              >
                Sign in
              </Link>
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen w-full flex items-center justify-center bg-[#EFF6F3] dark:bg-slate-950 text-[#1B2330] dark:text-slate-100 text-sm font-medium">
          Loading Finova Registration...
        </div>
      }
    >
      <RegisterForm />
    </Suspense>
  );
}