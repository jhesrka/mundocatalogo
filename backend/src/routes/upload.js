const router  = require('express').Router();
const multer  = require('multer');
const path    = require('path');
const fs      = require('fs');
const { ok, fail } = require('../utils/response');

const ALLOWED_TIPOS = new Set(['productos', 'categorias', 'marcas', 'general']);
const safeTipo = (t) => (ALLOWED_TIPOS.has(t) ? t : 'general');

const uploadDir = path.join(__dirname, '../../uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const sub = safeTipo(req.query.tipo);
    const dir = path.join(uploadDir, sub);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const ext  = path.extname(file.originalname).toLowerCase();
    const name = `${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`;
    cb(null, name);
  },
});

const fileFilter = (req, file, cb) => {
  const allowed = ['.jpg', '.jpeg', '.png', '.webp', '.gif'];
  const ext = path.extname(file.originalname).toLowerCase();
  if (allowed.includes(ext)) cb(null, true);
  else cb(new Error('Solo se permiten imágenes (jpg, png, webp, gif)'));
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: parseInt(process.env.MAX_FILE_SIZE) || 5 * 1024 * 1024 },
});

// POST /api/upload  ?tipo=productos|categorias|marcas|general
router.post('/', upload.single('imagen'), (req, res) => {
  if (!req.file) return fail(res, 'No se recibió ninguna imagen');
  const sub = safeTipo(req.query.tipo);
  const url = `/uploads/${sub}/${req.file.filename}`;
  return ok(res, { data: { url, filename: req.file.filename } }, 'Imagen subida');
});

// POST /api/upload/multiple
router.post('/multiple', upload.array('imagenes', 10), (req, res) => {
  if (!req.files?.length) return fail(res, 'No se recibieron imágenes');
  const sub = safeTipo(req.query.tipo);
  const urls = req.files.map(f => ({ url: `/uploads/${sub}/${f.filename}`, filename: f.filename }));
  return ok(res, { data: urls }, `${urls.length} imágenes subidas`);
});

// DELETE /api/upload
router.delete('/', (req, res) => {
  const { filename, tipo } = req.query;
  if (!filename) return fail(res, 'filename requerido');
  const cleanName = path.basename(filename);
  const filePath = path.join(uploadDir, safeTipo(tipo), cleanName);
  if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
  return ok(res, {}, 'Imagen eliminada');
});

module.exports = router;
