export type Team = {
  id: string;
  name: string;
  category: string;
  coach: string;
  location: string;
  days: string;
  hours: string;
  description: string;
};

export const teamCategories = [
  "Seniors",
  "Juniors",
  "Cadets",
  "Minimes",
  "Loisirs",
  "Féminines",
  "Masculines",
] as const;

export const teams: Team[] = [
  { id: "sm1", name: "Seniors Masculins 1", category: "Seniors", coach: "Julien Marchand", location: "Gymnase Municipal", days: "Mardi & Jeudi", hours: "20h00 — 22h00", description: "Équipe phare engagée en Régionale 1, vise la montée cette saison." },
  { id: "sf1", name: "Seniors Féminines 1", category: "Seniors", coach: "Camille Roussel", location: "Gymnase Municipal", days: "Lundi & Mercredi", hours: "20h00 — 22h00", description: "Groupe ambitieux disputant le championnat Pré-Nationale Féminine." },
  { id: "j1", name: "Juniors Garçons", category: "Juniors", coach: "Théo Bernard", location: "Gymnase Municipal", days: "Mardi & Vendredi", hours: "18h30 — 20h30", description: "Catégorie U20 : préparation au haut niveau et intégration en équipe Senior." },
  { id: "jf1", name: "Juniors Filles", category: "Juniors", coach: "Léa Dupont", location: "Gymnase Annexe", days: "Lundi & Jeudi", hours: "18h30 — 20h30", description: "Groupe U20 féminin, performance et plaisir au programme." },
  { id: "c1", name: "Cadets Garçons", category: "Cadets", coach: "Marc Lefèvre", location: "Gymnase Annexe", days: "Mercredi & Vendredi", hours: "17h00 — 19h00", description: "U17 : technique individuelle et compétitions départementales." },
  { id: "cf1", name: "Cadettes", category: "Cadets", coach: "Sarah Petit", location: "Gymnase Municipal", days: "Mardi & Jeudi", hours: "17h00 — 19h00", description: "U17 féminin engagé en championnat régional." },
  { id: "m1", name: "Minimes Mixtes", category: "Minimes", coach: "Antoine Moreau", location: "Gymnase Annexe", days: "Mercredi", hours: "14h00 — 16h00", description: "U15 mixte, apprentissage des fondamentaux et initiation au jeu collectif." },
  { id: "l1", name: "Loisirs Adultes", category: "Loisirs", coach: "Pierre Lambert", location: "Gymnase Municipal", days: "Vendredi", hours: "20h00 — 22h00", description: "Volley plaisir, sans compétition, ouvert à tous les niveaux dès 18 ans." },
  { id: "f1", name: "Section Féminines Loisirs", category: "Féminines", coach: "Emma Garcia", location: "Gymnase Annexe", days: "Jeudi", hours: "20h00 — 22h00", description: "Une section 100 % féminine pour pratiquer dans une ambiance chaleureuse." },
  { id: "ma1", name: "Masculins Loisirs", category: "Masculines", coach: "David Robin", location: "Gymnase Municipal", days: "Mercredi", hours: "20h30 — 22h30", description: "Volley masculin loisir, axé convivialité et matchs amicaux." },
];

export const news = [
  { id: 1, title: "Victoire éclatante des Seniors M1", date: "12 avril 2025", excerpt: "Les Seniors masculins s'imposent 3-0 face à Tarbes Volley dans un derby spectaculaire.", image: "team" },
  { id: 2, title: "Stage de printemps : inscriptions ouvertes", date: "5 avril 2025", excerpt: "Stage technique du 21 au 25 avril ouvert aux U13 — U17. Encadrement par les coachs du club.", image: "training" },
  { id: 3, title: "Les Cadettes en finale régionale", date: "29 mars 2025", excerpt: "Magnifique parcours de nos Cadettes qui se hissent en finale régionale ce week-end.", image: "ball" },
  { id: 4, title: "Nouveau partenariat équipementier", date: "15 mars 2025", excerpt: "Le club s'associe à Mikasa Sport pour les 3 prochaines saisons. Nouveaux maillots dévoilés !", image: "team" },
];

export const highlights = [
  { id: 1, tag: "Prochain match", title: "Odos VC vs Pau Volley", subtitle: "Samedi 26 avril — 19h00 — Gymnase Municipal", color: "red" },
  { id: 2, tag: "Tournoi", title: "Tournoi de printemps U15", subtitle: "Dimanche 4 mai — Inscriptions ouvertes jusqu'au 28 avril", color: "blue" },
  { id: 3, tag: "Inscriptions", title: "Saison 2025-2026", subtitle: "Pré-inscriptions en ligne dès le 15 mai", color: "blue" },
  { id: 4, tag: "Résultats", title: "Seniors F1 : 3-1 vs Bayonne", subtitle: "Une victoire qui place l'équipe en 3e position", color: "red" },
];

export const partners = [
  { name: "Mikasa Sport", description: "Équipementier officiel du club depuis 2025", url: "https://mikasasports.com" },
  { name: "Mairie d'Odos", description: "Partenaire institutionnel et soutien historique", url: "#" },
  { name: "Crédit Mutuel", description: "Partenaire financier majeur du club", url: "#" },
  { name: "Intersport Tarbes", description: "Fournisseur officiel d'équipement", url: "#" },
  { name: "Pyrénées Auto", description: "Sponsor des déplacements de l'équipe première", url: "#" },
  { name: "Boulangerie Lafont", description: "Partenaire des goûters jeunes", url: "#" },
];

export const products = [
  { id: 1, name: "Maillot domicile 2025", price: "49 €", description: "Maillot officiel équipe première, technologie respirante." },
  { id: 2, name: "Maillot extérieur", price: "49 €", description: "Version blanche du maillot officiel du club." },
  { id: 3, name: "Short officiel", price: "29 €", description: "Short de match assorti aux maillots du club." },
  { id: 4, name: "Sweat à capuche", price: "55 €", description: "Sweat club brodé, coupe unisexe, coton doux." },
  { id: 5, name: "Veste survêtement", price: "65 €", description: "Veste zippée pour l'échauffement et le quotidien." },
  { id: 6, name: "Sac de sport club", price: "35 €", description: "Sac 50L aux couleurs du club, compartiment chaussures." },
  { id: 7, name: "Casquette brodée", price: "18 €", description: "Casquette ajustable avec logo brodé." },
  { id: 8, name: "Gourde inox", price: "15 €", description: "Gourde 750ml isotherme aux couleurs du club." },
];
