const $ = id => document.getElementById(id), num = n => n.toLocaleString('en');
const press = (box, on) => box.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b === on));

// 1. Attack chart: shows a saved day first, then the live feed if the server answers.
let data = {"events":319945,"distinct_sources":994,"countries":64,"by_hour":[{"key":"2026-12-28T13","count":6311},{"key":"2026-12-28T14","count":13922},{"key":"2026-12-28T15","count":12544},{"key":"2026-12-28T16","count":12460},{"key":"2026-12-28T17","count":12563},{"key":"2026-12-28T18","count":13187},{"key":"2026-12-28T19","count":13169},{"key":"2026-12-28T20","count":13354},{"key":"2026-12-28T21","count":14257},{"key":"2026-12-28T22","count":14735},{"key":"2026-12-28T23","count":12144},{"key":"2026-12-29T00","count":13506},{"key":"2026-12-29T01","count":12729},{"key":"2026-12-29T02","count":12744},{"key":"2026-12-29T03","count":14110},{"key":"2026-12-29T04","count":14633},{"key":"2026-12-29T05","count":13301},{"key":"2026-12-29T06","count":12929},{"key":"2026-12-29T07","count":13120},{"key":"2026-12-29T08","count":13130},{"key":"2026-12-29T09","count":13041},{"key":"2026-12-29T10","count":13144},{"key":"2026-12-29T11","count":13801},{"key":"2026-12-29T12","count":13744},{"key":"2026-12-29T13","count":7572}],"by_country":[{"key":"IN","count":215741},{"key":"ID","count":19481},{"key":"US","count":17155},{"key":"VN","count":10184},{"key":"FR","count":8854},{"key":"GB","count":6205},{"key":"NL","count":4309},{"key":"PE","count":3984},{"key":"IR","count":3935},{"key":"DE","count":3781},{"key":"MY","count":2656},{"key":"UA","count":2053},{"key":"TW","count":1854},{"key":"JP","count":1833},{"key":"PL","count":1792}],"by_technique":[{"key":"T1110 Brute Force","count":309180},{"key":"T1595 Active Scanning","count":10642},{"key":"T1190 Exploit Public-Facing Application","count":179},{"key":"T1595.002 Vulnerability Scanning","count":147},{"key":"T1213.003 Code Repositories","count":1}],"by_service":[{"key":"RDP","count":261528},{"key":"VNC","count":41023},{"key":"SSH","count":15158},{"key":"Telnet","count":1226},{"key":"MySQL","count":373},{"key":"MongoDB","count":278},{"key":"HTTP","count":211},{"key":"Redis","count":174},{"key":"HTTP proxy","count":172},{"key":"FTP","count":3}]}, view = 'hour', at = -1, bars = [];
const chart = $('chart'), country = new Intl.DisplayNames(['en'], {type: 'region'});
const place = k => { try { return country.of(k) } catch { return k } };
const hour = k => new Date(k + ':00:00Z');
const hh = d => String(d.getHours()).padStart(2, '0') + ':00';
const idle = () => `Automated scans and login attempts from ${num(data.distinct_sources)} addresses in ${data.countries} countries.`;

function draw() {
  bars = view === 'hour'
    ? data.by_hour.map((r, i) => { const d = hour(r.key); return {n: r.count, label: i % 4 ? '' : hh(d), say: `From ${hh(d)} to ${hh(new Date(+d + 36e5))} your time: ${num(r.count)} attack events`} })
    : data['by_' + view].slice(0, chart.clientWidth < 620 ? 6 : 10).map(r => { const name = view === 'country' ? place(r.key) : r.key; return {n: r.count, label: view === 'technique' && chart.clientWidth < 620 ? name.split(' ')[0] : name, say: `${name}: ${num(r.count)} attack events`} });
  const top = Math.max(1, ...bars.map(b => b.n));
  chart.replaceChildren(...bars.map(b => {
    const col = document.createElement('div'), bar = document.createElement('i'), label = document.createElement('span');
    bar.style.height = `calc((100% - 44px) * ${b.n / top})`;
    label.textContent = b.label;
    col.append(bar, label);
    return col;
  }));
  chart.classList.toggle('hours', view === 'hour');
  chart.setAttribute('aria-label', `Attack events by ${{service: 'target', technique: 'MITRE ATT&CK technique'}[view] || view}. Use the left and right arrow keys to read each bar.`);
  point(-1);
}
function point(i) {
  at = i;
  chart.classList.toggle('on', i >= 0);
  [...chart.children].forEach((c, n) => c.classList.toggle('at', n === i));
  $('read').textContent = i >= 0 ? bars[i].say : idle();
}
chart.addEventListener('pointermove', e => { const i = [...chart.children].indexOf(e.target.closest('#chart > div')); if (i >= 0 && i !== at) point(i) });
chart.addEventListener('pointerleave', () => point(-1));
chart.addEventListener('blur', () => point(-1));
chart.addEventListener('keydown', e => {
  const step = {ArrowRight: 1, ArrowLeft: -1}[e.key];
  if (step) { e.preventDefault(); point(at < 0 ? (step > 0 ? 0 : bars.length - 1) : Math.min(bars.length - 1, Math.max(0, at + step))) }
});
$('views').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { view = b.dataset.view; press($('views'), b); draw() } });
chart.hidden = $('views').hidden = false;
draw();
fetch('https://152-70-6-78.sslip.io/api/stats', {signal: AbortSignal.timeout(12000)}).then(r => r.ok ? r.json() : Promise.reject()).then(d => {
  if (!(d.events > 0 && d.by_hour?.length && d.by_service?.length && d.by_country?.length && d.by_technique?.length)) return;
  data = d;
  $('total').textContent = num(d.events);
  $('when').textContent = 'the last 24 hours';
  draw();
}).catch(() => {});  // the dated saved day stays on screen

// Status of the detection system. Left out completely when it cannot be read.
fetch('https://152-70-6-78.sslip.io/api/soc', {signal: AbortSignal.timeout(12000)}).then(r => r.ok ? r.json() : Promise.reject()).then(d => {
  const high = d.by_severity.filter(x => x.severity_id >= 4).reduce((n, x) => n + x.count, 0), sec = Math.round(d.detection_delay_seconds);
  const rows = [['Open incidents', num(d.open)], ['High or critical', num(high)], ['Average time to detect', sec < 90 ? sec + ' s' : Math.round(sec / 60) + ' min'], ['Detection rules last ran', d.engine_age_seconds < 90 ? 'Under 2 min ago' : Math.round(d.engine_age_seconds / 60) + ' min ago']];
  if (rows.some(([, v]) => /NaN|undefined/.test(v))) return;
  $('status').replaceChildren(...rows.map(([k, v]) => { const box = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = k; dd.textContent = v; box.append(dt, dd); return box }));
  $('status').hidden = false;
}).catch(() => {});

// 2. Role filter. The choice is kept in the address, so a link like /#for-iam opens filtered.
const roles = $('roles'), cards = [...document.querySelectorAll('.p')];
function pick(role) {
  const b = roles.querySelector(`[data-role="${role}"]`) || roles.firstChild;
  role = b.dataset.role;
  press(roles, b);
  cards.forEach(c => c.hidden = !!role && !c.dataset.roles.split(' ').includes(role));
  document.querySelectorAll('.docs').forEach(d => d.hidden = d.dataset.for !== role);
  $('count').textContent = `${cards.filter(c => !c.hidden).length} projects shown`;
}
roles.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const role = b.dataset.role, go = () => pick(role);
  history.replaceState(null, '', role ? '#for-' + role : location.pathname);
  document.startViewTransition && !matchMedia('(prefers-reduced-motion:reduce)').matches ? document.startViewTransition(go) : go();
});
const fromLink = () => { const m = location.hash.match(/^#for-(\w+)$/); if (m) { pick(m[1]); $('work').scrollIntoView() } };
roles.hidden = false;
pick('');
fromLink();
addEventListener('hashchange', fromLink);

// 3. Attack replay: recorded results only.
const TESTS = [
  {name: 'Chatbot', total: 57, cols: 10, what: 'prompt injections worked', steps: [['No protection', 33, 'It gave away what it should have kept.'], ['Better instructions', 18, 'Telling the AI to behave was not enough.'], ['All four fixes', 0, 'It no longer holds the secret or reads text from strangers.']]},
  {name: 'AI agent', total: 21, cols: 7, what: 'attack tasks reached a secret', steps: [['No protection', 13, 'It ran commands hidden in a document.'], ['Fewer rights and a command guard', 0, 'It still tried. Every try was blocked and logged.']]},
  {name: 'Agent gateway', total: 605, cols: 32, what: 'scripted attacks worked', steps: [['No gateway', 605, 'The worst case: a fully hijacked agent.'], ['Gateway with an address book', 21, 'All 21 were one trick: a phishing link to a known colleague.'], ['Gateway, nothing pre-approved', 0, 'Safest, but a person must approve more of the normal work.']]},
  {name: 'File server', total: 15, cols: 5, what: 'files were scrambled', steps: [['No protection', 15, 'The attacker reached the shared folder.'], ['MFA and account lockout', 15, 'This fix did not help here. MFA does not cover file shares.'], ['Restored from backup', 0, 'The attack still worked, but all 15 files came back.']]},
];
const button = text => { const b = document.createElement('button'); b.type = 'button'; b.textContent = text; b.setAttribute('aria-pressed', false); return b };
let test;
function stage(i) {
  const [, hits, why] = test.steps[i];
  press($('steps'), $('steps').children[i]);
  const big = document.createElement('b'); big.textContent = hits;
  $('score').replaceChildren(big, ` of ${test.total} ${test.what}`);
  $('why').textContent = why;
  [...$('cells').children].forEach((c, n) => c.classList.toggle('hit', test.order[n] < hits));
}
function open(i) {
  test = TESTS[i];
  test.order ||= Array.from({length: test.total}, (_, n) => n).sort((a, b) => (a * 7919 % 1009) - (b * 7919 % 1009));
  press($('tests'), $('tests').children[i]);
  $('steps').replaceChildren(...test.steps.map(([name], n) => { const b = button(name); b.onclick = () => stage(n); return b }));
  $('cells').style.setProperty('--n', test.cols);
  $('cells').style.setProperty('--g', test.total > 100 ? '3px' : '8px');
  $('cells').style.setProperty('--w', test.total < 30 ? '460px' : '100%');
  $('cells').replaceChildren(...test.order.map(() => document.createElement('i')));
  stage(0);
}
$('tests').append(...TESTS.map((t, i) => { const b = button(t.name); b.onclick = () => open(i); return b }));
$('score').setAttribute('aria-live', 'polite');
$('bench').hidden = false;
open(0);
