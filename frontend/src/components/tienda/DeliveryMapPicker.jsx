import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MdMyLocation, MdSearch, MdLocationOn } from 'react-icons/md';
import toast from 'react-hot-toast';

const DEFAULT_CENTER = [-0.1807, -78.4678]; // Quito, Ecuador

const PIN_ICON = L.divIcon({
  className: 'custom-delivery-pin',
  html: `<div style="width:32px;height:32px;display:flex;align-items:center;justify-content:center;filter:drop-shadow(0 3px 6px rgba(0,0,0,0.35));">
    <svg viewBox="0 0 24 24" width="32" height="32" fill="#e11d48">
      <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/>
    </svg>
  </div>`,
  iconSize: [32, 32],
  iconAnchor: [16, 32],
});

export default function DeliveryMapPicker({ value, onChange }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const [searchText, setSearchText] = useState('');
  const [locating, setLocating] = useState(false);
  const [searching, setSearching] = useState(false);

  const lat = value?.lat ?? DEFAULT_CENTER[0];
  const lng = value?.lng ?? DEFAULT_CENTER[1];

  const reverseGeocode = async (newLat, newLng) => {
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${newLat}&lon=${newLng}&accept-language=es`
      );
      const data = await res.json();
      const addr = data?.display_name || `${newLat.toFixed(5)}, ${newLng.toFixed(5)}`;
      const ciudad = data?.address?.city || data?.address?.town || data?.address?.village || data?.address?.state || '';
      onChange({
        lat: newLat,
        lng: newLng,
        direccion: addr,
        ciudad,
        referencia: value?.referencia || '',
      });
    } catch {
      onChange({
        lat: newLat,
        lng: newLng,
        direccion: `${newLat.toFixed(5)}, ${newLng.toFixed(5)}`,
        ciudad: value?.ciudad || '',
        referencia: value?.referencia || '',
      });
    }
  };

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [lat, lng],
      zoom: 15,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap',
      maxZoom: 19,
    }).addTo(map);

    const marker = L.marker([lat, lng], { draggable: true, icon: PIN_ICON }).addTo(map);

    marker.on('dragend', () => {
      const pos = marker.getLatLng();
      reverseGeocode(pos.lat, pos.lng);
    });

    map.on('click', (e) => {
      marker.setLatLng(e.latlng);
      reverseGeocode(e.latlng.lat, e.latlng.lng);
    });

    mapRef.current = map;
    markerRef.current = marker;

    const timer = setTimeout(() => {
      map.invalidateSize();
    }, 220);

    return () => {
      clearTimeout(timer);
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, []);

  const moveTo = (newLat, newLng, zoom = 16) => {
    if (mapRef.current && markerRef.current) {
      markerRef.current.setLatLng([newLat, newLng]);
      mapRef.current.setView([newLat, newLng], zoom, { animate: true });
    }
    reverseGeocode(newLat, newLng);
  };

  const handleUseGPS = () => {
    if (!navigator.geolocation) {
      toast.error('Tu navegador no soporta geolocalización');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        moveTo(pos.coords.latitude, pos.coords.longitude, 17);
        setLocating(false);
        toast.success('Ubicación detectada');
      },
      () => {
        setLocating(false);
        toast.error('No se pudo obtener tu ubicación. Toca el mapa manualmente.');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleSearchAddress = async (e) => {
    e?.preventDefault();
    if (!searchText.trim()) return;
    setSearching(true);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(searchText.trim())}&limit=1&accept-language=es`
      );
      const list = await res.json();
      if (list?.length > 0) {
        const hit = list[0];
        moveTo(parseFloat(hit.lat), parseFloat(hit.lon), 16);
      } else {
        toast.error('No se encontró esa dirección en el mapa');
      }
    } catch {
      toast.error('Error buscando dirección');
    } finally {
      setSearching(false);
    }
  };

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex-1 min-w-[180px] flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5">
          <MdSearch className="text-slate-400 text-lg flex-shrink-0" />
          <input
            type="text"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleSearchAddress();
              }
            }}
            placeholder="Buscar calle, sector o ciudad..."
            className="w-full bg-transparent text-xs sm:text-sm outline-none text-slate-700"
          />
          <button
            type="button"
            onClick={handleSearchAddress}
            disabled={searching}
            className="text-xs font-semibold text-indigo-600 hover:underline flex-shrink-0"
          >
            {searching ? '...' : 'Ir'}
          </button>
        </div>
        <button
          type="button"
          onClick={handleUseGPS}
          disabled={locating}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-50 text-indigo-700 hover:bg-indigo-100 text-xs font-semibold transition flex-shrink-0"
        >
          <MdMyLocation className={locating ? 'animate-spin' : ''} />
          {locating ? 'Ubicando...' : 'Mi ubicación'}
        </button>
      </div>

      <div
        ref={containerRef}
        className="w-full h-56 sm:h-64 rounded-2xl overflow-hidden border border-slate-200 shadow-inner z-0"
      />

      <div className="bg-slate-50 border border-slate-200 rounded-xl p-2.5 flex items-start gap-2 text-xs text-slate-600">
        <MdLocationOn className="text-rose-500 text-base flex-shrink-0 mt-0.5" />
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-slate-700">
            {value?.direccion ? 'Ubicación seleccionada:' : 'Toca el mapa o mueve el pin para marcar dónde entregamos'}
          </p>
          {value?.direccion && <p className="text-slate-500 line-clamp-2 mt-0.5">{value.direccion}</p>}
        </div>
      </div>

      <input
        type="text"
        value={value?.referencia || ''}
        onChange={(e) => onChange({ ...value, lat, lng, referencia: e.target.value })}
        placeholder="Referencia opcional (ej. Casa blanca, portón negro, piso 2...)"
        className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
      />
    </div>
  );
}
