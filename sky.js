// Live background. `data` comes from app.js: attack counts from my server, or the saved day if it is offline.
(() => {
const still = matchMedia('(prefers-reduced-motion: reduce)');
const sky = document.getElementById('sky'), s = sky.getContext('2d');
const globe = document.getElementById('globe'), g = globe.getContext('2d');
const SUN = getComputedStyle(document.documentElement).getPropertyValue('--shot').trim() || '255,207,31', rad = Math.PI / 180;

// Stars: fixed behind the whole page. They drift, move a little with scrolling, and link up near the pointer.
let W, H, stars = [], mouse = null;
function sizeSky() {
  const d = Math.min(devicePixelRatio, 1.5);
  W = innerWidth; H = innerHeight;
  sky.width = W * d; sky.height = H * d; s.setTransform(d, 0, 0, d, 0, 0);
  const n = Math.min(240, Math.round(W * H / 6500));
  if (stars.length !== n) stars = Array.from({length: n}, () => ({x: Math.random(), y: Math.random(), z: .25 + Math.random() ** 3 * .75, p: Math.random() * 6.3}));
}
function drawSky(t) {
  s.clearRect(0, 0, W, H);
  const near = [];
  for (const a of stars) {
    const x = (a.x * W + t * a.z * 2.2) % W, y = (((a.y * H - scrollY * a.z * .12) % H) + H) % H;
    s.fillStyle = `rgba(226,233,255,${(.3 + a.z * .55) * (.72 + .28 * Math.sin(t * .9 + a.p))})`;
    s.beginPath(); s.arc(x, y, .5 + a.z * 1.1, 0, 7); s.fill();
    if (mouse && Math.hypot(x - mouse.x, y - mouse.y) < 170) near.push([x, y]);
  }
  s.lineWidth = 1;
  near.forEach(([x, y], i) => near.slice(i + 1).forEach(([u, v]) => {
    const far = Math.hypot(x - u, y - v);
    if (far < 130) { s.strokeStyle = `rgba(${SUN},${.4 * (1 - far / 130)})`; s.beginPath(); s.moveTo(x, y); s.lineTo(u, v); s.stroke() }
  }));
}

// Globe: a rough hand-drawn outline of the continents (longitude, latitude), filled with dots.
const LAND = [
  [-168,66,-156,71,-128,70,-110,68,-95,72,-82,68,-94,60,-92,57,-82,54,-79,52,-77,60,-65,59,-56,52,-65,46,-70,43,-75,38,-81,31,-80,25,-83,29,-90,30,-97,27,-97,21,-94,18,-90,21,-87,20,-88,16,-83,14,-83,10,-78,8,-83,8,-92,14,-105,20,-112,28,-117,32,-124,40,-124,48,-132,56,-145,60,-155,58,-165,62],
  [-55,82,-20,81,-22,70,-43,60,-53,66,-58,75],
  [-78,8,-72,12,-60,9,-50,0,-35,-6,-39,-17,-48,-27,-58,-36,-65,-42,-68,-54,-74,-50,-72,-30,-70,-18,-81,-5],
  [-16,15,-17,21,-9,32,-5,36,10,37,20,31,33,31,43,12,51,12,40,-3,40,-15,32,-28,20,-35,12,-17,9,3,-7,4],
  [44,-24,47,-25,50,-15,44,-17],
  [-9,37,-9,43,-1,44,-4,48,2,51,8,54,10,57,13,55,20,55,24,59,30,60,22,60,22,65,17,61,12,56,5,59,12,66,25,71,42,67,60,69,75,73,105,78,140,73,180,69,178,63,163,60,156,51,155,59,140,58,135,45,129,42,129,35,126,35,125,40,121,39,122,31,118,24,109,21,109,12,105,9,100,13,103,2,98,9,97,17,90,22,80,13,77,8,72,20,66,25,57,26,49,30,56,24,59,22,52,15,43,13,35,28,35,36,27,37,23,37,19,42,13,45,18,40,16,38,10,44,3,43,-1,37],
  [-5,50,1,51,0,54,-3,58,-5,58,-3,54],[-10,52,-6,52,-6,55,-9,54],[-24,65,-14,65,-18,67],
  [131,32,136,34,141,36,142,44,140,41,136,36],[95,5,104,-5,106,-6,103,0],[105,-6,115,-8,106,-7.5],[109,1,117,7,118,1,115,-4,110,-3],[131,-1,141,-3,150,-10,140,-8],[120,18,122,18,126,7,122,10],
  [114,-22,122,-18,131,-12,136,-12,140,-17,142,-11,146,-19,153,-27,150,-37,144,-38,138,-34,131,-31,124,-33,115,-34],[167,-46,171,-44,174,-41,178,-38,174,-36,172,-41]];
const inside = (x, y, p) => { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if (p[i + 1] > y !== p[j + 1] > y && x < (p[j] - p[i]) * (y - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c };
const vec = (lon, lat) => [Math.cos(lat * rad) * Math.sin(lon * rad), Math.sin(lat * rad), Math.cos(lat * rad) * Math.cos(lon * rad)];
const dots = [];
for (let lat = -56; lat < 82; lat += 2.6) for (let lon = -180; lon < 180; lon += 2.6 / Math.cos(lat * rad)) if (LAND.some(p => inside(lon, lat, p))) dots.push(vec(lon, lat));

// Rough centre of each country. A country not listed here is simply not drawn.
const AT = {AE:[54,24],AR:[-64,-34],AT:[14,47],AU:[134,-25],BD:[90,24],BE:[4,51],BG:[25,43],BR:[-52,-10],BY:[28,53],CA:[-100,56],CH:[8,47],CL:[-71,-33],CN:[104,35],CO:[-74,4],CZ:[15,50],DE:[10,51],DK:[10,56],EC:[-78,-1],EG:[30,27],ES:[-4,40],FI:[26,63],FR:[2,46],GB:[-2,53],GR:[22,39],HK:[114,22],HU:[19,47],ID:[110,-7],IE:[-8,53],IL:[35,31],IN:[78,22],IQ:[44,33],IR:[53,32],IT:[12,43],JP:[138,36],KE:[38,0],KR:[128,36],KZ:[67,48],LT:[24,55],LV:[25,57],MA:[-6,32],MD:[29,47],MX:[-102,23],MY:[102,4],NG:[8,9],NL:[5,52],NO:[9,61],NP:[84,28],PE:[-76,-10],PH:[122,13],PK:[69,30],PL:[19,52],PT:[-8,39],RO:[25,46],RS:[21,44],RU:[60,57],SA:[45,24],SC:[55,-5],SE:[15,62],SG:[104,1],TH:[101,15],TN:[9,34],TR:[35,39],TW:[121,24],UA:[31,49],US:[-97,38],UZ:[64,41],VE:[-66,7],VN:[108,14],ZA:[25,-29]};
const HOME = vec(8.7, 50.1);  // Frankfurt, where the decoy server runs
let R, cx, cy, turn = 0, drag = null, shots = [], hits = [], due = 0;
function sizeGlobe() {
  const d = Math.min(devicePixelRatio, 2), b = globe.getBoundingClientRect();
  globe.width = b.width * d; globe.height = b.height * d; g.setTransform(d, 0, 0, d, 0, 0);
  cx = b.width / 2; cy = b.height / 2; R = Math.min(cx, cy) * .84;
}
function shoot() {
  const list = data.by_country.filter(c => AT[c.key]);
  let pick = Math.random() * list.reduce((n, c) => n + c.count, 0);
  const from = list.find(c => (pick -= c.count) <= 0);
  if (from) shots.push({a: vec(AT[from.key][0] + Math.random() * 6 - 3, AT[from.key][1] + Math.random() * 6 - 3), t: 0});
}
function drawGlobe(t, dt) {
  const spin = -(34 + Math.sin(t * .09) * 28 + turn) * rad, tilt = 24 * rad;
  const cs = Math.cos(spin), ss = Math.sin(spin), ct = Math.cos(tilt), st = Math.sin(tilt);
  const see = ([x, y, z], up = 1) => { const u = x * cs + z * ss, w = z * cs - x * ss; return [cx + u * R * up, cy - (y * ct - w * st) * R * up, y * st + w * ct] };
  g.clearRect(0, 0, cx * 2, cy * 2);
  const glow = g.createRadialGradient(cx - R * .3, cy - R * .4, R * .1, cx, cy, R);
  glow.addColorStop(0, '#1d2a4a'); glow.addColorStop(1, '#0c1222');
  g.fillStyle = glow; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill();
  g.strokeStyle = 'rgba(150,175,235,.35)'; g.lineWidth = 1; g.stroke();
  const shade = Array.from({length: 5}, () => new Path2D());  // five brightness steps: far fewer draw calls than one per dot
  for (const p of dots) { const [x, y, z] = see(p); if (z > 0) shade[Math.min(4, z * 5 | 0)].rect(x - 1, y - 1, 2, 2) }
  shade.forEach((path, i) => { g.fillStyle = `rgba(172,192,240,${.24 + i * .14})`; g.fill(path) });

  // One line per attack, at the pace the server really sees (about four a second at 320,000 a day).
  due += dt * Math.min(12, data.events / 86400);
  while (due >= 1) { due--; if (shots.length < 40) shoot() }
  g.lineCap = 'round';
  for (const q of shots) {
    q.t += dt / 1.7;
    const w = Math.acos(Math.min(1, q.a[0] * HOME[0] + q.a[1] * HOME[1] + q.a[2] * HOME[2])) || .01;
    const spot = k => { const m = Math.sin((1 - k) * w) / Math.sin(w), n = Math.sin(k * w) / Math.sin(w); return see(q.a.map((v, i) => v * m + HOME[i] * n), 1 + Math.sin(k * Math.PI) * w * .16) };
    let last = null;
    for (let i = 0; i <= 14; i++) {
      const k = q.t - .34 * (1 - i / 14);
      if (k < 0 || k > 1) { last = null; continue }
      const p = spot(k), shown = p[2] > 0 || Math.hypot(p[0] - cx, p[1] - cy) > R;
      if (last && shown) { g.strokeStyle = `rgba(${SUN},${i / 14})`; g.lineWidth = .6 + i / 9; g.beginPath(); g.moveTo(last[0], last[1]); g.lineTo(p[0], p[1]); g.stroke() }
      last = shown ? p : null;
    }
    if (q.t >= 1 && !q.hit) { q.hit = 1; hits.push(0) }
  }
  shots = shots.filter(q => q.t < 1.34);

  const [hx, hy, hz] = see(HOME);
  hits = hits.map(h => h + dt / .9).filter(h => h < 1);
  if (hz > 0) {
    for (const h of hits) { g.strokeStyle = `rgba(${SUN},${.8 * (1 - h)})`; g.lineWidth = 1.5; g.beginPath(); g.arc(hx, hy, 12 + h * 22, 0, 7); g.stroke() }
    g.save(); g.translate(hx, hy); g.beginPath();  // shield
    g.moveTo(0, -12); g.lineTo(10, -8); g.quadraticCurveTo(10, 7, 0, 13); g.quadraticCurveTo(-10, 7, -10, -8); g.closePath();
    g.fillStyle = `rgb(${SUN})`; g.fill(); g.strokeStyle = '#0a0f1c'; g.lineWidth = 2; g.stroke();
    g.beginPath(); g.moveTo(-4, 0); g.lineTo(-1, 4); g.lineTo(5, -4); g.stroke(); g.restore();
  }
}

// One loop for both. It stops when paused, in a hidden tab, or when the visitor's system asks for less motion.
let on = !still.matches, before = 0, clock = 0, seen = true, id = 0;
const button = document.getElementById('motion');
function frame(now) {
  const dt = Math.min(.05, (now - before) / 1000 || 0); before = now; clock += dt;
  drawSky(clock); if (seen) drawGlobe(clock, dt);
  id = on ? requestAnimationFrame(frame) : 0;
}
function run(yes) { on = yes; button.textContent = on ? 'Pause motion' : 'Play motion'; if (!id) { before = performance.now(); id = requestAnimationFrame(frame) } }
const still1 = () => { if (!on) { drawSky(clock); drawGlobe(clock, 0) } };
const resize = () => { sizeSky(); sizeGlobe(); still1() };
button.addEventListener('click', () => run(!on));
still.addEventListener('change', () => run(!still.matches));
new IntersectionObserver(e => seen = e[0].isIntersecting).observe(globe);
addEventListener('resize', resize);
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') mouse = {x: e.clientX, y: e.clientY}; if (drag !== null) { turn -= (e.clientX - drag) * .35; drag = e.clientX; still1() } });
document.documentElement.addEventListener('pointerleave', () => mouse = null);
globe.addEventListener('pointerdown', e => { drag = e.clientX; globe.setPointerCapture(e.pointerId) });
for (const end of ['pointerup', 'pointercancel']) addEventListener(end, () => drag = null);
button.hidden = false;
resize(); run(on);
})();
