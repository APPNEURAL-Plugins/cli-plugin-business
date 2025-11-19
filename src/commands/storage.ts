import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

export type BusinessProcess = {
  data: Record<string, unknown>;
  status: "idle" | "running" | "completed" | "archived";
  runs: number;
  createdAt: string;
  updatedAt: string;
  lastRun?: string;
};

export type BusinessProcesses = Record<string, BusinessProcess>;

const STORAGE_DIR = path.join(os.homedir(), ".appneural", "plugin-business");
const STORAGE_FILE = path.join(STORAGE_DIR, "processes.json");

async function ensureStorageDir() {
  await fs.mkdir(STORAGE_DIR, { recursive: true });
}

export async function loadProcesses(): Promise<BusinessProcesses> {
  try {
    await ensureStorageDir();
    const raw = await fs.readFile(STORAGE_FILE, "utf-8");
    return JSON.parse(raw) as BusinessProcesses;
  } catch (error) {
    if (error instanceof Error && error.message.includes("ENOENT")) {
      return {};
    }
    if (error instanceof Error && error.name === "SyntaxError") {
      throw new Error("Unable to parse saved business processes; the file may be corrupted.");
    }
    throw error;
  }
}

export async function saveProcesses(data: BusinessProcesses): Promise<void> {
  await ensureStorageDir();
  await fs.writeFile(STORAGE_FILE, JSON.stringify(data, null, 2), "utf-8");
}
