import { isDeepStrictEqual } from "node:util";
import {
  campaignPanels,
  normalizeAccountId,
  scopeCampaignRows,
} from "./campaign-panel.js";
import { SYNTER_MARK_DATA_URI } from "./brand.js";

export const CAMPAIGN_MIME = "text/html;profile=mcp-app";
export const CAMPAIGN_URI = "ui://synter/thread-result";
type Data = Record<string, unknown>;
function object(value: unknown): Data {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Data)
    : {};
}

function money(amount: number, currency: string) {
  const n = amount.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  if (currency === "USD") return "$" + n;
  if (currency === "EUR") return "€" + n;
  if (currency === "GBP") return "£" + n;
  return /^[A-Z]{3}$/.test(currency)
    ? n + " " + currency
    : n + " (currency unavailable)";
}

function escapeText(text: string) {
  return text.replace(
    /[&<>\\|*[\]~\x60]/g,
    (c) => "&#" + c.charCodeAt(0) + ";",
  );
}

export function campaignResult(
  result: Data,
  args: Data,
  apps: boolean,
  demo: boolean,
) {
  let data = result;
  // The script transport can wrap the same inventory in result.parsed.
  for (let i = 0; i < 5; i++) {
    if (data.error || data.success === false || data.isError) return;
    demo ||= Boolean(data.demo || data.sandbox || data.dry_run);
    if (Array.isArray(data.campaigns)) break;
    let next = data.parsed ?? data.result ?? data.output ?? data.data;
    if (typeof next === "string") {
      try {
        next = JSON.parse(next);
      } catch {
        return;
      }
    }
    data = object(next);
  }
  if (!Array.isArray(data.campaigns)) return;
  const inventory = scopeCampaignRows(data.campaigns, data, args);
  // Discard malformed or foreign records before returning either representation.
  const valid: unknown[] = [];
  const panels: ReturnType<typeof campaignPanels> = [];
  const scopeId = data.account_id ?? args.account_id;
  let confirmedScope = scopeId != null;
  let omitted = 0;
  for (const row of inventory) {
    const [panel] = campaignPanels([row], data, args, demo, money, (s) => s);
    if (!panel) {
      omitted++;
      continue;
    }
    if (
      panel.unconfirmed ||
      panel.account !== normalizeAccountId(panel.platform, String(scopeId))
    ) {
      confirmedScope = false;
    }
    valid.push(row);
    if (panels.length < 12) panels.push(panel);
  }
  // A legitimate empty account is distinct from unverified records.
  // Withhold unmatched data, and show an explicit partial read in both clients.
  // Keep provider pagination only for confirmed account pages. Totals
  // covering discarded records cannot describe the displayed results.
  const sameAccount = confirmedScope && valid.length > 0;
  // Rebuild from the scoped inventory whenever any nested record was removed.
  const partial = omitted > 0 || !isDeepStrictEqual(valid, data.campaigns);
  const machine = partial
    ? {
        ...(typeof data.success === "boolean" ? { success: data.success } : {}),
        ...(sameAccount
          ? {
              account_id: scopeId,
              has_more: data.has_more,
              next_cursor: data.next_cursor,
            }
          : {}),
        campaigns: valid,
        omitted,
        partial: true,
        sandbox: demo,
      }
    : result;
  const lines = [
    demo ? "**Campaigns · Sample data**" : "**Campaigns · Snapshot**",
  ];
  for (const p of panels) {
    lines.push(
      "",
      "**" +
        escapeText(p.name) +
        "** · " +
        p.platform +
        (!p.account
          ? " · Account unavailable"
          : p.unconfirmed
            ? " · Requested account (unconfirmed) "
            : " · Account ") +
        p.account +
        " · Campaign " +
        p.id +
        " · " +
        (p.currency || "Currency unavailable"),
    );
    for (const [heading, fields] of Object.entries(p.sections)) {
      const pairs = Object.entries(fields).map(
        ([k, v]) => escapeText(k.replaceAll("_", " ")) + " = " + escapeText(v),
      );
      lines.push(
        "- **" +
          escapeText(heading) +
          "** · " +
          (pairs.join(" · ") || "Not returned"),
      );
    }
  }
  if (partial) lines.push("Unmatched records omitted. Results are partial.");
  if (panels.length < valid.length || data.has_more || data.truncated)
    lines.push(
      "Showing " + panels.length + " campaigns. More results may be available.",
    );
  if (!inventory.length) lines.push("No campaigns matched this request.");
  if (panels.length && !demo && panels.every((p) => !p.unconfirmed))
    lines.push(
      "",
      "Request a read-only refresh by platform, account and campaign ID. Ask for a draft before approving any change.",
    );
  const card = {
    campaign_panels: panels,
    total: valid.length,
    partial,
    omitted,
    rows: panels.map((p) => [p.name]),
    preview: demo,
  };
  return {
    content: [
      { type: "text" as const, text: JSON.stringify(machine, null, 2) },
      { type: "text" as const, text: lines.join("\n") },
    ],
    ...(apps
      ? {
          _meta: {
            ui: { resourceUri: CAMPAIGN_URI },
            "synter/thread-card": card,
          },
        }
      : {}),
  };
}

export const CAMPAIGN_HTML = String.raw`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<style>
:root{color-scheme:light dark;font:13px/1.5 system-ui;color:light-dark(#171a20,#efe3c8);background:light-dark(#f4f5f1,#16233a)}
*{box-sizing:border-box}body{margin:10px}header{display:flex;align-items:center;gap:8px}img{background:white;padding:2px;border-radius:4px}.sub{font-size:12px;color:light-dark(#495b50,#b0bfd3)}article{display:grid;gap:10px;margin-top:10px;grid-template-columns:minmax(0,1fr)}
.cp{background:var(--color-background-primary,light-dark(white,#0F1A2C));border:1px solid var(--color-border-primary,light-dark(#DCE1D9,#2A3B56));border-radius:10px;padding:12px;overflow-wrap:anywhere;font-variant-numeric:tabular-nums}
.cp summary{cursor:pointer}
.cp-stats,.cp-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,96px),1fr));gap:10px;margin-top:12px}
.cp-stats b{display:block}
.cp-grid{grid-template-columns:repeat(auto-fit,minmax(min(100%,248px),1fr));margin-bottom:10px}
.cp-grid section{border-top:1px solid var(--color-border-primary,light-dark(#DCE1D9,#2A3B56));padding-top:10px}
.cp dl{display:grid;grid-template-columns:2fr 3fr;gap:5px 8px;margin:7px 0}
.cp dd{margin:0}
.cp summary+.sub,.cp-actions{margin-top:12px}
.cp-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.cp label{max-width:100%}
.cp input,.cp select,.cp button{display:block;max-width:100%;font:inherit;padding:8px;border:1px solid var(--color-border-primary,light-dark(#A6B1A9,#758297));border-radius:7px;color:inherit;background:transparent}
.cp button{cursor:pointer}
.cp button:hover{background:var(--color-background-secondary,light-dark(#F4F5F1,#16233A))}
.cp-request{user-select:text}

</style></head><body><header><img alt="Synter" width="24" height="24" src="${SYNTER_MARK_DATA_URI}"><strong>Campaigns</strong></header>
<article aria-live="polite">Waiting for campaign results.</article>
<script>
"use strict";
const root=document.querySelector("article");
let host;
function add(parent,tag,text,className){
  const el=document.createElement(tag);
  if(className) el.className=className;
  if(text!==undefined) el.textContent=String(text);
  parent.appendChild(el);
  return el;
}
function humanizeLabel(k){
  if(/^(ctr|cpc|cpa|cpm|roas)$/.test(k))return k.toUpperCase();
  return k.replaceAll("_"," ").replace(/^./,c=>c.toUpperCase());
}
async function copyMarkdownText(text) {
  try{await navigator.clipboard.writeText(text);return true}catch{return false}
}
function send(data,origin){window.parent.postMessage({jsonrpc:"2.0",...data},origin)}
let allowMessage = false;
let requestId = 100;
const requests = new Map();

function campaignButton(parent, title, action) {
  const button = add(parent, "button", title);
  button.type = "button";
  button.onclick = action;
  return button;
}

function campaignRequest(parent, prompt) {
  parent.replaceChildren();
  add(parent, "p", prompt, "cp-request");
  const actions = add(parent, "div", undefined, "cp-actions");
  const status = add(parent, "span", "", "sub");
  status.setAttribute("role", "status");
  const fallback = "Send unavailable. Copy the request into chat.";
  if ((host && allowMessage) || typeof window.openai?.sendFollowUpMessage === "function") {
    const button = campaignButton(actions, "Send request to chat", async () => {
      if (button.disabled || !button.isConnected) return;
      button.disabled = true;
      const done = ok => {
        if (!button.isConnected) return;
        status.textContent = ok ? "Request sent to chat." : fallback;
      };
      if (host && allowMessage) {
        const id = ++requestId;
        requests.set(id, done);
        setTimeout(() => {
          if (requests.delete(id)) done(false);
        }, 15000);
        send({id, method:"ui/message", params:{role:"user", content:[{type:"text", text:prompt}]}}, host);
      } else {
        try {
          await window.openai.sendFollowUpMessage({prompt});
          done(true);
        } catch { done(false); }
      }
    });
  }
  campaignButton(actions, "Copy request", async () => {
    status.textContent = await copyMarkdownText(prompt) ? "Copied." : "Select the request above and copy it.";
  });
}

function campaignActions(parent, panel) {
  const {platform, account, id, currency, sections} = panel;
  const delivery = sections["Delivery & budget"];
  const token = /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,95}$/;
  if (panel.unconfirmed || panel.preview !== false || ![platform, account, id].every(s => typeof s === "string" && token.test(s))) {
    add(parent, "p", "Preview only. Changes unavailable.", "sub");
    return;
  }
  const scope = platform + " account " + account + ", campaign " + id;
  const actions = add(parent, "div", undefined, "cp-actions");
  const editor = add(parent, "div");
  const request = add(parent, "div");
  campaignButton(actions, "Refresh settings", () => {
    editor.replaceChildren();
    campaignRequest(request, "Read only. Refresh " + scope + " in this workspace. Confirm the account and campaign first. " +
      (platform === "LINKEDIN" ? "Use linkedin_ads_get_campaign_details and check its parent campaign group. " : "") +
      "Read budget, bids, delivery, targeting, exclusions, ad groups, ads, destinations, conversion settings and metrics. " +
      "Use get_ad_readback where supported. Verify with Ångström and show the evidence, including unavailable fields and previews. Stop on any scope mismatch. No writes or paid actions.");
  });
  const options = [];
  if (panel.canDraftBudget === true && /^[A-Z]{3}$/.test(currency) && delivery.daily_budget) options.push("Change daily budget");
  else if (delivery.effective_daily_budget || delivery.daily_budget) add(parent, "p", "Refresh to confirm campaign budget ownership and currency before proposing a budget.", "sub");
  if (/^(ACTIVE|ENABLED)$/i.test(delivery.status)) options.push("Pause campaign");
  if (/^PAUSED$/i.test(delivery.status)) options.push("Resume campaign");
  if (!options.length) return;
  campaignButton(actions, "Review a change", () => {
    request.replaceChildren();
    editor.replaceChildren();
    const controls = add(editor, "div", undefined, "cp-actions");
    const label = add(controls, "label", "Proposed action");
    const select = add(label, "select");
    options.forEach(item => add(select, "option", item));
    const budget = add(controls, "label", "New daily budget in " + currency);
    const amount = add(budget, "input");
    amount.inputMode = "decimal";
    const impact = add(editor, "p");
    impact.setAttribute("role", "status");
    const update = () => {
      request.replaceChildren();
      const change = select.value === "Change daily budget";
      budget.hidden = !change;
      const valid = /^\d{1,9}(\.\d{1,2})?$/.test(amount.value) && Number(amount.value) > 0;
      const proposed = change ? Number(amount.value).toFixed(2) + " " + currency : select.value;
      impact.textContent = (change ? delivery.daily_budget : delivery.status) + " → " +
        (change && !valid ? "Enter a positive amount with up to two decimals." : proposed);
      if (change && !valid) return;
      campaignRequest(request, "Draft only for " + scope + ". " +
        (change ? "Proposed daily budget " + proposed : proposed) + ". " +
        "Confirm workspace, account and campaign by fresh readback. Check eligibility, budget ownership, currency and spend impact. Stop on mismatch. Show the before and after for separate approval. Do not execute any change.");
    };
    amount.oninput = select.onchange = update;
    update();
    select.focus();
  });
}

function renderCampaignPanels(parent, card) {
  for (const panel of card.campaign_panels) {
    const box = add(parent, "details", undefined, "cp");
    const summary = add(box, "summary");
    add(summary, "strong", panel.name);
    const delivery = panel.sections["Delivery & budget"];
    const metrics = panel.sections.Measurement;
    add(summary, "span", undefined, "sub").textContent = " · " + (delivery.status ?? "Status unavailable");
    const stats = add(summary, "div", undefined, "cp-stats");
    for (const [label, value] of [["Spend", metrics.spend ?? metrics.cost], [delivery.daily_budget != null || delivery.effective_daily_budget == null ? "Daily budget" : "Effective daily", delivery.daily_budget ?? delivery.effective_daily_budget], ["Impressions", metrics.impressions], ["Clicks", metrics.clicks], ["CTR", metrics.ctr]]) {
      const item = add(stats, "div");
      add(item, "span", label, "sub");
      add(item, "b", value ?? "N/A");
    }
    add(box, "p", [panel.platform, (!panel.account ? "Account unavailable" : panel.unconfirmed ? "Requested account (unconfirmed) " : "Account ") + panel.account, "Campaign " + panel.id, panel.currency || "Currency unavailable"].join(" · "), "sub");
    const grid = add(box, "div", undefined, "cp-grid");
    for (const [heading, data] of Object.entries(panel.sections)) {
      const section = add(grid, "section");
      add(section, "strong", heading);
      if (!Object.keys(data).length) add(section, "p", "Not returned", "sub");
      else {
        const list = add(section, "dl");
        for (const [key, value] of Object.entries(data)) {
          add(list, "dt", humanizeLabel(key, card), "sub");
          add(list, "dd", value);
        }
      }
    }
    add(box, "p", "Snapshot only. Request fresh Ångström verification before acting.", "sub");
    campaignActions(box, panel);
  }
  if (card.total > card.rows.length) add(parent, "p", "Showing " + card.rows.length + " of " + card.total + " campaigns.", "foot");
}


window.addEventListener("message",event=>{
  const msg=event.data;
  if(event.source!==window.parent || msg?.jsonrpc!=="2.0")return;
  if(!host && msg.id===1 && msg.result && event.origin && event.origin!=="null"){
    host=event.origin;
    allowMessage=Boolean(msg.result.hostCapabilities?.message);
    send({method:"ui/notifications/initialized",params:{}},host);
    return;
  }
  if(!host || event.origin!==host)return;
  if(requests.has(msg.id) && !msg.method){
    requests.get(msg.id)(Boolean(msg.result && !msg.result.isError && !msg.error));
    requests.delete(msg.id);
  }
  if(msg.method==="ui/notifications/tool-input")root.textContent="Waiting for campaign results.";
  if(msg.method==="ui/notifications/tool-cancelled")root.textContent="Cancelled.";
  if(msg.method!=="ui/notifications/tool-result")return;
  root.replaceChildren();
  const card=msg.params?._meta?.["synter/thread-card"];
  if(msg.params?.isError || !Array.isArray(card?.campaign_panels)){
    add(root,"p","See the tool response in chat.");
    return;
  }
  add(root,"div",card.preview?"Sample data":"Snapshot","sub");
  if(card.partial)add(root,"p","Unmatched records omitted. Results are partial.","sub");
  if(!card.partial && !card.campaign_panels.length)add(root,"p","No campaigns matched this request.");
  renderCampaignPanels(root,card);
});
new ResizeObserver(()=>{if(host)send({method:"ui/notifications/size-changed",params:{height:document.body.scrollHeight}},host)}).observe(root);
send({id:1,method:"ui/initialize",params:{appInfo:{name:"Synter campaigns",version:"1.0"},appCapabilities:{},protocolVersion:"2026-01-26"}},"*");
</script></body></html>`;
