import { existsSync } from "node:fs";
import path from "node:path";

interface LoadLocalEnvFilesOptions {
  cwd?: string;
  filenames?: string[];
}

export function loadLocalEnvFiles(options: LoadLocalEnvFilesOptions = {}) {
  const cwd = options.cwd ?? process.cwd();
  const filenames = options.filenames ?? [".env.local"];

  for (const filename of filenames) {
    const envPath = path.resolve(cwd, filename);

    if (!existsSync(envPath)) {
      continue;
    }

    process.loadEnvFile(envPath);
  }
}
