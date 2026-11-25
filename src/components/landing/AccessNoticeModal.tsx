"use client";

import React, { useEffect } from "react";
import { ShieldAlert, Lock, ArrowRight, X } from "lucide-react";

export interface AccessNoticeState {
  open: boolean;
  kind: "verification_required" | "role_restricted";
  title: string;
  statusLabel?: string;
  message: string;
  primaryLabel: string;
  primaryHref: string;
}

interface AccessNoticeModalProps {
  notice: AccessNoticeState | null;
  onClose: () => void;
  onNavigate: (href: string) => void;
}

export default function AccessNoticeModal({
  notice,
  onClose,
  onNavigate,
}: AccessNoticeModalProps) {
  useEffect(() => {
    if (!notice?.open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [notice?.open, onClose]);

  if (!notice?.open) return null;

  const isVerification = notice.kind === "verification_required";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#102A43]/50 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="access-notice-title"
    >
      <div className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-xl border border-[#102A43]/10">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close dialog"
          className="absolute top-4 right-4 flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-[#F5F7FA] hover:text-[#102A43] transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-start gap-3.5 pr-8">
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
              isVerification
                ? "bg-[#F2B84B]/20 text-[#102A43]"
                : "bg-[#EAF5F1] text-[#1D8A78]"
            }`}
          >
            {isVerification ? (
              <ShieldAlert className="w-5 h-5" />
            ) : (
              <Lock className="w-5 h-5" />
            )}
          </div>
          <div>
            {notice.statusLabel && (
              <p className="text-xs font-semibold text-[#1D8A78] mb-1">
                {notice.statusLabel}
              </p>
            )}
            <h2
              id="access-notice-title"
              className="text-lg font-bold text-[#102A43] tracking-tight"
            >
              {notice.title}
            </h2>
          </div>
        </div>

        <p className="mt-4 text-sm text-[#344054] leading-relaxed">{notice.message}</p>

        <div className="mt-6 flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-lg border border-slate-200 text-sm font-semibold text-[#344054] hover:bg-[#F5F7FA] transition-colors cursor-pointer"
          >
            Stay on Page
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onNavigate(notice.primaryHref);
            }}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#1D8A78] hover:bg-[#177263] text-sm font-semibold text-white transition-colors cursor-pointer"
          >
            <span>{notice.primaryLabel}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}