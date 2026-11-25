"use client";

import React from "react";
import { AlertTriangle, ShieldCheck, X } from "lucide-react";

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "primary" | "danger";
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  tone = "primary",
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1B2330]/45 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-md overflow-hidden rounded-[24px] border border-[#1B2330]/[0.1] bg-white shadow-2xl">
        <div
          className={`h-1.5 w-full ${
            tone === "danger"
              ? "bg-gradient-to-r from-rose-500 to-amber-500"
              : "bg-gradient-to-r from-[#5EBFA2] via-[#88D8BE] to-[#F2BE42]"
          }`}
        />

        <div className="p-6 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <span
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                  tone === "danger"
                    ? "bg-rose-50 text-rose-600"
                    : "bg-[#EFF6F3] text-[#3C9E82]"
                }`}
              >
                {tone === "danger" ? (
                  <AlertTriangle className="h-5 w-5" />
                ) : (
                  <ShieldCheck className="h-5 w-5" />
                )}
              </span>
              <h2
                id="confirm-dialog-title"
                className="text-base font-extrabold text-[#1B2330]"
              >
                {title}
              </h2>
            </div>

            <button
              type="button"
              aria-label="Close confirmation dialog"
              disabled={loading}
              onClick={onCancel}
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <p className="text-xs leading-relaxed text-slate-600">{description}</p>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              disabled={loading}
              onClick={onCancel}
              className="h-10 rounded-xl border border-slate-200 px-4 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer disabled:opacity-50"
            >
              {cancelLabel}
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={onConfirm}
              className={`h-10 rounded-full px-5 text-xs font-bold transition cursor-pointer disabled:opacity-50 ${
                tone === "danger"
                  ? "bg-rose-600 text-white hover:bg-rose-700"
                  : "bg-[#88D8BE] text-[#1B2330] hover:bg-[#73CCB0]"
              }`}
            >
              {loading ? "Processing..." : confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}