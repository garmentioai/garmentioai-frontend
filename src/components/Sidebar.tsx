import { useAuth } from "../contexts/AuthContext";
import { useChat } from "../contexts/ChatContext";
import { useNavigate } from "react-router-dom";
import { SidebarUserSection } from "./SidebarUserSection";
import {
  PanelLeftClose,
  PanelLeft,
  Plus,
  MessageSquare,
  Trash2,
} from "lucide-react";

interface SidebarProps {
  isOpen: boolean;
  onToggle: () => void;
}

export function Sidebar({ isOpen, onToggle }: SidebarProps) {
  const { user, logout } = useAuth();
  const { chats, activeChat, createChat, selectChat, deleteChat, loading } =
    useChat();

  const handleDeleteChat = (chatId: string) => {
    if (window.confirm("Are you sure you want to delete this chat?")) {
      deleteChat(chatId);
    }
  };
  const navigate = useNavigate();

  const handleNewChat = () => {
    createChat();
    navigate("/new");
  };

  const handleChatSelect = async (chatId: string) => {
    await selectChat(chatId);
    navigate("/chat");
  };

  const formatTimestamp = (date: Date) => {
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));

    if (days === 0) return "Today";
    if (days === 1) return "Yesterday";
    if (days < 7) return `${days} days ago`;
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  };

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <>
      <div
        className={`fixed inset-0 bg-black/50 backdrop-blur-sm z-40 lg:hidden transition-opacity ${
          isOpen ? "opacity-100" : "opacity-0 pointer-events-none"
        }`}
        onClick={onToggle}
      />

      <aside
        className={`fixed top-6 left-6 h-[96vh] w-80 flex flex-col z-50 transition-transform duration-300 rounded-3xl shadow-xl bg-white border border-gray-200 ${
          isOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
        style={{
          boxShadow:
            "0 0 40px rgba(254, 142, 7, 0.15), 0 0 80px rgba(196, 185, 13, 0.1)",
        }}
      >
        <div className="p-4 border-b border-gray-200">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <img
                src="/logo_full.png"
                alt="Fashion GPT Logo"
                className="object-contain"
              />
            </div>
            <button
              onClick={onToggle}
              className="lg:hidden p-2 hover:bg-gray-100 rounded-lg transition-colors text-gray-600 hover:text-gray-900"
            >
              <PanelLeftClose className="w-5 h-5" />
            </button>
          </div>

          <button
            onClick={handleNewChat}
            className="w-full flex items-center justify-center gap-3 px-4 py-3 bg-[var(--brand-primary)] text-white font-bold rounded-2xl shadow hover:bg-[#e54e42] transition-all duration-200 group"
          >
            <span className="flex items-center justify-center w-8 h-8 bg-white/20 rounded-xl group-hover:scale-105 transition-transform">
              <Plus className="w-5 h-5 text-white" />
            </span>
            <span className="text-lg">New Chat</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto py-4 px-3">
          <div className="space-y-2">
            {loading ? (
              Array.from({ length: 4 }).map((_, index) => (
                <div
                  key={index}
                  className="relative flex items-center gap-3 p-3 rounded-xl border border-gray-200/70 bg-white/60 shadow-sm shimmer"
                >
                  <div className="w-10 h-10 rounded-2xl bg-gray-200/80" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3 rounded-full bg-gray-200/90 w-3/4" />
                    <div className="h-2.5 rounded-full bg-gray-200/70 w-1/2" />
                  </div>
                  <div className="w-8 h-8 rounded-xl bg-gray-200/80" />
                </div>
              ))
            ) : chats.length > 0 ? (
              chats.map((chat) => (
                <div
                  key={chat.id}
                  className={`w-full flex items-center gap-2 p-3 rounded-xl transition-all group ${
                    activeChat?.id === chat.id
                      ? "bg-gray-200 text-gray-900"
                      : "text-gray-700 hover:bg-gray-100 hover:text-gray-900"
                  }`}
                >
                  <button
                    onClick={() => handleChatSelect(chat.id)}
                    className="flex items-start gap-3 flex-1 text-left"
                    style={{ minWidth: 0 }}
                  >
                    <MessageSquare className="w-5 h-5 flex-shrink-0 mt-0.5" />
                    <div className="flex-1 overflow-hidden">
                      <p className="text-sm font-medium truncate">
                        {chat.title}
                      </p>
                      <p className="text-xs text-gray-500 mt-0.5">
                        {formatTimestamp(chat.updatedAt)}
                      </p>
                    </div>
                  </button>
                  <button
                    onClick={() => handleDeleteChat(chat.id)}
                    className="p-2 rounded-lg hover:bg-red-100 text-red-400 hover:text-red-600 transition-all"
                    aria-label="Delete chat"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            ) : (
              <div className="rounded-2xl border border-dashed border-gray-200 p-6 text-center text-sm text-gray-500 bg-white/40">
                No conversations yet. Start a new chat to see it here.
              </div>
            )}
          </div>
        </div>

        <div className="border-t border-gray-200">
          <div className="p-4">
            {user && (
              <SidebarUserSection
                user={user}
                onLogout={handleLogout}
                onSettings={() => navigate("/settings")}
                onPricing={() => navigate("/pricing")}
              />
            )}
          </div>
        </div>
      </aside>

      <button
        onClick={onToggle}
        className={`fixed top-4 left-4 z-30 lg:hidden p-3 bg-[var(--brand-primary)] text-white rounded-xl shadow-lg hover:bg-[#e54e42] transition-all ${
          isOpen ? "opacity-0 pointer-events-none" : "opacity-100"
        }`}
      >
        <PanelLeft className="w-5 h-5" />
      </button>

      <style>{`
        @keyframes sidebar-shimmer {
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

        .shimmer::before {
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
          animation: sidebar-shimmer 1.6s ease-in-out infinite;
        }

        .shimmer {
          overflow: hidden;
        }
      `}</style>
    </>
  );
}
