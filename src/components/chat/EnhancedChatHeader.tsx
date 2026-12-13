import { motion } from "framer-motion";
import { ChevronLeft, MoreHorizontal, Phone, Video } from "lucide-react";
import { Button } from "@/components/ui/button";
import ChatAvatar from "./ChatAvatar";

interface EnhancedChatHeaderProps {
  title: string;
  subtitle?: string;
  avatarUrl?: string | null;
  isOnline?: boolean;
  isTyping?: boolean;
  onBack: () => void;
  onMore: () => void;
  onCall?: () => void;
  onVideoCall?: () => void;
}

const EnhancedChatHeader = ({
  title,
  subtitle,
  avatarUrl,
  isOnline = false,
  isTyping = false,
  onBack,
  onMore,
  onCall,
  onVideoCall,
}: EnhancedChatHeaderProps) => {
  const presenceText = isTyping
    ? "escribiendo…"
    : subtitle || (isOnline ? "En línea" : "Conversación privada");

  return (
    <header className="chat-header sticky top-0 z-40 border-b border-white/20 bg-background/62 px-3 pb-2.5 pt-[calc(0.5rem+env(safe-area-inset-top))] shadow-[0_10px_32px_hsl(var(--background)/0.18)] backdrop-blur-3xl">
      <div className="mx-auto flex max-w-3xl items-center gap-2">
        <Button
          variant="ghost"
          size="icon"
          className="h-10 w-10 shrink-0 rounded-[15px] text-foreground transition-all hover:bg-primary/8 hover:text-primary active:scale-90"
          onClick={onBack}
          aria-label="Volver a conversaciones"
        >
          <ChevronLeft className="h-6 w-6 stroke-[2.25]" />
        </Button>

        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <div className="relative shrink-0">
            <ChatAvatar
              src={avatarUrl}
              name={title}
              className="h-10 w-10 rounded-[15px] bg-gradient-hero text-sm font-bold text-primary-foreground shadow-[0_5px_16px_hsl(var(--primary)/0.2)]"
            />
            {isOnline && (
              <motion.span
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-background bg-emerald-500"
                aria-label="En línea"
              />
            )}
          </div>

          <div className="min-w-0 flex-1">
            <h1 className="truncate text-[15px] font-bold leading-tight tracking-tight">{title}</h1>
            <motion.p
              animate={{ opacity: isTyping ? [0.55, 1, 0.55] : 1 }}
              transition={{ duration: 1.2, repeat: isTyping ? Infinity : 0 }}
              className={`mt-0.5 truncate text-[11px] leading-tight ${isTyping ? "font-medium text-primary" : "text-muted-foreground"}`}
            >
              {presenceText}
            </motion.p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-0.5">
          {onCall && (
            <Button
              variant="ghost"
              size="icon"
              className="inline-flex h-9 w-9 rounded-[14px] text-muted-foreground transition-all hover:bg-primary/8 hover:text-primary active:scale-90"
              onClick={onCall}
              aria-label="Iniciar llamada de voz"
            >
              <Phone className="h-4 w-4" />
            </Button>
          )}
          {onVideoCall && (
            <Button
              variant="ghost"
              size="icon"
              className="inline-flex h-9 w-9 rounded-[14px] text-muted-foreground transition-all hover:bg-primary/8 hover:text-primary active:scale-90"
              onClick={onVideoCall}
              aria-label="Iniciar videollamada"
            >
              <Video className="h-4 w-4" />
            </Button>
          )}
          <Button
            variant="ghost"
            size="icon"
            className="h-10 w-10 rounded-[15px] bg-muted/35 text-foreground transition-all hover:bg-primary/10 hover:text-primary active:scale-90"
            onClick={onMore}
            aria-label="Opciones de conversación"
          >
            <MoreHorizontal className="h-5 w-5" />
          </Button>
        </div>
      </div>
    </header>
  );
};

export default EnhancedChatHeader;
