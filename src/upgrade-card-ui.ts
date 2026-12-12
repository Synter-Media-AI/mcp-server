// Self-contained MCP App (ui://synter/upgrade-card). No external scripts,
// fonts, images or network access. Everything goes through the host's
// JSON-RPC bridge: ui/initialize, ui/open-link, ui/message.
import { SYNTER_MARK_DATA_URI } from "./brand.js";

export const UPGRADE_CARD_HTML = String.raw`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; connect-src 'none'; frame-src 'none'; font-src 'none'">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Synter</title>
<style>
:root{color-scheme:light dark;font-family:var(--font-sans,system-ui,-apple-system,sans-serif);color:var(--color-text-primary,light-dark(#141413,#f5f5f4));background:transparent}
*{box-sizing:border-box}
body{margin:0;padding:12px}
.card{border:1px solid var(--color-border-primary,light-dark(#e5e5e4,#303036));border-radius:12px;padding:14px 16px;background:var(--color-background-secondary,light-dark(#fafaf9,#202024));display:flex;flex-direction:column;gap:12px}
.head{display:flex;align-items:center;gap:10px}
.mark{width:32px;height:32px;border-radius:8px;object-fit:contain;background:#fff;border:1px solid var(--color-border-primary,#e5e5e4);padding:4px;flex-shrink:0}
h1{margin:0;font-size:15px;font-weight:600;line-height:1.3}
p{margin:0;font-size:13px;line-height:1.45;color:var(--color-text-secondary,light-dark(#52525b,#a1a1aa))}
.plans{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px}
.plan{border:1px solid var(--color-border-primary,light-dark(#e5e5e4,#303036));border-radius:10px;padding:10px 12px;display:flex;flex-direction:column;gap:6px;background:var(--color-background-primary,light-dark(#fff,#18181b))}
.plan.rec{border-color:light-dark(#18181b,#fafafa)}
.plan .n{font-size:13px;font-weight:600}
.plan .pr{font-size:18px;font-weight:700}
.plan .inc{font-size:12px;color:var(--color-text-secondary,light-dark(#52525b,#a1a1aa))}
button{font:inherit;font-size:13px;font-weight:500;cursor:pointer;border-radius:8px;padding:8px 12px;border:1px solid transparent}
.primary{background:light-dark(#18181b,#fafafa);color:light-dark(#fafafa,#18181b)}
.secondary{background:transparent;color:inherit;border-color:var(--color-border-primary,light-dark(#d4d4d8,#3f3f46))}
.link{background:none;border:0;padding:0;font-size:12px;text-decoration:underline;color:var(--color-text-secondary,light-dark(#52525b,#a1a1aa));align-self:flex-start}
.works{font-size:12px;line-height:1.45;padding:8px 10px;border-radius:8px;background:light-dark(#f0fdf4,#052e16);color:light-dark(#166534,#bbf7d0)}
pre{margin:0;max-height:180px;overflow:auto;font-size:11px;padding:8px;border-radius:8px;background:light-dark(#f4f4f5,#111113);white-space:pre-wrap;word-break:break-word}
.lbl{font-size:12px;font-weight:600}
.status{font-size:12px;color:var(--color-text-secondary,light-dark(#52525b,#a1a1aa))}
.status.ok{color:light-dark(#15803d,#4ade80);font-weight:600}
.row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.hidden{display:none}
</style>
</head>
<body>
<div class="card" id="card" role="region" aria-label="Synter upgrade card">
  <div class="head"><img class="mark" alt="Synter" width="32" height="32" src="__SYNTER_MARK__"><h1 id="title">Synter</h1></div>
  <p id="message"></p>
  <button id="primary" class="primary hidden" type="button"></button>
  <div id="plans" class="plans"></div>
  <div id="works" class="works"></div>
  <div id="preview" class="hidden"><div class="lbl" id="plabel"></div><pre id="pbody"></pre></div>
  <div class="row"><button id="resume" class="secondary hidden" type="button">I upgraded, continue</button><button id="custom" class="link hidden" type="button">Need more? Talk to sales</button></div>
  <div id="status" class="status" role="status"></div>
</div>
<script>
(function(){
  var nextId = 1, pending = {}, model = null, hostOrigin = '*';
  var $ = function(id){ return document.getElementById(id); };
  function send(msg){ var m = { jsonrpc: '2.0' }; for (var k in msg) m[k] = msg[k]; window.parent.postMessage(m, hostOrigin); }
  function request(method, params){
    return new Promise(function(resolve, reject){
      var id = nextId++;
      var t = setTimeout(function(){ delete pending[id]; reject(new Error('Host request timed out')); }, 30000);
      pending[id] = { resolve: resolve, reject: reject, timer: t };
      send({ id: id, method: method, params: params });
    });
  }
  function resize(){ send({ method: 'ui/notifications/size-changed', params: { height: document.documentElement.scrollHeight } }); }
  function setStatus(text, ok){ var el = $('status'); el.textContent = text || ''; el.className = 'status' + (ok ? ' ok' : ''); resize(); }
  function safeUrl(u){ try { var p = new URL(u); return p.protocol === 'https:' || p.protocol === 'http:' ? p.toString() : null; } catch (e) { return null; } }
  function openLink(url){
    var s = safeUrl(url); if (!s) return;
    request('ui/open-link', { url: s }).then(function(){
      $('resume').classList.remove('hidden');
      setStatus('Finish checkout in your browser, then press "I upgraded, continue".');
    }).catch(function(){ setStatus('Your client blocked the popup. Copy this link: ' + s); });
  }
  function resumeText(){
    var r = model && model.retry;
    return 'I upgraded my Synter plan. ' + (r ? 'Please run ' + r.tool + ' again with the same settings.' : 'Please continue.');
  }
  function render(){
    if (!model) return;
    $('title').textContent = model.title || 'Synter';
    $('message').textContent = model.message || '';
    var pb = $('primary');
    if (model.primary && model.primary.url) { pb.textContent = model.primary.label; pb.classList.remove('hidden'); pb.onclick = function(){ openLink(model.primary.url); }; }
    else pb.classList.add('hidden');
    var plans = $('plans'); plans.textContent = '';
    var custom = null;
    (model.plans || []).forEach(function(p, i){
      if (p.id === 'CUSTOM') { custom = p; return; }
      var c = document.createElement('div'); c.className = 'plan' + (i === 0 ? ' rec' : '');
      var n = document.createElement('div'); n.className = 'n'; n.textContent = p.name; c.appendChild(n);
      var pr = document.createElement('div'); pr.className = 'pr'; pr.textContent = p.price; c.appendChild(pr);
      var inc = document.createElement('div'); inc.className = 'inc'; inc.textContent = p.included; c.appendChild(inc);
      var b = document.createElement('button'); b.type = 'button'; b.className = i === 0 && !model.primary ? 'primary' : 'secondary'; b.textContent = p.ctaLabel;
      b.onclick = function(){ openLink(p.url); }; c.appendChild(b);
      plans.appendChild(c);
    });
    var cb = $('custom');
    if (custom) { cb.classList.remove('hidden'); cb.onclick = function(){ openLink(custom.url); }; } else cb.classList.add('hidden');
    $('works').textContent = 'Still works: ' + (model.stillWorks || '');
    if (model.preview) {
      $('preview').classList.remove('hidden');
      $('plabel').textContent = 'Preview of ' + model.preview.tool + ' (dry run, $0.00, nothing changed)';
      $('pbody').textContent = String(model.preview.result || '').slice(0, 4000);
    } else $('preview').classList.add('hidden');
    $('resume').onclick = function(){
      request('ui/message', { role: 'user', content: [{ type: 'text', text: resumeText() }] })
        .then(function(){ setStatus('Asked the agent to continue.', true); })
        .catch(function(){ setStatus('Tell the agent you upgraded and it will continue.'); });
    };
    resize();
  }
  window.addEventListener('message', function(ev){
    var msg = ev.data; if (!msg || msg.jsonrpc !== '2.0') return;
    if (msg.id !== undefined && !msg.method) {
      var p = pending[msg.id]; if (!p) return; clearTimeout(p.timer); delete pending[msg.id];
      if (msg.error) p.reject(new Error(msg.error.message || 'error')); else p.resolve(msg.result);
      return;
    }
    if (msg.method === 'ui/notifications/tool-result') {
      var r = msg.params; var sc = r && r.structuredContent;
      if (sc && sc.schema === 'synter.upgrade_card.v1') { model = sc; render(); }
    } else if (msg.method === 'ui/resource-teardown' && msg.id !== undefined) {
      send({ id: msg.id, result: {} });
    }
  });
  request('ui/initialize', { appInfo: { name: 'Synter upgrade card', version: '1.0.0' }, appCapabilities: { availableDisplayModes: ['inline'] }, protocolVersion: '2026-01-26' })
    .then(function(){ send({ method: 'ui/notifications/initialized', params: {} }); resize(); })
    .catch(function(){});
})();
</script>
</body>
</html>`.replace('__SYNTER_MARK__', SYNTER_MARK_DATA_URI);
