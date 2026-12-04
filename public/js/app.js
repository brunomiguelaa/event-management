/**
 * app.js - Lógica da Interface Pública (Visualizadores)
 * EventManagement
 */

import { 
  db, 
  collection, 
  doc,
  getDocs, 
  query, 
  orderBy, 
  onSnapshot, 
  isFirebaseConfigured 
} from './firebase-config.js';

import { 
  STORAGE_KEY_CONFIG,
  APOIOS_DISPONIVEIS, 
  LOCAIS_PADRAO,
  ARVORE_SEGMENTOS, 
  aplicarConfiguracaoSistema,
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
  estaoSalasVinculadas,
  obterNomesSalasVinculadas,
  obterCorSegmento,
  calcularIntervaloEvento,
  obterLocaisEvento,
  formatarNomeItemCopa,
  obterIntervaloSemana
} from './data-constants.js';

// Estado da Aplicação
let todosEventos = [];
let locaisLista = [];
let abaAtiva = 'proximos'; // 'proximos' ou 'passados'
let filtroSegmento = '';
let filtroApoio = '';
let filtroData = '';
let termoBusca = '';

// Elementos DOM
const eventsGrid = document.getElementById('events-grid');
const tabProximos = document.getElementById('tab-proximos');
const tabPassados = document.getElementById('tab-passados');
const badgeCountProximos = document.getElementById('badge-count-proximos');
const badgeCountPassados = document.getElementById('badge-count-passados');
const statProximos = document.getElementById('stat-proximos');
const statHoje = document.getElementById('stat-hoje');
const statTotal = document.getElementById('stat-total');
const selectSegmento = document.getElementById('select-segmento');
const selectApoio = document.getElementById('select-apoio');
const inputFiltroData = document.getElementById('input-filtro-data');
const inputBusca = document.getElementById('input-busca');
const btnLimparBusca = document.getElementById('btn-limpar-busca');
const btnLimparFiltros = document.getElementById('btn-limpar-filtros');

// Modal Detalhes do Evento
const modalDetalhes = document.getElementById('modal-detalhes');
const modalDetalhesCorpo = document.getElementById('modal-detalhes-corpo');
const btnFecharDetalhes = document.getElementById('btn-fechar-detalhes');
const btnFecharDetalhesFooter = document.getElementById('btn-fechar-detalhes-footer');

// Modal Espaços Reservados
const btnVerLocaisReservados = document.getElementById('btn-ver-locais-reservados');
const modalEspacosReservados = document.getElementById('modal-espacos-reservados');
const btnFecharEspacos = document.getElementById('btn-fechar-espacos');
const btnFecharEspacosFooter = document.getElementById('btn-fechar-espacos-footer');
const filtroModalLocal = document.getElementById('filtro-modal-local');
const filtroModalData = document.getElementById('filtro-modal-data');
const btnLimparFiltroEspacos = document.getElementById('btn-limpar-filtro-espacos');
const gridEspacosReservas = document.getElementById('grid-espacos-reservas');

// Elementos do Modo Telão / Painel TV (Estilo Aeroporto)
const btnModoTv = document.getElementById('btn-modo-tv');
const painelTvModal = document.getElementById('painel-tv-modal');
const tvProgressBar = document.getElementById('tv-progress-bar');
const tvDataDisplay = document.getElementById('tv-data-display');
const tvClockDisplay = document.getElementById('tv-clock-display');
const btnTvFullscreen = document.getElementById('btn-tv-fullscreen');
const btnTvFechar = document.getElementById('btn-tv-fechar');
const tvHeroPanel = document.getElementById('tv-hero-panel');
const tvSidebarList = document.getElementById('tv-sidebar-list');
const tvTotalHojeBadge = document.getElementById('tv-total-hoje-badge');
const btnTvPrev = document.getElementById('btn-tv-prev');
const btnTvPausePlay = document.getElementById('btn-tv-pause-play');
const tvPlayStatus = document.getElementById('tv-play-status');
const btnTvNext = document.getElementById('btn-tv-next');
const btnTvToggleSemana = document.getElementById('btn-tv-toggle-semana');
const tvSemanaToggleTexto = document.getElementById('tv-semana-toggle-texto');
const tvSlideCounter = document.getElementById('tv-slide-counter');

// Estado do Modo TV
let modoTvAtivo = false;
let eventosTv = [];
let indiceTvAtual = 0;
let timerProgressoTv = null;
let timerRelogioTv = null;
let tvPausado = false;
const DURACAO_SLIDE_TV_MS = 10000; // 10 segundos por evento
let tempoDecorridoSlide = 0;
let semanaTvExibida = null;
let tipoSemanaTv = 'atual'; // 'atual', 'proxima', 'futura'
let offsetSemanaManual = null; // null = automático, 0 = atual, 1 = próxima semana
let wakeLockSentinel = null;
let keepAwakeInterval = null;
let keepAwakeHeartbeat = null;

// Dados de Exemplo para Demonstração (Ambiente Demo)
const EVENTOS_DEMO = [
  {
    id: 'demo-1',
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
      'Audiovisual': { microfones: 2, som: true, projecao: true, observacoes: 'Equipamentos testados 30min antes' },
      'Copa': { itens: { cafe: 50, agua: 100, biscoito: 50 }, observacoes: 'Servir no foyer de recepção' }
    },
    segmento: ['Todos os Segmentos'],
    observacoes: 'Apresentação dos resultados do trimestre, roadmap de projetos e sessão aberta de perguntas.'
  },
  {
    id: 'demo-2',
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
      'Higienização': { qtd: 4, observacoes: 'Manutenção contínua das áreas comuns' },
      'Enfermaria': { qtd: 2, precisaAmbulancia: true, observacoes: 'Posto de primeiros socorros ativo' }
    },
    segmento: ['Engenharia', 'Produto', 'Design / UX', 'Dados & Analytics', 'Marketing'],
    observacoes: 'Palestras técnicas, demonstrações ao vivo e feira de projetos de inovação.'
  },
  {
    id: 'demo-3',
    assunto: 'Workshop de Liderança e Cultura Organizacional',
    data: new Date(Date.now()).toISOString().split('T')[0],
    horaInicio: '14:00',
    horaFim: '17:00',
    temHoraFim: true,
    horario: '14:00 às 17:00',
    local: 'Sala Modular A',
    publicoEsperado: 80,
    apoio: ['Recepção', 'Higienização', 'Copa'],
    segmento: ['Diretoria Executiva', 'Operações', 'Recursos Humanos'],
    observacoes: 'Dinâmicas práticas de alinhamento de lideranças e gestão de equipes multidisciplinares.'
  },
  {
    id: 'demo-4',
    assunto: 'Encontro Anual de Parceiros e Clientes',
    data: new Date(Date.now() + 86400000 * 8).toISOString().split('T')[0],
    horaInicio: '09:00',
    horaFim: '12:00',
    temHoraFim: true,
    horario: '09:00 às 12:00',
    local: 'Teatro / Plenária',
    publicoEsperado: 180,
    apoio: ['Cerimonial', 'Audiovisual', 'Copa'],
    segmento: ['Comercial / Vendas', 'Sucesso do Cliente', 'Clientes & Convidados', 'Parceiros Estratégicos'],
    observacoes: 'Painéis de casos de sucesso, networking e apresentação de novidades.'
  },
  {
    id: 'demo-5',
    assunto: 'Retrospectiva Semestral & Networking',
    data: new Date(Date.now() - 86400000 * 7).toISOString().split('T')[0],
    horaInicio: '18:30',
    horario: '18:30',
    local: 'Lounge / Convivência',
    publicoEsperado: 220,
    apoio: ['Audiovisual', 'Recepção', 'Marketing', 'Segurança'],
    segmento: ['Administrativo', 'Financeiro', 'Operações'],
    observacoes: 'Encontro de integração e celebração dos marcos do semestre.'
  }
];

// Inicialização da Página
document.addEventListener('DOMContentLoaded', () => {
  atualizarIdentidadePublica();
  preencherFiltros();
  configurarEventosDOM();
  carregarConfiguracaoSistemaPublica();
  carregarLocais();
  carregarEventos();

  // Abertura automática caso a URL seja acessada em TV/quiosque com parâmetro ?tv=1 ou #tv
  const params = new URLSearchParams(window.location.search);
  if (params.get('tv') === '1' || params.get('tv') === 'true' || params.get('modo') === 'tv' || window.location.hash === '#tv') {
    setTimeout(() => {
      abrirModoTv();
    }, 350);
  }
});

function atualizarIdentidadePublica() {
  const nomeOrg = obterNomeOrganizacao();
  const publicFooter = document.getElementById('public-org-footer');
  if (publicFooter) {
    publicFooter.textContent = `${nomeOrg} • Gestão de Eventos e Espaços`;
  }
  const tvOrgName = document.getElementById('tv-org-name');
  if (tvOrgName) {
    tvOrgName.textContent = nomeOrg;
  }
}

function carregarConfiguracaoSistemaPublica() {
  // Sincronização automática entre abas no Modo Demo (localStorage)
  window.addEventListener('storage', (e) => {
    if (e.key === STORAGE_KEY_CONFIG && e.newValue) {
      try {
        aplicarConfiguracaoSistema(JSON.parse(e.newValue));
        atualizarIdentidadePublica();
        preencherFiltros();
        renderizarEventos();
      } catch (err) {
        console.warn('Aviso ao sincronizar configuração entre abas:', err);
      }
    }
  });

  if (isFirebaseConfigured() && db) {
    try {
      const ref = doc(db, 'configuracoes', 'sistema');
      onSnapshot(ref, (snap) => {
        if (snap.exists()) {
          const cfg = snap.data();
          aplicarConfiguracaoSistema(cfg);
          salvarConfiguracaoLocal(cfg);
          atualizarIdentidadePublica();
          preencherFiltros();
          renderizarEventos();
        }
      }, (err) => {
        console.warn('Aviso ao escutar configuracoes/sistema:', err);
      });
    } catch (e) {
      console.warn('Erro ao inicializar escuta de configurações públicas:', e);
    }
  }
}

/* ==========================================================================
   CARREGAMENTO DE LOCAIS E EVENTOS
   ========================================================================== */

async function carregarLocais() {
  if (isFirebaseConfigured() && db) {
    try {
      const q = query(collection(db, 'locais'), orderBy('nome', 'asc'));
      onSnapshot(q, (snapshot) => {
        locaisLista = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        preencherSelectLocaisModal();
        if (modalEspacosReservados && modalEspacosReservados.classList.contains('active')) {
          renderizarEspacosReservados();
        }
      }, (err) => {
        console.warn("Aviso ao carregar locais:", err);
        const salvo = localStorage.getItem('eventmanagement_locais');
        locaisLista = salvo ? JSON.parse(salvo) : [];
        preencherSelectLocaisModal();
      });
    } catch (e) {
      console.warn("Erro ao buscar locais:", e);
      const salvo = localStorage.getItem('eventmanagement_locais');
      locaisLista = salvo ? JSON.parse(salvo) : [];
      preencherSelectLocaisModal();
    }
  } else {
    const salvo = localStorage.getItem('eventmanagement_locais');
    locaisLista = salvo ? JSON.parse(salvo) : [];
    preencherSelectLocaisModal();
  }
}

function preencherSelectLocaisModal() {
  if (!filtroModalLocal) return;
  const valorAtual = filtroModalLocal.value;
  filtroModalLocal.innerHTML = '<option value="">Todos os Locais Cadastrados</option>';

  let listaParaDropdown = [...locaisLista];
  
  // Se não houver locais cadastrados formalmente, extrai os locais dos eventos
  if (listaParaDropdown.length === 0 && todosEventos.length > 0) {
    const locaisUnicos = [...new Set(todosEventos.flatMap(e => obterLocaisEvento(e)).filter(Boolean))];
    listaParaDropdown = locaisUnicos.map(nome => ({ nome }));
  }

  listaParaDropdown.forEach(loc => {
    const opt = document.createElement('option');
    opt.value = loc.nome;
    opt.textContent = loc.nome;
    filtroModalLocal.appendChild(opt);
  });

  if (valorAtual) filtroModalLocal.value = valorAtual;
}

// Preenche os selects de Segmento e Apoio
function preencherFiltros() {
  const segAtual = selectSegmento ? selectSegmento.value : '';
  const apoioAtual = selectApoio ? selectApoio.value : '';

  // Select de Segmento (Com grupos por categoria)
  selectSegmento.innerHTML = '<option value="">Todos os Segmentos e Grupos</option><option value="Todos os Segmentos">⭐ Todos os Segmentos (Geral)</option>';
  
  ARVORE_SEGMENTOS.forEach(grupo => {
    const optGroup = document.createElement('optgroup');
    optGroup.label = grupo.nome;
    
    // Opção do grupo inteiro
    const optGrupoInteiro = document.createElement('option');
    optGrupoInteiro.value = `GRUPO:${grupo.nome}`;
    optGrupoInteiro.textContent = `▶ Todo: ${grupo.nome}`;
    optGroup.appendChild(optGrupoInteiro);

    // Opções de cada subitem
    grupo.turmas.forEach(item => {
      const opt = document.createElement('option');
      opt.value = item;
      opt.textContent = item;
      optGroup.appendChild(opt);
    });

    selectSegmento.appendChild(optGroup);
  });

  // Select de Apoio (Ordem Alfabética)
  selectApoio.innerHTML = '<option value="">Todas as Áreas de Apoio</option>';
  APOIOS_DISPONIVEIS.forEach(apoio => {
    const opt = document.createElement('option');
    opt.value = apoio.label;
    opt.textContent = apoio.label;
    selectApoio.appendChild(opt);
  });

  if (segAtual && [...selectSegmento.options].some(o => o.value === segAtual)) {
    selectSegmento.value = segAtual;
  }
  if (apoioAtual && [...selectApoio.options].some(o => o.value === apoioAtual)) {
    selectApoio.value = apoioAtual;
  }
}

// Configura listeners de eventos da UI
function configurarEventosDOM() {
  // Troca de Abas (Próximos vs Passados)
  tabProximos.addEventListener('click', () => trocarAba('proximos'));
  tabPassados.addEventListener('click', () => trocarAba('passados'));

  // Filtros
  selectSegmento.addEventListener('change', (e) => {
    filtroSegmento = e.target.value;
    renderizarEventos();
  });

  selectApoio.addEventListener('change', (e) => {
    filtroApoio = e.target.value;
    renderizarEventos();
  });

  if (inputFiltroData) {
    inputFiltroData.addEventListener('change', (e) => {
      filtroData = e.target.value;
      renderizarEventos();
    });
    inputFiltroData.addEventListener('click', () => {
      if (inputFiltroData.showPicker) {
        try { inputFiltroData.showPicker(); } catch (err) {}
      }
    });
  }

  // Busca
  inputBusca.addEventListener('input', (e) => {
    termoBusca = e.target.value.trim().toLowerCase();
    btnLimparBusca.classList.toggle('visible', termoBusca.length > 0);
    renderizarEventos();
  });

  btnLimparBusca.addEventListener('click', () => {
    inputBusca.value = '';
    termoBusca = '';
    btnLimparBusca.classList.remove('visible');
    renderizarEventos();
  });

  btnLimparFiltros.addEventListener('click', () => {
    selectSegmento.value = '';
    selectApoio.value = '';
    inputBusca.value = '';
    if (inputFiltroData) inputFiltroData.value = '';
    filtroSegmento = '';
    filtroApoio = '';
    filtroData = '';
    termoBusca = '';
    btnLimparBusca.classList.remove('visible');
    renderizarEventos();
  });

  // Modal Detalhes do Evento
  btnFecharDetalhes.addEventListener('click', fecharModalDetalhes);
  btnFecharDetalhesFooter.addEventListener('click', fecharModalDetalhes);
  modalDetalhes.addEventListener('click', (e) => {
    if (e.target === modalDetalhes) fecharModalDetalhes();
  });

  // Botão / Aba de Espaços Reservados
  if (btnVerLocaisReservados) {
    btnVerLocaisReservados.addEventListener('click', () => {
      abrirModalEspacosReservados();
    });
  }
  if (btnFecharEspacos) {
    btnFecharEspacos.addEventListener('click', fecharModalEspacosReservados);
  }
  if (btnFecharEspacosFooter) {
    btnFecharEspacosFooter.addEventListener('click', fecharModalEspacosReservados);
  }
  if (modalEspacosReservados) {
    modalEspacosReservados.addEventListener('click', (e) => {
      if (e.target === modalEspacosReservados) fecharModalEspacosReservados();
    });
  }

  if (filtroModalLocal) {
    filtroModalLocal.addEventListener('change', renderizarEspacosReservados);
  }
  if (filtroModalData) {
    filtroModalData.addEventListener('change', renderizarEspacosReservados);
    filtroModalData.addEventListener('click', () => {
      if (filtroModalData.showPicker) {
        try { filtroModalData.showPicker(); } catch (err) {}
      }
    });
  }
  if (btnLimparFiltroEspacos) {
    btnLimparFiltroEspacos.addEventListener('click', () => {
      filtroModalLocal.value = '';
      filtroModalData.value = '';
      renderizarEspacosReservados();
    });
  }

  // Atalho de teclado para Administrador (Ctrl + Shift + A)
  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey && e.shiftKey && (e.key === 'A' || e.key === 'a')) {
      e.preventDefault();
      window.location.href = 'admin.html';
    }
  });

  // Configuração dos controles do Modo Telão / TV
  configurarEventosTv();
}

function trocarAba(novaAba) {
  abaAtiva = novaAba;
  tabProximos.classList.toggle('active', novaAba === 'proximos');
  tabPassados.classList.toggle('active', novaAba === 'passados');
  renderizarEventos();
}

// Carregamento de Eventos (Firestore com Fallback de Demonstração)
async function carregarEventos() {
  if (isFirebaseConfigured() && db) {
    try {
      const q = query(collection(db, 'eventos'), orderBy('data', 'asc'));
      
      onSnapshot(q, (snapshot) => {
        todosEventos = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));
        atualizarEstatisticas();
        preencherSelectLocaisModal();
        renderizarEventos();

        // Atualização em tempo real do Painel TV caso esteja aberto
        if (modoTvAtivo) {
          atualizarListaEventosTv();
          renderizarSidebarTv();
          renderizarSlideTv(indiceTvAtual);
        }
      }, (error) => {
        console.error("Erro ao carregar eventos do Firestore:", error);
        usarDadosDemo();
      });
    } catch (err) {
      console.error("Erro na inicialização do Firestore:", err);
      usarDadosDemo();
    }
  } else {
    usarDadosDemo();
  }
}

function usarDadosDemo() {
  todosEventos = [...EVENTOS_DEMO];
  atualizarEstatisticas();
  preencherSelectLocaisModal();
  renderizarEventos();

  if (modoTvAtivo) {
    atualizarListaEventosTv();
    renderizarSidebarTv();
    renderizarSlideTv(indiceTvAtual);
  }
}

function atualizarEstatisticas() {
  const hojeStr = new Date().toISOString().split('T')[0];
  
  let proximosCount = 0;
  let passadosCount = 0;
  let hojeCount = 0;

  todosEventos.forEach(evt => {
    // Ignorar eventos internos (visíveis apenas no admin) e eventos cancelados nas estatísticas públicas
    if (isEventoInterno(evt)) return;
    if (isEventoCancelado(evt)) return;

    if (isEventoPassado(evt)) {
      passadosCount++;
    } else {
      proximosCount++;
      if (evt.data === hojeStr) {
        hojeCount++;
      }
    }
  });

  const totalEventosValidos = proximosCount + passadosCount;

  if (badgeCountProximos) badgeCountProximos.textContent = proximosCount;
  if (badgeCountPassados) badgeCountPassados.textContent = passadosCount;
  if (statProximos) statProximos.textContent = proximosCount;
  if (statHoje) statHoje.textContent = hojeCount;
  if (statTotal) statTotal.textContent = totalEventosValidos;
}

/* ==========================================================================
   RENDERIZAÇÃO DOS CARDS DE EVENTO
   ========================================================================== */

function renderizarEventos() {
  eventsGrid.innerHTML = '';

  // 1. Filtrar por Aba (Próximos ou Passados), ignorar eventos internos e eventos cancelados
  // (REGRA: Eventos Internos e Cancelados aparecem exclusivamente no painel administrativo /admin)
  let lista = todosEventos.filter(evt => {
    if (isEventoInterno(evt)) return false;
    if (isEventoCancelado(evt)) return false;

    if (abaAtiva === 'proximos') {
      return !isEventoPassado(evt);
    } else {
      return isEventoPassado(evt);
    }
  });

  // 2. Ordenação
  if (abaAtiva === 'proximos') {
    lista.sort((a, b) => {
      if (a.data === b.data) return (a.horario || a.horaInicio || '').localeCompare(b.horario || b.horaInicio || '');
      return a.data.localeCompare(b.data);
    });
  } else {
    lista.sort((a, b) => {
      if (a.data === b.data) return (b.horario || b.horaInicio || '').localeCompare(a.horario || a.horaInicio || '');
      return b.data.localeCompare(a.data);
    });
  }

  // 3. Filtro por Segmento
  if (filtroSegmento) {
    if (filtroSegmento === 'Todos os Segmentos') {
      lista = lista.filter(evt => evt.segmento && evt.segmento.includes('Todos os Segmentos'));
    } else if (filtroSegmento.startsWith('GRUPO:')) {
      const nomeGrupo = filtroSegmento.replace('GRUPO:', '');
      const grupoObj = ARVORE_SEGMENTOS.find(g => g.nome === nomeGrupo);
      const turmasDoGrupo = grupoObj ? grupoObj.turmas : [];
      
      lista = lista.filter(evt => {
        if (!evt.segmento) return false;
        if (evt.segmento.includes('Todos os Segmentos')) return true;
        return evt.segmento.some(t => turmasDoGrupo.includes(t));
      });
    } else {
      lista = lista.filter(evt => {
        if (!evt.segmento) return false;
        if (evt.segmento.includes('Todos os Segmentos')) return true;
        return evt.segmento.includes(filtroSegmento);
      });
    }
  }

  // 4. Filtro por Apoio
  if (filtroApoio) {
    lista = lista.filter(evt => evt.apoio && evt.apoio.includes(filtroApoio));
  }

  // 5. Filtro por Data Específica
  if (filtroData) {
    lista = lista.filter(evt => evt.data === filtroData);
  }

  // 6. Filtro por Busca de Texto
  if (termoBusca) {
    lista = lista.filter(evt => {
      const assunto = (evt.assunto || '').toLowerCase();
      const local = (evt.local || '').toLowerCase();
      const obs = (evt.observacoes || '').toLowerCase();
      const abertoPor = (evt.abertoPor || '').toLowerCase();
      const responsavel = (evt.responsavel || '').toLowerCase();
      return assunto.includes(termoBusca) || local.includes(termoBusca) || obs.includes(termoBusca) || abertoPor.includes(termoBusca) || responsavel.includes(termoBusca);
    });
  }

  if (lista.length === 0) {
    const ehPassado = abaAtiva === 'passados';
    eventsGrid.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">
          <i class="fa-solid ${ehPassado ? 'fa-box-archive' : 'fa-calendar-xmark'}"></i>
        </div>
        <h3>Nenhum evento encontrado</h3>
        <p>${termoBusca || filtroSegmento || filtroApoio || filtroData
          ? 'Nenhum evento corresponde aos filtros e termos de busca selecionados.' 
          : ehPassado 
            ? 'Não há registro de eventos passados no histórico.' 
            : 'Não há novos eventos programados no momento.'}</p>
        ${(termoBusca || filtroSegmento || filtroApoio || filtroData) 
          ? `<button class="btn-secondary" onclick="document.getElementById('btn-limpar-filtros').click()">
              <i class="fa-solid fa-rotate-left"></i> Limpar Filtros
             </button>` 
          : ''}
      </div>
    `;
    return;
  }

  lista.forEach(evento => {
    const card = criarCardEvento(evento);
    eventsGrid.appendChild(card);
  });
}

function criarCardEvento(evento) {
  const card = document.createElement('article');
  const ehPassado = isEventoPassado(evento);
  const ehCancelado = isEventoCancelado(evento);
  card.className = `event-card ${ehPassado ? 'past-event' : ''} ${ehCancelado ? 'cancelled-event' : ''}`.trim();
  card.setAttribute('tabindex', '0');
  card.setAttribute('role', 'button');
  card.setAttribute('aria-label', `Evento: ${evento.assunto}${ehCancelado ? ' (Cancelado)' : ''}`);

  const badgeData = formatarDataBadge(evento.data);
  const statusInfo = obterStatusData(evento);
  const dataExtenso = formatarDataExtenso(evento.data);

  // Renderizar tags de Apoio
  const apoios = evento.apoio || [];
  const apoiosHtml = apoios.length > 0 
    ? apoios.map(ap => {
        const info = APOIOS_DISPONIVEIS.find(a => a.label === ap) || { color: 'blue' };
        return `<span class="tag tag-${info.color}"><i class="fa-solid fa-circle-check" style="font-size: 0.65rem;"></i> ${ap}</span>`;
      }).join('')
    : '<span style="font-size: 0.75rem; color: var(--text-muted); font-style: italic;">Nenhum apoio solicitado</span>';

  // Renderizar tags de Segmento
  const segmentos = evento.segmento || [];
  let segmentosHtml = '';
  
  if (segmentos.includes('Todos os Segmentos')) {
    segmentosHtml = `<span class="tag tag-gold"><i class="fa-solid fa-star"></i> Todos os Segmentos</span>`;
  } else if (segmentos.length > 0) {
    const limiteVisual = 4;
    const exibidos = segmentos.slice(0, limiteVisual);
    const restantes = segmentos.length - limiteVisual;

    segmentosHtml = exibidos.map(seg => {
      const cor = obterCorSegmento(seg);
      return `<span class="tag tag-${cor}">${seg}</span>`;
    }).join('');

    if (restantes > 0) {
      segmentosHtml += `<span class="tag tag-more">+${restantes} turmas</span>`;
    }
  } else {
    segmentosHtml = '<span style="font-size: 0.75rem; color: var(--text-muted); font-style: italic;">Não especificado</span>';
  }

  const ehReservaSala = evento.tipoRegistro === 'reserva_sala';

  let corpoTagsHtml = '';
  if (ehReservaSala) {
    corpoTagsHtml = `
      <div style="margin-top: 0.5rem; display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap;">
        <span class="tag tag-indigo" style="font-weight: 700; font-size: 0.78rem;">
          <i class="fa-solid fa-door-open"></i> Reserva de Sala / Espaço
        </span>
        <span class="tag tag-blue" style="font-size: 0.75rem;">
          <i class="fa-solid fa-location-dot"></i> ${evento.local}
        </span>
        ${evento.observacoes ? `<span style="font-size: 0.8rem; color: var(--text-muted); font-style: italic;">(${evento.observacoes})</span>` : ''}
      </div>
    `;
  } else {
    corpoTagsHtml = `
      <div class="card-tags-section">
        <div>
          <div class="tags-group-title">
            <i class="fa-solid fa-users"></i> Segmento / Turmas:
          </div>
          <div class="tags-container" style="margin-top: 0.3rem;">
            ${segmentosHtml}
          </div>
        </div>

        <div>
          <div class="tags-group-title">
            <i class="fa-solid fa-handshake-angle"></i> Apoio Necessário:
          </div>
          <div class="tags-container" style="margin-top: 0.3rem;">
            ${apoiosHtml}
          </div>
        </div>
      </div>
    `;
  }

  const dateBadgeClass = ehCancelado ? 'date-badge-cancelled' : (ehPassado ? 'date-badge-past' : '');
  const xOverlayHtml = ehCancelado ? '<div class="date-badge-x-overlay" title="Evento Cancelado / Excluído"><i class="fa-solid fa-xmark"></i></div>' : '';

  card.innerHTML = `
    <div class="card-header-bar">
      <div class="date-badge ${dateBadgeClass}">
        ${xOverlayHtml}
        <span class="date-badge-day">${badgeData.dia}</span>
        <span class="date-badge-month">${badgeData.mes}</span>
        <span class="date-badge-weekday">${badgeData.diaSemana}</span>
      </div>
      <div class="card-header-info">
        <div style="display: flex; gap: 0.4rem; align-items: center; flex-wrap: wrap; margin-bottom: 0.25rem;">
          <span class="status-pill ${statusInfo.class}">${statusInfo.icone ? `<i class="${statusInfo.icone}"></i> ` : ''}${statusInfo.texto}</span>
          ${ehReservaSala ? '<span class="tag tag-indigo" style="font-size: 0.68rem; font-weight: 700;"><i class="fa-solid fa-lock"></i> Sala Reservada</span>' : ''}
          ${evento.periodoRepeticao ? `<span class="tag tag-teal" style="font-size: 0.68rem; font-weight: 700;" title="Série de múltiplos dias: Dia ${evento.periodoRepeticao.diaAtual} de ${evento.periodoRepeticao.totalDias} (${formatarDataBadge(evento.periodoRepeticao.dataInicio).dia}/${formatarDataBadge(evento.periodoRepeticao.dataInicio).mes} a ${formatarDataBadge(evento.periodoRepeticao.dataFim).dia}/${formatarDataBadge(evento.periodoRepeticao.dataFim).mes})"><i class="fa-solid fa-repeat"></i> Dia ${evento.periodoRepeticao.diaAtual}/${evento.periodoRepeticao.totalDias}</span>` : ''}
        </div>
        <div class="card-time-location" style="flex-wrap: wrap; gap: 0.75rem;">
          <span class="meta-item" title="Horário">
            <i class="fa-regular fa-clock"></i> ${evento.horario || evento.horaInicio || 'Horário a definir'}
          </span>
          <span class="meta-item" title="Local" style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 140px;">
            <i class="fa-solid fa-location-dot"></i> ${evento.local || 'Local a definir'}
          </span>
          ${evento.publicoEsperado ? `
            <span class="meta-item" title="Público esperado: ${evento.publicoEsperado} pessoas">
              <i class="fa-solid fa-users"></i> ${evento.publicoEsperado}
            </span>
          ` : ''}
          ${evento.abertoPor ? `
            <span class="meta-item" title="Aberto por (Solicitante): ${evento.abertoPor}">
              <i class="fa-solid fa-user-pen"></i> Solicitante: ${evento.abertoPor}
            </span>
          ` : ''}
          ${evento.responsavel ? `
            <span class="meta-item" title="Responsável pelo evento: ${evento.responsavel}">
              <i class="fa-solid fa-user-tie"></i> Responsável: ${evento.responsavel}
            </span>
          ` : ''}
        </div>
      </div>
    </div>

    <div class="card-body">
      <h3 class="event-title ${ehCancelado ? 'cancelled-title' : ''}">${evento.assunto}</h3>
      ${ehCancelado ? `
        <div style="margin-top: 0.4rem; display: flex; align-items: center; gap: 0.45rem; flex-wrap: wrap;">
          <span class="cancelled-info-pill">
            <i class="fa-solid fa-user-xmark"></i> Cancelado por: <strong>${evento.excluidoPor || extrairNomeSobrenomeEmail(evento.excluidoEmail || '')}</strong>
          </span>
          ${evento.motivoExclusao ? `<span style="font-size: 0.76rem; color: #991B1B; font-style: italic;">Motivo: "${evento.motivoExclusao}"</span>` : ''}
        </div>
      ` : ''}
      ${corpoTagsHtml}
    </div>

    <div class="card-footer">
      <span><i class="fa-regular fa-calendar"></i> ${dataExtenso}</span>
      <span class="btn-card-details">
        Ver detalhes <i class="fa-solid fa-arrow-right"></i>
      </span>
    </div>
  `;

  card.addEventListener('click', () => abrirModalDetalhes(evento));
  card.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      abrirModalDetalhes(evento);
    }
  });

  return card;
}

/* ==========================================================================
   MODAL DE DETALHES COMPLETOS DO EVENTO
   ========================================================================== */

function abrirModalDetalhes(evento) {
  const dataExtenso = formatarDataExtenso(evento.data);
  const statusInfo = obterStatusData(evento);
  const apoios = evento.apoio || [];
  const segmentos = evento.segmento || [];
  const detalhesApoio = evento.detalhesApoio || {};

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
              if (detalhes.qtd) infoLinhas.push(`<strong>Quantidade:</strong> ${detalhes.qtd} pessoa(s)/profissional(is)`);
              if (detalhes.microfones) infoLinhas.push(`<strong>Microfones:</strong> ${detalhes.microfones}`);
              
              let equips = [];
              if (Array.isArray(detalhes.opcoesMarcadas)) equips.push(...detalhes.opcoesMarcadas);
              if (detalhes.som && !equips.includes('Som') && !equips.includes('Sistema de Som')) equips.push('Som');
              if (detalhes.projecao && !equips.includes('Projeção/Telão') && !equips.includes('Projeção / Telão')) equips.push('Projeção/Telão');
              if (detalhes.iluminacao && !equips.includes('Iluminação') && !equips.includes('Iluminação Especial')) equips.push('Iluminação');
              if (detalhes.notebook && !equips.includes('Notebook') && !equips.includes('Notebook p/ Apresentação')) equips.push('Notebook');
              if (detalhes.eletrica && !equips.includes('Ponto de Energia / Tomadas')) equips.push('Ponto de Energia / Tomadas');
              if (detalhes.estrutura && !equips.includes('Montagem de Estrutura / Palco / Tenda')) equips.push('Montagem de Estrutura / Palco / Tenda');
              if (detalhes.mesasCadeiras && !equips.includes('Disposição de Mesas / Cadeiras')) equips.push('Disposição de Mesas e Cadeiras');
              if (equips.length > 0) infoLinhas.push(`<strong>Recursos:</strong> ${equips.join(', ')}`);
              if (detalhes.outros) infoLinhas.push(`<strong>Equipamentos / Detalhes extras:</strong> ${detalhes.outros}`);

              if (detalhes.precisaAmbulancia) {
                infoLinhas.push(`<span style="color: #BE123C; font-weight: 700;"><i class="fa-solid fa-truck-medical"></i> Ambulância solicitada no local</span>`);
              }

              if (detalhes.itens && Object.keys(detalhes.itens).length > 0) {
                const itensTxt = Object.entries(detalhes.itens).map(([item, qtd]) => {
                  const label = formatarNomeItemCopa(item);
                  return `${label} (${qtd})`;
                }).join(', ');
                infoLinhas.push(`<strong>Itens Solicitados:</strong> ${itensTxt}`);
              }

              if (detalhes.observacoes) {
                infoLinhas.push(`<strong>Orientações:</strong> ${detalhes.observacoes}`);
              }

              if (infoLinhas.length === 0) return '';

              return `
                <div style="background: #F8FAFC; border: 1px solid var(--border-subtle); border-left: 3px solid var(--brand-primary-light); padding: 0.65rem 0.85rem; border-radius: var(--radius-sm); font-size: 0.85rem;">
                  <div style="font-weight: 700; color: var(--text-primary); margin-bottom: 0.25rem;">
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

  const ehReservaSala = evento.tipoRegistro === 'reserva_sala';
  const ehCancelado = isEventoCancelado(evento);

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
          ${ehReservaSala ? '<span class="tag tag-indigo" style="font-size: 0.75rem; font-weight: 700;"><i class="fa-solid fa-door-open"></i> Reserva de Sala / Espaço</span>' : ''}
          ${evento.periodoRepeticao ? `<span class="tag tag-teal" style="font-size: 0.75rem; font-weight: 700;"><i class="fa-solid fa-repeat"></i> Dia ${evento.periodoRepeticao.diaAtual} de ${evento.periodoRepeticao.totalDias} (${formatarDataBadge(evento.periodoRepeticao.dataInicio).dia}/${formatarDataBadge(evento.periodoRepeticao.dataInicio).mes} a ${formatarDataBadge(evento.periodoRepeticao.dataFim).dia}/${formatarDataBadge(evento.periodoRepeticao.dataFim).mes})</span>` : ''}
        </div>
        <h2 style="font-size: 1.4rem; font-weight: 800; color: var(--text-primary); line-height: 1.2;">${evento.assunto}</h2>
      </div>
    </div>

    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 0.85rem; background: #F8FAFC; padding: 1rem; border-radius: var(--radius-md); border: 1px solid var(--border-subtle);">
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

    ${ehReservaSala ? `
      <div style="background: #EEF2FF; border: 1px solid #C7D2FE; border-radius: var(--radius-md); padding: 1rem;">
        <div style="display: flex; align-items: center; gap: 0.5rem; color: #3730A3; font-weight: 700; font-size: 0.9rem; margin-bottom: 0.25rem;">
          <i class="fa-solid fa-building-circle-check"></i> Reserva Direta de Sala / Espaço
        </div>
        <p style="font-size: 0.85rem; color: #4338CA; line-height: 1.4; margin: 0;">
          O espaço <strong>"${evento.local}"</strong> está reservado e bloqueado exclusivamente para este horário e data.
        </p>
      </div>
    ` : `
      <div>
        <h4 style="font-size: 0.85rem; font-weight: 700; color: var(--text-secondary); text-transform: uppercase; margin-bottom: 0.5rem;">
          <i class="fa-solid fa-users"></i> Segmentos e Grupos Envolvidos:
        </h4>
        <div style="display: flex; flex-wrap: wrap; gap: 0.4rem;">
          ${segmentosChips}
        </div>
      </div>

      <div>
        <h4 style="font-size: 0.85rem; font-weight: 700; color: var(--text-secondary); text-transform: uppercase; margin-bottom: 0.5rem;">
          <i class="fa-solid fa-handshake-angle"></i> Áreas de apoio necessárias:
        </h4>
        ${apoiosSectionHtml}
      </div>
    `}

    ${evento.observacoes ? `
      <div>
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

function fecharModalDetalhes() {
  modalDetalhes.classList.remove('active');
  document.body.style.overflow = '';
}

/* ==========================================================================
   MODAL DE ESPAÇOS E LOCAIS RESERVADOS
   ========================================================================== */

function abrirModalEspacosReservados() {
  if (!modalEspacosReservados) return;
  preencherSelectLocaisModal();
  renderizarEspacosReservados();
  modalEspacosReservados.classList.add('active');
  document.body.style.overflow = 'hidden';
}

function fecharModalEspacosReservados() {
  if (!modalEspacosReservados) return;
  modalEspacosReservados.classList.remove('active');
  document.body.style.overflow = '';
}

function renderizarEspacosReservados() {
  if (!gridEspacosReservas) return;
  gridEspacosReservas.innerHTML = '';

  const localFiltro = filtroModalLocal?.value || '';
  const dataFiltro = filtroModalData?.value || '';

  // Determinar quais locais exibir
  let locaisParaExibir = [];
  if (localFiltro) {
    locaisParaExibir = [{ nome: localFiltro }];
  } else if (locaisLista.length > 0) {
    locaisParaExibir = [...locaisLista];
  } else {
    // Se nenhum local cadastrado, usa os locais dos eventos cadastrados
    const locaisDosEventos = [...new Set(todosEventos.flatMap(e => obterLocaisEvento(e)).filter(Boolean))];
    locaisParaExibir = locaisDosEventos.map(nome => ({ nome }));
  }

  // Obter apenas eventos válidos
  let eventosValidos = todosEventos;
  if (dataFiltro) {
    eventosValidos = todosEventos.filter(e => e.data === dataFiltro);
  } else {
    eventosValidos = todosEventos.filter(e => !isEventoPassado(e));
  }

  if (locaisParaExibir.length === 0) {
    gridEspacosReservas.innerHTML = `
      <div style="padding: 2.5rem 1.5rem; text-align: center; color: var(--text-muted); background: #F8FAFC; border-radius: var(--radius-md); border: 1px dashed var(--border-subtle);">
        <i class="fa-solid fa-building-circle-xmark" style="font-size: 2.2rem; color: #94A3B8; margin-bottom: 0.75rem; display: block;"></i>
        <h4 style="font-weight: 700; color: var(--text-primary);">Nenhum espaço cadastrado</h4>
        <p style="font-size: 0.85rem; margin-top: 0.25rem;">Cadastre os locais no Painel Administrativo para acompanhar a ocupação de cada espaço.</p>
      </div>
    `;
    return;
  }

  locaisParaExibir.forEach(localObj => {
    const nomeLocal = localObj.nome;
    const salasVinculadasNomes = obterNomesSalasVinculadas(nomeLocal, locaisLista);

    // Encontrar reservas para este local OU salas vinculadas (suporta múltiplos locais no mesmo evento)
    const reservasLocal = eventosValidos.filter(e => {
      if (isEventoCancelado(e)) return false;
      const locaisDoEvento = obterLocaisEvento(e);
      return locaisDoEvento.some(locEv => {
        if (locEv.trim().toLowerCase() === nomeLocal.trim().toLowerCase()) return true;
        return estaoSalasVinculadas(nomeLocal, locEv, locaisLista);
      });
    });

    // Ordenar reservas por data e horário
    reservasLocal.sort((a, b) => {
      if (a.data === b.data) return (a.horario || a.horaInicio || '').localeCompare(b.horario || b.horaInicio || '');
      return a.data.localeCompare(b.data);
    });

    const cardLocal = document.createElement('div');
    cardLocal.className = 'espaco-reserva-card';
    cardLocal.style.cssText = 'background: #FFFFFF; border: 1px solid var(--border-subtle); border-radius: var(--radius-md); padding: 1.25rem; box-shadow: var(--shadow-sm);';

    const temReservas = reservasLocal.length > 0;

    let corpoHtml = '';
    if (temReservas) {
      corpoHtml = `
        <div style="display: flex; flex-direction: column; gap: 0.65rem; margin-top: 0.85rem;">
          ${reservasLocal.map(res => {
            const badgeData = formatarDataBadge(res.data);
            const intervalo = calcularIntervaloEvento(res);
            const horarioTexto = intervalo 
              ? `${intervalo.horaInicioFormatada} às ${intervalo.horaFimFormatada}`
              : (res.horario || res.horaInicio);
            const ehReservaDireta = isEventoInterno(res);
            const locaisDoEvento = obterLocaisEvento(res);
            const reservadoDiretoNesteLocal = locaisDoEvento.some(l => l.trim().toLowerCase() === nomeLocal.trim().toLowerCase());
            const ehDeSalaVinculada = !reservadoDiretoNesteLocal;
            const salasVinculadasQueOcupam = locaisDoEvento.filter(l => estaoSalasVinculadas(nomeLocal, l, locaisLista) && l.trim().toLowerCase() !== nomeLocal.trim().toLowerCase());

            return `
              <div style="display: flex; align-items: center; justify-content: space-between; gap: 1rem; padding: 0.65rem 0.85rem; background: #F8FAFC; border: 1px solid var(--border-subtle); border-radius: var(--radius-sm); flex-wrap: wrap;">
                <div style="display: flex; align-items: center; gap: 0.75rem;">
                  <div style="background: var(--brand-primary); color: #FFF; font-weight: 800; font-size: 0.75rem; padding: 0.25rem 0.5rem; border-radius: var(--radius-sm); text-align: center; min-width: 48px;">
                    <div>${badgeData.dia} ${badgeData.mes}</div>
                  </div>
                  <div>
                    <div style="font-weight: 700; color: var(--text-primary); font-size: 0.95rem; display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap;">
                      <span>${res.assunto}</span>
                      ${ehReservaDireta 
                        ? '<span class="tag tag-indigo" style="font-size: 0.68rem; font-weight: 700;"><i class="fa-solid fa-lock"></i> Evento Interno</span>' 
                        : '<span class="tag tag-blue" style="font-size: 0.68rem; font-weight: 700;"><i class="fa-solid fa-calendar-check"></i> Evento Público</span>'}
                      ${ehDeSalaVinculada 
                        ? `<span class="tag tag-purple" style="font-size: 0.68rem; font-weight: 700;"><i class="fa-solid fa-link"></i> Ocupado via sala vinculada: ${salasVinculadasQueOcupam.join(', ') || res.local}</span>` 
                        : ''}
                    </div>
                    <div style="font-size: 0.8rem; color: var(--text-muted); display: flex; gap: 0.75rem; flex-wrap: wrap; margin-top: 0.15rem;">
                      <span><i class="fa-regular fa-clock" style="color: var(--brand-primary-light);"></i> ${horarioTexto}</span>
                      ${res.publicoEsperado ? `<span><i class="fa-solid fa-users"></i> ${res.publicoEsperado} pessoas</span>` : ''}
                      ${res.abertoPor ? `<span><i class="fa-solid fa-user-pen"></i> Solicitante: ${res.abertoPor}</span>` : ''}
                      ${res.responsavel ? `<span><i class="fa-solid fa-user-tie"></i> Resp: ${res.responsavel}</span>` : ''}
                    </div>
                  </div>
                </div>
                <span class="tag tag-rose" style="font-size: 0.75rem; font-weight: 700;">
                  <i class="fa-solid fa-lock"></i> Ocupado
                </span>
              </div>
            `;
          }).join('')}
        </div>
      `;
    } else {
      corpoHtml = `
        <div style="margin-top: 0.65rem; padding: 0.65rem 0.85rem; background: #ECFDF5; border: 1px solid #A7F3D0; border-radius: var(--radius-sm); display: flex; align-items: center; justify-content: space-between;">
          <span style="font-size: 0.85rem; color: #047857; font-weight: 600;">
            <i class="fa-solid fa-circle-check"></i> Espaço livre e disponível ${dataFiltro ? 'nesta data' : 'para novas programações'}
          </span>
          <span class="tag tag-emerald" style="font-size: 0.72rem; font-weight: 700;">Disponível</span>
        </div>
      `;
    }

    cardLocal.innerHTML = `
      <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid var(--border-subtle); padding-bottom: 0.65rem;">
        <div style="display: flex; align-items: center; gap: 0.5rem;">
          <div style="width: 32px; height: 32px; border-radius: var(--radius-sm); background: #EFF6FF; color: var(--brand-primary-light); display: flex; align-items: center; justify-content: center; font-size: 1rem;">
            <i class="fa-solid fa-location-dot"></i>
          </div>
          <div>
            <h4 style="font-size: 1.05rem; font-weight: 800; color: var(--text-primary);">${nomeLocal}</h4>
            ${salasVinculadasNomes.length > 0 ? `
              <div style="font-size: 0.74rem; color: #2563EB; font-weight: 600; margin-top: 0.15rem; display: flex; align-items: center; gap: 0.35rem;">
                <i class="fa-solid fa-link" style="font-size: 0.68rem;"></i> Espaço compartilhado com: <strong>${salasVinculadasNomes.join(', ')}</strong>
              </div>
            ` : ''}
          </div>
        </div>
        <div>
          ${temReservas ? `<span class="tag tag-amber" style="font-size: 0.75rem;"><i class="fa-solid fa-calendar-check"></i> ${reservasLocal.length} reserva(s)</span>` : ''}
        </div>
      </div>
      ${corpoHtml}
    `;

    gridEspacosReservas.appendChild(cardLocal);
  });
}

/* ==========================================================================
   MODO TELÃO / PAINEL TV ESTILO AEROPORTO (DIGITAL SIGNAGE ROTATIVO)
   ========================================================================== */

function configurarEventosTv() {
  if (btnModoTv) {
    btnModoTv.addEventListener('click', abrirModoTv);
  }
  if (btnTvFechar) {
    btnTvFechar.addEventListener('click', fecharModoTv);
  }
  if (btnTvFullscreen) {
    btnTvFullscreen.addEventListener('click', toggleFullscreenTv);
  }
  if (btnTvPrev) {
    btnTvPrev.addEventListener('click', anteriorSlideTv);
  }
  if (btnTvNext) {
    btnTvNext.addEventListener('click', proximoSlideTv);
  }
  if (btnTvPausePlay) {
    btnTvPausePlay.addEventListener('click', alternarPausaTv);
  }
  if (btnTvToggleSemana) {
    btnTvToggleSemana.addEventListener('click', alternarSemanaManualTv);
  }

  // Teclado no modo TV
  window.addEventListener('keydown', (e) => {
    if (!modoTvAtivo) return;

    if (e.key === 'Escape') {
      fecharModoTv();
    } else if (e.key === 'ArrowRight' || e.key === 'PageDown') {
      e.preventDefault();
      proximoSlideTv();
    } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
      e.preventDefault();
      anteriorSlideTv();
    } else if (e.key === ' ' || e.key === 'Spacebar') {
      e.preventDefault();
      alternarPausaTv();
    } else if (e.key === 'f' || e.key === 'F') {
      e.preventDefault();
      toggleFullscreenTv();
    } else if (e.key === 'w' || e.key === 'W') {
      e.preventDefault();
      alternarSemanaManualTv();
    }
  });
}

function iniciarRelogioTv() {
  atualizarRelogioTv();
  if (timerRelogioTv) clearInterval(timerRelogioTv);
  timerRelogioTv = setInterval(atualizarRelogioTv, 1000);
}

function pararRelogioTv() {
  if (timerRelogioTv) {
    clearInterval(timerRelogioTv);
    timerRelogioTv = null;
  }
}

function atualizarRelogioTv() {
  const agora = new Date();
  const horas = String(agora.getHours()).padStart(2, '0');
  const minutos = String(agora.getMinutes()).padStart(2, '0');
  const segundos = String(agora.getSeconds()).padStart(2, '0');
  
  if (tvClockDisplay) {
    tvClockDisplay.textContent = `${horas}:${minutos}:${segundos}`;
  }

  // A cada virada de minuto, verificar se a semana ou os eventos mudaram automaticamente
  if (segundos === '00' && modoTvAtivo) {
    const semanaAntIso = semanaTvExibida ? semanaTvExibida.segundaIso : '';
    const { semana } = calcularSemanaTvAtiva();
    if (semana && semana.segundaIso !== semanaAntIso) {
      atualizarListaEventosTv();
      renderizarSidebarTv();
      renderizarSlideTv(indiceTvAtual);
    }
  }

  atualizarHeaderDataTv();
}

function atualizarHeaderDataTv() {
  if (!tvDataDisplay || !semanaTvExibida) return;
  
  let badgeTipoHtml = '';
  if (tipoSemanaTv === 'proxima') {
    badgeTipoHtml = '<span style="background: rgba(16, 185, 129, 0.15); border: 1px solid #059669; color: #065F46; font-size: 0.7rem; font-weight: 800; padding: 0.2rem 0.55rem; border-radius: 999px; margin-right: 0.5rem; text-transform: uppercase; letter-spacing: 0.05em;"><i class="fa-solid fa-forward"></i> Próxima Semana</span>';
  } else if (tipoSemanaTv === 'futura') {
    badgeTipoHtml = '<span style="background: rgba(99, 102, 241, 0.15); border: 1px solid #4F46E5; color: #3730A3; font-size: 0.7rem; font-weight: 800; padding: 0.2rem 0.55rem; border-radius: 999px; margin-right: 0.5rem; text-transform: uppercase; letter-spacing: 0.05em;"><i class="fa-solid fa-calendar-days"></i> Programação Futura</span>';
  } else {
    badgeTipoHtml = '<span style="background: rgba(79, 70, 229, 0.12); border: 1px solid #4F46E5; color: #4338CA; font-size: 0.7rem; font-weight: 800; padding: 0.2rem 0.55rem; border-radius: 999px; margin-right: 0.5rem; text-transform: uppercase; letter-spacing: 0.05em;"><i class="fa-solid fa-calendar-day"></i> Semana Atual</span>';
  }

  tvDataDisplay.innerHTML = `${badgeTipoHtml} <span style="font-weight: 800; color: #0F172A;">${semanaTvExibida.textoFormatado}</span>`;
}

function abrirModoTv() {
  if (!painelTvModal) return;

  modoTvAtivo = true;
  painelTvModal.style.display = 'flex';
  document.body.style.overflow = 'hidden';

  offsetSemanaManual = null; // Inicia em modo automático inteligente
  iniciarRelogioTv();
  atualizarListaEventosTv();
  
  indiceTvAtual = 0;
  tvPausado = false;
  atualizarBotaoPausaTv();
  atualizarBotaoToggleSemana();

  renderizarSidebarTv();
  renderizarSlideTv(indiceTvAtual);
  iniciarProgressoSlideTv();

  // Ativação da camada de prevenção de descanso e sono do Amazon Firestick
  iniciarAntiRepousoTv();
}

function fecharModoTv() {
  if (!painelTvModal) return;

  modoTvAtivo = false;
  pararProgressoSlideTv();
  pararRelogioTv();
  pararAntiRepousoTv();

  if (document.fullscreenElement) {
    try { document.exitFullscreen().catch(() => {}); } catch (e) {}
  }

  painelTvModal.style.display = 'none';
  document.body.style.overflow = '';
}

/* ==========================================================================
   PREVENÇÃO DE REPOUSO / TELA PRETA NO AMAZON FIRE TV STICK (SILK BROWSER)
   ========================================================================== */

async function iniciarAntiRepousoTv() {
  // 1. Screen Wake Lock API nativa
  solicitarWakeLockTv();

  // 2. Stream de vídeo dinâmico em loop contínuo (Ativa o subsistema de mídia do Fire OS)
  iniciarVideoStreamKeepAwake();

  // 3. Heartbeat periódico para registrar atividade contínua no browser
  if (keepAwakeHeartbeat) clearInterval(keepAwakeHeartbeat);
  keepAwakeHeartbeat = setInterval(() => {
    if (!modoTvAtivo) return;
    const vid = document.getElementById('tv-keep-awake-video');
    if (vid && vid.paused) {
      vid.play().catch(() => {});
    }
  }, 20000);

  // 4. Reconexão em caso de mudança de visibilidade (ex: usuário usou controle remoto da TV)
  document.addEventListener('visibilitychange', tratarMudancaVisibilidadeTv);
}

async function solicitarWakeLockTv() {
  if ('wakeLock' in navigator) {
    try {
      wakeLockSentinel = await navigator.wakeLock.request('screen');
      wakeLockSentinel.addEventListener('release', () => {
        wakeLockSentinel = null;
      });
      console.log('[Firestick Anti-Repouso] Screen WakeLock adquirido.');
    } catch (err) {
      console.warn('[Firestick Anti-Repouso] WakeLock não suportado ou bloqueado; mantendo via mídia contínua:', err);
    }
  }
}

function iniciarVideoStreamKeepAwake() {
  try {
    let videoEl = document.getElementById('tv-keep-awake-video');
    if (!videoEl) {
      videoEl = document.createElement('video');
      videoEl.id = 'tv-keep-awake-video';
      videoEl.style.cssText = 'position:fixed;bottom:0;right:0;width:2px;height:2px;opacity:0.01;pointer-events:none;z-index:-1;';
      document.body.appendChild(videoEl);
    }

    videoEl.muted = true;
    videoEl.loop = true;
    videoEl.setAttribute('playsinline', '');
    videoEl.setAttribute('webkit-playsinline', '');

    // Criação de Canvas com animação de 1 FPS (troca de pixel) para manter a sessão de mídia ativa no Silk
    const canvas = document.createElement('canvas');
    canvas.width = 16;
    canvas.height = 16;
    const ctx = canvas.getContext('2d');

    let toggle = false;
    if (keepAwakeInterval) clearInterval(keepAwakeInterval);
    keepAwakeInterval = setInterval(() => {
      if (!modoTvAtivo) return;
      toggle = !toggle;
      ctx.fillStyle = toggle ? '#000000' : '#010101';
      ctx.fillRect(0, 0, 16, 16);
    }, 1000);

    if (canvas.captureStream) {
      videoEl.srcObject = canvas.captureStream(1);
    } else {
      videoEl.src = 'data:video/mp4;base64,AAAAHGZ0eXBpc29tAAAAAGlzb21tcDQyAAAACHZyZWVhAAABuG1kYXQ=';
    }

    const playPromise = videoEl.play();
    if (playPromise !== undefined) {
      playPromise.catch((err) => {
        console.log('[Firestick Anti-Repouso] Aguardando interação do controle:', err);
      });
    }
  } catch (e) {
    console.warn('[Firestick Anti-Repouso] Erro na configuração do vídeo:', e);
  }
}

function tratarMudancaVisibilidadeTv() {
  if (document.visibilityState === 'visible' && modoTvAtivo) {
    solicitarWakeLockTv();
    iniciarVideoStreamKeepAwake();
  }
}

function pararAntiRepousoTv() {
  document.removeEventListener('visibilitychange', tratarMudancaVisibilidadeTv);

  if (wakeLockSentinel) {
    try {
      wakeLockSentinel.release();
    } catch (e) {}
    wakeLockSentinel = null;
  }

  if (keepAwakeInterval) {
    clearInterval(keepAwakeInterval);
    keepAwakeInterval = null;
  }

  if (keepAwakeHeartbeat) {
    clearInterval(keepAwakeHeartbeat);
    keepAwakeHeartbeat = null;
  }

  const videoEl = document.getElementById('tv-keep-awake-video');
  if (videoEl) {
    try {
      videoEl.pause();
      videoEl.srcObject = null;
    } catch (e) {}
  }
}

function toggleFullscreenTv() {
  if (!document.fullscreenElement) {
    if (painelTvModal.requestFullscreen) {
      painelTvModal.requestFullscreen().catch(() => {});
    }
    if (btnTvFullscreen) btnTvFullscreen.innerHTML = '<i class="fa-solid fa-compress"></i>';
  } else {
    if (document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
    if (btnTvFullscreen) btnTvFullscreen.innerHTML = '<i class="fa-solid fa-expand"></i>';
  }
}

/**
 * Calcula dinamicamente qual semana deve ser exibida no painel TV:
 * - Se houver eventos não passados na semana atual -> Semana Atual
 * - Se a semana atual já acabou (ou não possui eventos restantes) -> Próxima Semana
 * - Se a próxima semana também não tiver eventos -> Semana Futura mais próxima
 */
function calcularSemanaTvAtiva() {
  const agora = new Date();

  // Seleção manual forçada pelo usuário
  if (offsetSemanaManual !== null) {
    const sem = obterIntervaloSemana(agora, offsetSemanaManual);
    const tipo = offsetSemanaManual === 0 ? 'atual' : (offsetSemanaManual === 1 ? 'proxima' : 'futura');
    return { semana: sem, tipo };
  }

  // 1. Verificar Semana Atual (offset 0)
  const semanaAtual = obterIntervaloSemana(agora, 0);
  const eventosSemanaAtual = todosEventos.filter(e => {
    if (isEventoInterno(e)) return false;
    if (e.status === 'cancelado' || e.status === 'excluido') return false;
    return e.data >= semanaAtual.segundaIso && e.data <= semanaAtual.domingoIso;
  });

  const eventosRestantesSemanaAtual = eventosSemanaAtual.filter(e => !isEventoPassado(e));

  // Se ainda existem eventos a acontecer nesta semana, mantemos a semana atual
  if (eventosRestantesSemanaAtual.length > 0) {
    return {
      semana: semanaAtual,
      tipo: 'atual'
    };
  }

  // 2. Quando a semana atual acabar (todos os eventos já ocorreram ou semana sem eventos),
  // avança automaticamente para a Próxima Semana (offset 1)
  const semanaProxima = obterIntervaloSemana(agora, 1);
  const eventosSemanaProxima = todosEventos.filter(e => {
    if (isEventoInterno(e)) return false;
    if (e.status === 'cancelado' || e.status === 'excluido') return false;
    return e.data >= semanaProxima.segundaIso && e.data <= semanaProxima.domingoIso;
  });

  if (eventosSemanaProxima.length > 0) {
    return {
      semana: semanaProxima,
      tipo: 'proxima'
    };
  }

  // 3. Se a próxima semana também estiver sem eventos, buscar a semana futura com eventos mais próxima
  const proximosFuturos = todosEventos.filter(e => !isEventoInterno(e) && !isEventoPassado(e) && e.status !== 'cancelado' && e.status !== 'excluido');
  if (proximosFuturos.length > 0) {
    proximosFuturos.sort((a, b) => a.data.localeCompare(b.data));
    const semanaFutura = obterIntervaloSemana(proximosFuturos[0].data, 0);
    return {
      semana: semanaFutura,
      tipo: 'futura'
    };
  }

  // Padrão: Próxima semana
  return {
    semana: semanaProxima,
    tipo: 'proxima'
  };
}

function alternarSemanaManualTv() {
  if (tipoSemanaTv === 'atual' || offsetSemanaManual === 0) {
    offsetSemanaManual = 1; // Ir para próxima semana
  } else {
    offsetSemanaManual = 0; // Voltar para semana atual
  }

  atualizarListaEventosTv();
  indiceTvAtual = 0;
  atualizarBotaoToggleSemana();
  renderizarSidebarTv();
  renderizarSlideTv(indiceTvAtual);
  reiniciarProgressoSlideTv();
}

function atualizarBotaoToggleSemana() {
  if (!btnTvToggleSemana) return;
  if (tipoSemanaTv === 'proxima' || offsetSemanaManual === 1) {
    btnTvToggleSemana.innerHTML = '<i class="fa-solid fa-calendar-day"></i> <span id="tv-semana-toggle-texto">Semana Atual</span>';
    btnTvToggleSemana.title = "Ver Semana Atual (W)";
  } else {
    btnTvToggleSemana.innerHTML = '<i class="fa-solid fa-forward"></i> <span id="tv-semana-toggle-texto">Próxima Semana</span>';
    btnTvToggleSemana.title = "Ver Próxima Semana (W)";
  }
}

function atualizarListaEventosTv() {
  const { semana, tipo } = calcularSemanaTvAtiva();
  semanaTvExibida = semana;
  tipoSemanaTv = tipo;

  // Filtrar eventos do intervalo calculado (excluindo eventos internos e eventos passados)
  let lista = todosEventos.filter(e => {
    if (isEventoInterno(e)) return false;
    if (isEventoCancelado(e)) return false;
    // REGRA SOLICITADA: Nunca exibir eventos que já passaram no painel da TV, somente de hoje e futuros
    if (isEventoPassado(e)) return false;
    return e.data >= semana.segundaIso && e.data <= semana.domingoIso;
  });

  // Ordenar cronologicamente por data e depois por horário
  lista.sort((a, b) => {
    if (a.data === b.data) {
      return (a.horaInicio || a.horario || '').localeCompare(b.horaInicio || b.horario || '');
    }
    return a.data.localeCompare(b.data);
  });

  eventosTv = lista;

  if (tvTotalHojeBadge) {
    const rotuloBadge = tipo === 'proxima' ? 'na próx. semana' : (tipo === 'futura' ? 'programados' : 'nesta semana');
    tvTotalHojeBadge.textContent = `${eventosTv.length} evento(s) ${rotuloBadge}`;
  }

  // Atualizar título da sidebar
  const sidebarTituloEl = document.querySelector('.tv-sidebar-title');
  if (sidebarTituloEl) {
    if (tipo === 'proxima') {
      sidebarTituloEl.innerHTML = '<i class="fa-solid fa-forward" style="color: #059669;"></i> Próxima Semana';
    } else if (tipo === 'futura') {
      sidebarTituloEl.innerHTML = '<i class="fa-solid fa-calendar-days" style="color: #4F46E5;"></i> Programação Futura';
    } else {
      sidebarTituloEl.innerHTML = '<i class="fa-solid fa-calendar-week" style="color: #4F46E5;"></i> Programação da Semana';
    }
  }

  atualizarHeaderDataTv();
  atualizarBotaoToggleSemana();
}

function renderizarSidebarTv() {
  if (!tvSidebarList) return;
  tvSidebarList.innerHTML = '';

  if (eventosTv.length === 0) {
    tvSidebarList.innerHTML = `
      <div style="padding: 1.5rem 1rem; text-align: center; color: #64748B; font-size: 0.9rem;">
        <i class="fa-solid fa-calendar-xmark" style="font-size: 2rem; color: #94A3B8; margin-bottom: 0.5rem; display: block;"></i>
        Nenhum evento agendado.
      </div>
    `;
    return;
  }

  eventosTv.forEach((ev, idx) => {
    const item = document.createElement('div');
    item.className = `tv-flight-item ${idx === indiceTvAtual ? 'active' : ''}`;
    item.dataset.tvIndex = idx;

    const intervalo = calcularIntervaloEvento(ev);
    const horaTexto = intervalo ? intervalo.horaInicioFormatada : (ev.horaInicio || '08:00');
    const badgeData = formatarDataBadge(ev.data);

    item.innerHTML = `
      <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; min-width: 54px; background: #EEF2FF; border: 1px solid #C7D2FE; border-radius: var(--radius-sm); padding: 0.25rem 0.35rem; text-align: center;">
        <span style="font-size: 0.65rem; font-weight: 800; color: #4F46E5; text-transform: uppercase;">${badgeData.diaSemana}</span>
        <span style="font-size: 0.82rem; font-weight: 800; color: #0F172A; line-height: 1;">${badgeData.dia}/${badgeData.mes}</span>
      </div>
      <div class="tv-flight-info" style="flex: 1; min-width: 0;">
        <div class="tv-flight-title" style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis; color: #0F172A;">${ev.assunto}</div>
        <div style="display: flex; gap: 0.5rem; align-items: center; font-size: 0.78rem; color: #475569; margin-top: 0.15rem;">
          <span><i class="fa-regular fa-clock" style="color: #4F46E5;"></i> ${horaTexto}</span>
          <span>&bull;</span>
          <span style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis;"><i class="fa-solid fa-location-dot" style="color: #6366F1;"></i> ${ev.local || 'A definir'}</span>
        </div>
      </div>
    `;

    item.addEventListener('click', () => {
      indiceTvAtual = idx;
      renderizarSlideTv(indiceTvAtual);
      reiniciarProgressoSlideTv();
    });

    tvSidebarList.appendChild(item);
  });
}

function renderizarSlideTv(indice) {
  if (!tvHeroPanel) return;

  if (eventosTv.length === 0) {
    const rotuloSemana = tipoSemanaTv === 'proxima' ? 'próxima semana' : (tipoSemanaTv === 'futura' ? 'semana selecionada' : 'semana atual');
    tvHeroPanel.innerHTML = `
      <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100%; text-align: center; padding: 3rem;">
        <div style="width: 90px; height: 90px; border-radius: 50%; background: #EEF2FF; display: flex; align-items: center; justify-content: center; font-size: 2.5rem; color: #4F46E5; margin-bottom: 1.5rem; box-shadow: 0 4px 20px rgba(79, 70, 229, 0.15);">
          <i class="fa-solid fa-calendar-check"></i>
        </div>
        <h2 style="font-size: 2rem; font-weight: 800; color: #0F172A; margin-bottom: 0.75rem;">Nenhum evento programado para a ${rotuloSemana}</h2>
        <p style="font-size: 1.15rem; color: #475569; max-width: 540px; line-height: 1.5;">
          A programação de <strong>${obterNomeOrganizacao()}</strong> para o período de <strong>${semanaTvExibida ? semanaTvExibida.textoFormatado : 'Segunda a Domingo'}</strong> está livre. Novos eventos cadastrados aparecerão aqui instantaneamente.
        </p>
      </div>
    `;
    if (tvSlideCounter) tvSlideCounter.textContent = '0 de 0';
    return;
  }

  // Garantir índice válido
  if (indice < 0) indice = 0;
  if (indice >= eventosTv.length) indice = eventosTv.length - 1;
  indiceTvAtual = indice;

  const ev = eventosTv[indice];
  const intervalo = calcularIntervaloEvento(ev);
  const dataExtenso = formatarDataExtenso(ev.data);
  const statusData = obterStatusData(ev);

  // Segmentos
  let segmentosHtml = '';
  const segmentos = ev.segmento || [];
  if (segmentos.includes('Todos os Segmentos')) {
    segmentosHtml = `<span class="tv-tag-chip" style="background: #EEF2FF; border: 1px solid #818CF8; color: #312E81;"><i class="fa-solid fa-star"></i> Todos os Segmentos</span>`;
  } else if (segmentos.length > 0) {
    segmentosHtml = segmentos.map(s => {
      return `<span class="tv-tag-chip" style="background: #EEF2FF; border: 1px solid #C7D2FE; color: #3730A3;">${s}</span>`;
    }).join('');
  } else {
    segmentosHtml = `<span style="color: #64748B; font-size: 0.9rem; font-style: italic;">Público geral / não especificado</span>`;
  }

  // Áreas de Apoio
  let apoiosHtml = '';
  const apoios = ev.apoio || [];
  const detalhesApoio = ev.detalhesApoio || {};

  if (apoios.length > 0) {
    apoiosHtml = `
      <div class="tv-apoios-grid">
        ${apoios.map(nomeApoio => {
          const info = APOIOS_DISPONIVEIS.find(a => a.label === nomeApoio) || { icon: 'handshake-angle' };
          const det = detalhesApoio[nomeApoio] || {};
          
          let badges = [];
          if (det.qtd) badges.push(`<span class="tag tag-blue" style="font-size: 0.72rem; padding: 0.1rem 0.4rem;">${det.qtd} pessoa(s)</span>`);
          if (det.microfones) badges.push(`<span class="tag tag-indigo" style="font-size: 0.72rem; padding: 0.1rem 0.4rem;">${det.microfones} mic(s)</span>`);
          if (Array.isArray(det.opcoesMarcadas)) {
            det.opcoesMarcadas.forEach(op => {
              badges.push(`<span class="tag tag-indigo" style="font-size: 0.72rem; padding: 0.1rem 0.4rem;">${op}</span>`);
            });
          }
          if (det.som) badges.push(`<span class="tag tag-teal" style="font-size: 0.72rem; padding: 0.1rem 0.4rem;">Som</span>`);
          if (det.projecao) badges.push(`<span class="tag tag-teal" style="font-size: 0.72rem; padding: 0.1rem 0.4rem;">Projeção</span>`);
          if (det.iluminacao) badges.push(`<span class="tag tag-purple" style="font-size: 0.72rem; padding: 0.1rem 0.4rem;">Iluminação</span>`);
          if (det.notebook) badges.push(`<span class="tag tag-cyan" style="font-size: 0.72rem; padding: 0.1rem 0.4rem;">Notebook</span>`);
          if (det.precisaAmbulancia) badges.push(`<span class="tag tag-rose" style="font-size: 0.72rem; padding: 0.1rem 0.4rem;"><i class="fa-solid fa-truck-medical"></i> Ambulância</span>`);
          if (det.eletrica) badges.push(`<span class="tag tag-amber" style="font-size: 0.72rem; padding: 0.1rem 0.4rem;"><i class="fa-solid fa-bolt"></i> Elétrica/Tomadas</span>`);
          if (det.estrutura) badges.push(`<span class="tag tag-indigo" style="font-size: 0.72rem; padding: 0.1rem 0.4rem;"><i class="fa-solid fa-cubes"></i> Estrutura/Palco</span>`);
          if (det.mesasCadeiras) badges.push(`<span class="tag tag-teal" style="font-size: 0.72rem; padding: 0.1rem 0.4rem;"><i class="fa-solid fa-chair"></i> Mesas/Cadeiras</span>`);
          if (det.itens) {
            Object.entries(det.itens).forEach(([k, v]) => {
              badges.push(`<span class="tag tag-amber" style="font-size: 0.72rem; padding: 0.1rem 0.4rem;">${formatarNomeItemCopa(k)}: ${v}</span>`);
            });
          }
          if (det.outros) badges.push(`<span class="tag tag-indigo" style="font-size: 0.72rem; padding: 0.1rem 0.4rem;">${det.outros}</span>`);

          return `
            <div class="tv-apoio-card">
              <div class="tv-apoio-name">
                <i class="fa-solid fa-${info.icon}" style="color: #4F46E5; font-size: 0.8rem;"></i> ${nomeApoio}
              </div>
              ${badges.length > 0 ? `<div style="display: flex; flex-wrap: wrap; gap: 0.25rem; margin-top: 0.25rem;">${badges.join('')}</div>` : ''}
              ${det.observacoes ? `<div class="tv-apoio-detail" style="font-style: italic; margin-top: 0.2rem;">${det.observacoes}</div>` : ''}
            </div>
          `;
        }).join('')}
      </div>
    `;
  } else {
    apoiosHtml = `<span style="color: #64748B; font-size: 0.85rem; font-style: italic;">Nenhuma área de apoio necessária solicitada.</span>`;
  }

  tvHeroPanel.innerHTML = `
    <div>
      <!-- Topo do Card Focal -->
      <div class="tv-hero-top-bar">
        <div class="tv-hero-badges">
          <span class="tv-status-badge">
            <i class="fa-solid fa-satellite-dish"></i> ${statusData.texto || 'Programação'}
          </span>
          <div class="tv-time-badge">
            <i class="fa-regular fa-clock"></i> ${intervalo ? `${intervalo.horaInicioFormatada} às ${intervalo.horaFimFormatada}` : (ev.horario || ev.horaInicio)}
          </div>
          <div class="tv-location-badge">
            <i class="fa-solid fa-location-dot"></i> ${ev.local || 'Local a definir'}
          </div>
        </div>

        <div style="font-size: 0.9rem; color: #475569; font-weight: 600;">
          <i class="fa-regular fa-calendar"></i> ${dataExtenso}
        </div>
      </div>

      <!-- Título Principal do Evento -->
      <h2 class="tv-hero-title">${ev.assunto}</h2>

      <!-- Metadados de Solicitante, Responsável e Público -->
      <div class="tv-hero-meta-row">
        ${ev.publicoEsperado ? `
          <div class="tv-hero-meta-item">
            <i class="fa-solid fa-users" style="color: #4F46E5;"></i>
            <span>Público Esperado: <strong style="color: #0F172A;">${ev.publicoEsperado} pessoas</strong></span>
          </div>
        ` : ''}
        ${ev.abertoPor ? `
          <div class="tv-hero-meta-item">
            <i class="fa-solid fa-user-pen" style="color: #6366F1;"></i>
            <span>Solicitante: <strong style="color: #0F172A;">${ev.abertoPor}</strong></span>
          </div>
        ` : ''}
        ${ev.responsavel ? `
          <div class="tv-hero-meta-item">
            <i class="fa-solid fa-user-tie" style="color: #0F172A;"></i>
            <span>Responsável: <strong style="color: #0F172A;">${ev.responsavel}</strong></span>
          </div>
        ` : ''}
      </div>

      <!-- Seções de Segmentos e Apoio / Reserva de Espaço -->
      ${ev.tipoRegistro === 'reserva_sala' ? `
        <div class="tv-section-box" style="margin-top: 0.75rem;">
          <div class="tv-section-title">
            <i class="fa-solid fa-building-circle-check" style="color: #4F46E5;"></i> Reserva de Sala / Espaço
          </div>
          <div style="font-size: 1rem; color: #1E293B; line-height: 1.5; margin-top: 0.35rem;">
            Espaço reservado: <strong style="color: #4F46E5;">${ev.local || 'Local a definir'}</strong>.
            ${ev.observacoes ? `<div style="margin-top: 0.25rem; font-style: italic; color: #475569;">${ev.observacoes}</div>` : ''}
          </div>
        </div>
      ` : `
        <div class="tv-hero-sections-grid">
          <div class="tv-section-box">
            <div class="tv-section-title">
              <i class="fa-solid fa-layer-group" style="color: #4F46E5;"></i> Segmentos / Grupos Envolvidos
            </div>
            <div class="tv-tags-wrap">
              ${segmentosHtml}
            </div>
          </div>

          <div class="tv-section-box">
            <div class="tv-section-title">
              <i class="fa-solid fa-handshake-angle" style="color: #0284C7;"></i> Áreas de Apoio Mobilizadas
            </div>
            ${apoiosHtml}
          </div>
        </div>
      `}

      <!-- Observações extras -->
      ${ev.observacoes ? `
        <div class="tv-obs-box">
          <strong style="display: block; margin-bottom: 0.2rem; font-size: 0.78rem; text-transform: uppercase; color: #92400E;">
            <i class="fa-solid fa-circle-info"></i> Orientações / Observações:
          </strong>
          ${ev.observacoes}
        </div>
      ` : ''}
    </div>
  `;

  // Reset do scroll do Hero Panel
  tvHeroPanel.scrollTop = 0;

  // Animação de entrada
  tvHeroPanel.classList.remove('tv-slide-animate');
  void tvHeroPanel.offsetWidth; // trigger reflow
  tvHeroPanel.classList.add('tv-slide-animate');

  // Atualizar contador no footer
  if (tvSlideCounter) {
    tvSlideCounter.textContent = `Evento ${indice + 1} de ${eventosTv.length}`;
  }

  // Atualizar destaque na sidebar
  if (tvSidebarList) {
    tvSidebarList.querySelectorAll('.tv-flight-item').forEach((it, i) => {
      it.classList.toggle('active', i === indice);
    });
    const activeItem = tvSidebarList.querySelector(`[data-tv-index="${indice}"]`);
    if (activeItem) {
      activeItem.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }
}

function iniciarProgressoSlideTv() {
  pararProgressoSlideTv();
  tempoDecorridoSlide = 0;
  if (tvProgressBar) tvProgressBar.style.width = '0%';
  if (tvHeroPanel) tvHeroPanel.scrollTop = 0;

  if (eventosTv.length <= 1) {
    if (tvProgressBar) tvProgressBar.style.width = '100%';
    return;
  }

  const intervaloMs = 100;
  timerProgressoTv = setInterval(() => {
    if (tvPausado) return;

    tempoDecorridoSlide += intervaloMs;
    const pct = Math.min(100, (tempoDecorridoSlide / DURACAO_SLIDE_TV_MS) * 100);
    if (tvProgressBar) tvProgressBar.style.width = `${pct}%`;

    // Rolagem automática suave do conteúdo se for maior que a tela (entre 2.5s e 8.5s)
    if (tvHeroPanel) {
      const scrollMax = tvHeroPanel.scrollHeight - tvHeroPanel.clientHeight;
      if (scrollMax > 15 && tempoDecorridoSlide > 2000) {
        const scrollProgress = Math.min(1, (tempoDecorridoSlide - 2000) / 6000);
        tvHeroPanel.scrollTop = scrollProgress * scrollMax;
      }
    }

    if (tempoDecorridoSlide >= DURACAO_SLIDE_TV_MS) {
      proximoSlideTv();
    }
  }, intervaloMs);
}

function pararProgressoSlideTv() {
  if (timerProgressoTv) {
    clearInterval(timerProgressoTv);
    timerProgressoTv = null;
  }
}

function reiniciarProgressoSlideTv() {
  iniciarProgressoSlideTv();
}

function proximoSlideTv() {
  if (eventosTv.length <= 1) return;
  indiceTvAtual = (indiceTvAtual + 1) % eventosTv.length;
  renderizarSlideTv(indiceTvAtual);
  reiniciarProgressoSlideTv();
}

function anteriorSlideTv() {
  if (eventosTv.length <= 1) return;
  indiceTvAtual = (indiceTvAtual - 1 + eventosTv.length) % eventosTv.length;
  renderizarSlideTv(indiceTvAtual);
  reiniciarProgressoSlideTv();
}

function alternarPausaTv() {
  tvPausado = !tvPausado;
  atualizarBotaoPausaTv();
}

function atualizarBotaoPausaTv() {
  if (!btnTvPausePlay || !tvPlayStatus) return;
  if (tvPausado) {
    btnTvPausePlay.innerHTML = '<i class="fa-solid fa-play"></i> <span id="tv-play-status">Continuar</span>';
  } else {
    btnTvPausePlay.innerHTML = '<i class="fa-solid fa-pause"></i> <span id="tv-play-status">Pausar</span>';
  }
}
