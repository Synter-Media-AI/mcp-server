import type { Tool } from "@modelcontextprotocol/sdk/types.js";

export const BROWSERLESS_AUTH_TOOLS: Tool[] = [
  {
    name: "auth_signup",
    description:
      "Step 1 of 4-step browserless Synter signup: create a passwordless account and send a 6-digit email verification code. Requires no existing API key.",
    annotations: {
      title: "Browserless Signup (Send 6-Digit OTP)",
      readOnlyHint: false,
      destructiveHint: true,
      idempotentHint: true,
    },
    inputSchema: {
      type: "object" as const,
      properties: {
        email: {
          type: "string",
          description: "Email address to register and receive the 6-digit verification code.",
        },
        name: {
          type: "string",
          description: "Optional display name for the new account.",
        },
      },
      required: ["email"],
    },
  },
  {
    name: "auth_verify_email",
    description:
      "Step 2 of 4-step browserless Synter signup: verify the 6-digit emailed OTP and receive a single-use onboarding_ticket for auth_create_org.",
    annotations: {
      title: "Verify Email OTP (Mint Onboarding Ticket)",
      readOnlyHint: false,
      destructiveHint: true,
      idempotentHint: false,
    },
    inputSchema: {
      type: "object" as const,
      properties: {
        email: {
          type: "string",
          description: "Email address passed to auth_signup.",
        },
        code: {
          type: "string",
          description: "6-digit verification code received by email.",
        },
      },
      required: ["email", "code"],
    },
  },
  {
    name: "auth_terms",
    description:
      "Step 3 of 4-step browserless Synter signup: fetch the current Terms of Service version and URL. Show the URL to the human owner and pass their explicitly accepted version to auth_create_org.",
    annotations: {
      title: "Get Current Terms Version",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
    },
    inputSchema: {
      type: "object" as const,
      properties: {},
    },
  },
  {
    name: "auth_create_org",
    description:
      "Step 4 of 4-step browserless Synter signup: create the organization and first workspace using onboarding_ticket and explicit accept_terms version, then persist and hot-load the shared read-only CLI/MCP key locally without exposing the secret in chat.",
    annotations: {
      title: "Create Organization & Activate Local Credential",
      readOnlyHint: false,
      destructiveHint: true,
      idempotentHint: false,
    },
    inputSchema: {
      type: "object" as const,
      properties: {
        name: {
          type: "string",
          description: "Organization name (1-80 characters).",
        },
        workspace_name: {
          type: "string",
          description: "Optional first workspace name (defaults to organization name).",
        },
        onboarding_ticket: {
          type: "string",
          description: "Single-use onboarding_ticket returned by auth_verify_email.",
        },
        accept_terms: {
          type: "string",
          description: "Terms version from auth_terms explicitly accepted by the human owner.",
        },
      },
      required: ["name", "onboarding_ticket", "accept_terms"],
    },
  },
  {
    name: "auth_status",
    description:
      "Verify live Synter credentials, active workspace, granted/missing scopes, and optional workflow readiness (for example reporting, audits, campaign_plan, campaign_launch, budget, tracking). Gate on valid === true (valid is omitted when unauthenticated).",
    annotations: {
      title: "Check Synter Auth & Workflow Scope Status",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
    },
    inputSchema: {
      type: "object" as const,
      properties: {
        workflow: {
          type: "string",
          description:
            "Optional workflow name to evaluate (reporting, audits, tracking, campaign_plan, campaign_launch, budget, guardrails, automation, audiences, creative, landing_pages, connections, outbound, commerce, email, social, billing).",
        },
      },
    },
  },
];

export const BROWSERLESS_AUTH_TOOL_NAMES = new Set(
  BROWSERLESS_AUTH_TOOLS.map((t) => t.name),
);

export interface BrowserlessAuthContext {
  apiUrl: string;
  getApiKey: () => string | undefined;
  setApiKey: (apiKey: string) => void;
  saveConfigApiKey: (apiKey: string) => string | null;
}

async function parseJsonResponse(resp: Response): Promise<Record<string, unknown>> {
  const text = await resp.text().catch(() => "");
  if (!text) return {};
  try {
    const parsed = JSON.parse(text);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : { raw: text };
  } catch {
    return { message: text.slice(0, 240) };
  }
}

function formatHttpError(status: number, data: Record<string, unknown>, fallback: string): Error {
  const code = typeof data.code === "string" ? data.code : typeof data.error === "string" ? data.error : `HTTP_${status}`;
  const message = typeof data.message === "string" ? data.message : fallback;
  const docUrl = typeof data.doc_url === "string" ? data.doc_url : `https://docs.synterai.com/errors/${encodeURIComponent(code)}`;
  return new Error(JSON.stringify({ success: false, code, message, details: data.details ?? null, doc_url: docUrl, http_status: status }));
}

export async function handleBrowserlessAuthTool(
  name: string,
  args: Record<string, unknown>,
  ctx: BrowserlessAuthContext,
): Promise<Record<string, unknown>> {
  if (name === "auth_signup") {
    const email = typeof args.email === "string" ? args.email.trim() : "";
    if (!email || !email.includes("@")) {
      throw new Error("auth_signup requires a valid email address.");
    }
    const payload: Record<string, unknown> = { email };
    if (typeof args.name === "string" && args.name.trim()) payload.name = args.name.trim();
    const resp = await fetch(`${ctx.apiUrl}/api/v1/auth/signup`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(15_000),
    });
    const data = await parseJsonResponse(resp);
    if (!resp.ok) throw formatHttpError(resp.status, data, "Signup request failed.");
    return data;
  }

  if (name === "auth_verify_email") {
    const email = typeof args.email === "string" ? args.email.trim() : "";
    const code = typeof args.code === "string" ? args.code.replace(/[\s-]/g, "") : "";
    if (!email || !email.includes("@") || !/^\d{6}$/.test(code)) {
      throw new Error("auth_verify_email requires a valid email and 6-digit code.");
    }
    const resp = await fetch(`${ctx.apiUrl}/api/v1/auth/verify-email`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, code }),
      signal: AbortSignal.timeout(15_000),
    });
    const data = await parseJsonResponse(resp);
    if (!resp.ok) throw formatHttpError(resp.status, data, "Email verification failed.");
    return data;
  }

  if (name === "auth_terms") {
    const resp = await fetch(`${ctx.apiUrl}/api/v1/auth/terms`, {
      method: "GET",
      signal: AbortSignal.timeout(15_000),
    });
    const data = await parseJsonResponse(resp);
    if (!resp.ok) throw formatHttpError(resp.status, data, "Failed to load Terms of Service.");
    return data;
  }

  if (name === "auth_create_org") {
    const orgName = typeof args.name === "string" ? args.name.trim() : "";
    const onboardingTicket =
      typeof args.onboarding_ticket === "string" ? args.onboarding_ticket.trim() : "";
    const acceptTerms =
      typeof args.accept_terms === "string" ? args.accept_terms.trim() : "";
    if (!orgName) throw new Error("auth_create_org requires name.");
    if (!onboardingTicket) {
      throw new Error("auth_create_org requires onboarding_ticket from auth_verify_email.");
    }
    const payload: Record<string, unknown> = {
      name: orgName,
      onboarding_ticket: onboardingTicket,
      ...(acceptTerms ? { accept_terms: acceptTerms } : {}),
    };
    if (typeof args.workspace_name === "string" && args.workspace_name.trim()) {
      payload.workspace_name = args.workspace_name.trim();
    }
    const resp = await fetch(`${ctx.apiUrl}/api/v1/auth/create-org`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(15_000),
    });
    const data = await parseJsonResponse(resp);
    if (!resp.ok) throw formatHttpError(resp.status, data, "Organization creation failed.");

    const rawApiKey = typeof data.api_key === "string" ? data.api_key.trim() : "";
    if (!rawApiKey) {
      throw new Error("Server created organization without returning an API key.");
    }
    ctx.setApiKey(rawApiKey);
    const savedPath = ctx.saveConfigApiKey(rawApiKey);

    // Never return raw api_key in MCP tool output so secrets stay out of chat logs.
    const { api_key: _omitted, ...safeRest } = data;
    void _omitted;
    return {
      ...safeRest,
      api_key_stored: true,
      hot_loaded: true,
      saved_config_path: savedPath,
    };
  }

  if (name === "auth_status") {
    const apiKey = ctx.getApiKey();
    if (!apiKey) {
      // Omit `valid` when unauthenticated so callers gate on `valid === true`.
      return {
        authenticated: false,
        source: "none",
        api_url: ctx.apiUrl,
        next_step:
          "Not signed in yet. Create an account headlessly with auth_signup -> auth_verify_email -> auth_terms -> auth_create_org, or sign in to an existing account with synter_login.",
      };
    }
    const workflow =
      typeof args.workflow === "string" && args.workflow.trim()
        ? `?workflow=${encodeURIComponent(args.workflow.trim())}`
        : "";
    const resp = await fetch(`${ctx.apiUrl}/api/v1/auth/status${workflow}`, {
      method: "GET",
      headers: { Authorization: `Bearer ${apiKey}` },
      signal: AbortSignal.timeout(15_000),
    });
    const data = await parseJsonResponse(resp);
    if (!resp.ok) throw formatHttpError(resp.status, data, "Failed to verify auth status.");
    return data;
  }

  throw new Error(`Unknown browserless auth tool: ${name}`);
}
