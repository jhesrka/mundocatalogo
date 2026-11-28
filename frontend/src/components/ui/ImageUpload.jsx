import { useState, useRef } from 'react';
import api from '../../services/api';
import toast from 'react-hot-toast';
import { MdCloudUpload, MdDelete } from 'react-icons/md';

const MAX_DIM = 1200;
const WEBP_QUALITY = 0.82;

function formatKB(bytes) {
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

/**
 * Redimensiona y convierte a WebP en el navegador antes de subir.
 * Mantiene el archivo original si es GIF o si no reduce tamaño.
 */
function optimizeImage(file) {
  return new Promise((resolve) => {
    if (!file || file.type === 'image/gif') return resolve(file);

    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      let { width, height } = img;
      if (width > MAX_DIM || height > MAX_DIM) {
        if (width >= height) {
          height = Math.round((height * MAX_DIM) / width);
          width = MAX_DIM;
        } else {
          width = Math.round((width * MAX_DIM) / height);
          height = MAX_DIM;
        }
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return resolve(file);
      ctx.drawImage(img, 0, 0, width, height);

      canvas.toBlob(
        (blob) => {
          if (!blob || (blob.size >= file.size && width === img.width && height === img.height)) {
            return resolve(file);
          }
          const baseName = file.name.replace(/\.[^.]+$/, '') || 'imagen';
          resolve(new File([blob], `${baseName}.webp`, { type: 'image/webp' }));
        },
        'image/webp',
        WEBP_QUALITY
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };
    img.src = objectUrl;
  });
}

export default function ImageUpload({ value, onChange, tipo = 'productos', label = 'Imagen' }) {
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef();
  // Rastrea URLs subidas en esta sesión sin guardar aún para borrarlas al instante si se quitan
  const sessionUploadsRef = useRef(new Set());

  const deleteTempUpload = async (url) => {
    if (!url || !sessionUploadsRef.current.has(url)) return;
    const filename = url.split('/').pop();
    sessionUploadsRef.current.delete(url);
    try {
      await api.delete('/upload', { params: { tipo, filename } });
    } catch { /* ignore */ }
  };

  const handleFile = async (file) => {
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type)) {
      toast.error('Solo se permiten imágenes (jpg, png, webp)');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast.error('La imagen no puede superar 10MB');
      return;
    }

    setUploading(true);
    try {
      const optimized = await optimizeImage(file);
      if (optimized.size > 5 * 1024 * 1024) {
        toast.error('La imagen optimizada aún supera 5MB');
        return;
      }

      if (value) await deleteTempUpload(value);

      const form = new FormData();
      form.append('imagen', optimized);
      const { data } = await api.post(`/upload?tipo=${tipo}`, form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const newUrl = data.data.url;
      sessionUploadsRef.current.add(newUrl);
      onChange(newUrl);

      if (optimized.size < file.size) {
        toast.success(`Imagen optimizada (${formatKB(file.size)} → ${formatKB(optimized.size)})`);
      } else {
        toast.success('Imagen subida');
      }
    } catch {
      toast.error('Error al subir imagen');
    } finally {
      setUploading(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    handleFile(file);
  };

  const handleChange = (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    handleFile(file);
  };

  const handleRemove = async (e) => {
    e.stopPropagation();
    await deleteTempUpload(value);
    onChange('');
    if (inputRef.current) inputRef.current.value = '';
  };

  return (
    <div>
      {label && <label className="label">{label}</label>}
      {value ? (
        <div
          onClick={() => !uploading && inputRef.current?.click()}
          onDrop={handleDrop}
          onDragOver={(e) => e.preventDefault()}
          title="Haz clic o arrastra una imagen para cambiarla"
          className="relative group inline-block cursor-pointer rounded-xl overflow-hidden border border-slate-200 shadow-sm"
        >
          <img src={value} alt="preview"
            className="w-40 h-40 object-cover transition-transform duration-200 group-hover:scale-105" />
          {uploading ? (
            <div className="absolute inset-0 bg-black/50 flex flex-col items-center justify-center gap-1.5 text-white">
              <div className="w-7 h-7 border-3 border-white border-t-transparent rounded-full animate-spin" />
              <span className="text-[11px] font-medium">Subiendo...</span>
            </div>
          ) : (
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/40 to-transparent p-2 pt-6 flex items-center justify-center gap-1 text-white text-xs font-medium opacity-90 group-hover:opacity-100 transition-opacity">
              <MdCloudUpload className="text-sm" />
              <span>Cambiar imagen</span>
            </div>
          )}
          <button type="button" onClick={handleRemove} title="Quitar imagen"
            className="absolute top-2 right-2 bg-red-500 text-white p-1.5 rounded-lg opacity-90
                       hover:bg-red-600 transition-opacity shadow-lg z-10">
            <MdDelete />
          </button>
        </div>
      ) : (
        <div
          onDrop={handleDrop}
          onDragOver={(e) => e.preventDefault()}
          onClick={() => inputRef.current?.click()}
          className="w-full border-2 border-dashed border-slate-300 rounded-xl p-8 text-center
                     cursor-pointer hover:border-indigo-400 hover:bg-indigo-50 transition-all group"
        >
          {uploading ? (
            <div className="flex flex-col items-center gap-2">
              <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
              <p className="text-sm text-slate-500">Optimizando y subiendo...</p>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2">
              <MdCloudUpload className="text-4xl text-slate-300 group-hover:text-indigo-400 transition-colors" />
              <p className="text-sm font-medium text-slate-600">Arrastra una imagen aquí</p>
              <p className="text-xs text-slate-400">o haz clic para seleccionar</p>
              <p className="text-xs text-slate-400">Se optimiza automáticamente a WebP</p>
            </div>
          )}
        </div>
      )}
      <input ref={inputRef} type="file" accept="image/*" onChange={handleChange} className="hidden" />
    </div>
  );
}
