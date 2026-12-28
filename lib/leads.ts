import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import { randomUUID } from "node:crypto";

export type LeadInput = {
  email: string;
  interest?: string;
  source?: string;
};

export type Lead = LeadInput & {
  id: string;
  createdAt: string;
};

type LeadStore = {
  file: string;
  leads: Lead[];
};

let queue: Promise<unknown> = Promise.resolve();

async function isWritableDir(dir: string): Promise<boolean> {
  try {
    await fs.mkdir(dir, { recursive: true });
    await fs.access(dir, fs.constants.W_OK);
    return true;
  } catch {
    return false;
  }
}

async function resolveStore(): Promise<LeadStore> {
  const candidates = [
    process.env.DATA_DIR,
    path.join(process.cwd(), "data"),
    path.join(os.tmpdir(), "trisea-data"),
  ].filter((value): value is string => Boolean(value));

  for (const dir of candidates) {
    if (!(await isWritableDir(dir))) continue;
    const file = path.join(dir, "leads.json");
    try {
      const raw = await fs.readFile(file, "utf8");
      const parsed = JSON.parse(raw) as unknown;
      return { file, leads: Array.isArray(parsed) ? (parsed as Lead[]) : [] };
    } catch {
      return { file, leads: [] };
    }
  }

  throw new Error("No writable directory available for the leads store.");
}

async function writeLead(input: LeadInput): Promise<Lead> {
  const lead: Lead = {
    id: randomUUID(),
    email: input.email,
    interest: input.interest,
    source: input.source,
    createdAt: new Date().toISOString(),
  };

  const webhook = process.env.TRISEA_LEADS_WEBHOOK;
  if (webhook) {
    const response = await fetch(webhook, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(lead),
    });
    if (!response.ok) {
      throw new Error(`Leads webhook responded with ${response.status}`);
    }
    return lead;
  }

  const store = await resolveStore();
  store.leads.push(lead);
  const tmp = `${store.file}.${process.pid}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(store.leads, null, 2), "utf8");
  await fs.rename(tmp, store.file);
  return lead;
}

/** Serialises writes within this process and returns the stored lead. */
export function saveLead(input: LeadInput): Promise<Lead> {
  const next = queue.then(() => writeLead(input));
  queue = next.catch(() => undefined);
  return next;
}
