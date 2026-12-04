# 🐾 Hospetagem

Site para tutores encontrarem alguém que hospede seu pet enquanto viajam.

Projeto da disciplina Desenvolvimento de Software para Web 2 (UFSCar). Aplicativo em React com a lógica completa, consumindo uma API REST pela rede.

## Integrantes

- Maria Luiza Fernandes Prestes Cesar
- Yasmin Victoria Oliveira
- Carlos Alberto Magalhaes Neto

## API Externa

Como API externa, estamos integrando com a Geolocalização para poder exibir hospedagens próximas do meu local.
## Como rodar

São dois processos: a API (json-server) e o front-end (Vite + React).

Com `make`, na raiz do projeto:

| Comando | O que faz |
| --- | --- |
| `make dev` | Sobe a API e o front juntos no mesmo terminal (Ctrl+C para os dois) |
| `make back` | Sobe só a API |
| `make front` | Sobe só o front-end |
| `make install` | Instala as dependências das duas pastas |
| `make reset` | Volta o banco para os dados do `seed.json` |

Os comandos que sobem algo instalam as dependências sozinhos se ainda não estiverem instaladas.

Sem `make`:

```bash
cd backend
npm install
npm start
```

A API sobe em `http://localhost:3876`. Na primeira execução o `db.json` é criado a partir do `seed.json`. Para voltar aos dados iniciais, use `npm run reset`.

Em outro terminal:

```bash
cd frontend
npm install
npm run dev
```

O app abre em `http://localhost:5173`. Para apontar para outra API, defina `VITE_API_URL`.

**Conta de teste:** `ana@email.com` / `123456` (ou crie uma nova pela tela de cadastro).

## Estrutura

```
backend/
  seed.json                  dados iniciais (usuários, pets, hospedagens, reservas, avaliações)
  scripts/preparar-banco.js  cria/restaura o db.json
frontend/src/
  servicos/                  cliente HTTP (fetch), consultas e regras de disponibilidade
  contextos/                 sessão do usuário (AuthContext) e avisos (AvisoContext)
  hooks/useRequisicao.js     carregamento com estados de loading/erro
  componentes/               layout, calendário, modais, cartões
  paginas/                   uma página por tela
  utils/                     datas e formatação
```

## Telas e funcionalidades

| Tela | O que faz |
| --- | --- |
| Login | Autentica na API, mantém a sessão no `localStorage` e protege as rotas internas |
| Cadastro | Valida os campos (e-mail, telefone com máscara, senha e confirmação, termos) e impede e-mail duplicado |
| Busca | Lista as hospedagens com busca por texto, filtros (tipo de pet, porte, datas, preço, distância) e ordenação; filtros ficam na URL. Distâncias calculadas a partir da localização do navegador (Haversine), com a distância aproximada do cadastro como fallback |
| Hospedagem | Detalhes, comodidades, avaliações e calendário interativo de disponibilidade (dias bloqueados e já reservados) |
| Confirmar reserva | Escolha de pet compatível, período, observações e forma de pagamento; valida conflitos de datas da hospedagem e do pet |
| Pagamento aprovado | Comprovante da reserva criada |
| Minhas reservas | Abas Todas/Próximas/Anteriores, status calculado pela data, cancelamento e avaliação de estadias concluídas |
| Meus pets | Cadastro, edição e remoção de pets |
| Perfil | Dados do tutor, estatísticas e edição do perfil; sair da conta |

## API

Rotas REST usadas pelo front-end (json-server):

| Recurso | Operações |
| --- | --- |
| `/usuarios` | `GET ?email=`, `GET /:id`, `POST`, `PATCH /:id` |
| `/pets` | `GET ?usuarioId=&ativo=true`, `POST`, `PATCH /:id` |
| `/hospedagens` | `GET`, `GET /:id` |
| `/reservas` | `GET ?usuarioId=`, `GET ?hospedagemId=&status_ne=cancelada`, `POST`, `PATCH /:id` |
| `/avaliacoes` | `GET ?hospedagemId=`, `POST` |
