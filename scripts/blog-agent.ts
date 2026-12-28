import path from "node:path";
import process from "node:process";
import { LlmConfigError } from "../lib/blog/agent/llm";
import { runBlogAgent, type BlogAgentResult } from "../lib/blog/agent/pipeline";

type CliOptions = {
  mock: boolean;
  force: boolean;
  draft: boolean;
  json: boolean;
  help: boolean;
  slot?: "morning" | "evening";
};

function loadLocalEnv(): void {
  for (const file of [".env.local", ".env"]) {
    try {
      process.loadEnvFile(path.resolve(process.cwd(), file));
    } catch {
      // Missing env file is normal in CI and production.
    }
  }
}

function parseArgs(argv: string[]): CliOptions {
  const options: CliOptions = {
    mock: false,
    force: false,
    draft: false,
    json: false,
    help: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--mock") options.mock = true;
    else if (arg === "--force") options.force = true;
    else if (arg === "--draft") options.draft = true;
    else if (arg === "--json") options.json = true;
    else if (arg === "--help" || arg === "-h") options.help = true;
    else if (arg === "--slot") {
      const value = argv[++i];
      if (value !== "morning" && value !== "evening") {
        throw new Error("--slot must be morning or evening");
      }
      options.slot = value;
    } else if (arg.startsWith("--slot=")) {
      const value = arg.slice("--slot=".length);
      if (value !== "morning" && value !== "evening") {
        throw new Error("--slot must be morning or evening");
      }
      options.slot = value;
    } else if (arg === "--publish") {
      options.draft = false;
    } else if (arg === "--dry-run") {
      options.draft = true;
    } else {
      throw new Error(`Unknown option: ${arg}`);
    }
  }
  return options;
}

function helpText(): string {
  return `Trisea Journal blog agent

Usage:
  npm run blog:agent -- [options]

Options:
  --mock          Run with local mock writing and mock images, no API keys needed
  --force         Create a post even if this time slot already has one
  --draft         Save the generated post as a draft instead of publishing
  --slot <name>   Force morning or evening slot (default: resolved from IST clock)
  --json          Print a single JSON result line for automation
  --help          Show this help

Environment:
  BLOG_AGENT_LLM_API_KEY        API key for the writing model (required for live runs)
  BLOG_AGENT_PROVIDER           command-code | opencode-go | openai-compatible
  BLOG_AGENT_LLM_MODEL          Optional model override
  BLOG_AGENT_LLM_BASE_URL       Optional OpenAI-compatible endpoint override
  PEXELS_API_KEY                Optional Pexels key (Openverse and Wikimedia are keyless)
  BLOG_AGENT_IMAGE_PROVIDERS    Comma list, default openverse,wikimedia
  BLOG_AGENT_AUTO_PUBLISH       true or false (default true)
  BLOG_CONTENT_DIR              Override content/blog directory (useful for tests)
  BLOG_PUBLIC_DIR               Override public/blog directory (useful for tests)
`;
}

function printHuman(result: BlogAgentResult): void {
  if (result.status === "created") {
    const verb = result.published ? "Published" : "Saved draft";
    console.log(`${verb}: ${result.title}`);
    console.log(`  URL:      https://trisea.club/blog/${result.slug}`);
    console.log(`  Category: ${result.category}`);
    console.log(`  Images:   ${result.images}`);
    console.log(`  Sources:  ${result.sources}`);
    console.log(`  Slot:     ${result.slotKey}`);
    console.log(`  Model:    ${result.provider}/${result.model}${result.mock ? " (mock)" : ""}`);
    console.log(`  Topic:    ${result.topic}`);
  } else {
    console.log(`Skipped: ${result.reason} (${result.slotKey})`);
    if (result.title) console.log(`  Existing post: ${result.title}`);
  }
}

async function main(): Promise<void> {
  loadLocalEnv();
  const options = parseArgs(process.argv.slice(2));
  if (options.help) {
    console.log(helpText());
    return;
  }

  try {
    const result = await runBlogAgent({
      mock: options.mock,
      force: options.force,
      slot: options.slot,
      publish: options.draft ? false : undefined,
    });
    if (options.json) {
      console.log(JSON.stringify(result));
    } else {
      printHuman(result);
    }
  } catch (error) {
    if (error instanceof LlmConfigError) {
      const message =
        "No LLM API key configured. Add BLOG_AGENT_LLM_API_KEY to your environment or repository secrets, then run the agent again. For a local pipeline test without keys, run: npm run blog:agent -- --mock --force";
      if (options.json) {
        console.log(JSON.stringify({ status: "error", error: message }));
      } else {
        console.error(message);
      }
      process.exitCode = 2;
      return;
    }
    const message = error instanceof Error ? error.message : String(error);
    if (options.json) {
      console.log(JSON.stringify({ status: "error", error: message }));
    } else {
      console.error(`Blog agent failed: ${message}`);
    }
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
