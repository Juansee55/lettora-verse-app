import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { Users, ChevronRight } from "lucide-react";
import ChatAvatar from "./ChatAvatar";

interface ChatListItemProps {
  id: string;
  name: string;
  avatar: string;
  isGroup: boolean;
  lastMessage?: string;
  lastMessageTime?: string;
  unreadCount: number;
  index: number;
}

const ChatListItem = ({
  id, name, avatar, isGroup, lastMessage, lastMessageTime, unreadCount, index,
}: ChatListItemProps) => {
  const navigate = useNavigate();

  const formatTime = (dateStr?: string) => {
    if (!dateStr) return "";
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return "ahora";
    if (diffMins < 60) return `${diffMins} min`;
    if (diffHours < 24) return date.toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" });
    if (diffDays === 1) return "Ayer";
    if (diffDays < 7) return date.toLocaleDateString("es-ES", { weekday: "short" });
    return date.toLocaleDateString("es-ES", { day: "numeric", month: "short" });
  };

  return (
    <motion.button
      initial={{ opacity: 0, x: -8 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.025, duration: 0.3, ease: [0.25, 0.46, 0.45, 0.94] }}
      onClick={() => navigate(`/chat/${id}`)}
      className="group flex w-full items-center gap-3.5 px-4 py-3 transition-all duration-200 hover:bg-muted/35 active:scale-[0.985] active:bg-muted/55"
    >
      {/* Avatar */}
      <div className="relative flex-shrink-0">
        <div
          className={`relative h-[58px] w-[58px] rounded-[20px] p-[2px] flex items-center justify-center text-base font-semibold overflow-hidden shadow-sm transition-transform group-hover:scale-[1.03] ${
            isGroup
              ? "bg-gradient-to-br from-primary/20 to-primary/40"
              : "bg-gradient-to-br from-primary/70 to-primary"
          }`}
        >
          {isGroup && !avatar.startsWith("http") && !avatar.startsWith("data:") ? (
            <Users className="w-5 h-5 text-primary" />
          ) : (
            <ChatAvatar
              src={avatar}
              name={name}
              className="h-full w-full rounded-[18px]"
              fallbackClassName="text-primary-foreground text-lg"
            />
          )}
        </div>
        {!isGroup && <span className="absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full border-[3px] border-background bg-emerald-500" aria-label="Posiblemente en línea" />}
        {unreadCount > 0 && (
          <motion.span
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 500, damping: 25 }}
            className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-bold text-primary-foreground shadow-[0_4px_12px_hsl(var(--primary)/0.35)]"
          >
            {unreadCount > 99 ? "99+" : unreadCount}
          </motion.span>
        )}
      </div>

      {/* Content */}
      <div className="flex min-w-0 flex-1 items-center gap-2 border-b border-border/30 pb-3 text-left">
        <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <h3 className={`text-[16px] truncate ${unreadCount > 0 ? "font-semibold text-foreground" : "font-medium text-foreground"}`}
            style={{ fontFamily: "'DM Sans', sans-serif" }}>
            {name}
          </h3>
            <span className={`flex-shrink-0 text-[12px] ${unreadCount > 0 ? "font-semibold text-primary" : "text-muted-foreground"}`}>
            {formatTime(lastMessageTime)}
          </span>
        </div>
        <div className="mt-1 flex items-center justify-between gap-2">
          <p className={`text-[14px] truncate ${unreadCount > 0 ? "text-foreground/80" : "text-muted-foreground"}`}>
            {lastMessage || "No hay mensajes aún"}
          </p>
          {unreadCount > 0 && <div className="h-2 w-2 flex-shrink-0 rounded-full bg-primary" />}
        </div>
        </div>
        <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground/25 transition-transform group-hover:translate-x-0.5 group-hover:text-muted-foreground/50" />
      </div>
    </motion.button>
  );
};

export default ChatListItem;
