const french = new Map(
  Object.entries({
    arts: "Arts",
    sports: "Sports",
    music: "Musique",
    stem: "STIM et robotique",
    dance: "Danse",
    outdoors: "Plein air",
    "academic-tutoring": "Soutien scolaire",
    "language-learning": "Langues",
    "early-learning": "Éveil",
    "performing-arts": "Arts de la scène",
    "life-skills": "Compétences de la vie quotidienne",
    "social-development": "Apprentissage socioémotionnel",
    camps: "Camps de vacances",
    "after-school": "Garde après l’école",
    "chess-strategy": "Échecs et stratégie",
  }),
);
export function categoryLabel(
  category: { slug: string; name_en: string; name_zh: string },
  locale: string,
) {
  if (locale === "fr") return french.get(category.slug) ?? category.name_en;
  return locale === "zh"
    ? category.name_zh || category.name_en
    : category.name_en;
}
