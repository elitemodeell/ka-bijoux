import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import QuickCategoryBar from "../components/loja/QuickCategoryBar";
import { HOME_QUICK_CATEGORIES } from "../lib/home-content";
import { homeShortcuts } from "../../mobile/lib/home-shortcuts";
import type { HomeQuickCategory } from "../../mobile/types/home";

vi.mock("next/link", () => ({ default: ({ href, prefetch, ...props }: any) => React.createElement("a", { ...props, href, "data-prefetch": String(prefetch) }) }));
vi.mock("next/image", () => ({ default: ({ unoptimized, ...props }: any) => React.createElement("img", props) }));

const nativeCategories = HOME_QUICK_CATEGORIES as HomeQuickCategory[];

describe("atalho compacto +18 da home", () => {
  it("substitui somente o sexto atalho web e aponta ao fluxo protegido sem prefetch", () => {
    vi.stubGlobal("React", React);
    const html = renderToStaticMarkup(React.createElement(QuickCategoryBar));
    const links = [...html.matchAll(/<a\b[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/g)];
    expect(links).toHaveLength(6);
    expect(links.slice(0, 5).map(link => link[1].replaceAll("&amp;", "&"))).toEqual(HOME_QUICK_CATEGORIES.slice(0, 5).map(category => category.href));
    expect(links[5][1]).toBe("/categoria/sex-shop");
    expect(links[5][0]).toContain('data-prefetch="false"');
    expect(links[5][2]).toContain("+18");
    expect(links[5][2]).toContain("Sex Shop");
    expect(links[5][2]).not.toContain("<img");
    expect(html).not.toContain("Ver categorias");
  });

  it("abre apenas o status de maioridade existente no iOS, sem alterar o payload compartilhado", () => {
    const before = JSON.stringify(nativeCategories);
    const shortcuts = homeShortcuts(nativeCategories, "ios");
    expect(shortcuts).toHaveLength(6);
    expect(shortcuts.slice(0, 5)).toEqual(nativeCategories.slice(0, 5));
    expect(shortcuts[5]).toMatchObject({ label: "Sex Shop", icon: "adult", href: "/sex-shop" });
    expect(shortcuts.some(category => category.href.includes("sex-shop"))).toBe(true);
    expect(JSON.stringify(nativeCategories)).toBe(before);
  });

  it.each(["web"])("preserva os atalhos e restrições recebidos da distribuição %s", platform => {
    expect(homeShortcuts(nativeCategories, platform)).toEqual(nativeCategories);
    const filtered = nativeCategories.slice(0, 5);
    expect(homeShortcuts(filtered, platform)).toEqual(filtered);
  });
  it('opens age-protected personal care on Android without changing the shared categories',()=>{
    const before=JSON.stringify(nativeCategories),shortcuts=homeShortcuts(nativeCategories,'android');
    expect(shortcuts[5]).toMatchObject({label:'Cuidados íntimos',icon:'adult',href:'/sex-shop'});
    expect(shortcuts.slice(0,5)).toEqual(nativeCategories.slice(0,5));expect(JSON.stringify(nativeCategories)).toBe(before);
  });

  it("não cria um acesso se o servidor omitir os atalhos", () => {
    expect(homeShortcuts([], "ios")).toEqual([]);
  });
});
