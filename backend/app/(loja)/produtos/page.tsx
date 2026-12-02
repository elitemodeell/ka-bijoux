import type { Metadata } from "next";
import ProductListingPage from "@/components/loja/ProductListingPage";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Produtos",
  description: "Vitrine completa da KA Bijoux com filtros simples por categoria, promocoes e novidades.",
};

export default async function ProdutosPage(
  props: {
    searchParams?: Promise<Record<string, string | string[] | undefined>>;
  }
) {
  const searchParams = await props.searchParams;
  const christmas = String(searchParams?.q ?? '').trim().toLowerCase() === 'natal';
  return (
    <ProductListingPage
      title={christmas ? "Especial de Natal" : "Produtos KA Bijoux"}
      description={christmas ? "Decoração e acessórios natalinos com imagem conferida e estoque disponível." : "Veja os produtos da loja, escolha uma categoria e navegue por promoções e novidades."}
      basePath="/produtos"
      searchParams={searchParams}
      catalogLine="normal"
    />
  );
}
