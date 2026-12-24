// Общий тайминг идёт по плану и часам, отсчёт блока — от нажатия кнопки. Сервера нет, состояние — в этом браузере.
const $ = id => document.getElementById(id), KEY = 'tenetPublic:' + GAME.key, B = GAME.blocks;
const now = () => Date.now() / 1000;
const p2 = n => String(n).padStart(2, '0');
const span = s => { s = Math.max(0, Math.ceil(s)); const d = Math.floor(s / 86400), h = Math.floor(s / 3600) % 24;
  return (d ? d + ' д ' : '') + (d || h ? h + ':' : '') + p2(Math.floor(s / 60) % 60) + ':' + p2(s % 60) };
const clock = t => new Date(t * 1000).toLocaleTimeString('ru', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Moscow' });
const el = (tag, text, cls) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e };

// S = {id, end} — отсчёт идёт; {id, rest} — пауза
let S = {};
try { S = JSON.parse(localStorage.getItem(KEY)) || {} } catch { }
let sel = Math.max(0, B.findIndex(b => b.id === S.id)), prev = null, audio = null;
const active = () => S.end != null || S.rest != null;
const left = () => S.end != null ? S.end - now() : S.rest;
const save = s => { S = s; prev = null; try { localStorage.setItem(KEY, JSON.stringify(S)) } catch { } tick() };

function beep(f, len) {
  if (!audio) return;
  const o = audio.createOscillator(), g = audio.createGain();
  o.frequency.value = f; g.gain.value = .25; o.connect(g).connect(audio.destination); o.start(); o.stop(audio.currentTime + len);
}
function sound() { const A = window.AudioContext || window.webkitAudioContext; if (A && !audio) audio = new A(); if (audio) audio.resume() }

function start(i) {
  if (S.end != null && left() > 0 && !confirm('Сейчас идёт отсчёт «' + B[sel].title + '». Остановить его и начать «' + B[i].title + '»?')) return;
  sound(); sel = i; save({ id: B[i].id, end: now() + B[i].len }); scrollTo({ top: 0, behavior: 'smooth' });
}

function planNow() { const t = now(); let i = -1; B.forEach((b, k) => { if (b.start <= t) i = k }); return t < GAME.end ? i : -1 }

function total() {
  const t = now(), box = $('total'), i = planNow();
  let head, big, note = '';
  if (t < GAME.start) { head = 'До начала игры'; big = span(GAME.start - t) }
  else if (t < GAME.end) { head = 'До конца игры по плану'; big = span(GAME.end - t); note = 'По плану сейчас: ' + B[i].title }
  else { head = 'Общий тайминг'; big = 'Игра завершена' }
  if ($('block') && active()) {
    // конец игры, если остальные блоки пройдут по плану; на репетиции в другой день не показываем
    const b = B[sel], est = t + Math.max(0, left()) + GAME.end - b.start - b.len, late = Math.round((est - GAME.end) / 60);
    if (Math.abs(late) < 180) {
      if (t >= GAME.end) { head = 'До конца игры'; big = span(est - t) }
      note = 'Закончим примерно в ' + clock(est) + (late > 0 ? ', позже плана на ' + late + ' мин' : late < 0 ? ', раньше плана на ' + -late + ' мин' : ', по плану');
    }
  }
  box.replaceChildren(el('div', head, 'dim'), el('div', big, 'mid num'), el('div', note, 'dim'));
}

function plan() {
  const table = el('table'), timer = !!$('block');
  B.forEach((b, i) => {
    const r = el('tr'), name = el('td');
    name.append(el('b', b.title)); if (b.about) name.append(el('div', b.about, 'dim small'));
    r.append(el('td', clock(b.start), 'num'), name, el('td', Math.round(b.len / 60) + ' мин', 'num nowrap'));
    if (timer) { const c = el('td'), k = el('button', 'Запустить', 'sm'); k.onclick = () => start(i); c.append(k); r.append(c) }
    table.append(r);
  });
  $('plan').replaceChildren(table);
}

function block() {
  const b = B[sel], on = active(), l = on ? left() : b.len, passed = b.len - l;
  $('name').textContent = b.title;
  $('state').textContent = S.rest != null ? 'Пауза' : !on ? 'Не запущен' : l > 0 ? 'Идёт' : 'Время вышло';
  $('left').textContent = l > 0 ? span(l) : '+' + span(-l);
  $('left').className = 'big' + (on && l <= 60 ? ' err' : on && l <= 180 ? ' warn' : '');
  const next = on && l <= 0 && S.end != null && B[sel + 1];
  $('go').textContent = !on ? 'Запустить' : next ? 'Начать: ' + next.title : S.rest != null ? 'Продолжить' : 'Пауза';
  $('go').hidden = on && l <= 0 && S.end != null && !next;
  $('minus').disabled = $('plus').disabled = $('reset').disabled = !on;
  const t = el('table');
  for (const x of b.dues) {
    const r = el('tr', null, passed >= x.at ? 'past' : ''), rest = x.at - passed;
    r.append(el('td', rest > 0 ? span(rest) : 'срок вышел', 'num nowrap'), el('td', (x.who ? x.who + ': ' : '') + x.what), el('td', x.where, 'dim'));
    t.append(r);
  }
  $('dues').replaceChildren(...(b.dues.length ? [el('h3', 'Сроки в этом блоке'), t] : []));
  if (S.end != null) {
    if (prev != null && prev > 60 && l <= 60) beep(660, .4);
    if (prev != null && prev > 0 && l <= 0) beep(440, 1);
    prev = l;
  }
}

function tick() {
  total();
  const cur = $('block') && active() ? sel : planNow();
  [...$('plan').querySelectorAll('tr')].forEach((r, i) => r.classList.toggle('cur', i === cur));
  if ($('block')) block();
}

plan();
if ($('block')) {
  $('go').onclick = () => {
    if (!active()) return start(sel);
    sound();
    if (S.rest != null) save({ id: S.id, end: now() + S.rest });
    else if (left() <= 0) start(sel + 1);
    else save({ id: S.id, rest: left() });
  };
  const shift = d => () => save(S.end != null ? { id: S.id, end: Math.max(now(), S.end) + d } : { id: S.id, rest: Math.max(0, S.rest + d) });
  $('plus').onclick = shift(60);
  $('minus').onclick = shift(-60);
  $('reset').onclick = () => { if (confirm('Сбросить отсчёт блока?')) save({}) };
  $('full').hidden = !document.fullscreenEnabled;
  $('full').onclick = () => document.fullscreenElement ? document.exitFullscreen() : $('block').requestFullscreen();
}
setInterval(tick, 250);
tick();
