import { useLocation, useNavigate } from "react-router-dom";
import { House, Compass, UsersRound, LibraryBig, UserRound } from "lucide-react";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";

const navItems = [
  { path: "/home", icon: House, label: "Inicio", tour: "nav-home" },
  { path: "/explore", icon: Compass, label: "Explorar", tour: "nav-explore" },
  { path: "/community", icon: UsersRound, label: "Comunidad", tour: "nav-community" },
  { path: "/library", icon: LibraryBig, label: "Biblioteca", tour: "nav-library" },
  { path: "/profile", icon: UserRound, label: "Perfil", tour: "nav-profile" },
];

const IOSBottomNav = () => {
  const location = useLocation();
  const navigate = useNavigate();

  return (
    <nav aria-label="Navegación principal" className="fixed bottom-3 left-3 right-3 z-50 pb-safe">
      <motion.div
        initial={{ y: 48, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: "spring", stiffness: 280, damping: 28 }}
        className="lettora-liquid-nav mx-auto max-w-md rounded-[28px] p-1.5"
      >
        <div className="flex h-[62px] items-center justify-around">
          {navItems.map(({ path, icon: Icon, label, tour }) => {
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
                  "relative flex h-full min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-[22px] px-1 text-[10px] outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary",
                  isActive ? "text-primary" : "text-muted-foreground hover:text-foreground"
                )}
              >
                {isActive && (
                  <motion.span
                    layoutId="lettora-ios-nav-active"
                    className="absolute inset-x-1.5 inset-y-1 rounded-[20px] bg-primary/[0.12] shadow-[inset_0_1px_0_hsl(var(--primary)/0.18),0_3px_12px_hsl(var(--primary)/0.12)]"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                  />
                )}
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
