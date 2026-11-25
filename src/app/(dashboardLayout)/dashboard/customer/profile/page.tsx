"use client";
import TwoFactorSettingsCard from "@/components/TwoFactorSettingsCard";
import React, { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import { Button } from "@heroui/react";
import { toast } from "react-toastify";
import {
  User,
  Mail,
  Phone,
  Calendar,
  MapPin,
  Building2,
  CreditCard,
  Briefcase,
  Camera,
  FileText,
  Upload,
  CheckCircle2,
  Clock,
  AlertTriangle,
  ShieldCheck,
  KeyRound,
  ArrowRight,
  Trash2,
  PencilLine,
  Lock,
  DollarSign,
} from "lucide-react";
import { authClient } from "@/app/lib/auth-client";
import {
  useGetUserProfileQuery,
  useUpdateTransactionPinMutation,
  useUpdateUserProfileMutation,
  type VerificationStatus,
} from "@/store/api/finovaApi";

const MAX_FILE_SIZE_BYTES = 450 * 1024;

interface ProfileFormState {
  name: string;
  email: string;
  phone: string;
  dateOfBirth: string;
  gender: string;
  address: string;
  city: string;
  nationalId: string;
  occupation: string;
  employmentStatus: string;
  monthlyIncome: string;
  image: string;
  nidDocumentUrl: string;
  nidDocumentName: string;
  supportingDocumentUrl: string;
  supportingDocumentName: string;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") resolve(reader.result);
      else reject(new Error("Could not read file."));
    };
    reader.onerror = () => reject(new Error("Failed to read file."));
    reader.readAsDataURL(file);
  });
}

export default function CustomerProfilePage() {
  const { data: session } = authClient.useSession();
  const { data: profileRes, isLoading } = useGetUserProfileQuery();
  const [updateUserProfile] = useUpdateUserProfileMutation();
  const [updateTransactionPin, { isLoading: isUpdatingPin }] =
    useUpdateTransactionPinMutation();

  const u = profileRes?.user;
  const cp = profileRes?.customerProfile;

  const savedSnapshot: ProfileFormState = useMemo(
    () => ({
      name: cp?.fullName || u?.name || session?.user?.name || "",
      email: cp?.email || u?.email || session?.user?.email || "",
      phone: cp?.phone || u?.phone || "",
      dateOfBirth: cp?.dateOfBirth || u?.dateOfBirth || "",
      gender: cp?.gender || u?.gender || "",
      address: cp?.address || u?.address || "",
      city: cp?.city || u?.city || "",
      nationalId: cp?.nationalId || u?.nationalId || "",
      occupation: cp?.occupation || u?.occupation || "",
      employmentStatus: cp?.employmentStatus || u?.employmentStatus || "",
      monthlyIncome:
        cp?.monthlyIncome !== undefined && cp?.monthlyIncome !== null
          ? String(cp.monthlyIncome)
          : u?.monthlyIncome !== undefined && u?.monthlyIncome !== null
            ? String(u.monthlyIncome)
            : "",
      image: cp?.profilePhotoUrl || u?.image || "",
      nidDocumentUrl: cp?.nidDocumentUrl || u?.nidDocumentUrl || "",
      nidDocumentName: cp?.nidDocumentName || u?.nidDocumentName || "",
      supportingDocumentUrl:
        cp?.supportingDocumentUrl || u?.supportingDocumentUrl || "",
      supportingDocumentName:
        cp?.supportingDocumentName || u?.supportingDocumentName || "",
    }),
    [cp, session?.user?.email, session?.user?.name, u]
  );

  const [draftOverrides, setDraftOverrides] = useState<
    Partial<ProfileFormState>
  >({});

  const form: ProfileFormState = useMemo(
    () => ({ ...savedSnapshot, ...draftOverrides }),
    [savedSnapshot, draftOverrides]
  );

  const verificationStatus: VerificationStatus =
    cp?.verificationStatus ||
    u?.verificationStatus ||
    (u?.kycVerified ? "verified" : "incomplete");
  const verificationNote = cp?.verificationNote || u?.verificationNote || "";
  const hasTransactionPin = Boolean(u?.hasTransactionPin);

  const [isSavingDraft, setIsSavingDraft] = useState(false);
  const [isSubmittingKyc, setIsSubmittingKyc] = useState(false);
  const [isEditingPending, setIsEditingPending] = useState(false);

  const [currentPin, setCurrentPin] = useState("");
  const [newPin, setNewPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");

  const completionChecklist = useMemo(
    () => [
      { key: "name", label: "Full Name", done: Boolean(form.name.trim()) },
      { key: "phone", label: "Phone", done: Boolean(form.phone.trim()) },
      {
        key: "dateOfBirth",
        label: "Date of Birth",
        done: Boolean(form.dateOfBirth.trim()),
      },
      { key: "gender", label: "Gender", done: Boolean(form.gender.trim()) },
      {
        key: "nationalId",
        label: "National ID",
        done: Boolean(form.nationalId.trim()),
      },
      {
        key: "occupation",
        label: "Occupation",
        done: Boolean(form.occupation.trim()),
      },
      { key: "address", label: "Address", done: Boolean(form.address.trim()) },
      { key: "city", label: "City", done: Boolean(form.city.trim()) },
      {
        key: "nidDocumentUrl",
        label: "NID Document",
        done: Boolean(form.nidDocumentUrl.trim()),
      },
    ],
    [form]
  );

  const completedCount = completionChecklist.filter((c) => c.done).length;
  const totalRequiredCount = completionChecklist.length;
  const completionPercent = Math.round(
    (completedCount / totalRequiredCount) * 100
  );
  const missingItems = completionChecklist.filter((c) => !c.done);

  const isFieldLocked = useCallback(
    (field: keyof ProfileFormState): boolean => {
      const hasSavedValue = Boolean(savedSnapshot[field]?.trim());
      if (!hasSavedValue) return false;
      if (verificationStatus === "pending") return !isEditingPending;
      if (verificationStatus === "verified") {
        const identityFields: Array<keyof ProfileFormState> = [
          "name",
          "dateOfBirth",
          "gender",
          "nationalId",
          "nidDocumentUrl",
        ];
        return identityFields.includes(field);
      }
      return false;
    },
    [isEditingPending, savedSnapshot, verificationStatus]
  );

  const hasAnyEditableMissingOrContact = useMemo(() => {
    if (
      verificationStatus === "incomplete" ||
      verificationStatus === "correction_required"
    ) {
      return true;
    }
    if (verificationStatus === "pending") {
      return isEditingPending || missingItems.length > 0;
    }
    return true;
  }, [isEditingPending, missingItems.length, verificationStatus]);

  const handleFieldChange = (field: keyof ProfileFormState, value: string) => {
    setDraftOverrides((prev) => ({ ...prev, [field]: value }));
  };

  const handleFileUpload = async (
    event: React.ChangeEvent<HTMLInputElement>,
    target: "photo" | "nid" | "supporting"
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const allowedImageTypes = [
      "image/png",
      "image/jpeg",
      "image/jpg",
      "image/webp",
    ];
    const allowedDocTypes = [...allowedImageTypes, "application/pdf"];

    if (target === "photo" && !allowedImageTypes.includes(file.type)) {
      toast.error("Profile photo must be a PNG, JPG, or WEBP image.");
      return;
    }
    if (target !== "photo" && !allowedDocTypes.includes(file.type)) {
      toast.error("Documents must be PNG, JPG, WEBP, or PDF files.");
      return;
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      toast.error("File is too large. Maximum allowed size is 450 KB.");
      return;
    }

    try {
      const dataUrl = await readFileAsDataUrl(file);
      if (target === "photo") {
        setDraftOverrides((prev) => ({ ...prev, image: dataUrl }));
      } else if (target === "nid") {
        setDraftOverrides((prev) => ({
          ...prev,
          nidDocumentUrl: dataUrl,
          nidDocumentName: file.name,
        }));
      } else {
        setDraftOverrides((prev) => ({
          ...prev,
          supportingDocumentUrl: dataUrl,
          supportingDocumentName: file.name,
        }));
      }
      toast.success(`${file.name} attached.`);
    } catch {
      toast.error("Failed to process selected file.");
    } finally {
      event.target.value = "";
    }
  };

  const saveProfile = async (submitForVerification: boolean) => {
    if (submitForVerification && missingItems.length > 0) {
      toast.error(
        `Please complete all required fields: ${missingItems
          .map((m) => m.label)
          .join(", ")}.`
      );
      return;
    }

    try {
      if (submitForVerification) setIsSubmittingKyc(true);
      else setIsSavingDraft(true);

      await updateUserProfile({
        name: form.name.trim(),
        phone: form.phone.trim(),
        dateOfBirth: form.dateOfBirth.trim(),
        gender: form.gender.trim(),
        address: form.address.trim(),
        city: form.city.trim(),
        nationalId: form.nationalId.trim(),
        occupation: form.occupation.trim(),
        employmentStatus: form.employmentStatus.trim(),
        monthlyIncome:
          form.monthlyIncome.trim() !== ""
            ? Number(form.monthlyIncome)
            : undefined,
        image: form.image.trim(),
        nidDocumentUrl: form.nidDocumentUrl.trim(),
        nidDocumentName: form.nidDocumentName.trim(),
        supportingDocumentUrl: form.supportingDocumentUrl.trim(),
        supportingDocumentName: form.supportingDocumentName.trim(),
        submitForVerification,
      }).unwrap();

      setDraftOverrides({});
      setIsEditingPending(false);
      toast.success(
        submitForVerification
          ? "Profile submitted! Verification is now pending Staff review."
          : "Profile information saved."
      );
    } catch (err) {
      const msg =
        (err as { data?: { message?: string } })?.data?.message ||
        "Failed to update profile.";
      toast.error(msg);
    } finally {
      setIsSavingDraft(false);
      setIsSubmittingKyc(false);
    }
  };

  const handleUpdateTransactionPin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{4,6}$/.test(newPin)) {
      toast.error("Transaction PIN must be 4 to 6 digits.");
      return;
    }
    if (newPin !== confirmPin) {
      toast.error("New PIN and confirmation PIN do not match.");
      return;
    }

    try {
      const res = await updateTransactionPin({
        currentPin: hasTransactionPin ? currentPin : undefined,
        newPin,
      }).unwrap();

      toast.success(res.message || "Transaction PIN updated.");
      setCurrentPin("");
      setNewPin("");
      setConfirmPin("");
    } catch (err) {
      const msg =
        (err as { data?: { message?: string } })?.data?.message ||
        "Failed to update transaction PIN.";
      toast.error(msg);
    }
  };

  const inputClass = (value: string, locked: boolean, required = true) => {
    if (locked) {
      return "w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3.5 text-sm text-slate-500 outline-none cursor-not-allowed";
    }
    if (required && !value.trim()) {
      return "w-full rounded-xl border border-[#F2BE42]/80 bg-[#FFFDF5]/50 py-2.5 pl-10 pr-3.5 text-sm text-[#1B2330] outline-none focus:border-[#3C9E82] focus:bg-white";
    }
    return "w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3.5 text-sm text-[#1B2330] outline-none focus:border-[#3C9E82]";
  };

  if (isLoading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 bg-[#EFF6F3]">
        <div className="h-9 w-9 animate-spin rounded-full border-[3px] border-[#88D8BE]/45 border-t-[#3C9E82]" />
        <p className="text-sm font-medium text-[#1B2330]/75">
          Loading your KYC profile...
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#EFF6F3] px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#3C9E82]">
              Customer Onboarding &amp; KYC
            </p>
            <h1 className="text-2xl font-bold tracking-tight text-[#1B2330]">
              Complete Your Profile
            </h1>
            <p className="text-sm text-slate-600">
              Complete the personal details and identity documents that were not
              collected during registration.
            </p>
          </div>
          <Link
            href="/dashboard/customer"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#3C9E82] hover:text-[#1B2330]"
          >
            Back to Dashboard
            <ArrowRight size={15} />
          </Link>
        </div>

        <div className="rounded-2xl border border-[#1B2330]/[0.08] bg-white p-5 shadow-sm">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-sm font-bold text-[#1B2330]">
                Profile Completion ({completedCount}/{totalRequiredCount}{" "}
                Required Fields)
              </h2>
              <p className="text-xs text-slate-500">
                {missingItems.length === 0
                  ? hasTransactionPin
                    ? "All required KYC details and your Transaction PIN are complete."
                    : "All KYC fields are filled. Set your 4–6 digit Transaction PIN below."
                  : `Still missing: ${missingItems
                    .map((m) => m.label)
                    .join(", ")}`}
              </p>
            </div>
            <span className="inline-flex w-fit items-center rounded-lg bg-[#EFF6F3] px-3 py-1 text-xs font-bold text-[#3C9E82]">
              {completionPercent}% Complete
            </span>
          </div>

          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#5EBFA2] to-[#3C9E82] transition-all duration-300"
              style={{ width: `${completionPercent}%` }}
            />
          </div>

          <div className="mt-3.5 flex flex-wrap gap-2">
            {completionChecklist.map((item) => (
              <span
                key={item.key}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium ${item.done
                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200/70"
                    : "bg-[#FFFDF5] text-[#9C6F08] border border-[#F2BE42]/50"
                  }`}
              >
                {item.done ? (
                  <CheckCircle2 size={12} />
                ) : (
                  <AlertTriangle size={12} />
                )}
                {item.label}
              </span>
            ))}
            <span
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium ${hasTransactionPin
                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200/70"
                  : "bg-[#FFFDF5] text-[#9C6F08] border border-[#F2BE42]/50"
                }`}
            >
              {hasTransactionPin ? (
                <CheckCircle2 size={12} />
              ) : (
                <KeyRound size={12} />
              )}
              Transaction PIN
            </span>
          </div>
        </div>

        {verificationStatus === "incomplete" && (
          <div className="rounded-2xl border border-[#F2BE42]/45 bg-[#FFFDF5] p-5 shadow-sm">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 rounded-xl bg-[#F2BE42]/20 p-2.5 text-[#D49B1A]">
                <AlertTriangle size={20} />
              </div>
              <div>
                <div className="flex items-center gap-2.5">
                  <h2 className="text-base font-bold text-[#1B2330]">
                    Complete your profile
                  </h2>
                  <span className="rounded-md bg-[#F2BE42]/20 px-2.5 py-0.5 text-xs font-semibold text-[#9C6F08]">
                    Incomplete
                  </span>
                </div>
                <p className="mt-1 text-sm text-slate-600">
                  Please provide your remaining personal details and upload your
                  National ID to apply for a bank account.
                </p>
              </div>
            </div>
          </div>
        )}

        {verificationStatus === "pending" && (
          <div className="rounded-2xl border border-[#88D8BE]/60 bg-white p-5 shadow-sm">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <div className="mt-0.5 rounded-xl bg-[#EFF6F3] p-2.5 text-[#3C9E82]">
                  <Clock size={20} />
                </div>
                <div>
                  <div className="flex items-center gap-2.5">
                    <h2 className="text-base font-bold text-[#1B2330]">
                      Verification Pending
                    </h2>
                    <span className="rounded-md bg-[#88D8BE]/25 px-2.5 py-0.5 text-xs font-semibold text-[#2E7D65]">
                      Pending Staff Review
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-slate-600">
                    Your profile is waiting for Staff review. Saved fields are
                    locked, while any missing fields remain editable.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsEditingPending((prev) => !prev)}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#1B2330] transition hover:bg-slate-50 cursor-pointer"
              >
                <PencilLine size={14} className="text-[#3C9E82]" />
                {isEditingPending ? "Cancel Editing" : "Edit Submission"}
              </button>
            </div>
          </div>
        )}

        {verificationStatus === "correction_required" && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-5 shadow-sm">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 rounded-xl bg-rose-100 p-2.5 text-rose-600">
                <AlertTriangle size={20} />
              </div>
              <div>
                <div className="flex items-center gap-2.5">
                  <h2 className="text-base font-bold text-rose-950">
                    Correction Required
                  </h2>
                  <span className="rounded-md bg-rose-200/70 px-2.5 py-0.5 text-xs font-semibold text-rose-800">
                    Action Needed
                  </span>
                </div>
                <p className="mt-1 text-sm text-rose-800">
                  {verificationNote ||
                    "Staff requested updates to your profile details or documents. Please review and resubmit."}
                </p>
              </div>
            </div>
          </div>
        )}

        {verificationStatus === "verified" && (
          <div className="rounded-2xl border border-emerald-200 bg-white p-5 shadow-sm">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <div className="mt-0.5 rounded-xl bg-emerald-50 p-2.5 text-emerald-600">
                  <CheckCircle2 size={20} />
                </div>
                <div>
                  <div className="flex items-center gap-2.5">
                    <h2 className="text-base font-bold text-[#1B2330]">
                      Profile Verified
                    </h2>
                    <span className="rounded-md bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                      Verified
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-slate-600">
                    {missingItems.length > 0
                      ? "Your account is verified, though some profile details are still empty and remain editable below."
                      : "Your identity verification is complete. You can update contact details anytime or apply for a bank account."}
                  </p>
                </div>
              </div>
              <Link
                href="/dashboard/customer/accounts"
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#88D8BE] px-4 py-2.5 text-sm font-semibold text-[#1B2330] transition hover:bg-[#73CCB0]"
              >
                Apply for Bank Account
                <ArrowRight size={16} />
              </Link>
            </div>
          </div>
        )}

        <div className="overflow-hidden rounded-[24px] border border-[#1B2330]/[0.08] bg-white shadow-sm">
          <div className="h-1.5 w-full bg-gradient-to-r from-[#5EBFA2] via-[#88D8BE] to-[#F2BE42]" />

          <div className="space-y-8 p-6 sm:p-8">
            <section className="space-y-5">
              <div className="flex flex-col gap-1 border-b border-slate-100 pb-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="text-lg font-bold text-[#1B2330]">
                    Personal Information
                  </h3>
                  <p className="text-xs text-slate-500">
                    Highlighted fields were not collected during registration
                    and need to be completed.
                  </p>
                </div>
                {verificationStatus === "verified" && (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                    <Lock size={12} />
                    Verified identity fields are protected
                  </span>
                )}
              </div>

              <div className="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-[#EFF6F3]/45 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-4">
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-white">
                    {form.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={form.image}
                        alt="Profile photo preview"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <Camera size={24} className="text-slate-400" />
                    )}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[#1B2330]">
                      Profile Photo{" "}
                      <span className="font-normal text-slate-500">
                        (Optional)
                      </span>
                    </p>
                    <p className="text-xs text-slate-500">
                      PNG, JPG, or WEBP up to 450 KB.
                    </p>
                  </div>
                </div>

                {!isFieldLocked("image") && (
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#1B2330]/15 bg-white px-3.5 py-2 text-xs font-semibold text-[#1B2330] transition hover:bg-slate-50">
                      <Upload size={14} />
                      Upload Photo
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        aria-label="Upload optional profile photo"
                        className="sr-only"
                        onChange={(e) => handleFileUpload(e, "photo")}
                      />
                    </label>
                    {form.image && (
                      <button
                        type="button"
                        aria-label="Remove profile photo"
                        onClick={() => handleFieldChange("image", "")}
                        className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-white px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 size={14} />
                        Remove
                      </button>
                    )}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label
                      htmlFor="kyc-full-name"
                      className="text-xs font-semibold text-[#1B2330]"
                    >
                      Full Name <span className="text-rose-500">*</span>
                    </label>
                    {!form.name.trim() && (
                      <span className="text-[11px] font-semibold text-[#9C6F08]">
                        Missing
                      </span>
                    )}
                  </div>
                  <div className="relative">
                    <User
                      size={16}
                      className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      id="kyc-full-name"
                      type="text"
                      aria-label="Full Name"
                      disabled={isFieldLocked("name")}
                      value={form.name}
                      onChange={(e) => handleFieldChange("name", e.target.value)}
                      placeholder="Rahim Ahmed"
                      className={inputClass(form.name, isFieldLocked("name"))}
                    />
                  </div>
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label
                      htmlFor="kyc-email"
                      className="text-xs font-semibold text-[#1B2330]"
                    >
                      Email Address
                    </label>
                    <span className="text-[11px] font-medium text-emerald-700">
                      Registered
                    </span>
                  </div>
                  <div className="relative">
                    <Mail
                      size={16}
                      className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      id="kyc-email"
                      type="email"
                      aria-label="Registered Email Address"
                      disabled
                      value={form.email}
                      className="w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3.5 text-sm text-slate-500 outline-none"
                    />
                  </div>
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label
                      htmlFor="kyc-phone"
                      className="text-xs font-semibold text-[#1B2330]"
                    >
                      Phone Number <span className="text-rose-500">*</span>
                    </label>
                    {!form.phone.trim() && (
                      <span className="text-[11px] font-semibold text-[#9C6F08]">
                        Missing
                      </span>
                    )}
                  </div>
                  <div className="relative">
                    <Phone
                      size={16}
                      className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      id="kyc-phone"
                      type="tel"
                      aria-label="Phone Number"
                      disabled={isFieldLocked("phone")}
                      value={form.phone}
                      onChange={(e) =>
                        handleFieldChange("phone", e.target.value)
                      }
                      placeholder="017XXXXXXXX"
                      className={inputClass(form.phone, isFieldLocked("phone"))}
                    />
                  </div>
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label
                      htmlFor="kyc-dob"
                      className="text-xs font-semibold text-[#1B2330]"
                    >
                      Date of Birth <span className="text-rose-500">*</span>
                    </label>
                    {!form.dateOfBirth.trim() && (
                      <span className="text-[11px] font-semibold text-[#9C6F08]">
                        Missing
                      </span>
                    )}
                  </div>
                  <div className="relative">
                    <Calendar
                      size={16}
                      className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      id="kyc-dob"
                      type="date"
                      aria-label="Date of Birth"
                      disabled={isFieldLocked("dateOfBirth")}
                      value={form.dateOfBirth}
                      onChange={(e) =>
                        handleFieldChange("dateOfBirth", e.target.value)
                      }
                      className={inputClass(
                        form.dateOfBirth,
                        isFieldLocked("dateOfBirth")
                      )}
                    />
                  </div>
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label
                      htmlFor="kyc-gender"
                      className="text-xs font-semibold text-[#1B2330]"
                    >
                      Gender <span className="text-rose-500">*</span>
                    </label>
                    {!form.gender.trim() && (
                      <span className="text-[11px] font-semibold text-[#9C6F08]">
                        Missing
                      </span>
                    )}
                  </div>
                  <select
                    id="kyc-gender"
                    aria-label="Gender"
                    disabled={isFieldLocked("gender")}
                    value={form.gender}
                    onChange={(e) =>
                      handleFieldChange("gender", e.target.value)
                    }
                    className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none focus:border-[#3C9E82] ${isFieldLocked("gender")
                        ? "cursor-not-allowed border-slate-200 bg-slate-50 text-slate-500"
                        : !form.gender.trim()
                          ? "border-[#F2BE42]/80 bg-[#FFFDF5]/50 text-[#1B2330]"
                          : "border-slate-200 bg-white text-[#1B2330]"
                      }`}
                  >
                    <option value="">Select gender</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                    <option value="Prefer not to say">Prefer not to say</option>
                  </select>
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label
                      htmlFor="kyc-nid"
                      className="text-xs font-semibold text-[#1B2330]"
                    >
                      National ID / Identification Number{" "}
                      <span className="text-rose-500">*</span>
                    </label>
                    {!form.nationalId.trim() && (
                      <span className="text-[11px] font-semibold text-[#9C6F08]">
                        Missing
                      </span>
                    )}
                  </div>
                  <div className="relative">
                    <CreditCard
                      size={16}
                      className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      id="kyc-nid"
                      type="text"
                      aria-label="National ID or Identification Number"
                      disabled={isFieldLocked("nationalId")}
                      value={form.nationalId}
                      onChange={(e) =>
                        handleFieldChange("nationalId", e.target.value)
                      }
                      placeholder="Enter your NID / Passport number"
                      className={inputClass(
                        form.nationalId,
                        isFieldLocked("nationalId")
                      )}
                    />
                  </div>
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label
                      htmlFor="kyc-occupation"
                      className="text-xs font-semibold text-[#1B2330]"
                    >
                      Occupation <span className="text-rose-500">*</span>
                    </label>
                    {!form.occupation.trim() && (
                      <span className="text-[11px] font-semibold text-[#9C6F08]">
                        Missing
                      </span>
                    )}
                  </div>
                  <div className="relative">
                    <Briefcase
                      size={16}
                      className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      id="kyc-occupation"
                      type="text"
                      aria-label="Occupation"
                      disabled={isFieldLocked("occupation")}
                      value={form.occupation}
                      onChange={(e) =>
                        handleFieldChange("occupation", e.target.value)
                      }
                      placeholder="Software Engineer, Business Owner, Student..."
                      className={inputClass(
                        form.occupation,
                        isFieldLocked("occupation")
                      )}
                    />
                  </div>
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label
                      htmlFor="kyc-city"
                      className="text-xs font-semibold text-[#1B2330]"
                    >
                      City <span className="text-rose-500">*</span>
                    </label>
                    {!form.city.trim() && (
                      <span className="text-[11px] font-semibold text-[#9C6F08]">
                        Missing
                      </span>
                    )}
                  </div>
                  <div className="relative">
                    <Building2
                      size={16}
                      className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      id="kyc-city"
                      type="text"
                      aria-label="City"
                      disabled={isFieldLocked("city")}
                      value={form.city}
                      onChange={(e) => handleFieldChange("city", e.target.value)}
                      placeholder="Dhaka"
                      className={inputClass(form.city, isFieldLocked("city"))}
                    />
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <div className="mb-1.5 flex items-center justify-between">
                    <label
                      htmlFor="kyc-address"
                      className="text-xs font-semibold text-[#1B2330]"
                    >
                      Residential Address{" "}
                      <span className="text-rose-500">*</span>
                    </label>
                    {!form.address.trim() && (
                      <span className="text-[11px] font-semibold text-[#9C6F08]">
                        Missing
                      </span>
                    )}
                  </div>
                  <div className="relative">
                    <MapPin
                      size={16}
                      className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      id="kyc-address"
                      type="text"
                      aria-label="Residential Address"
                      disabled={isFieldLocked("address")}
                      value={form.address}
                      onChange={(e) =>
                        handleFieldChange("address", e.target.value)
                      }
                      placeholder="House 14, Road 6, Dhanmondi"
                      className={inputClass(
                        form.address,
                        isFieldLocked("address")
                      )}
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="kyc-employment"
                    className="mb-1.5 block text-xs font-semibold text-[#1B2330]"
                  >
                    Employment Status{" "}
                    <span className="font-normal text-slate-400">
                      (Optional)
                    </span>
                  </label>
                  <select
                    id="kyc-employment"
                    aria-label="Employment Status"
                    disabled={isFieldLocked("employmentStatus")}
                    value={form.employmentStatus}
                    onChange={(e) =>
                      handleFieldChange("employmentStatus", e.target.value)
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#1B2330] outline-none focus:border-[#3C9E82] disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500"
                  >
                    <option value="">Select employment status</option>
                    <option value="Employed">Employed</option>
                    <option value="Self-Employed">Self-Employed</option>
                    <option value="Business Owner">Business Owner</option>
                    <option value="Student">Student</option>
                    <option value="Retired">Retired</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="kyc-income"
                    className="mb-1.5 block text-xs font-semibold text-[#1B2330]"
                  >
                    Monthly Income{" "}
                    <span className="font-normal text-slate-400">
                      (Optional)
                    </span>
                  </label>
                  <div className="relative">
                    <DollarSign
                      size={16}
                      className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      id="kyc-income"
                      type="number"
                      min={0}
                      aria-label="Monthly Income"
                      disabled={isFieldLocked("monthlyIncome")}
                      value={form.monthlyIncome}
                      onChange={(e) =>
                        handleFieldChange("monthlyIncome", e.target.value)
                      }
                      placeholder="e.g. 50000"
                      className={inputClass(
                        form.monthlyIncome,
                        isFieldLocked("monthlyIncome"),
                        false
                      )}
                    />
                  </div>
                </div>
              </div>
            </section>

            <section className="space-y-5">
              <div className="border-b border-slate-100 pb-3">
                <h3 className="text-lg font-bold text-[#1B2330]">
                  Identity Verification Documents
                </h3>
                <p className="text-xs text-slate-500">
                  Upload a clear scan/photo of your NID (PNG, JPG, WEBP, or PDF
                  up to 450 KB) or provide a secure HTTPS document link.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div
                  className={`flex flex-col justify-between rounded-2xl border p-4 ${!form.nidDocumentUrl.trim()
                      ? "border-[#F2BE42]/70 bg-[#FFFDF5]/50"
                      : "border-slate-200 bg-[#EFF6F3]/35"
                    }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold text-[#1B2330]">
                        NID Document Upload{" "}
                        <span className="text-rose-500">*</span>
                      </span>
                      {form.nidDocumentUrl ? (
                        <span className="inline-flex items-center gap-1 rounded-md bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                          <CheckCircle2 size={12} />
                          Attached
                        </span>
                      ) : (
                        <span className="text-[11px] font-semibold text-[#9C6F08]">
                          Missing
                        </span>
                      )}
                    </div>

                    {form.nidDocumentUrl && (
                      <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2">
                        <div className="flex min-w-0 items-center gap-2">
                          <FileText
                            size={16}
                            className="shrink-0 text-[#3C9E82]"
                          />
                          <span className="truncate text-xs font-medium text-[#1B2330]">
                            {form.nidDocumentName || "NID Document Attached"}
                          </span>
                        </div>
                        {!isFieldLocked("nidDocumentUrl") && (
                          <button
                            type="button"
                            aria-label="Remove NID document"
                            onClick={() =>
                              setDraftOverrides((prev) => ({
                                ...prev,
                                nidDocumentUrl: "",
                                nidDocumentName: "",
                              }))
                            }
                            className="text-rose-500 hover:text-rose-700"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    )}

                    {!isFieldLocked("nidDocumentUrl") && (
                      <input
                        type="url"
                        aria-label="NID Document URL"
                        value={
                          form.nidDocumentUrl.startsWith("data:")
                            ? ""
                            : form.nidDocumentUrl
                        }
                        onChange={(e) =>
                          setDraftOverrides((prev) => ({
                            ...prev,
                            nidDocumentUrl: e.target.value,
                            nidDocumentName: e.target.value
                              ? "External Document URL"
                              : "",
                          }))
                        }
                        placeholder="Or paste https:// document URL"
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-[#1B2330] outline-none focus:border-[#3C9E82]"
                      />
                    )}
                  </div>

                  {!isFieldLocked("nidDocumentUrl") && (
                    <label className="mt-4 inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#3C9E82]/40 bg-white px-4 py-2.5 text-xs font-semibold text-[#1B2330] transition hover:bg-[#EFF6F3]">
                      <Upload size={14} className="text-[#3C9E82]" />
                      {form.nidDocumentUrl
                        ? "Replace NID File"
                        : "Upload NID File"}
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp,application/pdf"
                        aria-label="Upload NID document file"
                        className="sr-only"
                        onChange={(e) => handleFileUpload(e, "nid")}
                      />
                    </label>
                  )}
                </div>

                <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-[#EFF6F3]/35 p-4">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold text-[#1B2330]">
                        Supporting Document{" "}
                        <span className="text-xs font-normal text-slate-500">
                          (Optional)
                        </span>
                      </span>
                      {form.supportingDocumentUrl && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                          <CheckCircle2 size={12} />
                          Attached
                        </span>
                      )}
                    </div>

                    {form.supportingDocumentUrl && (
                      <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2">
                        <div className="flex min-w-0 items-center gap-2">
                          <FileText
                            size={16}
                            className="shrink-0 text-[#3C9E82]"
                          />
                          <span className="truncate text-xs font-medium text-[#1B2330]">
                            {form.supportingDocumentName ||
                              "Supporting Document Attached"}
                          </span>
                        </div>
                        {!isFieldLocked("supportingDocumentUrl") && (
                          <button
                            type="button"
                            aria-label="Remove supporting document"
                            onClick={() =>
                              setDraftOverrides((prev) => ({
                                ...prev,
                                supportingDocumentUrl: "",
                                supportingDocumentName: "",
                              }))
                            }
                            className="text-rose-500 hover:text-rose-700"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    )}

                    {!isFieldLocked("supportingDocumentUrl") && (
                      <input
                        type="url"
                        aria-label="Supporting Document URL"
                        value={
                          form.supportingDocumentUrl.startsWith("data:")
                            ? ""
                            : form.supportingDocumentUrl
                        }
                        onChange={(e) =>
                          setDraftOverrides((prev) => ({
                            ...prev,
                            supportingDocumentUrl: e.target.value,
                            supportingDocumentName: e.target.value
                              ? "External Supporting URL"
                              : "",
                          }))
                        }
                        placeholder="Utility bill / TIN / Salary slip URL"
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-[#1B2330] outline-none focus:border-[#3C9E82]"
                      />
                    )}
                  </div>

                  {!isFieldLocked("supportingDocumentUrl") && (
                    <label className="mt-4 inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-[#1B2330] transition hover:bg-slate-50">
                      <Upload size={14} />
                      {form.supportingDocumentUrl
                        ? "Replace Supporting File"
                        : "Upload Supporting File"}
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp,application/pdf"
                        aria-label="Upload supporting document file"
                        className="sr-only"
                        onChange={(e) => handleFileUpload(e, "supporting")}
                      />
                    </label>
                  )}
                </div>
              </div>
            </section>

            {hasAnyEditableMissingOrContact && (
              <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
                <Button
                  type="button"
                  isDisabled={isSavingDraft || isSubmittingKyc}
                  onPress={() => saveProfile(false)}
                  className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-[#1B2330] hover:bg-slate-50"
                >
                  {isSavingDraft
                    ? "Saving..."
                    : verificationStatus === "verified"
                      ? "Save Profile Changes"
                      : "Save Draft"}
                </Button>

                {verificationStatus !== "verified" && (
                  <Button
                    type="button"
                    isDisabled={isSavingDraft || isSubmittingKyc}
                    onPress={() => saveProfile(true)}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#88D8BE] px-6 py-2.5 text-sm font-bold text-[#1B2330] hover:bg-[#73CCB0]"
                  >
                    <ShieldCheck size={17} />
                    {isSubmittingKyc
                      ? "Submitting for Verification..."
                      : verificationStatus === "pending"
                        ? "Update & Resubmit for Verification"
                        : "Submit profile for verification"}
                  </Button>
                )}
              </div>
            )}
          </div>
        </div>

        <form
          onSubmit={handleUpdateTransactionPin}
          className="rounded-[24px] border border-[#1B2330]/[0.08] bg-white p-6 shadow-sm sm:p-8"
        >
          <div className="flex flex-col gap-2 border-b border-slate-100 pb-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2.5">
              <KeyRound size={18} className="text-[#3C9E82]" />
              <div>
                <h3 className="text-base font-bold text-[#1B2330]">
                  Transaction Security PIN
                </h3>
                <p className="text-xs text-slate-500">
                  {hasTransactionPin
                    ? "Update your 4–6 digit PIN used to authorize transfers and loan repayments."
                    : "Not collected at registration — set a 4–6 digit PIN to authorize transfers and loan repayments."}
                </p>
              </div>
            </div>
            <span
              className={`inline-flex w-fit items-center rounded-md px-2.5 py-1 text-xs font-semibold ${hasTransactionPin
                  ? "bg-emerald-100 text-emerald-800"
                  : "bg-[#F2BE42]/20 text-[#9C6F08]"
                }`}
            >
              {hasTransactionPin ? "PIN Active" : "PIN Not Set"}
            </span>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
            {hasTransactionPin && (
              <div>
                <label
                  htmlFor="current-pin"
                  className="mb-1.5 block text-xs font-semibold text-[#1B2330]"
                >
                  Current PIN
                </label>
                <input
                  id="current-pin"
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  aria-label="Current Transaction PIN"
                  value={currentPin}
                  onChange={(e) => setCurrentPin(e.target.value)}
                  placeholder="••••"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#3C9E82]"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="new-pin"
                className="mb-1.5 block text-xs font-semibold text-[#1B2330]"
              >
                New PIN (4–6 digits)
              </label>
              <input
                id="new-pin"
                type="password"
                inputMode="numeric"
                maxLength={6}
                aria-label="New Transaction PIN"
                value={newPin}
                onChange={(e) => setNewPin(e.target.value)}
                placeholder="••••"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#3C9E82]"
              />
            </div>

            <div>
              <label
                htmlFor="confirm-pin"
                className="mb-1.5 block text-xs font-semibold text-[#1B2330]"
              >
                Confirm PIN
              </label>
              <input
                id="confirm-pin"
                type="password"
                inputMode="numeric"
                maxLength={6}
                aria-label="Confirm Transaction PIN"
                value={confirmPin}
                onChange={(e) => setConfirmPin(e.target.value)}
                placeholder="••••"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#3C9E82]"
              />
            </div>
          </div>

          <div className="mt-4 flex justify-end">
            <Button
              type="submit"
              isDisabled={isUpdatingPin}
              className="rounded-xl bg-[#1B2330] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#2B3648]"
            >
              {isUpdatingPin
                ? "Updating PIN..."
                : hasTransactionPin
                  ? "Update Transaction PIN"
                  : "Set Transaction PIN"}
            </Button>
          </div>
        </form>
        <TwoFactorSettingsCard />
      </div>
    </div>
  );
}