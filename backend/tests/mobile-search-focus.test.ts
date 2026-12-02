import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { runInNewContext } from "node:vm";
import ts from "typescript";
import { describe, expect, it, vi } from "vitest";
import { scheduleSearchInputFocus } from "../../mobile/lib/search-input-focus";

function focusFixture() {
  let after: (() => void) | undefined;
  let frame: (() => void) | undefined;
  const events: string[] = [];
  const input = { focus: vi.fn(() => events.push("focus")), blur: vi.fn(() => events.push("blur")) };
  const onFocused = vi.fn();
  const scheduler = {
    afterInteractions: vi.fn((callback: () => void) => { after = callback; return { cancel: vi.fn() }; }),
    requestFrame: vi.fn((callback: () => void) => { frame = callback; return 7; }),
    cancelFrame: vi.fn(),
  };
  return { input, events, onFocused, scheduler, interactions: () => after?.(), frame: () => frame?.() };
}

describe("ciclo de foco da busca (comandos nativos simulados, não teste em aparelho)", () => {
  it("espera a navegação e o próximo frame antes de solicitar o teclado", () => {
    const f = focusFixture();
    scheduleSearchInputFocus(() => f.input, f.onFocused, f.scheduler);
    expect(f.input.focus).not.toHaveBeenCalled();
    f.interactions();
    expect(f.input.focus).not.toHaveBeenCalled();
    f.frame();
    expect(f.events).toEqual(["blur", "focus"]);
    expect(f.onFocused).toHaveBeenCalledOnce();
  });

  it("libera foco retido pelo Android e solicita novamente a cada retorno", () => {
    const f = focusFixture();
    const leave = scheduleSearchInputFocus(() => f.input, f.onFocused, f.scheduler);
    f.interactions(); f.frame(); leave();
    expect(f.events.at(-1)).toBe("blur");
    scheduleSearchInputFocus(() => f.input, f.onFocused, f.scheduler);
    f.interactions(); f.frame();
    expect(f.input.focus).toHaveBeenCalledTimes(2);
    expect(f.events.slice(-2)).toEqual(["blur", "focus"]);
  });

  it("não abre o teclado em outra tela se o usuário sair durante a transição", () => {
    const f = focusFixture();
    const leave = scheduleSearchInputFocus(() => f.input, f.onFocused, f.scheduler);
    leave(); f.interactions(); f.frame();
    expect(f.input.focus).not.toHaveBeenCalled();
    expect(f.onFocused).not.toHaveBeenCalled();
  });

  it("cancela o frame pendente ao perder foco, inclusive no iOS", () => {
    const f = focusFixture();
    const leave = scheduleSearchInputFocus(() => f.input, f.onFocused, f.scheduler);
    f.interactions(); leave(); f.frame();
    expect(f.scheduler.cancelFrame).toHaveBeenCalledWith(7);
    expect(f.input.focus).not.toHaveBeenCalled();
  });

  it("não acessa um campo desmontado", () => {
    const f = focusFixture();
    const leave = scheduleSearchInputFocus(() => null, f.onFocused, f.scheduler);
    f.interactions(); f.frame(); leave();
    expect(f.onFocused).not.toHaveBeenCalled();
  });
});

describe("barra inteira da Home", () => {
  it("tem um único Pressable para texto, lupa, bordas e espaços, com feedback", () => {
    const source = readFileSync(new URL("../../mobile/app/(tabs)/index.tsx", import.meta.url), "utf8");
    const ast = ts.createSourceFile("home.tsx", source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    const header = ast.statements.find((node) => ts.isFunctionDeclaration(node) && node.name?.text === "Header");
    if (!header) throw new Error("Header não encontrado");
    const compiled = ts.transpileModule(`export ${header.getText(ast)}`, { compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
    const exports: Record<string, (props: unknown) => unknown> = {};
    const require = createRequire(import.meta.url);
    runInNewContext(compiled, {
      exports, require: (id: string) => { if (id === "react/jsx-runtime") return require(id); throw new Error(id); },
      LinearGradient: "LinearGradient", View: "View", Text: "Text", Pressable: "Pressable", TouchableOpacity: "TouchableOpacity", Ionicons: "Ionicons", Image: "Image",
      styles: new Proxy({}, { get: (_target, key) => String(key) }),
    });
    const navigate = vi.fn();
    type Node = { type: string; props: Record<string, any> };
    function find(node: any): Node | undefined {
      if (!node || typeof node !== "object") return;
      if (node.props?.testID === "home-search-bar") return node;
      for (const child of [node.props?.children].flat(Infinity)) { const match = find(child); if (match) return match; }
    }
    const bar = find(exports.Header({ itemCount: 0, favoriteCount: 0, onNavigate: navigate }));
    expect(bar?.type).toBe("Pressable");
    expect(bar?.props.accessibilityRole).toBe("button");
    expect(bar?.props.children.props.pointerEvents).toBe("none");
    expect(bar?.props.style({ pressed: true })).toContain("searchShellPressed");
    bar?.props.onPress();
    expect(navigate).toHaveBeenCalledExactlyOnceWith("/(tabs)/busca");
    expect(source).not.toContain("editable={false}");
    expect(source).not.toContain("onPressIn={openSearch}");
    expect(source).toMatch(/searchShell: \{ minHeight: 44/);
  });

  it("refaz o foco pelo ciclo da aba, sem apagar filtros, histórico ou resultados", () => {
    const source = readFileSync(new URL("../../mobile/app/(tabs)/busca.tsx", import.meta.url), "utf8");
    expect(source).toContain("useFocusEffect(useCallback");
    expect(source).toContain("scheduleSearchInputFocus(");
    expect(source).toContain("ref={searchInputRef}");
    expect(source).toContain("showSoftInputOnFocus");
    expect(source).toContain("cancelPendingBlur()");
    expect(source).toContain("searchScreenFocused.current = false");
    const focusEffect = source.slice(source.indexOf("useFocusEffect(useCallback"), source.indexOf("const matchingCategories"));
    expect(focusEffect).not.toContain("setQuery(");
    expect(focusEffect).not.toContain("setResults(");
    expect(focusEffect).not.toContain("setCategory(");
    expect(source).toContain('keyboardShouldPersistTaps="always"');
    expect(source).toContain("SUGGESTION_CACHE_TTL = 30_000");
    expect(source).toContain("searchHistoryKey(customer?.id)");
  });

  it("preserva o contrato de ida ao produto e volta à busca (não é teste em aparelho)", () => {
    const source = readFileSync(new URL("../../mobile/app/(tabs)/busca.tsx", import.meta.url), "utf8");
    const card = readFileSync(new URL("../../mobile/components/product/ProductCard.tsx", import.meta.url), "utf8");
    const openProduct = card.slice(card.indexOf("function openProduct()"), card.indexOf("async function handleCartAction()"));
    expect(openProduct).toContain("router.push({");
    expect(openProduct).toContain('pathname: "/produto/[id]"');
    expect(openProduct).not.toContain("router.replace");
    expect(source).toContain("<ProductCard product={item}");
    const focus = source.slice(source.indexOf("useFocusEffect(useCallback"), source.indexOf("const matchingCategories"));
    for (const state of ["setResults(", "setQuery(", "setApplied(", "setCategory(", "setSort(", "setPrice("]) {
      expect(focus).not.toContain(state);
    }
  });
});
