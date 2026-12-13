import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { BookOpen, Compass, House, PenLine, UserRound } from "lucide-react";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import LiquidGlass from "@/lib/liquid-glass";

const navItems = [
  { path: "/home", icon: House, label: "Inicio", tour: "nav-home" },
  { path: "/explore", icon: Compass, label: "Explorar", tour: "nav-explore" },
  { path: "/write", icon: PenLine, label: "Crear", tour: "nav-create", create: true },
  { path: "/library", icon: BookOpen, label: "Biblioteca", tour: "nav-library" },
  { path: "/profile", icon: UserRound, label: "Perfil", tour: "nav-profile" },
];

const IOSBottomNav = () => {
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    LiquidGlass.init({ refraction: 18, bezel: 22, blur: 3, saturation: 1.8, specular: 0.9, tintHue: 268, tintOpacity: 0.12 });
    return () => LiquidGlass.destroy();
  }, []);

  return (
    <nav aria-label="Navegación principal" className="fixed bottom-3 left-3 right-3 z-50 pb-safe">
      <motion.div
        initial={{ y: 48, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: "spring", stiffness: 280, damping: 28 }}
        className="lettora-liquid-nav lg-glass mx-auto max-w-lg rounded-[28px] p-1.5"
        data-glass
        data-lg-refraction="18"
        data-lg-bezel="22"
      >
        <div className="flex h-[64px] items-center justify-around gap-1">
          {navItems.map(({ path, icon: Icon, label, tour, create }) => {
            const isActive = location.pathname === path || location.pathname.startsWith(`${path}/`);
            return (
              <motion.button
                key={path}
                type="button"
                data-tour={tour}
                aria-label={label}
                aria-current={isActive ? "page" : undefined}
                onClick={() => navigate(path)}
                whileTap={{ scale: 0.9 }}
                transition={{ type: "spring", stiffness: 500, damping: 24 }}
                className={cn(
                  "lettora-nav-item relative flex h-full min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-[21px] px-1 text-[10px] outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary",
                  create && "lettora-nav-create -mt-5 h-[62px] flex-none basis-[62px] rounded-[22px]",
                  isActive && !create ? "lettora-nav-item-active text-primary" : "text-muted-foreground hover:text-foreground",
                  isActive && create && "lettora-nav-create-active"
                )}
              >
                <Icon aria-hidden="true" className="relative z-10 h-[22px] w-[22px]" strokeWidth={isActive ? 2.35 : 1.8} />
                <span className={cn("relative z-10 leading-none", isActive ? "font-semibold" : "font-medium opacity-80")}>{label}</span>
              </motion.button>
            );
          })}
        </div>
      </motion.div>
    </nav>
  );
};

export default IOSBottomNav;
