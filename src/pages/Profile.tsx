import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Edit3, BookOpen, Heart, Eye, Plus, Loader2, Settings, Share2,
  Grid3X3, List, Crown, ChevronRight, Trash2, QrCode, MapPin,
  Calendar, Link as LinkIcon, Sparkles, UserPlus, X, LogOut, Check, Trophy, EyeOff,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { syncUserProfile } from "@/lib/authProfile";
import IOSBottomNav from "@/components/navigation/IOSBottomNav";
import ShareProfileAsImage from "@/components/share/ShareProfileAsImage";
import LevelBadge from "@/components/levels/LevelBadge";
import { useUserLevel } from "@/hooks/useUserLevel";
import PremiumBadge from "@/components/premium/PremiumBadge";
import PremiumStatsCard from "@/components/premium/PremiumStatsCard";
import { usePremium } from "@/hooks/usePremium";
import { useToast } from "@/hooks/use-toast";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel,
  AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import QRCodeModal from "@/components/qr/QRCodeModal";
import AccountSwitcher from "@/components/account/AccountSwitcher";
import { useMultiAccount } from "@/hooks/useMultiAccount";
import PresentGiftIcon from "@/components/presents/PresentGiftIcon";


interface Profile {
  id: string;
  display_name: string | null;
  username: string | null;
  bio: string | null;
  avatar_url: string | null;
  cover_url: string | null;
  location: string | null;
  website: string | null;
  created_at: string | null;
  favorite_genres: string[] | null;
  admin_hide_identity?: boolean | null;
}

interface Book {
  id: string;
  title: string;
  cover_url: string | null;
  reads_count: number | null;
  likes_count: number | null;
  status: string | null;
}

interface Stats {
  books: number;
  followers: number;
  following: number;
  totalReads: number;
  totalLikes: number;
}

interface EquippedItems {
  frame: string | null;
  background: string | null;
  nameColor: string | null;
}

type UserRole = "admin" | "moderator" | null;
type AdminTitle = string | null;

const ProfilePage = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<"grid" | "list">("grid");
  const [profile, setProfile] = useState<Profile | null>(null);
  const [books, setBooks] = useState<Book[]>([]);
  const [bookToDelete, setBookToDelete] = useState<Book | null>(null);
  const [stats, setStats] = useState<Stats>({ books: 0, followers: 0, following: 0, totalReads: 0, totalLikes: 0 });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [showShare, setShowShare] = useState(false);
  const [showQR, setShowQR] = useState(false);
  const [equippedItems, setEquippedItems] = useState<EquippedItems>({ frame: null, background: null, nameColor: null });
  const [userRole, setUserRole] = useState<UserRole>(null);
  const [adminTitle, setAdminTitle] = useState<AdminTitle>(null);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [showAccountSwitcher, setShowAccountSwitcher] = useState(false);
  const [savedAccounts, setSavedAccounts] = useState<{ email: string; addedAt: string }[]>([]);
  const [currentEmail, setCurrentEmail] = useState<string>("");
  const [savingVisibility, setSavingVisibility] = useState(false);
  const [presentEventActive, setPresentEventActive] = useState(false);
  const { levelData } = useUserLevel(currentUserId);
  const { premiumData } = usePremium(currentUserId);
  const { savedAccounts: multiAccounts, removeAccount } = useMultiAccount();

  useEffect(() => {
    fetchProfileData();
  }, []);

  const fetchProfileData = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError || !user) {
        navigate("/auth");
        return;
      }
      setCurrentUserId(user.id);
      setCurrentEmail(user.email || "");

      // Profile creation is best-effort: a permissions/trigger problem must not
      // leave the whole profile page in an infinite loading state.
      try {
        await syncUserProfile(user);
      } catch (error) {
        console.warn("No se pudo sincronizar el perfil:", error);
      }

      let accounts: { email: string; addedAt: string }[] = [];
      try {
        accounts = JSON.parse(localStorage.getItem("lettora_accounts") || "[]");
      } catch {
        localStorage.removeItem("lettora_accounts");
      }
      setSavedAccounts(accounts);
      if (user.email && !accounts.find((a) => a.email === user.email)) {
        const updated = [...accounts, { email: user.email, addedAt: new Date().toISOString() }];
        localStorage.setItem("lettora_accounts", JSON.stringify(updated));
        setSavedAccounts(updated);
      }

      const [profileRes, booksRes, collabBooksRes, followersRes, followingRes, equippedRes, roleRes] = await Promise.all([
        supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
        supabase.from("books").select("id, title, cover_url, reads_count, likes_count, status").eq("author_id", user.id).order("created_at", { ascending: false }),
        supabase.from("book_collaborators").select("book_id").eq("user_id", user.id).not("accepted_at", "is", null),
        supabase.from("followers").select("*", { count: "exact", head: true }).eq("following_id", user.id),
        supabase.from("followers").select("*", { count: "exact", head: true }).eq("follower_id", user.id),
        supabase.from("user_items").select("item_id, is_equipped, profile_items(css_value, item_type)").eq("user_id", user.id).eq("is_equipped", true),
        supabase.from("user_roles").select("role, admin_title").eq("user_id", user.id).in("role", ["admin", "moderator"]).maybeSingle(),
      ]);

      const queryErrors = [profileRes, booksRes, collabBooksRes, followersRes, followingRes, equippedRes, roleRes].filter((result) => result.error);
      if (queryErrors.length > 0) {
        console.warn("Algunas consultas del Perfil fallaron:", queryErrors.map((result) => result.error));
      }
      if (profileRes.data) setProfile(profileRes.data as Profile);

      let allBooks = booksRes.data || [];
      if (collabBooksRes.data && collabBooksRes.data.length > 0) {
        const collabBookIds = collabBooksRes.data.map(c => c.book_id).filter(bid => !allBooks.some(b => b.id === bid));
        if (collabBookIds.length > 0) {
          const { data: collabBooks } = await supabase.from("books").select("id, title, cover_url, reads_count, likes_count, status").in("id", collabBookIds);
          if (collabBooks) allBooks = [...allBooks, ...collabBooks];
        }
      }

      setBooks(allBooks);
      const totalReads = allBooks.reduce((acc, b) => acc + (b.reads_count || 0), 0);
      const totalLikes = allBooks.reduce((acc, b) => acc + (b.likes_count || 0), 0);
      setStats(prev => ({ ...prev, books: allBooks.length, totalReads, totalLikes, followers: followersRes.count || 0, following: followingRes.count || 0 }));

      if (equippedRes.data) {
        (equippedRes.data as Array<{ profile_items?: { item_type?: string; css_value?: string | null } | null }>).forEach(item => {
          const type = item.profile_items?.item_type;
          const value = item.profile_items?.css_value || null;
          if (type === "frame") setEquippedItems(prev => ({ ...prev, frame: value }));
          if (type === "background") setEquippedItems(prev => ({ ...prev, background: value }));
          if (type === "name_color") setEquippedItems(prev => ({ ...prev, nameColor: value }));
        });
      }
      if (roleRes.data) {
        setUserRole(roleRes.data.role as UserRole);
        setAdminTitle(roleRes.data.admin_title);
      }
      const { data: activePresentEvent } = await (supabase.from("present_events" as any)
        .select("id")
        .eq("is_active", true)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle() as any);
      setPresentEventActive(Boolean(activePresentEvent));
    } catch (error) {
      console.error("Error cargando Perfil:", error);
      setLoadError("No se pudieron cargar todos los datos del perfil.");
    } finally {
      setLoading(false);
    }
  };

  const toggleAdminVisibility = async () => {
    if (!profile || userRole !== "admin") return;
    setSavingVisibility(true);
    const nextValue = !profile.admin_hide_identity;
    const { error } = await supabase
      .from("profiles")
      .update({ admin_hide_identity: nextValue } as any)
      .eq("id", profile.id);
    setSavingVisibility(false);

    if (error) {
      toast({
        title: "No se pudo actualizar la visibilidad",
        description: error.message,
        variant: "destructive",
      });
      return;
    }

    setProfile((current) => current ? { ...current, admin_hide_identity: nextValue } : current);
    toast({
      title: nextValue ? "Perfil invisible" : "Perfil visible",
      description: nextValue
        ? "Tu perfil no aparecerá a usuarios ni en el equipo público."
        : "Tu perfil vuelve a ser visible para la comunidad.",
    });
  };

  const handleDeleteBook = async () => {
    if (!bookToDelete) return;
    const { error } = await supabase.from("books").delete().eq("id", bookToDelete.id);
    if (error) {
      toast({ title: "Error al eliminar", variant: "destructive" });
    } else {
      setBooks(prev => prev.filter(b => b.id !== bookToDelete.id));
      setStats(prev => ({ ...prev, books: prev.books - 1 }));
      toast({ title: "Libro eliminado" });
    }
    setBookToDelete(null);
  };

  const formatNumber = (num: number): string => {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + "M";
    if (num >= 1000) return (num / 1000).toFixed(1) + "K";
    return num.toString();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (loadError && !profile) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center px-6 text-center">
        <p className="text-sm text-muted-foreground mb-4">{loadError}</p>
        <Button onClick={fetchProfileData}>Reintentar</Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-24">
      {/* iOS 26 Header */}
      <header className="ios-header">
        <div className="flex items-center justify-between px-4 h-[52px]">
          <div className="flex items-center gap-1.5">
            <h1 className={`text-[17px] font-semibold ${equippedItems.nameColor || ""}`} style={{ fontFamily: "'DM Sans', sans-serif" }}>
              @{profile?.username || "usuario"}
            </h1>
            <button
              onClick={() => setShowAccountSwitcher(true)}
              className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center active:scale-90 transition-transform"
            >
              <Plus className="w-3.5 h-3.5 text-primary" />
            </button>
          </div>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon" className="rounded-full h-9 w-9" onClick={() => setShowQR(true)}>
              <QrCode className="w-5 h-5" />
            </Button>
            <Button variant="ghost" size="icon" className="rounded-full h-9 w-9" onClick={() => setShowShare(true)}>
              <Share2 className="w-5 h-5" />
            </Button>
            <Button data-tour="settings" variant="ghost" size="icon" className="rounded-full h-9 w-9" onClick={() => navigate("/settings")}>
              <Settings className="w-5 h-5" />
            </Button>
          </div>
        </div>
      </header>

      {/* Profile Cover / Background */}
      {equippedItems.background && (
        <div className={`h-24 ${equippedItems.background}`} />
      )}

      {/* Profile Info */}
      <div className={`px-4 ${equippedItems.background ? "pt-0 -mt-10" : "pt-5"}`}>
        <div className="flex items-start gap-5">
          {/* Avatar with Frame */}
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className={`relative ${
              userRole === "admin" ? "admin-frame-premium" : userRole === "moderator" ? "mod-frame" : ""
            }`}
          >
            <div className={`w-20 h-20 rounded-full overflow-hidden ring-2 ring-background ${equippedItems.frame || "bg-gradient-hero"}`}>
              {profile?.avatar_url ? (
                <img src={profile.avatar_url} alt="Avatar" className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-2xl font-bold text-primary-foreground">
                  {profile?.display_name?.[0]?.toUpperCase() || "?"}
                </div>
              )}
            </div>
            {equippedItems.frame && !userRole && (
              <div className={`absolute -inset-1 rounded-full ${equippedItems.frame} pointer-events-none`} />
            )}
          </motion.div>

          {/* Stats */}
          <div className="flex-1 flex justify-around pt-2">
            <div className="text-center">
              <p className="text-[20px] font-bold">{stats.books}</p>
              <p className="text-[13px] text-muted-foreground">Libros</p>
            </div>
            <div className="text-center">
              <p className="text-[20px] font-bold">{formatNumber(stats.followers)}</p>
              <p className="text-[13px] text-muted-foreground">Seguidores</p>
            </div>
            <div className="text-center">
              <p className="text-[20px] font-bold">{formatNumber(stats.following)}</p>
              <p className="text-[13px] text-muted-foreground">Siguiendo</p>
            </div>
          </div>
        </div>

        {/* Name & Bio */}
        <div className="mt-4">
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className={`text-[15px] font-semibold ${equippedItems.nameColor || ""}`}>
              {profile?.display_name || "Usuario"}
            </h2>
            {adminTitle && (
              <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                userRole === "admin"
                  ? "bg-amber-500/15 text-amber-500"
                  : "bg-slate-400/15 text-slate-400"
              }`}>
                {adminTitle}
              </span>
            )}
            {userRole && (
              <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full uppercase ${
                userRole === "admin"
                  ? "bg-amber-500/20 text-amber-500"
                  : "bg-slate-400/20 text-slate-400"
              }`}>
                {userRole}
              </span>
            )}
            {premiumData.isPremium && <PremiumBadge compact />}
          </div>
          {profile?.bio && (
            <p className="text-[15px] text-muted-foreground mt-1 leading-snug">{profile.bio}</p>
          )}

          {/* Info pills */}
          <div className="flex flex-wrap gap-1.5 mt-2">
            {profile?.location && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-muted/60 rounded-full text-[12px] text-muted-foreground">
                <MapPin className="w-3 h-3" /> {profile.location}
              </span>
            )}
            {profile?.created_at && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-muted/60 rounded-full text-[12px] text-muted-foreground">
                <Calendar className="w-3 h-3" /> Desde {new Date(profile.created_at).toLocaleDateString("es-ES", { month: "short", year: "numeric" })}
              </span>
            )}
            {profile?.website && (
              <a href={profile.website} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 px-2.5 py-1 bg-primary/10 rounded-full text-[12px] text-primary font-medium">
                <LinkIcon className="w-3 h-3" /> {profile.website.replace(/^https?:\/\//, "").slice(0, 20)}
              </a>
            )}
          </div>

          {/* Favorite genres */}
          {profile?.favorite_genres && profile.favorite_genres.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-2">
              {profile.favorite_genres.map(genre => (
                <span key={genre} className="inline-flex items-center gap-1 px-2.5 py-1 bg-primary/10 rounded-full text-[11px] text-primary font-medium">
                  <Sparkles className="w-2.5 h-2.5" /> {genre}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Level + Inventory badges */}
        <div className="flex items-center gap-2 mt-2 flex-wrap">
          {levelData && <LevelBadge levelData={levelData} compact />}
          <button
            onClick={() => navigate("/inventory")}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-500/10 rounded-full"
          >
            <Heart className="w-3.5 h-3.5 text-rose-500" />
            <span className="text-[13px] font-semibold text-rose-500">Inventario</span>
          </button>
          <button
            onClick={() => navigate("/medals")}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-500/10 rounded-full"
          >
            <Trophy className="w-3.5 h-3.5 text-amber-500" />
            <span className="text-[13px] font-semibold text-amber-500">Medallas</span>
          </button>
          {presentEventActive && (
            <motion.button
              whileTap={{ scale: 0.94 }}
              onClick={() => navigate("/presentes")}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-500/10 rounded-full text-rose-500"
              aria-label="Abrir Present-System"
            >
              <PresentGiftIcon className="w-4 h-4" />
              <span className="text-[13px] font-semibold">Presentes</span>
            </motion.button>
          )}
        </div>

        {/* Level + Premium quick links */}
        {levelData && (
          <div className="mt-3 space-y-2">
            <button onClick={() => navigate("/levels")} className="w-full text-left">
              <LevelBadge levelData={levelData} showProgress />
            </button>
            {premiumData.isPremium && (
              <button
                onClick={() => navigate("/premium-themes")}
                className="w-full flex items-center gap-3 p-3 bg-card rounded-xl active:bg-muted/50 transition-colors"
              >
                <div className="w-9 h-9 rounded-full bg-amber-500/10 flex items-center justify-center">
                  <Crown className="w-4 h-4 text-amber-500" />
                </div>
                <div className="text-left flex-1">
                  <p className="text-[13px] font-semibold">Temas de perfil</p>
                  <p className="text-[11px] text-muted-foreground">Personaliza tu perfil con temas exclusivos</p>
                </div>
                <ChevronRight className="w-4 h-4 text-muted-foreground" />
              </button>
            )}
          </div>
        )}

        {/* Premium Advanced Stats */}
        {premiumData.isPremium && currentUserId && (
          <PremiumStatsCard userId={currentUserId} />
        )}

        {userRole === "admin" && (
          <div className="mt-4 rounded-xl border border-amber-500/25 bg-amber-500/5 px-3 py-3 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[13px] font-semibold flex items-center gap-1.5">
                <EyeOff className="w-3.5 h-3.5 text-amber-500" /> Perfil invisible
              </p>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                {profile?.admin_hide_identity
                  ? "Tu identidad está oculta para los usuarios."
                  : "Oculta tu perfil del equipo y de las páginas públicas."}
              </p>
            </div>
            <Button
              type="button"
              size="sm"
              variant={profile?.admin_hide_identity ? "default" : "outline"}
              disabled={savingVisibility}
              onClick={toggleAdminVisibility}
              className="rounded-lg shrink-0"
            >
              {savingVisibility ? <Loader2 className="w-4 h-4 animate-spin" /> : profile?.admin_hide_identity ? "Mostrar" : "Ocultar"}
            </Button>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex gap-2 mt-4">
          <Button
            data-tour="edit-profile"
            variant="outline"
            size="sm"
            className="flex-1 rounded-xl h-9 text-[13px]"
            onClick={() => navigate("/edit-profile")}
          >
            <Edit3 className="w-3.5 h-3.5 mr-1.5" />
            Editar perfil
          </Button>
          <Button
            size="sm"
            className="flex-1 rounded-xl h-9 text-[13px]"
            onClick={() => navigate("/write")}
          >
            <Plus className="w-3.5 h-3.5 mr-1.5" />
            Nuevo libro
          </Button>
        </div>

        {/* Quick Stats */}
        <div className="flex gap-3 mt-4">
          <div className="flex-1 bg-card rounded-xl p-3 flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center">
              <Eye className="w-4 h-4 text-primary" />
            </div>
            <div>
              <p className="text-[16px] font-semibold">{formatNumber(stats.totalReads)}</p>
              <p className="text-[12px] text-muted-foreground">Lecturas</p>
            </div>
          </div>
          <div className="flex-1 bg-card rounded-xl p-3 flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-rose-500/10 flex items-center justify-center">
              <Heart className="w-4 h-4 text-rose-500" />
            </div>
            <div>
              <p className="text-[16px] font-semibold">{formatNumber(stats.totalLikes)}</p>
              <p className="text-[12px] text-muted-foreground">Me gusta</p>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-t border-border/50 mt-5">
        <div className="flex">
          <button
            onClick={() => setActiveTab("grid")}
            className={`flex-1 py-3 flex justify-center border-b-2 transition-colors ${
              activeTab === "grid" ? "border-foreground" : "border-transparent text-muted-foreground"
            }`}
          >
            <Grid3X3 className="w-5 h-5" />
          </button>
          <button
            onClick={() => setActiveTab("list")}
            className={`flex-1 py-3 flex justify-center border-b-2 transition-colors ${
              activeTab === "list" ? "border-foreground" : "border-transparent text-muted-foreground"
            }`}
          >
            <List className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Content Grid */}
      <div className="px-0.5 py-0.5">
        {books.length > 0 ? (
          activeTab === "grid" ? (
            <div className="grid grid-cols-3 gap-0.5">
              {books.map((book, index) => (
                <motion.div
                  key={book.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: index * 0.05 }}
                  onClick={() => navigate(`/book/${book.id}`)}
                  className="aspect-[3/4] relative cursor-pointer group"
                >
                  <img
                    src={book.cover_url || "https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=200&h=280&fit=crop"}
                    alt={book.title}
                    className="w-full h-full object-cover"
                  />
                  {book.status === "draft" && (
                    <div className="absolute top-1 left-1 px-1.5 py-0.5 bg-black/60 rounded text-[10px] text-white">
                      Borrador
                    </div>
                  )}
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
                    <div className="flex items-center gap-4 text-white text-sm">
                      <span className="flex items-center gap-1">
                        <Eye className="w-4 h-4" /> {formatNumber(book.reads_count || 0)}
                      </span>
                      <span className="flex items-center gap-1">
                        <Heart className="w-4 h-4" /> {formatNumber(book.likes_count || 0)}
                      </span>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          ) : (
            <div className="divide-y divide-border/50">
              {books.map((book, index) => (
                <motion.div
                  key={book.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.05 }}
                  onClick={() => navigate(`/book/${book.id}`)}
                  className="flex items-center gap-3 p-3 active:bg-muted/50 cursor-pointer"
                >
                  <img
                    src={book.cover_url || "https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=200&h=280&fit=crop"}
                    alt={book.title}
                    className="w-12 h-16 rounded object-cover"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{book.title}</p>
                    <div className="flex items-center gap-3 text-[13px] text-muted-foreground mt-0.5">
                      <span className="flex items-center gap-1">
                        <Eye className="w-3.5 h-3.5" /> {formatNumber(book.reads_count || 0)}
                      </span>
                      <span className="flex items-center gap-1">
                        <Heart className="w-3.5 h-3.5" /> {formatNumber(book.likes_count || 0)}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 flex-shrink-0">
                    {book.status === "draft" && (
                      <span className="px-2 py-0.5 bg-amber-500/10 text-amber-600 text-[11px] rounded-full">
                        Borrador
                      </span>
                    )}
                    <button
                      onClick={(e) => { e.stopPropagation(); setBookToDelete(book); }}
                      className="p-1.5 rounded-full hover:bg-destructive/10 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5 text-muted-foreground" />
                    </button>
                  </div>
                </motion.div>
              ))}
            </div>
          )
        ) : (
          <div className="text-center py-16">
            <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mx-auto mb-4">
              <BookOpen className="w-7 h-7 text-muted-foreground" />
            </div>
            <h3 className="text-[17px] font-semibold mb-1">No tienes libros aún</h3>
            <p className="text-[15px] text-muted-foreground mb-5">
              ¡Empieza a escribir tu primera historia!
            </p>
            <Button className="rounded-full h-10 px-6" onClick={() => navigate("/write")}>
              <Plus className="w-4 h-4 mr-2" />
              Crear libro
            </Button>
          </div>
        )}
      </div>

      {/* Share Modal */}
      {profile && (
        <ShareProfileAsImage
          isOpen={showShare}
          onClose={() => setShowShare(false)}
          profile={profile}
          stats={{
            followers: stats.followers,
            totalLikes: stats.totalLikes,
            totalReads: stats.totalReads,
          }}
        />
      )}

      {/* QR Code Modal */}
      <QRCodeModal
        isOpen={showQR}
        onClose={() => setShowQR(false)}
        url={`${window.location.origin}/user/${currentUserId}`}
        title="Mi perfil"
        subtitle={`@${profile?.username || "usuario"}`}
      />

      {/* Delete Book Dialog */}
      <AlertDialog open={!!bookToDelete} onOpenChange={(o) => !o && setBookToDelete(null)}>
        <AlertDialogContent className="rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar libro?</AlertDialogTitle>
            <AlertDialogDescription>
              Se eliminará "{bookToDelete?.title}" permanentemente. Esta acción no se puede deshacer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-xl">Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteBook} className="bg-destructive hover:bg-destructive/90 rounded-xl">
              Eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Account Switcher Modal */}
      <AnimatePresence>
        {showAccountSwitcher && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/50 flex items-end justify-center"
            onClick={() => setShowAccountSwitcher(false)}
          >
            <motion.div
              initial={{ y: 300 }}
              animate={{ y: 0 }}
              exit={{ y: 300 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md bg-card rounded-t-3xl overflow-hidden"
            >
              <div className="flex items-center justify-between p-4 border-b border-border">
                <h2 className="text-[17px] font-semibold">Cuentas</h2>
                <button onClick={() => setShowAccountSwitcher(false)}>
                  <X className="w-5 h-5 text-muted-foreground" />
                </button>
              </div>
              <div className="p-2 pb-4">
                {savedAccounts.map((account) => (
                  <button
                    key={account.email}
                    onClick={async () => {
                      if (account.email === currentEmail) {
                        setShowAccountSwitcher(false);
                        return;
                      }
                      // Sign out and redirect to auth with pre-filled email
                      await supabase.auth.signOut();
                      setShowAccountSwitcher(false);
                      navigate("/auth");
                      toast({ title: "Inicia sesión", description: `Ingresa la contraseña para ${account.email}` });
                    }}
                    className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-xl transition-colors ${
                      account.email === currentEmail ? "bg-primary/10" : "hover:bg-muted/50"
                    }`}
                  >
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center text-primary-foreground font-bold text-sm">
                      {account.email[0]?.toUpperCase()}
                    </div>
                    <div className="flex-1 text-left min-w-0">
                      <p className="text-[15px] font-medium truncate">{account.email}</p>
                      {account.email === currentEmail && (
                        <p className="text-[12px] text-primary">Cuenta activa</p>
                      )}
                    </div>
                    {account.email === currentEmail && <Check className="w-5 h-5 text-primary" />}
                    {account.email !== currentEmail && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          const updated = savedAccounts.filter(a => a.email !== account.email);
                          setSavedAccounts(updated);
                          localStorage.setItem("lettora_accounts", JSON.stringify(updated));
                          toast({ title: "Cuenta removida" });
                        }}
                        className="p-1.5 rounded-lg hover:bg-destructive/10"
                      >
                        <X className="w-4 h-4 text-muted-foreground" />
                      </button>
                    )}
                  </button>
                ))}
              </div>
              <div className="p-2 pt-0 pb-8 space-y-1">
                <button
                  onClick={() => {
                    setShowAccountSwitcher(false);
                    navigate("/auth");
                  }}
                  className="w-full flex items-center gap-3 px-4 py-3.5 rounded-xl hover:bg-muted/50 transition-colors"
                >
                  <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center">
                    <UserPlus className="w-5 h-5 text-muted-foreground" />
                  </div>
                  <span className="text-[15px] font-medium">Añadir cuenta</span>
                </button>
                <button
                  onClick={async () => {
                    await supabase.auth.signOut();
                    setShowAccountSwitcher(false);
                    navigate("/auth");
                  }}
                  className="w-full flex items-center gap-3 px-4 py-3.5 rounded-xl hover:bg-destructive/5 transition-colors"
                >
                  <div className="w-10 h-10 rounded-full bg-destructive/10 flex items-center justify-center">
                    <LogOut className="w-5 h-5 text-destructive" />
                  </div>
                  <span className="text-[15px] font-medium text-destructive">Cerrar sesión</span>
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Account Switcher */}
      <AccountSwitcher
        isOpen={showAccountSwitcher}
        onClose={() => setShowAccountSwitcher(false)}
        savedAccounts={multiAccounts}
        currentEmail={currentEmail}
        onRemoveAccount={removeAccount}
        onAddAccount={() => setShowAccountSwitcher(false)}
      />

      <IOSBottomNav />
    </div>
  );
};

export default ProfilePage;
