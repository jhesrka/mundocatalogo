@echo off
echo ============================================================
echo   TiendaOnline CRM - Setup Automatico (MySQL / PostgreSQL)
echo ============================================================
echo.

if not exist backend\.env (
  echo [0/3] Creando backend\.env desde backend\.env.example...
  copy backend\.env.example backend\.env >nul
  echo  NOTA: Edita backend\.env si deseas usar PostgreSQL ^(DB_CLIENT=postgres^) o cambiar credenciales.
  echo.
)

echo [1/3] Instalando dependencias del backend...
cd backend
call npm install
if errorlevel 1 goto :err

echo.
echo [2/3] Creando base de datos, tablas, configuracion y admin...
call node setup-db.js
if errorlevel 1 goto :err
cd ..

echo.
echo [3/3] Instalando dependencias del frontend...
cd frontend
call npm install
if errorlevel 1 goto :err
cd ..

echo.
echo ============================================================
echo  Setup completado!
echo  - Backend:  cd backend  ^&^& npm run dev
echo  - Frontend: cd frontend ^&^& npm run dev
echo  - Login: admin@tiendaonline.com / Admin123!
echo ============================================================
pause
exit /b 0

:err
echo.
echo ❌ Hubo un error durante la instalacion. Revisa backend\.env y tu motor de BD.
pause
exit /b 1
