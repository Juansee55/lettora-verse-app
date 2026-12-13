import { useMemo, useState } from "react";
import { Search, Smile, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { REACTION_EMOJIS } from "@/lib/chatWallpapers";

const EMOJI_CATEGORIES = [
  { id: "recent", label: "Recientes", icon: "◷", emojis: [] },
  { id: "smileys", label: "Caras", icon: "☺", emojis: ["😀", "😃", "😄", "😁", "😆", "😅", "😂", "🤣", "🥲", "😊", "😇", "🙂", "🙃", "😉", "😌", "😍", "🥰", "😘", "😗", "😙", "😚", "😋", "😛", "😝", "😜", "🤪", "🤨", "🧐", "🤓", "😎", "🥸", "🤩", "🥳", "😏", "😒", "😞", "😔", "😟", "😕", "🙁", "☹️", "😣", "😖", "😫", "😩", "🥺", "😢", "😭", "😤", "😠", "😡", "🤬", "🤯", "😳", "🥵", "🥶", "😱", "😨", "😰", "😥", "😓", "🤗", "🤔", "🫡", "🤭", "🤫", "🤥", "😶", "😐", "😑", "😬", "🙄", "😯", "😦", "😧", "😮", "😲", "🥱", "😴", "🤤", "😪", "😵", "🤐", "🥴", "🤢", "🤮", "🤧", "😷", "🤠", "😈", "👿", "👹", "👺", "🤡", "💩", "👻", "💀", "☠️", "👽", "🤖", "🎃", "😺", "😸", "😹", "😻", "😼", "😽", "🙀", "😿", "😾"] },
  { id: "people", label: "Personas", icon: "♙", emojis: ["👋", "🤚", "🖐️", "✋", "🖖", "👌", "🤏", "✌️", "🤞", "🤟", "🤘", "🤙", "👈", "👉", "👆", "👇", "☝️", "👍", "👎", "✊", "👊", "🤝", "👏", "🙌", "👐", "🤲", "🙏", "✍️", "💅", "🤳", "💪", "🧠", "👀", "👁️", "👄", "💋", "❤️", "🧡", "💛", "💚", "💙", "💜", "🖤", "🤍", "🤎", "💔", "❣️", "💕", "💞", "💓", "💗", "💖", "💘", "💝", "💟"] },
  { id: "objects", label: "Objetos", icon: "✦", emojis: ["🔥", "✨", "⭐", "🌟", "💫", "⚡", "☀️", "🌈", "☁️", "❄️", "🎉", "🎊", "🎈", "🎁", "🎀", "🏆", "🥇", "🎯", "🎮", "🎵", "🎶", "📚", "💡", "📷", "📱", "💻", "⌚", "💎", "💰", "🔑", "🔒", "✅", "❌", "⚠️", "❓", "❗", "‼️", "⁉️", "💯", "🚀", "🛸", "✈️", "🚗", "🏠", "🌍", "☕", "🍕", "🍔", "🍟", "🍎", "🍓", "🍉", "🍪", "🎂", "🍰", "🥤"] },
];

interface EmojiPickerProps {
  onSelect: (emoji: string) => void;
  onClose: () => void;
}

const EmojiPicker = ({ onSelect, onClose }: EmojiPickerProps) => {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("smileys");
  const [recent, setRecent] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem("lettora-recent-emojis") || "[]"); } catch { return []; }
  });

  const activeEmojis = useMemo(() => {
    const source = category === "recent" ? recent : EMOJI_CATEGORIES.find((item) => item.id === category)?.emojis || [];
    return query.trim() ? [...new Set([...source, ...REACTION_EMOJIS])].filter((emoji) => emoji.includes(query.trim())) : source;
  }, [category, query, recent]);

  const choose = (emoji: string) => {
    const next = [emoji, ...recent.filter((item) => item !== emoji)].slice(0, 24);
    setRecent(next);
    try { localStorage.setItem("lettora-recent-emojis", JSON.stringify(next)); } catch { /* storage may be unavailable */ }
    onSelect(emoji);
  };

  return (
    <AnimatePresence>
      <motion.section
        initial={{ opacity: 0, y: 12, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 12, scale: 0.98 }}
        transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
        className="absolute bottom-[calc(100%+10px)] right-2 z-40 w-[min(340px,calc(100vw-24px))] overflow-hidden rounded-[26px] border border-white/30 bg-card/90 p-2 shadow-[0_24px_70px_hsl(var(--foreground)/0.2)] backdrop-blur-3xl"
        aria-label="Selector de emojis"
      >
        <div className="flex items-center gap-2 rounded-2xl border border-border/40 bg-muted/45 px-3 py-2">
          <Search className="h-4 w-4 shrink-0 text-muted-foreground/70" />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar emoji" className="min-w-0 flex-1 bg-transparent text-[13px] outline-none placeholder:text-muted-foreground/55" aria-label="Buscar emoji" />
          <button type="button" onClick={onClose} className="flex h-7 w-7 items-center justify-center rounded-xl text-muted-foreground hover:bg-background/70" aria-label="Cerrar selector de emojis"><X className="h-4 w-4" /></button>
        </div>

        <div className="mt-2 flex gap-1 overflow-x-auto px-1 pb-1" role="tablist" aria-label="Categorías de emojis">
          {EMOJI_CATEGORIES.map((item) => (
            <button key={item.id} type="button" role="tab" aria-selected={category === item.id} onClick={() => setCategory(item.id)} title={item.label} className={`flex h-8 min-w-8 items-center justify-center rounded-xl text-[16px] transition-colors ${category === item.id ? "bg-primary/15 text-primary" : "text-muted-foreground hover:bg-muted/70"}`}>{item.icon}</button>
          ))}
        </div>

        <div className="mt-1 flex items-center gap-2 px-2"><Smile className="h-3.5 w-3.5 text-primary" /><span className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">{EMOJI_CATEGORIES.find((item) => item.id === category)?.label || "Emojis"}</span></div>
        <div className="mt-1 grid max-h-44 grid-cols-8 gap-0.5 overflow-y-auto p-1" role="grid">
          {activeEmojis.length ? activeEmojis.map((emoji) => <button key={emoji} type="button" onClick={() => choose(emoji)} className="flex aspect-square items-center justify-center rounded-xl text-[23px] transition-transform hover:bg-primary/10 active:scale-75" aria-label={`Insertar ${emoji}`}>{emoji}</button>) : <p className="col-span-8 py-8 text-center text-[12px] text-muted-foreground">No hay emojis recientes</p>}
        </div>
        <div className="mt-1 flex items-center gap-1 border-t border-border/30 px-1 pt-2"><span className="mr-1 text-[10px] font-semibold text-muted-foreground">Rápidas</span>{REACTION_EMOJIS.map((emoji) => <button key={emoji} type="button" onClick={() => choose(emoji)} className="flex h-7 w-7 items-center justify-center rounded-lg text-[17px] hover:bg-primary/10 active:scale-75" aria-label={`Insertar ${emoji}`}>{emoji}</button>)}</div>
      </motion.section>
    </AnimatePresence>
  );
};

export default EmojiPicker;
