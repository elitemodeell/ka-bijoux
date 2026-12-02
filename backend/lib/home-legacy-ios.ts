/** Capability, not app version: two OTAs may share the same native version. */
export function needsLegacyIosChristmasShelf(headers: Pick<Headers, 'get'>) {
  return headers.get('x-ka-platform')?.toUpperCase() === 'IOS' && headers.get('x-ka-home-editorial-order') !== 'v2';
}
