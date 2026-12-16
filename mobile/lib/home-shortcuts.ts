import type { HomeQuickCategory } from "../types/home";

// The native +18 entry only opens the existing information/status screen.
// Android keeps the shortcuts approved by its distribution endpoint.
export function homeShortcuts(categories: HomeQuickCategory[], platform: string): HomeQuickCategory[] {
  return categories.map(category => platform === "ios" && category.icon === "grid" ? {
    ...category,
    label: "Sex Shop",
    description: "Consultar as regras de acesso e a verificação de maioridade.",
    icon: "adult",
    href: "/sex-shop",
  } : category);
}
