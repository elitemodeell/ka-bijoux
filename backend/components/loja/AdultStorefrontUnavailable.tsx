import Link from "next/link";
import { getCategoryBySlug } from "@/lib/catalog";

export default function AdultStorefrontUnavailable({ categoryName }: { categoryName?: string }) {
  const category = getCategoryBySlug("sex-shop");
  return <main className="min-h-screen bg-[#fff7fa] px-4 pb-24 pt-32 md:pt-28">
    <div className="mx-auto max-w-5xl">
      <header className="rounded-[28px] bg-gradient-to-br from-[#43051e] via-[#900b42] to-[#d71566] p-6 text-white sm:p-10">
        <span className="inline-flex rounded-xl border border-[#edc46e]/70 px-3 py-2 text-2xl font-black italic">+18</span>
        <h1 className="mt-4 font-playfair text-3xl font-bold sm:text-4xl">Sex Shop +18</h1>
        <p className="mt-2 text-sm leading-6">Um espaço exclusivo para maiores de 18 anos.</p>
        <p className="mt-4 text-sm font-semibold">Maioridade comprovada</p>
        <nav className="mt-5 flex flex-wrap gap-3" aria-label="Navegação da área +18">
          <Link href="/" className="rounded-full border border-white/60 px-4 py-3 text-sm font-semibold">Voltar para a loja</Link>
          <Link href="/carrinho" className="rounded-full border border-white/60 px-4 py-3 text-sm font-semibold">Meu carrinho</Link>
        </nav>
      </header>
      <section className="mt-6 rounded-3xl border border-pink-100 bg-white p-5 sm:p-7" aria-labelledby="adult-categories-title">
        <h2 id="adult-categories-title" className="text-xl font-bold text-[#59082d]">{categoryName ?? "Categorias"}</h2>
        <nav className="mt-4 flex flex-wrap gap-2" aria-label="Categorias Sex Shop +18">
          <Link href="/categoria/sex-shop" className="rounded-full border border-pink-200 px-4 py-3 text-sm font-semibold text-[#900b42]">Todas</Link>
          {category?.subcategories?.map(sub => <Link key={sub.slug} href={`/categoria/sex-shop/${sub.pathSlug}`} className="rounded-full border border-pink-200 px-4 py-3 text-sm text-[#900b42]">{sub.name}</Link>)}
        </nav>
      </section>
      <section className="mt-6 rounded-3xl border border-pink-100 bg-white px-6 py-10 text-center" aria-live="polite">
        <h2 className="font-playfair text-2xl font-bold text-[#59082d]">Estamos preparando esta seleção</h2>
        <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-gray-600">Sua maioridade foi confirmada. Os produtos desta área ainda não estão disponíveis para compra.</p>
        <Link href="/produtos" className="mt-6 inline-flex min-h-12 items-center rounded-full bg-[#900b42] px-6 py-3 text-sm font-bold text-white">Explorar a loja</Link>
      </section>
    </div>
  </main>;
}
