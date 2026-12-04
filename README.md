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

## Escolhas técnicas

### Backend: json-server

Usamos o json-server porque o foco do trabalho é o front-end consumindo uma API. Ele cria uma API REST a partir do `db.json`, sem rotas escritas à mão. Por isso não há autenticação nem validação no servidor: essas regras ficam no front.

### API externa: Geolocalização

Usamos a **Geolocation API** do navegador (`navigator.geolocation`), um padrão do W3C. Quem obtém a posição é o próprio navegador, com GPS, Wi-Fi ou rede, depois que o usuário dá permissão. A integração funciona assim:

1. **Pedido:** depois do login, o `LocalizacaoContext` chama `obterPosicao` (`servicos/localizacao.js`). Essa função envolve o `getCurrentPosition` numa Promise, e o navegador mostra o pedido de permissão.
2. **Tempo limite:** depois que o usuário responde, o navegador tem 10 segundos para entregar a posição. Enquanto o pedido de permissão está aberto, o app espera até 60 segundos.
3. **Posição salva:** a latitude e a longitude ficam no `localStorage` por 30 minutos, para não pedir a localização a cada página. Ao sair da conta, a posição é apagada.
4. **Distância:** para cada hospedagem, o app calcula a distância entre o usuário e as coordenadas cadastradas, com a fórmula de Haversine. A busca usa essa distância para ordenar e filtrar por raio, e a página da hospedagem e a da reserva mostram o valor.
5. **Falhas:** permissão negada, localização indisponível, tempo esgotado e navegador sem suporte viram uma mensagem na busca, com o botão "Tentar de novo". Nesses casos o app usa a distância aproximada do cadastro e mostra o valor com `~`.

### Regras de negócio

- **Sessão no `localStorage`, sem a senha:** ao abrir o app, os dados do usuário são buscados de novo na API.
- **Status da reserva calculado pela data:** "em andamento" e "concluída" não ficam salvos no banco.
- **Remoção de pet lógica (`ativo: false`):** o histórico de reservas continua mostrando o pet.
- **Pagamento simulado,** com taxa fixa de R$ 12.

### Ferramentas

- **Testes com `node:test`,** o runner nativo do Node.
- **Makefile** para subir a API e o front com um comando.
