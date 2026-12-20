import type { HomeQuickCategory } from "../types/home";

// Native entry; the server independently enforces each channel's permissions.
export function homeShortcuts(categories: HomeQuickCategory[], platform: string): HomeQuickCategory[] {
  return categories.map(category => (platform === 'ios' || platform === 'android') && category.icon === "grid" ? {
    ...category,
    label: "Sex Shop",
    description: "Consultar as regras de acesso e a verificação de maioridade.",
    icon: "adult",
    href: "/sex-shop",
  } : category);
}
