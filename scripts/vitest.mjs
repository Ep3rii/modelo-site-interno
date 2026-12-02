// Executa o Vitest com a letra do drive em maiúscula no Windows.
// O VS Code abre o projeto como "c:\..." e o Vitest resolve os testes como
// "C:/...": o pacote vitest é carregado duas vezes e todos os testes falham
// com "Vitest failed to find the current suite".
import { spawnSync } from "node:child_process";
import path from "node:path";

const cwd = process.cwd().replace(/^[a-z]:/, (drive) => drive.toUpperCase());
const bin = path.join(cwd, "node_modules", "vitest", "vitest.mjs");

const result = spawnSync(process.execPath, [bin, ...process.argv.slice(2)], {
  cwd,
  stdio: "inherit",
});

process.exit(result.status ?? 1);
