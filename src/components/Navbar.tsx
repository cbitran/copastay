import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Menu, X, User, LogOut, Crown } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const navItems = [
  { label: "Início", href: "#hero" },
  { label: "O Apartamento", href: "#apartamento" },
  { label: "Depoimentos", href: "#depoimentos" },
  { label: "FAQ", href: "#faq" },
  { label: "Contato", href: "#contato" },
];

const Navbar = () => {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, isAdmin, signOut } = useAuth();
  const navigate = useNavigate();
  const [pendingAlertShown, setPendingAlertShown] = useState(false);
  const desktopNavTextClass = scrolled
    ? "text-foreground/70 hover:text-primary"
    : "text-primary-foreground/90 hover:text-primary-foreground";
  const mobileToggleClass = scrolled ? "text-foreground" : "text-primary-foreground";

  // Check for pending reservations when admin loads the site
  useEffect(() => {
    if (!isAdmin || pendingAlertShown) return;
    const checkPending = async () => {
      const { count } = await supabase
        .from("reservations")
        .select("id", { count: "exact", head: true })
        .eq("status", "pending");
      if (count && count > 0) {
        setPendingAlertShown(true);
        toast.warning(
          `Você tem ${count} reserva${count > 1 ? "s" : ""} pendente${count > 1 ? "s" : ""} aguardando aprovação!`,
          {
            duration: 8000,
            action: {
              label: "Ver reservas",
              onClick: () => navigate("/admin?tab=reservations"),
            },
          }
        );
      }
    };
    checkPending();
  }, [isAdmin, pendingAlertShown, navigate]);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const handleSignOut = async () => {
    await signOut();
    navigate("/");
  };

  return (
    <motion.nav
      initial={{ y: -100 }}
      animate={{ y: 0 }}
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        scrolled ? "bg-card/95 backdrop-blur-md shadow-soft" : "bg-transparent"
      }`}
    >
      <div className="container mx-auto px-6 py-4 flex items-center justify-between">
        <a href="#hero" className="font-display text-xl font-bold tracking-tight text-primary">
          Copacabana<span className="text-accent">Stay</span>
        </a>

        {/* Desktop */}
        <div className="hidden md:flex items-center gap-6">
          {navItems.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className={`text-sm font-medium transition-colors ${desktopNavTextClass}`}
            >
              {item.label}
            </a>
          ))}

          {user ? (
            <div className="flex items-center gap-3">
              {isAdmin && (
                <button
                  onClick={() => navigate("/admin")}
                  className={`flex items-center justify-center w-7 h-7 rounded-full border transition-colors ${
                    scrolled
                      ? "border-foreground/20 bg-background text-foreground hover:bg-muted"
                      : "border-primary-foreground/40 bg-primary-foreground/10 text-primary-foreground hover:bg-primary-foreground/20"
                  }`}
                  title="Painel Admin"
                >
                  <Crown size={14} />
                </button>
              )}
              <button onClick={() => navigate("/minha-conta")} className={`text-sm font-medium transition-colors flex items-center gap-1 ${desktopNavTextClass}`}>
                <User size={14} /> Minha Conta
              </button>
              <button
                onClick={handleSignOut}
                className={`text-sm font-medium transition-colors ${
                  scrolled ? "text-foreground/50 hover:text-destructive" : "text-primary-foreground/70 hover:text-primary-foreground"
                }`}
              >
                <LogOut size={16} />
              </button>
            </div>
          ) : (
            <button
              onClick={() => navigate("/auth")}
              className="bg-ocean-gradient text-primary-foreground px-5 py-2.5 rounded-lg text-sm font-semibold shadow-ocean hover:opacity-90 transition-opacity"
            >
              Entrar / Cadastrar
            </button>
          )}
        </div>

        {/* Mobile toggle */}
        <button
          className={`md:hidden transition-colors ${mobileToggleClass}`}
          onClick={() => setMobileOpen(!mobileOpen)}
        >
          {mobileOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* Mobile menu */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden bg-card/95 backdrop-blur-md border-t border-border"
          >
            <div className="container mx-auto px-6 py-4 flex flex-col gap-4">
              {navItems.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="text-sm font-medium text-foreground/70 hover:text-primary transition-colors"
                >
                  {item.label}
                </a>
              ))}
              {user ? (
                <>
                  {isAdmin && (
                    <button onClick={() => { setMobileOpen(false); navigate("/admin"); }} className="text-sm font-medium text-foreground text-left flex items-center gap-2">
                      <span className="flex items-center justify-center w-7 h-7 rounded-full border border-foreground/20 bg-background"><Crown size={14} /></span> Painel Admin
                    </button>
                  )}
                  <button onClick={() => { setMobileOpen(false); navigate("/minha-conta"); }} className="text-sm font-medium text-foreground/70 text-left flex items-center gap-1">
                    <User size={14} /> Minha Conta
                  </button>
                  <button onClick={() => { setMobileOpen(false); handleSignOut(); }} className="text-sm font-medium text-destructive text-left flex items-center gap-1">
                    <LogOut size={14} /> Sair
                  </button>
                </>
              ) : (
                <button
                  onClick={() => { setMobileOpen(false); navigate("/auth"); }}
                  className="bg-ocean-gradient text-primary-foreground px-5 py-2.5 rounded-lg text-sm font-semibold text-center shadow-ocean"
                >
                  Entrar / Cadastrar
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.nav>
  );
};

export default Navbar;
