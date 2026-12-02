export function formatRelativeTime(isoDate: string): string {
  const timestamp = new Date(isoDate).getTime();
  if (!Number.isFinite(timestamp)) return '—';

  const diffSeconds = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  if (diffSeconds < 20) return 'baru saja';
  if (diffSeconds < 60) return `${diffSeconds} dtk lalu`;

  const minutes = Math.floor(diffSeconds / 60);
  if (minutes < 60) return `${minutes} mnt lalu`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} jam lalu`;

  const days = Math.floor(hours / 24);
  return `${days} hari lalu`;
}

export function formatClockTime(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatExpiry(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '—';

  const diffMs = date.getTime() - Date.now();
  if (diffMs <= 0) return 'Kedaluwarsa';

  const hours = Math.floor(diffMs / 3_600_000);
  if (hours < 1) {
    const minutes = Math.max(1, Math.ceil(diffMs / 60_000));
    return `Berakhir dalam ${minutes} mnt`;
  }

  if (hours < 24) return `Berakhir dalam ${hours} jam`;
  return `Berakhir ${date.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
  })}`;
}

export function formatCoordinate(lat: number, lng: number): string {
  return `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
}
