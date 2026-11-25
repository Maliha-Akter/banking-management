"use client";

import React, { useState } from "react";
import { ClipboardCheck, Check, X, RefreshCw } from "lucide-react";
import { toast } from "react-toastify";
import ConfirmDialog from "@/components/ConfirmDialog";
import {
  useGetAdminRequestsQuery,
  useReviewRequestMutation,
  type DepositWithdrawRequestRecord,
} from "@/store/api/adminApi";

type RequestFilterStatus = "Pending" | "Under Review" | "Approved" | "Rejected";

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(
    amount || 0
  );

export default function StaffRequestsPage() {
  const [statusFilter, setStatusFilter] =
    useState<RequestFilterStatus>("Pending");
  const [pendingDecision, setPendingDecision] = useState<{
    req: DepositWithdrawRequestRecord;
    decision: "Approved" | "Rejected";
  } | null>(null);

  const {
    data: requests = [],
    isLoading,
    isFetching,
    refetch,
  } = useGetAdminRequestsQuery({ status: statusFilter });

  const [reviewRequest, { isLoading: isProcessing }] =
    useReviewRequestMutation();

  const handleConfirmReview = async () => {
    if (!pendingDecision) return;
    const { req, decision } = pendingDecision;

    try {
      const res = await reviewRequest({
        requestId: req._id,
        decision,
        reviewNote: `Reviewed by Bank Staff (${decision})`,
      }).unwrap();

      toast.success(res.message || `Request ${decision.toLowerCase()}!`);
      setPendingDecision(null);
    } catch (err) {
      toast.error(
        (err as { data?: { message?: string } })?.data?.message ||
          "Error processing request decision."
      );
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-[#1B2330]/[0.08] pb-5 sm:flex-row sm:items-center dark:border-slate-800">
        <div>
          <h1 className="flex items-center gap-2.5 text-2xl font-extrabold tracking-tight text-[#1B2330] sm:text-3xl dark:text-slate-100">
            <ClipboardCheck className="h-6 w-6 text-[#3C9E82]" />
            Deposit &amp; Withdrawal Queue
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Approve or reject customer deposit and withdrawal requests.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex w-fit items-center gap-1 rounded-xl border border-[#1B2330]/[0.08] bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
            {(
              ["Pending", "Under Review", "Approved", "Rejected"] as const
            ).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`cursor-pointer rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                  statusFilter === status
                    ? "bg-[#1B2330] text-white dark:bg-[#88D8BE] dark:text-[#1B2330]"
                    : "text-slate-600 hover:text-[#1B2330] dark:text-slate-400 dark:hover:text-slate-100"
                }`}
              >
                {status}
              </button>
            ))}
          </div>

          <button
            type="button"
            aria-label="Refresh requests"
            onClick={() => refetch()}
            disabled={isFetching}
            className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <RefreshCw
              className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`}
            />
          </button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-[#1B2330]/[0.08] bg-white dark:border-slate-800 dark:bg-slate-900">
        {isLoading ? (
          <div className="flex items-center justify-center py-16">
            <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-[#88D8BE]/40 border-t-[#3C9E82]" />
          </div>
        ) : requests.length === 0 ? (
          <p className="p-10 text-center text-sm text-slate-500 dark:text-slate-400">
            No {statusFilter.toLowerCase()} requests found.
          </p>
        ) : (
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-100 bg-[#EFF6F3]/40 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:border-slate-800 dark:bg-slate-800/70 dark:text-slate-400">
                <th className="px-5 py-3.5">Type</th>
                <th className="px-5 py-3.5">Account</th>
                <th className="px-5 py-3.5">Amount</th>
                <th className="px-5 py-3.5">Description</th>
                <th className="px-5 py-3.5">Requested</th>
                <th className="px-5 py-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs dark:divide-slate-800">
              {requests.map((req) => {
                const canReview =
                  req.status === "Pending" || req.status === "Under Review";
                return (
                  <tr
                    key={req._id}
                    className="hover:bg-[#EFF6F3]/30 dark:hover:bg-slate-800/40"
                  >
                    <td className="px-5 py-3.5 font-bold text-[#1B2330] dark:text-slate-100">
                      {req.type}
                    </td>
                    <td className="px-5 py-3.5 font-mono text-slate-600 dark:text-slate-300">
                      #{req.accountNumber}
                    </td>
                    <td className="px-5 py-3.5 font-bold tabular-nums text-[#3C9E82] dark:text-emerald-400">
                      {formatCurrency(req.amount)}
                    </td>
                    <td className="max-w-[220px] truncate px-5 py-3.5 text-slate-500 dark:text-slate-400">
                      {req.description || "—"}
                    </td>
                    <td className="px-5 py-3.5 tabular-nums text-slate-500 dark:text-slate-400">
                      {new Date(req.createdAt).toLocaleDateString()}
                    </td>
                    <td className="space-x-2 whitespace-nowrap px-5 py-3.5 text-right">
                      {canReview ? (
                        <>
                          <button
                            type="button"
                            disabled={isProcessing}
                            onClick={() =>
                              setPendingDecision({
                                req,
                                decision: "Approved",
                              })
                            }
                            className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#88D8BE] px-3 py-1.5 font-bold text-[#1B2330] transition hover:bg-[#73CCB0] disabled:opacity-50"
                          >
                            <Check className="h-3.5 w-3.5" /> Approve
                          </button>
                          <button
                            type="button"
                            disabled={isProcessing}
                            onClick={() =>
                              setPendingDecision({
                                req,
                                decision: "Rejected",
                              })
                            }
                            className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-red-50 px-3 py-1.5 font-semibold text-red-600 transition hover:bg-red-600 hover:text-white disabled:opacity-50 dark:bg-rose-500/15 dark:text-rose-300 dark:hover:bg-rose-600 dark:hover:text-white"
                          >
                            <X className="h-3.5 w-3.5" /> Reject
                          </button>
                        </>
                      ) : (
                        <span className="font-semibold text-slate-500 dark:text-slate-400">
                          {req.status}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(pendingDecision)}
        title={
          pendingDecision?.decision === "Approved"
            ? `Approve ${pendingDecision.req.type} Request`
            : `Reject ${pendingDecision?.req.type || ""} Request`
        }
        description={
          pendingDecision?.decision === "Approved"
            ? `Approve this ${pendingDecision.req.type.toLowerCase()} of ${formatCurrency(
                pendingDecision.req.amount
              )} for account #${
                pendingDecision.req.accountNumber
              }? This updates the account balance immediately.`
            : `Reject this ${pendingDecision?.req.type.toLowerCase()} request of ${formatCurrency(
                pendingDecision?.req.amount || 0
              )} for account #${pendingDecision?.req.accountNumber}?`
        }
        confirmLabel={
          pendingDecision?.decision === "Approved"
            ? "Confirm & Approve"
            : "Reject Request"
        }
        tone={
          pendingDecision?.decision === "Rejected" ? "danger" : "primary"
        }
        loading={isProcessing}
        onConfirm={handleConfirmReview}
        onCancel={() => setPendingDecision(null)}
      />
    </div>
  );
}