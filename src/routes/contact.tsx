import { createFileRoute } from "@tanstack/react-router";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Mail, MapPin, Clock, Send, Facebook, Instagram, Building2, Users } from "lucide-react";
import { sendContactFn, getContactTeamsFn } from "@/server/fns/contact";
import { getSiteSettingsFn } from "@/server/fns/settings";
import { PageHero } from "./equipes";
import { useState } from "react";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";

function TikTokIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
      <path d="M19.59 6.69a4.83 4.83 0 01-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 01-2.88 2.5 2.89 2.89 0 01-2.89-2.89 2.89 2.89 0 012.89-2.89c.28 0 .54.04.79.1V9.01a6.27 6.27 0 00-.79-.05 6.34 6.34 0 00-6.34 6.34 6.34 6.34 0 006.34 6.34 6.34 6.34 0 006.33-6.34V8.69a8.13 8.13 0 004.78 1.52V6.75a4.85 4.85 0 01-1.01-.06z" />
    </svg>
  );
}

export const Route = createFileRoute("/contact")({
  loader: async () => {
    const [teams, siteSettings] = await Promise.all([getContactTeamsFn(), getSiteSettingsFn()])
    return { teams, siteSettings }
  },
  head: () => ({
    meta: [
      { title: "Contact — Ibos Volley | Gymnase Pierre Comet, Ibos (65420)" },
      { name: "description", content: "Contactez Ibos Volley : Gymnase Pierre Comet, 12 Rue de la Halle, 65420 Ibos. ibosvolley@laposte.net. Formulaire de contact en ligne." },
      { name: "keywords", content: "contact Ibos Volley, Gymnase Pierre Comet Ibos, 12 Rue de la Halle Ibos, rejoindre club volley 65, inscription volley Ibos" },
      { property: "og:title", content: "Contact — Ibos Volley" },
      { property: "og:description", content: "Gymnase Pierre Comet, 12 Rue de la Halle, 65420 Ibos. Une question ? Envie de jouer ? Contactez-nous !" },
      { property: "og:url", content: `${import.meta.env.VITE_SITE_URL || "https://ibosvolley.fr"}/contact` },
    ],
    links: [
      { rel: "canonical", href: `${import.meta.env.VITE_SITE_URL || "https://ibosvolley.fr"}/contact` },
    ],
  }),
  component: ContactPage,
});

function ContactPage() {
  const { teams, siteSettings } = Route.useLoaderData();
  const [sending, setSending] = useState(false);
  const [selectedTeam, setSelectedTeam] = useState<string>("");

  const categories = [...new Set(teams.map(t => t.category))];

  const addresses = siteSettings.contact_addresses.filter(a => a.name || a.street || a.city);
  const bureauMembers = siteSettings.contact_bureau.filter(Boolean);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSending(true);
    const fd = new FormData(e.currentTarget);
    const form = e.currentTarget;
    try {
      await sendContactFn({
        data: {
          firstname: fd.get("firstname") as string,
          lastname: fd.get("lastname") as string,
          email: fd.get("email") as string,
          subject: fd.get("subject") as string,
          message: fd.get("message") as string,
          team: selectedTeam || undefined,
        },
      });
      toast.success("Message envoyé !", { description: "Nous vous répondrons sous 48h." });
      form.reset();
      setSelectedTeam("");
    } catch {
      toast.error("Erreur lors de l'envoi. Contactez-nous directement à " + siteSettings.contact_email);
    } finally {
      setSending(false);
    }
  };

  return (
    <div>
      <Toaster />
      <PageHero eyebrow="Contact" title="Parlons volley" subtitle="Une question, une envie de rejoindre le club, un partenariat ? Contactez-nous par email." />

      <section className="container mx-auto px-4 py-16">
        <div className="grid gap-10 lg:grid-cols-5 max-w-6xl mx-auto">
          {/* Form */}
          <Card className="lg:col-span-3 border-0 shadow-elegant">
            <CardContent className="p-8 md:p-10">
              <h2 className="font-display text-2xl font-bold text-brand mb-6">Envoyez-nous un message</h2>
              <form className="space-y-5" onSubmit={handleSubmit}>
                <div className="grid sm:grid-cols-2 gap-4">
                  <Field id="firstname" label="Prénom" required />
                  <Field id="lastname" label="Nom" required />
                </div>
                <Field id="email" label="Email" type="email" required />

                <div>
                  <Label htmlFor="team" className="mb-2 block font-semibold">
                    Équipe qui vous intéresse <span className="text-muted-foreground font-normal">(optionnel)</span>
                  </Label>
                  <Select value={selectedTeam} onValueChange={setSelectedTeam}>
                    <SelectTrigger id="team" className="w-full">
                      <SelectValue placeholder="Sélectionnez une équipe…" />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map(cat => (
                        <div key={cat}>
                          <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">{cat}</div>
                          {teams.filter(t => t.category === cat).map(t => (
                            <SelectItem key={t.id} value={t.name}>{t.name}</SelectItem>
                          ))}
                        </div>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <Field id="subject" label="Sujet" required />
                <div>
                  <Label htmlFor="message" className="mb-2 block font-semibold">Message</Label>
                  <Textarea id="message" name="message" rows={6} required className="resize-none" />
                </div>
                <Button type="submit" disabled={sending} size="lg" className="w-full bg-accent-red text-accent-red-foreground hover:bg-accent-red/90 shadow-card h-12">
                  {sending ? "Envoi…" : <><span>Envoyer le message</span> <Send className="ml-2 h-4 w-4" /></>}
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Infos */}
          <div className="lg:col-span-2 space-y-4">
            {addresses.map((addr, i) => (
              <ContactCard key={i} icon={MapPin} title={i === 0 ? 'Adresse' : `Adresse ${i + 1}`} lines={[addr.name, addr.street, addr.city].filter(Boolean)} />
            ))}
            {siteSettings.contact_email && (
              <ContactCard icon={Mail} title="Email" lines={[siteSettings.contact_email]} />
            )}
            {siteSettings.contact_horaires.length > 0 && (
              <ContactCard icon={Clock} title="Horaires" lines={siteSettings.contact_horaires.map(h => `${h.jour} : ${h.heure}`)} />
            )}
            {siteSettings.contact_siret && (
              <ContactCard icon={Building2} title="SIRET" lines={[siteSettings.contact_siret]} />
            )}
            {bureauMembers.length > 0 && (
              <ContactCard icon={Users} title="Membres du bureau" lines={bureauMembers} />
            )}

            <Card className="border-0 shadow-card bg-gradient-hero text-brand-foreground">
              <CardContent className="p-6">
                <h3 className="font-display text-lg font-bold mb-3">Suivez-nous</h3>
                <div className="flex gap-2">
                  {siteSettings.social_facebook && (
                    <a href={siteSettings.social_facebook} target="_blank" rel="noopener noreferrer" aria-label="Facebook"
                      className="flex h-11 w-11 items-center justify-center rounded-lg bg-brand-foreground/15 transition-smooth hover:bg-accent-red hover:scale-110">
                      <Facebook className="h-5 w-5" />
                    </a>
                  )}
                  {siteSettings.social_instagram && (
                    <a href={siteSettings.social_instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram"
                      className="flex h-11 w-11 items-center justify-center rounded-lg bg-brand-foreground/15 transition-smooth hover:bg-accent-red hover:scale-110">
                      <Instagram className="h-5 w-5" />
                    </a>
                  )}
                  {siteSettings.social_tiktok && (
                    <a href={siteSettings.social_tiktok} target="_blank" rel="noopener noreferrer" aria-label="TikTok"
                      className="flex h-11 w-11 items-center justify-center rounded-lg bg-brand-foreground/15 transition-smooth hover:bg-accent-red hover:scale-110">
                      <TikTokIcon className="h-5 w-5" />
                    </a>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        <div className="max-w-6xl mx-auto mt-12">
          <div className="aspect-21/9 rounded-2xl overflow-hidden shadow-elegant border-0">
            <iframe
              title="Localisation Ibos Volley"
              src="https://www.openstreetmap.org/export/embed.html?bbox=-0.0149%2C43.2239%2C0.0151%2C43.2439&layer=mapnik&marker=43.2339%2C0.0001"
              className="w-full h-full border-0"
              loading="lazy"
            />
          </div>
        </div>
      </section>
    </div>
  );
}

function Field({ id, label, type = "text", required }: { id: string; label: string; type?: string; required?: boolean }) {
  return (
    <div>
      <Label htmlFor={id} className="mb-2 block font-semibold">{label}{required && <span className="text-accent-red ml-1">*</span>}</Label>
      <Input id={id} name={id} type={type} required={required} />
    </div>
  );
}

function ContactCard({ icon: Icon, title, lines }: { icon: typeof Mail; title: string; lines: string[] }) {
  return (
    <Card className="border-0 shadow-card hover:shadow-elegant transition-smooth">
      <CardContent className="p-5 flex gap-4">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-brand/10 text-brand">
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <div className="font-semibold text-brand mb-1">{title}</div>
          {lines.map((l, i) => <div key={i} className="text-sm text-muted-foreground">{l}</div>)}
        </div>
      </CardContent>
    </Card>
  );
}
