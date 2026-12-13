import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, Gift, Info, Loader2, LockKeyhole, Sparkles, WalletCards } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

const PresentSvg = ({ className = "w-9 h-9" }: { className?: string }) => (
  <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
    <path d="M8 25h48v31H8z" fill="currentColor" opacity=".9"/><path d="M5 18h54v12H5z" fill="currentColor"/><path d="M30 18h4v38h-4z" fill="#fff" opacity=".8"/>
    <path d="M32 18c-9-1-16-5-13-11 2-4 9-2 13 8 4-10 11-12 13-8 3 6-4 10-13 11Z" fill="#fff" opacity=".95"/>
  </svg>
);

export default function PresentSystemPage() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [event, setEvent] = useState<any>(null);
  const [items, setItems] = useState<any[]>([]);
  const [inventory, setInventory] = useState<any[]>([]);
  const [balance, setBalance] = useState(0);
  const [loading, setLoading] = useState(true);
  const [buying, setBuying] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const { data: activeEvent } = await (supabase.from("present_events" as any).select("*").eq("is_active", true).order("created_at", { ascending: false }).limit(1).maybeSingle() as any);
    setEvent(activeEvent);
    if (activeEvent) {
      const { data } = await (supabase.from("present_items" as any).select("*").eq("event_id", activeEvent.id).eq("is_active", true).order("display_order") as any);
      setItems(data || []);
    } else setItems([]);
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const [coins, owned] = await Promise.all([
        supabase.from("user_coins").select("balance").eq("user_id", user.id).maybeSingle(),
        (supabase.from("present_inventory" as any).select("*, present_items(name, image_url, reward_type)").eq("user_id", user.id).order("received_at", { ascending: false }) as any),
      ]);
      setBalance((coins.data as any)?.balance || 0);
      setInventory(owned.data || []);
    }
    setLoading(false);
  }, []);

  useEffect(() => { void load(); }, [load]);

  const buy = async (id: string) => {
    setBuying(id);
    const { data, error } = await (supabase.rpc("purchase_present_item" as any, { p_present_item_id: id }) as any);
    setBuying(null);
    if (error || !data?.success) {
      toast({ title: "No se pudo abrir", description: data?.message || error?.message, variant: "destructive" });
      return;
    }
    toast({ title: "¡Presente abierto!", description: data.message });
    await load();
  };

  return <main className="min-h-screen bg-background pb-24">
    <header className="ios-header sticky top-0 z-20"><div className="flex items-center gap-3 px-4 h-[56px]">
      <Button variant="ghost" size="icon" className="rounded-full" onClick={() => navigate(-1)}><ArrowLeft className="w-5 h-5" /></Button>
      <div><p className="font-bold text-[17px]">Present-System</p><p className="text-[11px] text-muted-foreground">La magia se comparte</p></div>
      <div className="ml-auto flex items-center gap-1.5 rounded-full bg-amber-500/10 text-amber-600 px-3 py-1.5 text-sm font-bold"><WalletCards className="w-4 h-4" /> {balance} LettoQ</div>
    </div></header>

    <section className="relative overflow-hidden px-5 pt-10 pb-8 bg-gradient-to-br from-rose-500/15 via-background to-amber-400/15">
      <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="relative z-10 max-w-xl">
        <div className="inline-flex items-center gap-2 rounded-full bg-rose-500/10 px-3 py-1 text-xs font-semibold text-rose-500"><Sparkles className="w-3.5 h-3.5" /> Edición navideña</div>
        <h1 className="mt-3 text-4xl font-black tracking-tight">Abre un momento<br /><span className="text-rose-500">inolvidable.</span></h1>
        <p className="mt-3 text-muted-foreground leading-relaxed">{event?.description || "Usa tus LettoQ para desbloquear marcos, insignias y sorpresas creadas por Lettora."}</p>
      </motion.div>
      <motion.div animate={{ y: [0, -8, 0], rotate: [-3, 3, -3] }} transition={{ repeat: Infinity, duration: 4 }} className="absolute right-5 top-10 text-rose-500 opacity-80"><PresentSvg className="w-32 h-32" /></motion.div>
    </section>

    {loading ? <div className="flex justify-center py-16"><Loader2 className="w-7 h-7 animate-spin text-primary" /></div> : <>
      <section className="px-4 py-5"><div className="flex items-center justify-between mb-3"><h2 className="font-bold text-lg">Regalos disponibles</h2><span className="text-xs text-muted-foreground">{items.length} sorpresas</span></div>
        {!event && <div className="rounded-2xl border border-dashed border-border p-7 text-center"><LockKeyhole className="mx-auto w-8 h-8 text-muted-foreground mb-2" /><p className="font-semibold">El evento está descansando</p><p className="text-sm text-muted-foreground mt-1">Vuelve pronto para descubrir los próximos regalos.</p></div>}
        <div className="grid grid-cols-2 gap-3">{items.map((item, index) => <motion.article key={item.id} initial={{ opacity: 0, scale: .96 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: index * .05 }} className="overflow-hidden rounded-2xl border border-border/60 bg-card shadow-sm">
          <div className="aspect-square bg-gradient-to-br from-rose-500/10 to-amber-400/10 flex items-center justify-center">{item.image_url ? <img src={item.image_url} alt={item.name} className="w-full h-full object-cover" /> : <PresentSvg className="w-20 h-20 text-rose-500" />}</div>
          <div className="p-3"><p className="font-bold truncate">{item.name}</p><p className="text-xs text-muted-foreground line-clamp-2 min-h-8 mt-1">{item.description || "Una sorpresa para tu colección."}</p><div className="flex items-center justify-between gap-2 mt-3"><span className="text-sm font-black text-amber-600">{item.price} LQ</span><Button size="sm" className="rounded-full h-8 px-3" disabled={buying === item.id || balance < item.price} onClick={() => buy(item.id)}>{buying === item.id ? <Loader2 className="w-4 h-4 animate-spin" /> : balance < item.price ? "Faltan LQ" : "Abrir"}</Button></div></div>
        </motion.article>)}</div>
      </section>
      <section className="px-4 py-2"><div className="rounded-2xl bg-card border border-border/60 p-4"><div className="flex items-center gap-2 font-bold"><Gift className="w-5 h-5 text-rose-500" /> Mis presentes</div><div className="flex flex-wrap gap-2 mt-3">{inventory.length ? inventory.map((entry) => <span key={entry.id} className="rounded-full bg-primary/10 px-3 py-1.5 text-xs font-semibold">{entry.present_items?.name || "Premio"}</span>) : <p className="text-sm text-muted-foreground mt-2">Todavía no has abierto regalos.</p>}</div></div></section>
    </>}

    <section className="px-4 py-6"><div className="rounded-3xl bg-gradient-to-br from-primary/10 to-rose-500/10 border border-primary/10 p-5"><div className="flex items-center gap-2 font-bold text-lg"><Info className="w-5 h-5 text-primary" /> Cómo funciona</div><ol className="mt-4 space-y-3 text-sm text-muted-foreground"><li><b className="text-foreground">01 · Gana LettoQ.</b> Interactúa con publicaciones, libros, comentarios y la comunidad.</li><li><b className="text-foreground">02 · Elige un presente.</b> Cada regalo muestra su precio y se compra una sola vez por cuenta.</li><li><b className="text-foreground">03 · Abre y equipa.</b> El premio se guarda automáticamente en tu inventario. Los marcos y estilos pueden equiparse desde allí.</li></ol></div></section>
  </main>;
}
