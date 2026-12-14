"use client";

import { memo, useMemo, useState } from "react";
import type { MouseEvent } from "react";
import Link from "next/link";
import { addCartItem } from "@/lib/client-cart";
import { getDiscountPercentage, getInstallmentInfo, getValidPromotionalPrice } from "@/lib/store-rules";
import ProductFavoriteButton from "@/components/loja/ProductFavoriteButton";
import { formatCatalogDisplayTitle } from "@shared/product-display-title";
import { catalogCardFacts, catalogPriceParts } from "@shared/product-presentation";

const fmt = (v: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v);
import ProductVariantImage from "@/components/loja/ProductVariantImage";

type ProductMedia = { url: string; alt?: string | null };

interface Product {
  id: string;
  name: string;
  brand?: string | null;
  cardMetrics?: { rating: number; reviewCount: number; sold: number };
  description?: string | null;
  price: number | string;
  promotionalPrice?: number | string | null;
  promo?: number | string | null;
  discount?: number | string | null;
  discountPercentage?: number | string | null;
  badge?: string | null;
  image?: string | null;
  images?: ProductMedia[];
  slug?: string;
  stock?: number;
  purchaseReviewRequired?: boolean;
  requiresOptionSelection?: boolean;
  sku?: string | null;
  variations?: readonly unknown[];
  category?: { name: string; slug?: string } | null;
  subcategory?: { name: string; slug?: string } | null;
}

interface Props {
  product: Product;
  revealDelay?: number;
  priority?: boolean;
  badgeSeal?: boolean;
  compact?: boolean;
  imageAspectRatio?: number;
}

function ProductCard({ product, priority = false, badgeSeal = false, compact = false, imageAspectRatio }: Props) {
  const [imgError, setImgError] = useState(false);
  const [cartAdded, setCartAdded] = useState(false);
  const normalized = useMemo(() => normalizeProduct(product), [product]);
  const { name, price, promo, badge, image } = normalized;
  const displayName = formatCatalogDisplayTitle(name);
  const discount = getDiscountPercentage({
    originalPrice: price,
    currentPrice: promo,
  });
  const installment = getInstallmentInfo(promo ?? price);
  const priceParts = catalogPriceParts(promo ?? price);
  const facts = catalogCardFacts(name, product.brand);

  function openQuickShop() {
    window.dispatchEvent(new CustomEvent("ka:quick-shop", { detail: normalized }));
  }

  function handleAddToCart(event?: MouseEvent<HTMLButtonElement>) {
    event?.stopPropagation();
    if (normalized.purchaseReviewRequired) return;
    if (normalized.requiresOptionSelection || normalized.variations?.length) {
      openQuickShop();
      return;
    }
    addCartItem(normalized, 1);
    setCartAdded(true);
    window.setTimeout(() => setCartAdded(false), 1500);
  }

  function rememberListingPosition(event: MouseEvent<HTMLAnchorElement>) {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }

    const { pathname, search } = window.location;
    if (pathname !== "/produtos" && !pathname.startsWith("/categoria/")) return;

    window.sessionStorage.setItem(
      `ka-bijoux:list-scroll:${pathname}${search}`,
      JSON.stringify({ y: window.scrollY, savedAt: Date.now() })
    );
    window.history.scrollRestoration = "manual";
  }

  return (
    <div
      data-product-id={product.id}
      className={`ka-product-card group flex w-full min-w-0 flex-col overflow-hidden rounded-2xl border border-zinc-200/70 bg-white shadow-[0_2px_8px_rgba(24,24,27,0.04)] transition-shadow duration-150 hover:shadow-md ${compact ? "ka-home-product-card" : ""}`}
    >
      {/* Image area */}
      <div data-product-image className="relative w-full overflow-hidden bg-white">
        {normalized.slug ? (
          <Link
            href={`/produto/${normalized.slug}`}
            prefetch={false}
            onClick={rememberListingPosition}
            className="block w-full"
            style={imageAspectRatio ? { aspectRatio: imageAspectRatio } : undefined}
            aria-label={`Ver detalhes de ${displayName}`}
          >
            {image && !imgError ? (
              <ProductVariantImage
                src={image}
                alt={displayName}
                productName={name}
                sku={normalized.sku}
                frameClassName={imageAspectRatio ? "h-full w-full" : "w-full"}
                imageClassName={imageAspectRatio ? "block h-full w-full object-contain" : "block h-auto w-full object-contain"}
                onError={() => setImgError(true)}
                sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
                priority={priority}
              />
            ) : (
              <ProductImageFallback />
            )}
          </Link>
        ) : (
          <button
            type="button"
            onClick={openQuickShop}
            className="block w-full"
            style={imageAspectRatio ? { aspectRatio: imageAspectRatio } : undefined}
            aria-label={`Ver detalhes de ${displayName}`}
          >
            {image && !imgError ? (
              <ProductVariantImage
                src={image}
                alt={displayName}
                productName={name}
                sku={normalized.sku}
                frameClassName={imageAspectRatio ? "h-full w-full" : "w-full"}
                imageClassName={imageAspectRatio ? "block h-full w-full object-contain" : "block h-auto w-full object-contain"}
                onError={() => setImgError(true)}
                sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
                priority={priority}
              />
            ) : (
              <ProductImageFallback />
            )}
          </button>
        )}

        {/* Badge */}
        {badgeSeal ? (
          discount ? (
            <div className="pointer-events-none absolute left-2 top-2 z-20 flex h-[50px] w-[50px] flex-col items-center justify-center rounded-full bg-gradient-to-br from-rose-600 to-pink-500 text-center shadow-[0_4px_12px_rgba(225,29,72,0.40)] ring-2 ring-white/50">
              <span className="block text-[7px] font-black uppercase leading-none text-rose-100">−</span>
              <span className="block text-[17px] font-black leading-none text-white">{discount}%</span>
              <span className="block text-[6px] font-black uppercase leading-none text-rose-100">off</span>
            </div>
          ) : badge ? (
            <div className="pointer-events-none absolute left-0 top-2.5 z-20">
              <span className="block rounded-r-lg bg-gradient-to-r from-rose-600 to-pink-500 px-2 py-[4px] text-[9px] font-black uppercase leading-none tracking-wide text-white shadow-[0_3px_8px_rgba(225,29,72,0.35)]">
                {badge}
              </span>
            </div>
          ) : null
        ) : (
          <div className="absolute left-2 top-2 flex flex-col gap-1">
            {badge && (
              <span className="rounded-full bg-pink-500 px-2 py-0.5 text-[10px] font-semibold text-white shadow-sm">
                {badge}
              </span>
            )}
            {discount && (
              <span
                data-product-discount={discount}
                className="rounded-full bg-gradient-to-r from-pink-700 to-pink-500 px-2 py-0.5 text-[10px] font-semibold text-white"
              >
                -{discount}%
              </span>
            )}
          </div>
        )}

        {product.id ? <ProductFavoriteButton productId={product.id} productName={displayName} /> : null}
        <button
          type="button"
          onClick={handleAddToCart}
          disabled={normalized.purchaseReviewRequired}
          className={`absolute bottom-2 right-2 z-10 flex h-11 w-11 items-center justify-center rounded-full border-2 border-white bg-[#FF4D6D] text-white shadow-sm transition-transform active:scale-95 hover:bg-[#e83e5d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF4D6D] disabled:opacity-50 ${cartAdded ? "ring-2 ring-pink-200" : ""}`}
          aria-label={normalized.purchaseReviewRequired ? "Produto em revisão" : `Adicionar ${displayName} ao carrinho`}
        >
          {cartAdded ? <CheckIcon /> : <CartIcon />}
        </button>
      </div>

      {/* Info area */}
      <div className={`flex flex-1 flex-col ${compact ? "p-2 sm:p-2.5" : "p-2.5"}`}>
        {normalized.purchaseReviewRequired && <p className="mb-1 text-xs font-semibold text-pink-800">Em revisão</p>}
        {product.slug ? (
          <Link
            href={`/produto/${product.slug}`}
            prefetch={false}
            onClick={rememberListingPosition}
            className="text-left"
          >
            <h3 className={`${compact ? "min-h-8 line-clamp-2 text-[12px] leading-4 sm:text-[13px]" : "min-h-9 line-clamp-2 text-[13px] leading-[18px]"} font-bold text-gray-900 transition-colors hover:text-pink-600`}>
              {displayName}
            </h3>
          </Link>
        ) : (
          <button type="button" onClick={openQuickShop} className="text-left">
            <h3 className={`${compact ? "min-h-8 line-clamp-2 text-[12px] leading-4 sm:text-[13px]" : "min-h-9 line-clamp-2 text-[13px] leading-[18px]"} font-bold text-gray-900 transition-colors hover:text-pink-600`}>
              {displayName}
            </h3>
          </button>
        )}

        {facts ? <p className="mt-1 line-clamp-1 text-[11px] leading-4 text-zinc-600">{facts}</p> : null}
        {product.cardMetrics && product.cardMetrics.reviewCount > 0 ? <p className="mt-1 flex items-center gap-1 text-[11px] text-zinc-600"><svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="#b77900"><path d="m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z" /></svg>{product.cardMetrics.rating.toFixed(1)} ({product.cardMetrics.reviewCount})</p> : product.cardMetrics && product.cardMetrics.sold > 0 ? <p className="mt-1 text-[11px] text-zinc-600">{product.cardMetrics.sold} {product.cardMetrics.sold === 1 ? "vendido" : "vendidos"}</p> : null}
          <div className="mt-auto pt-2">
          <div className="flex items-center justify-between gap-1">
            <div className="flex min-w-0 flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
              {promo ? <span className="w-full text-[11px] text-zinc-500 line-through">{fmt(price)}</span> : null}
              <span className="whitespace-nowrap text-[25px] font-extrabold leading-8 tracking-tight text-zinc-950" aria-label={priceParts.full}>
                <span className="text-xs font-semibold">R$ </span>{priceParts.integer}<span className="text-sm">,{priceParts.fraction}</span>
              </span>
            </div>
          </div>
          {installment.eligible && <p className="mt-0.5 text-[10px] text-gray-500">{installment.label}</p>}
          {(normalized.requiresOptionSelection || Boolean(normalized.variations?.length)) && !normalized.purchaseReviewRequired ? <p className="mt-1 text-[10px] font-semibold text-gray-500">Escolha a variação ao comprar</p> : null}
        </div>
      </div>
    </div>
  );
}

function ProductImageFallback() {
  return (
    <div className="flex aspect-[4/3] w-full flex-col items-center justify-center bg-gradient-to-br from-pink-50 to-pink-100">
      <span className="mb-1 text-3xl text-pink-300">KA</span>
      <span className="text-[10px] font-medium text-pink-300">KA Bijoux</span>
    </div>
  );
}

function normalizeProduct(product: Product) {
  const images = product.images?.length
    ? product.images.map((image) => ({ url: image.url, alt: image.alt ?? product.name }))
    : product.image
      ? [{ url: product.image, alt: product.name }]
      : [];
  const price = Number(product.price);
  const promo = getValidPromotionalPrice(
    price,
    product.promo ?? product.promotionalPrice ?? null
  );

  return {
    ...product,
    price,
    promo,
    image: product.image || images[0]?.url || null,
    images,
    description: product.description || "",
    stock: product.stock ?? 1,
  };
}

export default memo(ProductCard);

function CartIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="9" cy="21" r="1" />
      <circle cx="20" cy="21" r="1" />
      <path d="M1 1h4l2.7 13.4a2 2 0 0 0 2 1.6h9.7a2 2 0 0 0 2-1.6L23 6H6" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <path d="m20 6-11 11-5-5" />
    </svg>
  );
}
