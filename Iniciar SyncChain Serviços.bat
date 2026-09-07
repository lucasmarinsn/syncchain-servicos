@echo off
setlocal
cd /d "%~dp0"

echo.
echo  SyncChain Serviços
echo  ------------------
echo  Build + sobe via Docker (porta 3000)...
echo  Requer .env com Supabase (copie .env.example)
echo.

if not exist ".env" (
  echo  ERRO: arquivo .env nao encontrado.
  echo  Copie .env.example para .env e preencha as chaves Supabase.
  pause
  exit /b 1
)

docker compose -f docker-compose.syncchain.yml up -d --build
if errorlevel 1 (
  echo.
  echo Falha ao subir. Verifique se o Docker Desktop esta rodando.
  pause
  exit /b 1
)

echo.
echo  App:    http://localhost:3000
echo  Logs:   docker compose -f docker-compose.syncchain.yml logs -f syncchain-servicos
echo  Pare:   docker compose -f docker-compose.syncchain.yml down
echo.
start "" "http://localhost:3000"
endlocal
