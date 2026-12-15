import type { AdminPermission } from "@/lib/admin-permissions";
import type { AdminIconName } from "./AdminIcon";

export const adminNavigation: { label: string; description: string; href: string; icon: AdminIconName; permission: AdminPermission; bottom?: boolean }[] = [
  { label: "Início", description: "Visão geral da operação", href: "/admin/dashboard", icon: "home", permission: "dashboard.view", bottom: true },
  { label: "Pedidos", description: "Acompanhe cada etapa da venda", href: "/admin/pedidos", icon: "orders", permission: "orders.view", bottom: true },
  { label: "Clientes", description: "Histórico e atendimento", href: "/admin/clientes", icon: "customers", permission: "customers.view", bottom: true },
  { label: "Estoque", description: "Disponibilidade dos produtos", href: "/admin/estoque", icon: "inventory", permission: "inventory.view", bottom: true },
  { label: "Produtos", description: "Consulte o catálogo da loja", href: "/admin/produtos", icon: "product", permission: "products.view" },
  { label: "Notificações", description: "Sua central de atualizações", href: "/admin/notificacoes", icon: "bell", permission: "notifications.view" },
  { label: "Relatórios", description: "Indicadores comerciais", href: "/admin/relatorios", icon: "chart", permission: "reports.view" },
  { label: "Curadoria da vitrine", description: "Organização da vitrine", href: "/admin/curadoria", icon: "image", permission: "catalog.manage" },
  { label: "Produtos Bling", description: "Catálogo integrado", href: "/admin/produtos/bling", icon: "inventory", permission: "products.manage" },
  { label: "Revisão Sex Shop +18", description: "Conferência privada e aprovação para web", href: "/admin/produtos/revisao-18", icon: "shield", permission: "products.manage" },
  { label: "Categorias", description: "Organização do catálogo", href: "/admin/categorias", icon: "product", permission: "catalog.manage" },
  { label: "Stories", description: "Conteúdo da loja", href: "/admin/stories", icon: "image", permission: "catalog.manage" },
  { label: "Avaliações", description: "Opiniões dos clientes", href: "/admin/avaliacoes", icon: "check", permission: "catalog.manage" },
  { label: "Distribuição Play", description: "Distribuição do aplicativo", href: "/admin/distribuicao-play", icon: "shield", permission: "settings.manage" },
  { label: "Equipe e Permissões", description: "Gestão de acessos", href: "/admin/equipe", icon: "customers", permission: "team.manage" },
  { label: "Notificações por e-mail", description: "Destinatários comerciais", href: "/admin/configuracoes/notificacoes", icon: "bell", permission: "notifications.manage" },
  { label: "Configurações", description: "Preferências da loja", href: "/admin/configuracoes", icon: "settings", permission: "settings.manage" },
];
