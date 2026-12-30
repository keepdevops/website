#!/usr/bin/env bash
set -euo pipefail

# ─────────────────────────────────────────────
# Redline SaaS Platform — Install Script
# ─────────────────────────────────────────────

RED='\033[0;31m'; GREEN='\033[0;32m'; YELLOW='\033[1;33m'; CYAN='\033[0;36m'; NC='\033[0m'
info()    { echo -e "${CYAN}[INFO]${NC}  $*"; }
success() { echo -e "${GREEN}[OK]${NC}    $*"; }
warn()    { echo -e "${YELLOW}[WARN]${NC}  $*"; }
error()   { echo -e "${RED}[ERROR]${NC} $*" >&2; }
die()     { error "$*"; exit 1; }

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# ─── Prerequisites ────────────────────────────

check_prerequisites() {
  info "Checking prerequisites..."

  command -v python3 >/dev/null 2>&1 || die "Python 3 is required. Install from https://python.org"
  PY_VER=$(python3 -c 'import sys; print(sys.version_info[:2] >= (3,11))')
  [[ "$PY_VER" == "True" ]] || die "Python 3.11+ required (found $(python3 --version))"

  command -v node >/dev/null 2>&1 || die "Node.js is required. Install from https://nodejs.org"
  NODE_VER=$(node -e 'process.exit(parseInt(process.versions.node) >= 18 ? 0 : 1)') || \
    die "Node.js 18+ required (found $(node --version))"

  command -v npm >/dev/null 2>&1 || die "npm is required (comes with Node.js)"

  command -v pip3 >/dev/null 2>&1 || \
    command -v pip >/dev/null 2>&1 || \
    die "pip is required. Install with: python3 -m ensurepip"

  success "Python $(python3 --version | cut -d' ' -f2), Node $(node --version), npm $(npm --version)"
}

# ─── Backend ─────────────────────────────────

setup_backend() {
  info "Setting up backend..."
  cd "$ROOT_DIR/backend"

  # Virtual environment
  if [[ ! -d ".venv" ]]; then
    info "Creating Python virtual environment..."
    python3 -m venv .venv
  fi

  # Activate
  # shellcheck disable=SC1091
  source .venv/bin/activate

  info "Installing Python dependencies..."
  pip install --quiet --upgrade pip
  pip install --quiet -r requirements.txt
  success "Backend dependencies installed"

  # Env file
  if [[ ! -f ".env" ]]; then
    cp env.example .env
    warn "Created backend/.env from env.example — fill in your credentials before starting"
  else
    info "backend/.env already exists, skipping"
  fi

  deactivate
  cd "$ROOT_DIR"
}

# ─── Frontend ────────────────────────────────

setup_frontend() {
  info "Setting up frontend..."
  cd "$ROOT_DIR"

  info "Installing Node dependencies..."
  npm install --silent
  success "Frontend dependencies installed"

  if [[ ! -f ".env.local" ]]; then
    cp env.local.example .env.local
    warn "Created .env.local from env.local.example — fill in your credentials before starting"
  else
    info ".env.local already exists, skipping"
  fi
}

# ─── Supabase Schema ─────────────────────────

print_db_instructions() {
  echo ""
  echo -e "${CYAN}────────────────────────────────────────────────${NC}"
  echo -e "${CYAN} Database Setup (manual step)${NC}"
  echo -e "${CYAN}────────────────────────────────────────────────${NC}"
  echo "  1. Create a free project at https://supabase.com"
  echo "  2. Copy your Project URL, anon key, and service role key"
  echo "  3. Paste the keys into:"
  echo "       backend/.env        (SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_KEY)"
  echo "       .env.local          (NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY)"
  echo "  4. In Supabase → SQL Editor, run (in this order):"
  echo "       backend/subscriptions/schema.sql"
  echo "       backend/two_factor/schema.sql"
  echo "     Skip backend/supabase_schema.sql if you use the files above —"
  echo "     it overlaps core tables and conflicts with two_factor/schema.sql."
  echo -e "${CYAN}────────────────────────────────────────────────${NC}"
  echo ""
}

# ─── Redis hint ──────────────────────────────

print_redis_instructions() {
  echo -e "${CYAN}────────────────────────────────────────────────${NC}"
  echo -e "${CYAN} Redis (optional for local dev)${NC}"
  echo -e "${CYAN}────────────────────────────────────────────────${NC}"
  if command -v docker >/dev/null 2>&1; then
    echo "  Docker detected. Start Redis with:"
    echo "    docker run -d -p 6379:6379 redis:alpine"
  else
    echo "  Option A: Install Docker and run:  docker run -d -p 6379:6379 redis:alpine"
    echo "  Option B: Free cloud Redis at https://upstash.com (paste URL into backend/.env)"
  fi
  echo -e "${CYAN}────────────────────────────────────────────────${NC}"
  echo ""
}

# ─── Summary ─────────────────────────────────

print_summary() {
  echo ""
  echo -e "${GREEN}════════════════════════════════════════════════${NC}"
  echo -e "${GREEN} Installation complete!${NC}"
  echo -e "${GREEN}════════════════════════════════════════════════${NC}"
  echo ""
  echo "  Next steps:"
  echo "    1. Fill in credentials in  backend/.env  and  .env.local"
  echo "    2. Run the Supabase schema (see instructions above)"
  echo "    3. Start backend:"
  echo "         cd backend && source .venv/bin/activate && uvicorn main:app --reload"
  echo "    4. Start frontend (new terminal):"
  echo "         npm run dev"
  echo ""
  echo "  URLs:"
  echo "    Frontend  → http://localhost:3000"
  echo "    Backend   → http://localhost:8000"
  echo "    API docs  → http://localhost:8000/docs"
  echo ""
  echo -e "${GREEN}════════════════════════════════════════════════${NC}"
}

# ─── Main ────────────────────────────────────

main() {
  echo ""
  echo -e "${CYAN}  Redline SaaS Platform — Installer${NC}"
  echo ""

  check_prerequisites
  setup_backend
  setup_frontend
  print_db_instructions
  print_redis_instructions
  print_summary
}

main "$@"
