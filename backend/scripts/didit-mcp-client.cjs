// Official Codex app-server protocol client; no model turns or agents are run.
// Reuses the existing MCP/OAuth configuration. Never reads/prints raw tokens.
const fs = require("node:fs"), path = require("node:path"), { spawn, execFileSync } = require("node:child_process"), readline = require("node:readline");
const root = path.resolve(__dirname, "../..");
class DiditMcpClient {
  constructor() { this.sequence = 0; this.pending = new Map(); }
  async start() {
    const binary = execFileSync("where.exe", ["codex"], { encoding: "utf8", windowsHide: true }).trim().split(/\r?\n/).find(file => /\.exe$/i.test(file));
    if (!binary) throw Error("Installed Codex executable unavailable");
    this.child = spawn(binary, ["app-server", "--stdio"], { cwd: root, windowsHide: true, stdio: ["pipe", "pipe", "pipe"] });
    this.child.stderr.resume();
    this.lines = readline.createInterface({ input: this.child.stdout });
    this.lines.on("line", line => {
      let message; try { message = JSON.parse(line); } catch { return; }
      if (message.method && message.id != null) {
        this.child.stdin.write(JSON.stringify({ jsonrpc: "2.0", id: message.id, error: { code: -32601, message: "Interactive approval requires the user; not auto-approved by this client" } }) + "\n"); return;
      }
      const task = this.pending.get(message.id); if (!task) return;
      clearTimeout(task.timer); this.pending.delete(message.id);
      if (message.error) task.reject(Error(`Codex protocol error ${message.error.code}: ${String(message.error.message).slice(0,200)}`)); else task.resolve(message.result);
    });
    await this.request("initialize", { clientInfo: { name: "ka_didit_integration", version: "1.0.0" }, capabilities: { experimentalApi: true } });
    this.child.stdin.write(JSON.stringify({ method: "initialized", params: {} }) + "\n");
    return this;
  }
  request(method, params) {
    return new Promise((resolve, reject) => {
      const id = ++this.sequence, timer = setTimeout(() => { this.pending.delete(id); reject(Error(`Codex MCP operation timed out: ${method}`)); }, 90000);
      this.pending.set(id, { resolve, reject, timer }); this.child.stdin.write(JSON.stringify({ id, method, params }) + "\n");
    });
  }
  async catalogue() {
    const result = await this.request("mcpServerStatus/list", { serverName: "didit", detail: "toolsAndAuthOnly", limit: 100 });
    const server = result.data?.find(row => row.name === "didit");
    if (!server) throw Error("Didit server not found in the installed Codex MCP registry");
    this.server = server; return server;
  }
  async call(name, args = {}) {
    if (!this.thread) { const result = await this.request("thread/start", { cwd: root, ephemeral: true }); this.thread = result.thread.id; }
    return this.request("mcpServer/tool/call", { threadId: this.thread, server: "didit", tool: name, arguments: args });
  }
  close() { for (const task of this.pending.values()) { clearTimeout(task.timer); task.reject(Error("Didit client closed")); } this.pending.clear(); this.lines?.close(); this.child?.stdin.end(); this.child?.kill(); }
}
async function main() {
  const client = new DiditMcpClient();
  try {
    await client.start(); const server = await client.catalogue();
    const entries = Object.entries(server.tools || {});
    const tools = entries.map(([key, tool]) => ({ key, ...tool }));
    fs.writeFileSync(path.join(root, "artifacts/home-adult-shortcut/didit-tools.json"), JSON.stringify({ at: new Date().toISOString(), authStatus: server.authStatus, tools }, null, 2));
    console.log(JSON.stringify({ server: server.name, authStatus: server.authStatus, initialized: Boolean(server.serverCapabilities), tools: tools.map(tool => tool.name || tool.key) }));
    if (process.argv.includes("--context")) {
      const response = await client.call("didit_context_get");
      console.log(JSON.stringify(response));
    }
  } finally { client.close(); }
}
if (require.main === module) main().catch(error => { console.error(error.message); process.exitCode = 2; });
module.exports = { DiditMcpClient };
