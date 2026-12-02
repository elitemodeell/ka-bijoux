import { describe, expect, it } from 'vitest';
import { needsLegacyIosChristmasShelf } from '../lib/home-legacy-ios';
describe('compatibilidade natalina apenas no iPhone antigo', () => {
  it('ativa o fallback no cliente iOS sem a capacidade nova', () => {
    expect(needsLegacyIosChristmasShelf(new Headers({'x-ka-platform':'IOS'}))).toBe(true);
  });
  it('preserva Android, web e iOS atualizado', () => {
    const cases: Record<string,string>[] = [{},{'x-ka-platform':'ANDROID'},{'x-ka-platform':'IOS','x-ka-home-editorial-order':'v2'}];
    for(const h of cases) expect(needsLegacyIosChristmasShelf(new Headers(h))).toBe(false);
  });
});
