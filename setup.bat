@echo off
echo ============================================================
echo   TiendaOnline CRM - Setup Automatico
echo ============================================================
echo.

REM --- 1. Base de datos ---
echo [1/4] Creando base de datos MySQL...
mysql -u root -e "source database/schema.sql" 2>nul || (
  echo  NOTA: Si falla, abre MySQL Workbench y ejecuta manualmente database/schema.sql
)
echo.

REM --- 2. Backend ---
echo [2/4] Instalando dependencias del backend...
cd backend
npm install
cd ..
echo.

REM --- 3. Frontend ---
echo [3/4] Instalando dependencias del frontend...
cd frontend
npm install
cd ..
echo.

REM --- 4. Contraseña admin ---
echo [4/4] Configurando usuario administrador...
cd backend
node -e "const b=require('bcryptjs'),m=require('mysql2/promise');require('dotenv').config();(async()=>{try{const h=await b.hash('Admin123!',10);const db=await m.createPool({host:process.env.DB_HOST,user:process.env.DB_USER,password:process.env.DB_PASSWORD,database:process.env.DB_NAME});await db.query('UPDATE usuarios SET password_hash=? WHERE email=?',[h,'admin@tiendaonline.com']);console.log('Contrasena creada: Admin123!');process.exit(0);}catch(e){console.error('Error:',e.message);process.exit(1);}})();"
cd ..
echo.

echo ============================================================
echo  Setup completado!
echo  - Backend:  cd backend  ^&^& npm run dev
echo  - Frontend: cd frontend ^&^& npm run dev
echo  - Login: admin@tiendaonline.com / Admin123!
echo ============================================================
pause
