import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { DEFAULT_CENTER, DEFAULT_ZOOM, TILE_URL_LIGHT, TILE_URL_DARK } from '../lib/mapConfig';
import { CATEGORY_META, type Issue } from '../lib/types';
import { useTheme } from '../lib/theme';

// Fix default marker icons (broken in bundler setups)
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

interface MapProps {
  issues: Issue[];
  onIssueClick?: (issue: Issue) => void;
  selectedIssueId?: string;
  center?: [number, number];
  zoom?: number;
  className?: string;
  showHeatmap?: boolean;
}

function createCategoryIcon(category: Issue['category'], isSelected: boolean): L.DivIcon {
  const meta = CATEGORY_META[category];
  const size = isSelected ? 44 : 36;
  return L.divIcon({
    html: `<div style="
      width: ${size}px;
      height: ${size}px;
      background: ${meta.color};
      border-radius: 50% 50% 50% 0;
      transform: rotate(-45deg);
      border: 3px solid white;
      box-shadow: 0 2px 8px rgba(0,0,0,0.3);
      display: flex;
      align-items: center;
      justify-content: center;
    ">
      <div style="
        width: ${size * 0.4}px;
        height: ${size * 0.4}px;
        background: white;
        border-radius: 50%;
        transform: rotate(45deg);
      "></div>
    </div>`,
    className: '',
    iconSize: [size, size],
    iconAnchor: [size / 2, size],
  });
}

export default function IssueMap({
  issues,
  onIssueClick,
  selectedIssueId,
  center = DEFAULT_CENTER,
  zoom = DEFAULT_ZOOM,
  className = '',
  showHeatmap = false,
}: MapProps) {
  const mapRef = useRef<L.Map | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const tileRef = useRef<L.TileLayer | null>(null);
  const markersRef = useRef<L.LayerGroup | null>(null);
  const onIssueClickRef = useRef(onIssueClick);
  onIssueClickRef.current = onIssueClick;
  const { theme } = useTheme();

  // Init map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center,
      zoom,
      zoomControl: true,
      attributionControl: false,
    });

    tileRef.current = L.tileLayer(theme === 'dark' ? TILE_URL_DARK : TILE_URL_LIGHT, {
      maxZoom: 19,
    }).addTo(map);

    markersRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Swap tiles on theme change
  useEffect(() => {
    if (!mapRef.current || !tileRef.current) return;
    mapRef.current.removeLayer(tileRef.current);
    tileRef.current = L.tileLayer(theme === 'dark' ? TILE_URL_DARK : TILE_URL_LIGHT, {
      maxZoom: 19,
    }).addTo(mapRef.current);
  }, [theme]);

  // Update markers
  useEffect(() => {
    if (!markersRef.current) return;
    markersRef.current.clearLayers();

    issues.forEach((issue) => {
      const isSelected = issue.id === selectedIssueId;
      const marker = L.marker([issue.latitude, issue.longitude], {
        icon: createCategoryIcon(issue.category, isSelected),
        zIndexOffset: isSelected ? 1000 : 0,
      });

      const meta = CATEGORY_META[issue.category];
      const popup = L.popup({ offset: [0, -10], closeButton: false }).setContent(`
        <div style="padding: 12px; max-width: 220px; font-family: Inter, sans-serif;">
          <div style="font-weight: 700; font-size: 14px; margin-bottom: 4px; color: #0f172a; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${escapeHtml(issue.title)}</div>
          <div style="display: flex; align-items: center; gap: 6px; margin-bottom: 8px;">
            <span style="background: ${meta.color}20; color: ${meta.color}; padding: 2px 8px; border-radius: 6px; font-size: 11px; font-weight: 600;">${meta.label}</span>
            <span style="font-size: 11px; color: #64748b;">Severity ${issue.severity}/10</span>
          </div>
          <div style="font-size: 12px; color: #64748b; text-transform: capitalize;">${issue.status.replace('_', ' ')}</div>
        </div>
      `);
      marker.bindPopup(popup);

      if (isSelected) marker.openPopup();

      marker.on('click', () => {
        onIssueClickRef.current?.(issue);
      });

      markersRef.current!.addLayer(marker);
    });
  }, [issues, selectedIssueId]);

  // Hotspot circles
  useEffect(() => {
    if (!markersRef.current || !mapRef.current) return;
    if (!showHeatmap) return;

    const hotspots = computeHotspots(issues);
    hotspots.forEach((hs) => {
      const circle = L.circle([hs.lat, hs.lng], {
        radius: hs.radius,
        color: '#f97316',
        fillColor: '#f97316',
        fillOpacity: 0.1,
        weight: 1,
        opacity: 0.4,
      });
      markersRef.current!.addLayer(circle);
    });
  }, [issues, showHeatmap]);

  return <div ref={containerRef} className={`w-full h-full rounded-2xl ${className}`} style={{ minHeight: '320px' }} />;
}

function escapeHtml(str: string): string {
  return str.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
}

function computeHotspots(issues: Issue[]): { lat: number; lng: number; count: number; radius: number }[] {
  // Group nearby issues by rounding coordinates to ~0.5km grid
  const grid = new Map<string, { lat: number; lng: number; count: number }>();
  issues.forEach((issue) => {
    const key = `${issue.latitude.toFixed(2)},${issue.longitude.toFixed(2)}`;
    const existing = grid.get(key);
    if (existing) {
      existing.count++;
    } else {
      grid.set(key, { lat: issue.latitude, lng: issue.longitude, count: 1 });
    }
  });

  return Array.from(grid.values())
    .filter((g) => g.count >= 2)
    .map((g) => ({
      lat: g.lat,
      lng: g.lng,
      count: g.count,
      radius: Math.min(800, 200 + g.count * 80),
    }));
}
