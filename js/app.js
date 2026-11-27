'use strict';
const $ = s => document.querySelector(s), MAX = 30, LV = ['', 'facil', 'medio', 'dificil'];
const AB = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const SAMPLE = 'Michael, Jackson, Música, Dança, Palco, Cantor, Microfone, Show, Ritmo, Talento, Banda, Irmãos, Família, Sucesso, Estrela, Fama, Turnê, Artista, Sonho, Infância, Carreira, Cinema, História, Legado, Pop';
const DIRS = { 1: [[1,0],[0,1]], 2: [[1,0],[0,1],[1,1],[1,-1]], 3: [[1,0],[0,1],[1,1],[1,-1],[-1,0],[0,-1],[-1,-1],[-1,1]] };
let puzzle = null, drawing = '';

const strip = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const msg = t => { $('#msg').textContent = t; };

function parse(text, keep) {
  const seen = new Set();
  return text.split(/[\s,;]+/)
    .map(w => w.toLocaleUpperCase('pt-BR').replace(/[^A-ZÀ-Ü]/gi, ''))
    .map(w => keep ? w : strip(w))
    .filter(w => w.length > 1 && !seen.has(w) && seen.add(w));
}

function place(g, w, dirs, n, pl) {
  for (let t = 0; t < 400; t++) {
    const [dx, dy] = dirs[Math.random() * dirs.length | 0];
    const x = Math.random() * n | 0, y = Math.random() * n | 0;
    const ex = x + dx * (w.length - 1), ey = y + dy * (w.length - 1);
    if (ex < 0 || ey < 0 || ex >= n || ey >= n) continue;
    let ok = true;
    for (let i = 0; i < w.length && ok; i++) { const c = g[y + dy * i][x + dx * i]; ok = c === '' || c === w[i]; }
    if (!ok) continue;
    for (let i = 0; i < w.length; i++) g[y + dy * i][x + dx * i] = w[i];
    pl.push({ w, x, y, ex, ey });
    return true;
  }
  return false;
}

function build(words, level, size) {
  const list = [...words].sort((a, b) => b.length - a.length), dirs = DIRS[level];
  const auto = Math.max(10, Math.ceil(Math.sqrt(words.join('').length * 2.4)));
  let n = Math.max(size || auto, list[0].length);
  for (;;) {
    const g = Array.from({ length: n }, () => Array(n).fill('')), pl = [];
    if (list.every(w => place(g, w, dirs, n, pl))) {
      g.forEach(r => r.forEach((c, i) => { if (!c) r[i] = AB[Math.random() * 26 | 0]; }));
      return { g, pl, n };
    }
    n++;
  }
}

function renderPuzzle(p) {
  const ans = new Set();
  p.pl.forEach(({ w, x, y, ex, ey }) => {
    const dx = Math.sign(ex - x), dy = Math.sign(ey - y);
    for (let i = 0; i < w.length; i++) ans.add((y + dy * i) * p.n + x + dx * i);
  });
  const grid = $('#grid');
  grid.style.setProperty('--n', p.n);
  grid.innerHTML = p.g.flat().map((c, i) => `<span${ans.has(i) ? ' data-a' : ''}>${c}</span>`).join('');
  grid.classList.toggle('show', $('#show').checked);
  $('#wl').innerHTML = p.words.map(w => `<li>${w}</li>`).join('');
  $('#out').hidden = false;
  $('#out').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
}

function header(d, title) {
  d.setFont('helvetica', 'normal').setFontSize(11).setTextColor(0);
  d.text('NOME:', 15, 16); d.line(30, 16.5, 125, 16.5);
  d.text('DATA:', 15, 24); d.text('_____ / _____ / _________', 30, 24);
  d.setFont('helvetica', 'bold').setFontSize(30).text(title, 15, 42);
}
const footer = d => d.setFont('helvetica', 'normal').setFontSize(8).setTextColor(130).text('Gerado no Gerador de Caça-Palavras', 105, 291, { align: 'center' });

function pdfPuzzle(p, withKey) {
  const d = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4' }), W = 210, M = 15;
  const page = ans => {
    header(d, ans ? p.title + ' (gabarito)' : p.title);
    d.setFont('helvetica', 'bold').setFontSize(13).text(ans ? 'RESPOSTAS' : 'ENCONTRE AS PALAVRAS:', M, 52);
    const rows = Math.ceil(p.words.length / 3), cw = (W - 2 * M) / 3;
    d.setFont('courier', 'normal').setFontSize(10);
    p.words.forEach((w, i) => d.text(w, M + (i % 3) * cw, 59 + (i / 3 | 0) * 5));
    const gy = 59 + rows * 5 + 6, n = p.n;
    const cell = Math.min((W - 2 * M - 4) / n, (297 - gy - 24) / n), gx = (W - cell * n) / 2;
    d.setLineWidth(.4).setDrawColor(0).rect(gx - 2, gy - 2, cell * n + 4, cell * n + 4);
    if (ans) {
      d.setGState(new d.GState({ opacity: .45 })); d.setLineCap('round');
      d.setLineWidth(cell * .75).setDrawColor(255, 190, 0);
      p.pl.forEach(({ x, y, ex, ey }) => d.line(gx + (x + .5) * cell, gy + (y + .5) * cell, gx + (ex + .5) * cell, gy + (ey + .5) * cell));
      d.setGState(new d.GState({ opacity: 1 })); d.setLineCap('butt');
    }
    const fs = Math.min(cell * 1.8, 24);
    d.setFont('courier', 'bold').setFontSize(fs).setTextColor(0);
    p.g.forEach((r, y) => r.forEach((c, x) => d.text(c, gx + (x + .5) * cell, gy + (y + .5) * cell + fs * .12, { align: 'center' })));
    footer(d);
  };
  page(false);
  if (withKey) { d.addPage(); page(true); }
  d.save(`caca-palavras-${LV[p.lv]}.pdf`);
}

/* ---------- Desenhos para colorir (arte vetorial gerada por código) ---------- */
const R = (n, f, cx = 50, cy = 50) => Array.from({ length: n }, (_, i) => `<g transform="rotate(${360 / n * i} ${cx} ${cy})">${f(i)}</g>`).join('');
const star = (cx, cy, o, i, n = 5, rot = -90) => Array.from({ length: n * 2 }, (_, k) => {
  const r = k % 2 ? i : o, a = (rot + k * 180 / n) * Math.PI / 180;
  return (cx + r * Math.cos(a)).toFixed(1) + ',' + (cy + r * Math.sin(a)).toFixed(1);
}).join(' ');
const poly = (...a) => `<polygon points="${star(...a)}"/>`;
const heart = (s, cx = 50, cy = 52) => `<path transform="translate(${cx} ${cy}) scale(${s}) translate(-50 -52)" d="M50 88C10 60 8 28 30 22 42 19 50 28 50 34 50 28 58 19 70 22 92 28 90 60 50 88Z"/>`;
const THEMES = {
  mandala() {
    const n = 8 + 2 * (Math.random() * 4 | 0);
    return '<circle cx="50" cy="50" r="48"/><circle cx="50" cy="50" r="44"/>' + R(n * 2, () => '<circle cx="50" cy="9" r="3.5"/>')
      + R(n, () => '<path d="M50 14C58 19 58 26 50 30 42 26 42 19 50 14Z"/><path d="M50 18V27"/>')
      + '<circle cx="50" cy="50" r="19"/><circle cx="50" cy="50" r="17"/>'
      + R(n, () => `<g transform="rotate(${180 / n} 50 50)"><path d="M50 33C55 36 55 40 50 43 45 40 45 36 50 33Z"/></g>`)
      + '<circle cx="50" cy="50" r="6"/><circle cx="50" cy="50" r="2.5"/>';
  },
  flor() {
    return R(8, () => '<path d="M50 18C62 18 64 34 50 42 36 34 38 18 50 18Z"/><path d="M50 23V34"/>', 50, 42)
      + '<circle cx="50" cy="42" r="9"/><circle cx="50" cy="42" r="4"/>'
      + '<path d="M48 66C44 78 52 88 48 98"/><path d="M52 66C48 78 56 88 52 98"/>'
      + '<path d="M49 84C34 80 28 70 30 62 44 64 50 72 49 84Z"/><path d="M51 80C66 76 72 66 70 58 56 60 50 68 51 80Z"/>'
      + '<circle cx="14" cy="14" r="6"/>' + R(10, () => '<path d="M14 3V6"/>', 14, 14);
  },
  estrela() {
    return poly(50, 50, 46, 19) + poly(50, 50, 32, 13, 5, -54) + poly(50, 50, 18, 8) + R(5, () => '<path d="M50 50V4"/>')
      + [[12, 12], [88, 12], [12, 88], [88, 88]].map(([x, y]) => poly(x, y, 8, 3.5)).join('');
  },
  coracao() {
    return [1, .82, .64, .46].map(s => heart(s)).join('') + [[14, 14], [86, 14], [14, 90], [86, 90]].map(([x, y]) => heart(.16, x, y)).join('');
  },
  notas() {
    return [6, 10, 14, 18, 22, 80, 84, 88, 92, 96].map(y => `<path d="M6 ${y}H94"/>`).join('')
      + '<ellipse cx="32" cy="68" rx="11" ry="8" transform="rotate(-20 32 68)"/><ellipse cx="70" cy="62" rx="11" ry="8" transform="rotate(-20 70 62)"/>'
      + '<ellipse cx="32" cy="68" rx="5" ry="3.2" transform="rotate(-20 32 68)"/><ellipse cx="70" cy="62" rx="5" ry="3.2" transform="rotate(-20 70 62)"/>'
      + '<path d="M42.5 66V30M80.5 60V24"/><path d="M42.5 30L80.5 24V34L42.5 40Z"/>'
      + poly(14, 44, 6, 2.6) + poly(88, 46, 5, 2.2) + poly(56, 50, 4, 1.8);
  },
  microfone() {
    return '<rect x="36" y="6" width="28" height="48" rx="14"/>' + [18, 26, 34, 42].map(y => `<path d="M37 ${y}H63"/>`).join('')
      + '<path d="M50 6V54"/><ellipse cx="50" cy="30" rx="8" ry="24"/><path d="M26 38C26 70 74 70 74 38"/><path d="M50 63V84"/><path d="M32 94H68L62 84H38Z"/>'
      + '<path d="M18 28C12 36 12 44 18 52"/><path d="M82 28C88 36 88 44 82 52"/><path d="M12 22C4 34 4 46 12 58"/><path d="M88 22C96 34 96 46 88 58"/>'
      + poly(16, 12, 6, 2.6) + poly(84, 12, 6, 2.6) + '<ellipse cx="86" cy="80" rx="4" ry="3"/><path d="M90 80V68H96"/>';
  }
};
const wrap = b => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="1800" height="1800"><rect width="100" height="100" fill="#fff"/><g fill="none" stroke="#111" stroke-width="0.6" stroke-linejoin="round" stroke-linecap="round">${b}</g></svg>`;
const svgToPng = (svg, size = 1800) => new Promise((ok, no) => {
  const i = new Image();
  i.onload = () => { const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, size, size); x.drawImage(i, 0, 0, size, size); ok(c.toDataURL('image/png')); };
  i.onerror = no;
  i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
});

function makeDrawing() {
  const keys = Object.keys(THEMES), t = $('#tema').value;
  drawing = wrap(THEMES[t === 'random' ? keys[Math.random() * keys.length | 0] : t]());
  $('#art').innerHTML = drawing;
  $('#out2').hidden = false;
  $('#out2').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
  msg('Desenho pronto! Baixe em PDF ou PNG.');
}

/* ---------- Eventos ---------- */
const count = () => { const n = parse($('#w').value, true).length; $('#count').textContent = `${n}/${MAX} palavras`; $('#count').style.color = n > MAX ? '#c0392b' : ''; };
const save = () => { try { localStorage.setItem('cp', JSON.stringify({ w: $('#w').value, lv: document.querySelector('[name=lv]:checked').value })); } catch (e) {} };

$('#w').addEventListener('input', () => { count(); save(); });
$('#ex').onclick = () => { $('#w').value = SAMPLE; count(); save(); };
document.querySelectorAll('[name=lv]').forEach(r => r.addEventListener('change', save));
$('#grid').addEventListener('click', e => { if (e.target.tagName === 'SPAN') e.target.classList.toggle('on'); });
$('#show').onchange = e => $('#grid').classList.toggle('show', e.target.checked);
$('#again').onclick = () => $('#f').requestSubmit();
$('#img').onclick = makeDrawing;
$('#more').onclick = makeDrawing;

$('#f').addEventListener('submit', e => {
  e.preventDefault();
  let words = parse($('#w').value, $('#acc').checked), note = '';
  if (words.length < 3) return msg('Digite pelo menos 3 palavras para gerar o caça-palavras.');
  if (words.length > MAX) { words = words.slice(0, MAX); note = `Usamos as primeiras ${MAX} palavras da lista. `; }
  const lv = +document.querySelector('[name=lv]:checked').value;
  puzzle = { ...build(words, lv, +$('#size').value), words, lv, title: $('#title').value.trim() || 'Caça-Palavras' };
  renderPuzzle(puzzle);
  msg(note + 'Pronto! Jogue na tela ou baixe o PDF.');
});

$('#dl').onclick = () => puzzle && pdfPuzzle(puzzle, $('#key').checked);
$('#dlimg').onclick = async () => {
  const d = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4' });
  header(d, 'Hora de colorir!');
  d.addImage(await svgToPng(drawing), 'PNG', 15, 52, 180, 180);
  footer(d); d.save('desenho-para-colorir.pdf');
};
$('#dlpng').onclick = async () => { const a = document.createElement('a'); a.href = await svgToPng(drawing); a.download = 'desenho-para-colorir.png'; a.click(); };

try { const s = JSON.parse(localStorage.getItem('cp')); if (s) { $('#w').value = s.w; (document.querySelector(`[name=lv][value="${s.lv}"]`) || {}).checked = true; } } catch (e) {}
count();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
