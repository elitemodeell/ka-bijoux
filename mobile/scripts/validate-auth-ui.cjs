const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const read = (relative) => fs.readFileSync(path.join(root, relative), "utf8");

const entry = read("app/(auth)/entrada.tsx");
const social = read("components/auth/SocialSignIn.tsx");
const login = read("app/(auth)/login.tsx");
const register = read("app/(auth)/cadastro.tsx");
const providers = read("constants/authProviders.ts");
const apple = read("services/appleAuth.ts");
const diagnostics = read("lib/authDiagnostics.ts");

for (const label of [
  "Entre ou crie sua conta",
  "Continuar com Google",
  "Continuar com e-mail",
]) {
  assert.ok((entry + social).includes(label), `Texto obrigatório ausente: ${label}`);
}

assert.ok(login.includes("Entrar na KA Bijoux") && login.includes("handleLogin"), "Login por e-mail ausente");
for (const screen of [entry, login, register]) assert.ok(screen.includes("<SocialSignIn returnTo={returnTo}"), "Provedores compartilhados devem preservar o destino nas três telas");
assert.ok(login.includes("Mostrar senha"), "Login não possui controle de visibilidade da senha");
assert.ok(register.includes("Nome completo *"), "Cadastro não solicita nome");
assert.ok(register.includes("E-mail *"), "Cadastro não solicita e-mail");
assert.ok(register.includes("Senha *"), "Cadastro não solicita senha");
assert.ok(register.includes("Termos de Uso"), "Cadastro não preserva os Termos de Uso");
assert.ok(register.includes("Política de Privacidade"), "Cadastro não preserva a Política de Privacidade");
assert.ok(!register.includes("Telefone *"), "Cadastro simplificado ainda solicita telefone");
assert.ok(!register.includes("Confirmar senha *"), "Cadastro simplificado ainda solicita confirmação da senha");
assert.ok(!entry.includes("Em breve"), "A tela não pode usar mensagem 'Em breve'");

for (const flag of ["EXPO_PUBLIC_AUTH_GOOGLE_ENABLED", "EXPO_PUBLIC_AUTH_HIDE_GOOGLE"]) {
  assert.ok(providers.includes(flag), `Flag obrigatória ausente: ${flag}`);
}
assert.ok(social.includes("AppleAuthenticationButton"), "Botão oficial Sign in with Apple ausente");
assert.ok(social.includes('Platform.OS === "ios"'), "Apple deve ser exibido no iOS");
assert.ok(providers.includes("APPLE_AUTH_CONFIG"), "Configuração Apple ausente");
assert.ok(apple.includes("Crypto.CryptoDigestAlgorithm.SHA256"), "Apple não recebe nonce em SHA-256");
assert.ok(apple.includes("nonce: hashedNonce"), "Apple ainda recebe o nonce bruto");
assert.ok(apple.includes("nonce: rawNonce"), "Supabase não recebe o nonce bruto para validação");
assert.ok(apple.includes("state: expectedState"), "Apple OAuth state ausente");
assert.ok(apple.includes("credential.state !== expectedState"), "Apple OAuth state não é validado");
assert.ok(diagnostics.includes("[auth-diagnostic]"), "Diagnóstico seguro de autenticação ausente");
assert.ok(!diagnostics.includes("password:"), "Diagnóstico não pode registrar senha");

assert.deepEqual(
  entry.match(/label="Continuar com [^"]+"/g),
  ['label="Continuar com e-mail"'],
  "E-mail permanece na entrada; Google e Apple usam o componente compartilhado",
);
assert.deepEqual(
  [...new Set(providers.match(/EXPO_PUBLIC_AUTH_[A-Z_]+/g))],
  ["EXPO_PUBLIC_AUTH_HIDE_GOOGLE", "EXPO_PUBLIC_AUTH_GOOGLE_ENABLED", "EXPO_PUBLIC_AUTH_APPLE_DISABLED"],
  "A configuração pública deve conter somente flags de Google e Apple",
);
assert.deepEqual(
  [...social.matchAll(/name="logo-([^"]+)"/g)].map((match) => match[1]),
  ["google"],
  "A entrada deve conter somente o ícone do provedor Google",
);
assert.ok(!entry.includes("externalProvider"), "Não deve existir fallback para provedor sem implementação");

const authGateFiles = [
  "app/(tabs)/carrinho.tsx",
  "app/(tabs)/perfil.tsx",
  "app/checkout/pagamento.tsx",
  "app/favoritos/index.tsx",
  "app/produto/[id].tsx",
  "components/product/ProductCard.tsx",
];

for (const file of authGateFiles) {
  assert.ok(read(file).includes("/(auth)/entrada"), `${file} não direciona para a escolha de acesso`);
}

console.log("Auth UI e Apple: verificações aprovadas.");
