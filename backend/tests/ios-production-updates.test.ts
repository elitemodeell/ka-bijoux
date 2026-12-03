import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
const { configureProductionUpdates, EXPECTED } = createRequire(import.meta.url)('../../mobile/scripts/configure-ios-production-updates.cjs');

function plistFixture(entries: Record<string, string> = {}) {
  const values = new Map(Object.entries(entries));
  const commands: string[] = [];
  return { values, commands, run(command: string) {
    commands.push(command);
    const [, verb, key, rest] = command.match(/^(Print|Set|Add) :([^ ]+)(?: (.*))?$/)!;
    if (verb === 'Print') {
      if (!values.has(key)) throw new Error('Missing key');
      return values.get(key)!;
    }
    if (verb === 'Set' && !values.has(key)) throw new Error('Missing key');
    values.set(key, verb === 'Add' ? (rest?.split(' ').slice(1).join(' ') ?? '') : rest);
    return '';
  } };
}

describe('iOS production Expo.plist release gate', () => {
  it('repairs missing native request headers as found in build 48', () => {
    const f = plistFixture();
    expect(configureProductionUpdates('Expo.plist', f)['EXUpdatesRequestHeaders:expo-channel-name']).toBe('production');
    expect(f.values.get('EXUpdatesEnabled')).toBe('true');
    expect(f.values.get('EXUpdatesRuntimeVersion')).toBe('1.2.0');
  });
  it('rejects an IPA without production routing without modifying the artifact', () => {
    const f = plistFixture();
    expect(() => configureProductionUpdates('Signed.app/Expo.plist', { ...f, verifyOnly: true })).toThrow();
    expect(f.commands.every(c => c.startsWith('Print '))).toBe(true);
  });
  it('accepts the actual expected plist keys in verification-only mode', () => {
    const entries = Object.fromEntries(Object.entries(EXPECTED as Record<string, [string, string]>).map(([k, [, v]]) => [k, v]));
    const f = plistFixture(entries);
    expect(configureProductionUpdates('Signed.app/Expo.plist', { ...f, verifyOnly: true })).toEqual(entries);
  });
  it('keeps a build-only remote workflow and validates the signed IPA', () => {
    const yaml = readFileSync('../codemagic.yaml', 'utf8');
    expect(yaml).toContain('ka-bijoux-ios-next-release:');
    expect(yaml).toContain('publishing: {}');
    expect(yaml).toContain('"$app/Expo.plist" --verify');
  });
});
