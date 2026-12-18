import fs from "fs/promises";
import path from "path";
import { createSeedData } from "./seedData";

const DATA_DIR = path.join(process.cwd(), "data");
const STORE_PATH = path.join(DATA_DIR, "store.json");

function getMemoryStore() {
  if (!globalThis.__firstDropStore) {
    globalThis.__firstDropStore = createSeedData();
  }
  return globalThis.__firstDropStore;
}

export async function getStore() {
  try {
    const raw = await fs.readFile(STORE_PATH, "utf-8");
    const parsed = JSON.parse(raw);
    if (
      Array.isArray(parsed.requests) &&
      Array.isArray(parsed.donors) &&
      Array.isArray(parsed.inventory)
    ) {
      globalThis.__firstDropStore = parsed;
      return parsed;
    }
  } catch {
    // Fall through to seed
  }

  const seeded = getMemoryStore();
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(STORE_PATH, JSON.stringify(seeded, null, 2), "utf-8");
  } catch {
    // Read-only filesystem (e.g. serverless deployment) — keep in memory
  }
  return seeded;
}

export async function saveStore(nextStore) {
  globalThis.__firstDropStore = nextStore;
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(STORE_PATH, JSON.stringify(nextStore, null, 2), "utf-8");
  } catch {
    // Read-only filesystem fallback
  }
  return nextStore;
}

export function generateId(prefix, existingItems) {
  const nums = existingItems
    .map((item) => {
      const match = String(item.id || "").match(/(\d+)$/);
      return match ? parseInt(match[1], 10) : 0;
    })
    .filter((n) => n > 0);
  const next = (nums.length ? Math.max(...nums) : 1000) + 1;
  return `${prefix}-${next}`;
}
