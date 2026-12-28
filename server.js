import express from 'express';
import cors from 'cors';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const PUERTO_DB = 3005; // <-- Cambia a 3001 (Admin), 3003 (Refrig) o 3005 (Mecanica)
const __dirname = path.dirname(fileURLToPath(import.meta.url));

const app = express();
app.use(cors());
app.use(express.json({ limit: '20mb' }));

// Sirve la página web compilada (carpeta dist) junto con la base de datos
app.use(express.static(path.join(__dirname, 'dist')));

const db = new DatabaseSync('./datos.db');

db.exec(`
  CREATE TABLE IF NOT EXISTS app_storage (
    clave TEXT PRIMARY KEY,
    valor TEXT NOT NULL,
    actualizado_en DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

// 1. Leer todos los datos
app.get('/api/storage', (req, res) => {
  try {
    const rows = db.prepare('SELECT clave, valor FROM app_storage').all();
    const result = {};
    for (const row of rows) {
      result[row.clave] = JSON.parse(row.valor);
    }
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 2. Guardar con fusión por ID (multiusuario)
app.post('/api/storage/:clave', (req, res) => {
  try {
    const { clave } = req.params;
    const incoming = req.body.value;
    const action = req.body.action || 'merge';

    let finalValue = incoming;

    if (Array.isArray(incoming) && action !== 'replace') {
      const existingRow = db.prepare('SELECT valor FROM app_storage WHERE clave = ?').get(clave);
      if (existingRow) {
        const existingArray = JSON.parse(existingRow.valor);
        if (Array.isArray(existingArray)) {
          const mapById = new Map();
          for (const item of existingArray) {
            if (item && item.id) mapById.set(item.id, item);
          }
          for (const item of incoming) {
            if (item && item.id) mapById.set(item.id, item);
          }
          finalValue = Array.from(mapById.values());
        }
      }
    }

    const stmt = db.prepare(`
      INSERT INTO app_storage (clave, valor, actualizado_en)
      VALUES (?, ?, CURRENT_TIMESTAMP)
      ON CONFLICT(clave) DO UPDATE SET
        valor = excluded.valor,
        actualizado_en = CURRENT_TIMESTAMP
    `);
    stmt.run(clave, JSON.stringify(finalValue));

    res.json({ ok: true, value: finalValue });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(PUERTO_DB, '0.0.0.0', () => {
  console.log(`Servidor Web + SQLite activo en http://localhost:${PUERTO_DB}`);
});
