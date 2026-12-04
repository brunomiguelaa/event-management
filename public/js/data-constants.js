/**
 * data-constants.js - Definições de Segmentos, Apoios, Presets e Utilitários
 * EventManagement
 */

export const STORAGE_KEY_CONFIG = 'eventmanagement_config';

export const CORES_TAG_DISPONIVEIS = [
  { id: 'indigo', label: 'Indigo' },
  { id: 'blue', label: 'Azul' },
  { id: 'emerald', label: 'Esmeralda' },
  { id: 'teal', label: 'Verde-água' },
  { id: 'cyan', label: 'Ciano' },
  { id: 'purple', label: 'Roxo' },
  { id: 'amber', label: 'Âmbar' },
  { id: 'orange', label: 'Laranja' },
  { id: 'rose', label: 'Rosa' }
];

export const ICONES_APOIO_DISPONIVEIS = [
  { id: 'handshake-angle', label: 'Apoio Geral' },
  { id: 'video', label: 'Audiovisual' },
  { id: 'coffee', label: 'Copa / Catering' },
  { id: 'shield', label: 'Segurança' },
  { id: 'screwdriver-wrench', label: 'Manutenção' },
  { id: 'sparkles', label: 'Higienização' },
  { id: 'door-open', label: 'Recepção' },
  { id: 'laptop-code', label: 'TI / Tecnologia' },
  { id: 'megaphone', label: 'Marketing' },
  { id: 'heart-pulse', label: 'Primeiros Socorros' },
  { id: 'user-check', label: 'Staff / Monitoria' },
  { id: 'truck', label: 'Logística' },
  { id: 'users', label: 'Pessoas / RH' },
  { id: 'briefcase', label: 'Gestão' },
  { id: 'cart-shopping', label: 'Compras' },
  { id: 'calculator', label: 'Financeiro' },
  { id: 'headset', label: 'Atendimento' },
  { id: 'award', label: 'Cerimonial' }
];

export const TIPOS_CAMPO_APOIO = [
  { id: 'simples', label: 'Simples (Apenas Observações)' },
  { id: 'equipe', label: 'Equipe (Quantidade de Pessoas)' },
  { id: 'itens_qtd', label: 'Itens com Quantidade (estilo Copa / Catering)' },
  { id: 'checklist', label: 'Checklist / Equipamentos Personalizáveis' },
  { id: 'saude', label: 'Saúde / Primeiros Socorros (Qtd. + Ambulância)' }
];

export const APOIOS_PADRAO = [
  {
    id: 'Audiovisual',
    label: 'Audiovisual',
    icon: 'video',
    color: 'indigo',
    tipoCampos: 'checklist',
    labelQuantidade: 'Qtd. de Microfones',
    opcoesChecklist: ['Sistema de Som', 'Projeção / Telão', 'Iluminação Especial', 'Notebook p/ Apresentação']
  },
  { id: 'Cerimonial', label: 'Cerimonial', icon: 'award', color: 'purple', tipoCampos: 'simples' },
  { id: 'Compras', label: 'Compras', icon: 'cart-shopping', color: 'amber', tipoCampos: 'simples' },
  {
    id: 'Copa',
    label: 'Copa',
    icon: 'coffee',
    color: 'orange',
    tipoCampos: 'itens_qtd',
    itensConfig: ['Café', 'Chá', 'Água', 'Biscoito', 'Lanche']
  },
  { id: 'Enfermaria', label: 'Enfermaria', icon: 'heart-pulse', color: 'rose', tipoCampos: 'saude' },
  { id: 'Financeiro', label: 'Financeiro', icon: 'calculator', color: 'emerald', tipoCampos: 'simples' },
  { id: 'Higienização', label: 'Higienização', icon: 'sparkles', color: 'cyan', tipoCampos: 'equipe' },
  { id: 'Logística', label: 'Logística', icon: 'truck', color: 'teal', tipoCampos: 'simples' },
  {
    id: 'Manutenção',
    label: 'Manutenção',
    icon: 'screwdriver-wrench',
    color: 'amber',
    tipoCampos: 'checklist',
    labelQuantidade: 'Qtd. de Profissionais',
    opcoesChecklist: ['Ponto de Energia / Tomadas', 'Montagem de Estrutura / Palco / Tenda', 'Disposição de Mesas / Cadeiras']
  },
  { id: 'Marketing', label: 'Marketing', icon: 'megaphone', color: 'purple', tipoCampos: 'simples' },
  { id: 'Monitoria', label: 'Monitoria', icon: 'user-check', color: 'teal', tipoCampos: 'equipe' },
  { id: 'Recepção', label: 'Recepção', icon: 'door-open', color: 'amber', tipoCampos: 'simples' },
  { id: 'RH', label: 'RH', icon: 'users', color: 'blue', tipoCampos: 'simples' },
  { id: 'Segurança', label: 'Segurança', icon: 'shield', color: 'blue', tipoCampos: 'equipe' },
  { id: 'TI', label: 'TI', icon: 'laptop-code', color: 'emerald', tipoCampos: 'simples' }
];

export const LOCAIS_PADRAO = [
  'Auditório Principal',
  'Sala Modular A',
  'Sala Modular B',
  'Teatro / Plenária',
  'Hall de Exposições',
  'Sala de Reuniões Executiva',
  'Sala de Treinamento 01',
  'Sala de Treinamento 02',
  'Espaço Coworking',
  'Lounge / Convivência',
  'Estúdio Audiovisual',
  'Terraço / Área Externa'
];

export const SEGMENTOS_PADRAO = [
  {
    id: 'gestao_operacoes',
    nome: 'Operações & Gestão',
    cor: 'indigo',
    icone: 'briefcase',
    turmas: [
      'Diretoria Executiva',
      'Operações',
      'Administrativo',
      'Financeiro',
      'Jurídico'
    ]
  },
  {
    id: 'tecnologia_produto',
    nome: 'Tecnologia & Produto',
    cor: 'blue',
    icone: 'laptop-code',
    turmas: [
      'Engenharia',
      'Produto',
      'Design / UX',
      'Dados & Analytics',
      'Suporte & TI'
    ]
  },
  {
    id: 'comercial_pessoas',
    nome: 'Comercial & Pessoas',
    cor: 'emerald',
    icone: 'users',
    turmas: [
      'Comercial / Vendas',
      'Marketing',
      'Sucesso do Cliente',
      'Recursos Humanos'
    ]
  },
  {
    id: 'comunidade_parceiros',
    nome: 'Comunidade & Externos',
    cor: 'purple',
    icone: 'globe',
    turmas: [
      'Clientes & Convidados',
      'Parceiros Estratégicos',
      'Fornecedores',
      'Imprensa'
    ]
  }
];

export const PRESETS_CONFIGURACAO = {
  corporativo: {
    label: 'Corporativo / Empresas (Padrão)',
    nomeOrganizacao: 'EventManagement',
    apoios: APOIOS_PADRAO,
    segmentos: SEGMENTOS_PADRAO
  },
  centro_eventos: {
    label: 'Centro de Convenções & Conferências',
    nomeOrganizacao: 'EventManagement • Centro de Eventos',
    apoios: [
      { id: 'Audiovisual', label: 'Audiovisual', icon: 'video', color: 'indigo' },
      { id: 'Cerimonial', label: 'Cerimonial', icon: 'award', color: 'purple' },
      { id: 'Copa', label: 'Copa', icon: 'coffee', color: 'orange' },
      { id: 'Credenciamento', label: 'Credenciamento', icon: 'headset', color: 'blue' },
      { id: 'Enfermaria', label: 'Enfermaria', icon: 'heart-pulse', color: 'rose' },
      { id: 'Higienização', label: 'Higienização', icon: 'sparkles', color: 'cyan' },
      { id: 'Logística', label: 'Logística', icon: 'truck', color: 'teal' },
      { id: 'Manutenção', label: 'Manutenção', icon: 'screwdriver-wrench', color: 'amber' },
      { id: 'Marketing', label: 'Marketing', icon: 'megaphone', color: 'purple' },
      { id: 'Monitoria', label: 'Monitoria', icon: 'user-check', color: 'teal' },
      { id: 'Recepção', label: 'Recepção', icon: 'door-open', color: 'amber' },
      { id: 'Segurança', label: 'Segurança', icon: 'shield', color: 'blue' },
      { id: 'TI', label: 'TI', icon: 'laptop-code', color: 'emerald' }
    ],
    segmentos: [
      {
        id: 'participantes',
        nome: 'Participantes',
        cor: 'indigo',
        icone: 'users',
        turmas: ['Público Geral', 'VIP / Executivo', 'Estudantes', 'Comunidade']
      },
      {
        id: 'conteudo',
        nome: 'Conteúdo & Palco',
        cor: 'blue',
        icone: 'microphone',
        turmas: ['Palestrantes', 'Painelistas', 'Curadoria', 'Mestres de Cerimônia']
      },
      {
        id: 'negocios',
        nome: 'Negócios & Exposição',
        cor: 'emerald',
        icone: 'briefcase',
        turmas: ['Patrocinadores', 'Expositores', 'Imprensa', 'Organização']
      }
    ]
  },
  educacional: {
    label: 'Universidade / Campus Educacional',
    nomeOrganizacao: 'EventManagement • Campus',
    apoios: [
      { id: 'Audiovisual', label: 'Audiovisual', icon: 'video', color: 'indigo' },
      { id: 'Biblioteca', label: 'Biblioteca', icon: 'award', color: 'teal' },
      { id: 'Copa', label: 'Copa', icon: 'coffee', color: 'orange' },
      { id: 'Enfermaria', label: 'Enfermaria', icon: 'heart-pulse', color: 'rose' },
      { id: 'Higienização', label: 'Higienização', icon: 'sparkles', color: 'cyan' },
      { id: 'Manutenção', label: 'Manutenção', icon: 'screwdriver-wrench', color: 'amber' },
      { id: 'Marketing', label: 'Marketing', icon: 'megaphone', color: 'purple' },
      { id: 'Monitoria', label: 'Monitoria', icon: 'user-check', color: 'teal' },
      { id: 'Recepção', label: 'Recepção', icon: 'door-open', color: 'amber' },
      { id: 'Secretaria', label: 'Secretaria', icon: 'briefcase', color: 'emerald' },
      { id: 'Segurança', label: 'Segurança', icon: 'shield', color: 'blue' },
      { id: 'TI', label: 'TI', icon: 'laptop-code', color: 'emerald' }
    ],
    segmentos: [
      {
        id: 'graduacao',
        nome: 'Graduação',
        cor: 'indigo',
        icone: 'layer-group',
        turmas: ['Exatas & Engenharia', 'Humanas & Sociais', 'Saúde & Biológicas', 'Negócios']
      },
      {
        id: 'pos_pesquisa',
        nome: 'Pós-Graduação & Pesquisa',
        cor: 'emerald',
        icone: 'globe',
        turmas: ['Mestrado', 'Doutorado', 'Extensão', 'Laboratórios']
      },
      {
        id: 'administrativo_campus',
        nome: 'Gestão & Comunidade',
        cor: 'teal',
        icone: 'users',
        turmas: ['Docentes', 'Administrativo', 'Visitantes']
      }
    ]
  }
};

function clonarLista(arr) {
  return JSON.parse(JSON.stringify(arr));
}

// Arrays vivos (live-mutated) consumidos por toda a aplicação
export const APOIOS_DISPONIVEIS = clonarLista(APOIOS_PADRAO);
export const ARVORE_SEGMENTOS = clonarLista(SEGMENTOS_PADRAO);
export const TODAS_TURMAS = ARVORE_SEGMENTOS.flatMap(s => s.turmas);
export const TODAS_OPCOES_SEGMENTO = ['Todos os Segmentos', ...TODAS_TURMAS];

let nomeOrganizacaoAtual = 'EventManagement';

export function obterNomeOrganizacao() {
  return nomeOrganizacaoAtual || 'EventManagement';
}

export function obterConfiguracaoAtual() {
  return {
    nomeOrganizacao: nomeOrganizacaoAtual,
    apoios: clonarLista(APOIOS_DISPONIVEIS),
    segmentos: clonarLista(ARVORE_SEGMENTOS)
  };
}

function inferirConfigCamposApoio(apoio) {
  const label = String(apoio.label || apoio.id || '').trim();
  const basePadrao = APOIOS_PADRAO.find(p => p.label.toLowerCase() === label.toLowerCase());
  const tipoCampos = apoio.tipoCampos || basePadrao?.tipoCampos || 'simples';

  const normalizado = {
    id: label,
    label,
    icon: apoio.icon || basePadrao?.icon || 'handshake-angle',
    color: apoio.color || basePadrao?.color || 'indigo',
    tipoCampos
  };

  if (tipoCampos === 'itens_qtd') {
    const itens = Array.isArray(apoio.itensConfig) && apoio.itensConfig.length > 0
      ? apoio.itensConfig.map(i => String(i || '').trim()).filter(Boolean)
      : (basePadrao?.itensConfig ? [...basePadrao.itensConfig] : ['Café', 'Chá', 'Água', 'Biscoito', 'Lanche']);
    normalizado.itensConfig = [...new Set(itens)];
  } else if (tipoCampos === 'checklist') {
    const opcoes = Array.isArray(apoio.opcoesChecklist) && apoio.opcoesChecklist.length > 0
      ? apoio.opcoesChecklist.map(o => String(o || '').trim()).filter(Boolean)
      : (basePadrao?.opcoesChecklist ? [...basePadrao.opcoesChecklist] : ['Item 1', 'Item 2', 'Item 3']);
    normalizado.opcoesChecklist = [...new Set(opcoes)];
    const lblQtd = typeof apoio.labelQuantidade === 'string'
      ? apoio.labelQuantidade.trim()
      : (basePadrao?.labelQuantidade || '');
    if (lblQtd) normalizado.labelQuantidade = lblQtd;
  }

  return normalizado;
}

/**
 * Aplica uma nova configuração de apoios, segmentos e nome de organização em tempo real,
 * atualizando os arrays exportados in-place para todos os módulos.
 */
export function aplicarConfiguracaoSistema(config) {
  if (!config || typeof config !== 'object') return;

  if (typeof config.nomeOrganizacao === 'string' && config.nomeOrganizacao.trim()) {
    nomeOrganizacaoAtual = config.nomeOrganizacao.trim();
  }

  if (Array.isArray(config.apoios) && config.apoios.length > 0) {
    const apoiosNormalizados = config.apoios
      .filter(a => a && (a.label || a.id))
      .map(a => inferirConfigCamposApoio(a))
      .sort((a, b) => a.label.localeCompare(b.label, 'pt-BR'));

    if (apoiosNormalizados.length > 0) {
      APOIOS_DISPONIVEIS.splice(0, APOIOS_DISPONIVEIS.length, ...apoiosNormalizados);
    }
  }

  if (Array.isArray(config.segmentos) && config.segmentos.length > 0) {
    const segmentosNormalizados = config.segmentos
      .filter(s => s && s.nome)
      .map((s, idx) => {
        const nome = String(s.nome).trim();
        const itensRaw = Array.isArray(s.turmas) ? s.turmas : [];
        const itensLimpos = [...new Set(itensRaw.map(t => String(t || '').trim()).filter(Boolean))];
        return {
          id: s.id || `seg_${idx}_${nome.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
          nome,
          cor: s.cor || 'indigo',
          icone: s.icone || 'layer-group',
          turmas: itensLimpos.length > 0 ? itensLimpos : [nome]
        };
      });

    if (segmentosNormalizados.length > 0) {
      ARVORE_SEGMENTOS.splice(0, ARVORE_SEGMENTOS.length, ...segmentosNormalizados);
      const novasTurmas = ARVORE_SEGMENTOS.flatMap(s => s.turmas);
      TODAS_TURMAS.splice(0, TODAS_TURMAS.length, ...novasTurmas);
      TODAS_OPCOES_SEGMENTO.splice(0, TODAS_OPCOES_SEGMENTO.length, 'Todos os Segmentos', ...novasTurmas);
    }
  }
}

export function salvarConfiguracaoLocal(config) {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_KEY_CONFIG, JSON.stringify(config));
    }
  } catch (e) {
    console.warn('Não foi possível salvar configuração no localStorage:', e);
  }
}

export function carregarConfiguracaoLocal() {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(STORAGE_KEY_CONFIG);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    aplicarConfiguracaoSistema(parsed);
    return parsed;
  } catch (e) {
    console.warn('Aviso ao ler configuração local:', e);
    return null;
  }
}

// Aplica automaticamente customizações salvas localmente ao carregar o módulo
carregarConfiguracaoLocal();

/**
 * Utilitários de Data e Horário (pt-BR)
 */

// Formata "2026-08-28" para "Sexta-feira, 28 de Agosto de 2026"
export function formatarDataExtenso(dataStr) {
  if (!dataStr) return '';
  const [ano, mes, dia] = dataStr.split('-').map(Number);
  const data = new Date(ano, mes - 1, dia);
  
  const opcoes = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' };
  const formatada = data.toLocaleDateString('pt-BR', opcoes);
  return formatada.charAt(0).toUpperCase() + formatada.slice(1);
}

// Formata "2026-08-28" para card badge: Dia "28" e Mês "AGO"
export function formatarDataBadge(dataStr) {
  if (!dataStr) return { dia: '--', mes: '---', diaSemana: '---' };
  const [ano, mes, dia] = dataStr.split('-').map(Number);
  const data = new Date(ano, mes - 1, dia);
  
  const diaNum = String(dia).padStart(2, '0');
  const meses = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'];
  const diasSemana = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  
  return {
    dia: diaNum,
    mes: meses[mes - 1] || '---',
    diaSemana: diasSemana[data.getDay()] || '---'
  };
}

// Retorna o status relativo da data (Hoje, Amanhã, Passado, Em X dias, Cancelado)
export function obterStatusData(eventoOuData) {
  if (!eventoOuData) return { tipo: 'futuro', texto: '' };
  
  // Se for cancelado ou excluído
  if (typeof eventoOuData === 'object' && (eventoOuData.status === 'cancelado' || eventoOuData.status === 'excluido')) {
    return { tipo: 'cancelado', texto: 'Cancelado', class: 'badge-cancelled', icone: 'fa-solid fa-xmark' };
  }

  let dataStr = typeof eventoOuData === 'string' ? eventoOuData : eventoOuData.data;
  let forcarPassado = typeof eventoOuData === 'object' && (eventoOuData.status === 'passado' || eventoOuData.forcarPassado === true);

  if (forcarPassado) {
    return { tipo: 'passado', texto: 'Histórico (Passado)', class: 'badge-past' };
  }

  if (!dataStr) return { tipo: 'futuro', texto: '' };
  
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  
  const [ano, mes, dia] = dataStr.split('-').map(Number);
  const dataEvento = new Date(ano, mes - 1, dia);
  dataEvento.setHours(0, 0, 0, 0);
  
  const diferencaMs = dataEvento - hoje;
  const diferencaDias = Math.round(diferencaMs / (1000 * 60 * 60 * 24));
  
  if (diferencaDias < 0) {
    return { tipo: 'passado', texto: 'Evento Realizado', class: 'badge-past' };
  } else if (diferencaDias === 0) {
    return { tipo: 'hoje', texto: 'É Hoje!', class: 'badge-today' };
  } else if (diferencaDias === 1) {
    return { tipo: 'amanha', texto: 'Amanhã', class: 'badge-tomorrow' };
  } else if (diferencaDias <= 7) {
    return { tipo: 'proximo', texto: `Em ${diferencaDias} dias`, class: 'badge-soon' };
  } else {
    return { tipo: 'futuro', texto: `Em ${diferencaDias} dias`, class: 'badge-future' };
  }
}

// Verifica se o evento está cancelado / excluído
export function isEventoCancelado(item) {
  if (!item || typeof item !== 'object') return false;
  return item.status === 'cancelado' || item.status === 'excluido';
}

// Verifica se o evento é Interno (visível apenas no painel administrativo)
export function isEventoInterno(item) {
  if (!item || typeof item !== 'object') return false;
  return item.visibilidade === 'interno' || item.tipoRegistro === 'reserva_sala' || item.tipoRegistro === 'evento_interno';
}

// Extrai o nome de usuário (nome.sobrenome) do e-mail do autor da exclusão
export function extrairNomeSobrenomeEmail(emailOuUsuario) {
  if (!emailOuUsuario) return 'Administrador';
  const emailStr = typeof emailOuUsuario === 'string' ? emailOuUsuario : (emailOuUsuario.email || '');
  if (!emailStr) return 'Administrador';
  const prefixo = emailStr.split('@')[0].trim();
  return prefixo || emailStr;
}

// Formata data e horário ISO para pt-BR amigável (ex: 29/10/2026 às 15:30)
export function formatarDataHoraPtBr(isoString) {
  if (!isoString) return '';
  try {
    const d = new Date(isoString);
    if (isNaN(d.getTime())) return isoString;
    const dia = String(d.getDate()).padStart(2, '0');
    const mes = String(d.getMonth() + 1).padStart(2, '0');
    const ano = d.getFullYear();
    const hora = String(d.getHours()).padStart(2, '0');
    const min = String(d.getMinutes()).padStart(2, '0');
    return `${dia}/${mes}/${ano} às ${hora}:${min}`;
  } catch (e) {
    return isoString;
  }
}

// Verifica se o evento é considerado passado (por data ou por status manual)
export function isEventoPassado(item) {
  if (!item) return false;
  if (typeof item === 'object') {
    if (item.status === 'passado' || item.forcarPassado === true) return true;
    return isDataAnteriorHoje(item.data);
  }
  return isDataAnteriorHoje(item);
}

function isDataAnteriorHoje(dataStr) {
  if (!dataStr) return false;
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  
  const [ano, mes, dia] = dataStr.split('-').map(Number);
  const dataEvento = new Date(ano, mes - 1, dia);
  dataEvento.setHours(0, 0, 0, 0);
  
  return dataEvento < hoje;
}

// Helper para obter a cor correspondente a uma turma ou segmento
export function obterCorSegmento(item) {
  if (item === 'Todos os Segmentos') return 'gold';
  for (const seg of ARVORE_SEGMENTOS) {
    if (seg.nome === item || seg.turmas.includes(item)) {
      return seg.cor;
    }
  }
  return 'blue';
}

/* ==========================================================================
   UTILITÁRIOS DE INTERVALO E VALIDAÇÃO DE CONFLITO DE LOCAIS
   ========================================================================== */

/**
 * Converte string de hora ("13:00", "08:30", "14h", "14h30") para total de minutos desde 00:00
 */
export function converterHoraParaMinutos(horaStr) {
  if (!horaStr || typeof horaStr !== 'string') return null;
  const limpo = horaStr.trim().toLowerCase().replace('h', ':');
  const match = limpo.match(/(\d{1,2})(?::(\d{1,2}))?/);
  if (!match) return null;
  const horas = parseInt(match[1], 10);
  const minutos = match[2] ? parseInt(match[2], 10) : 0;
  if (isNaN(horas) || isNaN(minutos) || horas < 0 || horas > 23 || minutos < 0 || minutos > 59) {
    return null;
  }
  return horas * 60 + minutos;
}

/**
 * Converte total de minutos desde 00:00 para string "HH:MM"
 */
export function converterMinutosParaHora(minutosTotais) {
  if (minutosTotais === null || minutosTotais === undefined || isNaN(minutosTotais)) return '--:--';
  const horas = Math.floor(minutosTotais / 60) % 24;
  const minutos = minutosTotais % 60;
  return `${String(horas).padStart(2, '0')}:${String(minutos).padStart(2, '0')}`;
}

/**
 * Calcula o intervalo de tempo ocupado por um evento [inicioMin, fimMin).
 * REGRA MANDATÓRIA: Mesmo se o evento tiver apenas horário de início,
 * ele ocupa OBRIGATORIAMENTE no mínimo 30 minutos a partir do início.
 */
export function calcularIntervaloEvento(evento) {
  if (!evento) return null;

  let inicioMin = null;
  let fimMin = null;

  // 1. Ler horaInicio direta
  if (evento.horaInicio) {
    inicioMin = converterHoraParaMinutos(evento.horaInicio);
  }

  // Fallback: extrair do campo texto 'horario' caso não tenha horaInicio estruturada
  if (inicioMin === null && evento.horario) {
    const partes = evento.horario.split(/\s*(?:às|a|-|ate|até)\s*/i);
    if (partes[0]) inicioMin = converterHoraParaMinutos(partes[0]);
    if (partes[1] && fimMin === null) fimMin = converterHoraParaMinutos(partes[1]);
  }

  if (inicioMin === null) {
    inicioMin = 8 * 60; // 08:00 padrão de segurança
  }

  // 2. Determinar fimMin com base no término ou regra de 30 minutos
  if (evento.temHoraFim && evento.horaFim) {
    const fMin = converterHoraParaMinutos(evento.horaFim);
    if (fMin !== null && fMin > inicioMin) {
      fimMin = Math.max(fMin, inicioMin + 30);
    }
  }

  // Se não tem horário de fim ou fim informado é inválido/menor, aplica a regra mínima de 30 minutos
  if (fimMin === null || fimMin <= inicioMin) {
    fimMin = inicioMin + 30;
  }

  const horaInicioFormatada = converterMinutosParaHora(inicioMin);
  const horaFimFormatada = converterMinutosParaHora(fimMin);
  const duracaoMinutos = fimMin - inicioMin;
  const temFimEspecifico = Boolean(evento.temHoraFim && evento.horaFim && duracaoMinutos > 30);

  return {
    inicioMin,
    fimMin,
    horaInicioFormatada,
    horaFimFormatada,
    duracaoMinutos,
    temFimEspecifico,
    textoExibicao: `${horaInicioFormatada} às ${horaFimFormatada}`
  };
}

/* ==========================================================================
   VINCULAÇÃO E MAPEAMENTO DE SALAS COMPARTILHADAS (Ex: Auditório <-> Sala Modular A / B)
   ========================================================================== */

/**
 * Constrói um mapa bidirecional normalizado de salas vinculadas a partir da lista de locais
 */
export function construirMapaSalasVinculadas(locais = []) {
  const mapa = new Map();
  if (!Array.isArray(locais)) return mapa;

  const normalizar = (str) => (str || '').trim().toLowerCase();

  locais.forEach(loc => {
    if (!loc || !loc.nome) return;
    const nomeNorm = normalizar(loc.nome);
    if (!mapa.has(nomeNorm)) {
      mapa.set(nomeNorm, new Set());
    }

    const vinculadas = Array.isArray(loc.salasVinculadas) ? loc.salasVinculadas : [];
    vinculadas.forEach(vinc => {
      if (!vinc) return;
      const vincNorm = normalizar(vinc);
      if (vincNorm && vincNorm !== nomeNorm) {
        mapa.get(nomeNorm).add(vincNorm);

        // Garante reciprocidade bidirecional imediata
        if (!mapa.has(vincNorm)) {
          mapa.set(vincNorm, new Set());
        }
        mapa.get(vincNorm).add(nomeNorm);
      }
    });
  });

  return mapa;
}

/**
 * Verifica se duas salas são vinculadas / compartilham o mesmo espaço físico
 */
export function estaoSalasVinculadas(salaA, salaB, mapaOuLocais) {
  if (!salaA || !salaB) return false;
  const normalizar = (str) => (str || '').trim().toLowerCase();
  const aNorm = normalizar(salaA);
  const bNorm = normalizar(salaB);
  if (aNorm === bNorm) return true;

  let mapa;
  if (mapaOuLocais instanceof Map) {
    mapa = mapaOuLocais;
  } else if (Array.isArray(mapaOuLocais)) {
    mapa = construirMapaSalasVinculadas(mapaOuLocais);
  } else {
    return false;
  }

  const vinculadasA = mapa.get(aNorm);
  if (vinculadasA && vinculadasA.has(bNorm)) return true;

  const vinculadasB = mapa.get(bNorm);
  if (vinculadasB && vinculadasB.has(aNorm)) return true;

  return false;
}

/**
 * Retorna lista de nomes (em formato original cadastrado) das salas vinculadas a uma sala específica
 */
export function obterNomesSalasVinculadas(nomeSala, mapaOuLocais) {
  if (!nomeSala) return [];
  const normalizar = (str) => (str || '').trim().toLowerCase();
  const salaNorm = normalizar(nomeSala);

  let locaisArray = Array.isArray(mapaOuLocais) ? mapaOuLocais : [];
  let mapa = (mapaOuLocais instanceof Map) ? mapaOuLocais : construirMapaSalasVinculadas(locaisArray);

  const vinculadasSet = mapa.get(salaNorm);
  if (!vinculadasSet || vinculadasSet.size === 0) return [];

  // Mapeia de volta para o nome original com capitalização correta
  const resultado = [];
  vinculadasSet.forEach(vincNorm => {
    const locCadastrado = locaisArray.find(l => normalizar(l.nome) === vincNorm);
    resultado.push(locCadastrado ? locCadastrado.nome : vincNorm);
  });

  return resultado;
}

/**
 * Retorna a lista de locais/espaços ocupados por um evento (suporta 1 ou múltiplos locais).
 */
export function obterLocaisEvento(evento) {
  if (!evento || typeof evento !== 'object') return [];
  if (Array.isArray(evento.locais) && evento.locais.length > 0) {
    return evento.locais.map(l => String(l || '').trim()).filter(Boolean);
  }
  if (typeof evento.local === 'string' && evento.local.trim()) {
    return [evento.local.trim()];
  }
  return [];
}

/**
 * Verifica se dois eventos entram em conflito de mesmo local (ou locais vinculados), mesma data e sobreposição de horários.
 * Suporta múltiplos locais selecionados no mesmo evento.
 * Retorna o objeto de conflito se houver choque ou null se estiver livre.
 */
export function verificarConflitoReserva(eventoA, eventoB, mapaOuLocais = null) {
  if (!eventoA || !eventoB) return null;
  
  // Se for o mesmo evento (ex: durante edição), não conflita consigo mesmo
  if (eventoA.id && eventoB.id && String(eventoA.id) === String(eventoB.id)) {
    return null;
  }

  // Datas devem ser idênticas
  if (!eventoA.data || !eventoB.data || eventoA.data !== eventoB.data) {
    return null;
  }

  // Se o evento existente no banco foi cancelado ou excluído, libera o horário
  if (eventoB.status === 'cancelado' || eventoB.status === 'excluido') {
    return null;
  }

  const locaisA = obterLocaisEvento(eventoA);
  const locaisB = obterLocaisEvento(eventoB);
  if (locaisA.length === 0 || locaisB.length === 0) {
    return null;
  }

  let parConflitante = null;
  for (const locA of locaisA) {
    for (const locB of locaisB) {
      const mesmo = locA.toLowerCase() === locB.toLowerCase();
      const vinc = !mesmo && estaoSalasVinculadas(locA, locB, mapaOuLocais);
      if (mesmo || vinc) {
        parConflitante = {
          localA: locA,
          localB: locB,
          mesmoLocal: mesmo,
          ehVinculada: vinc
        };
        break;
      }
    }
    if (parConflitante) break;
  }

  // Se nenhum local coincide nem possui sala vinculada compartilhada, não há conflito
  if (!parConflitante) {
    return null;
  }

  const intA = calcularIntervaloEvento(eventoA);
  const intB = calcularIntervaloEvento(eventoB);

  if (!intA || !intB) return null;

  // Condição matemática de sobreposição de intervalos:
  // Dois intervalos [A_inicio, A_fim) e [B_inicio, B_fim) se sobrepõem se e somente se:
  // A_inicio < B_fim E B_inicio < A_fim
  const sobrepoe = intA.inicioMin < intB.fimMin && intB.inicioMin < intA.fimMin;

  if (sobrepoe) {
    const { localA, localB, ehVinculada } = parConflitante;
    const mensagem = ehVinculada
      ? `O local "${localA}" não pode ser reservado porque a sala vinculada "${localB}" já está reservada no dia ${formatarDataExtenso(eventoB.data)} para o evento "${eventoB.assunto}" no intervalo de ${intB.horaInicioFormatada} às ${intB.horaFimFormatada}.`
      : `O local "${localB}" já está reservado no dia ${formatarDataExtenso(eventoB.data)} para o evento "${eventoB.assunto}" no intervalo de ${intB.horaInicioFormatada} às ${intB.horaFimFormatada}.`;

    return {
      conflito: true,
      eventoExistente: eventoB,
      intervaloA: intA,
      intervaloB: intB,
      local: localB,
      localSolicitado: localA,
      ehSalaVinculada: ehVinculada,
      data: eventoB.data,
      assuntoConflitante: eventoB.assunto || 'Evento Existente',
      horarioOcupado: `${intB.horaInicioFormatada} às ${intB.horaFimFormatada}`,
      mensagem
    };
  }

  return null;
}

/**
 * Procura se há algum conflito de reserva para um evento candidato dentro de uma lista de eventos
 */
export function encontrarConflito(eventoCandidato, listaEventos, mapaOuLocais = null) {
  if (!eventoCandidato || !listaEventos || !Array.isArray(listaEventos)) return null;
  for (const existente of listaEventos) {
    const conflito = verificarConflitoReserva(eventoCandidato, existente, mapaOuLocais);
    if (conflito) return conflito;
  }
  return null;
}

/**
 * Formata chaves de itens de copa com a acentuação correta da língua portuguesa
 */
export function formatarNomeItemCopa(chave) {
  if (!chave) return '';
  const mapa = {
    'cafe': 'Café',
    'café': 'Café',
    'cha': 'Chá',
    'chá': 'Chá',
    'agua': 'Água',
    'água': 'Água',
    'biscoito': 'Biscoito',
    'lanche': 'Lanche'
  };
  const chaveLimpa = String(chave).trim().toLowerCase();
  return mapa[chaveLimpa] || (chave.charAt(0).toUpperCase() + chave.slice(1));
}

/**
 * Calcula o intervalo da semana (iniciando na Segunda-feira e terminando no Domingo)
 * Aceita offsetSemanas: 0 = semana atual, 1 = próxima semana, 2 = seguinte, etc.
 */
export function obterIntervaloSemana(dataReferencia = new Date(), offsetSemanas = 0) {
  let d;
  if (typeof dataReferencia === 'string') {
    const [ano, mes, dia] = dataReferencia.split('-').map(Number);
    d = new Date(ano, mes - 1, dia);
  } else {
    d = new Date(dataReferencia);
  }
  
  const diaSemana = d.getDay(); // 0 (Dom), 1 (Seg), ..., 6 (Sáb)
  // No Brasil, se diaSemana === 0 (Domingo), o início da semana (Segunda) foi há 6 dias
  const distanciaSegunda = (diaSemana === 0 ? -6 : 1 - diaSemana) + (offsetSemanas * 7);
  
  const segunda = new Date(d);
  segunda.setDate(d.getDate() + distanciaSegunda);
  segunda.setHours(0, 0, 0, 0);

  const domingo = new Date(segunda);
  domingo.setDate(segunda.getDate() + 6);
  domingo.setHours(23, 59, 59, 999);

  const formatarIso = (dt) => {
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const day = String(dt.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  const segundaIso = formatarIso(segunda);
  const domingoIso = formatarIso(domingo);

  const meses = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const diaSeg = String(segunda.getDate()).padStart(2, '0');
  const diaDom = String(domingo.getDate()).padStart(2, '0');
  const mesSeg = meses[segunda.getMonth()];
  const mesDom = meses[domingo.getMonth()];
  const anoDom = domingo.getFullYear();

  let textoFormatado = '';
  if (segunda.getMonth() === domingo.getMonth()) {
    textoFormatado = `Segunda a Domingo (${diaSeg} a ${diaDom} de ${mesDom} de ${anoDom})`;
  } else {
    textoFormatado = `Segunda a Domingo (${diaSeg} de ${mesSeg} a ${diaDom} de ${mesDom} de ${anoDom})`;
  }

  return {
    segunda,
    domingo,
    segundaIso,
    domingoIso,
    textoFormatado,
    offsetSemanas
  };
}

/**
 * Calcula a quantidade de dias de antecedência entre a data informada (YYYY-MM-DD) e a data atual (hoje).
 * Retorna número inteiro de dias (ex: 0 para hoje, 1 para amanhã, -1 para ontem).
 */
export function calcularDiasAntecedencia(dataStr) {
  if (!dataStr) return 0;
  const [ano, mes, dia] = dataStr.split('-').map(Number);
  const dataEvento = new Date(ano, mes - 1, dia);
  dataEvento.setHours(0, 0, 0, 0);

  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);

  const diffMs = dataEvento.getTime() - hoje.getTime();
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

/**
 * Retorna a data mínima permitida formatada para solicitação de apoio (hoje + N dias)
 */
export function obterDataMinimaApoio(diasAntecedencia = 5) {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + diasAntecedencia);

  const ano = d.getFullYear();
  const mes = String(d.getMonth() + 1).padStart(2, '0');
  const dia = String(d.getDate()).padStart(2, '0');

  return {
    iso: `${ano}-${mes}-${dia}`,
    formatada: `${dia}/${mes}/${ano}`,
    extenso: formatarDataExtenso(`${ano}-${mes}-${dia}`)
  };
}

/**
 * Super Administradores com privilégio exclusivo para conceder ou revogar exceções de 5 dias.
 * Configurado via variável de ambiente `VITE_SUPER_ADMIN_EMAILS` (e-mails separados por vírgula).
 * Em Modo Demonstração (sem variável configurada), aceita `admin@admin.com`.
 */
function obterSuperAdminsConfigurados() {
  let raw = '';
  if (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_SUPER_ADMIN_EMAILS) {
    raw = String(import.meta.env.VITE_SUPER_ADMIN_EMAILS);
  } else if (typeof window !== 'undefined' && window.__ENV__ && window.__ENV__.VITE_SUPER_ADMIN_EMAILS) {
    raw = String(window.__ENV__.VITE_SUPER_ADMIN_EMAILS);
  } else if (typeof process !== 'undefined' && process.env && process.env.VITE_SUPER_ADMIN_EMAILS) {
    raw = String(process.env.VITE_SUPER_ADMIN_EMAILS);
  }

  const configurados = raw
    .split(',')
    .map(email => email.trim().toLowerCase())
    .filter(Boolean);

  return configurados.length > 0
    ? configurados
    : ['admin@admin.com'];
}

export const SUPER_ADMIN_EMAILS = obterSuperAdminsConfigurados();

export function isSuperAdmin(email) {
  if (!email || typeof email !== 'string') return false;
  const limpo = email.trim().toLowerCase();
  const listaAtual = obterSuperAdminsConfigurados();
  return listaAtual.some(superAdm => superAdm === limpo);
}

/**
 * Gera lista de datas ISO (YYYY-MM-DD) entre dataInicio e dataFim inclusive.
 * @param {string} dataInicio - 'YYYY-MM-DD'
 * @param {string} dataFim - 'YYYY-MM-DD'
 * @param {boolean} apenasDiasUteis - Se true, exclui Sábado e Domingo
 * @returns {Array<{ dataIso: string, diaSemana: string, formatada: string, extenso: string }>}
 */
export function gerarDatasPeriodo(dataInicio, dataFim, apenasDiasUteis = false) {
  if (!dataInicio) return [];
  if (!dataFim || dataFim < dataInicio) dataFim = dataInicio;

  const resultado = [];
  const [aAno, aMes, aDia] = dataInicio.split('-').map(Number);
  const [bAno, bMes, bDia] = dataFim.split('-').map(Number);

  let atual = new Date(aAno, aMes - 1, aDia);
  atual.setHours(0, 0, 0, 0);

  const fim = new Date(bAno, bMes - 1, bDia);
  fim.setHours(0, 0, 0, 0);

  const nomesSemana = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

  // Limite de segurança de 31 dias por repetição contínua
  let contagem = 0;
  while (atual <= fim && contagem < 31) {
    const diaSemanaNum = atual.getDay();
    const ehFimDeSemana = (diaSemanaNum === 0 || diaSemanaNum === 6);

    if (!apenasDiasUteis || !ehFimDeSemana) {
      const ano = atual.getFullYear();
      const mes = String(atual.getMonth() + 1).padStart(2, '0');
      const dia = String(atual.getDate()).padStart(2, '0');
      const dataIso = `${ano}-${mes}-${dia}`;
      
      resultado.push({
        dataIso,
        diaSemana: nomesSemana[diaSemanaNum],
        formatada: `${dia}/${mes}`,
        extenso: formatarDataExtenso(dataIso)
      });
    }

    atual.setDate(atual.getDate() + 1);
    contagem++;
  }

  return resultado;
}

/**
 * Verifica se algum dia do período gerado entra em conflito de local e horário
 * com a lista de eventos existentes no banco.
 * Retorna o primeiro conflito encontrado com a data correspondente ou null se livre.
 */
export function encontrarConflitoPeriodo(candidatoBase, datasPeriodo, eventosExistentes, mapaOuLocais = null) {
  if (!datasPeriodo || datasPeriodo.length === 0) return null;

  for (const d of datasPeriodo) {
    const dataIso = typeof d === 'string' ? d : (d.dataIso || d.data);
    const candidatoDoDia = {
      ...candidatoBase,
      data: dataIso
    };
    const conflito = encontrarConflito(candidatoDoDia, eventosExistentes, mapaOuLocais);
    if (conflito) {
      return {
        ...conflito,
        data: conflito.data || dataIso,
        dataConflito: dataIso,
        dataConflitoFormatada: (typeof d === 'object' && d.formatada) ? d.formatada : (formatarDataBadge(dataIso).dia + '/' + formatarDataBadge(dataIso).mes),
        diaSemanaConflito: (typeof d === 'object' && d.diaSemana) ? d.diaSemana : formatarDataBadge(dataIso).diaSemana
      };
    }
  }

  return null;
}



