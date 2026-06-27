import { Link } from "@tanstack/react-router";
import { Volleyball, Facebook, Instagram, Mail, MapPin } from "lucide-react";
import { usePageVisibility } from "@/context/page-visibility";
import { useSiteSettings } from "@/context/site-settings";

function TikTokIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
      <path d="M19.59 6.69a4.83 4.83 0 01-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 01-2.88 2.5 2.89 2.89 0 01-2.89-2.89 2.89 2.89 0 012.89-2.89c.28 0 .54.04.79.1V9.01a6.27 6.27 0 00-.79-.05 6.34 6.34 0 00-6.34 6.34 6.34 6.34 0 006.34 6.34 6.34 6.34 0 006.33-6.34V8.69a8.13 8.13 0 004.78 1.52V6.75a4.85 4.85 0 01-1.01-.06z" />
    </svg>
  );
}

const footerNav = [
  { to: '/equipes',     label: 'Équipes',     slug: 'equipes' },
  { to: '/inscription', label: 'Inscription', slug: 'inscription' },
  { to: '/actualites',  label: 'Actualités',  slug: 'actualites' },
  { to: '/a-la-une',   label: 'À la une',    slug: 'a-la-une' },
  { to: '/partenaires', label: 'Partenaires', slug: 'partenaires' },
  { to: '/boutique',    label: 'Boutique',    slug: 'boutique' },
] as const

export function Footer() {
  const visibility = usePageVisibility()
  const settings = useSiteSettings()
  const visibleNav = footerNav.filter(l => visibility[l.slug as keyof typeof visibility])

  const address = settings.contact_addresses
    .map(a => [a.name, a.street, a.city].filter(Boolean).join(', '))
    .filter(Boolean)
    .join(' / ')
  const email = settings.contact_email

  const socials = [
    { href: settings.social_facebook, Icon: Facebook, label: 'Facebook' },
    { href: settings.social_instagram, Icon: Instagram, label: 'Instagram' },
  ].filter(s => s.href)
  const hasTikTok = !!settings.social_tiktok

  return (
    <footer className="bg-brand text-brand-foreground mt-16">
      <div className="container mx-auto px-4 py-14">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-3">
          <div>
            <div className="flex items-center gap-2 mb-4">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-foreground/10">
                <Volleyball className="h-5 w-5" />
              </div>
              <div className="leading-tight">
                <div className="font-display text-lg font-bold">IBOS</div>
                <div className="-mt-1 text-[10px] font-semibold uppercase tracking-widest opacity-70">Volley</div>
              </div>
            </div>
            <p className="text-sm opacity-80 leading-relaxed">
              Club familial de 145 licenciés. Équipe première féminine en Pré-Nationale, championnats 65 et 64.
            </p>
            {(socials.length > 0 || hasTikTok) && (
              <div className="flex gap-2 mt-5">
                {socials.map(({ href, Icon, label }) => (
                  <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label}
                    className="flex h-9 w-9 items-center justify-center rounded-md bg-brand-foreground/10 transition-smooth hover:bg-accent-red hover:scale-110">
                    <Icon className="h-4 w-4" />
                  </a>
                ))}
                {hasTikTok && (
                  <a href={settings.social_tiktok} target="_blank" rel="noopener noreferrer" aria-label="TikTok"
                    className="flex h-9 w-9 items-center justify-center rounded-md bg-brand-foreground/10 transition-smooth hover:bg-accent-red hover:scale-110">
                    <TikTokIcon className="h-4 w-4" />
                  </a>
                )}
              </div>
            )}
          </div>

          <div>
            <h3 className="font-display text-base font-semibold mb-4 uppercase tracking-wide">Navigation</h3>
            <ul className="space-y-2 text-sm opacity-80">
              {visibleNav.map(l => (
                <li key={l.to}><Link to={l.to} className="hover:opacity-100 hover:text-accent-red transition-smooth">{l.label}</Link></li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="font-display text-base font-semibold mb-4 uppercase tracking-wide">Contact</h3>
            <ul className="space-y-3 text-sm opacity-80">
              {address && <li className="flex gap-2"><MapPin className="h-4 w-4 shrink-0 mt-0.5" /><span>{address}</span></li>}
              {email && <li className="flex gap-2"><Mail className="h-4 w-4 shrink-0 mt-0.5" /><span suppressHydrationWarning>{email}</span></li>}
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-brand-foreground/15 flex flex-col md:flex-row justify-between items-center gap-3 text-xs opacity-70">
          <p suppressHydrationWarning>© {new Date().getFullYear()} Ibos Volley. Tous droits réservés.</p>
          <div className="flex gap-4">
            <Link to="/mentions-legales" className="hover:text-white transition-smooth">Mentions légales</Link>
            <span>—</span>
            <Link to="/politique-confidentialite" className="hover:text-white transition-smooth">Politique de confidentialité</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
