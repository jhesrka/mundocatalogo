#!/usr/bin/env bash
set -e

echo "============================================================"
echo "  TiendaOnline CRM - Setup Automatico (MySQL / PostgreSQL)"
echo "============================================================"

if [ ! -f backend/.env ]; then
  echo "[0/3] Creando backend/.env desde backend/.env.example..."
  cp backend/.env.example backend/.env
  echo "  NOTA: Edita backend/.env para elegir DB_CLIENT=mysql o DB_CLIENT=postgres."
fi

echo "[1/3] Instalando dependencias del backend..."
(cd backend && npm install)

echo "[2/3] Creando base de datos, tablas, configuracion y admin..."
(cd backend && node setup-db.js "$@")

echo "[3/3] Instalando dependencias del frontend..."
(cd frontend && npm install)

echo "============================================================"
echo "  Setup completado!"
echo "  - Backend:  cd backend && npm run dev"
echo "  - Frontend: cd frontend && npm run dev"
echo "  - Login: admin@tiendaonline.com / Admin123!"
echo "============================================================"
