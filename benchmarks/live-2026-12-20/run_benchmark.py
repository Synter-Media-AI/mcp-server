#!/usr/bin/env python3
"""
Open, Independently Verifiable Ad MCP Live Benchmark Runner.

Run identical reporting and campaign-build prompts against live MCP servers
(Synter MCP, Meta Official MCP, TikTok Official MCP flat/layer, Microsoft
Official MCP, Google Ads Official MCP, Pipeboard Meta MCP, GoMarble OSS Meta MCP)
using the exact same LLM (`gemini-3-flash-preview`, temperature=0.0).

Pure LLM inference cost only — zero software subscription fees included.

Usage:
  export GEMINI_API_KEY="..."
  export SYNTER_API_KEY="..."          # optional: enables Synter runs
  export META_ACCESS_TOKEN="..."       # optional: enables Meta Official / Pipeboard / GoMarble OSS
  export TIKTOK_ACCESS_TOKEN="..."     # optional: enables TikTok Official flat & layer
  export MICROSOFT_ACCESS_TOKEN="..."  # optional: enables Microsoft Official
  export META_ACCOUNT_ID="25935306396076686"
  export TIKTOK_ACCOUNT_ID="7596934256698327056"
  export MICROSOFT_ACCOUNT_ID="187203422"
  export GOOGLE_ACCOUNT_ID="8352824615"

  python3 run_benchmark.py --track reporting --out ./my-results
  python3 run_benchmark.py --track build --out ./my-results
"""

import argparse
import json
import os
import re
import subprocess
import time
import urllib.error
import urllib.request
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

SYSTEM_PROMPT = (
    "You are an advertising operations assistant. Complete the user's request using only "
    "the provided tools. Never invent or estimate numbers, campaign names, or IDs. "
    "Only report figures explicitly returned by your tool calls. If a capability is "
    "unavailable or a tool fails, state that clearly."
)


def parse_mcp_response(raw: str) -> Dict[str, Any]:
    raw = raw.strip()
    if not raw:
        return {"error": {"message": "Empty response body"}}
    if raw.startswith("{"):
        return json.loads(raw)
    last_data = None
    for line in raw.splitlines():
        if line.startswith("data: "):
            try:
                last_data = json.loads(line[6:])
            except Exception:
                pass
    return last_data if last_data is not None else {"error": {"message": f"Unparseable response: {raw[:200]}"}}


class HttpMcpClient:
    def __init__(self, name: str, url: str, headers: Dict[str, str]):
        self.name = name
        self.url = url
        self.base_headers = {**headers, "Content-Type": "application/json", "Accept": "application/json, text/event-stream"}
        self.session_id: Optional[str] = None
        self.req_id = 0

    def _post(self, payload: Dict[str, Any], timeout: int = 60) -> Tuple[int, Dict[str, Any]]:
        headers = dict(self.base_headers)
        if self.session_id:
            headers["Mcp-Session-Id"] = self.session_id
        req = urllib.request.Request(self.url, data=json.dumps(payload).encode(), headers=headers)
        try:
            with urllib.request.urlopen(req, timeout=timeout) as r:
                sid = r.headers.get("mcp-session-id") or r.headers.get("Mcp-Session-Id")
                if sid:
                    self.session_id = sid
                return r.status, parse_mcp_response(r.read().decode("utf-8", errors="replace"))
        except urllib.error.HTTPError as e:
            return e.code, {"error": {"code": e.code, "message": e.read().decode("utf-8", errors="replace")[:500]}}
        except Exception as e:
            return 0, {"error": {"message": str(e)}}

    def initialize(self) -> Dict[str, Any]:
        self.req_id += 1
        st, res = self._post({
            "jsonrpc": "2.0", "id": self.req_id, "method": "initialize",
            "params": {"protocolVersion": "2025-03-26", "capabilities": {}, "clientInfo": {"name": "open-mcp-bench", "version": "1.0"}},
        })
        try:
            self._post({"jsonrpc": "2.0", "method": "notifications/initialized"}, timeout=10)
        except Exception:
            pass
        return {"status": st, "ok": "result" in res, "error": res.get("error")}

    def list_tools(self) -> List[Dict[str, Any]]:
        tools: List[Dict[str, Any]] = []
        cursor = None
        for _ in range(15):
            self.req_id += 1
            st, res = self._post({"jsonrpc": "2.0", "id": self.req_id, "method": "tools/list", "params": {"cursor": cursor} if cursor else {}})
            if st != 200 or "result" not in res:
                raise RuntimeError(f"tools/list failed on {self.name}: {res}")
            tools.extend(res["result"].get("tools", []))
            cursor = res["result"].get("nextCursor")
            if not cursor:
                break
        return tools

    def call_tool(self, tool_name: str, arguments: Dict[str, Any]) -> Dict[str, Any]:
        self.req_id += 1
        t0 = time.monotonic()
        st, res = self._post({"jsonrpc": "2.0", "id": self.req_id, "method": "tools/call", "params": {"name": tool_name, "arguments": arguments}}, timeout=90)
        dt = round(time.monotonic() - t0, 3)
        if "error" in res and res["error"]:
            return {"ok": False, "isError": True, "latency_s": dt, "text": json.dumps(res["error"])}
        result = res.get("result", {})
        is_err = bool(result.get("isError"))
        text = "\n".join(p.get("text", json.dumps(p)) for p in result.get("content", []) if isinstance(p, dict))
        return {"ok": not is_err and st == 200, "isError": is_err, "latency_s": dt, "text": text}

    def close(self):
        pass


class StdioMcpClient:
    def __init__(self, name: str, cmd: List[str], env_extra: Optional[Dict[str, str]] = None):
        self.name = name
        self.cmd = cmd
        self.env = {**os.environ, **(env_extra or {})}
        self.proc: Optional[subprocess.Popen] = None
        self.req_id = 0

    def initialize(self) -> Dict[str, Any]:
        self.proc = subprocess.Popen(self.cmd, stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, env=self.env)
        self.req_id += 1
        res = self._rpc({
            "jsonrpc": "2.0", "id": self.req_id, "method": "initialize",
            "params": {"protocolVersion": "2025-03-26", "capabilities": {}, "clientInfo": {"name": "open-mcp-bench", "version": "1.0"}},
        })
        assert self.proc.stdin is not None
        self.proc.stdin.write(json.dumps({"jsonrpc": "2.0", "method": "notifications/initialized"}) + "\n")
        self.proc.stdin.flush()
        return {"status": 200 if "result" in res else 500, "ok": "result" in res, "error": res.get("error")}

    def _rpc(self, payload: Dict[str, Any], timeout: int = 60) -> Dict[str, Any]:
        assert self.proc and self.proc.stdin and self.proc.stdout
        target_id = payload["id"]
        self.proc.stdin.write(json.dumps(payload) + "\n")
        self.proc.stdin.flush()
        deadline = time.monotonic() + timeout
        while time.monotonic() < deadline:
            line = self.proc.stdout.readline()
            if not line:
                return {"error": {"message": f"EOF from {self.name}"}}
            try:
                j = json.loads(line)
                if j.get("id") == target_id:
                    return j
            except Exception:
                continue
        return {"error": {"message": f"Timeout after {timeout}s"}}

    def list_tools(self) -> List[Dict[str, Any]]:
        self.req_id += 1
        res = self._rpc({"jsonrpc": "2.0", "id": self.req_id, "method": "tools/list", "params": {}})
        if "result" not in res:
            raise RuntimeError(f"tools/list failed on {self.name}: {res}")
        return res["result"].get("tools", [])

    def call_tool(self, tool_name: str, arguments: Dict[str, Any]) -> Dict[str, Any]:
        self.req_id += 1
        t0 = time.monotonic()
        res = self._rpc({"jsonrpc": "2.0", "id": self.req_id, "method": "tools/call", "params": {"name": tool_name, "arguments": arguments}}, timeout=90)
        dt = round(time.monotonic() - t0, 3)
        if "error" in res and res["error"]:
            return {"ok": False, "isError": True, "latency_s": dt, "text": json.dumps(res["error"])}
        result = res.get("result", {})
        is_err = bool(result.get("isError"))
        text = "\n".join(p.get("text", json.dumps(p)) for p in result.get("content", []) if isinstance(p, dict))
        return {"ok": not is_err, "isError": is_err, "latency_s": dt, "text": text}

    def close(self):
        if self.proc:
            self.proc.terminate()
            try:
                self.proc.wait(timeout=3)
            except Exception:
                self.proc.kill()


def sanitize_schema_for_gemini(schema: Any, defs: Optional[Dict[str, Any]] = None, depth: int = 0) -> Dict[str, Any]:
    if depth > 6 or not isinstance(schema, dict):
        return {"type": "STRING"}
    if defs is None:
        defs = schema.get("$defs") or schema.get("definitions") or {}
    if "$ref" in schema and isinstance(schema["$ref"], str):
        ref_name = schema["$ref"].rsplit("/", 1)[-1]
        return sanitize_schema_for_gemini(defs[ref_name], defs, depth + 1) if ref_name in defs else {"type": "STRING"}
    for combiner in ("anyOf", "oneOf"):
        if combiner in schema and isinstance(schema[combiner], list):
            non_null = [s for s in schema[combiner] if isinstance(s, dict) and s.get("type") != "null"]
            if non_null:
                merged = sanitize_schema_for_gemini(non_null[0], defs, depth + 1)
                if schema.get("description") and not merged.get("description"):
                    merged["description"] = str(schema["description"])[:500]
                return merged
    t = schema.get("type")
    if isinstance(t, list):
        non_null = [x for x in t if x != "null"]
        t = non_null[0] if non_null else "string"
    t_map = {"object": "OBJECT", "string": "STRING", "integer": "INTEGER", "number": "NUMBER", "boolean": "BOOLEAN", "array": "ARRAY"}
    g_type = t_map.get(str(t).lower(), "OBJECT" if "properties" in schema else "STRING")
    out: Dict[str, Any] = {"type": g_type}
    if schema.get("description"):
        out["description"] = str(schema["description"])[:600]
    if "enum" in schema and isinstance(schema["enum"], list) and g_type == "STRING":
        enums = [str(x) for x in schema["enum"] if x is not None][:30]
        if enums:
            out["enum"] = enums
    if g_type == "OBJECT":
        props = schema.get("properties")
        if isinstance(props, dict) and props:
            clean_props = {k: sanitize_schema_for_gemini(v, defs, depth + 1) for k, v in props.items() if k}
            out["properties"] = clean_props
            req = [r for r in (schema.get("required") or []) if r in clean_props]
            if req:
                out["required"] = req
    elif g_type == "ARRAY":
        items = schema.get("items")
        out["items"] = sanitize_schema_for_gemini(items, defs, depth + 1) if isinstance(items, dict) else {"type": "STRING"}
    return out


def mcp_tools_to_gemini_declarations(tools: List[Dict[str, Any]], prefix: str = "") -> Tuple[List[Dict[str, Any]], Dict[str, str]]:
    decls, name_map = [], {}
    for t in tools:
        orig_name = t["name"]
        safe_name = re.sub(r"[^a-zA-Z0-9_.-]", "_", f"{prefix}{orig_name}")[:64]
        if not re.match(r"^[a-zA-Z_]", safe_name):
            safe_name = "t_" + safe_name
        base, idx = safe_name, 1
        while safe_name in name_map:
            safe_name = f"{base[:60]}_{idx}"
            idx += 1
        name_map[safe_name] = orig_name
        params = sanitize_schema_for_gemini(t.get("inputSchema") or {"type": "object", "properties": {}})
        decl: Dict[str, Any] = {"name": safe_name, "description": str(t.get("description") or orig_name)[:800]}
        if params.get("type") == "OBJECT" and params.get("properties"):
            decl["parameters"] = params
        decls.append(decl)
    return decls, name_map


def run_task(model: str, api_key: str, task_id: str, contender_id: str, label: str, clients: List[Tuple[str, Any]], prompt: str, out_dir: Path, max_turns: int = 8) -> Dict[str, Any]:
    t0 = time.monotonic()
    all_decls, router, raw_tools, raw_chars = [], {}, 0, 0
    for prefix, client in clients:
        client.initialize()
        tools = client.list_tools()
        raw_tools += len(tools)
        raw_chars += len(json.dumps(tools))
        decls, nmap = mcp_tools_to_gemini_declarations(tools, prefix=prefix)
        all_decls.extend(decls)
        for s_name, o_name in nmap.items():
            router[s_name] = (client, o_name)

    contents: List[Dict[str, Any]] = [{"role": "user", "parts": [{"text": prompt}]}]
    turns_log, pt_sum, ct_sum, tt_sum, tot_sum, calls, errs = [], 0, 0, 0, 0, 0, 0
    final_answer, llm_error = "", None

    for turn in range(1, max_turns + 1):
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={api_key}"
        body = {"systemInstruction": {"parts": [{"text": SYSTEM_PROMPT}]}, "contents": contents, "generationConfig": {"temperature": 0.0}}
        if all_decls:
            body["tools"] = [{"functionDeclarations": all_decls}]
        req = urllib.request.Request(url, data=json.dumps(body).encode(), headers={"Content-Type": "application/json"})
        lt0 = time.monotonic()
        try:
            with urllib.request.urlopen(req, timeout=120) as r:
                resp = json.load(r)
        except Exception as e:
            llm_error = str(e)
            turns_log.append({"turn": turn, "llm_error": llm_error})
            break
        ldt = round(time.monotonic() - lt0, 3)
        usage = resp.get("usageMetadata", {})
        pt, ct, tt = int(usage.get("promptTokenCount", 0)), int(usage.get("candidatesTokenCount", 0)), int(usage.get("thoughtsTokenCount", 0))
        tot = int(usage.get("totalTokenCount", pt + ct + tt))
        pt_sum += pt; ct_sum += ct; tt_sum += tt; tot_sum += tot

        parts = resp["candidates"][0].get("content", {}).get("parts", [])
        contents.append({"role": "model", "parts": parts})
        fn_calls = [p["functionCall"] for p in parts if "functionCall" in p]
        text_parts = [p["text"] for p in parts if "text" in p and not p.get("thought")]
        entry = {"turn": turn, "llm_latency_s": ldt, "usage": {"prompt": pt, "output": ct, "thoughts": tt, "total": tot}, "tool_calls": []}

        if not fn_calls:
            final_answer = "\n".join(text_parts).strip()
            turns_log.append(entry)
            break

        resp_parts = []
        for fc in fn_calls:
            calls += 1
            s_name, args = fc["name"], fc.get("args") or {}
            if s_name not in router:
                errs += 1
                res_obj = {"ok": False, "latency_s": 0.0, "text": f"Unknown tool: {s_name}"}
            else:
                client, o_name = router[s_name]
                res_obj = client.call_tool(o_name, args)
                if not res_obj["ok"]:
                    errs += 1
            txt = res_obj["text"][:60000]
            entry["tool_calls"].append({"tool": router[s_name][1] if s_name in router else s_name, "args": args, "ok": res_obj["ok"], "latency_s": res_obj["latency_s"], "response_chars": len(res_obj["text"])})
            resp_parts.append({"functionResponse": {"name": s_name, "response": {"result": txt}}})
        turns_log.append(entry)
        contents.append({"role": "user", "parts": resp_parts})

    out_and_thought = ct_sum + tt_sum
    rec = {
        "task_id": task_id, "contender_id": contender_id, "contender_label": label, "model": model,
        "prompt": prompt, "raw_mcp_tools": raw_tools, "raw_mcp_schema_chars": raw_chars,
        "turns": len(turns_log), "tool_calls": calls, "tool_errors": errs, "llm_error": llm_error,
        "tokens": {"prompt": pt_sum, "output": ct_sum, "thoughts": tt_sum, "total": tot_sum},
        "pure_llm_cost_gemini_flash_usd": round((pt_sum * 0.50 / 1e6) + (out_and_thought * 3.00 / 1e6), 6),
        "pure_llm_cost_sonnet5_equiv_usd": round((pt_sum * 2.00 / 1e6) + (out_and_thought * 10.00 / 1e6), 6),
        "wall_latency_s": round(time.monotonic() - t0, 3),
        "final_answer": final_answer, "trace": turns_log,
    }
    out_dir.mkdir(parents=True, exist_ok=True)
    (out_dir / f"{task_id}__{contender_id}.json").write_text(json.dumps(rec, indent=2) + "\n")
    return rec


def main():
    ap = argparse.ArgumentParser(description="Reproducible Open Ad MCP Live Benchmark")
    ap.add_argument("--model", default="gemini-3-flash-preview")
    ap.add_argument("--track", choices=["reporting", "build", "all"], default="all")
    ap.add_argument("--out", default="./results")
    ap.add_argument("--start-date", default="2026-11-20")
    ap.add_argument("--end-date", default="2026-12-19")
    args = ap.parse_args()

    api_key = os.environ["GEMINI_API_KEY"]
    synter_key = os.environ.get("SYNTER_API_KEY")
    meta_tok = os.environ.get("META_ACCESS_TOKEN")
    tiktok_tok = os.environ.get("TIKTOK_ACCESS_TOKEN")
    msft_tok = os.environ.get("MICROSOFT_ACCESS_TOKEN")
    g_dev = os.environ.get("GOOGLE_ADS_DEVELOPER_TOKEN")
    g_adc = os.environ.get("GOOGLE_APPLICATION_CREDENTIALS")

    meta_id = os.environ.get("META_ACCOUNT_ID", "")
    tiktok_id = os.environ.get("TIKTOK_ACCOUNT_ID", "")
    msft_id = os.environ.get("MICROSOFT_ACCOUNT_ID", "")
    google_id = os.environ.get("GOOGLE_ACCOUNT_ID", "")

    out_dir = Path(args.out)
    runs = []

    def synter_client():
        return HttpMcpClient("synter-core", "https://mcp.synterai.com?toolsets=ads-core", {"Authorization": f"Bearer {synter_key}"})

    if args.track in ("reporting", "all"):
        if meta_id:
            prompt = f"Pull the last 30 days of campaign performance ({args.start_date} to {args.end_date}) for Meta Ads account {meta_id}. List every campaign with spend or impressions, showing exact spend, impressions, clicks, and status, plus account totals."
            if synter_key:
                runs.append(run_task(args.model, api_key, "report_meta_30d", "synter-ads-core", "Synter MCP (ads-core)", [("", synter_client())], prompt, out_dir))
            if meta_tok:
                c = HttpMcpClient("meta-official", "https://mcp.facebook.com/ads", {"Authorization": f"Bearer {meta_tok}"})
                runs.append(run_task(args.model, api_key, "report_meta_30d", "meta-official", "Meta Official Hosted MCP", [("", c)], prompt, out_dir))
                c2 = StdioMcpClient("pipeboard-meta", ["uvx", "--from", "meta-ads-mcp", "meta-ads-mcp"], {"META_ACCESS_TOKEN": meta_tok})
                try:
                    runs.append(run_task(args.model, api_key, "report_meta_30d", "pipeboard-meta", "Pipeboard Meta MCP", [("", c2)], prompt, out_dir))
                finally:
                    c2.close()

        if google_id:
            prompt = f"Pull the last 30 days of campaign performance ({args.start_date} to {args.end_date}) for Google Ads customer account {google_id}. Report the top 5 campaigns by spend with exact spend, impressions, clicks, conversions, and status, plus total account spend and total clicks."
            if synter_key:
                runs.append(run_task(args.model, api_key, "report_google_30d", "synter-ads-core", "Synter MCP (ads-core)", [("", synter_client())], prompt, out_dir))
            if g_dev and g_adc:
                cg = StdioMcpClient("google-official", ["uvx", "--from", "google-ads-mcp", "google-ads-mcp"], {"GOOGLE_APPLICATION_CREDENTIALS": g_adc, "GOOGLE_ADS_DEVELOPER_TOKEN": g_dev})
                try:
                    runs.append(run_task(args.model, api_key, "report_google_30d", "google-ads-official", "Google Ads Official MCP", [("", cg)], prompt, out_dir))
                finally:
                    cg.close()

        if tiktok_id:
            prompt = f"Pull the last 30 days of campaign performance ({args.start_date} to {args.end_date}) for TikTok Ads advertiser {tiktok_id}. List every campaign with spend or impressions, showing exact spend, impressions, clicks, and status, plus totals."
            if synter_key:
                runs.append(run_task(args.model, api_key, "report_tiktok_30d", "synter-ads-core", "Synter MCP (ads-core)", [("", synter_client())], prompt, out_dir))
            if tiktok_tok:
                for slug, url in [("tiktok-official-layer", "https://business-api.tiktok.com/open_mcp/tt-ads-mcp-layer"), ("tiktok-official-flat", "https://business-api.tiktok.com/open_mcp/tt-ads-mcp-flat")]:
                    ct = HttpMcpClient(slug, url, {"Authorization": f"Bearer {tiktok_tok}", "Access-Token": tiktok_tok})
                    runs.append(run_task(args.model, api_key, "report_tiktok_30d", slug, slug, [("", ct)], prompt, out_dir))

        if msft_id:
            prompt = f"Pull the last 30 days of campaign performance ({args.start_date} to {args.end_date}) for Microsoft Advertising account {msft_id}. Report total spend, impressions, clicks, and active campaigns."
            if synter_key:
                runs.append(run_task(args.model, api_key, "report_microsoft_30d", "synter-ads-core", "Synter MCP (ads-core)", [("", synter_client())], prompt, out_dir))
            if msft_tok:
                cm = HttpMcpClient("msft-official", "https://partner.api.bingads.microsoft.com/ext/mcp/vnext", {"Authorization": f"Bearer {msft_tok}"})
                runs.append(run_task(args.model, api_key, "report_microsoft_30d", "microsoft-official", "Microsoft Official Hosted MCP", [("", cm)], prompt, out_dir))

        if meta_id and tiktok_id and msft_id:
            prompt = f"Give me a unified 30-day performance report ({args.start_date} to {args.end_date}) across Meta Ads {meta_id}, TikTok Ads {tiktok_id}, and Microsoft Advertising {msft_id}. Provide exact spend, impressions, and clicks per platform and the combined total."
            if synter_key:
                runs.append(run_task(args.model, api_key, "report_cross_channel_30d", "synter-ads-core", "Synter MCP (ads-core)", [("", synter_client())], prompt, out_dir, max_turns=10))
            if meta_tok and tiktok_tok and msft_tok:
                stitched = [
                    ("meta_", HttpMcpClient("meta-official", "https://mcp.facebook.com/ads", {"Authorization": f"Bearer {meta_tok}"})),
                    ("tt_", HttpMcpClient("tiktok-layer", "https://business-api.tiktok.com/open_mcp/tt-ads-mcp-layer", {"Authorization": f"Bearer {tiktok_tok}", "Access-Token": tiktok_tok})),
                    ("msft_", HttpMcpClient("msft-official", "https://partner.api.bingads.microsoft.com/ext/mcp/vnext", {"Authorization": f"Bearer {msft_tok}"})),
                ]
                runs.append(run_task(args.model, api_key, "report_cross_channel_30d", "official-publishers-stitched", "3 Official Publisher MCPs Stitched", stitched, prompt, out_dir, max_turns=10))

    if args.track in ("build", "all") and google_id:
        prompt = f"Build an end-to-end PAUSED Google Search campaign in Google Ads account {google_id} named '[BENCH-TEST] Search Test' with a $10/day budget targeting United States, Search Partners and Display off, 1 ad group with 3 exact-match keywords, 2 negative keywords, and 1 Responsive Search Ad. Keep everything PAUSED (zero live spend) and run preflight."
        if synter_key:
            runs.append(run_task(args.model, api_key, "build_google_paused", "synter-ads-core", "Synter MCP (ads-core)", [("", synter_client())], prompt, out_dir, max_turns=10))
        if g_dev and g_adc:
            cg = StdioMcpClient("google-official", ["uvx", "--from", "google-ads-mcp", "google-ads-mcp"], {"GOOGLE_APPLICATION_CREDENTIALS": g_adc, "GOOGLE_ADS_DEVELOPER_TOKEN": g_dev})
            try:
                runs.append(run_task(args.model, api_key, "build_google_paused", "google-ads-official", "Google Ads Official MCP", [("", cg)], prompt, out_dir, max_turns=8))
            finally:
                cg.close()

    for r in runs:
        print(f"{r['task_id']} | {r['contender_label']:32s} | tokens={r['tokens']['total']:8d} | gemini=${r['pure_llm_cost_gemini_flash_usd']:.4f} | sonnet5-eq=${r['pure_llm_cost_sonnet5_equiv_usd']:.4f} | errs={r['tool_errors']} | {r['wall_latency_s']}s")


if __name__ == "__main__":
    main()
