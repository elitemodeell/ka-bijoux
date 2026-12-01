import Link from "next/link";
import Image from "next/image";

type Props = {
  title: string;
  subtitle: string;
  href: string;
  image?: string | null;
  cta?: string;
  tone?: "rose" | "wine";
};

export default function MarketplaceCampaignCard({ title, subtitle, href, image, cta = "Explorar seleção", tone = "rose" }: Props) {
  return (
    <Link href={href} className={`group relative block min-h-[220px] overflow-hidden rounded-2xl border text-white shadow-[0_10px_28px_rgba(105,36,62,0.16)] transition-transform duration-200 hover:-translate-y-0.5 ${tone === "wine" ? "border-[#5f1734]/20 bg-gradient-to-br from-[#6f1739] via-[#9b2457] to-[#d64c80]" : "border-pink-200 bg-gradient-to-br from-[#e84d83] via-[#f06494] to-[#f7a1bd]"}`}>
      {image ? <Image src={image} alt="" fill sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw" className="object-cover opacity-35 transition-transform duration-500 group-hover:scale-[1.03]" /> : null}
      <span className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-white/5" aria-hidden="true" />
      <span className="relative flex min-h-[220px] flex-col justify-end p-4 sm:p-5">
        <span className="text-[10px] font-black uppercase tracking-[0.18em] text-white/80">Seleção KA Bijoux</span>
        <strong className="mt-1.5 font-playfair text-2xl leading-tight sm:text-[28px]">{title}</strong>
        <span className="mt-2 text-xs leading-relaxed text-white/90 sm:text-sm">{subtitle}</span>
        <span className="mt-4 inline-flex w-fit items-center rounded-full bg-white px-3 py-2 text-xs font-black text-[#9b2457] shadow-sm">{cta} <span className="ml-1" aria-hidden="true">→</span></span>
      </span>
    </Link>
  );
}
