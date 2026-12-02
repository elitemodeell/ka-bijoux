import { describe, expect, it } from 'vitest';
import { containsInternalText, requireReviewedCopy } from '../lib/catalog-public-copy.cjs';
import { buildBlingImportWrite } from '../scripts/bling-commercial-sync.cjs';

describe('conteúdo público comercial', () => {
  it('reconhece códigos e frases internas', () => {
    for (const text of ['SKU: 3104000011045', 'Cadastro Bling 16720558803', 'Produto vinculado ao cadastro', 'preço sincronizado']) expect(containsInternalText(text)).toBe(true);
    expect(containsInternalText('Árvore de Natal com iluminação RGB.')).toBe(false);
  });
  it('exige revisão antes de publicar e fornece texto limpo para a árvore RGB', () => {
    expect(requireReviewedCopy('3104000011045').description).toContain('iluminação RGB');
    expect(containsInternalText(requireReviewedCopy('3104000011045').description)).toBe(false);
    expect(() => requireReviewedCopy('SKU-SEM-REVISAO')).toThrow();
  });
  it('a sincronização não escreve descrição no cadastro existente', () => {
    const r = buildBlingImportWrite({ existing: { images: [], variations: [], description: 'Texto comercial revisado.' }, price: 12, stock: 3, sku: '3104000011045', blingActive: true, description: 'SKU 3104000011045; Bling 16720558803', format: 'S' });
    expect(r.update).not.toHaveProperty('description');
    expect((r.create as Record<string, unknown>).description).toBe('');
  });
});
