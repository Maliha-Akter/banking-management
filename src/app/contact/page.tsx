"use client";

import React, { useState } from "react";
import { Mail, MessageSquare, CheckCircle2, Send } from "lucide-react";
import { toast } from "react-toastify";
import Navbar, { NavbarUser } from "@/components/Navbar";
import Footer from "@/components/Footer";
import { authClient } from "@/app/lib/auth-client";
import { normalizeRole } from "@/lib/navigation";

export default function ContactPage() {
  const { data: session } = authClient.useSession();
  const user = (session?.user as NavbarUser | undefined) ?? null;
  const isLoggedIn = Boolean(user);
  const role = isLoggedIn ? normalizeRole(user?.role) : "guest";

  const [name, setName] = useState(user?.name || "");
  const [email, setEmail] = useState(user?.email || "");
  const [topic, setTopic] = useState("Account Verification");
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.includes("@") || message.trim().length < 10) {
      toast.error("Please enter a valid email and at least 10 characters in your message.");
      return;
    }
    setSubmitted(true);
    toast.success("Your support inquiry has been recorded.");
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F7FA] text-[#102A43]">
      <Navbar />
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
          <div className="md:col-span-5 space-y-4">
            <p className="text-sm font-semibold text-[#1D8A78]">Contact Support</p>
            <h1 className="text-3xl font-extrabold tracking-tight text-[#102A43]">
              We are here to help
            </h1>
            <p className="text-sm text-[#344054] leading-relaxed">
              Have questions about KYC profile verification, account status, or transaction
              histories? Send us a message below.
            </p>
            <div className="rounded-2xl bg-white p-5 border border-[#102A43]/[0.08] space-y-3 text-sm">
              <div className="flex items-center gap-2.5 text-[#102A43] font-semibold">
                <Mail className="w-4 h-4 text-[#1D8A78]" />
                <span>support@finova.demo</span>
              </div>
              <div className="flex items-center gap-2.5 text-[#344054]">
                <MessageSquare className="w-4 h-4 text-[#1D8A78]" />
                <span>Simulated banking help desk</span>
              </div>
            </div>
          </div>

          <div className="md:col-span-7 rounded-2xl bg-white p-6 sm:p-8 border border-[#102A43]/[0.08]">
            {submitted ? (
              <div className="py-6 text-center space-y-3">
                <CheckCircle2 className="w-10 h-10 text-[#1D8A78] mx-auto" />
                <h2 className="text-xl font-bold text-[#102A43]">Message Received</h2>
                <p className="text-sm text-[#344054]">
                  Thank you, {name || "visitor"}. Your inquiry regarding {topic} has been logged.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSubmitted(false);
                    setMessage("");
                  }}
                  className="mt-2 px-5 py-2.5 rounded-xl bg-[#EAF5F1] text-sm font-semibold text-[#102A43] cursor-pointer"
                >
                  Send Another Inquiry
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label htmlFor="contact-name" className="text-xs font-semibold text-[#102A43]">
                    Full Name
                  </label>
                  <input
                    id="contact-name"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F5F7FA] px-3.5 py-2.5 text-sm outline-none focus:border-[#1D8A78] focus:bg-white"
                  />
                </div>
                <div>
                  <label htmlFor="contact-email" className="text-xs font-semibold text-[#102A43]">
                    Email Address
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F5F7FA] px-3.5 py-2.5 text-sm outline-none focus:border-[#1D8A78] focus:bg-white"
                  />
                </div>
                <div>
                  <label htmlFor="contact-topic" className="text-xs font-semibold text-[#102A43]">
                    Topic
                  </label>
                  <select
                    id="contact-topic"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F5F7FA] px-3.5 py-2.5 text-sm outline-none focus:border-[#1D8A78] focus:bg-white"
                  >
                    <option>Account Verification</option>
                    <option>Blocked or Frozen Account</option>
                    <option>Transfers &amp; PIN Support</option>
                    <option>Loan Inquiries</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="contact-message" className="text-xs font-semibold text-[#102A43]">
                    Message
                  </label>
                  <textarea
                    id="contact-message"
                    required
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Describe how we can assist you..."
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F5F7FA] px-3.5 py-2.5 text-sm outline-none focus:border-[#1D8A78] focus:bg-white"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 w-full py-3 rounded-xl bg-[#1D8A78] hover:bg-[#177263] text-sm font-semibold text-white transition-colors cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>Send Message</span>
                </button>
              </form>
            )}
          </div>
        </div>
      </main>
      <Footer isLoggedIn={isLoggedIn} userRole={role} />
    </div>
  );
}