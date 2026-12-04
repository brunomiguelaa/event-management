/**
 * admin.js - Lógica do Painel Administrativo
 * EventManagement
 */

import { 
  db, 
  auth,
  collection, 
  getDocs, 
  getDoc,
  setDoc,
  addDoc, 
  updateDoc, 
  deleteDoc, 
  doc, 
  query, 
  orderBy, 
  onSnapshot,
  signInWithEmailAndPassword, 
  signOut, 
  onAuthStateChanged,
  writeBatch,
  isFirebaseConfigured 
} from './firebase-config.js';

import { 
  STORAGE_KEY_CONFIG,
  CORES_TAG_DISPONIVEIS,
  ICONES_APOIO_DISPONIVEIS,
  TIPOS_CAMPO_APOIO,
  PRESETS_CONFIGURACAO,
  APOIOS_DISPONIVEIS, 
  LOCAIS_PADRAO,
  ARVORE_SEGMENTOS, 
  TODAS_TURMAS,
  aplicarConfiguracaoSistema,
  obterConfiguracaoAtual,
  salvarConfiguracaoLocal,
  obterNomeOrganizacao,
  formatarDataExtenso, 
  formatarDataBadge, 
  obterStatusData, 
  isEventoPassado, 
  isEventoCancelado,
  isEventoInterno,
  extrairNomeSobrenomeEmail,
  formatarDataHoraPtBr,
  construirMapaSalasVinculadas,
  estaoSalasVinculadas,
  obterNomesSalasVinculadas,
  obterCorSegmento,
  converterHoraParaMinutos,
  converterMinutosParaHora,
  calcularIntervaloEvento,
  obterLocaisEvento,
  verificarConflitoReserva,
  encontrarConflito,
  formatarNomeItemCopa,
  calcularDiasAntecedencia,
  obterDataMinimaApoio,
  isSuperAdmin,
  gerarDatasPeriodo,
  encontrarConflitoPeriodo,
  obterIntervaloSemana
} from './data-constants.js';

// Estado do Painel
let usuarioAtual = null;
let eventosAdmin = [];
let locaisCadastrados = [];
let salaSelecionadaParaVincular = null;
let eventoParaExcluir = null;
let apoiosSelecionados = new Set();
let turmasSelecionadas = new Set();
let locaisSelecionadosEvento = new Set();
let localOutroSelecionado = false;
let todosSegmentosMarcado = false;
let visibilidadeEventoSelecionada = 'publico';
let unsubscribeLocais = null;
let emailsIsentosPrazo = [];
let unsubscribePermissoes = null;
let unsubscribeConfigSistema = null;

// Estado do Gerador de Relatórios (PDF)
let relatorioApoiosSelecionados = new Set();
let relatorioLocaisSelecionados = new Set();
let relatorioSegmentosSelecionados = new Set();

// Mock local de eventos para quando Firebase não estiver com credenciais (Modo Demo)
let eventosLocais = [
  {
    id: 'local-1',
    assunto: 'Town Hall Trimestral & Alinhamento Estratégico',
    data: new Date(Date.now() + 86400000 * 2).toISOString().split('T')[0],
    horaInicio: '19:00',
    horaFim: '21:00',
    temHoraFim: true,
    horario: '19:00 às 21:00',
    local: 'Auditório Principal',
    publicoEsperado: 350,
    apoio: ['Recepção', 'Segurança', 'Audiovisual', 'Copa'],
    detalhesApoio: {
      'Segurança': { qtd: 3, observacoes: 'Controle de acesso na entrada principal' },
      'Audiovisual': { microfones: 2, som: true, projecao: true, observacoes: 'Testar microfones 30min antes' },
      'Copa': { itens: { cafe: 50, agua: 100, biscoito: 50 }, observacoes: 'Servir no foyer de recepção' }
    },
    segmento: ['Todos os Segmentos'],
    observacoes: 'Apresentação dos resultados do trimestre, roadmap de projetos e sessão aberta de perguntas.'
  },
  {
    id: 'local-2',
    assunto: 'Summit de Inovação, Produto e Tecnologia',
    data: new Date(Date.now() + 86400000 * 5).toISOString().split('T')[0],
    horaInicio: '08:30',
    horaFim: '16:30',
    temHoraFim: true,
    horario: '08:30 às 16:30',
    local: 'Hall de Exposições',
    publicoEsperado: 600,
    apoio: ['Monitoria', 'Higienização', 'Marketing', 'Enfermaria'],
    detalhesApoio: {
      'Monitoria': { qtd: 6, observacoes: 'Apoio de staff e orientação nos estandes' },
      'Higienização': { qtd: 4, observacoes: 'Manutenção constante das áreas comuns' },
      'Enfermaria': { qtd: 2, precisaAmbulancia: true, observacoes: 'Posto de primeiros socorros montado' }
    },
    segmento: ['Engenharia', 'Produto', 'Design / UX', 'Dados & Analytics', 'Marketing'],
    observacoes: 'Palestras técnicas, demonstrações ao vivo e feira de projetos de inovação.'
  }
];

// Elementos DOM Principais
const sectionLogin = document.getElementById('section-login');
const sectionDashboard = document.getElementById('section-dashboard');
const formLogin = document.getElementById('form-login');
const loginEmail = document.getElementById('login-email');
const loginSenha = document.getElementById('login-senha');
const loginAlert = document.getElementById('login-alert');
const btnSubmitLogin = document.getElementById('btn-submit-login');
const demoLoginWrapper = document.getElementById('demo-login-wrapper');
const btnLoginDemo = document.getElementById('btn-login-demo');
const userInfoBar = document.getElementById('user-info-bar');
const userEmailDisplay = document.getElementById('user-email-display');
const btnLogout = document.getElementById('btn-logout');

const adminEventsGrid = document.getElementById('admin-events-grid');
const adminSearch = document.getElementById('admin-search');
const adminTotalBadge = document.getElementById('admin-total-badge');
const btnNovoEvento = document.getElementById('btn-novo-evento');

// Modal Formulário de Evento
const modalFormEvento = document.getElementById('modal-form-evento');
const modalFormTitulo = document.getElementById('modal-form-titulo');
const formEvento = document.getElementById('form-evento');
const eventoIdInput = document.getElementById('evento-id');
const campoVisibilidadeEvento = document.getElementById('campo-visibilidade-evento');
const btnVisibilidadePublico = document.getElementById('btn-visibilidade-publico');
const btnVisibilidadeInterno = document.getElementById('btn-visibilidade-interno');
const obrigatorioSegmentos = document.getElementById('obrigatorio-segmentos');
const campoAssunto = document.getElementById('campo-assunto');
const campoData = document.getElementById('campo-data');
const labelCampoData = document.getElementById('label-campo-data');
const wrapperChkRepetirDias = document.getElementById('wrapper-chk-repetir-dias');
const chkRepetirDias = document.getElementById('chk-repetir-dias');
const containerRepeticaoDias = document.getElementById('container-repeticao-dias');
const campoDataFim = document.getElementById('campo-data-fim');
const textoResumoRepeticao = document.getElementById('texto-resumo-repeticao');

const campoHoraInicio = document.getElementById('campo-hora-inicio');
const chkTemHoraFim = document.getElementById('chk-tem-hora-fim');
const containerHoraFim = document.getElementById('container-hora-fim');
const campoHoraFim = document.getElementById('campo-hora-fim');
const campoLocal = document.getElementById('campo-local');
const chipsLocaisEventoContainer = document.getElementById('chips-locais-evento-container');
const contadorLocaisSelecionados = document.getElementById('contador-locais-selecionados');
const btnLimparLocaisEvento = document.getElementById('btn-limpar-locais-evento');
const containerLocalOutro = document.getElementById('container-local-outro');
const campoLocalOutro = document.getElementById('campo-local-outro');
const btnAtalhoNovoLocal = document.getElementById('btn-atalho-novo-local');
const campoPublicoEsperado = document.getElementById('campo-publico-esperado');
const campoAbertoPor = document.getElementById('campo-aberto-por');
const campoResponsavel = document.getElementById('campo-responsavel');
const campoObservacoes = document.getElementById('campo-observacoes');
const btnFecharForm = document.getElementById('btn-fechar-form');
const btnCancelarForm = document.getElementById('btn-cancelar-form');
const chipsApoioContainer = document.getElementById('chips-apoio-container');
const detalhesApoiosContainer = document.getElementById('detalhes-apoios-container');
const btnMarcarTodosApoios = document.getElementById('btn-marcar-todos-apoios');
const btnLimparApoios = document.getElementById('btn-limpar-apoios');
const chkTodosSegmentos = document.getElementById('chk-todos-segmentos');
const treeGruposContainer = document.getElementById('tree-grupos-container');
const contadorSegmentos = document.getElementById('contador-segmentos-selecionados');
const alertaConflitoHorario = document.getElementById('alerta-conflito-horario');
const textoAlertaConflito = document.getElementById('texto-alerta-conflito');
const alertaAntecedenciaApoio = document.getElementById('alerta-antecedencia-apoio');
const textoAlertaAntecedencia = document.getElementById('texto-alerta-antecedencia');

// Modal Gerenciar Locais
const btnGerenciarLocais = document.getElementById('btn-gerenciar-locais');
const modalGerenciarLocais = document.getElementById('modal-gerenciar-locais');
const btnFecharLocais = document.getElementById('btn-fechar-locais');
const btnConcluirLocais = document.getElementById('btn-concluir-locais');
const formNovoLocal = document.getElementById('form-novo-local');
const inputNomeLocal = document.getElementById('input-nome-local');
const listaLocaisContainer = document.getElementById('lista-locais-container');
const totalLocaisBadge = document.getElementById('total-locais-badge');

// Modal Reserva Direta de Sala / Espaço
const btnReservarSala = document.getElementById('btn-reservar-sala');
const modalReservaSala = document.getElementById('modal-reserva-sala');
const modalReservaTitulo = document.getElementById('modal-reserva-titulo');
const formReservaSala = document.getElementById('form-reserva-sala');
const reservaSalaId = document.getElementById('reserva-sala-id');
const reservaCampoLocal = document.getElementById('reserva-campo-local');
const reservaCampoData = document.getElementById('reserva-campo-data');
const reservaLabelCampoData = document.getElementById('reserva-label-campo-data');
const reservaWrapperChkRepetirDias = document.getElementById('reserva-wrapper-chk-repetir-dias');
const reservaChkRepetirDias = document.getElementById('reserva-chk-repetir-dias');
const reservaContainerRepeticaoDias = document.getElementById('reserva-container-repeticao-dias');
const reservaCampoDataFim = document.getElementById('reserva-campo-data-fim');
const reservaTextoResumoRepeticao = document.getElementById('reserva-texto-resumo-repeticao');

const reservaHoraInicio = document.getElementById('reserva-hora-inicio');
const reservaChkTemHoraFim = document.getElementById('reserva-chk-tem-hora-fim');
const reservaContainerHoraFim = document.getElementById('reserva-container-hora-fim');
const reservaHoraFim = document.getElementById('reserva-hora-fim');
const reservaCampoMotivo = document.getElementById('reserva-campo-motivo');
const reservaCampoAbertoPor = document.getElementById('reserva-campo-aberto-por');
const reservaCampoResponsavel = document.getElementById('reserva-campo-responsavel');
const reservaCampoPublico = document.getElementById('reserva-campo-publico');
const reservaCampoObservacoes = document.getElementById('reserva-campo-observacoes');
const reservaAlertaConflito = document.getElementById('reserva-alerta-conflito');
const reservaTextoConflito = document.getElementById('reserva-texto-conflito');
const btnFecharReservaSala = document.getElementById('btn-fechar-reserva-sala');
const btnCancelarReservaSala = document.getElementById('btn-cancelar-reserva-sala');

// Modal Exclusão
const modalConfirmDelete = document.getElementById('modal-confirm-delete');
const deleteEventoNome = document.getElementById('delete-evento-nome');
const inputMotivoDelete = document.getElementById('input-motivo-delete');
const erroMotivoDelete = document.getElementById('erro-motivo-delete');
const containerOpcoesDeleteRepeticao = document.getElementById('container-opcoes-delete-repeticao');
const labelDeleteApenasEste = document.getElementById('label-delete-apenas-este');
const labelDeleteTodosSerie = document.getElementById('label-delete-todos-serie');
const btnFecharDelete = document.getElementById('btn-fechar-delete');
const btnCancelarDelete = document.getElementById('btn-cancelar-delete');
const btnConfirmarDelete = document.getElementById('btn-confirmar-delete');

// Modal Linkar / Vincular Salas Compartilhadas
const modalVincularSalas = document.getElementById('modal-vincular-salas');
const btnFecharVincularSalas = document.getElementById('btn-fechar-vincular-salas');
const btnCancelarVincular = document.getElementById('btn-cancelar-vincular');
const btnSalvarVinculos = document.getElementById('btn-salvar-vinculos');
const txtNomeSalaVincular = document.getElementById('txt-nome-sala-vincular');
const badgeTotalVinculadas = document.getElementById('badge-total-vinculadas');
const listaCheckboxesVincular = document.getElementById('lista-checkboxes-vincular');

// Modal de Detalhes do Evento (Admin)
const modalDetalhes = document.getElementById('modal-detalhes');
const modalDetalhesCorpo = document.getElementById('modal-detalhes-corpo');
const btnFecharDetalhes = document.getElementById('btn-fechar-detalhes');
const btnFecharDetalhesFooter = document.getElementById('btn-fechar-detalhes-footer');

// Modal Gerenciar Exceções de Prazo (5 Dias)
const btnGerenciarPermissoes = document.getElementById('btn-gerenciar-permissoes');
const modalGerenciarPermissoes = document.getElementById('modal-gerenciar-permissoes');
const btnFecharPermissoes = document.getElementById('btn-fechar-permissoes');
const btnConcluirPermissoes = document.getElementById('btn-concluir-permissoes');
const formNovaPermissao = document.getElementById('form-nova-permissao');
const inputEmailPermissao = document.getElementById('input-email-permissao');
const listaPermissoesContainer = document.getElementById('lista-permissoes-container');
const totalPermissoesBadge = document.getElementById('total-permissoes-badge');

// Modal Gerar Relatório de Eventos (PDF)
const btnAbrirModalRelatorio = document.getElementById('btn-abrir-modal-relatorio');
const modalGerarRelatorio = document.getElementById('modal-gerar-relatorio');
const btnFecharRelatorio = document.getElementById('btn-fechar-relatorio');
const btnCancelarRelatorio = document.getElementById('btn-cancelar-relatorio');
const btnGerarRelatorioPdf = document.getElementById('btn-gerar-relatorio-pdf');
const relatorioDataInicio = document.getElementById('relatorio-data-inicio');
const relatorioDataFim = document.getElementById('relatorio-data-fim');
const relatorioChipsApoioContainer = document.getElementById('relatorio-chips-apoio-container');
const relatorioChipsLocaisContainer = document.getElementById('relatorio-chips-locais-container');
const relatorioChipsSegmentosContainer = document.getElementById('relatorio-chips-segmentos-container');
const relatorioBadgeApoios = document.getElementById('relatorio-badge-apoios');
const relatorioBadgeLocais = document.getElementById('relatorio-badge-locais');
const relatorioBadgeSegmentos = document.getElementById('relatorio-badge-segmentos');
const relatorioErroObrigatorio = document.getElementById('relatorio-erro-obrigatorio');
const relatorioTotalEncontrados = document.getElementById('relatorio-total-encontrados');
const relatorioResumoFiltrosTexto = document.getElementById('relatorio-resumo-filtros-texto');

// Modal Configurações do Sistema (Engrenagem discreta no rodapé)
const btnConfigSistema = document.getElementById('btn-config-sistema');
const modalConfigSistema = document.getElementById('modal-config-sistema');
const btnFecharConfigSistema = document.getElementById('btn-fechar-config-sistema');
const btnConcluirConfigSistema = document.getElementById('btn-concluir-config-sistema');
const btnRestaurarConfigPadrao = document.getElementById('btn-restaurar-config-padrao');
const formNovoSegmentoGrupo = document.getElementById('form-novo-segmento-grupo');
const inputNovoGrupoNome = document.getElementById('input-novo-grupo-nome');
const selectNovoGrupoCor = document.getElementById('select-novo-grupo-cor');
const inputNovoGrupoItens = document.getElementById('input-novo-grupo-itens');
const configListaSegmentos = document.getElementById('config-lista-segmentos');
const configTotalSegmentos = document.getElementById('config-total-segmentos');
const formNovoApoioConfig = document.getElementById('form-novo-apoio-config');
const inputEditApoioIdx = document.getElementById('input-edit-apoio-idx');
const inputNovoApoioNome = document.getElementById('input-novo-apoio-nome');
const selectNovoApoioIcone = document.getElementById('select-novo-apoio-icone');
const selectNovoApoioCor = document.getElementById('select-novo-apoio-cor');
const selectNovoApoioTipo = document.getElementById('select-novo-apoio-tipo');
const containerApoioLabelQtd = document.getElementById('container-apoio-label-qtd');
const inputNovoApoioLabelQtd = document.getElementById('input-novo-apoio-label-qtd');
const containerApoioOpcoesCustom = document.getElementById('container-apoio-opcoes-custom');
const labelApoioOpcoesCustom = document.getElementById('label-apoio-opcoes-custom');
const inputNovoApoioOpcoes = document.getElementById('input-novo-apoio-opcoes');
const btnCancelarEditApoio = document.getElementById('btn-cancelar-edit-apoio');
const btnSubmitApoioConfig = document.getElementById('btn-submit-apoio-config');
const configListaApoios = document.getElementById('config-lista-apoios');
const configTotalApoios = document.getElementById('config-total-apoios');
const inputConfigNomeOrg = document.getElementById('input-config-nome-org');
const btnSalvarNomeOrg = document.getElementById('btn-salvar-nome-org');
const adminOrgFooter = document.getElementById('admin-org-footer');

// Inicialização segura para Módulos ES6
function inicializarAdmin() {
  atualizarIdentidadeOrganizacaoAdmin();
  renderizarChipsApoio();
  renderizarArvoreSegmentos();
  configurarEventosAuth();
  configurarEventosAdmin();
  configurarEventosLocais();
  configurarEventosVincularSalas();
  configurarEventosDetalhesAdmin();
  configurarEventosPermissoes();
  configurarEventosConfigSistema();
  configurarEventosRelatorio();
  verificarEstadoAuth();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', inicializarAdmin);
} else {
  inicializarAdmin();
}

/* ==========================================================================
   GESTÃO DE LOCAIS / ESPAÇOS
   ========================================================================== */

function carregarLocais() {
  if (isFirebaseConfigured() && db) {
    try {
      if (unsubscribeLocais) unsubscribeLocais();
      const q = query(collection(db, 'locais'), orderBy('nome', 'asc'));
      unsubscribeLocais = onSnapshot(q, (snapshot) => {
        locaisCadastrados = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));
        atualizarSelectLocais();
        renderizarListaLocaisModal();
      }, (error) => {
        console.warn("Aviso ao carregar locais do Firestore:", error);
        usarLocaisArmazenados();
      });
    } catch (err) {
      console.warn("Erro ao iniciar escuta de locais:", err);
      usarLocaisArmazenados();
    }
  } else {
    usarLocaisArmazenados();
  }
}

function usarLocaisArmazenados() {
  const salvo = localStorage.getItem('eventmanagement_locais');
  if (salvo) {
    try {
      locaisCadastrados = JSON.parse(salvo);
    } catch (e) {
      locaisCadastrados = [];
    }
  } else {
    locaisCadastrados = [];
  }
  atualizarSelectLocais();
  renderizarListaLocaisModal();
}

function salvarLocaisLocalStorage() {
  localStorage.setItem('eventmanagement_locais', JSON.stringify(locaisCadastrados));
}

function atualizarContadorLocaisEvento() {
  if (!contadorLocaisSelecionados) return;
  const total = locaisSelecionadosEvento.size + (localOutroSelecionado ? 1 : 0);
  contadorLocaisSelecionados.textContent = `${total} ${total === 1 ? 'selecionado' : 'selecionados'}`;
}

function atualizarSelectLocais(valoresSelecionados = null) {
  if (valoresSelecionados !== null) {
    locaisSelecionadosEvento.clear();
    localOutroSelecionado = false;
    let valoresOutros = [];

    const listaEntrada = Array.isArray(valoresSelecionados)
      ? valoresSelecionados
      : (typeof valoresSelecionados === 'string' && valoresSelecionados.trim() ? [valoresSelecionados.trim()] : []);

    listaEntrada.forEach(val => {
      const nomeLimpo = String(val || '').trim();
      if (!nomeLimpo) return;
      if (nomeLimpo === '__OUTROS__') {
        localOutroSelecionado = true;
      } else {
        const matchLocal = locaisCadastrados.find(l => l.nome.trim().toLowerCase() === nomeLimpo.toLowerCase());
        if (matchLocal) {
          locaisSelecionadosEvento.add(matchLocal.nome);
        } else {
          localOutroSelecionado = true;
          valoresOutros.push(nomeLimpo);
        }
      }
    });

    if (containerLocalOutro) {
      containerLocalOutro.style.display = localOutroSelecionado ? 'block' : 'none';
    }
    if (campoLocalOutro) {
      campoLocalOutro.value = valoresOutros.join(', ');
    }
  } else {
    // Mantém locais selecionados que ainda existem na lista cadastrada
    const nomesValidos = new Set(locaisCadastrados.map(l => l.nome));
    Array.from(locaisSelecionadosEvento).forEach(nomeSel => {
      if (!nomesValidos.has(nomeSel)) {
        locaisSelecionadosEvento.delete(nomeSel);
      }
    });
  }

  // Atualiza select oculto para compatibilidade
  if (campoLocal) {
    campoLocal.innerHTML = '<option value="">Selecione um local...</option>';
    locaisCadastrados.forEach(loc => {
      const opt = document.createElement('option');
      opt.value = loc.nome;
      opt.textContent = loc.nome;
      campoLocal.appendChild(opt);
    });
    const optOutros = document.createElement('option');
    optOutros.value = '__OUTROS__';
    optOutros.textContent = '📝 Outros (Local Externo / Personalizado)...';
    campoLocal.appendChild(optOutros);
  }

  // Renderiza chips de múltipla seleção de locais
  if (chipsLocaisEventoContainer) {
    chipsLocaisEventoContainer.innerHTML = '';

    locaisCadastrados.forEach(loc => {
      const chip = document.createElement('div');
      const estaSelecionado = locaisSelecionadosEvento.has(loc.nome);
      chip.className = `chip-option chip-local-option ${estaSelecionado ? 'selected' : ''}`;
      chip.dataset.localNome = loc.nome;
      chip.innerHTML = `<i class="fa-solid ${estaSelecionado ? 'fa-circle-check' : 'fa-circle-plus'}"></i> ${loc.nome}`;

      chip.addEventListener('click', () => {
        if (locaisSelecionadosEvento.has(loc.nome)) {
          locaisSelecionadosEvento.delete(loc.nome);
          chip.classList.remove('selected');
          chip.querySelector('i').className = 'fa-solid fa-circle-plus';
        } else {
          locaisSelecionadosEvento.add(loc.nome);
          chip.classList.add('selected');
          chip.querySelector('i').className = 'fa-solid fa-circle-check';
        }
        atualizarContadorLocaisEvento();
        validarConflitoEmTempoReal();
      });

      chipsLocaisEventoContainer.appendChild(chip);
    });

    // Chip para Outros (Local Externo / Personalizado)
    const chipOutros = document.createElement('div');
    chipOutros.className = `chip-option chip-local-option ${localOutroSelecionado ? 'selected' : ''}`;
    chipOutros.dataset.localNome = '__OUTROS__';
    chipOutros.innerHTML = `<i class="fa-solid ${localOutroSelecionado ? 'fa-circle-check' : 'fa-pen-to-square'}"></i> Outros (Local Externo / Personalizado)`;

    chipOutros.addEventListener('click', () => {
      localOutroSelecionado = !localOutroSelecionado;
      chipOutros.classList.toggle('selected', localOutroSelecionado);
      chipOutros.querySelector('i').className = `fa-solid ${localOutroSelecionado ? 'fa-circle-check' : 'fa-pen-to-square'}`;
      if (containerLocalOutro) {
        containerLocalOutro.style.display = localOutroSelecionado ? 'block' : 'none';
      }
      if (localOutroSelecionado && campoLocalOutro) {
        campoLocalOutro.focus();
      } else if (!localOutroSelecionado && campoLocalOutro) {
        campoLocalOutro.value = '';
      }
      atualizarContadorLocaisEvento();
      validarConflitoEmTempoReal();
    });

    chipsLocaisEventoContainer.appendChild(chipOutros);
  }

  atualizarContadorLocaisEvento();
  preencherSelectLocaisReserva();
}

function renderizarListaLocaisModal() {
  if (!listaLocaisContainer) return;
  listaLocaisContainer.innerHTML = '';
  if (totalLocaisBadge) totalLocaisBadge.textContent = locaisCadastrados.length;

  if (locaisCadastrados.length === 0) {
    listaLocaisContainer.innerHTML = `
      <div style="padding: 1.5rem; text-align: center; color: var(--text-muted); font-size: 0.85rem; display: flex; flex-direction: column; align-items: center; gap: 0.75rem;">
        <div><i class="fa-solid fa-building-circle-xmark" style="font-size: 2rem; color: #CBD5E1;"></i></div>
        <div>Nenhum local cadastrado no momento.</div>
        <button type="button" id="btn-importar-padroes" class="btn-secondary" style="font-size: 0.8rem; padding: 0.4rem 0.8rem;">
          <i class="fa-solid fa-cloud-arrow-down"></i> Importar Sugestões de Locais
        </button>
      </div>
    `;

    const btnImportar = listaLocaisContainer.querySelector('#btn-importar-padroes');
    if (btnImportar) {
      btnImportar.addEventListener('click', importarLocaisPadrao);
    }
    return;
  }

  locaisCadastrados.forEach(loc => {
    const item = document.createElement('div');
    item.className = 'local-item-row';
    item.style.cssText = 'display: flex; justify-content: space-between; align-items: center; padding: 0.75rem 1rem; background: #FFFFFF; border: 1px solid var(--border-subtle); border-radius: var(--radius-sm); gap: 0.75rem;';

    const vinculadas = Array.isArray(loc.salasVinculadas) ? loc.salasVinculadas : [];
    const totalVinc = vinculadas.length;

    let vinculadasHtml = '';
    if (totalVinc > 0) {
      vinculadasHtml = `
        <div style="display: flex; align-items: center; gap: 0.35rem; flex-wrap: wrap; margin-top: 0.25rem;">
          <span style="font-size: 0.72rem; color: #2563EB; font-weight: 700; display: inline-flex; align-items: center; gap: 0.25rem;">
            <i class="fa-solid fa-link" style="font-size: 0.68rem;"></i> Vinculada com:
          </span>
          ${vinculadas.map(v => `<span class="tag-linked-room">${v}</span>`).join(' ')}
        </div>
      `;
    } else {
      vinculadasHtml = `
        <div style="font-size: 0.72rem; color: var(--text-muted); font-style: italic; margin-top: 0.15rem;">
          <i class="fa-solid fa-link-slash"></i> Espaço individual (sem salas vinculadas)
        </div>
      `;
    }

    item.innerHTML = `
      <div style="display: flex; flex-direction: column; gap: 0.15rem; flex: 1; min-width: 0;">
        <span style="font-weight: 700; font-size: 0.95rem; color: var(--text-primary); display: flex; align-items: center; gap: 0.5rem;">
          <i class="fa-solid fa-location-dot" style="color: var(--brand-primary-light);"></i>
          <span class="local-nome-txt">${loc.nome}</span>
        </span>
        ${vinculadasHtml}
      </div>
      <div style="display: flex; align-items: center; gap: 0.4rem; flex-shrink: 0;">
        <button type="button" class="btn-vincular-local btn-vincular-sala" title="Linkar salas que compartilham o mesmo espaço físico" style="padding: 0.35rem 0.65rem; font-size: 0.8rem;">
          <i class="fa-solid fa-link"></i>
          <span>Vincular ${totalVinc > 0 ? `(${totalVinc})` : ''}</span>
        </button>
        <button type="button" class="btn-editar-local" style="color: var(--brand-primary-light); padding: 0.35rem 0.55rem; border-radius: var(--radius-sm); font-size: 0.85rem;" title="Renomear local">
          <i class="fa-solid fa-pen"></i>
        </button>
        <button type="button" class="btn-excluir-local" style="color: #EF4444; padding: 0.35rem 0.55rem; border-radius: var(--radius-sm); font-size: 0.85rem;" title="Excluir local">
          <i class="fa-solid fa-trash-can"></i>
        </button>
      </div>
    `;

    item.querySelector('.btn-vincular-local').addEventListener('click', () => {
      abrirModalVincularSalas(loc);
    });

    item.querySelector('.btn-editar-local').addEventListener('click', () => {
      editarLocal(loc);
    });

    item.querySelector('.btn-excluir-local').addEventListener('click', () => {
      excluirLocal(loc);
    });

    listaLocaisContainer.appendChild(item);
  });
}

async function importarLocaisPadrao() {
  for (const nome of LOCAIS_PADRAO) {
    if (!locaisCadastrados.some(l => l.nome.toLowerCase() === nome.toLowerCase())) {
      await salvarNovoLocal(nome, false);
    }
  }
  mostrarToast('Locais sugeridos importados com sucesso!', 'success');
}

async function salvarNovoLocal(nome, mostrarAlerta = true) {
  nome = nome.trim();
  if (!nome) return;

  if (locaisCadastrados.some(l => l.nome.toLowerCase() === nome.toLowerCase())) {
    if (mostrarAlerta) mostrarToast(`O local "${nome}" já está cadastrado!`, 'warning');
    return;
  }

  if (isFirebaseConfigured() && db && usuarioAtual) {
    try {
      await addDoc(collection(db, 'locais'), {
        nome,
        salasVinculadas: [],
        criadoEm: new Date().toISOString()
      });
      if (mostrarAlerta) mostrarToast(`Local "${nome}" cadastrado com sucesso!`, 'success');
    } catch (err) {
      console.error("Erro ao salvar local no Firestore:", err);
      if (mostrarAlerta) mostrarToast('Erro ao salvar local no banco de dados.', 'error');
    }
  } else {
    const novo = { id: `local-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`, nome, salasVinculadas: [] };
    locaisCadastrados.push(novo);
    locaisCadastrados.sort((a, b) => a.nome.localeCompare(b.nome));
    salvarLocaisLocalStorage();
    atualizarSelectLocais(nome);
    renderizarListaLocaisModal();
    if (mostrarAlerta) mostrarToast(`Local "${nome}" salvo localmente!`, 'success');
  }

  if (inputNomeLocal) {
    inputNomeLocal.value = '';
    inputNomeLocal.focus();
  }
}

async function editarLocal(loc) {
  const novoNome = prompt(`Editar nome do local "${loc.nome}":`, loc.nome);
  if (novoNome === null) return;
  const nomeLimpo = novoNome.trim();
  if (!nomeLimpo || nomeLimpo === loc.nome) return;

  if (locaisCadastrados.some(l => l.id !== loc.id && l.nome.toLowerCase() === nomeLimpo.toLowerCase())) {
    mostrarToast(`Já existe um local com o nome "${nomeLimpo}".`, 'warning');
    return;
  }

  const nomeAntigo = loc.nome;

  try {
    if (isFirebaseConfigured() && db && usuarioAtual && loc.id && !loc.id.startsWith('local-')) {
      const batch = writeBatch(db);
      const refLocal = doc(db, 'locais', loc.id);
      batch.update(refLocal, {
        nome: nomeLimpo,
        atualizadoEm: new Date().toISOString()
      });

      // Atualiza salasVinculadas dos outros que apontavam para este nome
      locaisCadastrados.forEach(outro => {
        if (outro.id !== loc.id && Array.isArray(outro.salasVinculadas) && outro.salasVinculadas.includes(nomeAntigo)) {
          const novasVinc = outro.salasVinculadas.map(v => v === nomeAntigo ? nomeLimpo : v);
          outro.salasVinculadas = novasVinc;
          if (outro.id && !outro.id.startsWith('local-')) {
            batch.update(doc(db, 'locais', outro.id), { salasVinculadas: novasVinc });
          }
        }
      });

      await batch.commit();
      mostrarToast(`Local atualizado para "${nomeLimpo}"!`, 'success');
    } else {
      loc.nome = nomeLimpo;
      locaisCadastrados.forEach(outro => {
        if (outro.id !== loc.id && Array.isArray(outro.salasVinculadas) && outro.salasVinculadas.includes(nomeAntigo)) {
          outro.salasVinculadas = outro.salasVinculadas.map(v => v === nomeAntigo ? nomeLimpo : v);
        }
      });
      locaisCadastrados.sort((a, b) => a.nome.localeCompare(b.nome));
      salvarLocaisLocalStorage();
      atualizarSelectLocais(nomeLimpo);
      renderizarListaLocaisModal();
      mostrarToast(`Local atualizado para "${nomeLimpo}"!`, 'success');
    }
  } catch (err) {
    console.error("Erro ao editar local:", err);
    mostrarToast('Erro ao atualizar local.', 'error');
  }
}

async function excluirLocal(loc) {
  if (!confirm(`Tem certeza que deseja excluir o local "${loc.nome}"?`)) return;

  const nomeExcluido = loc.nome;

  try {
    if (isFirebaseConfigured() && db && usuarioAtual && loc.id && !loc.id.startsWith('local-')) {
      const batch = writeBatch(db);
      batch.delete(doc(db, 'locais', loc.id));

      // Remove referência nas salas vinculadas dos outros
      locaisCadastrados.forEach(outro => {
        if (outro.id !== loc.id && Array.isArray(outro.salasVinculadas) && outro.salasVinculadas.includes(nomeExcluido)) {
          const novasVinc = outro.salasVinculadas.filter(v => v !== nomeExcluido);
          outro.salasVinculadas = novasVinc;
          if (outro.id && !outro.id.startsWith('local-')) {
            batch.update(doc(db, 'locais', outro.id), { salasVinculadas: novasVinc });
          }
        }
      });

      await batch.commit();
      mostrarToast(`Local "${loc.nome}" excluído com sucesso!`, 'info');
    } else {
      locaisCadastrados = locaisCadastrados.filter(l => l.id !== loc.id && l.nome !== loc.nome);
      locaisCadastrados.forEach(outro => {
        if (Array.isArray(outro.salasVinculadas) && outro.salasVinculadas.includes(nomeExcluido)) {
          outro.salasVinculadas = outro.salasVinculadas.filter(v => v !== nomeExcluido);
        }
      });
      salvarLocaisLocalStorage();
      atualizarSelectLocais();
      renderizarListaLocaisModal();
      mostrarToast(`Local "${loc.nome}" removido.`, 'info');
    }
  } catch (err) {
    console.error("Erro ao excluir local:", err);
    mostrarToast('Erro ao remover local.', 'error');
  }
}

/* ==========================================================================
   VINCULAR / LINKAR SALAS COMPARTILHADAS (SUBDIVISÕES / DIVISÓRIAS)
   ========================================================================== */

function abrirModalVincularSalas(loc) {
  if (!loc || !modalVincularSalas) return;
  salaSelecionadaParaVincular = loc;
  
  if (txtNomeSalaVincular) txtNomeSalaVincular.textContent = loc.nome;

  const vinculadasAtuais = Array.isArray(loc.salasVinculadas) 
    ? loc.salasVinculadas.map(v => v.trim().toLowerCase()) 
    : [];

  const outrasSalas = locaisCadastrados.filter(l => l.nome.trim().toLowerCase() !== loc.nome.trim().toLowerCase());

  listaCheckboxesVincular.innerHTML = '';

  if (outrasSalas.length === 0) {
    listaCheckboxesVincular.innerHTML = `
      <div style="padding: 1.5rem; text-align: center; color: var(--text-muted); font-size: 0.85rem;">
        <i class="fa-solid fa-circle-exclamation" style="font-size: 1.5rem; color: #CBD5E1; margin-bottom: 0.5rem; display: block;"></i>
        Não há outras salas cadastradas para vincular. Cadastre primeiro as outras salas no menu de locais.
      </div>
    `;
    if (badgeTotalVinculadas) badgeTotalVinculadas.textContent = '0 disponíveis';
  } else {
    let contagemMarcadas = 0;

    outrasSalas.forEach(outra => {
      const estaMarcada = vinculadasAtuais.includes(outra.nome.trim().toLowerCase());
      if (estaMarcada) contagemMarcadas++;

      const label = document.createElement('label');
      label.className = 'checkbox-vincular-row';
      label.style.cssText = `display: flex; align-items: center; justify-content: space-between; padding: 0.6rem 0.85rem; background: ${estaMarcada ? '#EFF6FF' : '#FFFFFF'}; border: 1px solid ${estaMarcada ? '#BFDBFE' : 'var(--border-subtle)'}; border-radius: var(--radius-sm); cursor: pointer; transition: all 0.2s ease;`;

      label.innerHTML = `
        <div style="display: flex; align-items: center; gap: 0.65rem;">
          <input type="checkbox" class="chk-sala-vincular" value="${outra.nome}" ${estaMarcada ? 'checked' : ''} style="width: 17px; height: 17px; accent-color: var(--brand-primary); cursor: pointer;">
          <span style="font-weight: 600; font-size: 0.9rem; color: var(--text-primary); display: flex; align-items: center; gap: 0.4rem;">
            <i class="fa-solid fa-location-dot" style="color: var(--brand-primary-light); font-size: 0.85rem;"></i>
            ${outra.nome}
          </span>
        </div>
        <span class="status-tag-vinc" style="font-size: 0.72rem; font-weight: 700; color: ${estaMarcada ? '#1D4ED8' : 'var(--text-muted)'};">
          ${estaMarcada ? '<i class="fa-solid fa-link"></i> Vinculada' : 'Não vinculada'}
        </span>
      `;

      const chk = label.querySelector('.chk-sala-vincular');
      chk.addEventListener('change', () => {
        const marcada = chk.checked;
        label.style.background = marcada ? '#EFF6FF' : '#FFFFFF';
        label.style.borderColor = marcada ? '#BFDBFE' : 'var(--border-subtle)';
        const statusSpan = label.querySelector('.status-tag-vinc');
        if (statusSpan) {
          statusSpan.style.color = marcada ? '#1D4ED8' : 'var(--text-muted)';
          statusSpan.innerHTML = marcada ? '<i class="fa-solid fa-link"></i> Vinculada' : 'Não vinculada';
        }
        atualizarContadorCheckboxesVincular();
      });

      listaCheckboxesVincular.appendChild(label);
    });

    if (badgeTotalVinculadas) {
      badgeTotalVinculadas.textContent = `${contagemMarcadas} selecionada(s)`;
    }
  }

  modalVincularSalas.classList.add('active');
}

function atualizarContadorCheckboxesVincular() {
  if (!listaCheckboxesVincular || !badgeTotalVinculadas) return;
  const marcadas = listaCheckboxesVincular.querySelectorAll('.chk-sala-vincular:checked').length;
  badgeTotalVinculadas.textContent = `${marcadas} selecionada(s)`;
}

function fecharModalVincularSalas() {
  if (modalVincularSalas) modalVincularSalas.classList.remove('active');
  salaSelecionadaParaVincular = null;
}

async function salvarVinculosSalas() {
  if (!salaSelecionadaParaVincular) return;
  const loc = salaSelecionadaParaVincular;
  const nomeSalaAtual = loc.nome;

  const checkboxes = Array.from(listaCheckboxesVincular.querySelectorAll('.chk-sala-vincular:checked'));
  const novasVinculadas = checkboxes.map(c => c.value.trim());

  btnSalvarVinculos.disabled = true;
  btnSalvarVinculos.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Salvando...';

  try {
    if (isFirebaseConfigured() && db && usuarioAtual) {
      const batch = writeBatch(db);

      // 1. Atualizar a própria sala
      const refAtual = doc(db, 'locais', loc.id);
      batch.update(refAtual, {
        salasVinculadas: novasVinculadas,
        atualizadoEm: new Date().toISOString()
      });

      // 2. Sincronizar reciprocamente com as outras salas
      locaisCadastrados.forEach(outro => {
        if (outro.id === loc.id || outro.nome.toLowerCase() === loc.nome.toLowerCase()) return;
        const outroVinculadas = Array.isArray(outro.salasVinculadas) ? [...outro.salasVinculadas] : [];
        const deveConterAtual = novasVinculadas.some(v => v.toLowerCase() === outro.nome.toLowerCase());

        let alterou = false;
        if (deveConterAtual) {
          if (!outroVinculadas.some(v => v.toLowerCase() === nomeSalaAtual.toLowerCase())) {
            outroVinculadas.push(nomeSalaAtual);
            alterou = true;
          }
        } else {
          const index = outroVinculadas.findIndex(v => v.toLowerCase() === nomeSalaAtual.toLowerCase());
          if (index !== -1) {
            outroVinculadas.splice(index, 1);
            alterou = true;
          }
        }

        if (alterou && outro.id && !outro.id.startsWith('local-')) {
          const refOutro = doc(db, 'locais', outro.id);
          batch.update(refOutro, {
            salasVinculadas: outroVinculadas,
            atualizadoEm: new Date().toISOString()
          });
        }
      });

      await batch.commit();
      mostrarToast(`Vínculos da sala "${nomeSalaAtual}" salvos com sucesso!`, 'success');
    } else {
      // Fallback local
      loc.salasVinculadas = novasVinculadas;
      locaisCadastrados.forEach(outro => {
        if (outro.id === loc.id || outro.nome.toLowerCase() === loc.nome.toLowerCase()) return;
        const outroVinculadas = Array.isArray(outro.salasVinculadas) ? [...outro.salasVinculadas] : [];
        const deveConterAtual = novasVinculadas.some(v => v.toLowerCase() === outro.nome.toLowerCase());

        if (deveConterAtual) {
          if (!outroVinculadas.some(v => v.toLowerCase() === nomeSalaAtual.toLowerCase())) {
            outroVinculadas.push(nomeSalaAtual);
          }
        } else {
          const index = outroVinculadas.findIndex(v => v.toLowerCase() === nomeSalaAtual.toLowerCase());
          if (index !== -1) {
            outroVinculadas.splice(index, 1);
          }
        }
        outro.salasVinculadas = outroVinculadas;
      });

      salvarLocaisLocalStorage();
      renderizarListaLocaisModal();
      mostrarToast(`Vínculos da sala "${nomeSalaAtual}" salvos localmente!`, 'success');
    }

    fecharModalVincularSalas();
    renderizarListaLocaisModal();
  } catch (err) {
    console.error("Erro ao salvar vínculos das salas:", err);
    mostrarToast('Falha ao salvar vínculos no banco de dados.', 'error');
  } finally {
    btnSalvarVinculos.disabled = false;
    btnSalvarVinculos.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Salvar Vínculos';
  }
}

function configurarEventosVincularSalas() {
  if (btnFecharVincularSalas) {
    btnFecharVincularSalas.addEventListener('click', fecharModalVincularSalas);
  }
  if (btnCancelarVincular) {
    btnCancelarVincular.addEventListener('click', fecharModalVincularSalas);
  }
  if (btnSalvarVinculos) {
    btnSalvarVinculos.addEventListener('click', salvarVinculosSalas);
  }
  if (modalVincularSalas) {
    modalVincularSalas.addEventListener('click', (e) => {
      if (e.target === modalVincularSalas) fecharModalVincularSalas();
    });
  }
}

/* ==========================================================================
   MODAL DE DETALHES COMPLETOS DO EVENTO (ADMIN)
   ========================================================================== */

function abrirModalDetalhesAdmin(evento) {
  if (!evento || !modalDetalhes || !modalDetalhesCorpo) return;

  const dataExtenso = formatarDataExtenso(evento.data);
  const statusInfo = obterStatusData(evento);
  const apoios = evento.apoio || [];
  const segmentos = evento.segmento || [];
  const detalhesApoio = evento.detalhesApoio || {};
  const ehEventoInterno = isEventoInterno(evento);
  const ehCancelado = isEventoCancelado(evento);

  let apoiosSectionHtml = '';
  if (apoios.length === 0) {
    apoiosSectionHtml = '<span style="color: var(--text-muted); font-size: 0.9rem;">Nenhum apoio solicitado para este evento.</span>';
  } else {
    apoiosSectionHtml = `
      <div style="display: flex; flex-direction: column; gap: 0.75rem;">
        <div style="display: flex; flex-wrap: wrap; gap: 0.4rem;">
          ${apoios.map(ap => {
            const info = APOIOS_DISPONIVEIS.find(a => a.label === ap) || { color: 'blue', icon: 'handshake-angle' };
            return `<span class="tag tag-${info.color}"><i class="fa-solid fa-check"></i> ${ap}</span>`;
          }).join('')}
        </div>

        ${Object.keys(detalhesApoio).length > 0 ? `
          <div style="display: flex; flex-direction: column; gap: 0.5rem; margin-top: 0.25rem;">
            ${Object.entries(detalhesApoio).map(([nomeApoio, detalhes]) => {
              if (!detalhes) return '';
              const info = APOIOS_DISPONIVEIS.find(a => a.label === nomeApoio) || { color: 'blue', icon: 'handshake-angle' };
              let infoLinhas = [];
              if (detalhes.qtd) infoLinhas.push(`<strong>Quantidade:</strong> ${detalhes.qtd} pessoa(s)`);
              if (detalhes.microfones) infoLinhas.push(`<strong>Microfones:</strong> ${detalhes.microfones}`);
              const checklistItens = [];
              if (Array.isArray(detalhes.opcoesMarcadas)) checklistItens.push(...detalhes.opcoesMarcadas);
              if (detalhes.som && !checklistItens.includes('Sistema de Som')) checklistItens.push('Sistema de Som');
              if (detalhes.projecao && !checklistItens.includes('Projeção / Telão')) checklistItens.push('Projeção / Telão');
              if (detalhes.iluminacao && !checklistItens.includes('Iluminação Especial')) checklistItens.push('Iluminação Especial');
              if (detalhes.notebook && !checklistItens.includes('Notebook p/ Apresentação')) checklistItens.push('Notebook p/ Apresentação');
              if (detalhes.eletrica && !checklistItens.includes('Ponto de Energia / Tomadas')) checklistItens.push('Ponto de Energia / Tomadas');
              if (detalhes.estrutura && !checklistItens.includes('Montagem de Estrutura / Palco / Tenda')) checklistItens.push('Montagem de Estrutura / Palco / Tenda');
              if (detalhes.mesasCadeiras && !checklistItens.includes('Disposição de Mesas / Cadeiras')) checklistItens.push('Disposição de Mesas / Cadeiras');
              if (checklistItens.length > 0) infoLinhas.push(`<strong>Recursos:</strong> ${checklistItens.join(', ')}`);
              if (detalhes.itens && Object.keys(detalhes.itens).length > 0) {
                const itensTxt = Object.entries(detalhes.itens).map(([k, v]) => `${formatarNomeItemCopa(k)} (${v})`).join(', ');
                infoLinhas.push(`<strong>Itens:</strong> ${itensTxt}`);
              }
              if (detalhes.precisaAmbulancia) infoLinhas.push(`<span style="color: #BE123C; font-weight: 700;">Ambulância solicitada no local</span>`);
              if (detalhes.outros) infoLinhas.push(`<strong>Extras:</strong> ${detalhes.outros}`);
              if (detalhes.observacoes) infoLinhas.push(`<strong>Orientações:</strong> ${detalhes.observacoes}`);
              if (infoLinhas.length === 0) return '';
              return `
                <div style="background: #F8FAFC; border: 1px solid var(--border-subtle); border-left: 3px solid var(--brand-primary-light); padding: 0.65rem 0.85rem; border-radius: var(--radius-sm); font-size: 0.85rem;">
                  <div style="font-weight: 700; color: var(--text-primary); margin-bottom: 0.2rem;">
                    <i class="fa-solid fa-${info.icon}"></i> ${nomeApoio}
                  </div>
                  <div style="color: var(--text-secondary); display: flex; flex-direction: column; gap: 0.2rem;">
                    ${infoLinhas.map(l => `<div>${l}</div>`).join('')}
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        ` : ''}
      </div>
    `;
  }

  let segmentosChips = '';
  if (segmentos.includes('Todos os Segmentos')) {
    segmentosChips = `<span class="tag tag-gold" style="font-size: 0.85rem; padding: 0.4rem 0.8rem;"><i class="fa-solid fa-star"></i> Todos os Segmentos</span>`;
  } else {
    segmentosChips = segmentos.map(seg => {
      const cor = obterCorSegmento(seg);
      return `<span class="tag tag-${cor}">${seg}</span>`;
    }).join('') || '<span style="color: var(--text-muted);">Nenhum segmento informado.</span>';
  }

  const cancelamentoBoxHtml = ehCancelado ? `
    <div style="background: #FEF2F2; border: 1.5px solid #F87171; border-left: 5px solid #DC2626; border-radius: var(--radius-md); padding: 1rem 1.25rem; display: flex; flex-direction: column; gap: 0.5rem; margin-bottom: 1rem;">
      <div style="display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; flex-wrap: wrap;">
        <div style="display: flex; align-items: center; gap: 0.5rem; color: #991B1B; font-weight: 800; font-size: 1rem;">
          <i class="fa-solid fa-circle-xmark" style="color: #DC2626; font-size: 1.25rem;"></i>
          <span>Evento Cancelado / Excluído</span>
        </div>
        ${evento.excluidoEm ? `
          <span style="font-size: 0.78rem; color: #7F1D1D; font-weight: 600;">
            <i class="fa-regular fa-clock"></i> ${formatarDataHoraPtBr(evento.excluidoEm)}
          </span>
        ` : ''}
      </div>

      <div style="margin-top: 0.25rem;">
        <span style="font-size: 0.74rem; font-weight: 700; text-transform: uppercase; color: #991B1B; display: block; margin-bottom: 0.25rem;">
          Motivo da Exclusão / Cancelamento:
        </span>
        <div style="background: #FFFFFF; border: 1px solid #FECACA; border-radius: var(--radius-sm); padding: 0.65rem 0.85rem; color: #7F1D1D; font-weight: 600; font-size: 0.92rem; line-height: 1.4;">
          "${evento.motivoExclusao || 'Motivo não informado no momento do cancelamento'}"
        </div>
      </div>

      <div style="display: flex; gap: 1.5rem; flex-wrap: wrap; margin-top: 0.25rem; font-size: 0.82rem; color: #991B1B;">
        <div>
          <strong>Excluído por:</strong> <span style="font-weight: 700; color: #7F1D1D;">${evento.excluidoPor || extrairNomeSobrenomeEmail(evento.excluidoEmail || '')}</span>
        </div>
        ${evento.excluidoEmail ? `
          <div>
            <strong>E-mail:</strong> <span style="color: #7F1D1D;">${evento.excluidoEmail}</span>
          </div>
        ` : ''}
      </div>
    </div>
  ` : '';

  modalDetalhesCorpo.innerHTML = `
    ${cancelamentoBoxHtml}
    <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 1rem; border-bottom: 1px solid var(--border-subtle); padding-bottom: 1rem;">
      <div>
        <div style="display: flex; gap: 0.5rem; align-items: center; flex-wrap: wrap; margin-bottom: 0.5rem;">
          <span class="status-pill ${statusInfo.class}">${statusInfo.icone ? `<i class="${statusInfo.icone}"></i> ` : ''}${statusInfo.texto}</span>
          ${ehEventoInterno 
            ? '<span class="tag tag-indigo" style="font-size: 0.75rem; font-weight: 700;"><i class="fa-solid fa-lock"></i> Evento Interno</span>' 
            : '<span class="tag tag-emerald" style="font-size: 0.75rem; font-weight: 700;"><i class="fa-solid fa-globe"></i> Evento Público</span>'}
          ${evento.periodoRepeticao ? `<span class="tag tag-teal" style="font-size: 0.75rem; font-weight: 700;"><i class="fa-solid fa-repeat"></i> Dia ${evento.periodoRepeticao.diaAtual} de ${evento.periodoRepeticao.totalDias} (${formatarDataBadge(evento.periodoRepeticao.dataInicio).dia}/${formatarDataBadge(evento.periodoRepeticao.dataInicio).mes} a ${formatarDataBadge(evento.periodoRepeticao.dataFim).dia}/${formatarDataBadge(evento.periodoRepeticao.dataFim).mes})</span>` : ''}
        </div>
        <h2 style="font-size: 1.4rem; font-weight: 800; color: var(--text-primary); line-height: 1.2;">${evento.assunto}</h2>
      </div>
    </div>

    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 0.85rem; background: #F8FAFC; padding: 1rem; border-radius: var(--radius-md); border: 1px solid var(--border-subtle); margin-top: 1rem;">
      <div>
        <span style="font-size: 0.72rem; font-weight: 700; color: var(--text-muted); text-transform: uppercase;">Data:</span>
        <p style="font-weight: 700; color: var(--text-primary); margin-top: 0.15rem; font-size: 0.9rem;">
          <i class="fa-regular fa-calendar" style="color: var(--brand-primary-light);"></i> ${dataExtenso}
        </p>
      </div>
      <div>
        <span style="font-size: 0.72rem; font-weight: 700; color: var(--text-muted); text-transform: uppercase;">Horário:</span>
        <p style="font-weight: 700; color: var(--text-primary); margin-top: 0.15rem; font-size: 0.9rem;">
          <i class="fa-regular fa-clock" style="color: var(--brand-primary-light);"></i> ${evento.horario || evento.horaInicio || 'A definir'}
        </p>
      </div>
      <div>
        <span style="font-size: 0.72rem; font-weight: 700; color: var(--text-muted); text-transform: uppercase;">Local / Espaço:</span>
        <p style="font-weight: 700; color: var(--text-primary); margin-top: 0.15rem; font-size: 0.9rem;">
          <i class="fa-solid fa-location-dot" style="color: var(--brand-primary-light);"></i> ${evento.local || 'A definir'}
        </p>
      </div>
      <div>
        <span style="font-size: 0.72rem; font-weight: 700; color: var(--text-muted); text-transform: uppercase;">Público Esperado:</span>
        <p style="font-weight: 700; color: var(--text-primary); margin-top: 0.15rem; font-size: 0.9rem;">
          <i class="fa-solid fa-users" style="color: var(--brand-primary-light);"></i> ${evento.publicoEsperado ? `${evento.publicoEsperado} pessoas` : 'Não informado'}
        </p>
      </div>
      <div>
        <span style="font-size: 0.72rem; font-weight: 700; color: var(--text-muted); text-transform: uppercase;">Aberto por:</span>
        <p style="font-weight: 700; color: var(--text-primary); margin-top: 0.15rem; font-size: 0.9rem;">
          <i class="fa-solid fa-user-pen" style="color: var(--brand-primary-light);"></i> ${evento.abertoPor || 'Não informado'}
        </p>
      </div>
      <div>
        <span style="font-size: 0.72rem; font-weight: 700; color: var(--text-muted); text-transform: uppercase;">Responsável:</span>
        <p style="font-weight: 700; color: var(--text-primary); margin-top: 0.15rem; font-size: 0.9rem;">
          <i class="fa-solid fa-user-tie" style="color: var(--brand-primary-light);"></i> ${evento.responsavel || 'Não informado'}
        </p>
      </div>
    </div>

    ${ehEventoInterno ? `
      <div style="background: #EEF2FF; border: 1px solid #C7D2FE; border-radius: var(--radius-md); padding: 0.85rem 1rem; margin-top: 1rem;">
        <div style="display: flex; align-items: center; gap: 0.5rem; color: #3730A3; font-weight: 700; font-size: 0.88rem; margin-bottom: 0.2rem;">
          <i class="fa-solid fa-lock"></i> Evento Interno (Visível somente no Painel Administrativo)
        </div>
        <p style="font-size: 0.82rem; color: #4338CA; line-height: 1.4; margin: 0;">
          Este evento/reserva bloqueia o espaço <strong>"${evento.local}"</strong> no horário agendado e aparece somente para administradores.
        </p>
      </div>
    ` : ''}

    <div style="margin-top: 1rem;">
      <h4 style="font-size: 0.85rem; font-weight: 700; color: var(--text-secondary); text-transform: uppercase; margin-bottom: 0.5rem;">
        <i class="fa-solid fa-users"></i> Segmentos e Turmas:
      </h4>
      <div style="display: flex; flex-wrap: wrap; gap: 0.4rem;">
        ${segmentosChips}
      </div>
    </div>

    <div style="margin-top: 1rem;">
      <h4 style="font-size: 0.85rem; font-weight: 700; color: var(--text-secondary); text-transform: uppercase; margin-bottom: 0.5rem;">
        <i class="fa-solid fa-handshake-angle"></i> Áreas de apoio necessárias:
      </h4>
      ${apoiosSectionHtml}
    </div>

    ${evento.observacoes ? `
      <div style="margin-top: 1rem;">
        <h4 style="font-size: 0.85rem; font-weight: 700; color: var(--text-secondary); text-transform: uppercase; margin-bottom: 0.4rem;">
          <i class="fa-solid fa-note-sticky"></i> Informações Adicionais:
        </h4>
        <div style="background: #FFFBEB; border: 1px solid #FDE68A; color: #92400E; padding: 0.85rem 1rem; border-radius: var(--radius-md); font-size: 0.9rem;">
          ${evento.observacoes}
        </div>
      </div>
    ` : ''}
  `;

  modalDetalhes.classList.add('active');
  document.body.style.overflow = 'hidden';
}

function fecharModalDetalhesAdmin() {
  if (modalDetalhes) modalDetalhes.classList.remove('active');
  document.body.style.overflow = '';
}

function configurarEventosDetalhesAdmin() {
  if (btnFecharDetalhes) {
    btnFecharDetalhes.addEventListener('click', fecharModalDetalhesAdmin);
  }
  if (btnFecharDetalhesFooter) {
    btnFecharDetalhesFooter.addEventListener('click', fecharModalDetalhesAdmin);
  }
  if (modalDetalhes) {
    modalDetalhes.addEventListener('click', (e) => {
      if (e.target === modalDetalhes) fecharModalDetalhesAdmin();
    });
  }
}

function configurarEventosLocais() {
  if (btnGerenciarLocais) {
    btnGerenciarLocais.addEventListener('click', () => {
      modalGerenciarLocais.classList.add('active');
      document.body.style.overflow = 'hidden';
      inputNomeLocal.focus();
    });
  }

  if (btnAtalhoNovoLocal) {
    btnAtalhoNovoLocal.addEventListener('click', () => {
      modalGerenciarLocais.classList.add('active');
      document.body.style.overflow = 'hidden';
      inputNomeLocal.focus();
    });
  }

  if (btnFecharLocais) {
    btnFecharLocais.addEventListener('click', () => {
      modalGerenciarLocais.classList.remove('active');
      document.body.style.overflow = '';
    });
  }

  if (btnConcluirLocais) {
    btnConcluirLocais.addEventListener('click', () => {
      modalGerenciarLocais.classList.remove('active');
      document.body.style.overflow = '';
    });
  }

  if (formNovoLocal) {
    formNovoLocal.addEventListener('submit', (e) => {
      e.preventDefault();
      salvarNovoLocal(inputNomeLocal.value);
    });
  }
}

/* ==========================================================================
   GESTÃO DE PERMISSÕES / EXCEÇÕES DA REGRA DE 5 DIAS
   ========================================================================== */

function usuarioTemPermissaoExcecao() {
  if (!usuarioAtual || !usuarioAtual.email) return false;
  const emailAtual = usuarioAtual.email.trim().toLowerCase();
  // Super Administrador tem permissão automática de exceção
  if (isSuperAdmin(emailAtual)) return true;
  // Verifica se o e-mail do usuário está na lista autorizada do Firestore
  return emailsIsentosPrazo.some(em => em.trim().toLowerCase() === emailAtual);
}

async function carregarPermissoes() {
  if (isFirebaseConfigured() && db && usuarioAtual) {
    try {
      if (unsubscribePermissoes) unsubscribePermissoes();
      const docRef = doc(db, 'configuracoes', 'permissoes');
      unsubscribePermissoes = onSnapshot(docRef, (docSnap) => {
        if (docSnap.exists()) {
          const data = docSnap.data();
          emailsIsentosPrazo = Array.isArray(data.emailsIsentosPrazo) ? data.emailsIsentosPrazo : [];
        } else {
          // Se o documento ainda não existir, inicializa como array vazio em memória
          // NUNCA adiciona automaticamente o usuário comum logado!
          emailsIsentosPrazo = [];
        }
        salvarPermissoesLocalStorage();
        if (isSuperAdmin(usuarioAtual?.email)) {
          renderizarListaPermissoesModal();
        }
        validarAntecedenciaApoioEmTempoReal();
      }, (err) => {
        console.warn("Aviso ao carregar permissões do Firestore:", err);
        usarPermissoesArmazenadas();
      });
    } catch (e) {
      console.warn("Erro ao iniciar escuta de permissões:", e);
      usarPermissoesArmazenadas();
    }
  } else {
    usarPermissoesArmazenadas();
  }
}

function usarPermissoesArmazenadas() {
  const salvo = localStorage.getItem('eventmanagement_permissoes');
  if (salvo) {
    try {
      emailsIsentosPrazo = JSON.parse(salvo);
    } catch (e) {
      emailsIsentosPrazo = [];
    }
  } else {
    emailsIsentosPrazo = [];
  }
  if (isSuperAdmin(usuarioAtual?.email)) {
    renderizarListaPermissoesModal();
  }
  validarAntecedenciaApoioEmTempoReal();
}

function salvarPermissoesLocalStorage() {
  localStorage.setItem('eventmanagement_permissoes', JSON.stringify(emailsIsentosPrazo));
}

async function salvarPermissoesNoFirestore(novaLista, mostrarFeedback = true) {
  // SEGURANÇA: Somente o Super Admin pode alterar permissões
  if (!usuarioAtual || !isSuperAdmin(usuarioAtual.email)) {
    console.error("Tentativa não autorizada de modificar permissões.");
    if (mostrarFeedback) mostrarToast('Acesso negado: Apenas o Super Administrador pode gerenciar exceções.', 'error');
    return;
  }

  emailsIsentosPrazo = novaLista;
  salvarPermissoesLocalStorage();
  renderizarListaPermissoesModal();
  validarAntecedenciaApoioEmTempoReal();

  if (isFirebaseConfigured() && db && usuarioAtual) {
    try {
      const docRef = doc(db, 'configuracoes', 'permissoes');
      await setDoc(docRef, {
        emailsIsentosPrazo: novaLista,
        atualizadoEm: new Date().toISOString(),
        atualizadoPor: usuarioAtual.email || 'admin'
      });
      if (mostrarFeedback) mostrarToast('Permissões de exceção atualizadas com sucesso!', 'success');
    } catch (err) {
      console.error("Erro ao salvar permissões no Firestore:", err);
      if (mostrarFeedback) mostrarToast('Permissões salvas apenas localmente (erro no banco).', 'warning');
    }
  } else {
    if (mostrarFeedback) mostrarToast('Permissões salvas localmente!', 'info');
  }
}

function renderizarListaPermissoesModal() {
  if (!listaPermissoesContainer) return;
  listaPermissoesContainer.innerHTML = '';
  if (totalPermissoesBadge) totalPermissoesBadge.textContent = emailsIsentosPrazo.length;

  if (emailsIsentosPrazo.length === 0) {
    listaPermissoesContainer.innerHTML = `
      <div style="padding: 1rem; text-align: center; color: var(--text-muted); font-size: 0.85rem;">
        Nenhum usuário com exceção cadastrada. Todos os usuários comuns devem respeitar os 5 dias.
      </div>
    `;
    return;
  }

  emailsIsentosPrazo.forEach(email => {
    const item = document.createElement('div');
    item.className = 'permissao-item-row';
    item.style.cssText = 'display: flex; justify-content: space-between; align-items: center; padding: 0.6rem 0.85rem; background: #FFFFFF; border: 1px solid var(--border-subtle); border-radius: var(--radius-sm);';

    const ehProprioUsuario = usuarioAtual && usuarioAtual.email && usuarioAtual.email.toLowerCase() === email.toLowerCase();

    item.innerHTML = `
      <span style="font-weight: 600; font-size: 0.88rem; color: var(--text-primary); display: flex; align-items: center; gap: 0.5rem; word-break: break-all;">
        <i class="fa-solid fa-user-shield" style="color: #D97706;"></i>
        <span>${email}</span>
        ${ehProprioUsuario ? '<span class="tag tag-blue" style="font-size: 0.68rem; padding: 0.1rem 0.35rem;">Você (Master)</span>' : ''}
      </span>
      <button type="button" class="btn-remover-permissao" style="color: #EF4444; background: none; border: none; padding: 0.35rem 0.55rem; border-radius: var(--radius-sm); font-size: 0.85rem; cursor: pointer;" title="Revogar exceção deste e-mail">
        <i class="fa-solid fa-trash-can"></i>
      </button>
    `;

    item.querySelector('.btn-remover-permissao').addEventListener('click', () => {
      removerPermissaoEmail(email);
    });

    listaPermissoesContainer.appendChild(item);
  });
}

async function adicionarPermissaoEmail(email) {
  if (!usuarioAtual || !isSuperAdmin(usuarioAtual.email)) {
    mostrarToast('Apenas o Super Administrador pode conceder exceções.', 'error');
    return;
  }

  email = (email || '').trim().toLowerCase();
  if (!email || !email.includes('@')) {
    mostrarToast('Por favor, informe um endereço de e-mail válido.', 'warning');
    return;
  }

  if (emailsIsentosPrazo.some(e => e.toLowerCase() === email)) {
    mostrarToast(`O e-mail "${email}" já possui permissão de exceção.`, 'info');
    return;
  }

  const novaLista = [...emailsIsentosPrazo, email].sort();
  await salvarPermissoesNoFirestore(novaLista, true);
  if (inputEmailPermissao) {
    inputEmailPermissao.value = '';
    inputEmailPermissao.focus();
  }
}

async function removerPermissaoEmail(emailParaRemover) {
  if (!usuarioAtual || !isSuperAdmin(usuarioAtual.email)) {
    mostrarToast('Apenas o Super Administrador pode revogar exceções.', 'error');
    return;
  }

  if (!confirm(`Deseja revogar a permissão de exceção do e-mail "${emailParaRemover}"?`)) {
    return;
  }

  const novaLista = emailsIsentosPrazo.filter(e => e.toLowerCase() !== emailParaRemover.toLowerCase());
  await salvarPermissoesNoFirestore(novaLista, true);
  mostrarToast(`Exceção revogada para "${emailParaRemover}".`, 'info');
}

function configurarEventosPermissoes() {
  if (btnGerenciarPermissoes) {
    btnGerenciarPermissoes.addEventListener('click', () => {
      if (!usuarioAtual || !isSuperAdmin(usuarioAtual.email)) {
        mostrarToast('Acesso negado: Apenas o Super Administrador pode acessar este recurso.', 'error');
        return;
      }
      modalGerenciarPermissoes.classList.add('active');
      document.body.style.overflow = 'hidden';
      renderizarListaPermissoesModal();
      if (inputEmailPermissao) inputEmailPermissao.focus();
    });
  }

  if (btnFecharPermissoes) {
    btnFecharPermissoes.addEventListener('click', fecharModalPermissoes);
  }

  if (btnConcluirPermissoes) {
    btnConcluirPermissoes.addEventListener('click', fecharModalPermissoes);
  }

  if (modalGerenciarPermissoes) {
    modalGerenciarPermissoes.addEventListener('click', (e) => {
      if (e.target === modalGerenciarPermissoes) fecharModalPermissoes();
    });
  }

  if (formNovaPermissao) {
    formNovaPermissao.addEventListener('submit', (e) => {
      e.preventDefault();
      if (inputEmailPermissao) {
        adicionarPermissaoEmail(inputEmailPermissao.value);
      }
    });
  }
}

function fecharModalPermissoes() {
  if (modalGerenciarPermissoes) {
    modalGerenciarPermissoes.classList.remove('active');
  }
  document.body.style.overflow = '';
}

/* ==========================================================================
   ÁREAS DE APOIO & DETALHES DINÂMICOS PERSONALIZADOS
   ========================================================================== */

function renderizarChipsApoio() {
  chipsApoioContainer.innerHTML = '';
  APOIOS_DISPONIVEIS.forEach(apoio => {
    const chip = document.createElement('div');
    chip.className = 'chip-option';
    chip.dataset.id = apoio.label;
    chip.innerHTML = `<i class="fa-solid fa-circle-plus"></i> ${apoio.label}`;
    
    chip.addEventListener('click', () => {
      if (apoiosSelecionados.has(apoio.label)) {
        apoiosSelecionados.delete(apoio.label);
        chip.classList.remove('selected');
        chip.querySelector('i').className = 'fa-solid fa-circle-plus';
        removerPainelDetalheApoio(apoio.label);
      } else {
        apoiosSelecionados.add(apoio.label);
        chip.classList.add('selected');
        chip.querySelector('i').className = 'fa-solid fa-circle-check';
        renderizarPainelDetalheApoio(apoio.label);
      }
      validarAntecedenciaApoioEmTempoReal();
    });

    chipsApoioContainer.appendChild(chip);
  });
}

function renderizarPainelDetalheApoio(apoioNome, dadosExistentes = null) {
  if (!detalhesApoiosContainer) return;

  let painel = detalhesApoiosContainer.querySelector(`[data-apoio-panel="${apoioNome}"]`);
  if (!painel) {
    painel = document.createElement('div');
    painel.className = 'detalhe-apoio-card';
    painel.dataset.apoioPanel = apoioNome;
    detalhesApoiosContainer.appendChild(painel);
  }

  const apoioInfo = APOIOS_DISPONIVEIS.find(a => a.label === apoioNome) || {
    color: 'indigo',
    icon: 'handshake-angle',
    tipoCampos: 'simples'
  };
  const tipoCampos = apoioInfo.tipoCampos || 'simples';

  let camposEspecificosHtml = '';

  if (tipoCampos === 'equipe') {
    const qtdVal = dadosExistentes?.qtd || '';
    camposEspecificosHtml = `
      <div class="form-group" style="margin-bottom: 0.5rem;">
        <label class="form-label" style="font-size: 0.8rem;">
          <i class="fa-solid fa-${apoioInfo.icon || 'users'}"></i> Quantidade de Pessoas (${apoioNome}):
        </label>
        <input type="number" min="1" class="form-input sub-qtd-equipe" placeholder="Ex: 2" value="${qtdVal}">
      </div>
    `;
  } else if (tipoCampos === 'saude') {
    const qtdVal = dadosExistentes?.qtd || '';
    const ambulanciaChk = dadosExistentes?.precisaAmbulancia ? 'checked' : '';
    camposEspecificosHtml = `
      <div style="display: flex; gap: 1rem; flex-wrap: wrap; align-items: flex-end; margin-bottom: 0.5rem;">
        <div class="form-group" style="flex: 1; min-width: 160px;">
          <label class="form-label" style="font-size: 0.8rem;">
            <i class="fa-solid fa-user-nurse"></i> Qtd. de Profissionais / Socorristas:
          </label>
          <input type="number" min="1" class="form-input sub-qtd-saude" placeholder="Ex: 1" value="${qtdVal}">
        </div>
        <div style="padding-bottom: 0.6rem;">
          <label class="sub-checkbox-label" style="font-weight: 700; color: #BE123C;">
            <input type="checkbox" class="sub-chk-ambulancia" ${ambulanciaChk}>
            <span><i class="fa-solid fa-truck-medical"></i> Necessita de Ambulância no local</span>
          </label>
        </div>
      </div>
    `;
  } else if (tipoCampos === 'itens_qtd') {
    const itensExistentes = dadosExistentes?.itens || {};
    const listaBase = Array.isArray(apoioInfo.itensConfig) && apoioInfo.itensConfig.length > 0
      ? [...apoioInfo.itensConfig]
      : ['Café', 'Chá', 'Água', 'Biscoito', 'Lanche'];

    // Garante exibição de chaves legadas eventualmente já salvas neste evento
    const normalizarChave = (str) => String(str || '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const mapaExistentesNorm = new Map();
    Object.entries(itensExistentes).forEach(([k, v]) => {
      mapaExistentesNorm.set(normalizarChave(k), { chaveOriginal: k, qtd: v });
    });

    const itensParaRender = [...listaBase];
    Object.keys(itensExistentes).forEach(k => {
      const norm = normalizarChave(k);
      if (!itensParaRender.some(item => normalizarChave(item) === norm)) {
        itensParaRender.push(formatarNomeItemCopa(k));
      }
    });

    const outrosVal = dadosExistentes?.outros || '';

    camposEspecificosHtml = `
      <div style="margin-bottom: 0.5rem;">
        <label class="form-label" style="font-size: 0.8rem; margin-bottom: 0.4rem;">
          <i class="fa-solid fa-${apoioInfo.icon || 'mug-hot'}"></i> Itens e Quantidades Necessárias:
        </label>
        <div class="copa-items-grid">
          ${itensParaRender.map(itemLabel => {
            const match = mapaExistentesNorm.get(normalizarChave(itemLabel));
            const qtdVal = match ? match.qtd : '';
            const safeAttr = itemLabel.replace(/"/g, '&quot;');
            return `
              <div class="copa-item-box">
                <label class="sub-checkbox-label">
                  <input type="checkbox" class="sub-item-chk" data-item="${safeAttr}" ${qtdVal ? 'checked' : ''}>
                  <span>${itemLabel}</span>
                </label>
                <input type="number" min="1" class="form-input sub-item-qtd" data-item="${safeAttr}" placeholder="Qtd" value="${qtdVal}">
              </div>
            `;
          }).join('')}
        </div>
        <div class="form-group" style="margin-top: 0.5rem;">
          <input type="text" class="form-input sub-itens-outros" placeholder="Outros itens extras (ex: guardanapos, copos descartáveis...)" value="${outrosVal}">
        </div>
      </div>
    `;
  } else if (tipoCampos === 'checklist') {
    const labelQtd = apoioInfo.labelQuantidade || '';
    const opcoes = Array.isArray(apoioInfo.opcoesChecklist) && apoioInfo.opcoesChecklist.length > 0
      ? apoioInfo.opcoesChecklist
      : ['Item 1', 'Item 2', 'Item 3'];

    const qtdVal = labelQtd.toLowerCase().includes('microfone')
      ? (dadosExistentes?.microfones || dadosExistentes?.qtd || '')
      : (dadosExistentes?.qtd || '');
    const outrosVal = dadosExistentes?.outros || '';

    const marcadasExistentes = new Set(Array.isArray(dadosExistentes?.opcoesMarcadas) ? dadosExistentes.opcoesMarcadas : []);
    // Compatibilidade com campos booleanos legados (Audiovisual / Manutenção)
    if (dadosExistentes?.som) marcadasExistentes.add('Sistema de Som');
    if (dadosExistentes?.projecao) marcadasExistentes.add('Projeção / Telão');
    if (dadosExistentes?.iluminacao) marcadasExistentes.add('Iluminação Especial');
    if (dadosExistentes?.notebook) marcadasExistentes.add('Notebook p/ Apresentação');
    if (dadosExistentes?.eletrica) marcadasExistentes.add('Ponto de Energia / Tomadas');
    if (dadosExistentes?.estrutura) marcadasExistentes.add('Montagem de Estrutura / Palco / Tenda');
    if (dadosExistentes?.mesasCadeiras) marcadasExistentes.add('Disposição de Mesas / Cadeiras');

    camposEspecificosHtml = `
      <div style="display: flex; flex-direction: column; gap: 0.5rem; margin-bottom: 0.5rem;">
        <div style="display: grid; grid-template-columns: ${labelQtd ? '1fr 1fr' : '1fr'}; gap: 0.5rem;">
          ${labelQtd ? `
            <div class="form-group">
              <label class="form-label" style="font-size: 0.78rem;">
                <i class="fa-solid fa-${apoioInfo.icon || 'hashtag'}"></i> ${labelQtd}:
              </label>
              <input type="number" min="0" class="form-input sub-qtd-checklist" placeholder="Ex: 2" value="${qtdVal}">
            </div>
          ` : ''}
          <div class="form-group">
            <label class="form-label" style="font-size: 0.78rem;">
              <i class="fa-solid fa-sliders"></i> Itens / Recursos Extras:
            </label>
            <input type="text" class="form-input sub-checklist-outros" placeholder="Detalhes ou itens adicionais..." value="${outrosVal}">
          </div>
        </div>

        <div style="display: flex; gap: 1rem; flex-wrap: wrap; margin-top: 0.2rem;">
          ${opcoes.map(opLabel => {
            const checked = marcadasExistentes.has(opLabel) ? 'checked' : '';
            const safeAttr = opLabel.replace(/"/g, '&quot;');
            return `
              <label class="sub-checkbox-label">
                <input type="checkbox" class="sub-chk-custom" data-opcao="${safeAttr}" ${checked}>
                <span>${opLabel}</span>
              </label>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }

  const obsVal = dadosExistentes?.observacoes || '';

  painel.innerHTML = `
    <div class="detalhe-apoio-header">
      <span class="tag tag-${apoioInfo.color || 'indigo'}" style="font-size: 0.8rem; font-weight: 700;">
        <i class="fa-solid fa-${apoioInfo.icon || 'handshake-angle'}"></i> Detalhes: ${apoioNome}
      </span>
      <span style="font-size: 0.72rem; color: var(--text-muted);">Configuração específica</span>
    </div>
    <div class="detalhe-apoio-body">
      ${camposEspecificosHtml}
      <div class="form-group" style="margin-top: 0.35rem;">
        <label class="form-label" style="font-size: 0.78rem;">
          <i class="fa-solid fa-align-left"></i> Observações específicas para ${apoioNome} (Opcional):
        </label>
        <textarea class="form-textarea sub-obs-area" rows="2" placeholder="Orientações, horários de chegada ou detalhes para a equipe de ${apoioNome}...">${obsVal}</textarea>
      </div>
    </div>
  `;

  // Conveniência: digitar quantidade marca automaticamente o checkbox do item
  painel.querySelectorAll('.sub-item-qtd').forEach(qtdInput => {
    qtdInput.addEventListener('input', () => {
      const itemKey = qtdInput.dataset.item;
      const chk = Array.from(painel.querySelectorAll('.sub-item-chk')).find(c => c.dataset.item === itemKey);
      if (chk && qtdInput.value && Number(qtdInput.value) > 0) {
        chk.checked = true;
      }
    });
  });
}

function removerPainelDetalheApoio(apoioNome) {
  if (!detalhesApoiosContainer) return;
  const painel = detalhesApoiosContainer.querySelector(`[data-apoio-panel="${apoioNome}"]`);
  if (painel) painel.remove();
}

function coletarDetalhesApoio() {
  const detalhes = {};

  apoiosSelecionados.forEach(apoioNome => {
    const painel = detalhesApoiosContainer.querySelector(`[data-apoio-panel="${apoioNome}"]`);
    if (!painel) return;

    const apoioInfo = APOIOS_DISPONIVEIS.find(a => a.label === apoioNome) || { tipoCampos: 'simples' };
    const tipoCampos = apoioInfo.tipoCampos || 'simples';

    const obs = painel.querySelector('.sub-obs-area')?.value.trim() || '';
    const areaObj = { observacoes: obs };

    if (tipoCampos === 'equipe') {
      const qtd = painel.querySelector('.sub-qtd-equipe')?.value;
      if (qtd) areaObj.qtd = Number(qtd);
    } else if (tipoCampos === 'saude') {
      const qtd = painel.querySelector('.sub-qtd-saude')?.value;
      if (qtd) areaObj.qtd = Number(qtd);
      areaObj.precisaAmbulancia = painel.querySelector('.sub-chk-ambulancia')?.checked || false;
    } else if (tipoCampos === 'itens_qtd') {
      const itens = {};
      const qtdInputs = Array.from(painel.querySelectorAll('.sub-item-qtd'));
      painel.querySelectorAll('.sub-item-chk').forEach(chk => {
        if (chk.checked) {
          const itemKey = chk.dataset.item;
          const qtdInput = qtdInputs.find(inp => inp.dataset.item === itemKey);
          itens[itemKey] = qtdInput?.value ? Number(qtdInput.value) : 1;
        }
      });
      areaObj.itens = itens;
      const outros = painel.querySelector('.sub-itens-outros')?.value.trim();
      if (outros) areaObj.outros = outros;
    } else if (tipoCampos === 'checklist') {
      const qtdVal = painel.querySelector('.sub-qtd-checklist')?.value;
      if (qtdVal) {
        if ((apoioInfo.labelQuantidade || '').toLowerCase().includes('microfone')) {
          areaObj.microfones = Number(qtdVal);
        } else {
          areaObj.qtd = Number(qtdVal);
        }
      }
      const marcadas = [];
      painel.querySelectorAll('.sub-chk-custom').forEach(chk => {
        if (chk.checked && chk.dataset.opcao) {
          marcadas.push(chk.dataset.opcao);
        }
      });
      if (marcadas.length > 0) areaObj.opcoesMarcadas = marcadas;
      const outros = painel.querySelector('.sub-checklist-outros')?.value.trim();
      if (outros) areaObj.outros = outros;
    }

    detalhes[apoioNome] = areaObj;
  });

  return detalhes;
}

/* ==========================================================================
   VALIDAÇÃO DE ANTECEDÊNCIA MÍNIMA DE 5 DIAS PARA ÁREAS DE APOIO
   ========================================================================== */

function validarAntecedenciaApoioEmTempoReal() {
  if (!alertaAntecedenciaApoio || !textoAlertaAntecedencia) return true;

  const data = campoData ? campoData.value : '';
  const temApoio = apoiosSelecionados.size > 0;

  if (temApoio && data) {
    const dias = calcularDiasAntecedencia(data);
    if (dias < 5) {
      const minData = obterDataMinimaApoio(5);
      const diferencaTexto = dias <= 0 
        ? (dias === 0 ? 'para a data de hoje' : 'para uma data já passada') 
        : `com apenas ${dias} dia${dias === 1 ? '' : 's'} de antecedência`;
      
      const iconEl = alertaAntecedenciaApoio.querySelector('i');

      // Se o usuário atual tem autorização para abrir exceção de prazo:
      if (usuarioTemPermissaoExcecao()) {
        alertaAntecedenciaApoio.style.display = 'block';
        alertaAntecedenciaApoio.style.background = '#FFFBEB';
        alertaAntecedenciaApoio.style.borderColor = '#FDE68A';
        alertaAntecedenciaApoio.style.borderLeft = '4px solid #F59E0B';
        if (iconEl) {
          iconEl.className = 'fa-solid fa-user-shield';
          iconEl.style.color = '#D97706';
        }

        textoAlertaAntecedencia.innerHTML = `
          <strong style="color: #92400E; font-size: 0.88rem; display: block; margin-bottom: 0.2rem;">
            ⚡ Exceção de Prazo Autorizada (${usuarioAtual?.email || 'Administrador'})
          </strong>
          Este agendamento com apoio está ${diferencaTexto} (abaixo da antecedência padrão de 5 dias). Como seu usuário possui autorização especial de exceção, você tem permissão para cadastrar este evento em caráter de urgência.
        `;
        return true;
      }

      // Usuário comum sem permissão: bloqueia o agendamento
      alertaAntecedenciaApoio.style.display = 'block';
      alertaAntecedenciaApoio.style.background = '#FEF2F2';
      alertaAntecedenciaApoio.style.borderColor = '#FCA5A5';
      alertaAntecedenciaApoio.style.borderLeft = '4px solid #DC2626';
      if (iconEl) {
        iconEl.className = 'fa-solid fa-triangle-exclamation';
        iconEl.style.color = '#DC2626';
      }

      textoAlertaAntecedencia.innerHTML = `
        <strong style="color: #991B1B; font-size: 0.88rem; display: block; margin-bottom: 0.2rem;">
          Prazo Insuficiente para Solicitação de Apoio!
        </strong>
        Solicitações com serviços de apoio (ex: Copa, Audiovisual, Manutenção, Higienização, Segurança, etc.) exigem um <strong>mínimo de 5 dias de antecedência</strong> para planejamento e logística. Você selecionou um evento ${diferencaTexto}.<br>
        A data mais próxima permitida para registrar este evento com apoio é a partir de <strong>${minData.formatada} (${minData.extenso})</strong>.
      `;
      return false;
    }
  }

  alertaAntecedenciaApoio.style.display = 'none';
  return true;
}

/* ==========================================================================
   ÁRVORE DE SEGMENTOS
   ========================================================================== */

function renderizarArvoreSegmentos() {
  treeGruposContainer.innerHTML = '';

  ARVORE_SEGMENTOS.forEach(grupo => {
    const grupoDiv = document.createElement('div');
    grupoDiv.className = 'tree-group';

    grupoDiv.innerHTML = `
      <div class="tree-group-header">
        <div class="tree-group-title">
          <span class="tag tag-${grupo.cor}" style="padding: 0.2rem 0.4rem; font-size: 0.7rem;">
            <i class="fa-solid fa-${grupo.icone}"></i> ${grupo.nome}
          </span>
        </div>
        <div class="tree-group-actions">
          <button type="button" class="btn-select-group" data-grupo="${grupo.id}">
            Selecionar Categoria
          </button>
        </div>
      </div>
      <div class="tree-group-items">
        ${grupo.turmas.map(turma => `
          <label class="tree-checkbox-item">
            <input type="checkbox" class="chk-turma" data-grupo="${grupo.id}" value="${turma}">
            <span>${turma}</span>
          </label>
        `).join('')}
      </div>
    `;

    // Botão "Selecionar Categoria"
    const btnGrupo = grupoDiv.querySelector('.btn-select-group');
    btnGrupo.addEventListener('click', (e) => {
      e.stopPropagation();
      const checkboxes = grupoDiv.querySelectorAll('.chk-turma');
      const todosMarcados = Array.from(checkboxes).every(cb => cb.checked);

      checkboxes.forEach(cb => {
        cb.checked = !todosMarcados;
        if (!todosMarcados) {
          turmasSelecionadas.add(cb.value);
        } else {
          turmasSelecionadas.delete(cb.value);
        }
      });
      atualizarContadorSegmentos();
    });

    // Checkboxes individuais
    grupoDiv.querySelectorAll('.chk-turma').forEach(cb => {
      cb.addEventListener('change', (e) => {
        if (e.target.checked) {
          turmasSelecionadas.add(e.target.value);
        } else {
          turmasSelecionadas.delete(e.target.value);
          chkTodosSegmentos.checked = false;
          todosSegmentosMarcado = false;
        }
        atualizarContadorSegmentos();
      });
    });

    treeGruposContainer.appendChild(grupoDiv);
  });
}

function atualizarContadorSegmentos() {
  if (todosSegmentosMarcado) {
    contadorSegmentos.textContent = 'Todos os Segmentos (Geral)';
    contadorSegmentos.className = 'tag tag-gold';
  } else {
    const total = turmasSelecionadas.size;
    contadorSegmentos.textContent = `${total} turma${total === 1 ? '' : 's'} selecionada${total === 1 ? '' : 's'}`;
    contadorSegmentos.className = 'tag tag-blue';
  }
}

/* ==========================================================================
   AUTENTICAÇÃO & ACESSO
   ========================================================================== */

function configurarEventosAuth() {
  // Garante o e-mail padrão mesmo se o navegador tentar autopreencher credenciais antigas
  const aplicarEmailPadrao = () => {
    if (loginEmail && loginEmail.value !== 'admin@admin.com' && !loginEmail.dataset.editadoPeloUsuario) {
      loginEmail.value = 'admin@admin.com';
    }
  };
  if (loginEmail) {
    loginEmail.addEventListener('input', () => { loginEmail.dataset.editadoPeloUsuario = '1'; });
    aplicarEmailPadrao();
    [150, 600, 1500].forEach(ms => setTimeout(aplicarEmailPadrao, ms));
  }

  // Mostra o botão "Entrar no Modo Demo (1 Clique)" quando o Firebase não está configurado
  if (demoLoginWrapper && !isFirebaseConfigured()) {
    demoLoginWrapper.style.display = 'block';
  }

  if (btnLoginDemo) {
    btnLoginDemo.addEventListener('click', () => {
      usuarioAtual = { email: 'admin@admin.com' };
      mostrarTelaDashboard(usuarioAtual);
      carregarLocais();
      mostrarToast('Acesso liberado em Modo Demonstração Local', 'success');
    });
  }

  formLogin.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = loginEmail.value.trim();
    const senha = loginSenha.value;

    btnSubmitLogin.disabled = true;
    btnSubmitLogin.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Autenticando...';
    esconderAlertaLogin();

    if (isFirebaseConfigured() && auth) {
      try {
        const userCredential = await signInWithEmailAndPassword(auth, email, senha);
        mostrarToast('Login realizado com sucesso!', 'success');
        if (userCredential && userCredential.user) {
          usuarioAtual = userCredential.user;
          mostrarTelaDashboard(userCredential.user);
          carregarLocais();
          carregarEventosAdmin();
          carregarPermissoes();
        }
      } catch (error) {
        console.error("Erro no login:", error);
        let msg = "Falha ao realizar login. Verifique seu e-mail e senha.";
        if (error.code === 'auth/invalid-credential' || error.code === 'auth/wrong-password') {
          msg = "E-mail ou senha incorretos.";
        } else if (error.code === 'auth/user-not-found') {
          msg = "Usuário administrador não encontrado no Firebase.";
        } else if (error.code === 'auth/too-many-requests') {
          msg = "Muitas tentativas sem sucesso. Aguarde alguns instantes.";
        }
        mostrarAlertaLogin(msg);
      } finally {
        btnSubmitLogin.disabled = false;
        btnSubmitLogin.innerHTML = '<i class="fa-solid fa-arrow-right-to-bracket"></i> Entrar no Painel';
      }
    } else {
      usuarioAtual = { email: email || 'admin@admin.com' };
      mostrarTelaDashboard(usuarioAtual);
      carregarLocais();
      mostrarToast('Acesso liberado em Modo Demonstração Local', 'warning');
      btnSubmitLogin.disabled = false;
      btnSubmitLogin.innerHTML = '<i class="fa-solid fa-arrow-right-to-bracket"></i> Entrar no Painel';
    }
  });

  btnLogout.addEventListener('click', async () => {
    if (isFirebaseConfigured() && auth) {
      await signOut(auth);
    }
    if (unsubscribePermissoes) {
      unsubscribePermissoes();
      unsubscribePermissoes = null;
    }
    if (unsubscribeConfigSistema) {
      unsubscribeConfigSistema();
      unsubscribeConfigSistema = null;
    }
    emailsIsentosPrazo = [];
    usuarioAtual = null;
    mostrarTelaLogin();
    mostrarToast('Você saiu do painel administrativo.', 'info');
  });
}

function verificarEstadoAuth() {
  if (isFirebaseConfigured() && auth) {
    onAuthStateChanged(auth, (user) => {
      if (user) {
        usuarioAtual = user;
        mostrarTelaDashboard(user);
        carregarLocais();
        carregarEventosAdmin();
        carregarPermissoes();
        carregarConfiguracaoSistemaAdmin();
      } else {
        if (!usuarioAtual) {
          if (unsubscribePermissoes) {
            unsubscribePermissoes();
            unsubscribePermissoes = null;
          }
          emailsIsentosPrazo = [];
          mostrarTelaLogin();
        }
      }
    });
  } else {
    mostrarTelaLogin();
  }
}

function mostrarTelaLogin() {
  sectionLogin.style.display = 'block';
  sectionDashboard.style.display = 'none';
  userInfoBar.style.display = 'none';
  if (btnGerenciarPermissoes) {
    btnGerenciarPermissoes.style.display = 'none';
  }
  if (btnConfigSistema) {
    btnConfigSistema.style.display = 'none';
  }
  fecharModalPermissoes();
  fecharModalConfigSistema();
}

function mostrarTelaDashboard(user) {
  sectionLogin.style.display = 'none';
  sectionDashboard.style.display = 'block';
  userInfoBar.style.display = 'flex';
  userEmailDisplay.textContent = user.email || 'Admin';

  // Exibe a engrenagem discreta de configurações no rodapé para admins autenticados
  if (btnConfigSistema) {
    btnConfigSistema.style.display = 'inline-flex';
  }

  // CONTROLE ESTRITO DE VISIBILIDADE:
  // O botão de exceções da regra dos 5 dias só aparece para Super Administradores
  // configurados na variável de ambiente VITE_SUPER_ADMIN_EMAILS.
  const ehMaster = isSuperAdmin(user.email);
  if (btnGerenciarPermissoes) {
    btnGerenciarPermissoes.style.display = ehMaster ? 'inline-flex' : 'none';
  }

  if (!isFirebaseConfigured()) {
    eventosAdmin = [...eventosLocais];
    renderizarEventosAdmin();
    carregarPermissoes();
    carregarConfiguracaoSistemaAdmin();
  }
}

function mostrarAlertaLogin(msg) {
  loginAlert.textContent = msg;
  loginAlert.style.display = 'block';
  loginAlert.style.background = '#FEE2E2';
  loginAlert.style.color = '#B91C1C';
  loginAlert.style.border = '1px solid #FCA5A5';
}

function esconderAlertaLogin() {
  loginAlert.style.display = 'none';
}

/* ==========================================================================
   CONFIGURAÇÃO DE EVENTOS DO DASHBOARD E REPETIÇÃO DE DATAS
   ========================================================================== */

function atualizarResumoRepeticao() {
  if (!chkRepetirDias || !chkRepetirDias.checked) {
    if (containerRepeticaoDias) containerRepeticaoDias.style.display = 'none';
    if (labelCampoData) labelCampoData.textContent = 'Data';
    return;
  }
  if (containerRepeticaoDias) containerRepeticaoDias.style.display = 'block';
  if (labelCampoData) labelCampoData.textContent = 'Data Inicial';

  const dInicio = campoData ? campoData.value : '';
  const dFim = campoDataFim ? campoDataFim.value : '';
  const radioUteis = document.querySelector('input[name="opcao-repeticao-dias"]:checked');
  const apenasUteis = radioUteis ? radioUteis.value === 'uteis' : false;

  if (!dInicio) {
    if (textoResumoRepeticao) textoResumoRepeticao.textContent = 'Selecione a data inicial primeiro';
    return;
  }
  if (!dFim) {
    if (textoResumoRepeticao) textoResumoRepeticao.textContent = 'Informe a data final para calcular os dias';
    return;
  }
  if (dFim < dInicio) {
    if (textoResumoRepeticao) textoResumoRepeticao.innerHTML = '<span style="color: #DC2626;">A data final não pode ser anterior à data inicial</span>';
    return;
  }

  const datas = gerarDatasPeriodo(dInicio, dFim, apenasUteis);
  if (datas.length === 0) {
    if (textoResumoRepeticao) textoResumoRepeticao.innerHTML = '<span style="color: #DC2626;">Nenhum dia selecionado no período (verifique finais de semana se marcou dias úteis)</span>';
  } else if (datas.length === 1) {
    if (textoResumoRepeticao) textoResumoRepeticao.textContent = `Será agendado em 1 único dia (${datas[0].extenso})`;
  } else {
    if (textoResumoRepeticao) {
      textoResumoRepeticao.innerHTML = `Será agendado em <strong>${datas.length} dias</strong> (${apenasUteis ? 'apenas dias úteis' : 'dias corridos'}) de <strong>${datas[0].extenso}</strong> a <strong>${datas[datas.length - 1].extenso}</strong>`;
    }
  }
}

function reservaAtualizarResumoRepeticao() {
  if (!reservaChkRepetirDias || !reservaChkRepetirDias.checked) {
    if (reservaContainerRepeticaoDias) reservaContainerRepeticaoDias.style.display = 'none';
    if (reservaLabelCampoData) reservaLabelCampoData.textContent = 'Data da Reserva';
    return;
  }
  if (reservaContainerRepeticaoDias) reservaContainerRepeticaoDias.style.display = 'block';
  if (reservaLabelCampoData) reservaLabelCampoData.textContent = 'Data Inicial da Reserva';

  const dInicio = reservaCampoData ? reservaCampoData.value : '';
  const dFim = reservaCampoDataFim ? reservaCampoDataFim.value : '';
  const radioUteis = document.querySelector('input[name="reserva-opcao-repeticao-dias"]:checked');
  const apenasUteis = radioUteis ? radioUteis.value === 'uteis' : false;

  if (!dInicio) {
    if (reservaTextoResumoRepeticao) reservaTextoResumoRepeticao.textContent = 'Selecione a data inicial primeiro';
    return;
  }
  if (!dFim) {
    if (reservaTextoResumoRepeticao) reservaTextoResumoRepeticao.textContent = 'Informe a data final para calcular os dias';
    return;
  }
  if (dFim < dInicio) {
    if (reservaTextoResumoRepeticao) reservaTextoResumoRepeticao.innerHTML = '<span style="color: #DC2626;">A data final não pode ser anterior à data inicial</span>';
    return;
  }

  const datas = gerarDatasPeriodo(dInicio, dFim, apenasUteis);
  if (datas.length === 0) {
    if (reservaTextoResumoRepeticao) reservaTextoResumoRepeticao.innerHTML = '<span style="color: #DC2626;">Nenhum dia selecionado no período</span>';
  } else if (datas.length === 1) {
    if (reservaTextoResumoRepeticao) reservaTextoResumoRepeticao.textContent = `Será reservado em 1 único dia (${datas[0].extenso})`;
  } else {
    if (reservaTextoResumoRepeticao) {
      reservaTextoResumoRepeticao.innerHTML = `Será reservado em <strong>${datas.length} dias</strong> (${apenasUteis ? 'apenas dias úteis' : 'dias corridos'}) de <strong>${datas[0].extenso}</strong> a <strong>${datas[datas.length - 1].extenso}</strong>`;
    }
  }
}

function definirVisibilidadeEvento(tipo = 'publico') {
  visibilidadeEventoSelecionada = tipo === 'interno' ? 'interno' : 'publico';
  if (campoVisibilidadeEvento) {
    campoVisibilidadeEvento.value = visibilidadeEventoSelecionada;
  }

  const ehPublico = visibilidadeEventoSelecionada === 'publico';

  if (btnVisibilidadePublico) {
    btnVisibilidadePublico.classList.toggle('active', ehPublico);
    btnVisibilidadePublico.setAttribute('aria-pressed', ehPublico ? 'true' : 'false');
    const checkPub = btnVisibilidadePublico.querySelector('.visibility-option-check i');
    if (checkPub) {
      checkPub.className = ehPublico ? 'fa-solid fa-circle-check' : 'fa-regular fa-circle';
    }
  }

  if (btnVisibilidadeInterno) {
    btnVisibilidadeInterno.classList.toggle('active', !ehPublico);
    btnVisibilidadeInterno.setAttribute('aria-pressed', !ehPublico ? 'true' : 'false');
    const checkInt = btnVisibilidadeInterno.querySelector('.visibility-option-check i');
    if (checkInt) {
      checkInt.className = !ehPublico ? 'fa-solid fa-circle-check' : 'fa-regular fa-circle';
    }
  }

  if (obrigatorioSegmentos) {
    if (ehPublico) {
      obrigatorioSegmentos.className = 'required';
      obrigatorioSegmentos.textContent = '*';
      obrigatorioSegmentos.style.cssText = '';
    } else {
      obrigatorioSegmentos.className = '';
      obrigatorioSegmentos.textContent = '(Opcional para Evento Interno)';
      obrigatorioSegmentos.style.cssText = 'font-size: 0.75rem; font-weight: 600; color: var(--text-muted); margin-left: 0.25rem;';
    }
  }
}

function configurarEventosAdmin() {
  // Seletor de Visibilidade do Evento (Evento Público vs Evento Interno)
  if (btnVisibilidadePublico) {
    btnVisibilidadePublico.addEventListener('click', () => definirVisibilidadeEvento('publico'));
  }
  if (btnVisibilidadeInterno) {
    btnVisibilidadeInterno.addEventListener('click', () => definirVisibilidadeEvento('interno'));
  }

  // Atalho "Todos os Segmentos"
  chkTodosSegmentos.addEventListener('change', (e) => {
    todosSegmentosMarcado = e.target.checked;
    const checkboxes = treeGruposContainer.querySelectorAll('.chk-turma');
    checkboxes.forEach(cb => {
      cb.checked = todosSegmentosMarcado;
      if (todosSegmentosMarcado) {
        turmasSelecionadas.add(cb.value);
      } else {
        turmasSelecionadas.delete(cb.value);
      }
    });
    atualizarContadorSegmentos();
  });

  // Toggle do Horário de Fim
  if (chkTemHoraFim) {
    chkTemHoraFim.addEventListener('change', (e) => {
      containerHoraFim.style.display = e.target.checked ? 'block' : 'none';
      if (!e.target.checked) {
        campoHoraFim.value = '';
      } else {
        campoHoraFim.focus();
      }
    });
  }

  // Toggle de Repetição por Múltiplos Dias no Formulário de Evento
  if (chkRepetirDias) {
    chkRepetirDias.addEventListener('change', (e) => {
      const ativo = e.target.checked;
      if (containerRepeticaoDias) containerRepeticaoDias.style.display = ativo ? 'block' : 'none';
      if (labelCampoData) labelCampoData.textContent = ativo ? 'Data Inicial' : 'Data';
      if (ativo && campoDataFim && campoData) {
        if (!campoDataFim.value || campoDataFim.value < campoData.value) {
          campoDataFim.value = campoData.value;
        }
        campoDataFim.min = campoData.value;
      }
      atualizarResumoRepeticao();
      validarConflitoEmTempoReal();
    });
  }

  if (campoDataFim) {
    campoDataFim.addEventListener('input', () => {
      atualizarResumoRepeticao();
      validarConflitoEmTempoReal();
    });
    campoDataFim.addEventListener('change', () => {
      atualizarResumoRepeticao();
      validarConflitoEmTempoReal();
    });
    campoDataFim.addEventListener('click', () => {
      if (campoDataFim.showPicker) {
        try { campoDataFim.showPicker(); } catch (err) {}
      }
    });
  }

  document.querySelectorAll('input[name="opcao-repeticao-dias"]').forEach(radio => {
    radio.addEventListener('change', () => {
      atualizarResumoRepeticao();
      validarConflitoEmTempoReal();
    });
  });

  // Apoios Rápidos
  btnMarcarTodosApoios.addEventListener('click', () => {
    apoiosSelecionados.clear();
    APOIOS_DISPONIVEIS.forEach(a => {
      apoiosSelecionados.add(a.label);
      renderizarPainelDetalheApoio(a.label);
    });
    document.querySelectorAll('.chip-option').forEach(chip => {
      chip.classList.add('selected');
      chip.querySelector('i').className = 'fa-solid fa-circle-check';
    });
    validarAntecedenciaApoioEmTempoReal();
  });

  btnLimparApoios.addEventListener('click', () => {
    apoiosSelecionados.clear();
    if (detalhesApoiosContainer) detalhesApoiosContainer.innerHTML = '';
    document.querySelectorAll('.chip-option').forEach(chip => {
      chip.classList.remove('selected');
      chip.querySelector('i').className = 'fa-solid fa-circle-plus';
    });
    validarAntecedenciaApoioEmTempoReal();
  });

  // Abertura e Fechamento do Formulário
  btnNovoEvento.addEventListener('click', () => abrirModalForm());
  btnFecharForm.addEventListener('click', fecharModalForm);
  btnCancelarForm.addEventListener('click', fecharModalForm);

  // Botão Limpar Locais Selecionados no Evento
  if (btnLimparLocaisEvento) {
    btnLimparLocaisEvento.addEventListener('click', () => {
      locaisSelecionadosEvento.clear();
      localOutroSelecionado = false;
      if (containerLocalOutro) containerLocalOutro.style.display = 'none';
      if (campoLocalOutro) campoLocalOutro.value = '';
      if (chipsLocaisEventoContainer) {
        chipsLocaisEventoContainer.querySelectorAll('.chip-local-option').forEach(chip => {
          chip.classList.remove('selected');
          const icone = chip.querySelector('i');
          if (icone) {
            icone.className = chip.dataset.localNome === '__OUTROS__' ? 'fa-solid fa-pen-to-square' : 'fa-solid fa-circle-plus';
          }
        });
      }
      atualizarContadorLocaisEvento();
      validarConflitoEmTempoReal();
    });
  }

  if (campoLocalOutro) {
    campoLocalOutro.addEventListener('input', validarConflitoEmTempoReal);
  }

  // Submissão do Formulário de Evento
  formEvento.addEventListener('submit', salvarEvento);

  // Validação em tempo real de conflito de local e horários (bloqueio mín. 30min) e antecedência de apoio
  const inputsConflito = [campoData, campoHoraInicio, chkTemHoraFim, campoHoraFim, campoLocal, campoLocalOutro];
  inputsConflito.forEach(el => {
    if (el) {
      el.addEventListener('input', () => {
        validarConflitoEmTempoReal();
        validarAntecedenciaApoioEmTempoReal();
      });
      el.addEventListener('change', () => {
        validarConflitoEmTempoReal();
        validarAntecedenciaApoioEmTempoReal();
      });
    }
  });

  // Busca e Filtro de Data no Admin
  adminSearch.addEventListener('input', () => {
    renderizarEventosAdmin();
  });

  const adminFiltroStatus = document.getElementById('admin-filtro-status');
  const adminFiltroData = document.getElementById('admin-filtro-data');
  const btnAdminLimparFiltros = document.getElementById('btn-admin-limpar-filtros');

  if (adminFiltroStatus) {
    adminFiltroStatus.addEventListener('change', () => {
      renderizarEventosAdmin();
    });
  }

  if (adminFiltroData) {
    adminFiltroData.addEventListener('change', () => {
      renderizarEventosAdmin();
    });
    adminFiltroData.addEventListener('click', () => {
      if (adminFiltroData.showPicker) {
        try { adminFiltroData.showPicker(); } catch (err) {}
      }
    });
  }

  if (btnAdminLimparFiltros) {
    btnAdminLimparFiltros.addEventListener('click', () => {
      adminSearch.value = '';
      if (adminFiltroStatus) adminFiltroStatus.value = 'ativos';
      if (adminFiltroData) adminFiltroData.value = '';
      renderizarEventosAdmin();
    });
  }

  // Pop-up de calendário nativo e sincronia de min data fim
  if (campoData) {
    campoData.addEventListener('change', () => {
      if (chkRepetirDias && chkRepetirDias.checked && campoDataFim) {
        if (!campoDataFim.value || campoDataFim.value < campoData.value) {
          campoDataFim.value = campoData.value;
        }
        campoDataFim.min = campoData.value;
      }
      atualizarResumoRepeticao();
    });
    campoData.addEventListener('click', () => {
      if (campoData.showPicker) {
        try { campoData.showPicker(); } catch (err) {}
      }
    });
  }

  // Modal de Reserva Direta de Sala / Espaço
  if (btnReservarSala) {
    btnReservarSala.addEventListener('click', () => abrirModalReservaSala());
  }
  if (btnFecharReservaSala) {
    btnFecharReservaSala.addEventListener('click', fecharModalReservaSala);
  }
  if (btnCancelarReservaSala) {
    btnCancelarReservaSala.addEventListener('click', fecharModalReservaSala);
  }
  if (formReservaSala) {
    formReservaSala.addEventListener('submit', salvarReservaSala);
  }
  if (reservaChkTemHoraFim) {
    reservaChkTemHoraFim.addEventListener('change', (e) => {
      if (reservaContainerHoraFim) {
        reservaContainerHoraFim.style.display = e.target.checked ? 'block' : 'none';
        if (!e.target.checked && reservaHoraFim) reservaHoraFim.value = '';
      }
      validarConflitoReservaSalaEmTempoReal();
    });
  }

  // Toggle de Repetição por Múltiplos Dias na Reserva de Sala
  if (reservaChkRepetirDias) {
    reservaChkRepetirDias.addEventListener('change', (e) => {
      const ativo = e.target.checked;
      if (reservaContainerRepeticaoDias) reservaContainerRepeticaoDias.style.display = ativo ? 'block' : 'none';
      if (reservaLabelCampoData) reservaLabelCampoData.textContent = ativo ? 'Data Inicial da Reserva' : 'Data da Reserva';
      if (ativo && reservaCampoDataFim && reservaCampoData) {
        if (!reservaCampoDataFim.value || reservaCampoDataFim.value < reservaCampoData.value) {
          reservaCampoDataFim.value = reservaCampoData.value;
        }
        reservaCampoDataFim.min = reservaCampoData.value;
      }
      reservaAtualizarResumoRepeticao();
      validarConflitoReservaSalaEmTempoReal();
    });
  }

  if (reservaCampoDataFim) {
    reservaCampoDataFim.addEventListener('input', () => {
      reservaAtualizarResumoRepeticao();
      validarConflitoReservaSalaEmTempoReal();
    });
    reservaCampoDataFim.addEventListener('change', () => {
      reservaAtualizarResumoRepeticao();
      validarConflitoReservaSalaEmTempoReal();
    });
    reservaCampoDataFim.addEventListener('click', () => {
      if (reservaCampoDataFim.showPicker) {
        try { reservaCampoDataFim.showPicker(); } catch (err) {}
      }
    });
  }

  document.querySelectorAll('input[name="reserva-opcao-repeticao-dias"]').forEach(radio => {
    radio.addEventListener('change', () => {
      reservaAtualizarResumoRepeticao();
      validarConflitoReservaSalaEmTempoReal();
    });
  });

  const inputsConflitoReserva = [reservaCampoLocal, reservaCampoData, reservaHoraInicio, reservaHoraFim, reservaChkTemHoraFim];
  inputsConflitoReserva.forEach(el => {
    if (el) {
      el.addEventListener('input', validarConflitoReservaSalaEmTempoReal);
      el.addEventListener('change', validarConflitoReservaSalaEmTempoReal);
    }
  });

  if (reservaCampoData) {
    reservaCampoData.addEventListener('change', () => {
      if (reservaChkRepetirDias && reservaChkRepetirDias.checked && reservaCampoDataFim) {
        if (!reservaCampoDataFim.value || reservaCampoDataFim.value < reservaCampoData.value) {
          reservaCampoDataFim.value = reservaCampoData.value;
        }
        reservaCampoDataFim.min = reservaCampoData.value;
      }
      reservaAtualizarResumoRepeticao();
    });
    reservaCampoData.addEventListener('click', () => {
      if (reservaCampoData.showPicker) {
        try { reservaCampoData.showPicker(); } catch (err) {}
      }
    });
  }

  // Modal de Exclusão
  if (btnFecharDelete) btnFecharDelete.addEventListener('click', fecharModalDelete);
  if (btnCancelarDelete) btnCancelarDelete.addEventListener('click', fecharModalDelete);
  if (btnConfirmarDelete) btnConfirmarDelete.addEventListener('click', executarExclusao);
  if (inputMotivoDelete) {
    inputMotivoDelete.addEventListener('input', () => {
      if (inputMotivoDelete.value.trim()) {
        if (erroMotivoDelete) erroMotivoDelete.style.display = 'none';
        inputMotivoDelete.style.borderColor = '#FCA5A5';
      }
    });
  }
}

/* ==========================================================================
   VALIDAÇÃO EM TEMPO REAL DE CONFLITOS DE LOCAL / ESPAÇO
   ========================================================================== */

function obterLocaisSelecionados() {
  const lista = Array.from(locaisSelecionadosEvento);
  if (localOutroSelecionado && campoLocalOutro) {
    const outroVal = campoLocalOutro.value.trim();
    if (outroVal) {
      lista.push(outroVal);
    }
  }
  return lista;
}

function obterLocalSelecionado() {
  return obterLocaisSelecionados().join(', ');
}

function validarConflitoEmTempoReal() {
  if (!alertaConflitoHorario || !textoAlertaConflito) return null;

  const id = eventoIdInput.value;
  const data = campoData.value;
  const horaInicio = campoHoraInicio.value;
  const temHoraFim = chkTemHoraFim.checked;
  const horaFim = temHoraFim ? campoHoraFim.value : '';
  const locais = obterLocaisSelecionados();
  const local = locais.join(', ');

  // Resetar estilos visuais de aviso
  if (campoLocal) campoLocal.style.borderColor = '';
  if (chipsLocaisEventoContainer) chipsLocaisEventoContainer.style.borderColor = '';
  if (campoLocalOutro) campoLocalOutro.style.borderColor = '';
  campoHoraInicio.style.borderColor = '';
  if (campoHoraFim) campoHoraFim.style.borderColor = '';

  // Só valida se tiver data, hora de início e ao menos um local selecionado
  if (!data || !horaInicio || locais.length === 0) {
    alertaConflitoHorario.style.display = 'none';
    return null;
  }

  // Validar se hora de fim informada é menor ou igual à hora de início
  if (temHoraFim && horaFim) {
    const minInicio = converterHoraParaMinutos(horaInicio);
    const minFim = converterHoraParaMinutos(horaFim);
    if (minFim !== null && minInicio !== null && minFim <= minInicio) {
      textoAlertaConflito.innerHTML = `<strong>Atenção ao horário:</strong> O horário de término (${horaFim}) deve ser posterior ao horário de início (${horaInicio}).`;
      alertaConflitoHorario.style.display = 'block';
      if (campoHoraFim) campoHoraFim.style.borderColor = '#EF4444';
      return { erroLogico: true };
    }
  }

  const candidato = {
    id: id || '',
    data,
    horaInicio,
    horaFim,
    temHoraFim,
    local,
    locais
  };

  const ehRepeticao = !id && chkRepetirDias && chkRepetirDias.checked;
  const dataFim = campoDataFim ? campoDataFim.value : '';
  const radioUteis = document.querySelector('input[name="opcao-repeticao-dias"]:checked');
  const apenasUteis = radioUteis ? radioUteis.value === 'uteis' : false;

  let conflito = null;
  if (ehRepeticao && dataFim && dataFim >= data) {
    const datas = gerarDatasPeriodo(data, dataFim, apenasUteis);
    if (datas.length > 0) {
      conflito = encontrarConflitoPeriodo(candidato, datas, eventosAdmin, locaisCadastrados);
    }
  } else {
    conflito = encontrarConflito(candidato, eventosAdmin, locaisCadastrados);
  }

  if (conflito) {
    if (conflito.ehSalaVinculada) {
      textoAlertaConflito.innerHTML = `
        <div style="display: flex; gap: 0.5rem; align-items: flex-start;">
          <i class="fa-solid fa-link" style="color: #DC2626; margin-top: 0.2rem; font-size: 1.1rem;"></i>
          <div>
            <strong>Conflito em Espaço Compartilhado / Vinculado!</strong><br>
            A sala <strong>"${conflito.localSolicitado || candidato.local}"</strong> possui divisão/vínculo com <strong>"${conflito.local}"</strong>, que já está ocupada no dia <strong>${formatarDataExtenso(conflito.data)}</strong> pelo evento/reserva <strong>"${conflito.assuntoConflitante}"</strong> (${conflito.horarioOcupado}).
          </div>
        </div>
      `;
    } else {
      textoAlertaConflito.innerHTML = `
        O espaço <strong>"${conflito.local}"</strong> já está ocupado no dia <strong>${formatarDataExtenso(conflito.data)}</strong> pelo evento/reserva <strong>"${conflito.assuntoConflitante}"</strong> (${conflito.horarioOcupado}).
      `;
    }
    alertaConflitoHorario.style.display = 'block';
    if (campoLocal.value === '__OUTROS__' && campoLocalOutro) {
      campoLocalOutro.style.borderColor = '#EF4444';
    } else {
      campoLocal.style.borderColor = '#EF4444';
    }
    campoHoraInicio.style.borderColor = '#EF4444';
    return conflito;
  } else {
    alertaConflitoHorario.style.display = 'none';
    return null;
  }
}

/* ==========================================================================
   CARREGAMENTO E RENDERIZAÇÃO DE EVENTOS
   ========================================================================== */

async function carregarEventosAdmin() {
  if (isFirebaseConfigured() && db) {
    try {
      const q = query(collection(db, 'eventos'), orderBy('data', 'asc'));
      onSnapshot(q, (snapshot) => {
        eventosAdmin = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));
        renderizarEventosAdmin();
      }, (error) => {
        console.error("Erro ao carregar eventos:", error);
      });
    } catch (err) {
      console.error("Erro no Firestore:", err);
    }
  }
}

function renderizarEventosAdmin() {
  adminEventsGrid.innerHTML = '';
  
  const termo = adminSearch.value.trim().toLowerCase();
  const adminFiltroStatus = document.getElementById('admin-filtro-status');
  const statusFiltro = adminFiltroStatus ? adminFiltroStatus.value : '';
  const adminFiltroData = document.getElementById('admin-filtro-data');
  const dataFiltro = adminFiltroData ? adminFiltroData.value : '';
  
  let lista = [...eventosAdmin];

  // Filtro por Status no Admin
  if (statusFiltro === 'ativos') {
    lista = lista.filter(e => !isEventoCancelado(e) && !isEventoPassado(e));
  } else if (statusFiltro === 'publicos') {
    lista = lista.filter(e => !isEventoCancelado(e) && !isEventoInterno(e));
  } else if (statusFiltro === 'cancelados') {
    lista = lista.filter(e => isEventoCancelado(e));
  } else if (statusFiltro === 'passados') {
    lista = lista.filter(e => !isEventoCancelado(e) && isEventoPassado(e));
  } else if (statusFiltro === 'reservas') {
    lista = lista.filter(e => isEventoInterno(e));
  }

  if (termo) {
    lista = lista.filter(e => 
      (e.assunto || '').toLowerCase().includes(termo) ||
      (e.local || '').toLowerCase().includes(termo) ||
      (e.abertoPor || '').toLowerCase().includes(termo) ||
      (e.responsavel || '').toLowerCase().includes(termo) ||
      (e.motivoExclusao || '').toLowerCase().includes(termo) ||
      (e.excluidoPor || '').toLowerCase().includes(termo)
    );
  }

  if (dataFiltro) {
    lista = lista.filter(e => e.data === dataFiltro);
  }

  adminTotalBadge.textContent = lista.length;

  if (lista.length === 0) {
    adminEventsGrid.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon"><i class="fa-solid fa-calendar-xmark"></i></div>
        <h3>Nenhum evento encontrado</h3>
        <p>Cadastre um novo evento ou ajuste o termo de busca acima.</p>
      </div>
    `;
    return;
  }

  lista.forEach(evento => {
    const card = document.createElement('article');
    const ehCancelado = isEventoCancelado(evento);
    const ehPassado = isEventoPassado(evento);
    const ehEventoInterno = isEventoInterno(evento);
    card.className = `event-card ${ehPassado ? 'past-event' : ''} ${ehCancelado ? 'cancelled-event' : ''}`;
    card.style.cursor = 'pointer';
    
    const badgeData = formatarDataBadge(evento.data);
    const statusInfo = obterStatusData(evento);

    // Badge de data (com X vermelho se cancelado)
    let dateBadgeHtml = '';
    if (ehCancelado) {
      dateBadgeHtml = `
        <div class="date-badge date-badge-cancelled" title="Evento Cancelado / Excluído">
          <div class="date-badge-x-overlay"><i class="fa-solid fa-xmark"></i></div>
          <span class="date-badge-day">${badgeData.dia}</span>
          <span class="date-badge-month">${badgeData.mes}</span>
          <span class="date-badge-weekday">${badgeData.diaSemana}</span>
        </div>
      `;
    } else {
      dateBadgeHtml = `
        <div class="date-badge ${ehPassado ? 'date-badge-past' : ''}">
          <span class="date-badge-day">${badgeData.dia}</span>
          <span class="date-badge-month">${badgeData.mes}</span>
          <span class="date-badge-weekday">${badgeData.diaSemana}</span>
        </div>
      `;
    }

    // Segmentos, Apoios ou Bloco de Cancelamento
    let corpoConteudo = '';
    if (ehCancelado) {
      corpoConteudo = `
        <div class="cancelled-info-pill" style="margin-top: 0.5rem;">
          <strong><i class="fa-solid fa-circle-xmark"></i> Cancelado por:</strong> ${evento.excluidoPor || extrairNomeSobrenomeEmail(evento.excluidoEmail || 'admin')}
          ${evento.motivoExclusao ? ` &bull; <em>"${evento.motivoExclusao}"</em>` : ''}
        </div>
      `;
    } else {
      let segmentosTexto = '';
      if (evento.segmento && evento.segmento.includes('Todos os Segmentos')) {
        segmentosTexto = '<span class="tag tag-gold"><i class="fa-solid fa-star"></i> Todos os Segmentos</span>';
      } else if (evento.segmento && evento.segmento.length > 0) {
        segmentosTexto = evento.segmento.slice(0, 3).map(s => `<span class="tag tag-${obterCorSegmento(s)}">${s}</span>`).join(' ');
        if (evento.segmento.length > 3) segmentosTexto += ` <span class="tag tag-more">+${evento.segmento.length - 3}</span>`;
      } else if (ehEventoInterno) {
        segmentosTexto = '<span class="tag tag-indigo"><i class="fa-solid fa-lock"></i> Evento Interno (Painel Admin)</span>';
      } else {
        segmentosTexto = '<span style="color: var(--text-muted); font-size: 0.75rem;">Não informado</span>';
      }

      const apoios = Array.isArray(evento.apoio) ? evento.apoio : [];
      let apoiosTextoHtml = '';
      if (apoios.length > 0) {
        const apoiosBadges = apoios.slice(0, 3).map(ap => {
          const info = APOIOS_DISPONIVEIS.find(a => a.label === ap) || { color: 'blue' };
          return `<span class="tag tag-${info.color}"><i class="fa-solid fa-circle-check" style="font-size: 0.65rem;"></i> ${ap}</span>`;
        }).join(' ');
        const extraApoios = apoios.length > 3 ? ` <span class="tag tag-more">+${apoios.length - 3}</span>` : '';
        apoiosTextoHtml = `
          <div style="margin-top: 0.45rem;">
            <div class="tags-group-title">Apoios Solicitados:</div>
            <div style="display: flex; flex-wrap: wrap; gap: 0.3rem; margin-top: 0.25rem;">
              ${apoiosBadges}${extraApoios}
            </div>
          </div>
        `;
      }

      corpoConteudo = `
        <div style="margin-top: 0.5rem;">
          <div class="tags-group-title">Segmentos:</div>
          <div style="display: flex; flex-wrap: wrap; gap: 0.3rem; margin-top: 0.25rem;">
            ${segmentosTexto}
          </div>
          ${apoiosTextoHtml}
        </div>
      `;
    }

    card.innerHTML = `
      <div class="card-header-bar">
        ${dateBadgeHtml}
        <div class="card-header-info">
          <div style="display: flex; gap: 0.4rem; align-items: center; flex-wrap: wrap; margin-bottom: 0.25rem;">
            <span class="status-pill ${statusInfo.class}">${statusInfo.icone ? `<i class="${statusInfo.icone}"></i> ` : ''}${statusInfo.texto}</span>
            ${ehEventoInterno 
              ? '<span class="tag tag-indigo" style="font-size: 0.68rem; font-weight: 700;" title="Evento aparece somente no painel administrativo"><i class="fa-solid fa-lock"></i> Evento Interno</span>' 
              : '<span class="tag tag-emerald" style="font-size: 0.68rem; font-weight: 700;" title="Evento aparece no painel público para todos colaboradores visualizarem"><i class="fa-solid fa-globe"></i> Evento Público</span>'}
            ${evento.periodoRepeticao ? `<span class="tag tag-teal" style="font-size: 0.68rem; font-weight: 700;" title="Série de múltiplos dias: Dia ${evento.periodoRepeticao.diaAtual} de ${evento.periodoRepeticao.totalDias} (${formatarDataBadge(evento.periodoRepeticao.dataInicio).dia}/${formatarDataBadge(evento.periodoRepeticao.dataInicio).mes} a ${formatarDataBadge(evento.periodoRepeticao.dataFim).dia}/${formatarDataBadge(evento.periodoRepeticao.dataFim).mes})"><i class="fa-solid fa-repeat"></i> Dia ${evento.periodoRepeticao.diaAtual}/${evento.periodoRepeticao.totalDias}</span>` : ''}
            ${evento.excecaoPrazoAutorizada ? `<span class="tag tag-amber" style="font-size: 0.68rem; font-weight: 700;" title="Exceção de prazo autorizada por ${evento.excecaoAutorizadaPor || 'admin'}"><i class="fa-solid fa-bolt"></i> Exceção de Prazo</span>` : ''}
          </div>
          <div class="card-time-location" style="flex-wrap: wrap; gap: 0.75rem;">
            <span class="meta-item"><i class="fa-regular fa-clock"></i> ${evento.horario || evento.horaInicio || 'A definir'}</span>
            <span class="meta-item"><i class="fa-solid fa-location-dot"></i> ${evento.local}</span>
            ${evento.publicoEsperado ? `<span class="meta-item" title="Público esperado"><i class="fa-solid fa-users"></i> ${evento.publicoEsperado} pessoas</span>` : ''}
            ${evento.abertoPor ? `<span class="meta-item" title="Aberto por (Solicitante)"><i class="fa-solid fa-user-pen"></i> Solicitante: ${evento.abertoPor}</span>` : ''}
            ${evento.responsavel ? `<span class="meta-item" title="Responsável pelo evento"><i class="fa-solid fa-user-tie"></i> Responsável: ${evento.responsavel}</span>` : ''}
          </div>
        </div>
      </div>

      <div class="card-body">
        <h3 class="event-title ${ehCancelado ? 'cancelled-title' : ''}">${evento.assunto}</h3>
        ${corpoConteudo}
      </div>

      <div class="card-footer" style="gap: 0.4rem; justify-content: flex-end; flex-wrap: wrap;">
        <button class="btn-secondary btn-detalhes" style="padding: 0.4rem 0.65rem; font-size: 0.8rem;" title="Ver detalhes completos do evento">
          <i class="fa-solid fa-eye"></i> Detalhes
        </button>
        ${!ehCancelado ? `
          <button class="btn-secondary btn-toggle-passado" style="padding: 0.4rem 0.65rem; font-size: 0.8rem; background: ${ehPassado ? '#EFF6FF' : '#F1F5F9'}; color: ${ehPassado ? '#1D4ED8' : '#475569'};" title="${ehPassado ? 'Reativar e mover para Próximos Eventos' : 'Mover para o Histórico de Passados'}">
            <i class="fa-solid ${ehPassado ? 'fa-arrow-up-from-bracket' : 'fa-clock-rotate-left'}"></i> ${ehPassado ? 'Mover p/ Próximos' : 'Mover p/ Passados'}
          </button>
          <button class="btn-secondary btn-editar" style="padding: 0.4rem 0.75rem; font-size: 0.8rem;">
            <i class="fa-solid fa-pen-to-square"></i> Editar
          </button>
          <button class="btn-danger btn-excluir" style="padding: 0.4rem 0.75rem; font-size: 0.8rem;">
            <i class="fa-solid fa-trash"></i> Excluir
          </button>
        ` : `
          <button class="btn-secondary btn-reativar-cancelado" style="padding: 0.4rem 0.65rem; font-size: 0.8rem; background: #ECFDF5; color: #047857; border-color: #A7F3D0;" title="Reativar este evento cancelado">
            <i class="fa-solid fa-rotate-left"></i> Reativar
          </button>
          <button class="btn-danger btn-excluir" style="padding: 0.4rem 0.75rem; font-size: 0.8rem;" title="Remover permanentemente este evento do banco">
            <i class="fa-solid fa-trash-can"></i> Remover Definitivo
          </button>
        `}
      </div>
    `;

    // Clique no Card abre Detalhes
    card.addEventListener('click', () => {
      abrirModalDetalhesAdmin(evento);
    });

    const btnDetalhes = card.querySelector('.btn-detalhes');
    if (btnDetalhes) {
      btnDetalhes.addEventListener('click', (e) => {
        e.stopPropagation();
        abrirModalDetalhesAdmin(evento);
      });
    }

    // Ação: Mover para Passados / Próximos (se não cancelado)
    const btnTogglePassado = card.querySelector('.btn-toggle-passado');
    if (btnTogglePassado) {
      btnTogglePassado.addEventListener('click', async (e) => {
        e.stopPropagation();
        const novoForcar = !ehPassado;
        const novoStatus = novoForcar ? 'passado' : 'ativo';

        try {
          if (isFirebaseConfigured() && db) {
            await updateDoc(doc(db, 'eventos', evento.id), {
              status: novoStatus,
              forcarPassado: novoForcar,
              atualizadoEm: new Date().toISOString()
            });
            mostrarToast(novoForcar ? 'Evento movido para o Histórico (Passados)!' : 'Evento movido para Próximos Eventos!', 'success');
          } else {
            evento.status = novoStatus;
            evento.forcarPassado = novoForcar;
            renderizarEventosAdmin();
            mostrarToast(novoForcar ? 'Evento movido para Passados (Local)' : 'Evento movido para Próximos (Local)', 'info');
          }
        } catch (err) {
          console.error("Erro ao alterar status do evento:", err);
          mostrarToast('Falha ao alterar status do evento.', 'error');
        }
      });
    }

    // Ação: Reativar evento que estava cancelado
    const btnReativar = card.querySelector('.btn-reativar-cancelado');
    if (btnReativar) {
      btnReativar.addEventListener('click', async (e) => {
        e.stopPropagation();
        try {
          const payloadReativacao = {
            status: 'ativo',
            forcarPassado: false,
            motivoExclusao: null,
            excluidoPor: null,
            excluidoEmail: null,
            excluidoEm: null,
            atualizadoEm: new Date().toISOString()
          };

          if (isFirebaseConfigured() && db) {
            await updateDoc(doc(db, 'eventos', evento.id), payloadReativacao);
            mostrarToast('Evento reativado com sucesso!', 'success');
          } else {
            Object.assign(evento, payloadReativacao);
            renderizarEventosAdmin();
            mostrarToast('Evento reativado (Local).', 'info');
          }
        } catch (err) {
          console.error("Erro ao reativar evento:", err);
          mostrarToast('Falha ao reativar evento.', 'error');
        }
      });
    }

    const btnEditar = card.querySelector('.btn-editar');
    if (btnEditar) {
      btnEditar.addEventListener('click', (e) => {
        e.stopPropagation();
        abrirModalForm(evento);
      });
    }

    const btnExcluir = card.querySelector('.btn-excluir');
    if (btnExcluir) {
      btnExcluir.addEventListener('click', (e) => {
        e.stopPropagation();
        abrirModalDelete(evento);
      });
    }

    adminEventsGrid.appendChild(card);
  });
}

/* ==========================================================================
   FORMULÁRIO DE CRIAÇÃO / EDIÇÃO
   ========================================================================== */

function abrirModalForm(evento = null) {
  formEvento.reset();
  apoiosSelecionados.clear();
  turmasSelecionadas.clear();
  todosSegmentosMarcado = false;
  chkTodosSegmentos.checked = false;
  if (detalhesApoiosContainer) detalhesApoiosContainer.innerHTML = '';

  // Resetar visual dos chips de apoio
  document.querySelectorAll('.chip-option').forEach(chip => {
    chip.classList.remove('selected');
    chip.querySelector('i').className = 'fa-solid fa-circle-plus';
  });

  // Resetar checkboxes de turmas
  treeGruposContainer.querySelectorAll('.chk-turma').forEach(cb => {
    cb.checked = false;
  });

  // Resetar campos de repetição de datas
  if (chkRepetirDias) chkRepetirDias.checked = false;
  if (containerRepeticaoDias) containerRepeticaoDias.style.display = 'none';
  if (campoDataFim) campoDataFim.value = '';
  if (labelCampoData) labelCampoData.textContent = 'Data';
  const radioTodos = document.querySelector('input[name="opcao-repeticao-dias"][value="todos"]');
  if (radioTodos) radioTodos.checked = true;

  if (evento) {
    // Modo Edição
    modalFormTitulo.innerHTML = '<i class="fa-solid fa-pen-to-square"></i> Editar Evento';
    eventoIdInput.value = evento.id;
    definirVisibilidadeEvento(isEventoInterno(evento) ? 'interno' : 'publico');
    campoAssunto.value = evento.assunto || '';
    campoData.value = evento.data || '';
    
    // Ocultar opção de repetir datas na edição de um evento específico já existente
    if (wrapperChkRepetirDias) wrapperChkRepetirDias.style.display = 'none';

    // Tratamento de Horário de Início e Fim
    if (evento.horaInicio) {
      campoHoraInicio.value = evento.horaInicio;
      if (evento.temHoraFim && evento.horaFim) {
        chkTemHoraFim.checked = true;
        containerHoraFim.style.display = 'block';
        campoHoraFim.value = evento.horaFim;
      } else {
        chkTemHoraFim.checked = false;
        containerHoraFim.style.display = 'none';
        campoHoraFim.value = '';
      }
    } else if (evento.horario) {
      const partes = evento.horario.split(/\s*às\s*|\s*a\s*|\s*-\s*/i);
      campoHoraInicio.value = formatarHoraParaInput(partes[0]);
      if (partes[1]) {
        chkTemHoraFim.checked = true;
        containerHoraFim.style.display = 'block';
        campoHoraFim.value = formatarHoraParaInput(partes[1]);
      } else {
        chkTemHoraFim.checked = false;
        containerHoraFim.style.display = 'none';
        campoHoraFim.value = '';
      }
    } else {
      campoHoraInicio.value = '08:00';
      chkTemHoraFim.checked = false;
      containerHoraFim.style.display = 'none';
      campoHoraFim.value = '';
    }

    atualizarSelectLocais(obterLocaisEvento(evento));
    if (campoPublicoEsperado) campoPublicoEsperado.value = evento.publicoEsperado || '';
    if (campoAbertoPor) campoAbertoPor.value = evento.abertoPor || '';
    if (campoResponsavel) campoResponsavel.value = evento.responsavel || '';
    campoObservacoes.value = evento.observacoes || '';

    // Carregar Apoios e Detalhes
    if (evento.apoio && Array.isArray(evento.apoio)) {
      evento.apoio.forEach(ap => {
        apoiosSelecionados.add(ap);
        const chip = chipsApoioContainer.querySelector(`[data-id="${ap}"]`);
        if (chip) {
          chip.classList.add('selected');
          chip.querySelector('i').className = 'fa-solid fa-circle-check';
        }
        const dadosArea = evento.detalhesApoio ? evento.detalhesApoio[ap] : null;
        renderizarPainelDetalheApoio(ap, dadosArea);
      });
    }

    // Carregar Segmentos
    if (evento.segmento && Array.isArray(evento.segmento)) {
      if (evento.segmento.includes('Todos os Segmentos')) {
        todosSegmentosMarcado = true;
        chkTodosSegmentos.checked = true;
        TODAS_TURMAS.forEach(t => turmasSelecionadas.add(t));
        treeGruposContainer.querySelectorAll('.chk-turma').forEach(cb => cb.checked = true);
      } else {
        evento.segmento.forEach(t => {
          turmasSelecionadas.add(t);
          const cb = treeGruposContainer.querySelector(`input[value="${t}"]`);
          if (cb) cb.checked = true;
        });
      }
    }
  } else {
    // Modo Novo Evento
    modalFormTitulo.innerHTML = '<i class="fa-solid fa-calendar-plus"></i> Novo Evento';
    eventoIdInput.value = '';
    definirVisibilidadeEvento('publico');
    campoData.value = new Date().toISOString().split('T')[0];
    campoHoraInicio.value = '08:00';
    chkTemHoraFim.checked = false;
    containerHoraFim.style.display = 'none';
    campoHoraFim.value = '';
    if (wrapperChkRepetirDias) wrapperChkRepetirDias.style.display = 'block';
    atualizarSelectLocais([]);
    if (campoPublicoEsperado) campoPublicoEsperado.value = '';
    if (campoAbertoPor) campoAbertoPor.value = '';
    if (campoResponsavel) campoResponsavel.value = '';
  }

  if (alertaConflitoHorario) alertaConflitoHorario.style.display = 'none';
  if (alertaAntecedenciaApoio) alertaAntecedenciaApoio.style.display = 'none';
  campoLocal.style.borderColor = '';
  if (campoLocalOutro) campoLocalOutro.style.borderColor = '';
  campoHoraInicio.style.borderColor = '';
  if (campoHoraFim) campoHoraFim.style.borderColor = '';

  atualizarResumoRepeticao();
  atualizarContadorSegmentos();
  validarAntecedenciaApoioEmTempoReal();
  modalFormEvento.classList.add('active');
  document.body.style.overflow = 'hidden';
}

function formatarHoraParaInput(horaStr) {
  if (!horaStr) return '08:00';
  const limpo = horaStr.trim().replace('h', ':');
  const partes = limpo.split(':');
  const h = String(partes[0] || '0').padStart(2, '0');
  const m = String(partes[1] || '00').padEnd(2, '0');
  return `${h}:${m}`;
}

function fecharModalForm() {
  modalFormEvento.classList.remove('active');
  document.body.style.overflow = '';
}

// Salva o Evento no Firestore (ou localmente se não configurado)
async function salvarEvento(e) {
  e.preventDefault();

  const id = eventoIdInput.value;
  const assunto = campoAssunto.value.trim();
  const data = campoData.value;
  const horaInicio = campoHoraInicio.value;
  const temHoraFim = chkTemHoraFim.checked;
  const horaFim = temHoraFim ? campoHoraFim.value : '';
  
  if (!horaInicio) {
    mostrarToast('Informe o horário de início do evento.', 'warning');
    return;
  }

  if (temHoraFim && !horaFim) {
    mostrarToast('Informe o horário de término ou desmarque a opção.', 'warning');
    return;
  }

  // Validação lógica do horário de término
  if (temHoraFim && horaFim) {
    const minInicio = converterHoraParaMinutos(horaInicio);
    const minFim = converterHoraParaMinutos(horaFim);
    if (minFim !== null && minInicio !== null && minFim <= minInicio) {
      mostrarToast('O horário de término deve ser posterior ao horário de início.', 'warning');
      validarConflitoEmTempoReal();
      return;
    }
  }

  if (localOutroSelecionado && (!campoLocalOutro || !campoLocalOutro.value.trim())) {
    mostrarToast('Digite o nome do local externo/personalizado ou desmarque a opção "Outros".', 'warning');
    if (campoLocalOutro) campoLocalOutro.focus();
    return;
  }

  const locais = obterLocaisSelecionados();
  const local = locais.join(', ');
  if (locais.length === 0) {
    mostrarToast('Selecione ao menos um local/espaço para o evento.', 'warning');
    return;
  }

  // Repetição por múltiplos dias (período)
  const ehRepeticao = !id && chkRepetirDias && chkRepetirDias.checked;
  const dataFim = campoDataFim ? campoDataFim.value : '';
  const radioUteis = document.querySelector('input[name="opcao-repeticao-dias"]:checked');
  const apenasUteis = radioUteis ? radioUteis.value === 'uteis' : false;
  let datasPeriodo = [data];

  if (ehRepeticao) {
    if (!dataFim) {
      mostrarToast('Informe a data final do período de repetição.', 'warning');
      if (campoDataFim) campoDataFim.focus();
      return;
    }
    if (dataFim < data) {
      mostrarToast('A data final não pode ser anterior à data inicial.', 'warning');
      if (campoDataFim) campoDataFim.focus();
      return;
    }
    datasPeriodo = gerarDatasPeriodo(data, dataFim, apenasUteis);
    if (datasPeriodo.length === 0) {
      mostrarToast('Nenhum dia válido encontrado no período selecionado.', 'warning');
      return;
    }
  }

  // =========================================================================
  // VALIDAÇÃO MANDATÓRIA DE CONFLITO DE ESPAÇO E HORÁRIO (MÍNIMO 30 MINUTOS)
  // =========================================================================
  const candidato = {
    id: id || '',
    assunto,
    data,
    horaInicio,
    horaFim: temHoraFim ? horaFim : '',
    temHoraFim,
    local,
    locais
  };

  if (ehRepeticao && datasPeriodo.length > 1) {
    const conflito = encontrarConflitoPeriodo(candidato, datasPeriodo, eventosAdmin, locaisCadastrados);
    if (conflito) {
      mostrarToast(conflito.mensagem || `Conflito de Horário no dia ${formatarDataBadge(conflito.data).dia}/${formatarDataBadge(conflito.data).mes}! O local "${conflito.local}" já está ocupado por "${conflito.assuntoConflitante}" (${conflito.horarioOcupado}).`, 'error');
      validarConflitoEmTempoReal();
      return;
    }
  } else {
    const conflito = encontrarConflito(candidato, eventosAdmin, locaisCadastrados);
    if (conflito) {
      mostrarToast(conflito.mensagem || `Conflito de Horário! O local "${conflito.local}" já está reservado para o evento "${conflito.assuntoConflitante}" das ${conflito.horarioOcupado}.`, 'error');
      validarConflitoEmTempoReal();
      return;
    }
  }

  // =========================================================================
  // VALIDAÇÃO MANDATÓRIA DE ANTECEDÊNCIA MÍNIMA DE 5 DIAS PARA ÁREAS DE APOIO
  // =========================================================================
  let excecaoAutorizada = false;
  if (apoiosSelecionados.size > 0 && data) {
    const dias = calcularDiasAntecedencia(data);
    if (dias < 5) {
      if (usuarioTemPermissaoExcecao()) {
        excecaoAutorizada = true;
      } else {
        const minData = obterDataMinimaApoio(5);
        mostrarToast(`Prazo insuficiente! Eventos com áreas de apoio (Copa, Audiovisual, Manutenção, etc.) exigem no mínimo 5 dias de antecedência. Seu usuário não tem autorização para exceções. Data mínima: ${minData.formatada}.`, 'error');
        validarAntecedenciaApoioEmTempoReal();
        if (campoData) campoData.focus();
        return;
      }
    }
  }

  const horarioConsolidado = (temHoraFim && horaFim) ? `${horaInicio} às ${horaFim}` : horaInicio;
  const publicoEsperado = campoPublicoEsperado.value ? Number(campoPublicoEsperado.value) : null;
  const abertoPor = campoAbertoPor ? campoAbertoPor.value.trim() : '';
  const responsavel = campoResponsavel ? campoResponsavel.value.trim() : '';
  const observacoes = campoObservacoes.value.trim();

  const ehInterno = visibilidadeEventoSelecionada === 'interno';

  // Validação dos Segmentos
  let segmentoArray = [];
  if (todosSegmentosMarcado) {
    segmentoArray = ['Todos os Segmentos'];
  } else if (turmasSelecionadas.size > 0) {
    segmentoArray = Array.from(turmasSelecionadas);
  } else if (ehInterno) {
    segmentoArray = [];
  } else {
    mostrarToast('Por favor, selecione ao menos um segmento ou turma.', 'warning');
    return;
  }

  const apoioArray = Array.from(apoiosSelecionados);
  const detalhesApoioObj = coletarDetalhesApoio();

  const payload = {
    assunto,
    data,
    horaInicio,
    horaFim: temHoraFim ? horaFim : '',
    temHoraFim,
    horario: horarioConsolidado,
    local,
    locais,
    publicoEsperado,
    abertoPor,
    responsavel,
    apoio: apoioArray,
    detalhesApoio: detalhesApoioObj,
    segmento: segmentoArray,
    observacoes,
    visibilidade: ehInterno ? 'interno' : 'publico',
    tipoRegistro: ehInterno ? 'reserva_sala' : 'evento_publico',
    excecaoPrazoAutorizada: excecaoAutorizada,
    excecaoAutorizadaPor: excecaoAutorizada ? (usuarioAtual?.email || 'admin') : null,
    atualizadoEm: new Date().toISOString()
  };

  const btnSalvar = document.getElementById('btn-salvar-evento');
  btnSalvar.disabled = true;
  btnSalvar.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Salvando...';

  try {
    if (isFirebaseConfigured() && db) {
      if (id) {
        // Atualizar
        await updateDoc(doc(db, 'eventos', id), payload);
        mostrarToast('Evento atualizado com sucesso!', 'success');
      } else if (ehRepeticao && datasPeriodo.length > 1) {
        // Criar múltiplos eventos com batch no Firestore (1 requisição atômica, 100% plano gratuito)
        const batch = writeBatch(db);
        const grupoId = 'rep_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7);
        const totalDias = datasPeriodo.length;

        datasPeriodo.forEach((dt, idx) => {
          const dataIso = typeof dt === 'string' ? dt : dt.dataIso;
          const docRef = doc(collection(db, 'eventos'));
          batch.set(docRef, {
            ...payload,
            data: dataIso,
            periodoRepeticao: {
              grupoId,
              dataInicio: data,
              dataFim: dataFim,
              diaAtual: idx + 1,
              totalDias,
              tipo: apenasUteis ? 'uteis' : 'todos'
            },
            criadoEm: new Date().toISOString()
          });
        });

        await batch.commit();
        mostrarToast(`Evento cadastrado com sucesso em todos os ${totalDias} dias!`, 'success');
      } else {
        // Criar único
        payload.criadoEm = new Date().toISOString();
        await addDoc(collection(db, 'eventos'), payload);
        mostrarToast('Novo evento cadastrado com sucesso!', 'success');
      }
    } else {
      if (id) {
        const index = eventosLocais.findIndex(ev => ev.id === id);
        if (index !== -1) eventosLocais[index] = { id, ...payload };
      } else if (ehRepeticao && datasPeriodo.length > 1) {
        const grupoId = 'rep_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7);
        const totalDias = datasPeriodo.length;

        datasPeriodo.forEach((dt, idx) => {
          const dataIso = typeof dt === 'string' ? dt : dt.dataIso;
          eventosLocais.push({
            id: `local-${Date.now()}-${idx}`,
            ...payload,
            data: dataIso,
            periodoRepeticao: {
              grupoId,
              dataInicio: data,
              dataFim: dataFim,
              diaAtual: idx + 1,
              totalDias,
              tipo: apenasUteis ? 'uteis' : 'todos'
            },
            criadoEm: new Date().toISOString()
          });
        });
        mostrarToast(`Evento cadastrado em ${totalDias} dias (Modo Demo)!`, 'success');
      } else {
        eventosLocais.push({ id: `local-${Date.now()}`, ...payload });
        mostrarToast('Evento salvo localmente (Modo Demo)', 'success');
      }
      eventosAdmin = [...eventosLocais];
      renderizarEventosAdmin();
    }

    fecharModalForm();
  } catch (error) {
    console.error("Erro ao salvar evento:", error);
    mostrarToast('Erro ao salvar o evento. Verifique as permissões.', 'error');
  } finally {
    btnSalvar.disabled = false;
    btnSalvar.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Salvar Evento';
  }
}

/* ==========================================================================
   GESTÃO DIRETA DE RESERVAS DE SALAS / ESPAÇOS
   ========================================================================== */

function preencherSelectLocaisReserva(valorSelecionado = '') {
  if (!reservaCampoLocal) return;
  const valorAtual = valorSelecionado || reservaCampoLocal.value;

  reservaCampoLocal.innerHTML = '<option value="">Selecione uma sala/espaço...</option>';

  locaisCadastrados.forEach(loc => {
    const opt = document.createElement('option');
    opt.value = loc.nome;
    opt.textContent = loc.nome;
    reservaCampoLocal.appendChild(opt);
  });

  if (valorAtual && !locaisCadastrados.some(l => l.nome === valorAtual)) {
    const optCustom = document.createElement('option');
    optCustom.value = valorAtual;
    optCustom.textContent = valorAtual;
    reservaCampoLocal.appendChild(optCustom);
  }

  if (valorAtual) {
    reservaCampoLocal.value = valorAtual;
  }
}

function abrirModalReservaSala(reserva = null) {
  if (!modalReservaSala) return;

  preencherSelectLocaisReserva();

  // Resetar campos de repetição de reserva
  if (reservaChkRepetirDias) reservaChkRepetirDias.checked = false;
  if (reservaContainerRepeticaoDias) reservaContainerRepeticaoDias.style.display = 'none';
  if (reservaCampoDataFim) reservaCampoDataFim.value = '';
  if (reservaLabelCampoData) reservaLabelCampoData.textContent = 'Data da Reserva';
  const radioReservaTodos = document.querySelector('input[name="reserva-opcao-repeticao-dias"][value="todos"]');
  if (radioReservaTodos) radioReservaTodos.checked = true;

  if (reserva) {
    modalReservaTitulo.innerHTML = '<i class="fa-solid fa-pen-to-square" style="color: #A5B4FC;"></i> Editar Reserva de Sala / Espaço';
    reservaSalaId.value = reserva.id || '';
    if (reservaCampoLocal) reservaCampoLocal.value = reserva.local || '';
    if (reservaCampoData) reservaCampoData.value = reserva.data || '';
    
    // Ocultar toggle de repetição na edição de reserva específica já existente
    if (reservaWrapperChkRepetirDias) reservaWrapperChkRepetirDias.style.display = 'none';

    // Horário
    const intervalo = calcularIntervaloEvento(reserva);
    if (reservaHoraInicio) reservaHoraInicio.value = formatarHoraParaInput(reserva.horaInicio || (intervalo ? intervalo.horaInicioFormatada : '08:00'));
    
    if (reserva.temHoraFim && reserva.horaFim) {
      if (reservaChkTemHoraFim) reservaChkTemHoraFim.checked = true;
      if (reservaContainerHoraFim) reservaContainerHoraFim.style.display = 'block';
      if (reservaHoraFim) reservaHoraFim.value = formatarHoraParaInput(reserva.horaFim);
    } else {
      if (reservaChkTemHoraFim) reservaChkTemHoraFim.checked = false;
      if (reservaContainerHoraFim) reservaContainerHoraFim.style.display = 'none';
      if (reservaHoraFim) reservaHoraFim.value = '';
    }

    if (reservaCampoMotivo) reservaCampoMotivo.value = reserva.assunto || '';
    if (reservaCampoAbertoPor) reservaCampoAbertoPor.value = reserva.abertoPor || '';
    if (reservaCampoResponsavel) reservaCampoResponsavel.value = reserva.responsavel || '';
    if (reservaCampoPublico) reservaCampoPublico.value = reserva.publicoEsperado || '';
    if (reservaCampoObservacoes) reservaCampoObservacoes.value = reserva.observacoes || '';
  } else {
    modalReservaTitulo.innerHTML = '<i class="fa-solid fa-door-open" style="color: #A5B4FC;"></i> Reservar Sala / Espaço';
    reservaSalaId.value = '';
    if (reservaWrapperChkRepetirDias) reservaWrapperChkRepetirDias.style.display = 'block';
    if (reservaCampoLocal) reservaCampoLocal.value = '';
    if (reservaCampoData) reservaCampoData.value = new Date().toISOString().split('T')[0];
    if (reservaHoraInicio) reservaHoraInicio.value = '08:00';
    if (reservaChkTemHoraFim) reservaChkTemHoraFim.checked = false;
    if (reservaContainerHoraFim) reservaContainerHoraFim.style.display = 'none';
    if (reservaHoraFim) reservaHoraFim.value = '';
    if (reservaCampoMotivo) reservaCampoMotivo.value = '';
    if (reservaCampoAbertoPor) reservaCampoAbertoPor.value = '';
    if (reservaCampoResponsavel) reservaCampoResponsavel.value = '';
    if (reservaCampoPublico) reservaCampoPublico.value = '';
    if (reservaCampoObservacoes) reservaCampoObservacoes.value = '';
  }

  if (reservaAlertaConflito) reservaAlertaConflito.style.display = 'none';
  if (reservaCampoLocal) reservaCampoLocal.style.borderColor = '';
  if (reservaHoraInicio) reservaHoraInicio.style.borderColor = '';
  if (reservaHoraFim) reservaHoraFim.style.borderColor = '';

  reservaAtualizarResumoRepeticao();
  modalReservaSala.classList.add('active');
  document.body.style.overflow = 'hidden';
}

function fecharModalReservaSala() {
  if (modalReservaSala) {
    modalReservaSala.classList.remove('active');
  }
  document.body.style.overflow = '';
}

function validarConflitoReservaSalaEmTempoReal() {
  if (!reservaAlertaConflito || !reservaTextoConflito) return null;

  const id = reservaSalaId ? reservaSalaId.value : '';
  const data = reservaCampoData ? reservaCampoData.value : '';
  const horaInicio = reservaHoraInicio ? reservaHoraInicio.value : '';
  const temHoraFim = reservaChkTemHoraFim ? reservaChkTemHoraFim.checked : false;
  const horaFim = temHoraFim && reservaHoraFim ? reservaHoraFim.value : '';
  const local = reservaCampoLocal ? reservaCampoLocal.value.trim() : '';

  if (reservaCampoLocal) reservaCampoLocal.style.borderColor = '';
  if (reservaHoraInicio) reservaHoraInicio.style.borderColor = '';
  if (reservaHoraFim) reservaHoraFim.style.borderColor = '';

  if (!data || !horaInicio || !local) {
    reservaAlertaConflito.style.display = 'none';
    return null;
  }

  if (temHoraFim && horaFim) {
    const minInicio = converterHoraParaMinutos(horaInicio);
    const minFim = converterHoraParaMinutos(horaFim);
    if (minFim !== null && minInicio !== null && minFim <= minInicio) {
      reservaTextoConflito.innerHTML = `<strong>Atenção ao horário:</strong> O horário de término (${horaFim}) deve ser posterior ao horário de início (${horaInicio}).`;
      reservaAlertaConflito.style.display = 'block';
      if (reservaHoraFim) reservaHoraFim.style.borderColor = '#EF4444';
      return { erroLogico: true };
    }
  }

  const candidato = {
    id: id || '',
    data,
    horaInicio,
    horaFim,
    temHoraFim,
    local
  };

  const ehRepeticao = !id && reservaChkRepetirDias && reservaChkRepetirDias.checked;
  const dataFim = reservaCampoDataFim ? reservaCampoDataFim.value : '';
  const radioUteis = document.querySelector('input[name="reserva-opcao-repeticao-dias"]:checked');
  const apenasUteis = radioUteis ? radioUteis.value === 'uteis' : false;

  let conflito = null;
  if (ehRepeticao && dataFim && dataFim >= data) {
    const datas = gerarDatasPeriodo(data, dataFim, apenasUteis);
    if (datas.length > 0) {
      conflito = encontrarConflitoPeriodo(candidato, datas, eventosAdmin, locaisCadastrados);
    }
  } else {
    conflito = encontrarConflito(candidato, eventosAdmin, locaisCadastrados);
  }

  if (conflito) {
    if (conflito.ehSalaVinculada) {
      reservaTextoConflito.innerHTML = `
        <div style="display: flex; gap: 0.5rem; align-items: flex-start;">
          <i class="fa-solid fa-link" style="color: #DC2626; margin-top: 0.2rem; font-size: 1.1rem;"></i>
          <div>
            <strong>Conflito em Espaço Compartilhado / Vinculado!</strong><br>
            A sala <strong>"${conflito.localSolicitado || candidato.local}"</strong> possui divisão/vínculo com <strong>"${conflito.local}"</strong>, que já está ocupada no dia <strong>${formatarDataExtenso(conflito.data)}</strong> pelo evento/reserva <strong>"${conflito.assuntoConflitante}"</strong> (${conflito.horarioOcupado}).
          </div>
        </div>
      `;
    } else {
      reservaTextoConflito.innerHTML = `
        O espaço <strong>"${conflito.local}"</strong> já está reservado no dia <strong>${formatarDataExtenso(conflito.data)}</strong> pelo evento/reserva <strong>"${conflito.assuntoConflitante}"</strong> (${conflito.horarioOcupado}).
      `;
    }
    reservaAlertaConflito.style.display = 'block';
    if (reservaCampoLocal) reservaCampoLocal.style.borderColor = '#EF4444';
    if (reservaHoraInicio) reservaHoraInicio.style.borderColor = '#EF4444';
    return conflito;
  } else {
    reservaAlertaConflito.style.display = 'none';
    return null;
  }
}

async function salvarReservaSala(e) {
  e.preventDefault();

  const id = reservaSalaId ? reservaSalaId.value : '';
  const local = reservaCampoLocal ? reservaCampoLocal.value.trim() : '';
  const data = reservaCampoData ? reservaCampoData.value : '';
  const horaInicio = reservaHoraInicio ? reservaHoraInicio.value : '';
  const temHoraFim = reservaChkTemHoraFim ? reservaChkTemHoraFim.checked : false;
  const horaFim = temHoraFim && reservaHoraFim ? reservaHoraFim.value : '';
  const motivo = reservaCampoMotivo ? reservaCampoMotivo.value.trim() : '';
  const abertoPor = reservaCampoAbertoPor ? reservaCampoAbertoPor.value.trim() : '';
  const responsavel = reservaCampoResponsavel ? reservaCampoResponsavel.value.trim() : '';
  const publico = reservaCampoPublico && reservaCampoPublico.value ? Number(reservaCampoPublico.value) : null;
  const observacoes = reservaCampoObservacoes ? reservaCampoObservacoes.value.trim() : '';

  if (!local) {
    mostrarToast('Selecione o local/sala para a reserva.', 'warning');
    return;
  }
  if (!data) {
    mostrarToast('Informe a data da reserva.', 'warning');
    return;
  }
  if (!horaInicio) {
    mostrarToast('Informe o horário de início.', 'warning');
    return;
  }
  if (temHoraFim && !horaFim) {
    mostrarToast('Informe o horário de término ou desmarque a opção.', 'warning');
    return;
  }
  if (temHoraFim && horaFim) {
    const minInicio = converterHoraParaMinutos(horaInicio);
    const minFim = converterHoraParaMinutos(horaFim);
    if (minFim !== null && minInicio !== null && minFim <= minInicio) {
      mostrarToast('O horário de término deve ser posterior ao horário de início.', 'warning');
      validarConflitoReservaSalaEmTempoReal();
      return;
    }
  }
  if (!motivo) {
    mostrarToast('Informe o motivo / finalidade da reserva da sala.', 'warning');
    return;
  }

  // Repetição por múltiplos dias na reserva
  const ehRepeticao = !id && reservaChkRepetirDias && reservaChkRepetirDias.checked;
  const dataFim = reservaCampoDataFim ? reservaCampoDataFim.value : '';
  const radioUteis = document.querySelector('input[name="reserva-opcao-repeticao-dias"]:checked');
  const apenasUteis = radioUteis ? radioUteis.value === 'uteis' : false;
  let datasPeriodo = [data];

  if (ehRepeticao) {
    if (!dataFim) {
      mostrarToast('Informe a data final do período de repetição da reserva.', 'warning');
      if (reservaCampoDataFim) reservaCampoDataFim.focus();
      return;
    }
    if (dataFim < data) {
      mostrarToast('A data final não pode ser anterior à data inicial.', 'warning');
      if (reservaCampoDataFim) reservaCampoDataFim.focus();
      return;
    }
    datasPeriodo = gerarDatasPeriodo(data, dataFim, apenasUteis);
    if (datasPeriodo.length === 0) {
      mostrarToast('Nenhum dia válido encontrado no período selecionado.', 'warning');
      return;
    }
  }

  // Validação de conflito de reserva (regra mandatória do mínimo de 30 minutos)
  const candidato = {
    id: id || '',
    assunto: motivo,
    data,
    horaInicio,
    horaFim: temHoraFim ? horaFim : '',
    temHoraFim,
    local
  };

  if (ehRepeticao && datasPeriodo.length > 1) {
    const conflito = encontrarConflitoPeriodo(candidato, datasPeriodo, eventosAdmin, locaisCadastrados);
    if (conflito) {
      mostrarToast(conflito.mensagem || `Conflito de Horário no dia ${formatarDataBadge(conflito.data).dia}/${formatarDataBadge(conflito.data).mes}! A sala "${conflito.local}" já está ocupada por "${conflito.assuntoConflitante}" (${conflito.horarioOcupado}).`, 'error');
      validarConflitoReservaSalaEmTempoReal();
      return;
    }
  } else {
    const conflito = encontrarConflito(candidato, eventosAdmin, locaisCadastrados);
    if (conflito) {
      mostrarToast(conflito.mensagem || `Conflito de Horário! O local "${conflito.local}" já está reservado no intervalo das ${conflito.horarioOcupado} para "${conflito.assuntoConflitante}".`, 'error');
      validarConflitoReservaSalaEmTempoReal();
      return;
    }
  }

  const horarioConsolidado = (temHoraFim && horaFim) ? `${horaInicio} às ${horaFim}` : horaInicio;

  const payload = {
    assunto: motivo,
    data,
    horaInicio,
    horaFim: temHoraFim ? horaFim : '',
    temHoraFim,
    horario: horarioConsolidado,
    local,
    publicoEsperado: publico,
    abertoPor,
    responsavel,
    observacoes,
    tipoRegistro: 'reserva_sala',
    segmento: [],
    apoio: [],
    detalhesApoio: {},
    atualizadoEm: new Date().toISOString()
  };

  const btnSalvar = document.getElementById('btn-salvar-reserva-sala');
  if (btnSalvar) {
    btnSalvar.disabled = true;
    btnSalvar.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Salvando...';
  }

  try {
    if (isFirebaseConfigured() && db) {
      if (id) {
        await updateDoc(doc(db, 'eventos', id), payload);
        mostrarToast(`Reserva do local "${local}" atualizada com sucesso!`, 'success');
      } else if (ehRepeticao && datasPeriodo.length > 1) {
        const batch = writeBatch(db);
        const grupoId = 'rep_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7);
        const totalDias = datasPeriodo.length;

        datasPeriodo.forEach((dt, idx) => {
          const dataIso = typeof dt === 'string' ? dt : dt.dataIso;
          const docRef = doc(collection(db, 'eventos'));
          batch.set(docRef, {
            ...payload,
            data: dataIso,
            periodoRepeticao: {
              grupoId,
              dataInicio: data,
              dataFim: dataFim,
              diaAtual: idx + 1,
              totalDias,
              tipo: apenasUteis ? 'uteis' : 'todos'
            },
            criadoEm: new Date().toISOString()
          });
        });

        await batch.commit();
        mostrarToast(`Sala "${local}" reservada com sucesso para todos os ${totalDias} dias!`, 'success');
      } else {
        payload.criadoEm = new Date().toISOString();
        await addDoc(collection(db, 'eventos'), payload);
        mostrarToast(`Sala "${local}" reservada com sucesso!`, 'success');
      }
    } else {
      if (id) {
        const index = eventosLocais.findIndex(ev => ev.id === id);
        if (index !== -1) eventosLocais[index] = { id, ...payload };
      } else if (ehRepeticao && datasPeriodo.length > 1) {
        const grupoId = 'rep_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7);
        const totalDias = datasPeriodo.length;

        datasPeriodo.forEach((dt, idx) => {
          const dataIso = typeof dt === 'string' ? dt : dt.dataIso;
          eventosLocais.push({
            id: `local-${Date.now()}-${idx}`,
            ...payload,
            data: dataIso,
            periodoRepeticao: {
              grupoId,
              dataInicio: data,
              dataFim: dataFim,
              diaAtual: idx + 1,
              totalDias,
              tipo: apenasUteis ? 'uteis' : 'todos'
            },
            criadoEm: new Date().toISOString()
          });
        });
        mostrarToast(`Sala "${local}" reservada em ${totalDias} dias (Modo Demo)!`, 'success');
      } else {
        eventosLocais.push({ id: `local-${Date.now()}`, ...payload });
        mostrarToast(`Sala "${local}" reservada localmente (Modo Demo)!`, 'success');
      }
      eventosAdmin = [...eventosLocais];
      renderizarEventosAdmin();
    }

    fecharModalReservaSala();
  } catch (error) {
    console.error("Erro ao salvar reserva de sala:", error);
    mostrarToast('Erro ao salvar reserva de sala.', 'error');
  } finally {
    if (btnSalvar) {
      btnSalvar.disabled = false;
      btnSalvar.innerHTML = '<i class="fa-solid fa-check"></i> Salvar Reserva';
    }
  }
}

/* ==========================================================================
   EXCLUSÃO DE EVENTOS
   ========================================================================== */

function abrirModalDelete(evento) {
  eventoParaExcluir = evento;
  deleteEventoNome.textContent = `"${evento.assunto}"`;

  if (inputMotivoDelete) {
    inputMotivoDelete.value = '';
    inputMotivoDelete.style.borderColor = '#FCA5A5';
  }
  if (erroMotivoDelete) {
    erroMotivoDelete.style.display = 'none';
  }

  const ehCancelado = isEventoCancelado(evento);
  const wrapperMotivo = inputMotivoDelete ? inputMotivoDelete.closest('.form-group') : null;

  if (ehCancelado) {
    if (wrapperMotivo) wrapperMotivo.style.display = 'none';
    if (btnConfirmarDelete) {
      btnConfirmarDelete.innerHTML = '<i class="fa-solid fa-trash-can"></i> Excluir Definitivamente';
    }
  } else {
    if (wrapperMotivo) wrapperMotivo.style.display = 'block';
    if (btnConfirmarDelete) {
      btnConfirmarDelete.innerHTML = '<i class="fa-solid fa-trash"></i> Confirmar Exclusão';
    }
  }

  if (evento.periodoRepeticao && evento.periodoRepeticao.grupoId) {
    if (containerOpcoesDeleteRepeticao) {
      containerOpcoesDeleteRepeticao.style.display = 'block';
      const radioUnico = document.querySelector('input[name="opcao-delete-serie"][value="unico"]');
      if (radioUnico) radioUnico.checked = true;
      if (labelDeleteApenasEste) {
        labelDeleteApenasEste.textContent = `Excluir apenas o agendamento deste dia (${formatarDataBadge(evento.data).dia}/${formatarDataBadge(evento.data).mes})`;
      }
      if (labelDeleteTodosSerie) {
        labelDeleteTodosSerie.textContent = `Excluir todos os ${evento.periodoRepeticao.totalDias} dias deste período (${formatarDataBadge(evento.periodoRepeticao.dataInicio).dia}/${formatarDataBadge(evento.periodoRepeticao.dataInicio).mes} a ${formatarDataBadge(evento.periodoRepeticao.dataFim).dia}/${formatarDataBadge(evento.periodoRepeticao.dataFim).mes})`;
      }
    }
  } else {
    if (containerOpcoesDeleteRepeticao) {
      containerOpcoesDeleteRepeticao.style.display = 'none';
    }
  }

  modalConfirmDelete.classList.add('active');
  document.body.style.overflow = 'hidden';

  if (!ehCancelado && inputMotivoDelete) {
    setTimeout(() => inputMotivoDelete.focus(), 150);
  }
}

function fecharModalDelete() {
  modalConfirmDelete.classList.remove('active');
  eventoParaExcluir = null;
  if (inputMotivoDelete) {
    inputMotivoDelete.value = '';
    inputMotivoDelete.style.borderColor = '';
  }
  if (erroMotivoDelete) {
    erroMotivoDelete.style.display = 'none';
  }
  if (containerOpcoesDeleteRepeticao) {
    containerOpcoesDeleteRepeticao.style.display = 'none';
  }
  document.body.style.overflow = '';
}

async function executarExclusao() {
  if (!eventoParaExcluir) return;

  const ehCancelado = isEventoCancelado(eventoParaExcluir);

  // Validação obrigatória do motivo caso não seja já um cancelado definitivo
  let motivo = '';
  if (!ehCancelado) {
    motivo = inputMotivoDelete ? inputMotivoDelete.value.trim() : '';
    if (!motivo) {
      if (erroMotivoDelete) erroMotivoDelete.style.display = 'block';
      if (inputMotivoDelete) {
        inputMotivoDelete.style.borderColor = '#EF4444';
        inputMotivoDelete.focus();
      }
      return;
    }
  }

  const radio = document.querySelector('input[name="opcao-delete-serie"]:checked');
  const opcaoExcluir = radio ? radio.value : 'unico';
  const ehSerie = Boolean(eventoParaExcluir.periodoRepeticao && eventoParaExcluir.periodoRepeticao.grupoId);

  btnConfirmarDelete.disabled = true;
  btnConfirmarDelete.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Processando...';

  // Extrai nome.sobrenome a partir do e-mail do usuário autenticado
  const emailUsuario = (usuarioAtual && usuarioAtual.email) ? usuarioAtual.email : '';
  const nomeSobrenome = extrairNomeSobrenomeEmail(emailUsuario || 'admin');
  const agoraIso = new Date().toISOString();

  const payloadCancelamento = {
    status: 'cancelado',
    forcarPassado: true,
    motivoExclusao: motivo,
    excluidoPor: nomeSobrenome,
    excluidoEmail: emailUsuario,
    excluidoEm: agoraIso,
    atualizadoEm: agoraIso
  };

  try {
    if (ehCancelado) {
      // Exclusão definitiva permanente do banco para item já cancelado
      if (isFirebaseConfigured() && db) {
        await deleteDoc(doc(db, 'eventos', eventoParaExcluir.id));
        mostrarToast('Evento removido permanentemente do banco.', 'success');
      } else {
        eventosLocais = eventosLocais.filter(ev => ev.id !== eventoParaExcluir.id);
        eventosAdmin = [...eventosLocais];
        renderizarEventosAdmin();
        mostrarToast('Evento removido permanentemente (local).', 'info');
      }
    } else if (ehSerie && opcaoExcluir === 'todos') {
      const grupoId = eventoParaExcluir.periodoRepeticao.grupoId;
      const eventosDaSerie = eventosAdmin.filter(e => e.periodoRepeticao && e.periodoRepeticao.grupoId === grupoId);

      if (isFirebaseConfigured() && db) {
        const batch = writeBatch(db);
        eventosDaSerie.forEach(ev => {
          batch.update(doc(db, 'eventos', ev.id), payloadCancelamento);
        });
        await batch.commit();
        mostrarToast(`Todos os ${eventosDaSerie.length} dias da série foram cancelados e arquivados no Histórico!`, 'success');
      } else {
        eventosLocais.forEach(ev => {
          if (ev.periodoRepeticao && ev.periodoRepeticao.grupoId === grupoId) {
            Object.assign(ev, payloadCancelamento);
          }
        });
        eventosAdmin = [...eventosLocais];
        renderizarEventosAdmin();
        mostrarToast(`Todos os ${eventosDaSerie.length} dias foram cancelados e arquivados no Histórico (local).`, 'info');
      }
    } else {
      // Exclusão/Cancelamento com motivo do evento único
      if (isFirebaseConfigured() && db) {
        await updateDoc(doc(db, 'eventos', eventoParaExcluir.id), payloadCancelamento);
        mostrarToast('Evento cancelado com sucesso e arquivado no Histórico!', 'success');
      } else {
        const index = eventosLocais.findIndex(ev => ev.id === eventoParaExcluir.id);
        if (index !== -1) {
          Object.assign(eventosLocais[index], payloadCancelamento);
        }
        eventosAdmin = [...eventosLocais];
        renderizarEventosAdmin();
        mostrarToast('Evento cancelado e arquivado no Histórico (local).', 'info');
      }
    }
    fecharModalDelete();
  } catch (error) {
    console.error("Erro ao cancelar/excluir evento:", error);
    mostrarToast('Falha ao processar cancelamento no banco.', 'error');
  } finally {
    btnConfirmarDelete.disabled = false;
    btnConfirmarDelete.innerHTML = '<i class="fa-solid fa-trash"></i> Confirmar Exclusão';
  }
}

/* ==========================================================================
   SISTEMA DE TOASTS
   ========================================================================== */

function mostrarToast(mensagem, tipo = 'info') {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const toast = document.createElement('div');
  toast.className = `toast toast-${tipo}`;

  let icone = 'fa-circle-info';
  if (tipo === 'success') icone = 'fa-circle-check';
  if (tipo === 'error') icone = 'fa-circle-exclamation';
  if (tipo === 'warning') icone = 'fa-triangle-exclamation';

  toast.innerHTML = `<i class="fa-solid ${icone}"></i> <span>${mensagem}</span>`;
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(100%)';
    toast.style.transition = 'all 0.3s ease';
    setTimeout(() => toast.remove(), 300);
  }, 4000);
}

/* ==========================================================================
   MÓDULO DE RELATÓRIO OPERACIONAL DE EVENTOS E LOGÍSTICA DE APOIO (PDF)
   ========================================================================== */

function extrairApoiosEvento(ev) {
  if (!ev) return [];
  if (Array.isArray(ev.apoio)) return ev.apoio;
  if (Array.isArray(ev.apoios)) return ev.apoios;
  if (ev.detalhesApoio && typeof ev.detalhesApoio === 'object') {
    return Object.keys(ev.detalhesApoio);
  }
  return [];
}

function extrairSegmentosEvento(ev) {
  if (!ev) return [];
  if (Array.isArray(ev.segmento)) return ev.segmento;
  if (Array.isArray(ev.segmentos)) return ev.segmentos;
  if (typeof ev.segmento === 'string' && ev.segmento) return [ev.segmento];
  if (typeof ev.segmentos === 'string' && ev.segmentos) return [ev.segmentos];
  return [];
}

function obterTodosEspacosDisponiveis() {
  const espacos = new Set();
  if (Array.isArray(LOCAIS_PADRAO)) {
    LOCAIS_PADRAO.forEach(loc => espacos.add(String(loc).trim()));
  }
  if (Array.isArray(locaisCadastrados)) {
    locaisCadastrados.forEach(loc => {
      if (loc && loc.nome) espacos.add(String(loc.nome).trim());
    });
  }
  if (Array.isArray(eventosAdmin)) {
    eventosAdmin.forEach(ev => {
      obterLocaisEvento(ev).forEach(loc => {
        if (loc) espacos.add(String(loc).trim());
      });
    });
  }
  return Array.from(espacos).filter(Boolean).sort((a, b) => a.localeCompare(b, 'pt-BR'));
}

function obterTodosSegmentosDisponiveis() {
  const lista = ['Todos os Segmentos'];
  if (Array.isArray(ARVORE_SEGMENTOS)) {
    ARVORE_SEGMENTOS.forEach(item => {
      if (item && item.nome && !lista.includes(item.nome)) {
        lista.push(item.nome);
      }
      if (item && Array.isArray(item.turmas)) {
        item.turmas.forEach(t => {
          if (!lista.includes(t)) lista.push(t);
        });
      }
    });
  }
  return lista;
}

function renderizarChipsRelatorio() {
  // 1. Áreas de Apoio
  if (relatorioChipsApoioContainer) {
    relatorioChipsApoioContainer.innerHTML = APOIOS_DISPONIVEIS.map(ap => {
      const isSel = relatorioApoiosSelecionados.has(ap.label);
      return `
        <button type="button" class="chip-filter-pill ${isSel ? 'selected' : ''}" data-apoio="${ap.label}">
          <i class="fa-solid fa-${ap.icon || 'handshake-angle'}"></i>
          <span>${ap.label}</span>
        </button>
      `;
    }).join('');

    relatorioChipsApoioContainer.querySelectorAll('[data-apoio]').forEach(btn => {
      btn.addEventListener('click', () => {
        const apoio = btn.dataset.apoio;
        if (relatorioApoiosSelecionados.has(apoio)) {
          relatorioApoiosSelecionados.delete(apoio);
          btn.classList.remove('selected');
        } else {
          relatorioApoiosSelecionados.add(apoio);
          btn.classList.add('selected');
        }
        atualizarPreviaRelatorio();
      });
    });
  }

  // 2. Locais / Espaços
  if (relatorioChipsLocaisContainer) {
    const locais = obterTodosEspacosDisponiveis();
    relatorioChipsLocaisContainer.innerHTML = locais.map(loc => {
      const isSel = relatorioLocaisSelecionados.has(loc);
      return `
        <button type="button" class="chip-filter-pill locais-chip ${isSel ? 'selected' : ''}" data-local="${loc}">
          <i class="fa-solid fa-location-dot"></i>
          <span>${loc}</span>
        </button>
      `;
    }).join('');

    relatorioChipsLocaisContainer.querySelectorAll('[data-local]').forEach(btn => {
      btn.addEventListener('click', () => {
        const loc = btn.dataset.local;
        if (relatorioLocaisSelecionados.has(loc)) {
          relatorioLocaisSelecionados.delete(loc);
          btn.classList.remove('selected');
        } else {
          relatorioLocaisSelecionados.add(loc);
          btn.classList.add('selected');
        }
        atualizarPreviaRelatorio();
      });
    });
  }

  // 3. Segmentos e Turmas
  if (relatorioChipsSegmentosContainer) {
    const segmentos = obterTodosSegmentosDisponiveis();
    relatorioChipsSegmentosContainer.innerHTML = segmentos.map(seg => {
      const isSel = relatorioSegmentosSelecionados.has(seg);
      const isTodos = seg === 'Todos os Segmentos';
      return `
        <button type="button" class="chip-filter-pill segmentos-chip ${isSel ? 'selected' : ''}" data-segmento="${seg}">
          <i class="fa-solid fa-${isTodos ? 'star' : 'users'}"></i>
          <span>${seg}</span>
        </button>
      `;
    }).join('');

    relatorioChipsSegmentosContainer.querySelectorAll('[data-segmento]').forEach(btn => {
      btn.addEventListener('click', () => {
        const seg = btn.dataset.segmento;
        if (relatorioSegmentosSelecionados.has(seg)) {
          relatorioSegmentosSelecionados.delete(seg);
          btn.classList.remove('selected');
        } else {
          relatorioSegmentosSelecionados.add(seg);
          btn.classList.add('selected');
        }
        atualizarPreviaRelatorio();
      });
    });
  }
}

function obterEventosFiltradosRelatorio() {
  const dataIni = relatorioDataInicio?.value ? relatorioDataInicio.value.trim() : '';
  const dataFim = relatorioDataFim?.value ? relatorioDataFim.value.trim() : '';
  const statusEl = document.querySelector('input[name="relatorio-status"]:checked');
  const statusFiltro = statusEl ? statusEl.value : 'ativos';

  const temFiltroApoio = relatorioApoiosSelecionados.size > 0;
  const temFiltroLocal = relatorioLocaisSelecionados.size > 0;
  const temFiltroSegmento = relatorioSegmentosSelecionados.size > 0;

  return eventosAdmin.filter(evento => {
    // 1. Filtro de Status
    const cancelado = isEventoCancelado(evento);
    if (statusFiltro === 'ativos' && cancelado) return false;
    if (statusFiltro === 'cancelados' && !cancelado) return false;

    // 2. Filtro de Período de Datas (apenas se data for informada)
    if (dataIni && evento.data && evento.data < dataIni) return false;
    if (dataFim && evento.data && evento.data > dataFim) return false;

    // 3. Filtro de Áreas de Apoio
    if (temFiltroApoio) {
      const apoiosEv = extrairApoiosEvento(evento);
      const matchApoio = apoiosEv.some(ap => {
        if (!ap) return false;
        const apStr = String(ap).trim().toLowerCase();
        return Array.from(relatorioApoiosSelecionados).some(sel => sel.trim().toLowerCase() === apStr);
      });
      if (!matchApoio) return false;
    }

    // 4. Filtro de Locais / Espaços
    if (temFiltroLocal) {
      const locaisEv = obterLocaisEvento(evento).map(l => l.trim().toLowerCase());
      const matchLocal = Array.from(relatorioLocaisSelecionados).some(sel => locaisEv.includes(sel.trim().toLowerCase()));
      if (!matchLocal) return false;
    }

    // 5. Filtro de Segmentos
    if (temFiltroSegmento) {
      const segsEv = extrairSegmentosEvento(evento);
      const ehTodos = evento.todosSegmentos || segsEv.includes('Todos os Segmentos');

      if (!ehTodos) {
        const matchSeg = segsEv.some(seg => {
          if (!seg) return false;
          const segLower = String(seg).trim().toLowerCase();
          for (const sel of relatorioSegmentosSelecionados) {
            if (sel.trim().toLowerCase() === segLower) return true;
          }
          // Verifica se o grupo pai (ex: Educação Infantil) está selecionado
          if (Array.isArray(ARVORE_SEGMENTOS)) {
            for (const item of ARVORE_SEGMENTOS) {
              const grupoSelecionado = Array.from(relatorioSegmentosSelecionados).some(sel => sel.trim().toLowerCase() === String(item.nome).trim().toLowerCase());
              if (grupoSelecionado && Array.isArray(item.turmas) && item.turmas.some(t => t.trim().toLowerCase() === segLower)) {
                return true;
              }
            }
          }
          return false;
        });
        if (!matchSeg) return false;
      }
    }

    return true;
  }).sort((a, b) => {
    if (a.data !== b.data) return (a.data || '').localeCompare(b.data || '');
    const hA = a.horaInicio || a.horario || '';
    const hB = b.horaInicio || b.horario || '';
    return hA.localeCompare(hB);
  });
}

function atualizarPreviaRelatorio() {
  if (relatorioBadgeApoios) {
    relatorioBadgeApoios.textContent = `${relatorioApoiosSelecionados.size} selecionada(s)`;
  }
  if (relatorioBadgeLocais) {
    relatorioBadgeLocais.textContent = `${relatorioLocaisSelecionados.size} selecionado(s)`;
  }
  if (relatorioBadgeSegmentos) {
    relatorioBadgeSegmentos.textContent = `${relatorioSegmentosSelecionados.size} selecionado(s)`;
  }

  const temCriterioObrigatorio = relatorioApoiosSelecionados.size > 0 || relatorioLocaisSelecionados.size > 0 || relatorioSegmentosSelecionados.size > 0;

  if (temCriterioObrigatorio && relatorioErroObrigatorio) {
    relatorioErroObrigatorio.style.display = 'none';
  }

  const eventosFiltrados = obterEventosFiltradosRelatorio();

  if (relatorioTotalEncontrados) {
    relatorioTotalEncontrados.textContent = `${eventosFiltrados.length} evento(s) correspondente(s)`;
  }

  if (relatorioResumoFiltrosTexto) {
    const partes = [];
    if (relatorioDataInicio?.value || relatorioDataFim?.value) {
      const ini = relatorioDataInicio?.value ? relatorioDataInicio.value.split('-').reverse().join('/') : 'Início';
      const fim = relatorioDataFim?.value ? relatorioDataFim.value.split('-').reverse().join('/') : 'Fim';
      partes.push(`Período: ${ini} a ${fim}`);
    }
    if (relatorioApoiosSelecionados.size > 0) {
      partes.push(`${relatorioApoiosSelecionados.size} Apoio(s)`);
    }
    if (relatorioLocaisSelecionados.size > 0) {
      partes.push(`${relatorioLocaisSelecionados.size} Espaço(s)`);
    }
    if (relatorioSegmentosSelecionados.size > 0) {
      partes.push(`${relatorioSegmentosSelecionados.size} Segmento(s)`);
    }

    if (!temCriterioObrigatorio) {
      relatorioResumoFiltrosTexto.innerHTML = '<span style="color: #DC2626; font-weight: 700;">⚠️ Selecione ao menos 1 critério (Apoio, Espaço ou Segmento)</span>';
    } else {
      relatorioResumoFiltrosTexto.textContent = partes.join(' • ') || 'Filtros aplicados';
    }
  }
}

function abrirModalRelatorio() {
  const modalEl = modalGerarRelatorio || document.getElementById('modal-gerar-relatorio');
  if (!modalEl) {
    console.error("Modal de relatório não encontrado no DOM!");
    return;
  }

  // Deixa o período livre por padrão para que o usuário veja todos os eventos da área selecionada.
  // Se quiser um período específico, pode usar os atalhos ou selecionar as datas.

  try {
    renderizarChipsRelatorio();
  } catch (err) {
    console.error("Erro ao renderizar chips do relatório:", err);
  }

  try {
    atualizarPreviaRelatorio();
  } catch (err) {
    console.error("Erro ao atualizar prévia do relatório:", err);
  }

  const erroEl = relatorioErroObrigatorio || document.getElementById('relatorio-erro-obrigatorio');
  if (erroEl) {
    erroEl.style.display = 'none';
  }

  modalEl.classList.add('active');
  document.body.style.overflow = 'hidden';
}

function fecharModalRelatorio() {
  const modalEl = modalGerarRelatorio || document.getElementById('modal-gerar-relatorio');
  if (!modalEl) return;
  modalEl.classList.remove('active');
  document.body.style.overflow = '';
  const erroEl = relatorioErroObrigatorio || document.getElementById('relatorio-erro-obrigatorio');
  if (erroEl) {
    erroEl.style.display = 'none';
  }
}

function configurarEventosRelatorio() {
  // 1. Listener direto no botão
  const btnRel = btnAbrirModalRelatorio || document.getElementById('btn-abrir-modal-relatorio');
  if (btnRel) {
    btnRel.addEventListener('click', (e) => {
      e.preventDefault();
      abrirModalRelatorio();
    });
  }

  // 2. Delegação global de clique para garantir abertura mesmo em caso de recriação de DOM
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('#btn-abrir-modal-relatorio');
    if (btn) {
      e.preventDefault();
      abrirModalRelatorio();
    }
  });

  // Expõe no escopo global para acesso direto se necessário
  window.abrirModalRelatorio = abrirModalRelatorio;

  if (btnFecharRelatorio) {
    btnFecharRelatorio.addEventListener('click', fecharModalRelatorio);
  }

  if (btnCancelarRelatorio) {
    btnCancelarRelatorio.addEventListener('click', fecharModalRelatorio);
  }

  if (modalGerarRelatorio) {
    modalGerarRelatorio.addEventListener('click', (e) => {
      if (e.target === modalGerarRelatorio) {
        fecharModalRelatorio();
      }
    });
  }

  // Inputs de data
  if (relatorioDataInicio) {
    relatorioDataInicio.addEventListener('change', atualizarPreviaRelatorio);
  }
  if (relatorioDataFim) {
    relatorioDataFim.addEventListener('change', atualizarPreviaRelatorio);
  }

  // Radio status
  document.querySelectorAll('input[name="relatorio-status"]').forEach(r => {
    r.addEventListener('change', atualizarPreviaRelatorio);
  });

  // Atalhos de datas
  const pad = n => String(n).padStart(2, '0');
  const formatIso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

  const btnHoje = document.getElementById('btn-rel-atalho-hoje');
  if (btnHoje) {
    btnHoje.addEventListener('click', () => {
      const hoje = formatIso(new Date());
      relatorioDataInicio.value = hoje;
      relatorioDataFim.value = hoje;
      atualizarPreviaRelatorio();
    });
  }

  const btnSemana = document.getElementById('btn-rel-atalho-esta-semana');
  if (btnSemana) {
    btnSemana.addEventListener('click', () => {
      const sem = obterIntervaloSemana(new Date(), 0);
      relatorioDataInicio.value = sem.segundaIso;
      relatorioDataFim.value = sem.domingoIso;
      atualizarPreviaRelatorio();
    });
  }

  const btn15Dias = document.getElementById('btn-rel-atalho-15-dias');
  if (btn15Dias) {
    btn15Dias.addEventListener('click', () => {
      const agora = new Date();
      const d15 = new Date();
      d15.setDate(d15.getDate() + 15);
      relatorioDataInicio.value = formatIso(agora);
      relatorioDataFim.value = formatIso(d15);
      atualizarPreviaRelatorio();
    });
  }

  const btnEsteMes = document.getElementById('btn-rel-atalho-este-mes');
  if (btnEsteMes) {
    btnEsteMes.addEventListener('click', () => {
      const agora = new Date();
      const ini = new Date(agora.getFullYear(), agora.getMonth(), 1);
      const fim = new Date(agora.getFullYear(), agora.getMonth() + 1, 0);
      relatorioDataInicio.value = formatIso(ini);
      relatorioDataFim.value = formatIso(fim);
      atualizarPreviaRelatorio();
    });
  }

  const btnProxMes = document.getElementById('btn-rel-atalho-prox-mes');
  if (btnProxMes) {
    btnProxMes.addEventListener('click', () => {
      const agora = new Date();
      const ini = new Date(agora.getFullYear(), agora.getMonth() + 1, 1);
      const fim = new Date(agora.getFullYear(), agora.getMonth() + 2, 0);
      relatorioDataInicio.value = formatIso(ini);
      relatorioDataFim.value = formatIso(fim);
      atualizarPreviaRelatorio();
    });
  }

  const btnLimpar = document.getElementById('btn-rel-atalho-limpar');
  if (btnLimpar) {
    btnLimpar.addEventListener('click', () => {
      relatorioDataInicio.value = '';
      relatorioDataFim.value = '';
      atualizarPreviaRelatorio();
    });
  }

  // Ações em lote: Apoios
  const btnMarcarTodosApoios = document.getElementById('btn-rel-marcar-todos-apoios');
  if (btnMarcarTodosApoios) {
    btnMarcarTodosApoios.addEventListener('click', () => {
      APOIOS_DISPONIVEIS.forEach(ap => relatorioApoiosSelecionados.add(ap.label));
      renderizarChipsRelatorio();
      atualizarPreviaRelatorio();
    });
  }

  const btnLimparApoios = document.getElementById('btn-rel-limpar-apoios');
  if (btnLimparApoios) {
    btnLimparApoios.addEventListener('click', () => {
      relatorioApoiosSelecionados.clear();
      renderizarChipsRelatorio();
      atualizarPreviaRelatorio();
    });
  }

  // Ações em lote: Locais
  const btnMarcarTodosLocais = document.getElementById('btn-rel-marcar-todos-locais');
  if (btnMarcarTodosLocais) {
    btnMarcarTodosLocais.addEventListener('click', () => {
      obterTodosEspacosDisponiveis().forEach(loc => relatorioLocaisSelecionados.add(loc));
      renderizarChipsRelatorio();
      atualizarPreviaRelatorio();
    });
  }

  const btnLimparLocais = document.getElementById('btn-rel-limpar-locais');
  if (btnLimparLocais) {
    btnLimparLocais.addEventListener('click', () => {
      relatorioLocaisSelecionados.clear();
      renderizarChipsRelatorio();
      atualizarPreviaRelatorio();
    });
  }

  // Ações em lote: Segmentos
  const btnMarcarTodosSeg = document.getElementById('btn-rel-marcar-todos-segmentos');
  if (btnMarcarTodosSeg) {
    btnMarcarTodosSeg.addEventListener('click', () => {
      obterTodosSegmentosDisponiveis().forEach(seg => relatorioSegmentosSelecionados.add(seg));
      renderizarChipsRelatorio();
      atualizarPreviaRelatorio();
    });
  }

  const btnLimparSeg = document.getElementById('btn-rel-limpar-segmentos');
  if (btnLimparSeg) {
    btnLimparSeg.addEventListener('click', () => {
      relatorioSegmentosSelecionados.clear();
      renderizarChipsRelatorio();
      atualizarPreviaRelatorio();
    });
  }

  // Botão Gerar Relatório PDF
  if (btnGerarRelatorioPdf) {
    btnGerarRelatorioPdf.addEventListener('click', executarGeracaoRelatorioPdf);
  }
}

function executarGeracaoRelatorioPdf() {
  // 1. Validação mandatória: ao menos um critério (Apoio, Espaço ou Segmento) deve estar selecionado
  const temFiltroObrigatorio = relatorioApoiosSelecionados.size > 0 || relatorioLocaisSelecionados.size > 0 || relatorioSegmentosSelecionados.size > 0;
  if (!temFiltroObrigatorio) {
    if (relatorioErroObrigatorio) {
      relatorioErroObrigatorio.style.display = 'flex';
      relatorioErroObrigatorio.classList.remove('shake-error');
      void relatorioErroObrigatorio.offsetWidth;
      relatorioErroObrigatorio.classList.add('shake-error');
      relatorioErroObrigatorio.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
    mostrarToast('Selecione pelo menos um critério: Área de Apoio, Espaço ou Segmento para gerar o relatório.', 'warning');
    return;
  }

  const eventosFiltrados = obterEventosFiltradosRelatorio();
  if (eventosFiltrados.length === 0) {
    mostrarToast('Nenhum evento localizado com os filtros selecionados.', 'warning');
    return;
  }

  // 2. Processa totais operacionais consolidados
  let totalPublico = 0;
  let totalFuncionariosGeral = 0;
  const funcionariosPorApoio = {};
  const eventosPorApoio = {};

  APOIOS_DISPONIVEIS.forEach(ap => {
    funcionariosPorApoio[ap.label] = 0;
    eventosPorApoio[ap.label] = 0;
  });

  eventosFiltrados.forEach(ev => {
    if (ev.publicoEsperado) {
      const pubNum = Number(ev.publicoEsperado);
      if (!isNaN(pubNum)) totalPublico += pubNum;
    }

    const apoiosEv = extrairApoiosEvento(ev);
    const detalhesEv = ev.detalhesApoio || {};

    apoiosEv.forEach(apNome => {
      if (!funcionariosPorApoio[apNome]) funcionariosPorApoio[apNome] = 0;
      if (!eventosPorApoio[apNome]) eventosPorApoio[apNome] = 0;

      eventosPorApoio[apNome]++;

      const det = detalhesEv[apNome] || {};
      const qtd = det.qtd ? Number(det.qtd) : 0;
      funcionariosPorApoio[apNome] += qtd;
      totalFuncionariosGeral += qtd;
    });
  });

  // Metadados do Relatório
  const dataEmissao = new Date().toLocaleString('pt-BR');
  const usuarioEmissor = usuarioAtual?.email ? extrairNomeSobrenomeEmail(usuarioAtual.email) : 'Administrador';
  const emailEmissor = usuarioAtual?.email || '';

  const dataIniStr = relatorioDataInicio?.value ? relatorioDataInicio.value.split('-').reverse().join('/') : '';
  const dataFimStr = relatorioDataFim?.value ? relatorioDataFim.value.split('-').reverse().join('/') : '';
  let periodoTexto = 'Todos os períodos (Sem restrição de data)';
  if (dataIniStr && dataFimStr) {
    periodoTexto = `${dataIniStr} até ${dataFimStr}`;
  } else if (dataIniStr) {
    periodoTexto = `A partir de ${dataIniStr}`;
  } else if (dataFimStr) {
    periodoTexto = `Até ${dataFimStr}`;
  }

  const apoiosFiltroTexto = relatorioApoiosSelecionados.size > 0 
    ? Array.from(relatorioApoiosSelecionados).join(', ') 
    : 'Todas as áreas de apoio';

  const locaisFiltroTexto = relatorioLocaisSelecionados.size > 0 
    ? Array.from(relatorioLocaisSelecionados).join(', ') 
    : 'Todos os espaços cadastrados';

  const segmentosFiltroTexto = relatorioSegmentosSelecionados.size > 0 
    ? Array.from(relatorioSegmentosSelecionados).join(', ') 
    : 'Todos os segmentos / turmas';

  const statusEl = document.querySelector('input[name="relatorio-status"]:checked');
  const statusFiltro = statusEl ? statusEl.value : 'ativos';
  const statusTexto = statusFiltro === 'ativos' ? 'Apenas Eventos Ativos' : (statusFiltro === 'cancelados' ? 'Apenas Cancelados' : 'Todos (Ativos + Cancelados)');

  // 3. Monta HTML do Relatório
  let cardsHtml = '';
  eventosFiltrados.forEach((ev, idx) => {
    const cancelado = isEventoCancelado(ev);
    const dataFormatada = formatarDataExtenso(ev.data);
    const horarioFormatado = ev.horario || (ev.horaInicio ? `${ev.horaInicio}${ev.horaFim ? ' às ' + ev.horaFim : ''}` : 'Horário não informado');
    const segsEv = extrairSegmentosEvento(ev);
    const ehTodosSegs = ev.todosSegmentos || segsEv.includes('Todos os Segmentos');

    const apoiosEv = extrairApoiosEvento(ev);
    const detalhesEv = ev.detalhesApoio || {};

    let apoiosDetalhesHtml = '';
    if (apoiosEv.length === 0) {
      apoiosDetalhesHtml = `
        <div style="font-size: 11px; color: #64748B; font-style: italic; padding: 4px 0;">
          Nenhuma área de apoio operacional solicitada para este agendamento.
        </div>
      `;
    } else {
      apoiosDetalhesHtml = `
        <div class="apoios-table-container">
          <table class="report-table">
            <thead>
              <tr>
                <th style="width: 25%;">Área de Apoio</th>
                <th style="width: 22%;">Equipe Necessária</th>
                <th style="width: 53%;">Itens, Equipamentos e Orientações Operacionais</th>
              </tr>
            </thead>
            <tbody>
              ${apoiosEv.map(ap => {
                const det = detalhesEv[ap] || {};
                const infoApoio = APOIOS_DISPONIVEIS.find(a => a.label === ap) || { icon: 'handshake-angle' };
                const qtdFunc = det.qtd ? Number(det.qtd) : 0;
                
                // Monta itens específicos dinamicamente para qualquer área de apoio
                const linhasEspecificas = [];
                if (det.itens && Object.keys(det.itens).length > 0) {
                  const itensLista = Object.entries(det.itens).map(([k, v]) => `<strong>${formatarNomeItemCopa(k)}:</strong> ${v}`).join(' • ');
                  linhasEspecificas.push(`<div>📦 ${itensLista}</div>`);
                }
                const itensChecklist = [];
                if (det.microfones) itensChecklist.push(`Microfones (${det.microfones})`);
                if (Array.isArray(det.opcoesMarcadas)) itensChecklist.push(...det.opcoesMarcadas);
                if (det.som && !itensChecklist.includes('Sistema de Som')) itensChecklist.push('Sistema de Som');
                if (det.projecao && !itensChecklist.includes('Projeção / Telão')) itensChecklist.push('Projeção / Telão');
                if (det.iluminacao && !itensChecklist.includes('Iluminação Especial')) itensChecklist.push('Iluminação Especial');
                if (det.notebook && !itensChecklist.includes('Notebook p/ Apresentação')) itensChecklist.push('Notebook p/ Apresentação');
                if (det.eletrica && !itensChecklist.includes('Ponto de Energia / Tomadas')) itensChecklist.push('Ponto de Energia / Tomadas');
                if (det.estrutura && !itensChecklist.includes('Montagem de Estrutura / Palco / Tenda')) itensChecklist.push('Montagem de Estrutura / Palco / Tenda');
                if (det.mesasCadeiras && !itensChecklist.includes('Disposição de Mesas / Cadeiras')) itensChecklist.push('Disposição de Mesas / Cadeiras');
                if (itensChecklist.length > 0) {
                  linhasEspecificas.push(`<div>✅ ${itensChecklist.join(' • ')}</div>`);
                }
                if (det.outros) {
                  linhasEspecificas.push(`<div><em>Extras:</em> ${det.outros}</div>`);
                }
                if (det.precisaAmbulancia) {
                  linhasEspecificas.push(`<div style="color: #DC2626; font-weight: 700;">🚑 Necessita ambulância no local</div>`);
                }
                if (det.observacoes) {
                  linhasEspecificas.push(`<div style="margin-top: 3px; font-size: 11px; color: #334155;"><strong>Orientações:</strong> ${det.observacoes}</div>`);
                }

                return `
                  <tr>
                    <td>
                      <span class="report-area-badge">
                        <i class="fa-solid fa-${infoApoio.icon}"></i> ${ap}
                      </span>
                    </td>
                    <td>
                      ${qtdFunc > 0 
                        ? `<span class="badge-staff"><strong>${qtdFunc}</strong> funcionário(s)</span>` 
                        : `<span style="color: #64748B; font-size: 11px;">Não especificada</span>`
                      }
                    </td>
                    <td>
                      ${linhasEspecificas.length > 0 ? linhasEspecificas.join('') : '<span style="color: #94A3B8; font-size: 11px;">Sem especificações adicionais</span>'}
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      `;
    }

    cardsHtml += `
      <div class="report-event-card ${cancelado ? 'event-cancelado' : ''}">
        <div class="event-card-header">
          <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
            <span class="event-index-num">#${idx + 1}</span>
            <span class="event-title">${ev.assunto || 'Evento sem título'}</span>
            ${cancelado 
              ? '<span class="status-badge cancelado"><i class="fa-solid fa-circle-xmark"></i> CANCELADO</span>' 
              : '<span class="status-badge confirmado"><i class="fa-solid fa-circle-check"></i> CONFIRMADO</span>'
            }
            ${isEventoInterno(ev) 
              ? '<span class="status-badge reserva"><i class="fa-solid fa-lock"></i> Evento Interno</span>' 
              : '<span class="status-badge confirmado" style="background: #EFF6FF; color: #1D4ED8;"><i class="fa-solid fa-globe"></i> Evento Público</span>'}
          </div>
          <div class="event-header-date">
            <i class="fa-regular fa-calendar"></i> ${dataFormatada}
          </div>
        </div>

        ${cancelado && ev.motivoExclusao ? `
          <div class="report-cancel-box">
            <i class="fa-solid fa-triangle-exclamation"></i>
            <div>
              <strong>Cancelado por:</strong> ${ev.excluidoPor || extrairNomeSobrenomeEmail(ev.excluidoEmail || '')}
              ${ev.excluidoEm ? ` às ${formatarDataHoraPtBr(ev.excluidoEm)}` : ''}<br>
              <strong>Motivo:</strong> "${ev.motivoExclusao}"
            </div>
          </div>
        ` : ''}

        <!-- Detalhes em Grid -->
        <div class="event-meta-grid">
          <div class="meta-item">
            <span class="meta-label">Local / Espaço:</span>
            <span class="meta-value bold"><i class="fa-solid fa-location-dot" style="color: #047857;"></i> ${ev.local || 'Não especificado'}</span>
          </div>
          <div class="meta-item">
            <span class="meta-label">Horário:</span>
            <span class="meta-value"><i class="fa-regular fa-clock" style="color: #4F46E5;"></i> ${horarioFormatado}</span>
          </div>
          <div class="meta-item">
            <span class="meta-label">Público Estimado:</span>
            <span class="meta-value">${ev.publicoEsperado ? `<strong>${ev.publicoEsperado}</strong> pessoas` : 'Não informado'}</span>
          </div>
          <div class="meta-item">
            <span class="meta-label">Solicitante:</span>
            <span class="meta-value">${ev.abertoPor || 'Não informado'}</span>
          </div>
          <div class="meta-item">
            <span class="meta-label">Responsável Geral:</span>
            <span class="meta-value bold">${ev.responsavel || 'Não informado'}</span>
          </div>
        </div>

        <!-- Quem está incluído (Segmentos / Turmas) -->
        <div class="report-section-block">
          <span class="section-block-label"><i class="fa-solid fa-users"></i> Quem está incluído (Público / Turmas):</span>
          <div class="segmentos-list-wrap">
            ${ehTodosSegs 
              ? '<span class="segmento-badge all"><i class="fa-solid fa-star"></i> Todos os Segmentos</span>' 
              : (segsEv.length > 0 
                  ? segsEv.map(s => `<span class="segmento-badge">${s}</span>`).join('') 
                  : '<span style="font-size: 11px; color: #64748B;">Nenhum segmento informado.</span>'
                )
            }
          </div>
        </div>

        <!-- Áreas de Apoio e Funcionários -->
        <div class="report-section-block">
          <span class="section-block-label"><i class="fa-solid fa-handshake-angle"></i> Demandas de Apoio e Quantidade de Funcionários:</span>
          ${apoiosDetalhesHtml}
        </div>

        ${ev.observacoes ? `
          <div class="report-section-block">
            <span class="section-block-label"><i class="fa-regular fa-comment-dots"></i> Observações Adicionais:</span>
            <div class="report-obs-box">${ev.observacoes}</div>
          </div>
        ` : ''}
      </div>
    `;
  });

  // 4. Monta o Documento Completo
  const printContent = `
    <!DOCTYPE html>
    <html lang="pt-BR">
    <head>
      <meta charset="UTF-8">
      <title>Relatório Operacional de Apoio e Eventos - EventManagement</title>
      <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css">
      <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
      <style>
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body {
          font-family: 'Inter', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
          background: #F8FAFC;
          color: #0F172A;
          font-size: 12px;
          line-height: 1.45;
          -webkit-print-color-adjust: exact;
          print-color-adjust: exact;
        }

        .screen-actions-bar {
          position: sticky;
          top: 0;
          z-index: 9999;
          background: #0F172A;
          color: #FFFFFF;
          padding: 12px 24px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        }
        .screen-actions-bar h1 {
          font-size: 15px;
          font-weight: 700;
          display: flex;
          align-items: center;
          gap: 10px;
        }
        .action-btns {
          display: flex;
          gap: 12px;
        }
        .btn-print-action {
          background: #4F46E5;
          color: #FFFFFF;
          border: none;
          padding: 8px 18px;
          border-radius: 6px;
          font-weight: 700;
          font-size: 13px;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          gap: 8px;
          transition: background 0.2s;
        }
        .btn-print-action:hover { background: #4338CA; }
        .btn-close-action {
          background: rgba(255,255,255,0.15);
          color: #FFFFFF;
          border: 1px solid rgba(255,255,255,0.3);
          padding: 8px 16px;
          border-radius: 6px;
          font-size: 13px;
          cursor: pointer;
        }

        .report-wrapper {
          max-width: 960px;
          margin: 24px auto;
          background: #FFFFFF;
          padding: 32px 36px;
          box-shadow: 0 4px 20px rgba(0,0,0,0.06);
          border-radius: 8px;
        }

        /* Cabeçalho Institucional */
        .report-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          border-bottom: 3px solid #4F46E5;
          padding-bottom: 16px;
          margin-bottom: 20px;
        }
        .report-brand h2 {
          font-size: 20px;
          font-weight: 800;
          color: #0F172A;
          letter-spacing: -0.5px;
        }
        .report-brand p {
          font-size: 12px;
          color: #64748B;
          font-weight: 500;
          margin-top: 2px;
        }
        .report-badge-top {
          background: #EEF2FF;
          border: 1px solid #C7D2FE;
          color: #3730A3;
          padding: 6px 14px;
          border-radius: 20px;
          font-size: 12px;
          font-weight: 700;
          text-align: right;
        }

        /* Metadados do Relatório */
        .report-meta-box {
          background: #F8FAFC;
          border: 1px solid #E2E8F0;
          border-radius: 6px;
          padding: 12px 16px;
          margin-bottom: 20px;
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          gap: 10px;
          font-size: 11px;
        }
        .meta-col strong {
          color: #0F172A;
        }

        /* Resumo Operacional (KPIs) */
        .kpi-row {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 12px;
          margin-bottom: 20px;
        }
        .kpi-card {
          background: #FFFFFF;
          border: 1px solid #CBD5E1;
          border-radius: 6px;
          padding: 12px 16px;
          text-align: center;
        }
        .kpi-card.kpi-destaque {
          background: #EEF2FF;
          border-color: #C7D2FE;
        }
        .kpi-number {
          font-size: 24px;
          font-weight: 800;
          color: #0F172A;
          display: block;
        }
        .kpi-label {
          font-size: 11px;
          color: #64748B;
          font-weight: 600;
          text-transform: uppercase;
          margin-top: 2px;
        }

        /* Quadro Consolidado de Apoio */
        .consolidated-box {
          background: #F1F5F9;
          border: 1px solid #CBD5E1;
          border-radius: 6px;
          padding: 12px 16px;
          margin-bottom: 24px;
        }
        .consolidated-title {
          font-size: 12px;
          font-weight: 700;
          color: #0F172A;
          text-transform: uppercase;
          margin-bottom: 8px;
          display: flex;
          align-items: center;
          gap: 6px;
        }
        .consolidated-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
          gap: 8px;
        }
        .consolidated-pill {
          background: #FFFFFF;
          border: 1px solid #CBD5E1;
          border-radius: 4px;
          padding: 6px 10px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          font-size: 11px;
        }
        .consolidated-pill strong {
          color: #4338CA;
          font-size: 12px;
        }

        /* Seção de Eventos */
        .report-section-header {
          font-size: 14px;
          font-weight: 800;
          color: #0F172A;
          text-transform: uppercase;
          border-bottom: 2px solid #E2E8F0;
          padding-bottom: 6px;
          margin-bottom: 16px;
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        /* Cards de Evento */
        .report-event-card {
          background: #FFFFFF;
          border: 1px solid #CBD5E1;
          border-radius: 6px;
          padding: 14px 18px;
          margin-bottom: 18px;
          page-break-inside: avoid;
          break-inside: avoid;
        }
        .report-event-card.event-cancelado {
          border-color: #F87171;
          background: #FFFBFB;
        }
        .event-card-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          border-bottom: 1px solid #E2E8F0;
          padding-bottom: 8px;
          margin-bottom: 10px;
        }
        .event-index-num {
          background: #4F46E5;
          color: #FFFFFF;
          font-weight: 800;
          font-size: 10px;
          padding: 2px 7px;
          border-radius: 4px;
        }
        .event-title {
          font-size: 14px;
          font-weight: 800;
          color: #0F172A;
        }
        .status-badge {
          font-size: 10px;
          font-weight: 700;
          padding: 3px 8px;
          border-radius: 12px;
          text-transform: uppercase;
        }
        .status-badge.confirmado { background: #DCFCE7; color: #166534; }
        .status-badge.cancelado { background: #FEE2E2; color: #991B1B; }
        .status-badge.reserva { background: #E0E7FF; color: #3730A3; }

        .event-header-date {
          font-size: 12px;
          font-weight: 700;
          color: #0F172A;
        }

        .report-cancel-box {
          background: #FEF2F2;
          border: 1px solid #FECACA;
          border-left: 3px solid #DC2626;
          padding: 6px 10px;
          border-radius: 4px;
          font-size: 11px;
          color: #991B1B;
          margin-bottom: 10px;
          display: flex;
          align-items: flex-start;
          gap: 8px;
        }

        .event-meta-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));
          gap: 8px;
          background: #F8FAFC;
          padding: 8px 12px;
          border-radius: 4px;
          border: 1px solid #E2E8F0;
          margin-bottom: 10px;
        }
        .meta-item { display: flex; flex-direction: column; }
        .meta-label { font-size: 10px; text-transform: uppercase; color: #64748B; font-weight: 700; }
        .meta-value { font-size: 11.5px; color: #0F172A; }
        .meta-value.bold { font-weight: 700; }

        .report-section-block {
          margin-top: 10px;
        }
        .section-block-label {
          font-size: 10.5px;
          font-weight: 700;
          text-transform: uppercase;
          color: #475569;
          display: block;
          margin-bottom: 4px;
        }
        .segmentos-list-wrap {
          display: flex;
          flex-wrap: wrap;
          gap: 4px;
        }
        .segmento-badge {
          background: #F1F5F9;
          border: 1px solid #CBD5E1;
          color: #1E293B;
          padding: 2px 7px;
          border-radius: 3px;
          font-size: 10.5px;
          font-weight: 600;
        }
        .segmento-badge.all {
          background: #FEF3C7;
          border-color: #FDE68A;
          color: #92400E;
          font-weight: 700;
        }

        /* Tabela de Apoios */
        .report-table {
          width: 100%;
          border-collapse: collapse;
          margin-top: 4px;
          font-size: 11px;
        }
        .report-table th, .report-table td {
          border: 1px solid #E2E8F0;
          padding: 6px 10px;
          text-align: left;
          vertical-align: top;
        }
        .report-table th {
          background: #F8FAFC;
          font-weight: 700;
          color: #0F172A;
          font-size: 10.5px;
          text-transform: uppercase;
        }
        .report-area-badge {
          font-weight: 700;
          color: #0F172A;
          display: inline-flex;
          align-items: center;
          gap: 4px;
        }
        .badge-staff {
          background: #ECFDF5;
          border: 1px solid #A7F3D0;
          color: #065F46;
          padding: 2px 6px;
          border-radius: 4px;
          display: inline-block;
          font-size: 11px;
        }

        .report-obs-box {
          background: #FFFBEB;
          border: 1px solid #FDE68A;
          color: #92400E;
          padding: 6px 10px;
          border-radius: 4px;
          font-size: 11px;
        }

        /* Rodapé do Relatório */
        .report-footer {
          border-top: 1px solid #CBD5E1;
          padding-top: 14px;
          margin-top: 24px;
          display: flex;
          justify-content: space-between;
          font-size: 10px;
          color: #64748B;
        }

        @media print {
          body { background: #FFFFFF; font-size: 11px; }
          .screen-actions-bar { display: none !important; }
          .report-wrapper {
            box-shadow: none;
            padding: 0;
            margin: 0;
            max-width: 100%;
          }
          @page {
            size: A4 portrait;
            margin: 12mm 10mm 12mm 10mm;
          }
          .report-event-card {
            page-break-inside: avoid;
            break-inside: avoid;
          }
        }
      </style>
    </head>
    <body>
      <div class="screen-actions-bar">
        <h1><i class="fa-solid fa-file-pdf"></i> Visualização para Impressão / Salvar em PDF</h1>
        <div class="action-btns">
          <button class="btn-print-action" onclick="window.print();">
            <i class="fa-solid fa-print"></i> Imprimir / Salvar em PDF
          </button>
          <button class="btn-close-action" onclick="window.close();">
            <i class="fa-solid fa-xmark"></i> Fechar
          </button>
        </div>
      </div>

      <div class="report-wrapper">
        <div class="report-header">
          <div class="report-brand">
            <h2>${obterNomeOrganizacao().toUpperCase()}</h2>
            <p>Relatório Operacional de Eventos e Logística de Apoio</p>
          </div>
          <div class="report-badge-top">
            <div><i class="fa-solid fa-calendar-check"></i> Relatório Operacional</div>
            <div style="font-size: 10px; font-weight: 500; color: #475569; margin-top: 2px;">Emissão: ${dataEmissao}</div>
          </div>
        </div>

        <div class="report-meta-box">
          <div class="meta-col">
            <strong>Período:</strong> ${periodoTexto}<br>
            <strong>Status:</strong> ${statusTexto}
          </div>
          <div class="meta-col">
            <strong>Áreas de Apoio:</strong> ${apoiosFiltroTexto}<br>
            <strong>Espaços:</strong> ${locaisFiltroTexto}
          </div>
          <div class="meta-col">
            <strong>Segmentos / Grupos:</strong> ${segmentosFiltroTexto}<br>
            <strong>Emitido por:</strong> ${usuarioEmissor} ${emailEmissor ? `(${emailEmissor})` : ''}
          </div>
        </div>

        <!-- Indicadores Consolidado -->
        <div class="kpi-row">
          <div class="kpi-card">
            <span class="kpi-number">${eventosFiltrados.length}</span>
            <span class="kpi-label">Eventos Selecionados</span>
          </div>
          <div class="kpi-card">
            <span class="kpi-number">${totalPublico > 0 ? totalPublico.toLocaleString('pt-BR') : '0'}</span>
            <span class="kpi-label">Público Acumulado Estimado</span>
          </div>
          <div class="kpi-card kpi-destaque">
            <span class="kpi-number" style="color: #4338CA;">${totalFuncionariosGeral}</span>
            <span class="kpi-label" style="color: #3730A3;">Total Geral de Pessoal de Apoio</span>
          </div>
        </div>

        <!-- Quadro Consolidado de Funcionários por Área -->
        <div class="consolidated-box">
          <div class="consolidated-title">
            <i class="fa-solid fa-users-gear"></i> Demanda de Funcionários por Área de Apoio (Total do Período)
          </div>
          <div class="consolidated-grid">
            ${APOIOS_DISPONIVEIS.map(ap => {
              const totalApoio = funcionariosPorApoio[ap.label] || 0;
              const evCount = eventosPorApoio[ap.label] || 0;
              return `
                <div class="consolidated-pill">
                  <span>${ap.label}:</span>
                  <strong>${totalApoio} pessoa(s) <span style="font-size: 10px; font-weight: 400; color: #64748B;">(${evCount} ev.)</span></strong>
                </div>
              `;
            }).join('')}
          </div>
        </div>

        <!-- Lista Detalhada de Eventos -->
        <div class="report-section-header">
          <span><i class="fa-solid fa-list-check"></i> Detalhamento Individual de Cada Evento</span>
          <span style="font-size: 11px; font-weight: 600; color: #64748B;">Total: ${eventosFiltrados.length} agendamento(s)</span>
        </div>

        <div class="events-list-container">
          ${cardsHtml}
        </div>

        <div class="report-footer">
          <div>
            <strong>${obterNomeOrganizacao()}</strong> • Sistema de Gestão de Eventos e Espaços
          </div>
          <div>
            Documento gerado para controle e planejamento operacional em ${dataEmissao}
          </div>
        </div>
      </div>

      <script>
        // Dispara diálogo de impressão após o carregamento da janela
        window.addEventListener('load', () => {
          setTimeout(() => {
            window.print();
          }, 600);
        });
      </script>
    </body>
    </html>
  `;

  // Abre janela pop-up para impressão
  const printWindow = window.open('', '_blank');
  if (!printWindow) {
    mostrarToast('O navegador bloqueou a janela de impressão. Permita pop-ups para gerar o PDF.', 'warning');
    return;
  }

  printWindow.document.open();
  printWindow.document.write(printContent);
  printWindow.document.close();
  mostrarToast('Relatório gerado! A tela de impressão/salvar em PDF foi aberta.', 'success');
}


/* ==========================================================================
   CONFIGURAÇÕES DO SISTEMA (SEGMENTOS, APOIOS, IDENTIDADE & PRESETS)
   Acessível via botão discreto de engrenagem no rodapé do painel admin
   ========================================================================== */

function atualizarIdentidadeOrganizacaoAdmin() {
  const nomeOrg = obterNomeOrganizacao();
  if (adminOrgFooter) {
    adminOrgFooter.textContent = `${nomeOrg} • Painel Administrativo`;
  }
  const brandSubtitle = document.querySelector('.admin-header .brand-title p');
  if (brandSubtitle) {
    brandSubtitle.textContent = nomeOrg;
  }
  if (inputConfigNomeOrg) {
    inputConfigNomeOrg.value = nomeOrg;
  }
}

function sincronizarInterfaceAposConfig() {
  atualizarIdentidadeOrganizacaoAdmin();
  renderizarChipsApoio();
  renderizarArvoreSegmentos();
  renderizarEventosAdmin();
  renderizarModalConfigSistema();
}

function carregarConfiguracaoSistemaAdmin() {
  if (isFirebaseConfigured() && db && usuarioAtual) {
    try {
      if (unsubscribeConfigSistema) unsubscribeConfigSistema();
      const ref = doc(db, 'configuracoes', 'sistema');
      unsubscribeConfigSistema = onSnapshot(ref, (snap) => {
        if (snap.exists()) {
          const cfg = snap.data();
          aplicarConfiguracaoSistema(cfg);
          salvarConfiguracaoLocal(cfg);
          sincronizarInterfaceAposConfig();
        }
      }, (err) => {
        console.warn('Aviso ao carregar configuracoes/sistema:', err);
      });
    } catch (err) {
      console.warn('Erro ao iniciar escuta de configuracoes/sistema:', err);
    }
  } else {
    sincronizarInterfaceAposConfig();
  }
}

async function salvarConfiguracaoSistema(novaConfig, mensagemSucesso = 'Configurações atualizadas!') {
  aplicarConfiguracaoSistema(novaConfig);
  const configFinal = obterConfiguracaoAtual();
  salvarConfiguracaoLocal(configFinal);
  sincronizarInterfaceAposConfig();

  if (isFirebaseConfigured() && db && usuarioAtual) {
    try {
      const ref = doc(db, 'configuracoes', 'sistema');
      await setDoc(ref, {
        nomeOrganizacao: configFinal.nomeOrganizacao,
        apoios: configFinal.apoios,
        segmentos: configFinal.segmentos,
        atualizadoEm: new Date().toISOString(),
        atualizadoPor: usuarioAtual.email || 'admin'
      });
      if (mensagemSucesso) mostrarToast(mensagemSucesso, 'success');
    } catch (err) {
      console.error('Erro ao salvar configuracoes/sistema no Firestore:', err);
      if (mensagemSucesso) mostrarToast('Salvo localmente (erro ao sincronizar com o banco).', 'warning');
    }
  } else {
    if (mensagemSucesso) mostrarToast(mensagemSucesso, 'success');
  }
}

function preencherSelectsConfigSistema() {
  if (selectNovoGrupoCor && selectNovoGrupoCor.options.length === 0) {
    CORES_TAG_DISPONIVEIS.forEach(c => {
      const opt = document.createElement('option');
      opt.value = c.id;
      opt.textContent = c.label;
      selectNovoGrupoCor.appendChild(opt);
    });
  }

  if (selectNovoApoioCor && selectNovoApoioCor.options.length === 0) {
    CORES_TAG_DISPONIVEIS.forEach(c => {
      const opt = document.createElement('option');
      opt.value = c.id;
      opt.textContent = c.label;
      selectNovoApoioCor.appendChild(opt);
    });
  }

  if (selectNovoApoioIcone && selectNovoApoioIcone.options.length === 0) {
    ICONES_APOIO_DISPONIVEIS.forEach(ic => {
      const opt = document.createElement('option');
      opt.value = ic.id;
      opt.textContent = ic.label;
      selectNovoApoioIcone.appendChild(opt);
    });
  }

  if (selectNovoApoioTipo && selectNovoApoioTipo.options.length === 0) {
    TIPOS_CAMPO_APOIO.forEach(tp => {
      const opt = document.createElement('option');
      opt.value = tp.id;
      opt.textContent = tp.label;
      selectNovoApoioTipo.appendChild(opt);
    });
  }
}

function atualizarCamposFormApoioPorTipo(preencherSugestao = false) {
  if (!selectNovoApoioTipo) return;
  const tipo = selectNovoApoioTipo.value;

  if (containerApoioOpcoesCustom) {
    const usaOpcoes = (tipo === 'itens_qtd' || tipo === 'checklist');
    containerApoioOpcoesCustom.style.display = usaOpcoes ? 'flex' : 'none';
    if (labelApoioOpcoesCustom) {
      labelApoioOpcoesCustom.textContent = tipo === 'itens_qtd'
        ? 'Itens selecionáveis com quantidade (separados por vírgula)'
        : 'Opções de checklist selecionáveis (separadas por vírgula)';
    }
    if (inputNovoApoioOpcoes) {
      inputNovoApoioOpcoes.placeholder = tipo === 'itens_qtd'
        ? 'Ex: Café, Chá, Água, Biscoito, Lanche'
        : 'Ex: Sistema de Som, Projetor, Iluminação, Notebook';
      if (preencherSugestao && !inputNovoApoioOpcoes.value.trim()) {
        inputNovoApoioOpcoes.value = tipo === 'itens_qtd'
          ? 'Café, Chá, Água, Biscoito, Lanche'
          : 'Recurso 1, Recurso 2, Recurso 3';
      }
    }
  }

  if (containerApoioLabelQtd) {
    containerApoioLabelQtd.style.display = tipo === 'checklist' ? 'flex' : 'none';
  }
}

function resetarFormApoioConfig() {
  if (inputEditApoioIdx) inputEditApoioIdx.value = '';
  if (inputNovoApoioNome) inputNovoApoioNome.value = '';
  if (selectNovoApoioIcone) selectNovoApoioIcone.value = 'handshake-angle';
  if (selectNovoApoioCor) selectNovoApoioCor.value = 'indigo';
  if (selectNovoApoioTipo) selectNovoApoioTipo.value = 'simples';
  if (inputNovoApoioLabelQtd) inputNovoApoioLabelQtd.value = '';
  if (inputNovoApoioOpcoes) inputNovoApoioOpcoes.value = '';
  if (btnCancelarEditApoio) btnCancelarEditApoio.style.display = 'none';
  if (btnSubmitApoioConfig) {
    btnSubmitApoioConfig.innerHTML = '<i class="fa-solid fa-plus"></i> Adicionar Área de Apoio';
  }
  atualizarCamposFormApoioPorTipo(false);
}

function carregarApoioParaEdicao(apoio, idx) {
  if (!apoio) return;
  if (inputEditApoioIdx) inputEditApoioIdx.value = String(idx);
  if (inputNovoApoioNome) inputNovoApoioNome.value = apoio.label || '';
  if (selectNovoApoioIcone) selectNovoApoioIcone.value = apoio.icon || 'handshake-angle';
  if (selectNovoApoioCor) selectNovoApoioCor.value = apoio.color || 'indigo';
  if (selectNovoApoioTipo) selectNovoApoioTipo.value = apoio.tipoCampos || 'simples';
  if (inputNovoApoioLabelQtd) inputNovoApoioLabelQtd.value = apoio.labelQuantidade || '';
  if (inputNovoApoioOpcoes) {
    if (apoio.tipoCampos === 'itens_qtd' && Array.isArray(apoio.itensConfig)) {
      inputNovoApoioOpcoes.value = apoio.itensConfig.join(', ');
    } else if (apoio.tipoCampos === 'checklist' && Array.isArray(apoio.opcoesChecklist)) {
      inputNovoApoioOpcoes.value = apoio.opcoesChecklist.join(', ');
    } else {
      inputNovoApoioOpcoes.value = '';
    }
  }
  atualizarCamposFormApoioPorTipo(false);
  if (btnCancelarEditApoio) btnCancelarEditApoio.style.display = 'inline-flex';
  if (btnSubmitApoioConfig) {
    btnSubmitApoioConfig.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Salvar Alterações';
  }
  if (inputNovoApoioNome) {
    inputNovoApoioNome.focus();
    inputNovoApoioNome.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
}

function renderizarModalConfigSistema() {
  if (!configListaSegmentos || !configListaApoios) return;

  // 1. Renderizar Segmentos / Grupos
  configListaSegmentos.innerHTML = '';
  if (configTotalSegmentos) configTotalSegmentos.textContent = ARVORE_SEGMENTOS.length;

  ARVORE_SEGMENTOS.forEach((grupo, idx) => {
    const card = document.createElement('div');
    card.className = 'config-segment-card';

    const chipsHtml = (grupo.turmas || []).map(item => `
      <span class="config-subitem-chip">
        <span>${item}</span>
        <button type="button" class="config-subitem-remove" data-remove-item="${item.replace(/"/g, '&quot;')}" title="Remover item">
          <i class="fa-solid fa-xmark"></i>
        </button>
      </span>
    `).join('');

    card.innerHTML = `
      <div class="config-segment-header">
        <div style="display: flex; align-items: center; gap: 0.5rem;">
          <span class="tag tag-${grupo.cor || 'indigo'}" style="font-size: 0.8rem; font-weight: 700;">
            <i class="fa-solid fa-${grupo.icone || 'layer-group'}"></i> ${grupo.nome}
          </span>
          <span style="font-size: 0.75rem; color: var(--text-muted);">${(grupo.turmas || []).length} subitem(ns)</span>
        </div>
        <div style="display: flex; align-items: center; gap: 0.35rem;">
          <button type="button" class="btn-config-renomear-grupo" style="color: var(--brand-primary); padding: 0.3rem 0.5rem; border-radius: var(--radius-sm); font-size: 0.82rem;" title="Renomear grupo">
            <i class="fa-solid fa-pen"></i>
          </button>
          <button type="button" class="btn-config-excluir-grupo" style="color: #EF4444; padding: 0.3rem 0.5rem; border-radius: var(--radius-sm); font-size: 0.82rem;" title="Excluir grupo">
            <i class="fa-solid fa-trash-can"></i>
          </button>
        </div>
      </div>

      <div class="config-segment-chips">
        ${chipsHtml}
      </div>

      <form class="config-inline-add-form">
        <input type="text" placeholder="Adicionar subitem em ${grupo.nome}..." required>
        <button type="submit" class="btn-secondary" style="padding: 0.35rem 0.7rem; font-size: 0.78rem;">
          <i class="fa-solid fa-plus"></i> Incluir
        </button>
      </form>
    `;

    // Remover subitem
    card.querySelectorAll('.config-subitem-remove').forEach(btn => {
      btn.addEventListener('click', () => {
        const itemNome = btn.dataset.removeItem;
        const cfg = obterConfiguracaoAtual();
        const grp = cfg.segmentos[idx];
        if (!grp) return;
        if (grp.turmas.length <= 1) {
          mostrarToast('Cada grupo precisa manter ao menos 1 item (ou exclua o grupo inteiro).', 'warning');
          return;
        }
        grp.turmas = grp.turmas.filter(t => t !== itemNome);
        salvarConfiguracaoSistema(cfg, `Item "${itemNome}" removido de ${grp.nome}.`);
      });
    });

    // Adicionar subitem inline
    card.querySelector('.config-inline-add-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const input = e.target.querySelector('input');
      const valor = (input.value || '').trim();
      if (!valor) return;
      const cfg = obterConfiguracaoAtual();
      const grp = cfg.segmentos[idx];
      if (!grp) return;
      if (grp.turmas.some(t => t.toLowerCase() === valor.toLowerCase())) {
        mostrarToast(`"${valor}" já existe neste grupo.`, 'warning');
        return;
      }
      grp.turmas.push(valor);
      input.value = '';
      salvarConfiguracaoSistema(cfg, `Subitem "${valor}" adicionado em ${grp.nome}!`);
    });

    // Renomear grupo
    card.querySelector('.btn-config-renomear-grupo').addEventListener('click', () => {
      const novoNome = prompt(`Renomear grupo "${grupo.nome}":`, grupo.nome);
      if (novoNome === null) return;
      const limpo = novoNome.trim();
      if (!limpo || limpo === grupo.nome) return;
      const cfg = obterConfiguracaoAtual();
      cfg.segmentos[idx].nome = limpo;
      salvarConfiguracaoSistema(cfg, `Grupo renomeado para "${limpo}"!`);
    });

    // Excluir grupo
    card.querySelector('.btn-config-excluir-grupo').addEventListener('click', () => {
      if (ARVORE_SEGMENTOS.length <= 1) {
        mostrarToast('É necessário manter ao menos um grupo de segmento configurado.', 'warning');
        return;
      }
      if (!confirm(`Remover o grupo "${grupo.nome}" e todos os seus subitens?`)) return;
      const cfg = obterConfiguracaoAtual();
      cfg.segmentos.splice(idx, 1);
      salvarConfiguracaoSistema(cfg, `Grupo "${grupo.nome}" removido.`);
    });

    configListaSegmentos.appendChild(card);
  });

  // 2. Renderizar Áreas de Apoio
  configListaApoios.innerHTML = '';
  if (configTotalApoios) configTotalApoios.textContent = APOIOS_DISPONIVEIS.length;

  APOIOS_DISPONIVEIS.forEach((apoio, idx) => {
    const row = document.createElement('div');
    row.className = 'config-apoio-row';

    const tipo = apoio.tipoCampos || 'simples';
    let resumoTipo = 'Simples';
    if (tipo === 'equipe') resumoTipo = 'Equipe (Qtd)';
    else if (tipo === 'saude') resumoTipo = 'Saúde / Ambulância';
    else if (tipo === 'itens_qtd') resumoTipo = `Itens c/ Qtd (${(apoio.itensConfig || []).length})`;
    else if (tipo === 'checklist') resumoTipo = `Checklist (${(apoio.opcoesChecklist || []).length})`;

    row.innerHTML = `
      <div class="config-apoio-meta">
        <span class="tag tag-${apoio.color || 'indigo'}" style="font-size: 0.78rem; font-weight: 700; width: fit-content;">
          <i class="fa-solid fa-${apoio.icon || 'handshake-angle'}"></i> ${apoio.label}
        </span>
        <span class="config-apoio-tipo-badge">${resumoTipo}</span>
      </div>
      <div style="display: flex; align-items: center; gap: 0.25rem; flex-shrink: 0;">
        <button type="button" class="btn-config-editar-apoio" style="color: var(--brand-primary); padding: 0.25rem 0.45rem; font-size: 0.8rem;" title="Editar área, tipo de formulário e itens">
          <i class="fa-solid fa-pen"></i>
        </button>
        <button type="button" class="btn-config-excluir-apoio" style="color: #EF4444; padding: 0.25rem 0.45rem; font-size: 0.8rem;" title="Excluir área de apoio">
          <i class="fa-solid fa-trash-can"></i>
        </button>
      </div>
    `;

    row.querySelector('.btn-config-editar-apoio').addEventListener('click', () => {
      carregarApoioParaEdicao(apoio, idx);
    });

    row.querySelector('.btn-config-excluir-apoio').addEventListener('click', () => {
      if (APOIOS_DISPONIVEIS.length <= 1) {
        mostrarToast('É necessário manter ao menos uma área de apoio configurada.', 'warning');
        return;
      }
      if (!confirm(`Excluir a área de apoio "${apoio.label}"?`)) return;
      const cfg = obterConfiguracaoAtual();
      cfg.apoios.splice(idx, 1);
      resetarFormApoioConfig();
      salvarConfiguracaoSistema(cfg, `Área de apoio "${apoio.label}" removida.`);
    });

    configListaApoios.appendChild(row);
  });

  // 3. Nome da Organização
  if (inputConfigNomeOrg) {
    inputConfigNomeOrg.value = obterNomeOrganizacao();
  }
}

function abrirModalConfigSistema() {
  if (!modalConfigSistema) return;
  preencherSelectsConfigSistema();
  renderizarModalConfigSistema();
  modalConfigSistema.classList.add('active');
  document.body.style.overflow = 'hidden';
}

function fecharModalConfigSistema() {
  if (!modalConfigSistema) return;
  modalConfigSistema.classList.remove('active');
  document.body.style.overflow = '';
}

function configurarEventosConfigSistema() {
  if (btnConfigSistema) {
    btnConfigSistema.addEventListener('click', abrirModalConfigSistema);
  }
  if (btnFecharConfigSistema) {
    btnFecharConfigSistema.addEventListener('click', fecharModalConfigSistema);
  }
  if (btnConcluirConfigSistema) {
    btnConcluirConfigSistema.addEventListener('click', fecharModalConfigSistema);
  }
  if (modalConfigSistema) {
    modalConfigSistema.addEventListener('click', (e) => {
      if (e.target === modalConfigSistema) fecharModalConfigSistema();
    });
  }

  // Troca de abas dentro do modal de configurações
  document.querySelectorAll('.config-tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const targetTab = btn.dataset.configTab;
      document.querySelectorAll('.config-tab-btn').forEach(b => b.classList.toggle('active', b === btn));
      document.querySelectorAll('.config-tab-panel').forEach(panel => {
        const isMatch = panel.id === `config-panel-${targetTab}`;
        panel.style.display = isMatch ? 'block' : 'none';
        panel.classList.toggle('active', isMatch);
      });
    });
  });

  // Criar novo grupo de segmento
  if (formNovoSegmentoGrupo) {
    formNovoSegmentoGrupo.addEventListener('submit', (e) => {
      e.preventDefault();
      const nome = (inputNovoGrupoNome?.value || '').trim();
      if (!nome) return;
      const cor = selectNovoGrupoCor?.value || 'indigo';
      const itensRaw = (inputNovoGrupoItens?.value || '')
        .split(',')
        .map(s => s.trim())
        .filter(Boolean);
      const turmas = itensRaw.length > 0 ? [...new Set(itensRaw)] : [nome];

      const cfg = obterConfiguracaoAtual();
      if (cfg.segmentos.some(s => s.nome.toLowerCase() === nome.toLowerCase())) {
        mostrarToast(`O grupo "${nome}" já está cadastrado.`, 'warning');
        return;
      }

      cfg.segmentos.push({
        id: `seg_${Date.now()}`,
        nome,
        cor,
        icone: 'layer-group',
        turmas
      });

      if (inputNovoGrupoNome) inputNovoGrupoNome.value = '';
      if (inputNovoGrupoItens) inputNovoGrupoItens.value = '';
      salvarConfiguracaoSistema(cfg, `Grupo "${nome}" adicionado com sucesso!`);
    });
  }

  // Troca de tipo de formulário da área de apoio
  if (selectNovoApoioTipo) {
    selectNovoApoioTipo.addEventListener('change', () => {
      atualizarCamposFormApoioPorTipo(true);
    });
  }

  if (btnCancelarEditApoio) {
    btnCancelarEditApoio.addEventListener('click', resetarFormApoioConfig);
  }

  // Criar ou editar área de apoio com campos personalizados
  if (formNovoApoioConfig) {
    formNovoApoioConfig.addEventListener('submit', (e) => {
      e.preventDefault();
      const nome = (inputNovoApoioNome?.value || '').trim();
      if (!nome) return;
      const icon = selectNovoApoioIcone?.value || 'handshake-angle';
      const color = selectNovoApoioCor?.value || 'indigo';
      const tipoCampos = selectNovoApoioTipo?.value || 'simples';
      const editIdxStr = inputEditApoioIdx?.value ?? '';
      const ehEdicao = editIdxStr !== '';
      const editIdx = ehEdicao ? Number(editIdxStr) : -1;

      const cfg = obterConfiguracaoAtual();
      if (cfg.apoios.some((a, i) => (!ehEdicao || i !== editIdx) && a.label.toLowerCase() === nome.toLowerCase())) {
        mostrarToast(`A área de apoio "${nome}" já existe.`, 'warning');
        return;
      }

      const opcoesLista = (inputNovoApoioOpcoes?.value || '')
        .split(',')
        .map(s => s.trim())
        .filter(Boolean);

      const novoApoio = { id: nome, label: nome, icon, color, tipoCampos };
      if (tipoCampos === 'itens_qtd') {
        novoApoio.itensConfig = opcoesLista.length > 0
          ? [...new Set(opcoesLista)]
          : ['Café', 'Chá', 'Água', 'Biscoito', 'Lanche'];
      } else if (tipoCampos === 'checklist') {
        novoApoio.opcoesChecklist = opcoesLista.length > 0
          ? [...new Set(opcoesLista)]
          : ['Recurso 1', 'Recurso 2', 'Recurso 3'];
        const lblQtd = (inputNovoApoioLabelQtd?.value || '').trim();
        if (lblQtd) novoApoio.labelQuantidade = lblQtd;
      }

      if (ehEdicao && cfg.apoios[editIdx]) {
        cfg.apoios[editIdx] = novoApoio;
      } else {
        cfg.apoios.push(novoApoio);
      }

      resetarFormApoioConfig();
      salvarConfiguracaoSistema(
        cfg,
        ehEdicao ? `Área de apoio "${nome}" atualizada!` : `Área de apoio "${nome}" adicionada!`
      );
    });
  }

  // Salvar nome da organização
  if (btnSalvarNomeOrg) {
    btnSalvarNomeOrg.addEventListener('click', () => {
      const novoNome = (inputConfigNomeOrg?.value || '').trim();
      if (!novoNome) {
        mostrarToast('Informe um nome válido para a organização.', 'warning');
        return;
      }
      const cfg = obterConfiguracaoAtual();
      cfg.nomeOrganizacao = novoNome;
      salvarConfiguracaoSistema(cfg, `Nome atualizado para "${novoNome}"!`);
    });
  }

  // Aplicar presets de 1 clique
  document.querySelectorAll('.config-preset-card').forEach(btn => {
    btn.addEventListener('click', () => {
      const presetKey = btn.dataset.preset;
      const preset = PRESETS_CONFIGURACAO[presetKey];
      if (!preset) return;
      if (!confirm(`Aplicar o modelo "${preset.label}"? Isso substituirá a lista atual de segmentos e áreas de apoio.`)) {
        return;
      }
      salvarConfiguracaoSistema({
        nomeOrganizacao: preset.nomeOrganizacao,
        apoios: preset.apoios,
        segmentos: preset.segmentos
      }, `Modelo "${preset.label}" aplicado!`);
    });
  });

  // Restaurar padrão
  if (btnRestaurarConfigPadrao) {
    btnRestaurarConfigPadrao.addEventListener('click', () => {
      if (!confirm('Restaurar todos os segmentos, áreas de apoio e nome para o padrão inicial (Corporativo)?')) {
        return;
      }
      const padrao = PRESETS_CONFIGURACAO.corporativo;
      salvarConfiguracaoSistema({
        nomeOrganizacao: padrao.nomeOrganizacao,
        apoios: padrao.apoios,
        segmentos: padrao.segmentos
      }, 'Configurações restauradas para o padrão!');
    });
  }
}
