import { cookies, headers } from "next/headers";
import { NextRequest } from "next/server";
import { redirect } from "next/navigation";
import { canReadAdult, adultCustomer, hasAdultEvidence, ADULT_SESSION_COOKIE } from "./adult-access";

export async function adultPageAllowed() {
  const token = (await cookies()).get(ADULT_SESSION_COOKIE)?.value;
  // headers() also makes RSC/metadata explicitly request-scoped.
  await headers();
  return canReadAdult(new NextRequest("https://kabijoux.com.br/", { headers: { cookie: `${ADULT_SESSION_COOKIE}=${token ?? ""}` } }));
}

export async function requireAdultPage() {
  if (!await adultPageAllowed()) redirect("/maioridade");
}

// The neutral storefront may acknowledge valid proof while commercial release
// is closed. Product pages/media continue to require canReadAdult separately.
export async function verifiedAdultPage() {
  const token = (await cookies()).get(ADULT_SESSION_COOKIE)?.value;
  await headers();
  const request = new NextRequest("https://kabijoux.com.br/", { headers: { cookie: `${ADULT_SESSION_COOKIE}=${token ?? ""}` } });
  const customer = await adultCustomer(request);
  return Boolean(customer && await hasAdultEvidence(customer.id));
}

export async function requireVerifiedAdultPage() {
  if (!await verifiedAdultPage()) redirect("/maioridade");
}
