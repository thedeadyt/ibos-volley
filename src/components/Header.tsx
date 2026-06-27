import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePageVisibility } from "@/context/page-visibility";

const LOGO = `${import.meta.env.VITE_BASE_PATH || ''}/Logo_ibos.png`;

const allNavLinks = [
  { to: "/", label: "Accueil", slug: null },
  { to: "/equipes", label: "Équipes", slug: "equipes" },
  { to: "/inscription", label: "Inscription", slug: "inscription" },
  { to: "/a-la-une", label: "À la une", slug: "a-la-une" },
  { to: "/actualites", label: "Actualités", slug: "actualites" },
  { to: "/partenaires", label: "Partenaires", slug: "partenaires" },
  { to: "/boutique", label: "Boutique", slug: "boutique" },
  { to: "/contact", label: "Contact", slug: "contact" },
] as const;

export function Header() {
  const [open, setOpen] = useState(false);
  const visibility = usePageVisibility();
  const navLinks = allNavLinks.filter(l => l.slug === null || visibility[l.slug as keyof typeof visibility]);

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/85 backdrop-blur-lg">
      <div className="container mx-auto flex h-16 items-center justify-between px-4">
        <Link to="/" className="flex items-center gap-3 group" onClick={() => setOpen(false)}>
          <img
            src={LOGO}
            alt="Ibos Volley"
            className="h-12 w-auto object-contain transition-transform duration-200 group-hover:scale-105"
          />
          <div className="flex flex-col leading-tight">
            <span className="font-display text-lg font-bold text-brand">IBOS</span>
            <span className="-mt-1 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">Volley</span>
          </div>
        </Link>

        <nav className="hidden lg:flex items-center gap-1">
          {navLinks.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              activeProps={{ className: "text-brand bg-secondary" }}
              activeOptions={{ exact: link.to === "/" }}
              className="rounded-md px-3 py-2 text-sm font-medium text-foreground/80 transition-smooth hover:text-brand hover:bg-secondary"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="hidden lg:block">
          <Button asChild className="bg-accent-red text-accent-red-foreground hover:bg-accent-red/90 shadow-card">
            <Link to="/contact">Nous rejoindre</Link>
          </Button>
        </div>

        <button
          aria-label="Menu"
          onClick={() => setOpen(!open)}
          className="lg:hidden flex h-10 w-10 items-center justify-center rounded-md text-foreground hover:bg-secondary"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <div className="lg:hidden border-t border-border bg-background animate-fade-up">
          <nav className="container mx-auto flex flex-col gap-1 px-4 py-4">
            {navLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                onClick={() => setOpen(false)}
                activeProps={{ className: "text-brand bg-secondary" }}
                activeOptions={{ exact: link.to === "/" }}
                className="rounded-md px-3 py-3 text-base font-medium text-foreground/80 transition-smooth hover:text-brand hover:bg-secondary"
              >
                {link.label}
              </Link>
            ))}
            <Button asChild className="mt-2 bg-accent-red text-accent-red-foreground hover:bg-accent-red/90">
              <Link to="/contact" onClick={() => setOpen(false)}>Nous rejoindre</Link>
            </Button>
          </nav>
        </div>
      )}
    </header>
  );
}
