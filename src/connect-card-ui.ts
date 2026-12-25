// Self-contained MCP App (ui://synter/connect-card). No external scripts, fonts
// or network access. The only remote loads are the platform logos from
// https://synterai.com, which the resource declares in `_meta.ui.csp`.
// Everything the card does goes through the host's JSON-RPC bridge:
//   ui/initialize, ui/open-link, ui/message, tools/call.
import { SYNTER_MARK_DATA_URI } from "./brand.js";

export const CONNECT_CARD_HTML = String.raw`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src https://synterai.com data:; connect-src 'none'; frame-src 'none'; font-src 'none'">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Synter</title>
<style>
:root{color-scheme:light dark;font-family:var(--font-sans,system-ui,-apple-system,sans-serif);color:var(--color-text-primary,light-dark(#141413,#f5f5f4));background:transparent}
*{box-sizing:border-box}
body{margin:0;padding:12px}
.card{border:1px solid var(--color-border-primary,light-dark(#e5e5e4,#303036));border-radius:12px;padding:14px 16px;background:var(--color-background-secondary,light-dark(#fafaf9,#202024));display:flex;flex-direction:column;gap:12px}
.head{display:flex;align-items:center;gap:10px}
.logo{width:32px;height:32px;border-radius:8px;object-fit:contain;background:#fff;border:1px solid var(--color-border-primary,#e5e5e4);padding:3px;flex-shrink:0}
h1{margin:0;font-size:15px;font-weight:600;line-height:1.3}
p{margin:0;font-size:13px;line-height:1.45;color:var(--color-text-secondary,light-dark(#52525b,#a1a1aa))}
button{font:inherit;font-size:13px;font-weight:500;cursor:pointer;border-radius:8px;padding:9px 14px;border:1px solid transparent}
button:disabled{opacity:.55;cursor:not-allowed}
.primary{background:light-dark(#18181b,#fafafa);color:light-dark(#fafafa,#18181b);align-self:flex-start}
.secondary{background:transparent;color:inherit;border-color:var(--color-border-primary,light-dark(#d4d4d8,#3f3f46))}
.status{font-size:12px;color:var(--color-text-secondary,light-dark(#52525b,#a1a1aa))}
.status.ok{color:light-dark(#15803d,#4ade80);font-weight:600}
.row{display:flex;align-items:center;gap:10px;padding:8px 0;border-top:1px solid var(--color-border-primary,light-dark(#ececeb,#2c2c32))}
.row:first-of-type{border-top:0}
.row .name{flex:1;font-size:13px}
.row .logo{width:24px;height:24px}
.tag{font-size:11px;font-weight:600;color:light-dark(#15803d,#4ade80)}
.hidden{display:none}
</style>
</head>
<body>
<div class="card" id="card" role="region" aria-label="Synter connect card">
  <div class="head"><div id="logo-slot"></div><h1 id="title">Synter</h1></div>
  <p id="message"></p>
  <div id="list"></div>
  <button id="cta" class="primary hidden" type="button"></button>
  <div id="status" class="status" role="status"></div>
</div>
<script>
(function(){
  var SYNTER_MARK = '__SYNTER_MARK__';
  var nextId = 1, pending = {}, model = null, hostOrigin = '*', pollTimer = null, polls = 0;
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
  function safeUrl(u){ try { var p = new URL(u); return (p.protocol === 'https:' || p.protocol === 'http:') ? p.toString() : null; } catch (e) { return null; } }
  function logoEl(src, label, cls){
    var s = safeUrl(src);
    if (s && s.indexOf('https://synterai.com/') === 0) {
      var img = document.createElement('img'); img.className = cls || 'logo'; img.alt = label || ''; img.src = s; return img;
    }
    var m = document.createElement('img'); m.className = cls || 'logo'; m.alt = 'Synter'; m.src = SYNTER_MARK; return m;
  }
  function openLink(url, after){
    var s = safeUrl(url); if (!s) return;
    request('ui/open-link', { url: s }).then(function(){ if (after) after(); }).catch(function(){
      setStatus('Your client blocked the popup. Copy this link: ' + s);
    });
  }
  function resumeText(){
    var r = model && model.retry;
    var label = model && model.platform ? model.platform.label : 'the platform';
    return 'I connected ' + label + '. ' + (r ? 'Please run ' + r.tool + ' again.' : 'Please continue.');
  }
  function checkConnected(platformId){
    return request('tools/call', { name: 'connect_platform', arguments: { platform: platformId } }).then(function(res){
      var sc = res && res.structuredContent;
      return !!(sc && sc.kind === 'connected');
    });
  }
  function startPolling(platformId){
    if (pollTimer || !model || !model.canPoll) return;
    setStatus('Waiting for the connection to finish in your browser...');
    pollTimer = setInterval(function(){
      polls++;
      if (polls > 75) { clearInterval(pollTimer); pollTimer = null; setStatus('Still waiting. Once you are done, ask me to retry.'); return; }
      checkConnected(platformId).then(function(ok){
        if (!ok) return;
        clearInterval(pollTimer); pollTimer = null;
        $('cta').classList.add('hidden');
        setStatus('Connected.', true);
        request('ui/message', { role: 'user', content: [{ type: 'text', text: resumeText() }] }).catch(function(){});
      }).catch(function(){});
    }, 4000);
  }
  function render(){
    if (!model) return;
    $('title').textContent = model.title || 'Synter';
    $('message').textContent = model.message || '';
    var slot = $('logo-slot'); slot.textContent = '';
    slot.appendChild(logoEl(model.platform && model.platform.logo, (model.platform && model.platform.label) || 'Synter'));
    var list = $('list'); list.textContent = '';
    var cta = $('cta');
    if (model.kind === 'platform_list' && model.platforms) {
      cta.classList.add('hidden');
      model.platforms.forEach(function(p){
        var row = document.createElement('div'); row.className = 'row';
        row.appendChild(logoEl(p.logo, p.label, 'logo'));
        var n = document.createElement('div'); n.className = 'name'; n.textContent = p.label; row.appendChild(n);
        if (p.connected === true) { var t = document.createElement('span'); t.className = 'tag'; t.textContent = 'Connected'; row.appendChild(t); }
        else {
          var b = document.createElement('button'); b.className = 'secondary'; b.type = 'button'; b.textContent = p.ctaLabel;
          b.onclick = function(){ openLink(p.url, function(){ startPolling(p.id); }); };
          row.appendChild(b);
        }
        list.appendChild(row);
      });
    } else if (model.url && model.ctaLabel) {
      var isNativeHost = !!(model.isNativeApp === true || model.hostSurface === 'synter' || model.hostSurface === 'synter-app' || model.hostSurface === 'campaign-ide');
      cta.textContent = model.ctaLabel; cta.classList.remove('hidden');
      cta.onclick = function(){
        openLink(model.url, function(){
          if (model.kind === 'connect_platform' && model.platform) startPolling(model.platform.id);
          else if (isNativeHost) setStatus('Finish signing in or connecting the account, then continue here.');
          else setStatus('Add the key to SYNTER_API_KEY in your MCP client config, then restart it.');
        });
      };
    } else { cta.classList.add('hidden'); }
    if (model.kind === 'connected') setStatus('Connected.', true);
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
      if (sc && sc.schema === 'synter.connect_card.v1') { model = sc; render(); }
    } else if (msg.method === 'ui/resource-teardown' && msg.id !== undefined) {
      if (pollTimer) clearInterval(pollTimer); send({ id: msg.id, result: {} });
    }
  });
  request('ui/initialize', { appInfo: { name: 'Synter connect card', version: '1.0.0' }, appCapabilities: { availableDisplayModes: ['inline'] }, protocolVersion: '2026-01-26' })
    .then(function(){ send({ method: 'ui/notifications/initialized', params: {} }); resize(); })
    .catch(function(){});
})();
</script>
</body>
</html>`.replace('__SYNTER_MARK__', SYNTER_MARK_DATA_URI);
