import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useChat } from "../contexts/ChatContext";
import { useAuth } from "../contexts/AuthContext";
import { Sidebar } from "../components/Sidebar";
import { Send, Sparkles } from "lucide-react";

export function NewChatLanding() {
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const { sendMessage } = useChat();
  const { hasActiveSubscription, loadingSubscription } = useAuth();
  const navigate = useNavigate();
  const [showSubscriptionModal, setShowSubscriptionModal] = useState(false);

  const handleSubmit = async (message: string) => {
    if (!message.trim() || isLoading) return;

    if (loadingSubscription) {
      return;
    }

    if (!hasActiveSubscription) {
      setShowSubscriptionModal(true);
      return;
    }

    setIsLoading(true);
    await sendMessage(message);
    setIsLoading(false);
    navigate("/chat");
  };

  const handleFormSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    handleSubmit(input);
  };

  // Handle Enter/Shift+Enter in textarea
  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleFormSubmit();
    }
    // Shift+Enter: default behavior (new line)
  };

  // Sidebar state for all screen sizes
  const [isSidebarOpen, setIsSidebarOpen] = useState(window.innerWidth >= 1024);

  // Listen for window resize to auto-open sidebar on desktop
  // and close on mobile
  React.useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 1024) {
        setIsSidebarOpen(true);
      } else {
        setIsSidebarOpen(false);
      }
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);
  // ...existing code...
  return (
    <div className="flex min-h-screen bg-white">
      {/* Sidebar */}
      <Sidebar
        isOpen={isSidebarOpen}
        onToggle={() => setIsSidebarOpen(!isSidebarOpen)}
      />

      {/* Sidebar toggle button for all screen sizes */}
      <button
        onClick={() => setIsSidebarOpen(!isSidebarOpen)}
        className={`fixed top-4 left-4 z-30 p-3 bg-[var(--brand-primary)] text-white rounded-xl shadow-lg hover:bg-[#e54e42] transition-all ${
          isSidebarOpen ? "opacity-0 pointer-events-none" : "opacity-100"
        }`}
        aria-label={isSidebarOpen ? "Close sidebar" : "Open sidebar"}
      >
        <span className="sr-only">Toggle sidebar</span>
        <svg
          width="24"
          height="24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="lucide lucide-panel-left"
        >
          <rect width="18" height="18" x="3" y="3" rx="2" />
          <path d="M9 3v18" />
        </svg>
      </button>

      {/* Main content, add left margin when sidebar is open on desktop */}
      <main
        className={`flex-1 flex flex-col items-center justify-center p-4 relative overflow-hidden transition-all duration-300 ${
          isSidebarOpen && window.innerWidth >= 1024 ? "lg:ml-96" : ""
        }`}
      >
        <div className="relative w-full max-w-3xl">
          <div className="text-center mb-12 animate-fade-in">
            <div className="inline-flex items-center justify-center w-20 h-20 bg-gray-100 rounded-3xl mb-6 shadow-lg border border-gray-200">
              <img
                src="/logo_full.png"
                alt="GPT Logo"
                className="w-16 h-16 object-contain"
              />
            </div>
            <h1 className="text-5xl font-bold text-gray-900 mb-4">
              I’m here to assist you with your fashion brand. What can I help
              you with today?
            </h1>
            <p className="text-lg text-gray-600">
              Melanie DiSalvo, founder of A Look Behind The Seams used her 15+
              years working in the fashion industry to create the GARMENTio.
            </p>
            <p className="text-lg text-gray-600 mt-2">
              Here’s the deal: ChatGPT, Claude, Perplexity, and all the others
              can’t give you the answers you’re looking for because the
              information they need to learn isn’t on the internet. That type of
              knowledge is classified to industry experts' emails and private
              project documents... until now.
            </p>
          </div>

          <form onSubmit={handleFormSubmit} className="mb-8">
            <div
              className="relative animate-float rounded-3xl shadow-lg bg-white border-2 border-gray-200"
              style={{
                padding: "0.5rem 1rem",
                marginBottom: "0.5rem",
                boxShadow:
                  "0 0 30px rgba(254, 142, 7, 0.2), 0 0 60px rgba(196, 185, 13, 0.15)",
              }}
            >
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleInputKeyDown}
                placeholder="Ask me anything about fashion..."
                disabled={isLoading || loadingSubscription}
                rows={Math.min(10, Math.max(1, input.split("\n").length))}
                className="w-full px-3 py-2 pr-14 bg-transparent rounded-2xl text-lg text-gray-900 placeholder-gray-400 focus:outline-none transition-all disabled:opacity-50 resize-none"
                style={{
                  minHeight: "43px",
                  maxHeight: "320px",
                  lineHeight: "1.5",
                  boxShadow: "none",
                  border: "none",
                }}
              />
              <button
                type="submit"
                disabled={!input.trim() || isLoading || loadingSubscription}
                className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-2 px-4 py-2 bg-[var(--brand-primary)] text-white font-bold rounded-2xl shadow-lg hover:bg-[#e54e42] hover:scale-105 active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                aria-label="Send message"
              >
                {isLoading ? (
                  <svg
                    className="animate-spin h-6 w-6"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    ></circle>
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    ></path>
                  </svg>
                ) : (
                  <>
                    <Send className="w-6 h-6" />
                    <span className="hidden md:inline">Send</span>
                  </>
                )}
              </button>
            </div>
          </form>

          {/*
          <div className="space-y-3">
            <p className="text-sm font-medium text-slate-500 text-center mb-4">
              Or try one of these:
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {SUGGESTED_PROMPTS.map((prompt, index) => (
                <button
                  key={index}
                  onClick={() => handleSubmit(prompt.text)}
                  disabled={isLoading}
                  className="flex items-center gap-3 p-4 bg-white border-2 border-slate-200 rounded-xl text-left hover:border-amber-300 hover:shadow-lg hover:-translate-y-0.5 active:translate-y-0 transition-all disabled:opacity-50 disabled:cursor-not-allowed group"
                >
                  <span className="text-2xl group-hover:scale-110 transition-transform">
                    {prompt.icon}
                  </span>
                  <span className="text-slate-700 font-medium">{prompt.text}</span>
                </button>
              ))}
            </div>
          </div>
          */}
        </div>

        <div className="absolute bottom-8 text-center text-sm text-gray-500">
          <p>
            Like all GPT’s GARMENTio can make some mistakes so please always
            double check important information.
          </p>
        </div>

        {showSubscriptionModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4 backdrop-blur-sm animate-modal-fade">
            <div className="relative w-full max-w-lg overflow-hidden rounded-3xl border border-white/30 bg-white/90 p-10 text-left shadow-[0_20px_60px_rgba(15,23,42,0.18)] backdrop-blur-xl animate-modal-pop">
              <div
                className="absolute -top-20 -right-16 h-56 w-56 rounded-full bg-[var(--brand-primary)]/10 blur-3xl"
                aria-hidden="true"
              ></div>
              <div className="relative flex flex-col gap-6">
                <div className="inline-flex w-fit items-center gap-3 rounded-full border border-[var(--brand-primary)]/30 bg-white/80 px-4 py-2 text-sm font-medium text-[var(--brand-primary)] shadow-sm">
                  <Sparkles className="h-4 w-4" />
                  Premium Stylist Access
                </div>

                <div>
                  <h3 className="mb-3 text-3xl font-semibold leading-tight text-slate-900">
                    Elevate every outfit with insider fashion intelligence
                  </h3>
                  <p className="text-sm leading-relaxed text-slate-600">
                    Unlock unlimited conversations with a stylist-trained AI.
                    Get bespoke outfit ideas, trend breakdowns, and wardrobe
                    audits in seconds—crafted around your personal taste and
                    calendar.
                  </p>
                </div>

                <div className="grid gap-3 text-sm text-slate-600 sm:grid-cols-2">
                  <div className="flex items-start gap-3 rounded-xl border border-slate-100 bg-white/70 p-3 shadow-sm transition hover:-translate-y-0.5 hover:border-[var(--brand-primary)]/40 hover:shadow-md">
                    <span className="mt-0.5 inline-flex h-6 w-6 items-center justify-center rounded-full bg-[var(--brand-primary)]/15 text-[var(--brand-primary)]">
                      •
                    </span>
                    <p className="leading-snug">
                      Personalized looks for events, travel, and daily wear
                    </p>
                  </div>
                  <div className="flex items-start gap-3 rounded-xl border border-slate-100 bg-white/70 p-3 shadow-sm transition hover:-translate-y-0.5 hover:border-[var(--brand-primary)]/40 hover:shadow-md">
                    <span className="mt-0.5 inline-flex h-6 w-6 items-center justify-center rounded-full bg-[var(--brand-primary)]/15 text-[var(--brand-primary)]">
                      •
                    </span>
                    <p className="leading-snug">
                      Trend reports with shopping links matched to your style
                    </p>
                  </div>
                </div>

                <div className="flex flex-col gap-3 sm:flex-row">
                  <button
                    onClick={() => {
                      setShowSubscriptionModal(false);
                      navigate("/pricing");
                    }}
                    className="group flex-1 rounded-xl bg-[var(--brand-primary)] px-6 py-3 font-semibold text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#e54e42] hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
                  >
                    Explore Plans
                    <span className="ml-2 inline-flex h-5 w-5 items-center justify-center rounded-full bg-white/20 align-middle text-xs font-bold group-hover:translate-x-1 transition-transform">
                      →
                    </span>
                  </button>
                  {/* <button
                    onClick={() => setShowSubscriptionModal(false)}
                    className="flex-1 rounded-xl border border-slate-200 px-6 py-3 font-semibold text-slate-600 transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--brand-primary)]/40 hover:bg-white"
                  >
                    Maybe Later
                  </button> */}
                </div>
              </div>
            </div>
          </div>
        )}

        <style>{`
          @keyframes fade-in {
            from {
              opacity: 0;
              transform: translateY(-10px);
            }
            to {
              opacity: 1;
              transform: translateY(0);
            }
          }
          .animate-fade-in {
            animation: fade-in 0.6s ease-out;
          }
          .delay-1000 {
            animation-delay: 1s;
          }
          @keyframes float {
            0% { transform: translateY(0px); }
            50% { transform: translateY(-6px); }
            100% { transform: translateY(0px); }
          }
          .animate-float {
            animation: float 2.2s ease-in-out infinite;
          }
          @keyframes modal-fade {
            from {
              opacity: 0;
            }
            to {
              opacity: 1;
            }
          }
          .animate-modal-fade {
            animation: modal-fade 0.3s ease-out;
          }
          @keyframes modal-pop {
            from {
              opacity: 0;
              transform: translateY(12px) scale(0.96);
            }
            to {
              opacity: 1;
              transform: translateY(0) scale(1);
            }
          }
          .animate-modal-pop {
            animation: modal-pop 0.35s cubic-bezier(0.21, 0.61, 0.35, 1);
          }
        `}</style>
      </main>
    </div>
  );
}
