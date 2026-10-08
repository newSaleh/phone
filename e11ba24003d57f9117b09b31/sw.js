// عامل الخدمة لرابط المالك فقط (owner_boost، 2026-12-28): يفتح الصفحة فورًا من آخر نسخة محفوظة على الجوال ويحدّثها في الخلفية.
// نطاقه مجلد رابط المالك وحده؛ الصفحات المضمّنة وبقية الروابط لا يمسّها. إيقافه: owner_boost.retire() ينشر نسخة تلغي نفسها.
const C = 'alh-owner-v1', ROOT = new URL('./', self.location).href, KEY = ROOT + '__page';
const buildOf = t => { const m = t.match(/name="build" content="([0-9]+)"/); return m ? +m[1] : 0; };
const put = async t => (await caches.open(C)).put(KEY, new Response(t, {headers: {'Content-Type': 'text/html; charset=utf-8', 'X-Build': String(buildOf(t))}}));
const saved = async () => (await caches.open(C)).match(KEY);
// يجلب النسخة الجديدة ويتأكد أنها كاملة وأحدث قبل حفظها (نسخة ناقصة أو أقدم من CDN لا تستبدل السليمة)
const pull = async want => {
  const old = await saved(), have = old ? +old.headers.get('X-Build') : 0;
  if(want && have >= want) return have;
  const r = await fetch(ROOT + '?v=' + (want || Date.now()), {cache: 'no-store'}); if(!r.ok) return have;
  const t = await r.text(), b = buildOf(t);
  if(!b || b <= have || !/<\/html>\s*$/.test(t)) return have;
  await put(t); return b; };
const check = async () => { try { const r = await fetch(ROOT + 'v.json?' + Date.now(), {cache: 'no-store'}); if(r.ok) return await pull(+(await r.json()).b); } catch(_){} return 0; };
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => { for(const k of await caches.keys()) if(k.startsWith('alh-owner-') && k !== C) await caches.delete(k); await self.clients.claim(); })()));
self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url);
  if(q.method !== 'GET' || q.mode !== 'navigate' || u.origin + u.pathname !== ROOT) return;
  e.respondWith((async () => { const c = await saved(); if(c){ e.waitUntil(check()); return c; }
    const r = await fetch(q); if(r.ok){ const t = r.clone().text(); e.waitUntil(t.then(x => buildOf(x) ? put(x) : 0)); } return r; })());
});
self.addEventListener('message', e => { if(!e.data || e.data.t !== 'pull') return;
  e.waitUntil((async () => { let b = 0; try { b = await pull(+e.data.b || 0); } catch(_){} if(e.ports[0]) e.ports[0].postMessage({b}); })()); });
