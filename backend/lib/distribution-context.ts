import { AsyncLocalStorage } from "node:async_hooks";
export const CURRENT_REQUEST_AGE = Symbol('KA authenticated request age snapshot');

const distribution = new AsyncLocalStorage<{ channel: "GOOGLE_PLAY" | "APP_STORE"; reviewedCustomerId?: string; customer?: {id:string;email:string;name:string}; authorization?: string }>();
export const mobileDistribution = () => distribution.getStore()?.channel ?? "GOOGLE_PLAY";
export const reviewedAppStoreCustomerId = () => distribution.getStore()?.reviewedCustomerId ?? null;
export const hasReviewedAppStoreAccess = () => mobileDistribution() === "APP_STORE" && Boolean(reviewedAppStoreCustomerId());
export function requestScopedCustomer(authorization: string | null) {
  const scope = distribution.getStore();
  return authorization && scope?.authorization === authorization ? scope.customer ?? null : null;
}
export function appStoreHandler<T extends (...args: any[]) => any>(handler: T): T {
  return ((...args: Parameters<T>) => distribution.run({ channel: "APP_STORE" }, async () => {
    const request = args[0];
    if (request?.headers?.get("x-ka-reviewed-catalog") === "reviewed-v1") {
      // The header only requests a check. It is never evidence or approval.
      try {
        const { adultCustomer, hasAdultEvidence } = await import("./adult-access");
        const customer = await adultCustomer(request);
        const snapshot = customer && Object.prototype.hasOwnProperty.call(customer, CURRENT_REQUEST_AGE);
        const { ageState } = await import('./adult-policy');
        const verified = customer && (snapshot ? ageState((customer as any)[CURRENT_REQUEST_AGE]) === 'VERIFIED' : await hasAdultEvidence(customer.id));
        if (customer && verified) {
          const scope = distribution.getStore()!;
          scope.reviewedCustomerId = customer.id; scope.customer = customer; scope.authorization = request.headers.get('authorization');
        }
      } catch { /* closed on authentication, database or evidence failure */ }
    }
    let effectiveArgs = args;
    if (hasReviewedAppStoreAccess() && request?.method && !["GET", "HEAD"].includes(request.method) && request.headers.get("content-type")?.includes("application/json")) {
      try {
        const { NextRequest } = await import("next/server");
        const { mapAppStoreMedia } = await import("./app-store-private-media");
        const body = mapAppStoreMedia(await request.clone().json(), "canonical");
        effectiveArgs = [new NextRequest(request.url, { method: request.method, headers: request.headers, body: JSON.stringify(body) }), ...args.slice(1)] as Parameters<T>;
      } catch { /* Original handler retains body validation. */ }
    }
    let result = await handler(...effectiveArgs);
    if (result instanceof Response && hasReviewedAppStoreAccess() && result.headers.get("content-type")?.includes("application/json")) {
      const { mapAppStoreMedia } = await import("./app-store-private-media");
      const { toGooglePlayPublicData } = await import("./google-play-distribution");
      result = Response.json(toGooglePlayPublicData(mapAppStoreMedia(await result.json(), "native")), { status: result.status, headers: result.headers });
    }
    if (result instanceof Response) {
      result.headers.set("Cache-Control", "private, no-store");
      result.headers.append("Vary", "Authorization");
    }
    return result;
  })) as T;
}
