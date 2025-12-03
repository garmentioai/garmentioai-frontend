import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useChat } from "../contexts/ChatContext";
import { Sidebar } from "../components/Sidebar";
import { useAuth } from "../contexts/AuthContext";
import ReactMarkdown from "react-markdown";
import { Send, Sparkles } from "lucide-react";

export function ChatPage() {
  const [input, setInput] = useState("");
  const [isSidebarOpen, setIsSidebarOpen] = useState(window.innerWidth >= 1024);
  const [showSubscriptionModal, setShowSubscriptionModal] = useState(false);

  // Listen for window resize to auto-open sidebar on desktop
  useEffect(() => {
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
  const { activeChat, sendMessage, isTyping } = useChat();
  const { user, hasActiveSubscription, loadingSubscription } = useAuth();
  const navigate = useNavigate();
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [activeChat?.messages, isTyping]);

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!input.trim() || isTyping) return;

    if (loadingSubscription) {
      return;
    }

    if (!hasActiveSubscription) {
      setShowSubscriptionModal(true);
      return;
    }

    const message = input;
    setInput("");
    await sendMessage(message);
  };

  // Handle Enter/Shift+Enter in textarea
  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
    // Shift+Enter: default behavior (new line)
  };

  useEffect(() => {
    if (!activeChat) {
      navigate("/new");
    }
  }, [activeChat]);

  if (!activeChat) {
    // navigate("/new");
    return null;
  }

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });
  };

  return (
    <div className="flex h-screen bg-white">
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

      <main
        className={`flex-1 flex flex-col relative transition-all duration-300 ${
          isSidebarOpen && window.innerWidth >= 1024 ? "lg:ml-96" : ""
        }`}
      >
        <div className="flex-1 overflow-y-auto px-4 py-6">
          <div className="max-w-3xl mx-auto space-y-6">
            {activeChat.messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full min-h-[60vh] text-center">
                <div className="w-20 h-20 bg-[var(--brand-primary)] rounded-3xl flex items-center justify-center mb-6 shadow-lg">
                  <Sparkles className="w-10 h-10 text-white" />
                </div>
                <h2 className="text-3xl font-bold text-gray-900 mb-3">
                  Start a conversation
                </h2>
                <p className="text-gray-600 max-w-md">
                  Ask me anything about fashion, styling, trends, or wardrobe
                  advice. I'm here to help you look your best!
                </p>
              </div>
            ) : (
              <>
                {activeChat.messages.map((message) => (
                  <div
                    key={message.id}
                    className={`flex gap-4 ${
                      message.role === "user" ? "justify-end" : "justify-start"
                    } animate-slide-in`}
                  >
                    {message.role === "assistant" && (
                      <div className="w-10 h-10 flex-shrink-0 rounded-xl flex items-center justify-center shadow-md bg-gray-100 border border-gray-200">
                        <img
                          src="/logo.png"
                          alt="GPT Logo"
                          className="w-8 h-8 object-contain"
                        />
                      </div>
                    )}

                    <div
                      className={`max-w-[70%] ${
                        message.role === "user"
                          ? "bg-gray-50 border border-gray-200 text-gray-900 shadow-sm"
                          : "bg-white border-2 border-gray-200 text-gray-900"
                      } rounded-3xl px-6 py-4`}
                    >
                      {message.role === "assistant" ? (
                        <div className="text-sm leading-relaxed whitespace-pre-wrap markdown-body">
                          <ReactMarkdown>{message.content}</ReactMarkdown>
                        </div>
                      ) : (
                        <p className="text-sm leading-relaxed whitespace-pre-wrap">
                          {message.content}
                        </p>
                      )}
                      <p className="text-xs mt-2 text-gray-500">
                        {formatTime(message.timestamp)}
                      </p>
                    </div>

                    {message.role === "user" && user && (
                      <div className="w-10 h-10 flex-shrink-0 rounded-xl flex items-center justify-center shadow-lg bg-white">
                        <img
                          src={user.profile_picture}
                          alt={user.name}
                          className="w-9 h-9 rounded-full object-cover"
                        />
                      </div>
                    )}
                  </div>
                ))}

                {isTyping && (
                  <div className="flex gap-4 justify-start animate-slide-in">
                    <div className="w-10 h-10 flex-shrink-0 rounded-xl flex items-center justify-center shadow-md bg-gray-100 border border-gray-200">
                      <img
                        src="/logo.png"
                        alt="GPT Logo"
                        className="w-8 h-8 object-contain"
                      />
                    </div>
                    <div className="max-w-[70%] bg-white border-2 border-gray-200 rounded-3xl px-6 py-4 shadow-sm">
                      <div className="flex items-center gap-2">
                        <div className="flex gap-1.5">
                          <span className="w-2 h-2 bg-[var(--brand-primary)] rounded-full animate-bounce"></span>
                          <span className="w-2 h-2 bg-[var(--brand-primary)] rounded-full animate-bounce delay-100"></span>
                          <span className="w-2 h-2 bg-[var(--brand-primary)] rounded-full animate-bounce delay-200"></span>
                        </div>
                        <span className="text-sm text-gray-500">
                          Thinking...
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
            <div ref={messagesEndRef} />
          </div>
        </div>

        <div className="border-t border-gray-200 bg-white px-4 py-4">
          <form onSubmit={handleSubmit} className="max-w-3xl mx-auto">
            <div
              className="relative rounded-3xl shadow-lg bg-white border-2 border-gray-200"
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
                disabled={isTyping}
                rows={Math.min(10, Math.max(1, input.split("\n").length))}
                className="w-full px-3 py-2 pr-14 bg-transparent rounded-2xl text-gray-900 placeholder-gray-400 focus:outline-none transition-all disabled:opacity-50 resize-none"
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
                disabled={!input.trim() || isTyping || loadingSubscription}
                className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-2 px-3 py-2 bg-[var(--brand-primary)] text-white font-bold rounded-2xl shadow-lg hover:bg-[#e54e42] hover:scale-105 active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                aria-label="Send message"
              >
                <Send className="w-5 h-5" />
                <span className="hidden md:inline">Send</span>
              </button>
            </div>
          </form>
        </div>
      </main>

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
                  Unlock unlimited conversations with a stylist-trained AI. Get
                  bespoke outfit ideas, trend breakdowns, and wardrobe audits in
                  seconds—crafted around your personal taste and calendar.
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
        @keyframes slide-in {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .animate-slide-in {
          animation: slide-in 0.3s ease-out;
        }
        .delay-100 {
          animation-delay: 0.1s;
        }
        .delay-200 {
          animation-delay: 0.2s;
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
    </div>
  );
}
