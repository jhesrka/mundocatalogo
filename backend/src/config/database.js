require('dotenv').config();

const rawClient = (process.env.DB_CLIENT || 'mysql').toLowerCase().trim();
const client = ['postgres', 'postgresql', 'pg'].includes(rawClient) ? 'postgres' : 'mysql';
const isPostgres = client === 'postgres';

/**
 * Convierte placeholders `?` de estilo MySQL a `$1, $2, ...` para PostgreSQL,
 * ignorando los signos `?` dentro de literales entre comillas simples o dobles.
 */
function convertPlaceholders(sql) {
  let out = '';
  let idx = 1;
  let inSingle = false;
  let inDouble = false;

  for (let i = 0; i < sql.length; i++) {
    const ch = sql[i];
    const next = sql[i + 1];

    if (ch === "'" && !inDouble) {
      out += ch;
      if (inSingle && next === "'") {
        out += next;
        i++;
      } else if (sql[i - 1] !== '\\') {
        inSingle = !inSingle;
      }
      continue;
    }

    if (ch === '"' && !inSingle) {
      inDouble = !inDouble;
      out += ch;
      continue;
    }

    if (ch === '?' && !inSingle && !inDouble) {
      out += `$${idx++}`;
    } else {
      out += ch;
    }
  }
  return out;
}

const sqlHelpers = {
  upsert(table, insertCols, conflictCols, updateCols) {
    const placeholders = insertCols.map(() => '?').join(', ');
    if (isPostgres) {
      const updates = updateCols.map(c => `${c} = EXCLUDED.${c}`).join(', ');
      return `INSERT INTO ${table} (${insertCols.join(', ')}) VALUES (${placeholders}) ON CONFLICT (${conflictCols.join(', ')}) DO UPDATE SET ${updates}`;
    }
    const updates = updateCols.map(c => `${c} = VALUES(${c})`).join(', ');
    return `INSERT INTO ${table} (${insertCols.join(', ')}) VALUES (${placeholders}) ON DUPLICATE KEY UPDATE ${updates}`;
  },

  insertIgnore(table, cols) {
    const placeholders = cols.map(() => '?').join(', ');
    if (isPostgres) {
      return `INSERT INTO ${table} (${cols.join(', ')}) VALUES (${placeholders}) ON CONFLICT DO NOTHING`;
    }
    return `INSERT IGNORE INTO ${table} (${cols.join(', ')}) VALUES (${placeholders})`;
  },

  groupConcat(parts, separator = ' | ') {
    if (isPostgres) {
      return `STRING_AGG(${parts.join(' || ')}, '${separator}')`;
    }
    return `GROUP_CONCAT(CONCAT(${parts.join(', ')}) SEPARATOR '${separator}')`;
  },

  dateOnly(expr) {
    return isPostgres ? `(${expr})::date` : `DATE(${expr})`;
  },

  jsonArrayAgg(pairs) {
    if (isPostgres) {
      const args = pairs.map(([k, v]) => `'${k}', ${v}`).join(', ');
      return `JSON_AGG(JSON_BUILD_OBJECT(${args}))`;
    }
    const args = pairs.map(([k, v]) => `'${k}', ${v}`).join(', ');
    return `JSON_ARRAYAGG(JSON_OBJECT(${args}))`;
  },
};

let db;

if (isPostgres) {
  const { Pool, types } = require('pg');

  // Parsear INT8 (COUNT, etc.) como entero JS y NUMERIC como número
  types.setTypeParser(20, val => (val === null ? null : parseInt(val, 10)));
  types.setTypeParser(1700, val => (val === null ? null : parseFloat(val)));

  const dbUrl = process.env.DB_URL || process.env.DATABASE_URL;
  const useSsl = process.env.DB_SSL === 'true' || (dbUrl && /sslmode=require/i.test(dbUrl));

  const pgPool = new Pool(
    dbUrl
      ? {
          connectionString: dbUrl,
          ssl: useSsl ? { rejectUnauthorized: false } : false,
          max: 10,
        }
      : {
          host: process.env.DB_HOST || 'localhost',
          port: parseInt(process.env.DB_PORT, 10) || 5432,
          user: process.env.DB_USER || 'postgres',
          password: process.env.DB_PASSWORD || '',
          database: process.env.DB_NAME || 'tiendaonline_crm',
          ssl: useSsl ? { rejectUnauthorized: false } : false,
          max: 10,
        }
  );

  async function executePg(executor, rawSql, params = []) {
    const pgSql = convertPlaceholders(rawSql);
    const trimmed = pgSql.trim().replace(/^\/\*[\s\S]*?\*\/\s*/, '');
    const isInsert = /^insert\s+into\s+/i.test(trimmed);
    const hasReturning = /\breturning\b/i.test(trimmed);

    if (isInsert && !hasReturning) {
      try {
        const res = await executor.query(`${pgSql.replace(/;\s*$/, '')} RETURNING id`, params);
        const rows = res.rows;
        rows.insertId = res.rows[0]?.id ?? null;
        rows.affectedRows = res.rowCount ?? 0;
        return [rows, { insertId: rows.insertId, affectedRows: rows.affectedRows, rowCount: rows.affectedRows }];
      } catch (err) {
        // Tablas sin columna `id` (ej. configuracion o tablas pivote)
        if (err.code === '42703') {
          const res = await executor.query(pgSql, params);
          const rows = res.rows;
          rows.insertId = null;
          rows.affectedRows = res.rowCount ?? 0;
          return [rows, { insertId: null, affectedRows: rows.affectedRows, rowCount: rows.affectedRows }];
        }
        throw err;
      }
    }

    const res = await executor.query(pgSql, params);
    const rows = res.rows;
    rows.insertId = res.rows[0]?.id ?? null;
    rows.affectedRows = res.rowCount ?? 0;
    return [rows, { insertId: rows.insertId, affectedRows: rows.affectedRows, rowCount: rows.affectedRows }];
  }

  db = {
    client: 'postgres',
    isPostgres: true,
    sql: sqlHelpers,
    pool: pgPool,
    query: (sql, params) => executePg(pgPool, sql, params),
    execute: (sql, params) => executePg(pgPool, sql, params),
    async getConnection() {
      const conn = await pgPool.connect();
      return {
        query: (sql, params) => executePg(conn, sql, params),
        execute: (sql, params) => executePg(conn, sql, params),
        beginTransaction: () => conn.query('BEGIN'),
        commit: () => conn.query('COMMIT'),
        rollback: () => conn.query('ROLLBACK'),
        release: () => conn.release(),
      };
    },
  };

  pgPool.connect()
    .then(conn => {
      console.log('✅ PostgreSQL conectado — base de datos:', process.env.DB_NAME || '(DB_URL)');
      conn.release();
    })
    .catch(err => {
      console.error('❌ Error al conectar PostgreSQL:', err.message);
    });
} else {
  const mysql = require('mysql2/promise');

  const mysqlPool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT, 10) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'tiendaonline_crm',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    timezone: '+00:00',
  });

  mysqlPool.client = 'mysql';
  mysqlPool.isPostgres = false;
  mysqlPool.sql = sqlHelpers;

  mysqlPool.getConnection()
    .then(conn => {
      console.log('✅ MySQL conectado — base de datos:', process.env.DB_NAME);
      conn.release();
    })
    .catch(err => {
      console.error('❌ Error al conectar MySQL:', err.message);
    });

  db = mysqlPool;
}

module.exports = db;
