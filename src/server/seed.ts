import { getDb } from './db'

export async function seedDatabase(): Promise<void> {
  const db = getDb()

  const [[{ offrCount }]] = await db.execute('SELECT COUNT(*) as offrCount FROM offres_partenariat') as any
  if (Number(offrCount) === 0) {
    const offres: [string, string, number, boolean, number][] = [
      ['Panneau à la saison', 'Votre panneau publicitaire affiché dans le gymnase pendant toute la saison, visible lors de tous les matchs et entraînements.', 400, false, 1],
      ['Flocage maillots équipe sénior', "Votre logo flocé sur les maillots de l'équipe première sénior, pour une visibilité maximale lors des matchs officiels.", 500, false, 2],
      ['Flocage maillots équipe jeune', 'Votre logo sur les maillots des équipes jeunes, pour associer votre image au sport pour tous et à la jeunesse du club.', 350, false, 3],
      ['Panneau + flocage (offre complète)', 'Combinaison panneau au gymnase et flocage maillots : visibilité maximale au meilleur tarif. Notre offre la plus complète.', 800, true, 4],
    ]
    for (const [name, description, price, highlighted, sort_order] of offres) {
      await db.execute('INSERT INTO offres_partenariat (name,description,price,highlighted,sort_order) VALUES (?,?,?,?,?)', [name, description, price, highlighted ? 1 : 0, sort_order])
    }
  }

  const [[{ count }]] = await db.execute('SELECT COUNT(*) as count FROM equipes') as any
  if (Number(count) > 0) return

  const equipes = [
    ['Seniors Masculins 1','Seniors','Julien Marchand','Gymnase Municipal','Mardi & Jeudi','20h00 — 22h00','Équipe phare engagée en Régionale 1, vise la montée cette saison.'],
    ['Seniors Féminines 1','Seniors','Camille Roussel','Gymnase Municipal','Lundi & Mercredi','20h00 — 22h00','Groupe ambitieux disputant le championnat Pré-Nationale Féminine.'],
    ['Juniors Garçons','Juniors','Théo Bernard','Gymnase Municipal','Mardi & Vendredi','18h30 — 20h30','Catégorie U20 : préparation au haut niveau et intégration en équipe Senior.'],
    ['Juniors Filles','Juniors','Léa Dupont','Gymnase Annexe','Lundi & Jeudi','18h30 — 20h30','Groupe U20 féminin, performance et plaisir au programme.'],
    ['Cadets Garçons','Cadets','Marc Lefèvre','Gymnase Annexe','Mercredi & Vendredi','17h00 — 19h00','U17 : technique individuelle et compétitions départementales.'],
    ['Cadettes','Cadets','Sarah Petit','Gymnase Municipal','Mardi & Jeudi','17h00 — 19h00','U17 féminin engagé en championnat régional.'],
    ['Minimes Mixtes','Minimes','Antoine Moreau','Gymnase Annexe','Mercredi','14h00 — 16h00','U15 mixte, apprentissage des fondamentaux et initiation au jeu collectif.'],
    ['Loisirs Adultes','Loisirs','Pierre Lambert','Gymnase Municipal','Vendredi','20h00 — 22h00','Volley plaisir, sans compétition, ouvert à tous les niveaux dès 18 ans.'],
    ['Section Féminines Loisirs','Féminines','Emma Garcia','Gymnase Annexe','Jeudi','20h00 — 22h00','Une section 100 % féminine pour pratiquer dans une ambiance chaleureuse.'],
    ['Masculins Loisirs','Masculines','David Robin','Gymnase Municipal','Mercredi','20h30 — 22h30','Volley masculin loisir, axé convivialité et matchs amicaux.'],
  ]
  for (const e of equipes) {
    await db.execute('INSERT INTO equipes (name,category,coach,location,days,hours,description) VALUES (?,?,?,?,?,?,?)', e)
  }

  const actualites = [
    ['Victoire éclatante des Seniors M1','2025-04-12','Les Seniors masculins s\'imposent 3-0 face à Tarbes Volley dans un derby spectaculaire.','team'],
    ['Stage de printemps : inscriptions ouvertes','2025-04-05','Stage technique du 21 au 25 avril ouvert aux U13 — U17. Encadrement par les coachs du club.','training'],
    ['Les Cadettes en finale régionale','2025-03-29','Magnifique parcours de nos Cadettes qui se hissent en finale régionale ce week-end.','ball'],
    ['Nouveau partenariat équipementier','2025-03-15','Le club s\'associe à Mikasa Sport pour les 3 prochaines saisons. Nouveaux maillots dévoilés !','team'],
  ]
  for (const a of actualites) {
    await db.execute('INSERT INTO actualites (title,date,excerpt,image_type) VALUES (?,?,?,?)', a)
  }

  const alune = [
    ['Prochain match','Ibos Volley vs Pau Volley','Samedi 26 avril — 19h00 — Gymnase Municipal','red'],
    ['Tournoi','Tournoi de printemps U15','Dimanche 4 mai — Inscriptions ouvertes jusqu\'au 28 avril','blue'],
    ['Inscriptions','Saison 2025-2026','Pré-inscriptions en ligne dès le 15 mai','blue'],
    ['Résultats','Seniors F1 : 3-1 vs Bayonne','Une victoire qui place l\'équipe en 3e position','red'],
  ]
  for (const h of alune) {
    await db.execute('INSERT INTO a_la_une (tag,title,subtitle,color) VALUES (?,?,?,?)', h)
  }

  const partenaires = [
    ['Mikasa Sport','Équipementier officiel du club depuis 2025','https://mikasasports.com'],
    ['Mairie d\'Odos','Partenaire institutionnel et soutien historique','#'],
    ['Crédit Mutuel','Partenaire financier majeur du club','#'],
    ['Intersport Tarbes','Fournisseur officiel d\'équipement','#'],
    ['Pyrénées Auto','Sponsor des déplacements de l\'équipe première','#'],
    ['Boulangerie Lafont','Partenaire des goûters jeunes','#'],
  ]
  for (const p of partenaires) {
    await db.execute('INSERT INTO partenaires (name,description,url) VALUES (?,?,?)', p)
  }

  const produits = [
    ['Maillot domicile 2025', 49.00, 'Maillot officiel équipe première, technologie respirante.'],
    ['Maillot extérieur', 49.00, 'Version blanche du maillot officiel du club.'],
    ['Short officiel', 29.00, 'Short de match assorti aux maillots du club.'],
    ['Sweat à capuche', 55.00, 'Sweat club brodé, coupe unisexe, coton doux.'],
    ['Veste survêtement', 65.00, 'Veste zippée pour l\'échauffement et le quotidien.'],
    ['Sac de sport club', 35.00, 'Sac 50L aux couleurs du club, compartiment chaussures.'],
    ['Casquette brodée', 18.00, 'Casquette ajustable avec logo brodé.'],
    ['Gourde inox', 15.00, 'Gourde 750ml isotherme aux couleurs du club.'],
  ]
  for (const p of produits) {
    await db.execute('INSERT INTO produits (name,price,description) VALUES (?,?,?)', p)
  }

  console.log('[seed] Database seeded')
}
