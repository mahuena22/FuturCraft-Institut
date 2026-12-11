-- New filière: Cybersécurité (6 mois, 40 000 FCFA frais d'inscription, 300 000 FCFA formation)
INSERT INTO formations (
  slug, title, category, short_description, full_description, duration, duration_months,
  level, price, registration_fee, installments_count, campus, mode, is_popular, is_active,
  competencies, tools, modules, jobs, image_url
) VALUES (
  'cybersecurite',
  'Cybersécurité',
  'Infrastructure & Réseau',
  'Protégez les systèmes, les réseaux et les données contre les menaces numériques.',
  'Formation pratique en cybersécurité : fondamentaux des réseaux, sécurité des systèmes, gestion des identités, analyse de vulnérabilités et réponse aux incidents. Vous travaillez sur des cas réels et repartez avec un portfolio de projets de sécurité.',
  '6 mois', 6,
  'Débutant à Avancé (BAC ou équivalent)',
  300000, 40000, 4,
  'Godomey (Cotonou)', 'Présentiel & Hybride', true, true,
  '["Sécurité des réseaux","Gestion des identités et accès","Analyse de vulnérabilités","Réponse à incident","Bonnes pratiques de sécurité"]',
  '["Wireshark","Nmap","Kali Linux","Burp Suite","Active Directory"]',
  '[{"moduleNumber":"Module 01","title":"Fondamentaux des réseaux","description":"TCP/IP, subnetting, protocoles et outils d’analyse.","duration":"5 semaines"},{"moduleNumber":"Module 02","title":"Sécurité des systèmes","description":"Durcissement, gestion des comptes et des droits.","duration":"5 semaines"},{"moduleNumber":"Module 03","title":"Analyse de vulnérabilités","description":"Cartographie, scans et interprétation des résultats.","duration":"6 semaines"},{"moduleNumber":"Module 04","title":"Réponse à incident","description":"Détection, journalisation et remédiation.","duration":"6 semaines"}]',
  '["Analyste SOC junior","Technicien sécurité réseau","Administrateur systèmes sécurisés","Consultant junior en cybersécurité"]',
  '/images/formations/cybersecurite.jpg'
)
ON CONFLICT (slug) DO NOTHING;
