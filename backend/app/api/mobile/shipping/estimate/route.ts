import {googlePlayHandler} from '@/lib/distribution-context';
import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/ratelimit";
import { calculateShipping } from "@/lib/shipping";
import { apiError, apiSuccess } from "@/lib/utils";
import { directSelectionSchema, readDirectSelection } from "@/lib/checkout/direct-selection";
import { CheckoutError } from "@/lib/checkout/domain";

const schema = z.object({
  zipCode: z.string().transform((value) => value.replace(/\D/g, "")).refine((value) => value.length === 8, "Informe um CEP com 8 dígitos."),
  selection: directSelectionSchema,
}).strict();

/** Public product estimate only. Never reads a customer's cart or changes checkout. */
async function handlePOST(req: NextRequest) {
  const limited = await rateLimit(req, { limit: 12, windowMs: 60_000, keyPrefix: "product-shipping-estimate", failClosed: true });
  if (limited) return limited;
  try {
    const { zipCode, selection } = schema.parse(await req.json());
    const [config, item] = await Promise.all([
      prisma.storeSettings.findFirst({ select: {
        correiosEnabled: true, mototaxiEnabled: true, storePickupEnabled: true,
        mototaxiPrice: true, storeAddress: true, storeCity: true, storeState: true, storeZipCode: true,
        shippingPackageWeight: true, shippingPackageHeight: true, shippingPackageWidth: true,
        shippingPackageLength: true, shippingHandlingDays: true,
      } }),
      readDirectSelection(prisma, selection),
    ]);
    if (!config) return apiError("Configuração de entrega indisponível.", 503);
    const options = await calculateShipping(zipCode, [{
      weight: Number(item.product.weight), height: Number(item.product.height),
      width: Number(item.product.width), length: Number(item.product.length),
      quantity: item.quantity, declaredValue: Number(item.unitPrice),
    }], {
      correiosEnabled: config.correiosEnabled, mototaxiEnabled: config.mototaxiEnabled,
      storePickupEnabled: config.storePickupEnabled, mototaxiPrice: Number(config.mototaxiPrice),
      storeAddress: config.storeAddress, storeCity: config.storeCity, storeState: config.storeState,
      storeZipCode: config.storeZipCode,
      packageWeight: config.shippingPackageWeight ? Number(config.shippingPackageWeight) : null,
      packageHeight: config.shippingPackageHeight ? Number(config.shippingPackageHeight) : null,
      packageWidth: config.shippingPackageWidth ? Number(config.shippingPackageWidth) : null,
      packageLength: config.shippingPackageLength ? Number(config.shippingPackageLength) : null,
      handlingDays: config.shippingHandlingDays,
    });
    const response = apiSuccess({ options, estimate: true, quantity: item.quantity });
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  } catch (error) {
    if (error instanceof CheckoutError) return apiError(error.message, error.status);
    if (error instanceof z.ZodError) return apiError(error.issues[0].message, 422);
    if (error instanceof SyntaxError) return apiError("Consulta inválida.", 400);
    return apiError("Não foi possível consultar a entrega. Tente novamente.", 503);
  }
}

export const POST=googlePlayHandler(handlePOST);
