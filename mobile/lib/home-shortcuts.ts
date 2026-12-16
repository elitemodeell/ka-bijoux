import type { HomeQuickCategory } from "../types/home";

// The native +18 entry only opens the existing information/status screen.
// Both channels verify age; each backend endpoint selects its own eligible items.
export function homeShortcuts(categories: HomeQuickCategory[], platform: string): HomeQuickCategory[] {
  return categories.map(category => (platform === 'ios' || platform === 'android') && category.icon === "grid" ? {
    ...category,
    label: platform === "ios" ? "Sex Shop" : "Cuidados íntimos",
    description: "Consultar as regras de acesso e a verificação de maioridade.",
    icon: "adult",
    href: "/sex-shop",
  } : category);
}
