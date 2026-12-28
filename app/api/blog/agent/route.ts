import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type TriggerBody = {
  slot?: "morning" | "evening";
  force?: boolean;
  draft?: boolean;
  mock?: boolean;
};

function tokenMatches(provided: string, expected: string): boolean {
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

function noStore(payload: unknown, status: number) {
  return NextResponse.json(payload, { status, headers: { "cache-control": "no-store" } });
}

export async function POST(request: Request) {
  const expectedToken = (process.env.BLOG_AGENT_TRIGGER_TOKEN || "").trim();
  if (!expectedToken) {
    return noStore(
      { ok: false, error: "Agent trigger is not configured on this server." },
      503,
    );
  }

  const authorization = request.headers.get("authorization") || "";
  const bearer = authorization.startsWith("Bearer ") ? authorization.slice(7).trim() : "";
  if (!bearer || !tokenMatches(bearer, expectedToken)) {
    return noStore({ ok: false, error: "Unauthorized." }, 401);
  }

  const dispatchToken = (process.env.GITHUB_BLOG_DISPATCH_TOKEN || "").trim();
  const repo = (process.env.GITHUB_BLOG_REPO || "BenitoJD/Trease").trim();
  if (!dispatchToken) {
    return noStore(
      { ok: false, error: "GitHub blog dispatch token is not configured on this server." },
      503,
    );
  }

  let body: TriggerBody = {};
  const raw = await request.text();
  if (raw.trim()) {
    try {
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      if (parsed.slot !== undefined) {
        if (parsed.slot !== "morning" && parsed.slot !== "evening") {
          return noStore({ ok: false, error: "slot must be morning or evening." }, 400);
        }
        body.slot = parsed.slot;
      }
      for (const key of ["force", "draft", "mock"] as const) {
        if (parsed[key] !== undefined) {
          if (typeof parsed[key] !== "boolean") {
            return noStore({ ok: false, error: `${key} must be true or false.` }, 400);
          }
          body[key] = parsed[key] as boolean;
        }
      }
    } catch {
      return noStore({ ok: false, error: "Request body must be valid JSON." }, 400);
    }
  }

  const payload = {
    slot: body.slot || "auto",
    force: body.force === true,
    draft: body.draft === true,
    mock: body.mock === true,
    trigger: "api",
  };

  try {
    const response = await fetch(`https://api.github.com/repos/${repo}/dispatches`, {
      method: "POST",
      headers: {
        authorization: `Bearer ${dispatchToken}`,
        accept: "application/vnd.github+json",
        "content-type": "application/json",
        "x-github-api-version": "2022-11-28",
        "user-agent": "TriseaClubBlogAgent/1.0",
      },
      body: JSON.stringify({ event_type: "blog-agent", client_payload: payload }),
      signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok) {
      const detail = (await response.text().catch(() => "")).slice(0, 240);
      return noStore(
        {
          ok: false,
          error: `GitHub rejected the blog-agent dispatch (HTTP ${response.status}).`,
          detail: detail || undefined,
        },
        502,
      );
    }
    return noStore(
      {
        ok: true,
        dispatched: true,
        repo,
        event: "blog-agent",
        payload,
        message:
          "The blog agent workflow was requested. Check the repository Actions tab for the run result.",
      },
      202,
    );
  } catch (error) {
    return noStore(
      {
        ok: false,
        error: "Could not reach GitHub to dispatch the blog agent.",
        detail: error instanceof Error ? error.message.slice(0, 180) : undefined,
      },
      502,
    );
  }
}

export function GET() {
  return noStore({ ok: false, error: "Use POST to trigger the blog agent." }, 405);
}
