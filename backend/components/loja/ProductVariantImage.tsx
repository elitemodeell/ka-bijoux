"use client";

import Image from "next/image";
import type { CSSProperties, SyntheticEvent } from "react";
import { useState } from "react";

type Crop = {
  color: string;
  x: number;
  y: number;
  size: number;
};

type Props = {
  src: string;
  alt: string;
  productName: string;
  sku?: string | null;
  sizes: string;
  priority?: boolean;
  frameClassName?: string;
  imageClassName?: string;
  onError?: (event: SyntheticEvent<HTMLImageElement>) => void;
  disableCrop?: boolean;
};

const SHARED_COLOR_IMAGE = "/uploads/products/vibrador-sexy-controle-cores.png";

const COLOR_CROPS: Record<string, Crop> = {
  "3104000004756": { color: "preto", x: 390, y: 500, size: 205 },
  "3104000004755": { color: "rosa", x: 590, y: 500, size: 205 },
  "3104000004754": { color: "marrom", x: 0, y: 500, size: 205 },
  "3104000004753": { color: "branco", x: 300, y: 100, size: 465 },
  "3104000004752": { color: "vermelho", x: 195, y: 500, size: 205 },
};

export default function ProductVariantImage({
  src,
  alt,
  productName,
  sku,
  sizes,
  priority = false,
  frameClassName = "",
  imageClassName = "object-contain",
  onError,
  disableCrop = false,
}: Props) {
  const crop = disableCrop ? null : getColorCrop(src, sku, productName);
  const [originalFallback, setOriginalFallback] = useState<string | null>(null);
  const useOriginal = originalFallback === src;

  return (
    <span
      className={`relative block overflow-hidden ${crop ? "aspect-square" : ""} ${frameClassName}`}
      data-product-color={crop?.color}
    >
      <Image
        src={src}
        alt={alt}
        width={800}
        height={800}
        sizes={sizes}
        priority={priority}
        // O otimizador do Next bloqueia, corretamente, respostas que resolvem para
        // IP privado. No ambiente local desta máquina o DNS do Storage passa por
        // NAT64; deixar o navegador buscar a imagem evita afrouxar a proteção do
        // servidor e mantém AVIF/WebP e cache normalmente em produção.
        unoptimized={process.env.NODE_ENV === "development" || useOriginal}
        onError={(event) => {
          // Optimizer quota/outages must not turn a verified catalog photo into
          // an empty gallery. Retry exactly the same official source, once.
          if (process.env.NODE_ENV !== "development" && !useOriginal) {
            setOriginalFallback(src);
            return;
          }
          onError?.(event);
        }}
        className={crop ? "absolute max-w-none" : `${imageClassName.includes("h-auto") ? "" : "h-full"} w-full ${imageClassName}`}
        style={crop ? cropStyle(crop) : undefined}
      />
    </span>
  );
}

function getColorCrop(src: string, sku: string | null | undefined, productName: string) {
  if (src.split(/[?#]/)[0] !== SHARED_COLOR_IMAGE) return null;

  const skuCrop = sku ? COLOR_CROPS[String(sku).trim()] : null;
  if (skuCrop) return skuCrop;

  const normalizedName = productName
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

  return Object.values(COLOR_CROPS).find((item) => normalizedName.includes(item.color)) ?? null;
}

function cropStyle(crop: Crop): CSSProperties {
  const scale = 800 / crop.size;

  return {
    width: `${scale * 100}%`,
    height: `${scale * 100}%`,
    left: `${-(crop.x / crop.size) * 100}%`,
    top: `${-(crop.y / crop.size) * 100}%`,
  };
}
