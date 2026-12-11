'use strict';
const KEY = 'airplane-wearline-v1';
const SYSTEMS = ['Engine','Landing gear','Hydraulics','Avionics','Airframe','Electrical','Cabin','Other'];
const BUCKETS = [
  {id:'2h',  label:'Within 2 h',  max:2,  color:'var(--red)'},
  {id:'8h',  label:'Within 8 h',  max:8,  color:'var(--amber)'},
  {id:'24h', label:'Within 24 h', max:24, color:'var(--blue)'},
  {id:'48h', label:'Within 48 h', max:48, color:'var(--teal)'}
];
const WEEK_H = 168;
const $ = s => document.querySelector(s);
const uid = () => Math.random().toString(36).slice(2, 9);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num = v => Math.round(v * 10) / 10;

function seed() {
  const p = uid();
  const part = (name, system, action, interval, left) => ({id:uid(), planeId:p, name, system, action, interval, last:12480 + left - interval});
  return {
    planes: [{id:p, reg:'SE-WRL', model:'Airbus A320', hours:12480}],
    parts: [
      part('Pitot heater check','Avionics','Maintain',100,-10),
      part('Main brake assembly','Landing gear','Replace',600,1),
      part('Hydraulic pump filter','Hydraulics','Replace',100,5),
      part('Engine oil level and sample','Engine','Maintain',50,15),
      part('Tyre wear inspection','Landing gear','Maintain',75,45),
      part('Fuel pump #2','Engine','Replace',400,120),
      part('Cabin pressure valve','Cabin','Maintain',300,110),
      part('Main battery','Electrical','Replace',500,140),
      part('Avionics software check','Avionics','Maintain',1000,920)
    ]
  };
}
function load() {
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.planes && s.parts) return s; } catch (e) {}
  return seed();
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }

let state = load();
let alerted = new Set();
let silenced = false;
let audio;

const plane = id => state.planes.find(p => p.id === id);
const left = p => { const pl = plane(p.planeId); return pl ? p.last + p.interval - pl.hours : Infinity; };
const used = p => Math.min(100, Math.max(0, 100 - (left(p) / p.interval) * 100));
const timeText = h => h <= 0 ? `Overdue ${num(-h)} h` : `${num(h)} h left`;
const bucketOf = h => BUCKETS.find(b => h <= b.max);

function beep(times, freq) {
  try {
    audio = audio || new AudioContext();
    for (let i = 0; i < times; i++) {
      const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + i * .35;
      o.frequency.value = freq; g.gain.value = .15;
      o.connect(g); g.connect(audio.destination); o.start(t); o.stop(t + .2);
    }
  } catch (e) {}
}
function notify(text) {
  try { if ('Notification' in window && Notification.permission === 'granted') new Notification('Airplane Wearline', {body:text}); } catch (e) {}
}

function itemHtml(p, withDone = true) {
  const pl = plane(p.planeId), h = left(p), b = bucketOf(h);
  return `<div class="item">
    <div class="row"><strong>${esc(p.name)}<span class="chip ${p.action.toLowerCase()}">${esc(p.action)}</span></strong>
      <span style="color:${b ? b.color : 'inherit'}">${timeText(h)}</span></div>
    <div class="meta">${esc(pl.reg)} · ${esc(p.system)}</div>
    <div class="bar" style="--c:${b ? b.color : 'var(--grey)'}"><i style="width:${used(p)}%"></i></div>
    ${withDone ? `<button class="small" data-act="done" data-id="${p.id}">Mark done</button>` : ''}
  </div>`;
}

function render() {
  const parts = state.parts.filter(p => plane(p.planeId));
  // Alarm buckets (each part appears in its tightest bucket only)
  $('#buckets').innerHTML = BUCKETS.map(b => {
    const prev = BUCKETS[BUCKETS.indexOf(b) - 1];
    const list = parts.filter(p => { const h = left(p); return h <= b.max && (!prev || h > prev.max); })
      .sort((x, y) => left(x) - left(y));
    return `<div class="bucket" style="--c:${b.color}"><h3>${b.label}<span class="n">${list.length}</span></h3>
      ${list.map(p => itemHtml(p)).join('') || '<p class="empty">Nothing due.</p>'}</div>`;
  }).join('');

  // Week overview
  const week = parts.filter(p => left(p) <= WEEK_H).sort((a, b) => left(a) - left(b));
  $('#week-count').textContent = `${week.length} item${week.length === 1 ? '' : 's'} due within 7 days of operation (168 h)`;
  const col = (title, act) => {
    const l = week.filter(p => p.action === act);
    return `<div class="col"><h3>${title} (${l.length})</h3>${l.map(p => itemHtml(p)).join('') || '<p class="empty">Nothing this week.</p>'}</div>`;
  };
  $('#week').innerHTML = col('To replace', 'Replace') + col('To maintain', 'Maintain');

  // Fleet
  $('#fleet').innerHTML = state.planes.map(pl => {
    const rows = parts.filter(p => p.planeId === pl.id).sort((a, b) => left(a) - left(b)).map(p => `
      <tr><td>${esc(p.name)}</td><td>${esc(p.system)}</td><td>${esc(p.action)}</td>
      <td class="num">${p.interval} h</td><td class="num">${timeText(left(p))}</td>
      <td><button class="small" data-act="done" data-id="${p.id}">Done</button>
      <button class="small danger" data-act="del-part" data-id="${p.id}">Remove</button></td></tr>`).join('');
    return `<div class="plane"><div class="plane-head">
      <h3>${esc(pl.reg)} <span class="muted">${esc(pl.model)} · ${num(pl.hours)} h</span></h3>
      <div class="log"><input type="number" min="0" step="0.1" placeholder="Hours flown" aria-label="Hours flown for ${esc(pl.reg)}" id="log-${pl.id}">
      <button class="small" data-act="log" data-id="${pl.id}">Log hours</button>
      <button class="small danger" data-act="del-plane" data-id="${pl.id}">Remove airplane</button></div></div>
      <div class="table-wrap"><table><thead><tr><th>Part</th><th>System</th><th>Action</th><th>Interval</th><th>Status</th><th></th></tr></thead>
      <tbody>${rows || '<tr><td colspan="6" class="empty">No parts yet. Add one above.</td></tr>'}</tbody></table></div></div>`;
  }).join('') || '<p class="empty">Add your first airplane to start tracking.</p>';

  $('#part-form [name=plane]').innerHTML = state.planes.map(p => `<option value="${p.id}">${esc(p.reg)}</option>`).join('');
  checkAlarms(parts);
}

function checkAlarms(parts) {
  const urgent = parts.filter(p => left(p) <= 2);
  const soon = parts.filter(p => left(p) > 2 && left(p) <= 8);
  const ids = new Set(urgent.map(p => p.id));
  alerted.forEach(id => { if (!ids.has(id)) alerted.delete(id); });
  const fresh = urgent.filter(p => !alerted.has(p.id));
  if (fresh.length) {
    fresh.forEach(p => alerted.add(p.id));
    silenced = false;
    beep(3, 880);
    notify(`${fresh.length} task(s) due within 2 h: ${fresh.map(p => p.name).join(', ')}`);
  }
  const b = $('#banner');
  b.hidden = urgent.length === 0;
  if (urgent.length) {
    b.innerHTML = `<span>ALARM: ${urgent.length} task${urgent.length > 1 ? 's' : ''} due within 2 h. ${soon.length ? soon.length + ' more within 8 h.' : ''}</span>
      <button id="silence">${silenced ? 'Silenced' : 'Silence'}</button>`;
  }
}

// Events
document.addEventListener('click', e => {
  const t = e.target;
  if (t.id === 'silence') { silenced = true; t.textContent = 'Silenced'; return; }
  if (t.id === 'test') { beep(3, 880); return; }
  if (t.id === 'notify') {
    if (!('Notification' in window)) { t.textContent = 'Not supported here'; return; }
    Notification.requestPermission().then(r => t.textContent = r === 'granted' ? 'Notifications on' : 'Notifications blocked');
    return;
  }
  const act = t.dataset && t.dataset.act; if (!act) return;
  const id = t.dataset.id;
  if (act === 'done') { const p = state.parts.find(x => x.id === id); if (p) p.last = plane(p.planeId).hours; }
  if (act === 'del-part') state.parts = state.parts.filter(x => x.id !== id);
  if (act === 'del-plane') {
    if (!confirm('Remove this airplane and all its parts?')) return;
    state.planes = state.planes.filter(x => x.id !== id);
    state.parts = state.parts.filter(x => x.planeId !== id);
  }
  if (act === 'log') {
    const v = parseFloat($('#log-' + id).value);
    if (!(v > 0)) return;
    plane(id).hours = num(plane(id).hours + v);
  }
  save(); render();
});

$('#plane-form').addEventListener('submit', e => {
  e.preventDefault();
  const f = new FormData(e.target);
  state.planes.push({id:uid(), reg:f.get('reg').trim(), model:f.get('model').trim(), hours:parseFloat(f.get('hours')) || 0});
  e.target.reset(); save(); render();
});

$('#part-form').addEventListener('submit', e => {
  e.preventDefault();
  const f = new FormData(e.target), pl = plane(f.get('plane'));
  if (!pl) return;
  const interval = parseFloat(f.get('interval'));
  const l = f.get('left') === '' ? interval : parseFloat(f.get('left'));
  state.parts.push({id:uid(), planeId:pl.id, name:f.get('name').trim(), system:f.get('system'),
    action:f.get('action'), interval, last:pl.hours + l - interval});
  e.target.reset(); e.target.querySelector('[name=interval]').value = 100; save(); render();
});

$('#part-form [name=system]').innerHTML = SYSTEMS.map(s => `<option>${s}</option>`).join('');
render();
