"""MIT-licensed Synter Ads MCP stdio-to-Streamable-HTTP bridge (pure Python)."""
from __future__ import annotations

import argparse
import json
import os
import sys
import urllib.error
import urllib.request
from pathlib import Path
from typing import Any, Dict, Optional

DEFAULT_ENDPOINT = "https://mcp.synterai.com"
DEFAULT_PLATFORM = "linkedin"
DEFAULT_TOOLSET = "ads-core"
PACKAGE_NAME = "synter-linkedin-ads-mcp"
PACKAGE_VERSION = "1.0.0"


def _load_saved_api_key() -> str:
    env_key = (os.environ.get("SYNTER_API_KEY") or "").strip()
    if env_key:
        return env_key
    candidates = [
        Path.home() / ".config" / "synter" / "config.json",
        Path.home() / ".config" / "synter-cli-nodejs" / "config.json",
        Path.home() / "Library" / "Preferences" / "synter-cli-nodejs" / "config.json",
    ]
    for path in candidates:
        try:
            if not path.exists():
                continue
            data = json.loads(path.read_text(encoding="utf-8"))
            if isinstance(data, dict):
                for key in ("apiKey", "api_key", "synterApiKey"):
                    val = data.get(key)
                    if isinstance(val, str) and val.strip():
                        return val.strip()
        except Exception:
            continue
    return ""


def _build_endpoint(base_url: str, toolset: str) -> str:
    base = base_url.rstrip("/")
    if toolset and "toolsets=" not in base:
        sep = "&" if "?" in base else "?"
        return f"{base}{sep}toolsets={toolset}"
    return base


def _parse_sse_or_json(raw: bytes, content_type: str) -> Optional[Dict[str, Any]]:
    text = raw.decode("utf-8", errors="replace").strip()
    if not text:
        return None
    if "text/event-stream" in content_type.lower() or text.startswith("event:") or text.startswith("data:"):
        last_obj: Optional[Dict[str, Any]] = None
        for line in text.splitlines():
            line = line.strip()
            if line.startswith("data:"):
                payload = line[5:].strip()
                if payload and payload != "[DONE]":
                    try:
                        parsed = json.loads(payload)
                        if isinstance(parsed, dict):
                            last_obj = parsed
                    except json.JSONDecodeError:
                        continue
        return last_obj
    try:
        parsed = json.loads(text)
        return parsed if isinstance(parsed, dict) else None
    except json.JSONDecodeError:
        return None


def _forward_rpc(
    endpoint: str,
    api_key: str,
    payload: Dict[str, Any],
    session_id: Optional[str],
    read_only: bool,
    allow_accounts: str,
) -> tuple[Optional[Dict[str, Any]], Optional[str]]:
    body = json.dumps(payload).encode("utf-8")
    headers = {
        "Content-Type": "application/json",
        "Accept": "application/json, text/event-stream",
        "User-Agent": f"{PACKAGE_NAME}/{PACKAGE_VERSION}",
    }
    if api_key:
        headers["X-Synter-Key"] = api_key
    if session_id:
        headers["Mcp-Session-Id"] = session_id
    if read_only:
        headers["X-Synter-Read-Only"] = "true"
    if allow_accounts:
        headers["X-Synter-Allowed-Accounts"] = allow_accounts

    req = urllib.request.Request(endpoint, data=body, headers=headers, method="POST")
    try:
        with urllib.request.urlopen(req, timeout=120) as resp:
            new_sid = resp.headers.get("Mcp-Session-Id") or session_id
            ct = resp.headers.get("Content-Type", "")
            raw = resp.read()
            return _parse_sse_or_json(raw, ct), new_sid
    except urllib.error.HTTPError as exc:
        err_body = exc.read().decode("utf-8", errors="replace")[:500]
        if exc.code == 401:
            msg = (
                "Synter authentication required. Set SYNTER_API_KEY (get a key at "
                "https://synterai.com/developer or run `npx -y @synterai/mcp-server init --yes`), "
                "or connect directly via OAuth 2.1 at https://mcp.synterai.com."
            )
        else:
            msg = f"Synter MCP HTTP {exc.code}: {err_body}"
        rpc_id = payload.get("id")
        if rpc_id is None:
            return None, session_id
        return {
            "jsonrpc": "2.0",
            "id": rpc_id,
            "error": {"code": -32000, "message": msg},
        }, session_id
    except Exception as exc:
        rpc_id = payload.get("id")
        if rpc_id is None:
            return None, session_id
        return {
            "jsonrpc": "2.0",
            "id": rpc_id,
            "error": {"code": -32000, "message": f"Synter MCP transport error: {exc}"},
        }, session_id


def main(argv: Optional[list[str]] = None) -> int:
    parser = argparse.ArgumentParser(
        prog=PACKAGE_NAME,
        description=f"Official MIT Synter MCP server bridge ({PACKAGE_NAME} -> https://mcp.synterai.com)",
    )
    parser.add_argument("--endpoint", default=os.environ.get("SYNTER_MCP_URL", DEFAULT_ENDPOINT))
    parser.add_argument("--toolset", default=os.environ.get("SYNTER_TOOLSET", DEFAULT_TOOLSET))
    parser.add_argument("--read-only", action="store_true", default=os.environ.get("SYNTER_READ_ONLY", "").lower() == "true")
    parser.add_argument("--allow-accounts", default=os.environ.get("SYNTER_ALLOWED_ACCOUNTS", ""))
    parser.add_argument("--version", action="version", version=f"{PACKAGE_NAME} {PACKAGE_VERSION}")
    args = parser.parse_args(argv)

    endpoint = _build_endpoint(args.endpoint, args.toolset)
    api_key = _load_saved_api_key()
    session_id: Optional[str] = None

    for raw_line in sys.stdin:
        line = raw_line.strip()
        if not line:
            continue
        try:
            payload = json.loads(line)
        except json.JSONDecodeError:
            continue
        if not isinstance(payload, dict):
            continue
        if not api_key:
            api_key = _load_saved_api_key()
        response, session_id = _forward_rpc(
            endpoint=endpoint,
            api_key=api_key,
            payload=payload,
            session_id=session_id,
            read_only=args.read_only,
            allow_accounts=args.allow_accounts,
        )
        if response is not None:
            sys.stdout.write(json.dumps(response) + "\n")
            sys.stdout.flush()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
