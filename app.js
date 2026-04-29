const alarms = [];
let ringingId = null;
let audioCtx = null;
let ringingNodes = [];

function getAudioContext() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  return audioCtx;
}

function playAlarmSound() {
  const ctx = getAudioContext();
  const pattern = [880, 0, 880, 0, 1100];

  pattern.forEach((freq, i) => {
    if (freq === 0) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.type = 'sine';
    osc.frequency.value = freq;
    const start = ctx.currentTime + i * 0.18;
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(0.4, start + 0.04);
    gain.gain.linearRampToValueAtTime(0, start + 0.15);
    osc.start(start);
    osc.stop(start + 0.15);
    ringingNodes.push(osc);
  });
}

function stopAlarmSound() {
  ringingNodes.forEach(n => { try { n.stop(); } catch (_) {} });
  ringingNodes = [];
}

function updateClock() {
  const now = new Date();
  const h = String(now.getHours()).padStart(2, '0');
  const m = String(now.getMinutes()).padStart(2, '0');
  const s = String(now.getSeconds()).padStart(2, '0');
  document.getElementById('current-time').textContent = `${h}:${m}:${s}`;

  if (ringingId === null) checkAlarms(now, `${h}:${m}`);
}

function checkAlarms(now, hhmm) {
  for (const alarm of alarms) {
    if (!alarm.active) continue;
    if (alarm.time === hhmm && now.getSeconds() === 0) {
      triggerAlarm(alarm);
      break;
    }
  }
}

function triggerAlarm(alarm) {
  ringingId = alarm.id;
  document.getElementById('ringing-time').textContent = alarm.time;
  document.getElementById('ringing-overlay').classList.remove('hidden');
  soundLoop();
}

function soundLoop() {
  if (ringingId === null) return;
  playAlarmSound();
  setTimeout(soundLoop, 1800);
}

function dismissAlarm() {
  ringingId = null;
  stopAlarmSound();
  document.getElementById('ringing-overlay').classList.add('hidden');
}

function addAlarm() {
  const input = document.getElementById('alarm-time');
  const time = input.value;
  if (!time) return;

  const id = Date.now();
  alarms.push({ id, time, active: true });
  alarms.sort((a, b) => a.time.localeCompare(b.time));
  renderAlarms();
  input.value = '';
}

function toggleAlarm(id) {
  const alarm = alarms.find(a => a.id === id);
  if (alarm) {
    alarm.active = !alarm.active;
    renderAlarms();
  }
}

function deleteAlarm(id) {
  const idx = alarms.findIndex(a => a.id === id);
  if (idx !== -1) alarms.splice(idx, 1);
  renderAlarms();
}

function renderAlarms() {
  const list = document.getElementById('alarm-list');
  const empty = document.getElementById('no-alarms');
  list.innerHTML = '';

  if (alarms.length === 0) {
    empty.style.display = 'block';
    return;
  }
  empty.style.display = 'none';

  for (const alarm of alarms) {
    const li = document.createElement('li');
    li.className = `alarm-item ${alarm.active ? 'active' : 'inactive'}`;
    li.innerHTML = `
      <span class="alarm-time-label">${alarm.time}</span>
      <div class="alarm-controls">
        <label class="toggle">
          <input type="checkbox" ${alarm.active ? 'checked' : ''}
            onchange="toggleAlarm(${alarm.id})" />
          <span class="slider"></span>
        </label>
        <button class="delete-btn" onclick="deleteAlarm(${alarm.id})">✕</button>
      </div>
    `;
    list.appendChild(li);
  }
}

setInterval(updateClock, 1000);
updateClock();
