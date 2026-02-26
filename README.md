# 💬 FofoKChat - Realtime Chat Application

Bem-vindo ao **FofoKChat**, uma aplicação de chat em tempo real moderna, escalável e segura. Este projeto utiliza uma arquitetura de microsserviços containerizados para garantir performance e facilidade de desenvolvimento.

## 🚀 Tecnologias Utilizadas

### Backend
- **Laravel 11**: Framework PHP robusto para a API RESTful.
- **Laravel Reverb**: Servidor WebSocket first-party para comunicação em tempo real.
- **PostgreSQL**: Banco de dados relacional principal.
- **MongoDB**: Banco de dados NoSQL (opcional/logs).
- **Redis**: Cache, Sessão e Filas.
- **Elasticsearch**: Motor de busca textual avançado para mensagens.
- **Dedoc/Scramble**: Documentação automática da API (OpenAPI/Swagger).

### Frontend
- **Next.js 14**: Framework React com App Router.
- **TailwindCSS**: Estilização utilitária.
- **Laravel Echo / Pusher-js**: Cliente para WebSockets.
- **Jest & React Testing Library**: Testes unitários e de componentes.
- **Cypress**: Testes End-to-End (E2E).

### Infraestrutura
- **Docker & Docker Compose**: Orquestração de containers.

---

## 📋 Pré-requisitos

Antes de começar, certifique-se de ter instalado em sua máquina:
- [Docker](https://www.docker.com/get-started)
- [Docker Compose](https://docs.docker.com/compose/install/)
- [Git](https://git-scm.com/)
- (Opcional) Node.js e NPM na máquina local para rodar o Cypress visualmente.

---

## 🔧 Instalação e Configuração (Setup Local)

Siga os passos abaixo para levantar o ambiente de desenvolvimento do zero.

### 1. Clonar o Repositório
```bash
git clone https://github.com/seu-usuario/desafio-chat-realtime.git
cd desafio-chat-realtime
```

### 2. Configurar Variáveis de Ambiente (Backend)
Copie o arquivo de exemplo e configure as credenciais conforme o `docker-compose.yml`:

```bash
cp backend/.env.example backend/.env
```

Edite o arquivo `backend/.env` e garanta que as conexões apontem para os containers:

```ini
APP_URL=http://localhost:8000

DB_CONNECTION=pgsql
DB_HOST=postgres
DB_PORT=5432
DB_DATABASE=chat_db
DB_USERNAME=root
DB_PASSWORD="nu9ewwzwwy&/yWzm"

REDIS_HOST=redis
ELASTICSEARCH_HOSTS=http://elasticsearch:9200

BROADCAST_CONNECTION=reverb
REVERB_APP_ID=100000
REVERB_APP_KEY=xfsyoyhscbcesgqgndcc
REVERB_APP_SECRET=secret
REVERB_HOST="0.0.0.0"
REVERB_PORT=8080
REVERB_SCHEME=http
```

### 3. Subir os Containers
Este comando irá construir as imagens e iniciar os serviços (Backend, Frontend, Banco de Dados, Redis, Reverb, etc).

```bash
docker-compose up -d --build
```
*Aguarde alguns minutos até que todos os serviços estejam saudáveis.*

### 4. Instalação de Dependências e Migrations
Execute os comandos abaixo para finalizar a configuração do Laravel dentro do container:

```bash
# Instalar dependências do PHP
docker-compose exec backend composer install

# Gerar a chave da aplicação
docker-compose exec backend php artisan key:generate

# Rodar as migrações do banco de dados
docker-compose exec backend php artisan migrate

# (Opcional) Popular o banco com dados de teste
# docker-compose exec backend php artisan db:seed
```

---

## 🏃‍♂️ Acessando a Aplicação

Após o setup, os serviços estarão disponíveis nas seguintes portas:

| Serviço | URL | Descrição |
|---------|-----|-----------|
| **Frontend** | http://localhost:3000 | Interface do Chat |
| **Backend API** | http://localhost:8000 | API Laravel |
| **API Docs** | http://localhost:8000/docs/api | Documentação Scramble |

---

## 🧪 Executando Testes

### Backend (Pest/PHPUnit)
Para rodar os testes automatizados da API:
```bash
docker-compose exec backend php artisan test
```
---

## 🐛 Solução de Problemas (Troubleshooting)

**Erro de Permissão (Linux):**
Se o Laravel reclamar de permissões nas pastas `storage` ou `bootstrap/cache`:
```bash
docker-compose exec backend chmod -R 777 storage bootstrap/cache
```

**Elasticsearch falhando ao iniciar:**
O Elasticsearch exige um limite maior de `vm.max_map_count`. No host (Linux), execute:
```bash
sudo sysctl -w vm.max_map_count=262144
```
