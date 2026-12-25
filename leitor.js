// Leitura do PDF da notificação do CAR, feita no próprio celular.
// Nenhum dado sai do aparelho.

let pdfjs = null;
async function carregarPdfjs() {
  if (!pdfjs) {
    pdfjs = await import('./pdf.min.mjs');
    pdfjs.GlobalWorkerOptions.workerSrc = new URL('./pdf.worker.min.mjs', import.meta.url).href;
  }
  return pdfjs;
}

export async function textoDoPdf(arquivo) {
  const lib = await carregarPdfjs();
  const dados = new Uint8Array(await arquivo.arrayBuffer());
  const doc = await lib.getDocument({ data: dados }).promise;
  const partes = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const pag = await doc.getPage(i);
    const c = await pag.getTextContent();
    partes.push(c.items.map(it => it.str + (it.hasEOL ? '\n' : ' ')).join(''));
  }
  try { await (doc.destroy ? doc.destroy() : doc.loadingTask?.destroy()); } catch (e) {}
  return partes.join('\n');
}

// Sem acento, minúsculas e espaços simples, para procurar as palavras.
export function normalizar(t) {
  return ' ' + t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[’`´]/g, "'").replace(/\s+/g, ' ') + ' ';
}

// Número do CAR: UF-código do município (7 dígitos)-código, com ou sem pontos.
const RE_CAR = /\b([A-Z]{2})\s*-\s*(\d{7})\s*-\s*((?:[0-9A-F]{4}\s*\.?\s*){2,8})/g;
export function limparCar(t) {
  return (t || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
}
export function formatarCar(t) {
  const l = limparCar(t);
  const m = l.match(/^([A-Z]{2})(\d{7})([0-9A-F]+)$/);
  if (!m) return (t || '').toUpperCase().trim();
  const blocos = m[3].match(/.{1,4}/g).join('.');
  return `${m[1]}-${m[2]}-${blocos}`;
}
export function carValido(t) {
  return /^[A-Z]{2}\d{7}[0-9A-F]{8,32}$/.test(limparCar(t));
}

function acharCars(texto) {
  const achados = new Set();
  for (const m of texto.toUpperCase().matchAll(RE_CAR)) {
    const n = formatarCar(m[1] + m[2] + m[3].replace(/[\s.]/g, ''));
    if (carValido(n)) achados.add(n);
  }
  return [...achados];
}

function paraData(d, m, a) {
  a = a.length === 2 ? '20' + a : a;
  const dt = new Date(Number(a), Number(m) - 1, Number(d));
  return isNaN(dt) || dt.getDate() !== Number(d) ? null : dt;
}
export function dataISO(dt) {
  const z = n => String(n).padStart(2, '0');
  return `${dt.getFullYear()}-${z(dt.getMonth() + 1)}-${z(dt.getDate())}`;
}

// Prazo: data perto da palavra "prazo"; se não houver, "prazo de N dias" contado da data do documento.
function acharPrazo(norm) {
  const reData = /(\d{1,2})\/(\d{1,2})\/(\d{2,4})/g;
  const pos = [...norm.matchAll(/prazo|ate o dia|data limite|vencimento/g)].map(m => m.index);
  for (const p of pos) {
    const trecho = norm.slice(p, p + 160);
    const m = [...trecho.matchAll(reData)][0];
    if (m) { const dt = paraData(m[1], m[2], m[3]); if (dt) return { data: dataISO(dt), como: 'data' }; }
  }
  const dias = norm.match(/prazo (?:de|maximo de)? ?(\d{1,3}) ?(?:\(\w+\) ?)?dias/);
  if (dias) {
    const datas = [...norm.matchAll(reData)].map(m => paraData(m[1], m[2], m[3])).filter(Boolean);
    const base = datas.length ? datas[0] : new Date();
    const dt = new Date(base); dt.setDate(dt.getDate() + Number(dias[1]));
    return { data: dataISO(dt), como: 'dias', dias: Number(dias[1]) };
  }
  return null;
}

export function analisar(texto, tipos) {
  const norm = normalizar(texto);
  const achados = [];
  for (const [id, t] of Object.entries(tipos)) {
    if (!t.palavras || !t.palavras.length) continue;
    if (t.palavras.some(p => norm.includes(p))) achados.push(id);
  }
  return {
    cars: acharCars(texto),
    tipos: achados.length ? achados : ['outro'],
    prazo: acharPrazo(norm),
    temTexto: norm.trim().length > 20
  };
}
