import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';

const HASH_INICIAL = location.hash; // lido antes do Supabase limpar o endereço
const BUSCA_INICIAL = location.search;
const LINK_COM_ERRO = /error_code=|error_description=/.test(HASH_INICIAL + BUSCA_INICIAL);
const LINK_DE_CONFIRMACAO = /type=signup|type=email|type=magiclink/.test(HASH_INICIAL) || /[?&]code=/.test(BUSCA_INICIAL);

/* ---------- utilidades ---------- */
const pad = (n) => String(n).padStart(2, '0');
const isoDe = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const hoje = () => isoDe(new Date());
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const CURTO = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const num = (n) => Number(n || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const brl = (n) => 'R$ ' + num(n);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : 'id-' + Date.now() + '-' + Math.random().toString(16).slice(2));
const diasNoMes = (y, m) => new Date(y, m, 0).getDate();
const addMes = (y, m, k) => { const t = y * 12 + (m - 1) + k; return [Math.floor(t / 12), (t % 12) + 1]; };
const amanha = () => { const d = new Date(); d.setDate(d.getDate() + 1); return isoDe(d); };
const ontem = () => { const d = new Date(); d.setDate(d.getDate() - 1); return isoDe(d); };
function quando(iso) {
  if (iso === hoje()) return 'hoje';
  if (iso === ontem()) return 'ontem';
  const [Y, M, D] = iso.split('-');
  return D + ' ' + CURTO[M - 1] + (Number(Y) !== new Date().getFullYear() ? ' ' + Y : '');
}
function dataCurta(iso) { const [, M, D] = iso.split('-'); return D + ' ' + CURTO[M - 1]; }
function parseValor(s) {
  s = String(s || '').replace(/[^\d,.]/g, '');
  if (!s) return 0;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  else if ((s.match(/\./g) || []).length > 1 || /\.\d{3}$/.test(s)) s = s.replace(/\./g, '');
  const v = Math.round(parseFloat(s) * 100) / 100;
  return isFinite(v) ? v : 0;
}
const valorParaCampo = (v) => (v ? num(v) : '');

/* ---------- categorias ---------- */
const ICONES = {
  'Alimentação': 'M3 11h18a9 9 0 0 1-18 0z',
  'Transporte': 'M12 4l8 16H4z',
  'Moradia': 'M12 4l8 7v9H4v-9z',
  'Lazer': 'M12 2c.8 5.2 4.8 9.2 10 10-5.2.8-9.2 4.8-10 10-.8-5.2-4.8-9.2-10-10 5.2-.8 9.2-4.8 10-10z',
  'Mimos': 'M12 20L4.2 12.2a4.6 4.6 0 0 1 7.8-5.4 4.6 4.6 0 0 1 7.8 5.4z',
  'Assinaturas': 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm0 2.5v13a6.5 6.5 0 0 0 0-13z',
  'Trabalho': 'M5 6h14v13H5z',
  'Saúde': 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',
  'Educação': 'M3 7.5l9-3.5 9 3.5-9 3.5zM6 10.6v4.4c0 1.7 2.7 3.5 6 3.5s6-1.8 6-3.5v-4.4l-6 2.4z',
  'Pets': 'M7 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4zm10 0a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM4.5 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4zm15 0a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM12 11c3 0 6 4 6 7 0 1.7-1.5 2-3 2-1.2 0-2-.6-3-.6s-1.8.6-3 .6c-1.5 0-3-.3-3-2 0-3 3-7 6-7z'
};
const ICONE_PADRAO = 'M12 5a7 7 0 1 1 0 14 7 7 0 0 1 0-14z';
const CATS_PADRAO = Object.keys(ICONES);
const CATS_INICIAIS = ['Alimentação', 'Transporte', 'Moradia', 'Lazer', 'Assinaturas', 'Trabalho'];
const icone = (cat, size = 20) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="#1E1E1E" aria-hidden="true"><path fill-rule="evenodd" d="${ICONES[cat] || ICONE_PADRAO}"></path></svg>`;
const FREQ = [['mensal', 'Todo mês'], ['trimestral', 'A cada 3 meses'], ['anual', 'Todo ano']];
const FORMAS = ['Pix', 'Transferência', 'Boleto', 'Dinheiro'];
const FORMAS_GASTO = ['Dinheiro', 'Pix', 'Débito', 'Crédito'];

/* ---------- SVGs ---------- */
const SVG = {
  voltar: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"></path></svg>',
  prox: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"></path></svg>',
  ant: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"></path></svg>',
  chevron: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#757575" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"></path></svg>',
  mais: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"></path></svg>',
  lixo: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"></path></svg>',
  olho: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"></path><circle cx="12" cy="12" r="3"></circle></svg>',
  olhoOff: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6 0 10 7 10 7a17 17 0 0 1-3.2 3.9M6.6 6.6C3.9 8.3 2 12 2 12s4 7 10 7a9.6 9.6 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2"></path></svg>',
  logo: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 17l5-5 4 4 7-8M15 8h5v5"></path></svg>',
  face: '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2M9 9.5v1M15 9.5v1M12 9.5v3.5h-1M9.5 15.5c1.4 1.1 3.6 1.1 5 0"></path></svg>',
  apagar: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 5H9l-6 7 6 7h12zM17 9.5l-5 5M12 9.5l5 5"></path></svg>',
  ok: '<svg class="ok" width="16" height="16" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="10" fill="#131313"></circle><path d="M6 10.2l2.6 2.6L14 7.4" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path></svg>'
};

/* ---------- armazenamento ---------- */
const TABELAS = { gastos: 'gastos', fixos: 'fixos', receb: 'recebimentos' };

function backendLocal() {
  const K = 'financas-local-v1';
  const ler = () => { try { return JSON.parse(localStorage.getItem(K)) || {}; } catch { return {}; } };
  const gravar = (d) => localStorage.setItem(K, JSON.stringify(d));
  const base = () => { const d = ler(); d.gastos ||= []; d.fixos ||= []; d.receb ||= []; return d; };
  return {
    modo: 'local',
    async sessao() { const d = base(); return d.user ? { user: d.user } : null; },
    async criarConta(nome, email) { const d = base(); d.user = { id: 'local', email, user_metadata: { nome } }; d.perfil = { id: 'local', nome, categorias: [] }; gravar(d); return { session: { user: d.user } }; },
    async entrar(email) { const d = base(); d.user = { id: 'local', email, user_metadata: {} }; d.perfil ||= { id: 'local', nome: '', categorias: [] }; gravar(d); return { session: { user: d.user } }; },
    async sair() { const d = base(); d.user = null; gravar(d); },
    async recuperarSenha() {}, async novaSenha() {},
    aoMudarLogin() {},
    async restaurar() { const d = base(); if (!d.user) d.user = { id: 'local', email: ultimoEmail(), user_metadata: {} }; gravar(d); return { user: d.user, refresh_token: 'local' }; },
    async carregar() { const d = base(); return { perfil: d.perfil || { id: 'local', nome: '', categorias: [] }, gastos: d.gastos, fixos: d.fixos, receb: d.receb }; },
    async salvar(t, row) { const d = base(); const i = d[t].findIndex((x) => x.id === row.id); if (i >= 0) d[t][i] = row; else d[t].push(row); gravar(d); return row; },
    async excluir(t, id) { const d = base(); d[t] = d[t].filter((x) => x.id !== id); gravar(d); },
    async salvarPerfil(p) { const d = base(); d.perfil = p; gravar(d); }
  };
}

async function backendSupabase() {
  const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm');
  try { Object.keys(localStorage).filter((k) => k.startsWith('sb-')).forEach((k) => localStorage.removeItem(k)); } catch {} // login não fica guardado no aparelho
  const sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: false, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'implicit', lock: async (_nome, _espera, fn) => await fn() } });
  const ok = ({ data, error }) => { if (error) throw error; return data; };
  const volta = location.origin + location.pathname;
  return {
    modo: 'supabase',
    async sessao() { return ok(await sb.auth.getSession()).session; },
    async criarConta(nome, email, senha) { return ok(await sb.auth.signUp({ email, password: senha, options: { data: { nome }, emailRedirectTo: volta } })); },
    async entrar(email, senha) { return ok(await sb.auth.signInWithPassword({ email, password: senha })); },
    async sair() { await sb.auth.signOut(); },
    async recuperarSenha(email) { ok(await sb.auth.resetPasswordForEmail(email, { redirectTo: volta })); },
    async novaSenha(senha) { ok(await sb.auth.updateUser({ password: senha })); },
    aoMudarLogin(cb) { sb.auth.onAuthStateChange((ev, session) => cb(ev, session)); },
    async restaurar(rt) { return ok(await sb.auth.refreshSession({ refresh_token: rt })).session; },
    async carregar(user) {
      const [p, g, f, r] = await Promise.all([
        sb.from('perfis').select('*').eq('id', user.id).maybeSingle(),
        sb.from('gastos').select('*'),
        sb.from('fixos').select('*'),
        sb.from('recebimentos').select('*')
      ]);
      let perfil = ok(p);
      if (!perfil) { perfil = { id: user.id, nome: user.user_metadata?.nome || '', categorias: [] }; ok(await sb.from('perfis').insert(perfil)); }
      return { perfil, gastos: ok(g), fixos: ok(f), receb: ok(r) };
    },
    async garantirSessao() { const { data } = await sb.auth.getSession(); if (!data?.session) { const e = new Error('sem sessão'); e.semSessao = true; throw e; } },
    async salvar(t, row) { await this.garantirSessao(); return ok(await sb.from(TABELAS[t]).upsert(row).select().single()); },
    async excluir(t, id) { await this.garantirSessao(); ok(await sb.from(TABELAS[t]).delete().eq('id', id)); },
    async salvarPerfil(p) { const id = p.id || (await sb.auth.getUser()).data?.user?.id; ok(await sb.from('perfis').upsert({ id, nome: p.nome || '', categorias: p.categorias || [] })); }
  };
}

/* ---------- estado ---------- */
const S = {
  db: null, sessao: null, perfil: null, gastos: [], fixos: [], receb: [],
  carregado: false, recuperando: false,
  ui: { oculto: localStorage.getItem('fin-oculto') === '1', aba: 'pendente', aberto: null, anSel: 5 },
  form: {}, formChave: null, erro: '', enviando: false
};
const $app = document.getElementById('app');

/* ---------- regras de negócio ---------- */
function ocorrencia(f, y, m) {
  const [iy, im] = f.inicio.split('-').map(Number);
  const dif = (y - iy) * 12 + (m - im);
  if (dif < 0) return null;
  const passo = { mensal: 1, trimestral: 3, anual: 12 }[f.freq] || 1;
  if (dif % passo) return null;
  const d = y + '-' + pad(m) + '-' + pad(Math.min(f.dia, diasNoMes(y, m)));
  if (d < f.inicio) return null;
  if (f.fim && d > f.fim) return null;
  return d;
}
function proximaOcorrencia(f) {
  const n = new Date(); const h = hoje();
  for (let k = 0; k < 24; k++) { const [y, m] = addMes(n.getFullYear(), n.getMonth() + 1, k); const d = ocorrencia(f, y, m); if (d && d >= h) return d; }
  return null;
}
function lancamentosDoMes(y, m, futuros = false) {
  const chave = y + '-' + pad(m); const h = hoje(); const out = [];
  for (const g of S.gastos) {
    const n = Number(g.parcelas) || 1;
    if (n === 1) { if (g.data.slice(0, 7) === chave) out.push({ nome: g.descricao, cat: g.categoria, data: g.data, v: Number(g.valor), forma: g.forma, href: '#/novo?gasto=' + g.id }); continue; }
    const [gy, gm, gd] = g.data.split('-').map(Number);
    const k = (y - gy) * 12 + (m - gm);
    if (k < 0 || k >= n) continue;
    out.push({ nome: g.descricao, cat: g.categoria, data: y + '-' + pad(m) + '-' + pad(Math.min(gd, diasNoMes(y, m))), v: valorParcela(Number(g.valor), n, k), parcela: (k + 1) + '/' + n, forma: g.forma, href: '#/novo?gasto=' + g.id });
  }
  for (const f of S.fixos) { const d = ocorrencia(f, y, m); if (d && (futuros || d <= h)) out.push({ nome: f.descricao, cat: f.categoria, data: d, v: Number(f.valor), forma: f.forma, href: '#/novo?fixo=' + f.id }); }
  return out.sort((a, b) => b.data.localeCompare(a.data) || a.nome.localeCompare(b.nome));
}
function valorParcela(total, n, k) {
  const base = Math.floor((total * 100) / n) / 100;
  return k === n - 1 ? Math.round((total - base * (n - 1)) * 100) / 100 : base;
}
const soma = (l) => l.reduce((a, x) => a + x.v, 0);
const mesAtual = () => { const n = new Date(); return [n.getFullYear(), n.getMonth() + 1]; };
const categoriasDoPerfil = () => (S.perfil?.categorias?.length ? S.perfil.categorias : CATS_INICIAIS);

/* ---------- roteamento ---------- */
function rota() {
  const h = location.hash.replace(/^#\/?/, '') || 'inicio';
  const [nome, q] = h.split('?');
  return { nome, p: Object.fromEntries(new URLSearchParams(q || '')) };
}
const ir = (h) => { if (location.hash === h) render(); else location.hash = h; };

/* ---------- avisos ---------- */
let toastT;
function toast(msg, desfazer) {
  const el = document.getElementById('toast');
  el.querySelector('span').textContent = msg;
  const b = el.querySelector('button');
  b.hidden = !desfazer;
  b.onclick = () => { clearTimeout(toastT); el.hidden = true; desfazer && desfazer(); };
  el.hidden = false;
  clearTimeout(toastT);
  toastT = setTimeout(() => { el.hidden = true; }, desfazer ? 5000 : 2600);
}
/* fila: o que ainda não chegou no servidor fica guardado no celular e é enviado depois */
const FILA = 'fin-fila';
const lerFila = () => { try { return JSON.parse(localStorage.getItem(FILA)) || []; } catch { return []; } };
const gravarFila = (f) => { try { localStorage.setItem(FILA, JSON.stringify(f)); } catch {} };
const donoAtual = () => S.sessao?.user?.id || '';
function enfileirar(item) { const f = lerFila().filter((x) => !(x.t === item.t && (x.row?.id || x.id) === (item.row?.id || item.id))); f.push({ ...item, dono: donoAtual() }); gravarFila(f); }
const comPrazo = (pr, ms) => Promise.race([pr, new Promise((_, rej) => setTimeout(() => { const e = new Error('tempo esgotado'); e.prazo = true; rej(e); }, ms))]);
const erroDeLogin = (e) => e?.semSessao || e?.status === 401 || ['23502', '42501'].includes(String(e?.code || '')) || /JWT|jwt|token|PGRST30/.test(String(e?.message || e?.code || ''));
const erroDeDados = (e) => /^(22|23)/.test(String(e?.code || '')) && !/^23502$/.test(String(e?.code || ''));
async function enviar(item) {
  return item.op === 'excluir' ? S.db.excluir(item.t, item.id) : S.db.salvar(item.t, item.row);
}
let sincronizando = false;
async function sincronizar() {
  if (sincronizando || !S.sessao || S.db?.modo !== 'supabase') return;
  sincronizando = true;
  try {
    let f = lerFila(); let enviados = 0;
    for (const item of f.filter((x) => x.dono === donoAtual())) {
      try { await comPrazo(enviar(item), 15000); f = lerFila().filter((x) => x !== item && !(x.t === item.t && (x.row?.id || x.id) === (item.row?.id || item.id) && x.op === item.op)); gravarFila(f); enviados++; }
      catch (e) { console.error(e); if (erroDeLogin(e)) bloquear('Sua sessão expirou. Entre de novo que eu termino de salvar.'); break; }
    }
    if (enviados) toast(enviados === 1 ? 'Lançamento pendente enviado' : enviados + ' lançamentos pendentes enviados');
  } finally { sincronizando = false; }
}
function aplicarFilaNoEstado() {
  for (const item of lerFila().filter((x) => x.dono === donoAtual())) {
    if (item.op === 'excluir') S[item.t] = S[item.t].filter((x) => x.id !== item.id);
    else { const i = S[item.t].findIndex((x) => x.id === item.row.id); if (i >= 0) S[item.t][i] = item.row; else S[item.t].push(item.row); }
  }
}
async function executar(item, desfazerLocal) {
  if (S.db.modo !== 'supabase') { try { await enviar(item); return 'ok'; } catch (e) { console.error(e); desfazerLocal(); render(); toast('Não foi possível salvar.'); return 'erro'; } }
  try { await comPrazo(enviar(item), 15000); return 'ok'; }
  catch (e) {
    console.error(e);
    if (erroDeDados(e)) { desfazerLocal(); render(); toast('Não deu para salvar: confira os campos.'); return 'erro'; }
    enfileirar(item);
    if (erroDeLogin(e)) { bloquear('Sua sessão expirou. Entre de novo que eu termino de salvar.'); return 'fila'; }
    toast('Sem conexão agora: ficou guardado no celular e envio sozinho depois.');
    return 'fila';
  }
}
async function guardar(t, row) {
  const lista = S[t]; const i = lista.findIndex((x) => x.id === row.id);
  const antes = i >= 0 ? lista[i] : null;
  if (i >= 0) lista[i] = row; else lista.push(row);
  render();
  const r = await executar({ op: 'salvar', t, row }, () => { if (antes) S[t][S[t].findIndex((x) => x.id === row.id)] = antes; else S[t] = S[t].filter((x) => x.id !== row.id); });
  return r === 'ok';
}
async function apagar(t, id) {
  const row = S[t].find((x) => x.id === id); if (!row) return;
  S[t] = S[t].filter((x) => x.id !== id); render();
  const r = await executar({ op: 'excluir', t, id }, () => { S[t].push(row); });
  if (r !== 'erro') toast('Lançamento excluído', () => guardar(t, row));
}

/* ---------- peças ---------- */
const voltar = (href, cls = '') => `<a href="${href}" class="icon-btn press ${cls}" aria-label="Voltar">${SVG.voltar}</a>`;
function nav(ativo) {
  const it = (id, href, label, d) => `<a href="${href}" aria-label="${label}"${ativo === id ? ' aria-current="page"' : ''}><svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="${d}"></path></svg></a>`;
  return `<nav class="nav" aria-label="Navegação principal">
${it('inicio', '#/inicio', 'Início', 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z')}
${it('receber', '#/receber', 'Receber', 'M10.75 4h2.5v10.2l3.6-3.6 1.8 1.8L12 19 5.35 12.4l1.8-1.8 3.6 3.6z')}
<a href="#/novo" class="plus press" aria-label="Adicionar lançamento"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"></path></svg></a>
${it('analise', '#/analise', 'Análise', 'M5 11h4.5v9H5zM14.5 4H19v16h-4.5z')}
${it('fixos', '#/fixos', 'Fixos', 'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18zm0 4a5 5 0 1 0 0 10 5 5 0 0 0 0-10z')}
</nav>`;
}
const linha = (x) => `<a class="row" href="${x.href}">
<div class="ic">${icone(x.cat)}</div>
<div class="tx"><p class="nome">${esc(x.nome)}</p><p class="sub">${esc(x.cat)} · ${quando(x.data)}${x.parcela ? ' · ' + x.parcela : ''}${x.forma ? ' · ' + esc(x.forma) : ''}</p></div>
<p class="val">${S.ui.oculto ? 'R$ ••••' : brl(x.v)}</p></a>`;
const oculto = (s) => (S.ui.oculto ? '••••••' : s);

/* ---------- telas ---------- */
function telaCarregando() { return `<div class="loading">Carregando…</div>`; }

function telaOla() {
  return `<div class="screen intro"><div style="height:100%;padding:var(--topo) 25px var(--base);display:flex;flex-direction:column">
<div class="in" aria-hidden="true" style="width:60px;height:60px;border-radius:23px;background:#282828;color:#FFFFFF;display:flex;align-items:center;justify-content:center">${SVG.logo}</div>
<div style="flex:1"></div>
<h1 class="in" style="margin:0 0 48px;font-size:51px;line-height:1.15;font-weight:300;letter-spacing:-0.01em;animation-delay:100ms">Olá,<br>bora cuidar da sua vida financeira?</h1>
<div class="in" style="margin:0 -4px;animation-delay:200ms">
<a href="#/personalizar?inicio=1" class="btn azul press">Personalizar meu app</a>
<a href="#/entrar" class="btn-link" style="margin-top:4px;text-align:center;line-height:44px">Já tenho conta</a>
</div></div></div>`;
}

function telaEntrar(p) {
  const criar = p.modo === 'criar'; const esqueci = p.modo === 'esqueci';
  const f = S.form;
  const titulo = criar ? 'Criar conta' : esqueci ? 'Recuperar senha' : 'Entrar';
  const campos = [
    criar && `<div class="field"><label for="nome">Seu nome</label><input id="nome" data-field="nome" autocomplete="given-name" value="${esc(f.nome || '')}" placeholder="Como quer ser chamado"></div>`,
    `<div class="field"><label for="email">E-mail</label><input id="email" data-field="email" type="email" inputmode="email" autocomplete="${criar ? 'email' : 'username'}" value="${esc(f.email || '')}" placeholder="voce@email.com"></div>`,
    !esqueci && `<div class="field"><label for="senha">Senha</label><input id="senha" data-field="senha" type="password" autocomplete="${criar ? 'new-password' : 'current-password'}" value="${esc(f.senha || '')}" placeholder="${criar ? 'Mínimo de 6 caracteres' : ''}"></div>`
  ].filter(Boolean).join('');
  return `<div class="screen intro"><div class="scroll" style="padding-bottom:calc(110px + env(safe-area-inset-bottom))">
<div class="head">${voltar(esqueci ? '#/entrar' : criar ? '#/personalizar?inicio=1' : '#/ola')}
<p class="eyebrow" style="margin-top:16px">${criar ? 'Bem-vindo' : esqueci ? 'Sem problema' : 'Bem-vindo de volta'}</p>
<h1 style="margin-top:8px;font-size:34px;line-height:1.15;font-weight:300">${titulo}</h1></div>
<form id="form-auth" class="card" style="margin-top:40px;padding:4px 25px" novalidate>${campos}<button type="submit" hidden></button></form>
${S.erro ? `<p class="erro" role="alert" style="padding:0 4px">${esc(S.erro)}</p>` : ''}
${f.aviso ? `<p class="aviso" role="status">${esc(f.aviso)}</p>` : ''}
${criar ? `<button type="button" class="btn-link" data-act="ir" data-href="#/entrar">Já tenho conta</button>` : ''}
${!criar && !esqueci ? `<button type="button" class="btn-link" data-act="ir" data-href="#/entrar?modo=esqueci">Esqueci minha senha</button><button type="button" class="btn-link" style="margin-top:0" data-act="ir" data-href="#/entrar?modo=criar">Criar conta</button>` : ''}
${S.db.modo === 'local' ? `<p class="aviso">Modo de teste: o login ainda não está ligado ao banco de dados, então os dados ficam só neste aparelho.</p>` : ''}
</div>
<div class="bottom-cta"><button type="button" class="btn press" data-act="auth" data-modo="${criar ? 'criar' : esqueci ? 'esqueci' : 'entrar'}" ${S.enviando ? 'disabled' : ''}>${S.enviando ? 'Aguarde…' : criar ? 'Criar conta' : esqueci ? 'Enviar link' : 'Entrar'}</button></div></div>`;
}

function telaNovaSenha() {
  return `<div class="screen intro"><div class="scroll">
<div class="head"><p class="eyebrow">Recuperar senha</p><h1 style="margin-top:8px;font-size:34px;line-height:1.15;font-weight:300">Crie uma senha nova</h1></div>
<div class="card" style="margin-top:40px;padding:4px 25px"><div class="field"><label for="senha">Nova senha</label><input id="senha" data-field="senha" type="password" autocomplete="new-password" placeholder="Mínimo de 6 caracteres"></div></div>
${S.erro ? `<p class="erro" role="alert">${esc(S.erro)}</p>` : ''}
</div><div class="bottom-cta"><button type="button" class="btn press" data-act="nova-senha">Salvar senha</button></div></div>`;
}

function telaPersonalizar(p) {
  const f = S.form;
  const extras = f.cats.filter((c) => !CATS_PADRAO.includes(c)).concat(f.extras.filter((c) => !f.cats.includes(c)));
  const todas = CATS_PADRAO.concat([...new Set(extras)]);
  const n = f.cats.length;
  const inicio = p.inicio === '1';
  const tiles = todas.map((c) => `<button type="button" class="tile" aria-pressed="${f.cats.includes(c)}" data-act="cat-toggle" data-cat="${esc(c)}">
<span class="tic">${icone(c, 18)}</span><span>${esc(c)}</span></button>`).join('');
  return `<div class="screen intro"><div class="scroll" style="padding-bottom:calc(120px + env(safe-area-inset-bottom))">
<div class="head">${voltar(inicio ? '#/ola' : '#/conta')}
<h1 style="margin-top:36px;font-size:34px;line-height:1.15;font-weight:300">Quais categorias<br>você usa?</h1>
<p style="margin-top:12px;font-size:15px;line-height:1.4;font-weight:300" class="muted">Escolha as que fazem sentido pra você.</p></div>
<div style="margin-top:48px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:13px">${tiles}</div>
${f.criando ? `<div class="card" style="margin-top:13px;padding:8px 8px 8px 20px;display:flex;align-items:center;gap:8px">
<label for="novaCat" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">Nome da categoria</label>
<input id="novaCat" data-field="novaCat" placeholder="Nome da categoria" maxlength="24" style="flex:1;min-width:0;height:44px;border:0;outline:none;background:transparent;font-size:16px">
<button type="button" class="press" data-act="cat-add" style="height:44px;padding:0 16px;border:0;border-radius:17px;background:var(--azul);font-size:13px;cursor:pointer">Adicionar</button></div>`
    : `<button type="button" class="btn-link" style="margin-top:18px" data-act="cat-criar">+ Criar categoria</button>`}
</div>
<div class="bottom-cta"><button type="button" class="btn press" data-act="cats-salvar" ${n ? '' : 'disabled'}>${n ? (inicio ? 'Começar a usar' : 'Salvar categorias') : 'Escolha ao menos uma'}</button></div></div>`;
}

function telaInicio() {
  const [y, m] = mesAtual(); const [py, pm] = addMes(y, m, -1);
  const mes = lancamentosDoMes(y, m);
  const recentes = mes.concat(lancamentosDoMes(py, pm)).slice(0, 7);
  const totalFixos = soma(S.fixos.map((f) => ({ v: ocorrencia(f, y, m) ? Number(f.valor) : 0 })));
  const am = amanha(); const [ay, amm] = am.split('-').map(Number);
  const lembretes = S.fixos.filter((f) => f.lembrete && ocorrencia(f, ay, amm) === am);
  const nome = S.perfil?.nome || '';
  return `<div class="screen"><div class="scroll">
<div style="display:flex;justify-content:space-between;align-items:center;padding:0 4px">
<div><p class="eyebrow">Controle financeiro</p><h1 class="title">Olá${nome ? ', ' + esc(nome) : ''}</h1></div>
<a href="#/conta" class="press" aria-label="Sua conta" style="width:60px;height:60px;border-radius:23px;background:var(--azul);display:flex;align-items:center;justify-content:center;font-size:30px">${esc((nome || '·').charAt(0).toUpperCase())}</a></div>
${lembretes.map((f) => `<p class="aviso" style="margin-top:24px">Amanhã vence <b style="font-weight:500">${esc(f.descricao)}</b> · ${brl(f.valor)}</p>`).join('')}
<section class="card-dark" style="margin-top:${lembretes.length ? 13 : 40}px;height:186px;padding:22px 25px;display:flex;flex-direction:column;justify-content:space-between">
<p style="font-size:15px;font-weight:300">Gasto do mês</p>
<div style="display:flex;align-items:center;justify-content:space-between;gap:12px">
<p style="font-size:43px;line-height:1.2;white-space:nowrap"><span style="font-size:24px" class="rs">R$</span> ${oculto(num(soma(mes)))}</p>
<button type="button" class="press" data-act="olho" aria-label="${S.ui.oculto ? 'Mostrar valores' : 'Ocultar valores'}" style="width:46px;height:46px;flex-shrink:0;border:0;border-radius:17px;background:#282828;color:#FFFFFF;display:flex;align-items:center;justify-content:center;cursor:pointer">${S.ui.oculto ? SVG.olhoOff : SVG.olho}</button>
</div></section>
<a href="#/fixos" class="card" style="margin-top:13px;display:flex;align-items:center;justify-content:space-between;padding:14px 25px 16px">
<div><p class="label-sm">Gastos fixos</p><p style="margin-top:4px;line-height:1.2;white-space:nowrap"><span style="font-size:19px">R$</span> <span style="font-size:24px">${oculto(num(totalFixos))}</span></p></div>${SVG.chevron}</a>
<section class="card" style="margin-top:13px;padding:18px 25px 6px">
<div style="display:flex;justify-content:space-between;align-items:baseline"><h2 class="label-sm">Gastos recentes</h2>
<a href="#/analise" style="font-size:13px;text-decoration:underline;text-underline-offset:3px">Ver todos</a></div>
<div class="list">${recentes.length ? recentes.map(linha).join('') : `<p class="vazio">Nenhum gasto ainda.<br>Toque no + para lançar o primeiro.</p>`}</div>
</section></div>${nav('inicio')}</div>`;
}

function telaReceber() {
  const [y, m] = mesAtual(); const chave = y + '-' + pad(m); const h = hoje();
  const pend = S.receb.filter((r) => !r.recebido_em).sort((a, b) => a.vencimento.localeCompare(b.vencimento));
  const rec = S.receb.filter((r) => r.recebido_em).sort((a, b) => b.recebido_em.localeCompare(a.recebido_em));
  const totRec = S.receb.filter((r) => r.recebido_em && r.recebido_em.slice(0, 7) === chave).reduce((a, r) => a + Number(r.valor), 0);
  const totPend = pend.reduce((a, r) => a + Number(r.valor), 0);
  const aba = S.ui.aba; const lista = aba === 'pendente' ? pend : rec;
  const item = (r) => {
    const aberto = S.ui.aberto === r.id;
    const prazo = r.recebido_em ? 'Recebido em ' + dataCurta(r.recebido_em) : (r.vencimento < h ? 'Venceu em ' : 'Vence em ') + dataCurta(r.vencimento);
    return `<article class="card" style="padding:0 25px">
<div style="min-height:82px;display:flex;align-items:center;gap:20px">
<button type="button" data-act="abrir" data-id="${r.id}" aria-expanded="${aberto}" style="flex:1;min-width:0;align-self:stretch;border:0;background:none;padding:0;text-align:left;cursor:pointer;font:inherit;display:flex;flex-direction:column;justify-content:center">
<span style="display:flex;align-items:center;gap:6px;font-size:15px;min-width:0"><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(r.cliente)}</span><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#9C9C9C" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex-shrink:0;transition:transform 150ms;${aberto ? 'transform:rotate(180deg)' : ''}"><path d="M6 9l6 6 6-6"></path></svg></span>
<span style="display:block;margin-top:2px;font-size:13px;font-weight:300;color:${!r.recebido_em && r.vencimento < h ? '#B42318' : 'var(--cinza)'};white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${prazo}</span></button>
<p style="font-size:15px;white-space:nowrap">${S.ui.oculto ? 'R$ ••••' : brl(r.valor)}</p>
${r.recebido_em ? '' : `<button type="button" class="press" data-act="pago" data-id="${r.id}" aria-label="Marcar ${esc(r.cliente)} como pago" style="width:54px;height:36px;flex-shrink:0;border:0;border-radius:18px;background:var(--preto);color:#FFFFFF;font-size:13px;cursor:pointer">Pago</button>`}
</div>
${aberto ? `<div style="border-top:1px solid var(--linha);padding:14px 0 20px">
${r.servico ? `<p style="font-size:13px;font-weight:500">${esc(r.servico)}</p>` : ''}
${r.descricao ? `<p style="margin-top:4px;font-size:13px;line-height:1.5;font-weight:300;white-space:pre-line">${esc(r.descricao)}</p>` : ''}
<p style="margin-top:4px;font-size:13px;font-weight:300" class="muted">${esc(r.forma)} · vencimento ${dataCurta(r.vencimento)}</p>
<div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap">
<a href="#/novo?receb=${r.id}" style="height:36px;padding:0 14px;border-radius:18px;background:var(--cinza-claro);font-size:13px;display:flex;align-items:center">Editar</a>
${r.recebido_em ? `<button type="button" data-act="nao-pago" data-id="${r.id}" style="height:36px;padding:0 14px;border:0;border-radius:18px;background:var(--cinza-claro);font-size:13px;cursor:pointer">Marcar como não pago</button>` : ''}
</div></div>` : ''}</article>`;
  };
  return `<div class="screen"><div class="scroll">
<div class="head">${voltar('#/inicio')}</div>
<div class="head-row"><div><p class="eyebrow">${cap(MESES[m - 1])} ${y}</p><h1 class="title">Recebimentos</h1></div>
<a href="#/novo?tipo=receber" class="icon-btn azul press" aria-label="Adicionar recebimento">${SVG.mais}</a></div>
<section style="margin-top:40px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:13px">
<div class="card-dark" style="height:112px;padding:18px 25px;display:flex;flex-direction:column;justify-content:space-between"><p class="label-sm">Recebido</p><p style="font-size:21px;line-height:1.2;white-space:nowrap">${oculto(brl(totRec))}</p></div>
<div class="card" style="height:112px;padding:18px 25px;display:flex;flex-direction:column;justify-content:space-between"><p class="label-sm">A receber</p><p style="font-size:21px;line-height:1.2;white-space:nowrap">${oculto(brl(totPend))}</p></div></section>
<div class="tabs" role="tablist" aria-label="Status" style="margin-top:13px">
<button type="button" role="tab" aria-selected="${aba === 'pendente'}" data-act="aba" data-aba="pendente">A receber (${pend.length})</button>
<button type="button" role="tab" aria-selected="${aba === 'recebido'}" data-act="aba" data-aba="recebido">Recebidos (${rec.length})</button></div>
<div style="margin-top:13px;display:flex;flex-direction:column;gap:13px">
${lista.length ? lista.map(item).join('') : `<p class="vazio">${aba === 'pendente' ? 'Nada a receber por enquanto.<br>Toque no + para adicionar um recebimento.' : 'Nenhum recebimento marcado como pago ainda.'}</p>`}
</div></div>${nav('receber')}</div>`;
}

function telaAnalise() {
  const [y, m] = mesAtual();
  const meses = [-5, -4, -3, -2, -1, 0].map((k) => addMes(y, m, k));
  const vals = meses.map(([a, b]) => soma(lancamentosDoMes(a, b)));
  const s = S.ui.anSel; const [sy, sm] = meses[s];
  const doMes = lancamentosDoMes(sy, sm); const total = soma(doMes);
  const porCat = {}; for (const x of doMes) porCat[x.cat] = (porCat[x.cat] || 0) + x.v;
  const cats = Object.entries(porCat).sort((a, b) => b[1] - a[1]); const maxCat = cats.length ? cats[0][1] : 1;

  const W = Math.round(Math.min(window.innerWidth, 440) - 42 - 50); const H = 120; const pd = 10; const passo = (W - 2 * pd) / 5;
  let lo = Math.min(...vals), hi = Math.max(...vals);
  if (hi === lo) { lo -= 1; hi += 1; } else { const r = hi - lo; lo -= r * 0.25; hi += r * 0.1; }
  const P = vals.map((v, i) => [pd + i * passo, 10 + ((hi - v) / (hi - lo)) * (H - 20)]);
  let d = 'M' + P[0][0].toFixed(1) + ' ' + P[0][1].toFixed(1);
  for (let i = 0; i < 5; i++) {
    const p0 = P[Math.max(i - 1, 0)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(i + 2, 5)];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    const yMin = Math.min(p1[1], p2[1]), yMax = Math.max(p1[1], p2[1]);
    c1[1] = Math.min(yMax, Math.max(yMin, c1[1])); c2[1] = Math.min(yMax, Math.max(yMin, c2[1]));
    d += ` C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  const area = d + ` L${P[5][0].toFixed(1)} ${H} L${P[0][0].toFixed(1)} ${H} Z`;
  let legenda = '';
  if (s > 0) {
    const ant = vals[s - 1]; const nomeAnt = MESES[meses[s - 1][1] - 1];
    if (!ant) legenda = 'Sem gastos em ' + nomeAnt;
    else { const dl = ((vals[s] - ant) / ant) * 100; const a = Math.round(Math.abs(dl)); legenda = a === 0 ? 'Igual a ' + nomeAnt : a + '% a ' + (dl > 0 ? 'mais' : 'menos') + ' que em ' + nomeAnt; }
  }
  return `<div class="screen"><div class="scroll">
<div class="head">${voltar('#/inicio')}</div>
<div class="head-row"><div><p class="eyebrow">${cap(MESES[sm - 1])} ${sy}</p><h1 class="title">Análise</h1></div>
<div style="display:flex;gap:6px">
<button type="button" class="icon-btn press" aria-label="Mês anterior" data-act="mes" data-k="-1" ${s === 0 ? 'disabled' : ''}>${SVG.ant}</button>
<button type="button" class="icon-btn press" aria-label="Próximo mês" data-act="mes" data-k="1" ${s === 5 ? 'disabled' : ''}>${SVG.prox}</button></div></div>
<section class="card" style="margin-top:40px;padding:20px 25px 30px">
<p style="font-size:32px;line-height:1.2;white-space:nowrap"><span style="font-size:18px" class="rs">R$</span> ${oculto(num(total))}</p>
<div style="margin-top:20px;display:flex;flex-direction:column;gap:16px">
${cats.length ? cats.map(([c, v]) => `<div><div style="display:flex;justify-content:space-between;align-items:baseline;font-size:13px"><span>${esc(c)} <span class="rs">${Math.round((v / total) * 100)}%</span></span><span style="white-space:nowrap">${S.ui.oculto ? 'R$ ••••' : brl(v)}</span></div>
<div style="margin-top:8px;height:6px;border-radius:3px;background:var(--cinza-claro)"><div style="height:6px;border-radius:3px;background:var(--azul);width:${((v / maxCat) * 100).toFixed(1)}%"></div></div></div>`).join('') : `<p class="vazio" style="padding:4px 0 0;text-align:left">Nenhum gasto neste mês.</p>`}
</div></section>
<section class="card" style="margin-top:13px;padding:18px 25px 20px">
<h2 class="label-sm">Gasto por mês</h2>
<div style="margin-top:6px;display:flex;justify-content:space-between;align-items:center">
<p aria-live="polite" style="font-size:24px;line-height:1.2;white-space:nowrap"><span style="font-size:15px" class="rs">R$</span> ${oculto(num(vals[s]))}</p>
<span style="font-size:12px;font-weight:500;padding:4px 10px;border-radius:13px;background:var(--azul-claro)">${cap(CURTO[sm - 1])} ${sy}</span></div>
<svg id="grafico" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Gasto por mês nos últimos seis meses" style="display:block;margin-top:18px;touch-action:none;cursor:pointer;overflow:visible">
<defs><linearGradient id="gArea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#91E6F0" stop-opacity="0.75"></stop><stop offset="1" stop-color="#91E6F0" stop-opacity="0"></stop></linearGradient></defs>
<line x1="0" y1="0.5" x2="${W}" y2="0.5" stroke="#F0F0F0"></line><line x1="0" y1="119.5" x2="${W}" y2="119.5" stroke="#F0F0F0"></line>
<path d="${area}" fill="url(#gArea)"></path><path d="${d}" fill="none" stroke="#91E6F0" stroke-width="2.5" stroke-linecap="round"></path>
<g style="transform:translateX(${P[s][0].toFixed(1)}px);transition:transform 150ms cubic-bezier(0.2,0,0,1)">
<line x1="0" y1="0" x2="0" y2="${H}" stroke="#91E6F0" stroke-width="1.2" stroke-dasharray="3 3"></line>
<circle cx="0" cy="${P[s][1].toFixed(1)}" r="6" fill="#FFFFFF" stroke="#91E6F0" stroke-width="2.5"></circle><circle cx="0" cy="${P[s][1].toFixed(1)}" r="2.5" fill="#91E6F0"></circle></g></svg>
<div style="position:relative;height:32px;margin-top:2px">
${meses.map(([, mm], i) => `<button type="button" data-act="mes-sel" data-i="${i}" aria-pressed="${i === s}" style="position:absolute;top:0;width:44px;height:32px;margin-left:-22px;border:0;background:none;padding:0;cursor:pointer;font-size:12px;left:${((P[i][0] / W) * 100).toFixed(2)}%;color:${i === s ? '#1E1E1E;font-weight:500' : '#9C9C9C;font-weight:300'}">${cap(CURTO[mm - 1])}</button>`).join('')}
</div>
${legenda ? `<p style="margin-top:6px;font-size:13px;font-weight:300" class="muted">${legenda}</p>` : ''}
</section>
<section class="card" style="margin-top:13px;padding:18px 25px 6px"><h2 class="label-sm">Gastos do mês</h2>
<div class="list">${doMes.length ? doMes.map(linha).join('') : `<p class="vazio">Nenhum gasto em ${MESES[sm - 1]}.</p>`}</div></section>
</div>${nav('analise')}</div>`;
}

function telaFixos() {
  const [y, m] = mesAtual(); const h = hoje();
  const lista = S.fixos.map((f) => ({ f, d: ocorrencia(f, y, m), prox: proximaOcorrencia(f) })).sort((a, b) => a.f.dia - b.f.dia);
  const total = lista.reduce((a, x) => a + (x.d ? Number(x.f.valor) : 0), 0);
  const freqNome = (f) => (f.freq === 'mensal' ? 'Todo dia ' + f.dia : f.freq === 'trimestral' ? 'A cada 3 meses, dia ' + f.dia : 'Todo ano, dia ' + f.dia);
  const chip = (x) => (x.d ? (x.d <= h ? 'Pago' : 'Vence ' + dataCurta(x.d)) : x.prox ? 'Próx. ' + dataCurta(x.prox) : 'Encerrado');
  return `<div class="screen"><div class="scroll">
<div class="head">${voltar('#/inicio')}</div>
<div class="head-row"><div><p class="eyebrow">${cap(MESES[m - 1])} ${y}</p><h1 class="title">Gastos fixos</h1></div>
<a href="#/novo?fixo=novo" class="icon-btn azul press" aria-label="Adicionar gasto fixo">${SVG.mais}</a></div>
<section class="card-dark" style="margin-top:40px;padding:22px 25px"><p style="font-size:15px;font-weight:300">Total fixo por mês</p>
<p style="margin-top:13px;font-size:43px;line-height:1.2;white-space:nowrap"><span style="font-size:24px" class="rs">R$</span> ${oculto(num(total))}</p></section>
<section class="card" style="margin-top:13px;padding:18px 25px 6px">
<h2 class="label-sm">Suas contas fixas</h2>
<div class="list">${lista.length ? lista.map((x) => `<a class="row" href="#/novo?fixo=${x.f.id}">
<div class="ic">${icone(x.f.categoria)}</div>
<div class="tx"><p class="nome">${esc(x.f.descricao)}</p><p class="sub">${freqNome(x.f)}</p></div>
<div style="text-align:right"><p style="font-size:13px;white-space:nowrap">${S.ui.oculto ? 'R$ ••••' : brl(x.f.valor)}</p>
<span style="display:inline-block;margin-top:4px;font-size:11px;padding:3px 9px;border-radius:999px;background:var(--linha)">${chip(x)}</span></div></a>`).join('') : `<p class="vazio">Nenhuma conta fixa ainda.<br>Toque no + para adicionar aluguel, internet, assinaturas…</p>`}</div>
</section></div>${nav('fixos')}</div>`;
}

function iniciarForm(p) {
  const h = hoje();
  const base = { tipo: p.tipo === 'receber' ? 'receber' : 'gasto', valor: '', desc: '', data: h, cat: categoriasDoPerfil()[0], fixo: false, dia: String(new Date().getDate()), inicioData: h, parcelas: 1, formaGasto: 'Pix', freq: 'mensal', fimModo: 'sem', fimData: '', lembrete: true, cliente: '', servico: '', venc: h, descr: '', forma: 'Pix', id: null, origem: null };
  if (p.gasto) { const g = S.gastos.find((x) => x.id === p.gasto); if (g) Object.assign(base, { id: g.id, origem: 'gasto', valor: valorParaCampo(g.valor), desc: g.descricao, data: g.data, cat: g.categoria, parcelas: Number(g.parcelas) || 1, formaGasto: g.forma || (Number(g.parcelas) > 1 ? 'Crédito' : 'Pix') }); }
  if (p.fixo) {
    base.fixo = true;
    const f = S.fixos.find((x) => x.id === p.fixo);
    if (f) Object.assign(base, { id: f.id, origem: 'fixo', valor: valorParaCampo(f.valor), desc: f.descricao, cat: f.categoria, dia: String(f.dia), inicioData: f.inicio, formaGasto: f.forma || 'Pix', freq: f.freq, fimModo: f.fim ? 'data' : 'sem', fimData: f.fim || '', lembrete: f.lembrete, inicio: f.inicio });
  }
  if (p.receb) { const r = S.receb.find((x) => x.id === p.receb); if (r) Object.assign(base, { tipo: 'receber', id: r.id, origem: 'receb', valor: valorParaCampo(r.valor), cliente: r.cliente, servico: r.servico, venc: r.vencimento, descr: r.descricao, forma: r.forma, recebido_em: r.recebido_em }); }
  return base;
}

function infoParcelas(f) {
  const n = Number(f.parcelas) || 1; const v = parseValor(f.valor);
  if (n === 1) return 'À vista';
  return v > 0 ? n + 'x de ' + brl(valorParcela(v, n, 0)) : 'Valor acima é o total';
}
function infoFixo(f) {
  if (!f.inicioData) return '';
  const [, M, D] = f.inicioData.split('-').map(Number);
  const quandoTxt = { mensal: 'todo dia ' + D, trimestral: 'a cada 3 meses, dia ' + D, anual: 'todo ano em ' + pad(D) + '/' + pad(M) }[f.freq] || '';
  return 'Conta a partir de ' + dataCurta(f.inicioData) + ', ' + quandoTxt + '. Só entra no gasto do mês quando a data chega.';
}
function telaNovo(p) {
  const f = S.form; const gasto = f.tipo === 'gasto'; const editando = !!f.id;
  const voltarPara = f.origem === 'receb' || (!editando && p.tipo === 'receber') ? '#/receber' : p.fixo ? '#/fixos' : p.gasto ? '#/inicio' : '#/inicio';
  const cats = categoriasDoPerfil().slice(); if (f.cat && !cats.includes(f.cat)) cats.push(f.cat);
  const sugest = [...new Set(S.gastos.map((g) => g.descricao).concat(S.fixos.map((x) => x.descricao)))].slice(0, 50);
  const titulo = editando ? (f.origem === 'fixo' ? 'Editar gasto fixo' : f.origem === 'receb' ? 'Editar recebimento' : 'Editar gasto') : 'Novo lançamento';
  const chips = (lista, campo) => lista.map(([v, l]) => `<button type="button" class="chip" aria-pressed="${f[campo] === v}" data-act="set" data-campo="${campo}" data-v="${esc(v)}">${esc(l)}</button>`).join('');
  const largura = Math.max(String(f.valor).length, 4) * 0.56;
  return `<div class="screen"><div class="scroll" style="padding-bottom:calc(120px + env(safe-area-inset-bottom))">
<div style="display:flex;align-items:center;justify-content:space-between;padding:0 4px">${voltar(voltarPara)}
<h1 style="font-size:17px;font-weight:400">${titulo}</h1>
${editando ? `<button type="button" class="icon-btn press" aria-label="Excluir" data-act="excluir">${SVG.lixo}</button>` : '<span style="width:46px"></span>'}</div>
${editando ? '' : `<div class="tabs" role="tablist" aria-label="Tipo" style="margin-top:32px">
<button type="button" role="tab" aria-selected="${gasto}" data-act="set" data-campo="tipo" data-v="gasto">Gasto</button>
<button type="button" role="tab" aria-selected="${!gasto}" data-act="set" data-campo="tipo" data-v="receber">Recebimento</button></div>`}
<div style="margin-top:${editando ? 32 : 24}px;text-align:center">
<label for="valor" class="label-sm muted">${gasto ? 'Valor' : 'Valor a receber'}</label>
<div style="margin-top:4px;display:flex;align-items:baseline;justify-content:center;gap:8px">
<span style="font-size:24px;font-weight:300" class="muted">R$</span>
<input id="valor" data-field="valor" type="text" inputmode="decimal" autocomplete="off" placeholder="0,00" value="${esc(f.valor)}" style="width:${largura}em;max-width:75%;padding:0;border:0;background:transparent;font-size:52px;font-weight:300;color:#000;outline:none"></div></div>
${gasto ? `
<div class="card" style="margin-top:16px;padding:4px 25px">
<div class="field"><label for="desc">Descrição</label><input id="desc" data-field="desc" list="sugestoes" autocomplete="off" placeholder="Ex.: almoço, Uber, mercado" value="${esc(f.desc)}">
<datalist id="sugestoes">${sugest.map((s) => `<option value="${esc(s)}"></option>`).join('')}</datalist></div>
${f.fixo ? '' : `<div class="field"><label for="data">Data</label><input id="data" data-field="data" type="date" value="${esc(f.data)}"></div>`}
</div>
<section class="card" style="margin-top:13px;padding:18px 25px"><h2 class="label-sm" style="margin-bottom:12px">Categoria</h2>
<div class="chips">${chips(cats.map((c) => [c, c]), 'cat')}</div></section>
<section class="card" style="margin-top:13px;padding:18px 25px"><h2 class="label-sm" style="margin-bottom:12px">${f.fixo ? 'Como paga' : 'Como pagou'}</h2>
<div class="chips">${chips(FORMAS_GASTO.map((x) => [x, x]), 'formaGasto')}</div></section>
${f.fixo || f.formaGasto !== 'Crédito' ? '' : `<section class="card" style="margin-top:13px;padding:14px 25px;display:flex;align-items:center;justify-content:space-between;gap:12px">
<div><p style="font-size:15px">Parcelas</p><p id="parc-info" style="margin-top:2px;font-size:13px;font-weight:300" class="muted">${infoParcelas(f)}</p></div>
<div style="display:flex;align-items:center;gap:6px">
<button type="button" class="icon-btn cinza press" style="width:40px;height:40px;border-radius:15px" aria-label="Menos parcelas" data-act="parc" data-k="-1" ${Number(f.parcelas) <= 1 ? 'disabled' : ''}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14"></path></svg></button>
<span aria-live="polite" style="min-width:36px;text-align:center;font-size:15px;font-weight:500">${f.parcelas}x</span>
<button type="button" class="icon-btn cinza press" style="width:40px;height:40px;border-radius:15px" aria-label="Mais parcelas" data-act="parc" data-k="1" ${Number(f.parcelas) >= 48 ? 'disabled' : ''}>${SVG.mais}</button>
</div></section>`}
<section class="card" style="margin-top:13px;padding:0 25px">
${f.origem ? '' : `<button type="button" role="checkbox" aria-checked="${f.fixo}" data-act="toggle" data-campo="fixo" style="width:100%;min-height:66px;border:0;background:none;padding:0;display:flex;align-items:center;gap:14px;text-align:left;cursor:pointer">
<span style="width:24px;height:24px;border-radius:8px;flex-shrink:0;display:flex;align-items:center;justify-content:center;${f.fixo ? 'background:var(--azul)' : 'box-shadow:inset 0 0 0 1.5px #C4C4C4'}">${f.fixo ? '<svg width="14" height="14" viewBox="0 0 20 20" aria-hidden="true"><path d="M5 10.2l3.2 3.2L15 6.6" fill="none" stroke="#131313" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"></path></svg>' : ''}</span>
<span><span style="display:block;font-size:15px">É um gasto fixo</span><span style="display:block;margin-top:2px;font-size:13px;font-weight:300" class="muted">Repete sozinho e entra em Fixos</span></span></button>`}
${f.fixo ? `<div style="${f.origem ? '' : 'border-top:1px solid var(--linha);'}padding:14px 0 20px">
<div class="field" style="padding-top:0;border:0"><label for="inicioData">Primeira cobrança</label><input id="inicioData" data-field="inicioData" type="date" value="${esc(f.inicioData)}"></div>
<p style="margin:2px 0 0;font-size:13px;font-weight:300" class="muted" id="fixo-info">${infoFixo(f)}</p>
<p style="margin:6px 0 10px;font-size:13px;font-weight:300" class="muted">Repete</p>
<div class="chips">${chips(FREQ, 'freq')}</div>
<p style="margin:16px 0 10px;font-size:13px;font-weight:300" class="muted">Até quando</p>
<div class="chips">${chips([['sem', 'Sem data final'], ['data', 'Até uma data']], 'fimModo')}</div>
${f.fimModo === 'data' ? `<div class="field" style="border:0;padding-bottom:0"><label for="fim">Último pagamento</label><input id="fim" data-field="fimData" type="date" value="${esc(f.fimData)}"></div>` : ''}
<div style="margin-top:18px;display:flex;align-items:center;justify-content:space-between;gap:12px">
<span style="font-size:15px">Me lembrar 1 dia antes</span>
<button type="button" role="switch" aria-checked="${f.lembrete}" aria-label="Me lembrar 1 dia antes" data-act="toggle" data-campo="lembrete" style="width:52px;height:32px;padding:3px;border:0;border-radius:999px;cursor:pointer;display:flex;flex-shrink:0;transition:background-color 150ms;background:${f.lembrete ? 'var(--azul);justify-content:flex-end' : '#D5D3CC;justify-content:flex-start'}"><span style="width:26px;height:26px;border-radius:50%;background:#FFFFFF;box-shadow:0 1px 3px rgba(0,0,0,0.2)"></span></button></div>
</div>` : ''}
</section>` : `
<section class="card" style="margin-top:16px;padding:4px 25px">
<div class="field" style="padding:10px 0"><label for="cliente">Cliente</label><input id="cliente" data-field="cliente" placeholder="Ex.: Estúdio Lumen" value="${esc(f.cliente)}"></div>
<div class="field" style="padding:10px 0"><label for="servico">Serviço</label><input id="servico" data-field="servico" placeholder="Ex.: Identidade visual · parcela 2/2" value="${esc(f.servico)}"></div>
<div class="field" style="padding:10px 0"><label for="venc">Vencimento</label><input id="venc" data-field="venc" type="date" value="${esc(f.venc)}"></div></section>
<section class="card" style="margin-top:13px;padding:16px 25px"><div class="field" style="padding:0;border:0"><label for="descr">Descrição (opcional)</label>
<textarea id="descr" data-field="descr" rows="2" placeholder="Entregas, parcelas, combinados com o cliente…">${esc(f.descr)}</textarea></div></section>
<section class="card" style="margin-top:13px;padding:18px 25px"><h2 class="label-sm" style="margin-bottom:12px">Como vai receber</h2>
<div class="chips">${chips(FORMAS.map((x) => [x, x]), 'forma')}</div></section>`}
</div>
<div class="bottom-cta"><button type="button" class="btn escuro press" data-act="salvar">${editando ? 'Salvar alterações' : gasto ? 'Salvar gasto' : 'Salvar recebimento'}</button></div></div>`;
}

const pontos = (n) => `<div class="pontos" aria-hidden="true">${[0, 1, 2, 3, 4, 5].map((i) => `<span class="${i < n ? 'cheio' : ''}"></span>`).join('')}</div>`;
function teclado(comFace) {
  const k = (d) => `<button type="button" class="tecla press" data-act="digito" data-d="${d}">${d}</button>`;
  return `<div class="teclado">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(k).join('')}
${comFace ? `<button type="button" class="tecla limpa press" data-act="face" aria-label="Entrar com Face ID">${SVG.face}</button>` : '<span></span>'}${k(0)}
<button type="button" class="tecla limpa press" data-act="apagar-digito" aria-label="Apagar">${SVG.apagar}</button></div>`;
}
function telaDesbloquear() {
  const r = lerRapido() || {}; const n = (S.form.codigo || '').length;
  return `<div class="screen intro"><div style="height:100%;padding:var(--topo) 25px var(--base);display:flex;flex-direction:column;align-items:center">
<div style="margin-top:16px;width:60px;height:60px;border-radius:23px;background:var(--azul);display:flex;align-items:center;justify-content:center;font-size:30px" aria-hidden="true">${esc((r.nome || '·').charAt(0).toUpperCase())}</div>
<h1 style="margin-top:20px;font-size:28px;font-weight:300">Olá${r.nome ? ', ' + esc(r.nome) : ''}</h1>
<p class="muted" style="margin-top:6px;font-size:15px;font-weight:300">${S.enviando ? 'Entrando…' : 'Digite seu código'}</p>
<div style="margin-top:28px" class="${S.form.erroAnim && Date.now() - S.form.erroAnim < 600 ? 'tremer' : ''}">${pontos(n)}</div>
<p class="erro" role="alert" style="min-height:20px;text-align:center">${esc(S.erro || '')}</p>
<div style="height:36px"></div>
${teclado(!!r.faceId)}
<div style="flex:1;min-height:16px"></div>
<button type="button" class="btn-link" style="margin-top:0" data-act="entrar-senha">Entrar com a senha</button>
</div></div>`;
}
function telaCodigo(p) {
  const f = S.form; const n = (f.codigo || '').length;
  if (f.etapa === 'face') {
    return `<div class="screen intro"><div style="height:100%;padding:var(--topo) 25px var(--base);display:flex;flex-direction:column">
<div style="flex:1;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center">
<div style="width:96px;height:96px;border-radius:32px;background:var(--azul);display:flex;align-items:center;justify-content:center" aria-hidden="true">${SVG.face.replace('width="30" height="30"', 'width="48" height="48"')}</div>
<h1 style="margin-top:28px;font-size:34px;line-height:1.15;font-weight:300">Entrar com<br>Face ID?</h1>
<p class="muted" style="margin-top:12px;font-size:15px;line-height:1.4;font-weight:300;max-width:300px">Você olha para o celular e o app abre. O código continua valendo.</p></div>
<button type="button" class="btn azul press" data-act="ativar-face">Usar Face ID</button>
<button type="button" class="btn-link" data-act="pular-face">Agora não</button></div></div>`;
  }
  return `<div class="screen intro"><div style="height:100%;padding:var(--topo) 25px var(--base);display:flex;flex-direction:column;align-items:center">
<div style="align-self:flex-start">${p.de === 'conta' ? voltar('#/conta') : ''}</div>
<h1 style="margin-top:${p.de === 'conta' ? 24 : 70}px;font-size:28px;line-height:1.2;font-weight:300;text-align:center">${f.primeiro ? 'Confirme o código' : 'Crie um código<br>de 6 dígitos'}</h1>
<p class="muted" style="margin-top:8px;font-size:15px;font-weight:300;text-align:center">${f.primeiro ? 'Digite de novo para conferir' : 'Você vai usar para abrir o app'}</p>
<div style="margin-top:28px" class="${f.erroAnim && Date.now() - f.erroAnim < 600 ? 'tremer' : ''}">${pontos(n)}</div>
<p class="erro" role="alert" style="min-height:20px;text-align:center">${esc(S.erro || '')}</p>
<div style="height:36px"></div>
${teclado(false)}
<div style="flex:1;min-height:16px"></div>
${p.de === 'conta' ? '' : '<button type="button" class="btn-link" style="margin-top:0" data-act="pular-codigo">Agora não</button>'}
</div></div>`;
}
function telaConta() {
  const f = S.form;
  return `<div class="screen"><div class="scroll">
<div class="head">${voltar('#/inicio')}</div>
<div style="margin-top:16px;padding:0 4px"><p class="eyebrow">${esc(S.sessao?.user?.email || '')}</p><h1 class="title">Sua conta</h1></div>
<div class="card" style="margin-top:40px;padding:4px 25px"><div class="field"><label for="nome">Seu nome</label><input id="nome" data-field="nome" value="${esc(f.nome)}" autocomplete="given-name"></div></div>
<button type="button" class="btn press" style="margin-top:13px" data-act="nome-salvar">Salvar nome</button>
<a href="#/personalizar" class="card" style="margin-top:13px;display:flex;align-items:center;justify-content:space-between;padding:20px 25px">
<div><p style="font-size:15px">Categorias</p><p style="margin-top:2px;font-size:13px;font-weight:300" class="muted">${categoriasDoPerfil().length} em uso</p></div>${SVG.chevron}</a>
${(() => { const r = rapidoDe(S.sessao?.user?.id); return r ? `<section class="card" style="margin-top:13px;padding:6px 25px">
<a href="#/codigo?de=conta" class="row" style="border-top:0"><div class="tx"><p style="font-size:15px">Trocar código</p><p class="sub">Código de 6 dígitos para abrir o app</p></div>${SVG.chevron}</a>
${temWebAuthn() ? `<button type="button" class="row" data-act="${r.faceId ? 'desativar-face' : 'ativar-face'}"><div class="tx"><p style="font-size:15px">${r.faceId ? 'Desativar Face ID' : 'Ativar Face ID'}</p><p class="sub">${r.faceId ? 'Ligado' : 'Desligado'}</p></div></button>` : ''}
<button type="button" class="row" data-act="desativar-codigo"><div class="tx"><p style="font-size:15px">Desativar código</p><p class="sub">Passa a pedir a senha completa</p></div></button>
</section>` : `<a href="#/codigo?de=conta" class="card" style="margin-top:13px;display:flex;align-items:center;justify-content:space-between;padding:20px 25px">
<div><p style="font-size:15px">Criar código de acesso</p><p style="margin-top:2px;font-size:13px;font-weight:300" class="muted">6 dígitos ou Face ID para abrir o app</p></div>${SVG.chevron}</a>`; })()}
<button type="button" class="card press" data-act="sair" style="margin-top:13px;width:100%;border:0;text-align:left;padding:20px 25px;font-size:15px;cursor:pointer">Sair da conta</button>
${S.db.modo === 'local' ? `<p class="aviso">Modo de teste: os dados estão salvos só neste aparelho. Quando o banco de dados for ligado, eles passam a ficar na sua conta.</p>` : ''}
</div>${nav('')}</div>`;
}

/* ---------- render ---------- */
function protegerRota(r) {
  const livres = ['ola', 'entrar'];
  if (!S.sessao && r.nome === 'personalizar') return null;
  if (S.recuperando) return r.nome === 'nova-senha' ? null : '#/nova-senha';
  if (S.travado) return r.nome === 'desbloquear' ? null : '#/desbloquear';
  if (r.nome === 'desbloquear') return S.sessao ? '#/inicio' : (lerRapido()?.token ? null : '#/entrar');
  if (!S.sessao) return livres.includes(r.nome) ? null : (lerRapido()?.token ? '#/desbloquear' : ultimoEmail() ? '#/entrar' : '#/ola');
  if (livres.includes(r.nome)) return '#/inicio';
  if (!S.perfil?.categorias?.length && !(r.nome === 'personalizar')) return '#/personalizar?inicio=1';
  return null;
}

let ultimaRota = '';
function render() {
  if (!S.carregado) { $app.innerHTML = telaCarregando(); return; }
  const r = rota();
  const desvio = protegerRota(r);
  if (desvio) { location.replace(desvio); return; }
  const chave = location.hash;
  if (S.formChave !== chave) {
    S.formChave = chave; S.erro = '';
    if (r.nome === 'novo') S.form = iniciarForm(r.p);
    else if (r.nome === 'personalizar') S.form = { cats: (S.perfil?.categorias?.length ? S.perfil.categorias : catsPendentes() || CATS_INICIAIS).slice(), extras: [], criando: false };
    else if (r.nome === 'conta') S.form = { nome: S.perfil?.nome || '' };
    else if (r.nome === 'desbloquear' || r.nome === 'codigo') S.form = { codigo: '', primeiro: '' };
    else if (r.nome === 'entrar') S.form = { email: S.form.email || (r.p.modo ? '' : ultimoEmail()), nome: '', senha: '', aviso: S.form.aviso || '' };
    else S.form = {};
  }
  const mesmaTela = ultimaRota === chave;
  const scroll = mesmaTela ? $app.querySelector('.scroll')?.scrollTop : 0;
  const foco = mesmaTela && document.activeElement?.id;
  const telas = { ola: telaOla, entrar: telaEntrar, 'nova-senha': telaNovaSenha, personalizar: telaPersonalizar, inicio: telaInicio, receber: telaReceber, analise: telaAnalise, fixos: telaFixos, novo: telaNovo, conta: telaConta, desbloquear: telaDesbloquear, codigo: telaCodigo };
  $app.innerHTML = (telas[r.nome] || telaInicio)(r.p);
  ultimaRota = chave;
  const sc = $app.querySelector('.scroll'); if (sc && scroll) sc.scrollTop = scroll;
  if (foco) { const el = document.getElementById(foco); if (el && el.tagName === 'INPUT') el.focus({ preventScroll: true }); }
  document.title = { inicio: 'Início', receber: 'Recebimentos', analise: 'Análise', fixos: 'Gastos fixos', novo: 'Novo lançamento', conta: 'Sua conta', personalizar: 'Personalizar' }[r.nome] || 'Finanças';
  if (r.nome === 'analise') ligarGrafico();
}

function ligarGrafico() {
  const g = document.getElementById('grafico'); if (!g) return;
  const W = g.width.baseVal.value; const passo = (W - 20) / 5;
  const pick = (e) => { const rc = g.getBoundingClientRect(); const x = ((e.clientX - rc.left) / rc.width) * W; const i = Math.max(0, Math.min(5, Math.round((x - 10) / passo))); if (i !== S.ui.anSel) { S.ui.anSel = i; render(); } };
  let arrastando = false;
  g.addEventListener('pointerdown', (e) => { arrastando = true; pick(e); });
  window.onpointermove = (e) => { if (arrastando) pick(e); };
  window.onpointerup = () => { arrastando = false; };
}

/* ---------- ações ---------- */
const traduzErro = (e) => {
  const m = String(e?.message || e || '');
  if (/Invalid login credentials/i.test(m)) return 'E-mail ou senha incorretos.';
  if (/already registered|already been registered/i.test(m)) return 'Este e-mail já tem uma conta. Tente entrar.';
  if (/Password should be at least/i.test(m)) return 'A senha precisa ter pelo menos 6 caracteres.';
  if (/Email not confirmed/i.test(m)) return 'Confirme seu e-mail pelo link que enviamos antes de entrar.';
  if (/valid email|invalid format/i.test(m)) return 'Esse e-mail não parece válido.';
  if (/rate limit|too many/i.test(m)) return 'Muitas tentativas. Espere um minuto e tente de novo.';
  if (/fetch|network|tempo esgotado/i.test(m)) return 'Sem conexão. Verifique a internet e tente de novo.';
  return 'Algo deu errado: ' + m;
};

const ultimoEmail = () => { try { return localStorage.getItem('fin-ultimo-email') || ''; } catch { return ''; } };
const lembrarEmail = (e) => { try { localStorage.setItem('fin-ultimo-email', e); } catch {} };
function bloquear(aviso = '') {
  if (!S.sessao || S.db?.modo !== 'supabase') return;
  S.sessao = null; S.perfil = null; S.gastos = []; S.fixos = []; S.receb = [];
  comPrazo(S.db.sair(), 5000).catch(() => {});
  S.formChave = '#/entrar'; S.form = { email: ultimoEmail(), senha: '', nome: '', aviso };
  location.replace('#/entrar'); render();
}
window.addEventListener('online', () => sincronizar());
setInterval(() => { if (lerFila().length) sincronizar(); }, 30000);
let saiuEm = 0;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) saiuEm = Date.now();
  else if (saiuEm && Date.now() - saiuEm > 15000 && !S.travado) { if (!travar()) bloquear(); }
});
/* ---------- entrada rápida: código de 6 dígitos e Face ID ---------- */
const RAPIDO = 'fin-rapido';
const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const deb64 = (t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0));
const lerRapido = () => { try { return JSON.parse(localStorage.getItem(RAPIDO)) || null; } catch { return null; } };
const gravarRapido = (r) => { try { if (r) localStorage.setItem(RAPIDO, JSON.stringify(r)); else localStorage.removeItem(RAPIDO); } catch {} };
const rapidoDe = (id) => { const r = lerRapido(); return r && r.uid === id ? r : null; };
function abrirIdb() { return new Promise((res, rej) => { const q = indexedDB.open('financas', 1); q.onupgradeneeded = () => q.result.createObjectStore('chaves'); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); }); }
async function idb(op, k, v) { const db = await abrirIdb(); return new Promise((res, rej) => { const st = db.transaction('chaves', op === 'get' ? 'readonly' : 'readwrite').objectStore('chaves'); const q = op === 'get' ? st.get(k) : st.put(v, k); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); }); }
async function chaveAparelho(criar) { let k = await idb('get', 'aparelho'); if (!k && criar) { k = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']); await idb('put', 'aparelho', k); } return k; }
async function cifrar(txt) { const k = await chaveAparelho(true); const iv = crypto.getRandomValues(new Uint8Array(12)); const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, new TextEncoder().encode(txt)); return { iv: b64(iv), ct: b64(ct) }; }
async function decifrar(c) { const k = await chaveAparelho(false); if (!k || !c) throw new Error('sem chave'); return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: deb64(c.iv) }, k, deb64(c.ct))); }
async function hashCodigo(cod, sal) { const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(cod), 'PBKDF2', false, ['deriveBits']); return b64(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: deb64(sal), iterations: 150000, hash: 'SHA-256' }, base, 256)); }
async function guardarToken(sessao) {
  const r = rapidoDe(sessao?.user?.id); if (!r) return;
  try { r.token = await cifrar(sessao.refresh_token || 'local'); r.nome = S.perfil?.nome || r.nome; gravarRapido(r); } catch (e) { console.error(e); }
}
async function configurarCodigo(cod) {
  const sal = b64(crypto.getRandomValues(new Uint8Array(16)));
  const antigo = rapidoDe(S.sessao.user.id);
  gravarRapido({ uid: S.sessao.user.id, email: S.sessao.user.email || ultimoEmail(), nome: S.perfil?.nome || '', sal, hash: await hashCodigo(cod, sal), tentativas: 0, faceId: antigo?.faceId || null, token: antigo?.token || null });
  await guardarToken(S.sessao);
}
const temWebAuthn = () => !!window.PublicKeyCredential;
async function faceIdDisponivel() { try { return temWebAuthn() && await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable(); } catch { return false; } }
async function ativarFaceId() {
  const r = rapidoDe(S.sessao?.user?.id); if (!r) return false;
  const cred = await navigator.credentials.create({ publicKey: {
    challenge: crypto.getRandomValues(new Uint8Array(32)), rp: { name: 'Finanças' },
    user: { id: crypto.getRandomValues(new Uint8Array(16)), name: r.email || 'financas', displayName: r.nome || 'Finanças' },
    pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
    authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'preferred' }, timeout: 60000 } });
  r.faceId = b64(cred.rawId); gravarRapido(r); return true;
}
async function conferirFaceId() {
  const r = lerRapido(); if (!r?.faceId) return false;
  const a = await navigator.credentials.get({ publicKey: { challenge: crypto.getRandomValues(new Uint8Array(32)), allowCredentials: [{ type: 'public-key', id: deb64(r.faceId), transports: ['internal'] }], userVerification: 'required', timeout: 60000 } });
  return !!a && b64(a.rawId) === r.faceId;
}
function irParaSenha(aviso) {
  S.travado = false;
  if (S.sessao) { S.sessao = null; S.perfil = null; S.gastos = []; S.fixos = []; S.receb = []; comPrazo(S.db.sair(), 5000).catch(() => {}); }
  S.formChave = '#/entrar'; S.form = { email: lerRapido()?.email || ultimoEmail(), senha: '', nome: '', aviso: aviso || '' };
  location.replace('#/entrar'); render();
}
async function destravar() {
  const r = lerRapido(); r.tentativas = 0; gravarRapido(r);
  if (!S.sessao) {
    S.enviando = true; render();
    try {
      const sessao = await comPrazo(S.db.restaurar(await decifrar(r.token)), 20000);
      await aposLogin(sessao); await guardarToken(sessao);
    } catch (e) {
      console.error(e); S.enviando = false;
      if (e?.prazo || /fetch|network/i.test(String(e?.message))) { S.erro = 'Sem conexão. Verifique a internet e tente de novo.'; S.form.codigo = ''; render(); return; }
      r.token = null; gravarRapido(r);
      irParaSenha('Faz um tempo que você não entra, então desta vez use a senha. Depois o código volta a funcionar.'); return;
    }
    S.enviando = false;
  }
  S.travado = false; S.erro = '';
  location.replace('#/inicio'); render();
}
function travar() {
  if (!S.sessao || !rapidoDe(S.sessao.user.id)?.token) return false;
  S.travado = true; S.erro = ''; S.formChave = '#/desbloquear'; S.form = { codigo: '' };
  location.replace('#/desbloquear'); render(); return true;
}
async function codigoCompleto() {
  const cod = S.form.codigo; const nome = rota().nome;
  if (nome === 'desbloquear') {
    const r = lerRapido(); if (!r) return irParaSenha();
    if (await hashCodigo(cod, r.sal) === r.hash) return destravar();
    r.tentativas = (r.tentativas || 0) + 1;
    if (r.tentativas >= 5) { r.tentativas = 0; r.token = null; gravarRapido(r); return irParaSenha('Código errado 5 vezes. Entre com sua senha.'); }
    gravarRapido(r);
    S.erro = 'Código incorreto' + (5 - r.tentativas <= 2 ? ' · restam ' + (5 - r.tentativas) + ' tentativas' : ''); S.form.codigo = ''; S.form.erroAnim = Date.now(); render(); return;
  }
  // criar código
  if (!S.form.primeiro) { S.form.primeiro = cod; S.form.codigo = ''; S.erro = ''; render(); return; }
  if (S.form.primeiro !== cod) { S.form.primeiro = ''; S.form.codigo = ''; S.erro = 'Os códigos não batem. Comece de novo.'; S.form.erroAnim = Date.now(); render(); return; }
  await configurarCodigo(cod); S.erro = '';
  if (!rapidoDe(S.sessao.user.id)?.faceId && await faceIdDisponivel()) { S.form.etapa = 'face'; render(); return; }
  toast('Código criado'); concluirCodigo();
}
const concluirCodigo = () => location.replace(rota().p.de === 'conta' ? '#/conta' : '#/inicio');
function catsPendentes() { try { const c = JSON.parse(localStorage.getItem('fin-cats-pendentes')); return Array.isArray(c) && c.length ? c : null; } catch { return null; } }
async function aposLogin(sessao) {
  S.sessao = sessao;
  const dados = await S.db.carregar(sessao.user);
  Object.assign(S, dados);
  aplicarFilaNoEstado();
  setTimeout(sincronizar, 300);
  const pend = catsPendentes();
  if (pend && !S.perfil?.categorias?.length) {
    S.perfil = { ...S.perfil, categorias: pend };
    try { await S.db.salvarPerfil(S.perfil); localStorage.removeItem('fin-cats-pendentes'); } catch (e) { console.error(e); }
  } else if (pend) localStorage.removeItem('fin-cats-pendentes');
}

function tocarTecla(el) { el.classList.remove('pressionada'); void el.offsetWidth; el.classList.add('pressionada'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('pressionada'), 180); }
function atualizarPontos() { const pt = document.querySelector('.pontos'); if (pt) pt.outerHTML = pontos((S.form.codigo || '').length); const er = document.querySelector('.erro'); if (er) er.textContent = S.erro || ''; }
document.addEventListener('touchstart', () => {}, { passive: true }); // ativa o efeito de toque no iPhone
const ACOES = {
  ir: (el) => ir(el.dataset.href),
  digito: (el) => { if (S.enviando) return; const c = (S.form.codigo || ''); if (c.length >= 6) return; S.form.codigo = c + el.dataset.d; S.erro = ''; tocarTecla(el); atualizarPontos(); if (S.form.codigo.length === 6) setTimeout(codigoCompleto, 180); },
  'apagar-digito': (el) => { S.form.codigo = (S.form.codigo || '').slice(0, -1); tocarTecla(el); atualizarPontos(); },
  face: async () => { try { if (await conferirFaceId()) await destravar(); } catch (e) { console.error(e); toast('Face ID não confirmado. Use o código.'); } },
  'entrar-senha': () => irParaSenha(),
  'pular-codigo': () => location.replace('#/inicio'),
  'ativar-face': async () => { try { await ativarFaceId(); toast('Face ID ativado'); if (rota().nome === 'codigo') concluirCodigo(); else render(); } catch (e) { console.error(e); toast('Não foi possível ativar o Face ID.'); } },
  'pular-face': () => { toast('Código criado'); concluirCodigo(); },
  'desativar-face': () => { const r = lerRapido(); if (r) { r.faceId = null; gravarRapido(r); } toast('Face ID desativado'); render(); },
  'desativar-codigo': () => { gravarRapido(null); toast('Código desativado'); render(); },
  olho: () => { S.ui.oculto = !S.ui.oculto; localStorage.setItem('fin-oculto', S.ui.oculto ? '1' : '0'); render(); },
  aba: (el) => { S.ui.aba = el.dataset.aba; S.ui.aberto = null; render(); },
  abrir: (el) => { S.ui.aberto = S.ui.aberto === el.dataset.id ? null : el.dataset.id; render(); },
  pago: async (el) => {
    const r = S.receb.find((x) => x.id === el.dataset.id); if (!r) return;
    const antes = { ...r };
    if (await guardar('receb', { ...r, recebido_em: hoje() })) toast(r.cliente + ' marcado como pago', () => guardar('receb', antes));
  },
  'nao-pago': async (el) => { const r = S.receb.find((x) => x.id === el.dataset.id); if (r) await guardar('receb', { ...r, recebido_em: null }); },
  mes: (el) => { S.ui.anSel = Math.max(0, Math.min(5, S.ui.anSel + Number(el.dataset.k))); render(); },
  'mes-sel': (el) => { S.ui.anSel = Number(el.dataset.i); render(); },
  set: (el) => { S.form[el.dataset.campo] = el.dataset.v; if (el.dataset.campo === 'formaGasto' && el.dataset.v !== 'Crédito') S.form.parcelas = 1; render(); },
  parc: (el) => { S.form.parcelas = Math.max(1, Math.min(48, (Number(S.form.parcelas) || 1) + Number(el.dataset.k))); render(); },
  toggle: (el) => { S.form[el.dataset.campo] = !S.form[el.dataset.campo]; render(); },
  'cat-toggle': (el) => { const c = el.dataset.cat; const l = S.form.cats; S.form.cats = l.includes(c) ? l.filter((x) => x !== c) : l.concat(c); render(); },
  'cat-criar': () => { S.form.criando = true; render(); setTimeout(() => document.getElementById('novaCat')?.focus(), 0); },
  'cat-add': () => {
    const t = (S.form.novaCat || '').trim().replace(/\s+/g, ' ');
    if (t && !S.form.cats.includes(t)) { S.form.cats = S.form.cats.concat(t); S.form.extras = S.form.extras.concat(t); }
    S.form.novaCat = ''; S.form.criando = false; render();
  },
  'cats-salvar': async () => {
    const inicio = rota().p.inicio === '1';
    if (!S.sessao) { localStorage.setItem('fin-cats-pendentes', JSON.stringify(S.form.cats)); ir('#/entrar?modo=criar'); return; }
    const p = { ...S.perfil, categorias: S.form.cats.slice() };
    const antes = S.perfil; S.perfil = p;
    try { await S.db.salvarPerfil(p); } catch (e) { console.error(e); S.perfil = antes; toast('Não foi possível salvar. Verifique a internet.'); return; }
    if (inicio) location.replace(rapidoDe(S.sessao.user.id) ? '#/inicio' : '#/codigo'); else { toast('Categorias salvas'); ir('#/conta'); }
  },
  'nome-salvar': async () => {
    const nome = (S.form.nome || '').trim(); const antes = S.perfil; S.perfil = { ...S.perfil, nome };
    try { await S.db.salvarPerfil(S.perfil); toast('Nome salvo'); render(); } catch (e) { console.error(e); S.perfil = antes; toast('Não foi possível salvar.'); }
  },
  sair: async () => { gravarRapido(null); S.travado = false; await comPrazo(S.db.sair(), 5000).catch(() => {}); S.sessao = null; S.perfil = null; S.gastos = []; S.fixos = []; S.receb = []; location.replace('#/ola'); },
  auth: async (el) => {
    const modo = el.dataset.modo; const f = S.form; S.erro = ''; f.aviso = '';
    const email = (f.email || '').trim().toLowerCase();
    if (!email) { S.erro = 'Informe seu e-mail.'; render(); return; }
    if (modo === 'criar' && !(f.nome || '').trim()) { S.erro = 'Informe seu nome.'; render(); return; }
    if (modo !== 'esqueci' && (f.senha || '').length < 6) { S.erro = 'A senha precisa ter pelo menos 6 caracteres.'; render(); return; }
    S.enviando = true; render();
    try {
      if (modo === 'esqueci') { await S.db.recuperarSenha(email); f.aviso = 'Se existir uma conta com esse e-mail, enviamos um link para criar uma senha nova.'; }
      else {
        const res = await comPrazo(modo === 'criar' ? S.db.criarConta(f.nome.trim(), email, f.senha) : S.db.entrar(email, f.senha), 20000);
        if (res?.session) { lembrarEmail(email); await aposLogin(res.session); await guardarToken(res.session); S.enviando = false; location.replace(rapidoDe(res.session.user.id) ? '#/inicio' : '#/codigo'); return; }
        f.aviso = 'Conta criada! Enviamos um link de confirmação para ' + email + '. Confirme e depois entre por aqui.';
        f.senha = '';
      }
    } catch (e) { console.error(e); S.erro = traduzErro(e); }
    S.enviando = false; render();
  },
  'nova-senha': async () => {
    const s = S.form.senha || '';
    if (s.length < 6) { S.erro = 'A senha precisa ter pelo menos 6 caracteres.'; render(); return; }
    try { await S.db.novaSenha(s); S.recuperando = false; toast('Senha atualizada'); location.replace('#/inicio'); } catch (e) { S.erro = traduzErro(e); render(); }
  },
  excluir: async () => {
    const f = S.form; const t = { gasto: 'gastos', fixo: 'fixos', receb: 'receb' }[f.origem];
    const volta = f.origem === 'receb' ? '#/receber' : f.origem === 'fixo' ? '#/fixos' : '#/inicio';
    location.replace(volta); await apagar(t, f.id);
  },
  salvar: async () => {
    const f = S.form; const v = parseValor(f.valor);
    if (!(v > 0)) { toast('Informe o valor'); document.getElementById('valor')?.focus(); return; }
    let t, row, volta;
    if (f.tipo === 'gasto') {
      const desc = (f.desc || '').trim();
      if (!desc) { toast('Informe a descrição'); document.getElementById('desc')?.focus(); return; }
      if (f.fixo) {
        if (!f.inicioData) { toast('Escolha a data da primeira cobrança'); return; }
        if (f.fimModo === 'data' && !f.fimData) { toast('Escolha a data do último pagamento'); return; }
        if (f.fimModo === 'data' && f.fimData < f.inicioData) { toast('O último pagamento precisa ser depois da primeira cobrança'); return; }
        const dia = Number(f.inicioData.slice(8, 10));
        t = 'fixos'; volta = rota().p.fixo ? '#/fixos' : '#/inicio';
        row = { id: f.origem === 'fixo' ? f.id : uid(), valor: v, descricao: desc, categoria: f.cat, forma: f.formaGasto, dia, freq: f.freq, inicio: f.inicioData, fim: f.fimModo === 'data' ? f.fimData : null, lembrete: !!f.lembrete };
      } else {
        if (!f.data) { toast('Escolha a data'); return; }
        t = 'gastos'; volta = '#/inicio';
        row = { id: f.origem === 'gasto' ? f.id : uid(), valor: v, descricao: desc, categoria: f.cat, data: f.data, forma: f.formaGasto, parcelas: f.formaGasto === 'Crédito' ? Math.max(1, Math.min(48, Number(f.parcelas) || 1)) : 1 };
      }
    } else {
      const cliente = (f.cliente || '').trim();
      if (!cliente) { toast('Informe o cliente'); document.getElementById('cliente')?.focus(); return; }
      if (!f.venc) { toast('Escolha o vencimento'); return; }
      t = 'receb'; volta = '#/receber';
      row = { id: f.origem === 'receb' ? f.id : uid(), valor: v, cliente, servico: (f.servico || '').trim(), descricao: (f.descr || '').trim(), vencimento: f.venc, forma: f.forma, recebido_em: f.recebido_em || null };
    }
    location.replace(volta);
    if (await guardar(t, row)) toast(f.id ? 'Alterações salvas' : 'Lançamento salvo');
  }
};

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]'); if (!el) return;
  e.preventDefault();
  const fn = ACOES[el.dataset.act]; if (fn) fn(el);
});
document.addEventListener('input', (e) => {
  const el = e.target.closest('[data-field]'); if (!el) return;
  S.form[el.dataset.field] = el.value;
  if (el.id === 'valor') { el.style.width = Math.max(el.value.length, 4) * 0.56 + 'em'; const pi = document.getElementById('parc-info'); if (pi) pi.textContent = infoParcelas(S.form); }
  if (el.id === 'inicioData') { const fi = document.getElementById('fixo-info'); if (fi) fi.textContent = infoFixo(S.form); }
});
document.addEventListener('submit', (e) => { e.preventDefault(); const b = document.querySelector('[data-act="auth"]'); if (b) ACOES.auth(b); });
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter') return;
  if (e.target.id === 'novaCat') { e.preventDefault(); ACOES['cat-add'](); }
  else if (e.target.closest('#form-auth')) { e.preventDefault(); const b = document.querySelector('[data-act="auth"]'); if (b) ACOES.auth(b); }
});
window.addEventListener('hashchange', render);
let rz; window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (rota().nome === 'analise') render(); }, 150); });

/* ---------- início ---------- */
async function iniciar() {
  render();
  const temConfig = SUPABASE_URL && SUPABASE_ANON_KEY;
  try { S.db = temConfig ? await backendSupabase() : backendLocal(); }
  catch (e) { console.error(e); $app.innerHTML = `<div class="loading" style="flex-direction:column;gap:12px;padding:24px;text-align:center">Não foi possível conectar.<br>Verifique a internet e abra o app de novo.</div>`; return; }
  if (/type=recovery/.test(HASH_INICIAL)) S.recuperando = true;
  S.db.aoMudarLogin(async (ev, sessao) => {
    if ((ev === 'TOKEN_REFRESHED' || ev === 'SIGNED_IN') && sessao) guardarToken(sessao);
    if (ev === 'PASSWORD_RECOVERY') { S.recuperando = true; S.sessao = sessao; location.replace('#/nova-senha'); render(); }
    else if (ev === 'SIGNED_OUT') { S.sessao = null; render(); }
  });
  let falhouLink = LINK_COM_ERRO;
  try {
    const sessao = await S.db.sessao();
    if (sessao) { await aposLogin(sessao); if (rapidoDe(sessao.user.id)?.token && !LINK_DE_CONFIRMACAO) S.travado = true; }
    else if (LINK_DE_CONFIRMACAO) falhouLink = true;
    else if (lerRapido()?.token) S.travado = true;
  } catch (e) {
    console.error(e);
    if (LINK_DE_CONFIRMACAO || LINK_COM_ERRO) falhouLink = true;
    else toast('Não foi possível carregar seus dados. Verifique a internet.');
  }
  S.carregado = true;
  if (S.travado) { history.replaceState(null, '', location.pathname + '#/desbloquear'); S.formChave = '#/desbloquear'; S.form = { codigo: '' }; }
  else if (falhouLink && !S.sessao) {
    history.replaceState(null, '', location.pathname + '#/entrar');
    S.formChave = '#/entrar'; S.form = { email: '', senha: '', aviso: 'Seu e-mail foi confirmado ou o link já foi usado. Agora é só entrar com seu e-mail e senha.' };
  } else if (/access_token|type=|error=/.test(location.hash) || BUSCA_INICIAL) {
    history.replaceState(null, '', location.pathname + (S.recuperando ? '#/nova-senha' : '#/inicio'));
  }
  render();
}
iniciar();

if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
