const crypto = require("node:crypto");
const http = require("node:http");
const readline = require("node:readline/promises");
const path = require("node:path");
const { spawn } = require("node:child_process");
const {
  authorizationUrl,
  blingRead,
  exchangeAuthorizationCode,
  requireConfig,
  safeStatus,
} = require("./lib/bling-oauth-client.cjs");

function printStatus() {
  console.log(JSON.stringify(safeStatus(), null, 2));
}

async function authorize() {
  const { redirectUri } = requireConfig();
  const callback = new URL(redirectUri);
  const state = crypto.randomBytes(32).toString("hex");
  const url = authorizationUrl(state);
  console.log("Abra o endereço abaixo no navegador e autorize o aplicativo existente:");
  console.log(url);
  const isLocalCallback = callback.protocol === "http:" && ["127.0.0.1", "localhost"].includes(callback.hostname);
  if (!isLocalCallback) {
    console.log("Após o redirecionamento, copie a URL completa da barra do navegador e cole abaixo.");
    const prompt = readline.createInterface({ input: process.stdin, output: process.stdout });
    try {
      const value = await prompt.question("URL de retorno: ");
      const incoming = new URL(value.trim());
      if (incoming.origin !== callback.origin || incoming.pathname !== callback.pathname) {
        throw new Error("A URL informada não corresponde ao redirecionamento cadastrado.");
      }
      if (incoming.searchParams.get("state") !== state) throw new Error("State OAuth inválido.");
      const code = incoming.searchParams.get("code");
      if (!code) throw new Error(incoming.searchParams.get("error") || "Authorization code ausente.");
      await exchangeAuthorizationCode(code);
    } finally {
      prompt.close();
    }
    console.log("Autorização concluída. Tokens armazenados no cofre local ignorado pelo Git.");
    return;
  }

  const port = callback.port ? Number(callback.port) : 80;
  console.log(`Aguardando o retorno seguro em ${callback.origin}${callback.pathname} ...`);

  await new Promise((resolve, reject) => {
    let server;
    const timeout = setTimeout(() => {
      server?.close();
      reject(new Error("Tempo de autorização esgotado. Nenhum token foi alterado."));
    }, 5 * 60 * 1000);
    server = http.createServer(async (request, response) => {
      try {
        const incoming = new URL(request.url, callback.origin);
        if (incoming.pathname !== callback.pathname) {
          response.writeHead(404).end("Not found");
          return;
        }
        if (incoming.searchParams.get("state") !== state) throw new Error("State OAuth inválido.");
        const code = incoming.searchParams.get("code");
        if (!code) throw new Error(incoming.searchParams.get("error") || "Authorization code ausente.");
        await exchangeAuthorizationCode(code);
        response.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
        response.end("KA Bijoux: acesso ao Bling autorizado. Você pode fechar esta aba.");
        clearTimeout(timeout);
        server.close(resolve);
      } catch (error) {
        response.writeHead(400, { "Content-Type": "text/plain; charset=utf-8" });
        response.end("Falha na autorização. Volte ao terminal; nenhuma credencial será exibida.");
        clearTimeout(timeout);
        server.close(() => reject(error));
      }
    });
    server.on("error", (error) => {
      clearTimeout(timeout);
      reject(error);
    });
    server.listen(port, callback.hostname, () => {
      if (!process.argv.includes("--open-chrome")) return;
      const executable = path.join(process.env.PROGRAMFILES || "C:\\Program Files", "Google/Chrome/Application/chrome.exe");
      const browser = spawn(executable, [url], { windowsHide: true, stdio: "ignore" });
      browser.once("error", () => {
        clearTimeout(timeout);
        server.close(() => reject(new Error("Não foi possível abrir o Chrome. A autorização permanece pendente; nenhum navegador alternativo foi utilizado.")));
      });
      browser.unref();
    });
  });
  console.log("Autorização concluída. Tokens armazenados no cofre local ignorado pelo Git.");
}

async function verify() {
  const checks = [];
  const run = async (name, task) => {
    try {
      const data = await task();
      checks.push({ recurso: name, leitura: "ok", registros: Array.isArray(data) ? data.length : data ? 1 : 0 });
      return data;
    } catch (error) {
      checks.push({ recurso: name, leitura: "falhou", motivo: error.message });
      return null;
    }
  };
  const products = await run("produtos/SKUs", () => blingRead("/produtos", { pagina: 1, limite: 1 }));
  const firstId = Array.isArray(products) ? products.find((item) => item?.id)?.id : null;
  if (firstId) await run("produto/imagens", () => blingRead(`/produtos/${firstId}`));
  await run("categorias", () => blingRead("/categorias/produtos", { pagina: 1, limite: 1 }));
  if (firstId) await run("estoque", () => blingRead("/estoques/saldos", { "idsProdutos[]": [firstId] }));
  console.table(checks);
  if (checks.some((item) => item.leitura !== "ok")) process.exitCode = 1;
}

async function main() {
  const command = process.argv[2] || "status";
  if (command === "status") return printStatus();
  if (command === "authorize") return authorize();
  if (command === "verify") return verify();
  throw new Error("Comando inválido. Use status, authorize ou verify.");
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
