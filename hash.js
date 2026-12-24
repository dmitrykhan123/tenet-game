const $ = id => document.getElementById(id);
const known = [...document.querySelectorAll('main table tr')].slice(1).map(r => [r.cells[0].textContent, r.cells[1].textContent]);
const sha = async b => [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].map(x => x.toString(16).padStart(2, '0')).join('');
function show(out, hash) {
  const hit = known.find(k => k[1] === hash);
  out.textContent = hash + (hit ? ' — совпадает: ' + hit[0] : ' — в таблице такого хэша нет');
  out.className = hit ? 'ok' : 'warn';
  out.style.overflowWrap = 'anywhere';
}
$('file').onchange = async e => { const f = e.target.files[0]; if (f) show($('fileOut'), await sha(await f.arrayBuffer())) };
$('salt').oninput = $('text').oninput = async () => {
  const s = $('salt').value.trim(), t = $('text').value.trim();
  if (s && t) show($('textOut'), await sha(new TextEncoder().encode(s + '|' + t))); else $('textOut').textContent = '';
};
