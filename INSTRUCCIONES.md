# 🛒 TiendaOnline CRM — Guía de Instalación y Uso

## Stack Tecnológico
- **Frontend:** React 18 + Vite + Tailwind CSS
- **Backend:** Node.js + Express
- **Base de datos:** MySQL

---

## 1. Base de Datos MySQL

### Crear la base de datos
Abre tu cliente MySQL (MySQL Workbench, HeidiSQL, phpMyAdmin, etc.) y ejecuta:

```sql
-- Opción A: desde línea de comandos
mysql -u root -p < database/schema.sql

-- Opción B: copia y pega el contenido de database/schema.sql en tu cliente
```

El script crea automáticamente:
- La base de datos `tiendaonline_crm`
- Todas las tablas (productos, inventario, ventas, clientes, etc.)
- Datos iniciales (categorías, marcas, atributos, usuario admin)

---

## 2. Backend (Node.js + Express)

```bash
cd backend

# 1. Copiar el archivo de configuración
copy .env.example .env

# 2. Editar .env con tus credenciales MySQL:
#    DB_PASSWORD=tu_contraseña  (déjalo vacío si no tienes)
#    JWT_SECRET=una_clave_secreta_larga

# 3. Instalar dependencias
npm install

# 4. Iniciar el servidor
npm run dev
```

El backend estará disponible en: **http://localhost:3001**

---

## 3. Frontend (React + Vite)

```bash
cd frontend

# 1. Instalar dependencias
npm install

# 2. Iniciar el servidor de desarrollo
npm run dev
```

El frontend estará disponible en: **http://localhost:5173**

---

## 4. Primer acceso

- **URL:** http://localhost:5173
- **Email:** admin@tiendaonline.com
- **Contraseña:** (debes crearla con bcrypt, ver abajo)

### Crear contraseña para el admin

En el backend, ejecuta este script una sola vez:

```bash
cd backend
node -e "
const bcrypt = require('bcryptjs');
const mysql  = require('mysql2/promise');
require('dotenv').config();

(async () => {
  const hash = await bcrypt.hash('Admin123!', 10);
  const db = await mysql.createPool({ host: process.env.DB_HOST, user: process.env.DB_USER, password: process.env.DB_PASSWORD, database: process.env.DB_NAME });
  await db.query('UPDATE usuarios SET password_hash = ? WHERE email = ?', [hash, 'admin@tiendaonline.com']);
  console.log('✅ Contraseña actualizada. Login: admin@tiendaonline.com / Admin123!');
  process.exit(0);
})();
"
```

---

## 5. Módulos disponibles

| Módulo | Descripción |
|--------|-------------|
| **Dashboard** | KPIs, gráficas de ventas, top clientes |
| **Productos** | CRUD completo con categorías, marcas, variantes |
| **Categorías** | Árbol jerárquico de categorías |
| **Inventario** | Stock por almacén, movimientos, alertas |
| **Ventas** | Nueva venta, listado, estado de pedidos |
| **Clientes** | Registro y gestión de clientes |
| **Reportes** | Gráficas de ventas, productos más vendidos |

---

## 6. Estructura del proyecto

```
crm-tiendaonline/
├── database/
│   └── schema.sql          ← Esquema completo de MySQL
├── backend/
│   ├── .env.example        ← Plantilla de configuración
│   ├── package.json
│   └── src/
│       ├── index.js         ← Servidor Express
│       ├── config/database.js
│       ├── routes/          ← Endpoints de la API
│       ├── controllers/     ← Lógica de negocio
│       ├── middlewares/     ← Auth JWT
│       └── utils/           ← Helpers
└── frontend/
    ├── package.json
    ├── vite.config.js
    ├── tailwind.config.js
    └── src/
        ├── App.jsx
        ├── pages/           ← Páginas de la app
        ├── components/      ← Componentes reutilizables
        ├── context/         ← Auth context
        └── services/api.js  ← Cliente HTTP
```

---

## 7. API Endpoints principales

```
POST   /api/auth/login
GET    /api/auth/me

GET    /api/productos
POST   /api/productos
GET    /api/productos/:id
PUT    /api/productos/:id
GET    /api/productos/mas-vendidos

GET    /api/categorias
GET    /api/categorias/arbol
POST   /api/categorias

GET    /api/inventario
POST   /api/inventario/movimiento
GET    /api/inventario/alertas

GET    /api/pedidos
POST   /api/pedidos
GET    /api/pedidos/:id
PATCH  /api/pedidos/:id/estado

GET    /api/clientes
POST   /api/clientes

GET    /api/dashboard/resumen
GET    /api/dashboard/ventas-por-dia
GET    /api/dashboard/ventas-por-categoria
GET    /api/dashboard/top-clientes
```
