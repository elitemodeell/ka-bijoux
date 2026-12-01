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
            {HOME_QUICK_CATEGORIES.map((category) => (
              <Link
                key={category.href}
                href={category.href}
                aria-label={`Abrir ${category.label}: ${category.description}`}
                className="group flex min-w-0 flex-col items-center justify-center gap-1 px-0.5 text-[#21181d] transition-transform duration-150 active:scale-95 motion-reduce:transition-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-pink-600"
              >
                <Image src={`/images/shortcuts-3d/${artwork[category.icon]}`} alt="" width={256} height={256} unoptimized className="aspect-square w-full max-w-[48px] object-contain sm:max-w-[80px]" />
                <span className="min-w-0 max-w-full text-center text-[8px] font-medium leading-tight text-[#21181d] min-[375px]:text-[9px] min-[430px]:text-[10px] sm:text-sm">
                  {category.label === "Ver categorias" ? "Categorias" : category.label}
                </span>
              </Link>
            ))}
        </div>
      </div>
    </nav>
  );
}
