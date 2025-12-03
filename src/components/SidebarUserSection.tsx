import { useState } from "react";
import {
  Settings,
  CreditCard,
  LogOut,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { useAuth, type User } from "../contexts/AuthContext";

export function SidebarUserSection({
  user,
  onLogout,
  onSettings,
  onPricing,
}: {
  user: User;
  onLogout: () => void;
  onSettings: () => void;
  onPricing: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const { hasActiveSubscription, loadingSubscription } = useAuth();

  return (
    <div className="mb-2">
      {loadingSubscription ? (
        <div className="space-y-3">
          <div className="relative flex items-center justify-between w-full p-3 rounded-2xl border border-gray-200/70 bg-white/60 shadow-sm user-shimmer">
            <div className="flex items-center gap-3 w-full">
              <div className="w-10 h-10 rounded-full bg-gray-200/80" />
              <div className="flex-1 space-y-2">
                <div className="h-3.5 rounded-full bg-gray-200/90 w-2/3" />
                <div className="h-3 rounded-full bg-gray-200/70 w-1/2" />
              </div>
            </div>
            <div className="w-5 h-5 rounded-full bg-gray-200/70" />
          </div>
          <div className="relative rounded-2xl border border-gray-200/70 bg-white/60 shadow-sm user-shimmer">
            <div className="space-y-2 px-3 py-3">
              <div className="h-3.5 rounded-full bg-gray-200/80 w-3/4" />
              <div className="h-3 rounded-full bg-gray-200/70 w-2/3" />
              <div className="h-3 rounded-full bg-gray-200/60 w-1/2" />
            </div>
          </div>
        </div>
      ) : (
        <>
          <button
            className="flex items-center justify-between w-full p-2 rounded-xl hover:bg-gray-100 transition-all"
            onClick={() => setExpanded((e) => !e)}
            aria-label="Show user options"
          >
            <div className="flex items-center gap-3 relative">
              <span className="relative">
                <img
                  src={user?.profile_picture}
                  alt={user?.name}
                  className={`w-10 h-10 rounded-full ring-2 object-cover ${
                    hasActiveSubscription
                      ? "ring-[var(--brand-primary)]"
                      : "ring-gray-300"
                  }`}
                />
                {hasActiveSubscription && (
                  <span className="absolute -bottom-1 -right-1 bg-[var(--brand-primary)] text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow">
                    PRO
                  </span>
                )}
              </span>
              <div className="flex flex-col text-left">
                <span className="text-sm text-gray-900 font-semibold truncate">
                  {user?.name}
                </span>
                <span className="text-xs text-gray-600 font-medium truncate">
                  {user?.email}
                </span>
              </div>
            </div>
            <span className="ml-2">
              {expanded ? (
                <ChevronUp className="w-5 h-5 text-gray-500" />
              ) : (
                <ChevronDown className="w-5 h-5 text-gray-500" />
              )}
            </span>
          </button>
          <div
            className={`overflow-hidden transition-all duration-300 ${
              expanded ? "max-h-40 opacity-100" : "max-h-0 opacity-0"
            }`}
          >
            <div className="space-y-2 mt-3">
              <button
                onClick={onSettings}
                className="w-full flex items-center gap-3 px-3 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-all"
              >
                <Settings className="w-4 h-4" />
                <span className="text-sm">Settings</span>
              </button>
              <button
                onClick={onPricing}
                className="w-full flex items-center gap-3 px-3 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-all"
              >
                <CreditCard className="w-4 h-4" />
                <span className="text-sm">Pricing & Plans</span>
              </button>
              <button
                onClick={onLogout}
                className="w-full flex items-center gap-3 px-3 py-2 text-gray-700 hover:bg-gray-100 hover:text-red-500 rounded-lg transition-all"
              >
                <LogOut className="w-4 h-4" />
                <span className="text-sm">Logout</span>
              </button>
            </div>
          </div>
        </>
      )}
      <style>{`
        @keyframes sidebar-user-shimmer {
          0% {
            transform: translateX(-100%);
          }
          50% {
            transform: translateX(100%);
          }
          100% {
            transform: translateX(100%);
          }
        }

        .user-shimmer::before {
          content: '';
          position: absolute;
          inset: 0;
          transform: translateX(-100%);
          background: linear-gradient(
            110deg,
            rgba(255, 255, 255, 0) 10%,
            rgba(255, 255, 255, 0.8) 45%,
            rgba(255, 255, 255, 0) 80%
          );
          animation: sidebar-user-shimmer 1.6s ease-in-out infinite;
        }

        .user-shimmer {
          overflow: hidden;
        }
      `}</style>
    </div>
  );
}
