# EventManagement

Plataforma web em tempo real para gestão de eventos institucionais, reserva de espaços físicos com prevenção inteligente de conflitos, logística de equipes de apoio, emissão de relatórios operacionais em PDF e exibição em painel TV (*Digital Signage*).

---

## Resumo Executivo

O **EventManagement** é um sistema web *serverless* e totalmente personalizável desenvolvido para centralizar o planejamento de eventos, o agendamento de espaços físicos e a coordenação de equipes de apoio operacional em empresas, centros de convenções, universidades e organizações de qualquer porte. Ele elimina choques de horário (inclusive entre salas modulares/divisórias compartilhadas), permite configurar dinamicamente segmentos/grupos e áreas de apoio pela própria interface administrativa, automatiza regras de governança como o prazo mínimo de antecedência, gera relatórios consolidados em PDF e oferece um Modo TV em tempo real estilo painel de aeroporto para comunicação visual em totens e telas de circulação.

---

## Screenshots

| Visão Pública (Agenda de Eventos) | Painel Administrativo |
| :---: | :---: |
| ![Agenda Pública](docs/screenshots/agenda-publica.png) | ![Painel Administrativo](docs/screenshots/painel-admin.png) |

| Modo Telão / TV (Digital Signage) | Configurações de Segmentos e Apoios |
| :---: | :---: |
| ![Modo TV](docs/screenshots/modo-tv.png) | ![Configurações do Sistema](docs/screenshots/configuracoes-sistema.png) |

<p align="center">
  <strong>Gerador de Relatório Operacional (PDF)</strong><br><br>
  <img src="docs/screenshots/relatorio-pdf.png" alt="Relatório Operacional PDF" width="85%">
</p>

---

## Como Funciona (Fluxo do Usuário)

O sistema opera com **dois perfis de acesso** claramente separados — um portal público de consulta e um painel administrativo autenticado — sincronizados em tempo real via Cloud Firestore.

### 1. Portal Público (`/` ou `/index.html`)
Destinado a colaboradores, equipes operacionais, convidados e visitantes:
- **Próximos Eventos e Histórico:** Abas separadas com contadores dinâmicos e selos automáticos de proximidade (*É Hoje!*, *Amanhã*, *Em X dias*, *Evento Realizado* e *Cancelado*).
- **Filtros Instantâneos:** Busca textual combinada com filtros por **Segmento/Grupo**, **Área de Apoio** e **Data específica**.
- **Modal de Detalhes Completo:** Exibe data por extenso, intervalo de horário, espaços ocupados, público estimado, solicitante, responsável, grupos envolvidos e detalhamento técnico de cada equipe de apoio solicitada.
- **Consulta de Espaços Reservados:** Modal dedicado para consultar a ocupação de cada sala/espaço cadastrado (incluindo bloqueios herdados por salas vinculadas) com filtro por local e data.
- **Modo Telão / TV (*Digital Signage*):**
  - Layout *split-screen* estilo painel de voos com barra de progresso, relógio digital, card em destaque (*hero*) e lista lateral da programação semanal.
  - Seleção inteligente da semana ativa (avança automaticamente para a próxima semana quando a programação da semana atual se encerra) e alternância manual via botão ou tecla `W`.
  - **Mecanismo Anti-Repouso:** Combina *Screen Wake Lock API* com stream de mídia silencioso em segundo plano para manter Smart TVs e dispositivos como Amazon Fire TV Stick sempre ativos.
  - **Acesso direto em modo quiosque:** Basta adicionar `?tv=1` (ou `#tv`) à URL.

### 2. Painel Administrativo (`/admin` ou `/admin.html`)
Acessível via botão no cabeçalho ou atalho de teclado `Ctrl + Shift + A`, protegido por autenticação de e-mail e senha:
- **Eventos Públicos vs. Internos:** Escolha explícita de visibilidade no cadastro (eventos públicos aparecem na agenda geral e no Modo TV; eventos internos permanecem restritos ao painel administrativo).
- **Cadastro e Recorrência por Período:** Suporte a eventos de dia único ou séries multi-dia (até 31 dias, com opção de apenas dias úteis de segunda a sexta) gravados de forma atômica com `writeBatch`.
- **Seleção de Múltiplos Locais e Detecção de Conflitos:**
  - Permite vincular um ou mais espaços cadastrados (ou digitar um local externo personalizado).
  - Regra mínima de **30 minutos** de ocupação por agendamento para bloqueio de sobreposições.
  - **Salas Compartilhadas / Modulares:** Administradores podem vincular salas que compartilham divisórias físicas (ex.: *Auditório Principal* ↔ *Sala Modular A* e *Sala Modular B*). Reservar uma delas bloqueia automaticamente as salas vinculadas no mesmo intervalo.
- **Logística Detalhada de Equipes de Apoio:** Seleção em chips com formulários dinâmicos específicos por área (quantidade de pessoal para Segurança/Monitoria/Higienização/Enfermaria, necessidade de ambulância, microfones/som/projeção/iluminação para Audiovisual, elétrica/estrutura/mesas para Manutenção e quantidades de insumos para Copa).
- **Governança de Prazo (Regra de 5 Dias) e Exceções Master:**
  - Agendamentos que solicitam equipes de apoio exigem no mínimo **5 dias de antecedência**.
  - Usuários com perfil **Super Administrador** (configurado via variável de ambiente no frontend e *Custom Claim* `superAdmin: true` nas regras do Firestore) gerenciam uma lista de e-mails autorizados a registrar solicitações emergenciais fora do prazo.
- **Cancelamento Auditável (*Soft Delete*):** Excluir um evento exige justificativa obrigatória, preserva o registro no histórico marcado como cancelado (com autor, data/hora e motivo) e libera imediatamente o horário do espaço.
- **Gerador de Relatório Operacional (PDF):** Filtragem cruzada por período (com atalhos rápidos), áreas de apoio, espaços, segmentos e status, gerando uma visualização de impressão A4 com KPIs consolidados, total de pessoal demandado por área e detalhamento individual dos eventos.
- **Personalização Total (Botão de Engrenagem no Rodapé):** Acesso discreto no rodapé do painel administrativo para criar, renomear ou excluir **Segmentos / Grupos** (com subitens), criar ou editar **Áreas de Apoio** (definindo ícones, cores e **campos dinâmicos personalizáveis** — como listas de itens com quantidade estilo Copa/Catering, checklists de equipamentos, equipe ou saúde), alterar o **Nome da Organização** ou alternar entre **Presets de 1 clique**, sincronizando instantaneamente com o portal público.

---

## Tecnologias e Arquitetura

- **Frontend:** HTML5 Semântico, CSS3 Modular (Design System próprio em paleta *Slate + Indigo*, responsividade, glassmorphism e layout de impressão `@media print`) e JavaScript ES6 Modules puro (*Zero-Build / Zero-Bundler*).
- **Backend as a Service (BaaS):** Firebase v10 (ES Modules via CDN oficial):
  - **Cloud Firestore:** Persistência NoSQL com escuta em tempo real (`onSnapshot`), escrita em lote (`writeBatch`) e índice composto em `eventos (data ASC, horario ASC)`.
  - **Firebase Authentication:** Controle de acesso administrativo via E-mail/Senha e *Custom Claims* (`superAdmin`).
  - **Firebase Hosting:** Publicação estática com HTTPS, *clean URLs*, rewrites (`/admin` → `/admin.html`) e cabeçalhos de cache.
- **Segurança & Modo Demo Integrado:**
  - Credenciais isoladas via variáveis de ambiente (`.env` / `import.meta.env` / `window.__ENV__`) com script gerador `scripts/generate-env.mjs` sem dependências externas.
  - **Fallback automático para Modo Demo:** Ao clonar e abrir o projeto sem configurar o Firebase, a aplicação inicia com dados fictícios e persistência local (`localStorage`), permitindo testar todo o fluxo imediatamente.
  - **Firestore Security Rules (`firestore.rules`):** Padrão *Default Deny* para coleções não declaradas, validação de tipos/tamanhos em `create` e `update`, imutabilidade de `criadoEm` e RBAC via *Custom Claims* para `configuracoes`.

### Estrutura de Pastas

```text
EventManagement/
├── public/
│   ├── index.html             # Portal público, consulta de espaços e Modo TV
│   ├── admin.html             # Login e Painel Administrativo completo
│   ├── favicon.svg            # Ícone vetorial da aplicação
│   ├── manifest.json          # Manifesto PWA
│   ├── css/
│   │   └── style.css          # Design System (Slate + Indigo) e estilos do Modo TV
│   └── js/
│       ├── firebase-config.js # Inicialização segura via env vars + detecção Modo Demo
│       ├── data-constants.js  # Apoios, locais padrão, árvore de segmentos e utilitários
│       ├── app.js             # Lógica do portal público, filtros, espaços e Modo TV
│       └── admin.js           # CRUD de eventos, conflitos, salas vinculadas e PDF
├── scripts/
│   └── generate-env.mjs       # Gera public/js/env.js (gitignored) a partir do .env
├── firestore.rules            # Regras de segurança do Cloud Firestore
├── firestore.indexes.json     # Índices compostos do Firestore
├── firebase.json              # Configuração do Firebase Hosting e Firestore
├── .firebaserc                # Alias do projeto Firebase (placeholder)
├── .env.example               # Modelo de variáveis de ambiente
└── .gitignore
```

---

## Como Rodar Localmente

### Opção 1: Modo Demonstração (Sem configurar Firebase)

Ideal para avaliar a interface e os fluxos imediatamente:

1. Clone o repositório:
   ```bash
   git clone https://github.com/brunomiguelaa/event-management.git
   cd event-management
   ```
2. Inicie um servidor HTTP estático na pasta `public/`:
   ```bash
   npx serve public
   ```
3. Acesse `http://localhost:3000` (portal público) ou `http://localhost:3000/admin.html` e clique em **"Entrar no Modo Demo (1 Clique)"** para acesso completo sem senha (incluindo o painel de configurações e permissões Master).

---

### Opção 2: Ambiente Completo com Firebase (Spark Free Tier)

1. Crie um projeto no [Firebase Console](https://console.firebase.google.com/), ative **Authentication (E-mail/Senha)** e **Cloud Firestore**.
2. Cadastre um aplicativo Web (`</>`) nas configurações do projeto para obter o `firebaseConfig`.
3. Copie o modelo de variáveis de ambiente e preencha suas chaves:
   ```bash
   cp .env.example .env
   ```
4. Gere o arquivo de ambiente consumido pelo frontend estático (este arquivo é ignorado pelo Git):
   ```bash
   node scripts/generate-env.mjs
   ```
5. Atualize o ID do projeto no arquivo `.firebaserc` (ou execute `firebase use --add`).
6. Para testar localmente ou publicar:
   ```bash
   # Servidor local com Firebase CLI
   firebase serve

   # Deploy completo (Hosting + Regras + Índices do Firestore)
   firebase deploy
   ```
7. *(Opcional — Super Administrador)* Para permitir edição da coleção `configuracoes/permissoes` no Firestore em produção, atribua a *Custom Claim* `{ superAdmin: true }` ao usuário via Firebase Admin SDK e adicione o mesmo e-mail em `VITE_SUPER_ADMIN_EMAILS` no `.env`.

---

## Licença

Projeto disponibilizado para fins de portfólio e estudo. Sinta-se à vontade para adaptar às necessidades da sua organização.
