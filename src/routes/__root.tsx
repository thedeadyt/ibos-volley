import { Outlet, Link, createRootRoute, HeadContent, Scripts, useLocation } from "@tanstack/react-router";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Toaster } from "@/components/ui/sonner";
import { PageVisibilityContext } from "@/context/page-visibility";
import { SiteSettingsContext } from "@/context/site-settings";

import appCss from "../styles.css?url";
import { initAppFn } from '../server/fns/init'
import { getPageVisibilityFn } from '../server/fns/pages'
import { getSiteSettingsFn } from '../server/fns/settings'

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page introuvable</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Cette page n'existe pas ou a été déplacée.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-brand px-4 py-2 text-sm font-medium text-brand-foreground transition-colors hover:opacity-90"
          >
            Retour à l'accueil
          </Link>
        </div>
      </div>
    </div>
  );
}

const SITE_URL = import.meta.env.VITE_SITE_URL || 'https://ibosvolley.fr'

const sportsClubJsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': ['SportsClub', 'LocalBusiness'],
      '@id': `${SITE_URL}/#organization`,
      name: 'Ibos Volley',
      alternateName: 'Ibos Volley Club',
      url: SITE_URL,
      logo: `${SITE_URL}/logo.png`,
      image: `${SITE_URL}/og-image.jpg`,
      description: 'Club familial de volley-ball de 145 licenciés, équipe première féminine en Pré-Nationale, championnats 65 et 64. Saison 2025-2026.',
      email: 'ibosvolley@laposte.net',
      sport: 'Volleyball',
      address: {
        '@type': 'PostalAddress',
        streetAddress: 'Gymnase Pierre Comet, 12 Rue de la Halle',
        addressLocality: 'Ibos',
        postalCode: '65420',
        addressRegion: 'Hautes-Pyrénées',
        addressCountry: 'FR',
      },
      geo: {
        '@type': 'GeoCoordinates',
        latitude: 43.2339,
        longitude: 0.0001,
      },
      openingHoursSpecification: [
        { '@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday','Tuesday','Wednesday','Thursday','Friday'], opens: '17:00', closes: '21:00' },
        { '@type': 'OpeningHoursSpecification', dayOfWeek: 'Saturday', opens: '09:00', closes: '18:00' },
      ],
      sameAs: [],
      foundingDate: '2000',
      numberOfEmployees: { '@type': 'QuantitativeValue', value: 145 },
      memberOf: {
        '@type': 'SportsOrganization',
        name: 'Fédération Française de Volley-Ball',
        url: 'https://www.ffvb.org',
      },
    },
  ],
}

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { title: 'Ibos Volley — Club de volley-ball à Ibos (65)' },
      { name: 'description', content: 'Ibos Volley : club familial de 145 licenciés à Ibos (65420). Équipe 1 féminine en Pré-Nationale, championnats 65 et 64. Rejoignez-nous !' },
      { name: 'keywords', content: 'volley-ball Ibos, club volley Hautes-Pyrénées, Ibos Volley, volleyball 65, volley Tarbes, club sportif Ibos' },
      { name: 'robots', content: 'index, follow' },
      { name: 'author', content: 'Ibos Volley' },
      // Geo
      { name: 'geo.region', content: 'FR-65' },
      { name: 'geo.placename', content: 'Ibos, Hautes-Pyrénées, France' },
      { name: 'geo.position', content: '43.2339;0.0001' },
      { name: 'ICBM', content: '43.2339, 0.0001' },
      // Open Graph
      { property: 'og:site_name', content: 'Ibos Volley' },
      { property: 'og:title', content: 'Ibos Volley — Club de volley-ball à Ibos (65)' },
      { property: 'og:description', content: 'Club familial de 145 licenciés. Équipe 1 féminine en Pré-Nationale. Championnats Hautes-Pyrénées et Pyrénées-Atlantiques.' },
      { property: 'og:type', content: 'website' },
      { property: 'og:url', content: SITE_URL },
      { property: 'og:locale', content: 'fr_FR' },
      // Twitter
      { name: 'twitter:card', content: 'summary_large_image' },
      { name: 'twitter:title', content: 'Ibos Volley — Club de volley-ball à Ibos (65)' },
      { name: 'twitter:description', content: 'Club familial de 145 licenciés à Ibos (65420). Rejoignez-nous !' },
    ],
    links: [
      { rel: 'stylesheet', href: appCss },
      { rel: 'icon', type: 'image/png', href: `${import.meta.env.VITE_BASE_PATH || ''}/Logo_ibos.png` },
      { rel: 'canonical', href: SITE_URL },
      { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
      { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossOrigin: 'anonymous' },
      {
        rel: 'stylesheet',
        href: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Oswald:wght@500;600;700&display=swap',
      },
    ],
    scripts: [
      {
        type: 'application/ld+json',
        children: JSON.stringify(sportsClubJsonLd),
      },
    ],
  }),
  loader: async () => {
    await initAppFn()
    const [visibility, siteSettings] = await Promise.all([getPageVisibilityFn(), getSiteSettingsFn()])
    return { visibility, siteSettings }
  },
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
});

function RootShell({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <head>
        <HeadContent />
      </head>
      <body suppressHydrationWarning>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const location = useLocation()
  const isAdmin = location.pathname.startsWith('/admin')
  const { visibility, siteSettings } = Route.useLoaderData()

  if (isAdmin) {
    return (
      <>
        <Outlet />
        <Toaster />
      </>
    )
  }

  return (
    <PageVisibilityContext.Provider value={visibility}>
      <SiteSettingsContext.Provider value={siteSettings}>
        <div className="flex min-h-screen flex-col">
          <Header />
          <main className="flex-1">
            <Outlet />
          </main>
          <Footer />
          <Toaster />
        </div>
      </SiteSettingsContext.Provider>
    </PageVisibilityContext.Provider>
  );
}
