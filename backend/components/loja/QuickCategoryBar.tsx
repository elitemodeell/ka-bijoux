import Image from "next/image";
import Link from "next/link";
import { HOME_QUICK_CATEGORIES } from "@/lib/home-content";

type CategoryIconName = (typeof HOME_QUICK_CATEGORIES)[number]["icon"];
const artwork: Partial<Record<CategoryIconName, string>> = {
  sparkles: "01-novidades.webp", tag: "02-promocoes.webp", new: "03-lancamentos.webp",
  diamond: "04-bijuterias.webp", phone: "05-capinhas.webp", grid: "06-categorias.webp",
};

export default function QuickCategoryBar() {
  return (
    <nav
      aria-label="Categorias rápidas"
      className="mx-2 my-3 rounded-[20px] border border-[#efd0dd] bg-white px-1 py-3 shadow-[0_5px_15px_rgba(219,39,119,0.15)] sm:mx-auto sm:my-5 sm:max-w-5xl sm:rounded-[28px] sm:px-3 sm:py-4"
    >
      <div className="mx-auto max-w-5xl">
        <div className="grid grid-cols-6 divide-x divide-pink-200/80">
            {HOME_QUICK_CATEGORIES.map((item) => {
              const adult = item.icon === "grid";
              const category = adult ? {
                ...item,
                label: "Sex Shop",
                description: "Acesso protegido para maiores de 18 anos.",
                href: "/categoria/sex-shop",
              } : item;
              return (
              <Link
                key={category.href}
                href={category.href}
                prefetch={adult ? false : undefined}
                aria-label={`Abrir ${category.label}: ${category.description}`}
                className="group flex min-w-0 flex-col items-center justify-center gap-1 px-0.5 text-[#21181d] transition-transform duration-150 active:scale-95 motion-reduce:transition-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-pink-600"
              >
                {adult ? (
                  <span aria-hidden="true" className="flex min-h-0 w-full max-w-[48px] flex-1 flex-col items-center justify-center gap-0.5 rounded-[13px] border-2 border-[#ff237e] bg-[radial-gradient(ellipse_at_25%_15%,#8b173f_0%,transparent_55%),linear-gradient(135deg,#480c27_0%,#650725_48%,#b91762_100%)] shadow-[inset_0_0_5px_rgba(255,103,166,0.45),0_2px_6px_rgba(219,39,119,0.4)] sm:max-w-[80px] sm:gap-1 sm:rounded-[22px]">
                    <span className="font-sans text-[24px] font-extrabold italic leading-none tracking-tighter text-white sm:text-[40px]">+18</span>
                    <svg className="h-1.5 w-8 sm:h-2.5 sm:w-14" viewBox="0 0 64 12" fill="none"><path d="M2 10C17 1 29 1 43 6C51 9 57 10 62 6" stroke="#edc46e" strokeWidth="1.8" strokeLinecap="round" /></svg>
                    <span data-shortcut-label className="whitespace-nowrap text-[8px] font-semibold leading-tight text-white min-[375px]:text-[9px] sm:text-sm">Sex Shop</span>
                  </span>
                ) : (
                  <Image src={`/images/shortcuts-3d/${artwork[category.icon]}`} alt="" width={256} height={256} unoptimized className="aspect-square w-full max-w-[48px] object-contain sm:max-w-[80px]" />
                )}
                {!adult && <span className="min-w-0 max-w-full text-center text-[8px] font-medium leading-tight text-[#21181d] min-[375px]:text-[9px] min-[430px]:text-[10px] sm:text-sm">
                  {category.label === "Ver categorias" ? "Categorias" : category.label}
                </span>}
              </Link>
              );
            })}
        </div>
      </div>
    </nav>
  );
}
