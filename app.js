// CarOK – aplicativo principal (Fase 1: leitura do PDF da notificação).
// Os dados ficam guardados só neste celular (localStorage).
import { textoDoPdf, analisar, formatarCar, limparCar, carValido, dataISO } from './leitor.js';

const raiz = document.getElementById('conteudo');
const anuncio = document.getElementById('anuncio');
const CHAVE = 'carok-v1';
let TEXTOS = null;
let tela = { nome: 'inicio' };
let falando = false;

// ---------- dados ----------
let memoria = null;
function ler() {
  try { const s = localStorage.getItem(CHAVE); if (s) return JSON.parse(s); } catch (e) {}
  return memoria || { imoveis: [], letraGrande: false };
}
function gravar(d) {
  memoria = d;
  try { localStorage.setItem(CHAVE, JSON.stringify(d)); } catch (e) {}
  atualizarSelo(d);
}
const novoId = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2));
const hoje = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
function somarDias(n) { const d = hoje(); d.setDate(d.getDate() + n); return dataISO(d); }

function avisosPendentes(d) {
  const r = [];
  for (const im of d.imoveis) for (const a of im.avisos) if (!a.confirmado && !a.resolvido) r.push({ im, a });
  return r;
}
function acharAviso(d, id) {
  for (const im of d.imoveis) { const a = im.avisos.find(x => x.id === id); if (a) return { im, a }; }
  return null;
}
function atualizarSelo(d) {
  try {
    const n = avisosPendentes(d).length;
    if (navigator.setAppBadge) n ? navigator.setAppBadge(n) : navigator.clearAppBadge();
  } catch (e) {}
}

// ---------- textos ----------
function txt(a) {
  const t = TEXTOS.tipos[a.tipo] || TEXTOS.tipos.outro;
  const ex = (a.exemplo && t.exemplo) || {};
  return {
    nome: t.nome,
    frase: ex.frase || t.frase,
    aconteceu: ex.aconteceu || t.aconteceu,
    importante: ex.importante || t.importante,
    fazer: ex.fazer || t.fazer,
    segundo: ex.segundo || t.segundo
  };
}
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function dataBR(iso) { if (!iso) return ''; const [a, m, d] = iso.split('-'); return `${d}/${m}/${a}`; }
function diasAte(iso) { const [a, m, d] = iso.split('-').map(Number); return Math.round((new Date(a, m - 1, d) - hoje()) / 864e5); }
function textoPrazo(a) {
  if (!a.prazo) return { curto: 'Prazo: veja na notificação', resto: '', fala: 'O prazo está na notificação.' };
  const n = diasAte(a.prazo);
  if (n < 0) return { curto: `O prazo acabou em ${dataBR(a.prazo)}`, resto: 'Procure ajuda o quanto antes', fala: `O prazo acabou em ${dataBR(a.prazo)}. Procure ajuda o quanto antes.` };
  const resto = n === 0 ? 'Termina hoje' : n === 1 ? 'Falta 1 dia' : `Faltam ${n} dias`;
  return { curto: `Prazo: até ${dataBR(a.prazo)}`, resto, fala: `Prazo: até ${dataBR(a.prazo)}. ${resto}.` };
}

// ---------- ícones ----------
const IC = {
  voltar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>',
  info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 11v6M12 7.5v.5"/></svg>',
  som: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 010 7M18.5 5.5a9 9 0 010 13"/></svg>',
  ok: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  conversa: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg>',
  menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 11v6M12 7.5v.5"/></svg>',
  girar: '<svg class="girar" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#1B5E20" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M12 3a9 9 0 109 9"/></svg>'
};
const LOGO = (alt = 'CarOK') => `<img src="logo.webp" alt="${esc(alt)}" width="56" height="56">`;
const topo = (titulo, voltar = 'voltar-imoveis', rotulo = 'Voltar') =>
  `<div class="topo">${voltar ? `<button type="button" class="icone-btn" data-acao="${voltar}" aria-label="${esc(rotulo)}">${IC.voltar}</button>` : ''}${LOGO('')}<h1 class="titulo" tabindex="-1">${titulo}</h1></div>`;

// ---------- telas ----------
const TELAS = {
  inicio() {
    return `<div class="corpo inicio">
      <img src="logo.webp" alt="Logo do CarOK: folha verde com um sinal de certo" width="300" height="300">
      <h1 tabindex="-1">Bem-vindo ao CarOK</h1>
      <p>Receba no celular qualquer aviso que o CAR enviar sobre o seu imóvel, explicado de um jeito simples.</p>
      <div class="espaco"></div>
      <button type="button" class="btn" data-acao="ir-cadastro">Começar</button>
      <button type="button" class="btn secundario" data-acao="exemplo">Ver um exemplo</button>
    </div>`;
  },

  cadastro(t) {
    const d = ler();
    const voltar = d.imoveis.length ? 'voltar-imoveis' : 'ir-inicio';
    return `${topo('Cadastre seu imóvel', voltar)}
    <form class="corpo" data-form="cadastro" novalidate>
      <p>Digite o número do CAR que está no recibo do cadastro.</p>
      <label>Número do CAR
        <input type="text" name="car" autocomplete="off" autocapitalize="characters" spellcheck="false" inputmode="text"
          value="${esc(t.car || '')}" aria-describedby="car-ajuda${t.erro ? ' car-erro' : ''}" ${t.erro ? 'aria-invalid="true"' : ''} required>
        <span id="car-ajuda" class="ajuda">Exemplo: SP-3554003-A1B2.C3D4.E5F6.…</span>
        ${t.erro ? `<span id="car-erro" class="erro">${esc(t.erro)}</span>` : ''}
      </label>
      <label>Nome do imóvel (como você chama)
        <input type="text" name="apelido" autocomplete="off" value="${esc(t.apelido || '')}" placeholder="Ex.: Sítio São José">
      </label>
      <div class="caixa verde dica">${IC.info}<span>Precisa de ajuda? O seu técnico ou a Casa da Agricultura (CATI) pode cadastrar para você.</span></div>
      <div class="espaco"></div>
      <button type="submit" class="btn">Salvar imóvel</button>
    </form>`;
  },

  imoveis() {
    const d = ler();
    const cartoes = d.imoveis.map(im => {
      const pend = im.avisos.filter(a => !a.resolvido);
      const novos = pend.filter(a => !a.confirmado);
      const selo = novos.length ? `<span class="selo novo">${novos.length === 1 ? '1 aviso novo' : novos.length + ' avisos novos'}</span>`
        : pend.length ? '<span class="selo">Aviso lido</span>' : '<span class="selo">Tudo certo</span>';
      const lista = pend.map(a => {
        const p = textoPrazo(a);
        return `<li><button type="button" class="btn ${a.confirmado ? 'secundario' : 'alerta'} pequeno" data-acao="ver-aviso" data-id="${a.id}">${esc(txt(a).nome)}${a.prazo ? ` – ${esc(p.resto.toLowerCase())}` : ''}</button></li>`;
      }).join('');
      return `<section class="cartao ${novos.length ? 'pendente' : ''}" aria-label="${esc(im.apelido)}">
        <div class="linha"><div><div class="nome">${esc(im.apelido)}</div><div class="car">CAR ${esc(im.car)}</div></div>${selo}</div>
        ${pend.length ? `<ul class="lista-avisos">${lista}</ul>` : '<p>Nenhuma pendência no CarOK. Fique atento às próximas notificações do CAR.</p>'}
        <button type="button" class="btn secundario pequeno" data-acao="ir-ler" data-id="${im.id}">Abrir notificação do CAR (PDF)</button>
      </section>`;
    }).join('');
    return `<div class="topo">${LOGO('')}<h1 class="titulo" tabindex="-1">Meus imóveis</h1>
        <button type="button" class="icone-btn" data-acao="ir-sobre" aria-label="Sobre o CarOK e ajustes">${IC.menu}</button></div>
      <div class="corpo">
        ${cartoes}
        <button type="button" class="btn secundario" data-acao="ir-cadastro">+ Cadastrar outro imóvel</button>
        <div class="caixa verde dica">${IC.info}<span>Vai pedir crédito rural (Pronaf) ou seguro rural? O banco pode pedir o CAR em dia. Resolva as pendências antes.</span></div>
      </div>`;
  },

  ler(t) {
    const d = ler(); const im = d.imoveis.find(x => x.id === t.imovel);
    return `${topo('Abrir notificação do CAR')}
    <div class="corpo">
      <p>Imóvel: <strong>${esc(im ? im.apelido : '')}</strong></p>
      <p>Escolha o arquivo PDF da notificação que o CAR enviou. O CarOK lê o arquivo aqui mesmo no celular. Nada é enviado pela internet.</p>
      ${t.erro ? `<p class="erro" role="alert">${esc(t.erro)}</p>` : ''}
      ${t.lendo ? `<div class="carregando" role="status">${IC.girar}<span>Lendo a notificação…</span></div>` :
      `<label class="btn" for="arquivo-pdf">Escolher o PDF da notificação</label>
       <input id="arquivo-pdf" class="so-leitor" type="file" accept="application/pdf,.pdf" data-entrada="pdf">`}
      <div class="caixa verde dica">${IC.info}<span>A notificação fica no sistema do CAR e no aplicativo Meu Imóvel Rural. O seu técnico ou a CATI pode ajudar a baixar o PDF.</span></div>
      <div class="espaco"></div>
      <a class="btn-link" href="notificacao_exemplo.pdf" download>Baixar uma notificação de exemplo (dados fictícios)</a>
    </div>`;
  },

  conferir(t) {
    const d = ler(); const im = d.imoveis.find(x => x.id === t.imovel);
    const r = t.resultado;
    const outroCar = r.cars.length && !r.cars.some(c => limparCar(c) === limparCar(im.car));
    const opcoes = Object.entries(TEXTOS.tipos).map(([id, tp]) =>
      `<label class="check"><input type="checkbox" name="tipo" value="${id}" ${r.tipos.includes(id) ? 'checked' : ''}>${esc(tp.nome)}</label>`).join('');
    return `${topo('Confira a notificação', 'ir-ler-de-novo')}
    <form class="corpo" data-form="conferir">
      ${!r.temTexto ? '<p class="erro" role="alert">Não foi possível ler o texto deste PDF (pode ser uma foto ou um arquivo escaneado). Marque abaixo o assunto da notificação.</p>' : ''}
      ${outroCar ? `<p class="erro" role="alert">Atenção: o número do CAR desta notificação (${esc(r.cars[0])}) é diferente do número cadastrado para ${esc(im.apelido)}. Confira se é o imóvel certo.</p>` : ''}
      <fieldset class="caixa" style="border:0;margin:0">
        <legend><h2>O que a notificação pede</h2></legend>
        <p class="ajuda">O CarOK marcou o que encontrou. Você ou o técnico podem corrigir.</p>
        ${opcoes}
      </fieldset>
      <label>Prazo para responder
        <input type="date" name="prazo" value="${esc(r.prazo ? r.prazo.data : '')}">
        <span class="ajuda">${r.prazo ? 'Encontrado na notificação. Confira.' : 'Não encontrei o prazo. Se souber, digite a data.'}</span>
      </label>
      <div class="espaco"></div>
      <button type="submit" class="btn">Salvar e ver o aviso</button>
    </form>`;
  },

  aviso(t) {
    const d = ler(); const r = acharAviso(d, t.id);
    if (!r) return TELAS.imoveis();
    const { im, a } = r; const x = txt(a); const p = textoPrazo(a);
    const n = a.vistas || 1;
    const repetido = !a.confirmado && n >= 2;
    const titulo = a.confirmado ? 'Aviso: seu CAR tem pendência a ser resolvida'
      : repetido ? `${n}º aviso: seu CAR ainda tem pendência a ser resolvida` : 'Aviso: seu CAR tem pendência a ser resolvida';
    const cabeca = repetido ? `${n}º aviso do CAR` : 'Aviso do CAR';
    const blocoFazer = `<div class="caixa borda"><h2 class="dica" style="align-items:center">${IC.conversa}<span>${a.exemplo ? 'Resposta da CATI (exemplo)' : 'O que fazer'}</span></h2><p class="pre">${esc(x.fazer)}</p></div>`;
    const ajuda = `<div class="caixa verde"><h2>Onde buscar ajuda</h2><p>${esc(TEXTOS.onde_buscar_ajuda)}</p></div>`;
    const prazo = `<div class="caixa prazo"><span>${esc(p.curto)}</span><strong>${esc(p.resto)}</strong></div>`;
    const miolo = repetido
      ? `<p>O senhor ainda não compareceu na CATI para regularizar o seu CAR e nem procurou um técnico. ${esc(x.segundo)}</p>${prazo}${blocoFazer}${ajuda}`
      : `<p class="frase">${esc(x.frase)}</p>
         <div class="caixa"><div class="bloco"><h2>O que aconteceu</h2><p>${esc(x.aconteceu)}</p></div><div class="bloco"><h2>Por que é importante</h2><p>${esc(x.importante)}</p></div></div>
         ${prazo}${blocoFazer}${ajuda}`;
    const rodape = a.confirmado
      ? `<button type="button" class="btn" data-acao="resolvido" data-id="${a.id}">A CATI ou o técnico já resolveu</button>`
      : `<button type="button" class="btn" data-acao="confirmar" data-id="${a.id}">Clik no SIM, recebi e entendi</button>`;
    return `<div class="tela-aviso ${repetido ? 'repetido' : ''}" style="flex:1;display:flex;flex-direction:column">
      <div class="topo"><button type="button" class="icone-btn" data-acao="fechar-aviso" data-id="${a.id}" aria-label="${a.confirmado ? 'Voltar' : 'Fechar sem confirmar'}" style="color:var(--laranja)">${IC.voltar}</button>${LOGO('')}<span class="cabeca">${esc(cabeca)} · ${esc(im.apelido)}</span></div>
      <div class="corpo">
        <h1 tabindex="-1">${esc(titulo)}</h1>
        <button type="button" class="ouvir" data-acao="ouvir" data-id="${a.id}" aria-pressed="${falando}">${IC.som}<span>${falando ? 'Parar de ouvir' : 'Ouvir este aviso'}</span></button>
        ${miolo}
      </div>
      <div class="rodape">${rodape}</div>
    </div>`;
  },

  recebido(t) {
    const d = ler(); const r = acharAviso(d, t.id);
    const p = r ? textoPrazo(r.a) : null;
    const mais = avisosPendentes(d).length;
    return `<div class="corpo centro">
      <div class="ok-icones">${LOGO('CarOK').replace('width="56" height="56"', 'width="96" height="96"')}<div class="circulo-ok">${IC.ok}</div></div>
      <h1 tabindex="-1">Obrigado!</h1>
      <p class="frase">O senhor recebeu e entendeu o aviso.</p>
      <div class="caixa verde"><p>Agora compareça na CATI ou procure um técnico${p && r.a.prazo ? ` até <strong>${dataBR(r.a.prazo)}</strong>` : ''} para resolver a pendência.</p></div>
      <div class="espaco"></div>
      <button type="button" class="btn" data-acao="${mais ? 'proximo-aviso' : 'voltar-imoveis'}">${mais ? 'Ver o próximo aviso' : 'Voltar aos meus imóveis'}</button>
    </div>`;
  },

  pronto(t) {
    const d = ler(); const r = acharAviso(d, t.id);
    return `<div class="corpo centro">
      <div class="ok-icones">${LOGO('CarOK').replace('width="56" height="56"', 'width="96" height="96"')}<div class="circulo-ok">${IC.ok}</div></div>
      <h1 tabindex="-1">Pronto!</h1>
      <p class="frase">Agora o senhor resolveu essa pendência${r ? ` do ${esc(r.im.apelido)}` : ''}.</p>
      <p>A correção foi feita pela CATI ou pelo profissional.</p>
      <div class="caixa verde"><p>Mas deve ficar atento às próximas notificações do CarOK.</p></div>
      <div class="espaco"></div>
      <button type="button" class="btn" data-acao="voltar-imoveis">Voltar aos meus imóveis</button>
    </div>`;
  },

  pergunta(t) {
    return `${topo(esc(t.titulo), t.voltar || 'voltar-imoveis')}
    <div class="corpo">
      <p class="frase">${esc(t.texto)}</p>
      <div class="espaco"></div>
      <button type="button" class="btn ${t.perigo ? 'alerta' : ''}" data-acao="${t.sim}" data-id="${esc(t.id || '')}">${esc(t.rotuloSim)}</button>
      <button type="button" class="btn secundario" data-acao="${t.nao}" data-id="${esc(t.id || '')}">${esc(t.rotuloNao)}</button>
    </div>`;
  },

  sobre() {
    const d = ler();
    return `${topo('Sobre o CarOK')}
    <div class="corpo">
      <div class="caixa"><p>O CarOK explica em linguagem simples as notificações do Cadastro Ambiental Rural (CAR) e lembra o produtor do prazo, até ele confirmar que recebeu o aviso.</p>
      <p style="margin-top:12px">O CarOK <strong>não substitui</strong> o sistema oficial do CAR nem o aplicativo Meu Imóvel Rural. A resposta à notificação continua sendo feita lá, com a ajuda da CATI ou de um técnico.</p></div>
      <div class="caixa verde"><h2>Seus dados</h2><p>Os imóveis e as notificações ficam guardados só neste celular. Nada é enviado pela internet.</p></div>
      <label class="check"><input type="checkbox" data-entrada="letra" ${d.letraGrande ? 'checked' : ''}>Letra maior</label>
      <a class="btn secundario" href="https://www.car.gov.br" target="_blank" rel="noopener">Abrir o site oficial do CAR</a>
      <button type="button" class="btn secundario" data-acao="exemplo">Ver um exemplo</button>
      <div class="espaco"></div>
      <button type="button" class="btn-link" data-acao="apagar">Apagar todos os dados deste celular</button>
      <p class="ajuda">CarOK – código aberto. Versão 1.0 (Fase 1: leitura do PDF da notificação).</p>
    </div>`;
  }
};

// ---------- desenhar ----------
function mostrar(nova, opts = {}) {
  pararFala();
  tela = nova;
  const d = ler();
  if (tela.nome === 'aviso' && opts.contar !== false) {
    const r = acharAviso(d, tela.id);
    if (r && !r.a.confirmado) { r.a.vistas = (r.a.vistas || 0) + 1; r.a.ultimaVista = new Date().toISOString(); gravar(d); }
  }
  desenhar(opts.foco !== false);
}
function desenhar(focar = true) {
  raiz.innerHTML = TELAS[tela.nome](tela);
  document.documentElement.classList.toggle('letra-grande', !!ler().letraGrande);
  if (focar) { const h = raiz.querySelector('h1'); if (h) { h.focus({ preventScroll: true }); } window.scrollTo(0, 0); }
}

function inicial() {
  const d = ler();
  if (!d.imoveis.length) return { nome: 'inicio' };
  const p = avisosPendentes(d);
  return p.length ? { nome: 'aviso', id: p[0].a.id } : { nome: 'imoveis' };
}

// ---------- falar ----------
function pararFala() { try { window.speechSynthesis && speechSynthesis.cancel(); } catch (e) {} falando = false; }
function falar(id) {
  const sy = window.speechSynthesis;
  if (!sy) { anuncio.textContent = 'Este celular não consegue ler o aviso em voz alta.'; return; }
  if (falando) { pararFala(); desenhar(false); return; }
  const r = acharAviso(ler(), id); if (!r) return;
  const x = txt(r.a); const p = textoPrazo(r.a);
  const texto = ['Aviso: seu CAR tem pendência a ser resolvida.', x.frase, 'O que aconteceu:', x.aconteceu, 'Por que é importante:', x.importante, p.fala,
    r.a.exemplo ? 'Resposta da CATI:' : 'O que fazer:', x.fazer.replace(/•/g, ''), 'Onde buscar ajuda:', TEXTOS.onde_buscar_ajuda].join(' ');
  const u = new SpeechSynthesisUtterance(texto);
  u.lang = 'pt-BR'; u.rate = 0.95;
  const voz = sy.getVoices().find(v => v.lang && v.lang.toLowerCase().startsWith('pt'));
  if (voz) u.voice = voz;
  u.onend = u.onerror = () => { falando = false; if (tela.nome === 'aviso') desenhar(false); };
  sy.cancel(); sy.speak(u); falando = true; desenhar(false);
}

// ---------- exemplo ----------
function criarExemplo() {
  const d = ler();
  let im = d.imoveis.find(x => x.exemplo);
  if (im) d.imoveis = d.imoveis.filter(x => x !== im);
  im = { id: novoId(), exemplo: true, apelido: 'Meu Sítio/Minha Fazenda', car: 'SP-3554003-A1B2.C3D4.E5F6.0718.293A.4B5C.6D7E.8F90', avisos: [] };
  im.avisos.push({ id: novoId(), tipo: 'sobreposicao', exemplo: true, prazo: somarDias(30), criado: new Date().toISOString(), vistas: 0, confirmado: false, resolvido: false });
  im.avisos.push({ id: novoId(), tipo: 'reserva', exemplo: true, prazo: somarDias(30), criado: new Date().toISOString(), vistas: 0, confirmado: false, resolvido: false });
  d.imoveis.unshift(im);
  gravar(d);
  mostrar({ nome: 'aviso', id: im.avisos[0].id });
}

// ---------- ações ----------
const ACOES = {
  'ir-inicio': () => mostrar({ nome: 'inicio' }),
  'ir-cadastro': () => mostrar({ nome: 'cadastro' }),
  'ir-sobre': () => mostrar({ nome: 'sobre' }),
  'voltar-imoveis': () => mostrar(ler().imoveis.length ? { nome: 'imoveis' } : { nome: 'inicio' }),
  'ir-ler': el => mostrar({ nome: 'ler', imovel: el.dataset.id }),
  'ir-ler-de-novo': () => mostrar({ nome: 'ler', imovel: tela.imovel }),
  'exemplo': criarExemplo,
  'ver-aviso': el => mostrar({ nome: 'aviso', id: el.dataset.id }),
  'fechar-aviso': () => mostrar({ nome: 'imoveis' }),
  'ouvir': el => falar(el.dataset.id),
  'confirmar': el => {
    const d = ler(); const r = acharAviso(d, el.dataset.id);
    if (r) { r.a.confirmado = true; r.a.confirmadoEm = new Date().toISOString(); gravar(d); }
    mostrar({ nome: 'recebido', id: el.dataset.id });
  },
  'proximo-aviso': () => { const p = avisosPendentes(ler()); mostrar(p.length ? { nome: 'aviso', id: p[0].a.id } : { nome: 'imoveis' }); },
  'resolvido': el => mostrar({ nome: 'pergunta', titulo: 'Pendência resolvida?', texto: 'A CATI ou o técnico já resolveu esta pendência no sistema do CAR?',
    sim: 'resolvido-sim', nao: 'ver-aviso', id: el.dataset.id, voltar: 'voltar-imoveis', rotuloSim: 'Sim, já foi resolvida', rotuloNao: 'Ainda não' }),
  'resolvido-sim': el => {
    const d = ler(); const r = acharAviso(d, el.dataset.id);
    if (r) { r.a.resolvido = true; r.a.resolvidoEm = new Date().toISOString(); gravar(d); }
    mostrar({ nome: 'pronto', id: el.dataset.id });
  },
  'apagar': () => mostrar({ nome: 'pergunta', titulo: 'Apagar os dados', texto: 'Apagar todos os imóveis e avisos guardados neste celular? Isso não pode ser desfeito.',
    sim: 'apagar-sim', nao: 'ir-sobre', voltar: 'ir-sobre', perigo: true, rotuloSim: 'Sim, apagar tudo', rotuloNao: 'Não apagar' }),
  'apagar-sim': () => {
    gravar({ imoveis: [], letraGrande: false });
    mostrar({ nome: 'inicio' });
  }
};

raiz.addEventListener('click', e => {
  const el = e.target.closest('[data-acao]');
  if (el && ACOES[el.dataset.acao]) { e.preventDefault(); ACOES[el.dataset.acao](el); }
});

raiz.addEventListener('submit', e => {
  e.preventDefault();
  const f = e.target; const d = ler();
  if (f.dataset.form === 'cadastro') {
    const car = f.car.value.trim(); const apelido = f.apelido.value.trim() || 'Meu imóvel';
    if (!carValido(car)) {
      tela = { nome: 'cadastro', car, apelido: f.apelido.value, erro: 'Confira o número. Ele começa com a sigla do estado e o código da cidade, por exemplo SP-3554003-…' };
      desenhar(false); f.ownerDocument.querySelector('input[name=car]').focus(); anuncio.textContent = tela.erro; return;
    }
    if (d.imoveis.some(x => limparCar(x.car) === limparCar(car))) {
      tela = { nome: 'cadastro', car, apelido: f.apelido.value, erro: 'Este número de CAR já está cadastrado.' };
      desenhar(false); f.ownerDocument.querySelector('input[name=car]').focus(); anuncio.textContent = tela.erro; return;
    }
    d.imoveis.push({ id: novoId(), apelido, car: formatarCar(car), avisos: [] });
    gravar(d); anuncio.textContent = 'Imóvel salvo.';
    mostrar({ nome: 'imoveis' });
  }
  if (f.dataset.form === 'conferir') {
    const tipos = [...f.querySelectorAll('input[name=tipo]:checked')].map(i => i.value);
    if (!tipos.length) {
      let e = f.querySelector('.erro-tipo');
      if (!e) { e = document.createElement('p'); e.className = 'erro erro-tipo'; e.setAttribute('role', 'alert'); f.querySelector('fieldset').after(e); }
      e.textContent = 'Marque pelo menos um assunto da notificação.'; return;
    }
    const im = d.imoveis.find(x => x.id === tela.imovel);
    const prazo = f.prazo.value || null; const novos = [];
    for (const tipo of tipos) {
      const a = { id: novoId(), tipo, prazo, criado: new Date().toISOString(), vistas: 0, confirmado: false, resolvido: false, arquivo: tela.arquivo };
      im.avisos.push(a); novos.push(a);
    }
    gravar(d);
    mostrar({ nome: 'aviso', id: novos[0].id });
  }
});

raiz.addEventListener('change', async e => {
  const el = e.target;
  if (el.dataset.entrada === 'letra') {
    const d = ler(); d.letraGrande = el.checked; gravar(d);
    document.documentElement.classList.toggle('letra-grande', el.checked);
  }
  if (el.dataset.entrada === 'pdf' && el.files && el.files[0]) {
    const arq = el.files[0]; const imovel = tela.imovel;
    tela = { nome: 'ler', imovel, lendo: true }; desenhar(false);
    try {
      const texto = await textoDoPdf(arq);
      const resultado = analisar(texto, TEXTOS.tipos);
      mostrar({ nome: 'conferir', imovel, resultado, arquivo: arq.name });
    } catch (err) {
      console.error(err);
      tela = { nome: 'ler', imovel, erro: 'Não foi possível abrir este arquivo. Confira se é o PDF da notificação.' }; desenhar(false);
    }
  }
});

// Ao voltar para o aplicativo, o aviso não confirmado aparece de novo.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible' || !TEXTOS) return;
  if (tela.nome === 'imoveis' || tela.nome === 'inicio') {
    const p = avisosPendentes(ler());
    if (p.length) mostrar({ nome: 'aviso', id: p[0].a.id });
  }
});

// ---------- começar ----------
(async function () {
  try { TEXTOS = await (await fetch('avisos.json')).json(); }
  catch (e) { raiz.innerHTML = '<p style="padding:24px">Não foi possível abrir o CarOK. Tente de novo.</p>'; return; }
  atualizarSelo(ler());
  mostrar(inicial(), { foco: false });
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
})();
