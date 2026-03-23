// =============================================================================
// CONTROLE DE VENDAS - Versão Final Corrigida
// =============================================================================

const modal          = document.getElementById('sale-modal');
const saleForm       = document.getElementById('sale-form');
const vendasTableBody = document.querySelector('#vendas-table tbody');

const totalVendasEl     = document.getElementById('total-vendas');
const faturamentoTotalEl = document.getElementById('faturamento-total');
const pendentesCountEl  = document.getElementById('pendentes-count');
const entreguesCountEl  = document.getElementById('entregues-count');
const statusCountsEl    = document.getElementById('status-counts');

const searchInput  = document.getElementById('search-cliente');
const filterStatus = document.getElementById('filter-status');
const sortOrder    = document.getElementById('sort-order');

let vendas = [];

// ────────────────────────────────────────────────
// CARREGAR / SALVAR
// ────────────────────────────────────────────────
function carregarVendas() {
  const salvas = localStorage.getItem('vendas');
  if (salvas) vendas = JSON.parse(salvas);
  atualizarTabela();
  atualizarDashboard();
}

function salvarVendas() {
  localStorage.setItem('vendas', JSON.stringify(vendas));
}

// ────────────────────────────────────────────────
// MODAL
// ────────────────────────────────────────────────
function openNewSaleModal() {
  document.getElementById('modal-title').textContent = 'Nova Venda';
  saleForm.reset();
  document.getElementById('sale-id').value = '';
  limparErrosFormulario();
  modal.style.display = 'flex';
}

function closeModal() {
  modal.style.display = 'none';
  limparErrosFormulario();
}

function limparErrosFormulario() {
  document.querySelectorAll('.error-message').forEach(el => el.remove());
  document.querySelectorAll('.error-field').forEach(el => el.classList.remove('error-field'));
}

// ────────────────────────────────────────────────
// EDITAR
// ────────────────────────────────────────────────
function editarVenda(id) {
  const venda = vendas.find(v => v.id === id);
  if (!venda) return;

  document.getElementById('modal-title').textContent = 'Editar Venda';
  document.getElementById('sale-id').value = venda.id;
  document.getElementById('cliente').value = venda.cliente;
  document.getElementById('descricao').value = venda.descricao;
  document.getElementById('valor').value = venda.valor;
  document.getElementById('data-entrega').value = venda.dataEntrega === '-' ? '' : venda.dataEntrega;
  document.getElementById('status').value = venda.status;

  limparErrosFormulario();
  modal.style.display = 'flex';
}

// ────────────────────────────────────────────────
// EXCLUIR / STATUS
// ────────────────────────────────────────────────
function excluirVenda(id) {
  if (!confirm('Tem certeza que deseja excluir esta venda?')) return;
  vendas = vendas.filter(v => v.id !== id);
  salvarVendas();
  atualizarTabela();
  atualizarDashboard();
}

function atualizarStatus(id, novoStatus) {
  const venda = vendas.find(v => v.id === id);
  if (venda) {
    venda.status = novoStatus;
    salvarVendas();
    atualizarTabela();
    atualizarDashboard();
  }
}

// ────────────────────────────────────────────────
// VALIDAÇÃO E SALVAR FORMULÁRIO
// ────────────────────────────────────────────────
function mostrarErro(campoId, mensagem) {
  const campo = document.getElementById(campoId);
  if (!campo) return;

  const errorEl = document.createElement('div');
  errorEl.className = 'error-message';
  errorEl.textContent = mensagem;
  campo.parentNode.insertBefore(errorEl, campo.nextSibling);
  campo.classList.add('error-field');
}

saleForm.addEventListener('submit', e => {
  e.preventDefault();

  limparErrosFormulario();

  const id          = document.getElementById('sale-id').value;
  const cliente     = document.getElementById('cliente').value.trim();
  const descricao   = document.getElementById('descricao').value.trim();
  const valorInput  = document.getElementById('valor');
  const valor       = parseFloat(valorInput.value);
  const dataEntregaInput = document.getElementById('data-entrega');
  const dataEntrega = dataEntregaInput.value;
  const status      = document.getElementById('status').value;

  let temErro = false;

  if (!cliente) {
    mostrarErro('cliente', 'O nome do cliente é obrigatório.');
    temErro = true;
  }

  if (!descricao) {
    mostrarErro('descricao', 'A descrição do pedido é obrigatória.');
    temErro = true;
  }

  // Validação reforçada do valor mínimo
  if (isNaN(valor) || valor < 1) {
    mostrarErro('valor', 'O valor deve ser no mínimo R$ 1,00.');
    valorInput.classList.add('error-field');
    temErro = true;
  }

  // Validação de data de entrega (não no passado)
  if (dataEntrega) {
    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);
    const entrega = new Date(dataEntrega);
    if (entrega < hoje) {
      mostrarErro('data-entrega', 'A data de entrega não pode ser no passado.');
      dataEntregaInput.classList.add('error-field');
      temErro = true;
    }
  }

  if (temErro) {
    return; // interrompe o salvamento
  }

  const venda = {
    id: id || Date.now().toString(),
    cliente,
    descricao,
    valor,
    dataVenda: id ? vendas.find(v => v.id === id)?.dataVenda : new Date().toISOString().split('T')[0],
    dataEntrega: dataEntrega || '-',
    status
  };

  if (id) {
    const idx = vendas.findIndex(v => v.id === id);
    if (idx !== -1) vendas[idx] = venda;
  } else {
    vendas.push(venda);
  }

  salvarVendas();
  atualizarTabela(true); // true = animação de nova linha
  atualizarDashboard();
  closeModal();
});

// ────────────────────────────────────────────────
// ATUALIZAR TABELA + FILTROS + ANIMAÇÃO
// ────────────────────────────────────────────────
function atualizarTabela(animarNovas = false) {
  let lista = [...vendas];

  const status = filterStatus.value;
  if (status) lista = lista.filter(v => v.status === status);

  const termo = searchInput.value.trim().toLowerCase();
  if (termo) lista = lista.filter(v => v.cliente.toLowerCase().includes(termo));

  const ordem = sortOrder.value;
  lista.sort((a,b) => {
    const da = new Date(a.dataVenda);
    const db = new Date(b.dataVenda);
    return ordem === 'desc' ? db - da : da - db;
  });

  vendasTableBody.innerHTML = '';

  lista.forEach((v, index) => {
    let classe = '';
    if (v.status === 'pendente')    classe = 'status-pendente';
    if (v.status === 'em preparo')  classe = 'status-preparo';
    if (v.status === 'entregue')    classe = 'status-entregue';
    if (v.status === 'cancelado')   classe = 'status-cancelado';

    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${v.id.slice(-6)}</td>
      <td>${v.cliente}</td>
      <td>${v.descricao}</td>
      <td>R$ ${v.valor.toFixed(2).replace('.',',')}</td>
      <td>${v.dataVenda}</td>
      <td>${v.dataEntrega}</td>
      <td class="${classe}">${v.status}</td>
      <td class="acoes">
        <button onclick="editarVenda('${v.id}')" class="btn-edit">Editar</button>
        <button onclick="excluirVenda('${v.id}')" class="btn-delete">Excluir</button>
        ${v.status !== 'entregue' ? `<button onclick="atualizarStatus('${v.id}','entregue')" class="btn-entregue">Entregue</button>` : ''}
        ${v.status !== 'cancelado' && v.status !== 'entregue' ? `<button onclick="atualizarStatus('${v.id}','cancelado')" class="btn-cancel">Cancelar</button>` : ''}
      </td>
    `;

    // Aplica animação se for nova inserção ou edição recente
    if (animarNovas) {
      tr.classList.add('new-row');
      // Remove a classe após a animação para não interferir em buscas/filtros
      setTimeout(() => tr.classList.remove('new-row'), 700);
    }

    vendasTableBody.appendChild(tr);
  });
}

// ────────────────────────────────────────────────
// DASHBOARD
// ────────────────────────────────────────────────
function atualizarDashboard() {
  const total   = vendas.length;
  const fat     = vendas.reduce((s,v)=>s + (v.valor || 0), 0);
  const pend    = vendas.filter(v=>v.status==='pendente').length;
  const prep    = vendas.filter(v=>v.status==='em preparo').length;
  const entr    = vendas.filter(v=>v.status==='entregue').length;
  const canc    = vendas.filter(v=>v.status==='cancelado').length;

  totalVendasEl.textContent     = total;
  faturamentoTotalEl.textContent = `R$ ${fat.toFixed(2).replace('.',',')}`;
  pendentesCountEl.textContent  = pend;
  entreguesCountEl.textContent  = entr;

  if (statusCountsEl) {
    statusCountsEl.innerHTML = `
      <div>Pendente: <strong>${pend}</strong></div>
      <div>Em Preparo: <strong>${prep}</strong></div>
      <div>Entregue: <strong>${entr}</strong></div>
      <div>Cancelado: <strong>${canc}</strong></div>
    `;
  }
}

// ────────────────────────────────────────────────
// NAVEGAÇÃO
// ────────────────────────────────────────────────
function showSection(nome) {
  document.querySelectorAll('.section').forEach(el => {
    el.classList.remove('active');
  });

  const alvo = document.getElementById(nome + '-section');
  if (alvo) alvo.classList.add('active');
}

// ────────────────────────────────────────────────
// EVENTOS
// ────────────────────────────────────────────────
searchInput.addEventListener('input', () => atualizarTabela());
filterStatus.addEventListener('change', () => atualizarTabela());
sortOrder.addEventListener('change', () => atualizarTabela());

// ────────────────────────────────────────────────
// INÍCIO
// ────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  carregarVendas();
  showSection('dashboard');
});