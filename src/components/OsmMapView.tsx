import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentType,
  type Ref,
} from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  WebView as NativeWebView,
  type WebViewMessageEvent,
  type WebViewProps,
} from 'react-native-webview';

import type { LatLng, Participant, VenueCandidate } from '@/types/database';
import { hasLocation } from '@/types/database';
import { contrastText, initialsOf } from '@/utils/color';
import { defaultMapRegion } from '@/utils/geo';
import type { Palette, ResolvedTheme } from '@/theme/palette';

const OSM_TILE_URL =
  process.env.EXPO_PUBLIC_OSM_TILE_URL ??
  'https://tile.openstreetmap.org/{z}/{x}/{y}.png';

const LEAFLET_VERSION = '1.9.4';
const LEAFLET_CSS = `https://cdn.jsdelivr.net/npm/leaflet@${LEAFLET_VERSION}/dist/leaflet.css`;
const LEAFLET_JS = `https://cdn.jsdelivr.net/npm/leaflet@${LEAFLET_VERSION}/dist/leaflet.js`;

const READY_TIMEOUT_MS = 15000;

interface MapViewport {
  latitude: number;
  longitude: number;
  latitudeDelta: number;
  longitudeDelta: number;
}

interface OsmMapViewProps {
  participants: Participant[];
  venues?: VenueCandidate[];
  highlightedVenueId?: string | null;
  pickerMode?: boolean;
  pickerCenter?: LatLng | null;
  onPickerCenterChange?: (point: LatLng) => void;
  onVenuePress?: (venueId: string) => void;
  palette: Palette;
  mode: ResolvedTheme;
}

type MapStatus = 'loading' | 'ready' | 'error';

interface MapWebViewHandle {
  injectJavaScript: (script: string) => void;
}

// react-native-webview 14 declares `class WebView<P = undefined> extends
// Component<WebViewProps & P>`, so `WebViewProps & undefined` collapses to
// `never` under TypeScript 6. Re-cast keeps the real prop types and only
// narrows the imperative handle we actually call.
const WebView = NativeWebView as unknown as ComponentType<
  WebViewProps & { ref?: Ref<MapWebViewHandle> }
>;

function buildLeafletHtml(
  viewport: MapViewport,
  palette: Palette,
  mode: ResolvedTheme,
): string {
  const initialView = JSON.stringify(viewport).replace(/</g, '\\u003c');
  const tileUrl = JSON.stringify(OSM_TILE_URL).replace(/</g, '\\u003c');
  const warningInk = contrastText(palette.warning);

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
<link rel="stylesheet" href="${LEAFLET_CSS}" crossorigin="anonymous" />
<script src="${LEAFLET_JS}" crossorigin="anonymous"></script>
<style>
  html, body { margin: 0; padding: 0; height: 100%; background: ${palette.mapBg}; overflow: hidden; }
  #map { position: absolute; inset: 0; background: ${palette.mapBg}; }
  .leaflet-container { background: ${palette.mapBg}; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
  .leaflet-tile-pane { filter: ${palette.mapTileFilter}; }
  .leaflet-marker-icon.tikum-icon { background: transparent; border: 0; }
  .pin-wrap { display: flex; flex-direction: column; align-items: center; width: 72px; }
  .pin {
    width: 34px; height: 34px; border-radius: 9999px; box-sizing: border-box;
    border: 2px solid ${palette.mapPinBorder}; display: flex; align-items: center; justify-content: center;
    box-shadow: 0 2px 5px rgba(0, 0, 0, 0.28);
  }
  .pin.venue { background: ${palette.accent}; color: ${palette.accentInk}; }
  .pin.venue.hi { background: ${palette.warning}; color: ${warningInk}; border-color: ${palette.warning}; }
  .pin.person { border-color: ${palette.mapPinBorder}; }
  .pin span { font-size: 12px; font-weight: 600; line-height: 1; }
  .tag {
    margin-top: 3px; background: ${palette.overlay};
    border: 1px solid ${palette.line}; border-radius: 4px;
    padding: 1px 5px; font-size: 9px; font-weight: 600; color: ${palette.accent}; white-space: nowrap;
  }
  .tag.name { color: ${palette.ink}; font-weight: 500; max-width: 68px; overflow: hidden; text-overflow: ellipsis; }
  .boot-err {
    position: absolute; inset: 0; display: flex; align-items: center; justify-content: center;
    text-align: center; padding: 24px; color: ${palette.muted}; font-size: 12px; font-weight: 500; line-height: 1.6;
  }
  .leaflet-control-attribution { display: none; }
</style>
</head>
<body>
<div id="map"></div>
<script>
(function () {
  var TILE_URL = ${tileUrl};
  var INIT = ${initialView};
  var ACCENT = ${JSON.stringify(palette.accent)};
  var mapEl = document.getElementById('map');

  function post(payload) {
    if (window.ReactNativeWebView) {
      window.ReactNativeWebView.postMessage(JSON.stringify(payload));
    }
  }

  if (typeof L === 'undefined') {
    mapEl.innerHTML = '<div class="boot-err">Peta gagal dimuat.<br />Periksa koneksi internet lalu muat ulang.</div>';
    return;
  }

  function escapeHtml(value) {
    return String(value === null || value === undefined ? '' : value).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  function zoomForDelta(delta) {
    var safe = Math.max(Number(delta) || 0.025, 0.0008);
    return Math.max(2, Math.min(17, Math.round(Math.log(360 / safe) / Math.LN2) - 1));
  }

  var map = L.map('map', {
    zoomControl: false,
    attributionControl: false,
    minZoom: 2,
    maxZoom: 19,
  }).setView([INIT.latitude, INIT.longitude], zoomForDelta(INIT.longitudeDelta));

  L.tileLayer(TILE_URL, { minZoom: 2, maxZoom: 19 }).addTo(map);

  var participantMarkers = {};
  var venueMarkers = [];
  var lines = L.layerGroup().addTo(map);
  var pickerMode = false;
  var venueSignature = null;

  function personIcon(person) {
    var html =
      '<div class="pin-wrap">' +
      '<div class="pin person" style="background:' + escapeHtml(person.color) + '">' +
      '<span style="color:' + escapeHtml(person.textColor) + '">' + escapeHtml(person.initials) + '</span>' +
      '</div>' +
      '<div class="tag name">' + escapeHtml(person.label) + '</div>' +
      '</div>';
    return L.divIcon({ html: html, className: 'tikum-icon', iconSize: [72, 58], iconAnchor: [36, 17] });
  }

  function venueIcon(venue) {
    var html =
      '<div class="pin-wrap">' +
      '<div class="pin venue' + (venue.highlighted ? ' hi' : '') + '">' +
      '<span>' + escapeHtml(venue.rank) + '</span>' +
      '</div>' +
      '<div class="tag">' + escapeHtml(venue.score) + '%</div>' +
      '</div>';
    return L.divIcon({ html: html, className: 'tikum-icon', iconSize: [72, 58], iconAnchor: [36, 17] });
  }

  function clearVenues() {
    for (var i = 0; i < venueMarkers.length; i += 1) {
      map.removeLayer(venueMarkers[i]);
    }
    venueMarkers = [];
    lines.clearLayers();
  }

  function allPoints() {
    var points = [];
    for (var id in participantMarkers) {
      if (Object.prototype.hasOwnProperty.call(participantMarkers, id)) {
        var ll = participantMarkers[id].getLatLng();
        points.push([ll.lat, ll.lng]);
      }
    }
    for (var i = 0; i < venueMarkers.length; i += 1) {
      var vl = venueMarkers[i].getLatLng();
      points.push([vl.lat, vl.lng]);
    }
    return points;
  }

  window.tikum = {
    update: function (data) {
      pickerMode = !!data.pickerMode;

      var keep = {};
      var people = data.participants || [];
      for (var i = 0; i < people.length; i += 1) {
        var person = people[i];
        keep[person.id] = true;
        var marker = participantMarkers[person.id];
        if (marker) {
          marker.setLatLng([person.lat, person.lng]);
          marker.setIcon(personIcon(person));
        } else {
          participantMarkers[person.id] = L.marker([person.lat, person.lng], {
            icon: personIcon(person),
            interactive: false,
            keyboard: false,
          }).addTo(map);
        }
      }
      for (var existing in participantMarkers) {
        if (
          Object.prototype.hasOwnProperty.call(participantMarkers, existing) &&
          !Object.prototype.hasOwnProperty.call(keep, existing)
        ) {
          map.removeLayer(participantMarkers[existing]);
          delete participantMarkers[existing];
        }
      }

      var venues = data.venues || [];
      var signature = '';
      var highlighted = null;
      for (var s = 0; s < venues.length; s += 1) {
        signature +=
          venues[s].id + ':' + venues[s].lat + ':' + venues[s].lng + ':' +
          venues[s].rank + ':' + venues[s].score + ':' +
          (venues[s].highlighted ? 1 : 0) + '|';
        if (venues[s].highlighted) highlighted = venues[s];
      }

      // Rebuilding markers every tick would flicker, so only redraw markers
      // when the venue set or the highlighted venue actually changed. The
      // connecting lines are cheap and follow participant movement.
      if (signature !== venueSignature) {
        venueSignature = signature;
        clearVenues();

        for (var v = 0; v < venues.length; v += 1) {
          var venue = venues[v];
          var venueMarker = L.marker([venue.lat, venue.lng], {
            icon: venueIcon(venue),
            keyboard: false,
            zIndexOffset: venue.highlighted ? 500 : 100,
          }).addTo(map);
          venueMarker.on('click', (function (id) {
            return function () {
              post({ type: 'venue', id: id });
            };
          })(venue.id));
          venueMarkers.push(venueMarker);
        }
      } else {
        lines.clearLayers();
      }

      if (highlighted) {
        for (var pid in participantMarkers) {
          if (Object.prototype.hasOwnProperty.call(participantMarkers, pid)) {
            var from = participantMarkers[pid].getLatLng();
            L.polyline(
              [[from.lat, from.lng], [highlighted.lat, highlighted.lng]],
              {
                color: ACCENT,
                weight: 1.5,
                opacity: 0.55,
                dashArray: '5 6',
                interactive: false,
              }
            ).addTo(lines);
          }
        }
      }

      map.invalidateSize(false);
    },

    fit: function () {
      var points = allPoints();
      if (points.length === 0) return;
      if (points.length === 1) {
        map.setView(points[0], 16, { animate: true });
        return;
      }
      map.fitBounds(L.latLngBounds(points), {
        padding: [56, 56],
        maxZoom: 16,
        animate: true,
      });
    },

    focus: function (lat, lng, delta) {
      map.setView([lat, lng], zoomForDelta(delta), { animate: true });
    },
  };

  map.on('moveend', function () {
    if (!pickerMode) return;
    var center = map.getCenter();
    post({ type: 'map', lat: center.lat, lng: center.lng });
  });

  map.whenReady(function () {
    setTimeout(function () {
      map.invalidateSize(false);
      post({ type: 'ready' });
    }, 60);
  });
})();
</script>
</body>
</html>`;
}

export function OsmMapView({
  participants,
  venues = [],
  highlightedVenueId = null,
  pickerMode = false,
  pickerCenter = null,
  onPickerCenterChange,
  onVenuePress,
  palette,
  mode,
}: OsmMapViewProps) {
  const webRef = useRef<MapWebViewHandle | null>(null);
  const previousPickerModeRef = useRef(false);
  const [status, setStatus] = useState<MapStatus>('loading');

  const readyParticipants = useMemo(
    () => participants.filter(hasLocation),
    [participants],
  );

  const [initialViewport] = useState<MapViewport>(() => {
    const first = readyParticipants[0];
    if (first) {
      return {
        latitude: first.lat,
        longitude: first.lng,
        latitudeDelta: 0.025,
        longitudeDelta: 0.025,
      };
    }
    return defaultMapRegion();
  });

  const html = useMemo(
    () => buildLeafletHtml(initialViewport, palette, mode),
    [initialViewport, palette, mode],
  );

  const payload = useMemo(
    () => ({
      pickerMode,
      participants: readyParticipants.map((participant) => ({
        id: participant.id,
        lat: participant.lat,
        lng: participant.lng,
        initials: initialsOf(participant.display_name),
        label: participant.display_name.split(/\s+/)[0] ?? participant.display_name,
        color: participant.avatar_color,
        textColor: contrastText(participant.avatar_color),
      })),
      venues: pickerMode
        ? []
        : venues.map((venue, index) => ({
            id: venue.id,
            lat: venue.lat,
            lng: venue.lng,
            rank: venue.rank > 0 ? venue.rank : index + 1,
            score: Math.round(venue.fairness_score),
            highlighted: venue.id === highlightedVenueId,
          })),
    }),
    [pickerMode, readyParticipants, venues, highlightedVenueId],
  );

  // Serialising keeps the injected payload stable when a parent re-render
  // produces a new array with identical contents.
  const payloadJson = useMemo(() => JSON.stringify(payload), [payload]);

  const runInMap = useCallback((script: string) => {
    webRef.current?.injectJavaScript(`(function(){${script}})();true;`);
  }, []);

  const fitSignature = useMemo(
    () =>
      [
        readyParticipants.map((participant) => participant.id).join(','),
        venues.map((venue) => venue.id).join(','),
      ].join('|'),
    [readyParticipants, venues],
  );

  useEffect(() => {
    if (status !== 'loading') return;

    const timer = setTimeout(() => {
      setStatus((current) => (current === 'loading' ? 'error' : current));
    }, READY_TIMEOUT_MS);

    return () => clearTimeout(timer);
  }, [status]);

  useEffect(() => {
    if (status !== 'ready') return;
    runInMap(`window.tikum&&window.tikum.update(${payloadJson});`);
  }, [status, payloadJson, runInMap]);

  // Only re-frame the map when the set of pins changes, never on GPS jitter.
  useEffect(() => {
    if (status !== 'ready' || pickerMode) return;

    const hasPoints = readyParticipants.length > 0 || venues.length > 0;
    if (!hasPoints) return;

    const timer = setTimeout(() => {
      runInMap('window.tikum&&window.tikum.fit();');
    }, 320);

    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, pickerMode, fitSignature, runInMap]);

  // Seed the picker on the known location the moment the mode opens. Later
  // center updates flow out through `onPickerCenterChange`, so this must not
  // re-centre on those updates.
  useEffect(() => {
    const justOpened = pickerMode && !previousPickerModeRef.current;
    previousPickerModeRef.current = pickerMode;

    if (status !== 'ready' || !justOpened) return;

    const seed =
      pickerCenter ??
      (readyParticipants[0]
        ? { lat: readyParticipants[0].lat, lng: readyParticipants[0].lng }
        : null);

    if (!seed) return;

    runInMap(`window.tikum&&window.tikum.focus(${seed.lat},${seed.lng},0.025);`);
  }, [status, pickerMode, pickerCenter, readyParticipants, runInMap]);

  const handleMessage = useCallback(
    (event: WebViewMessageEvent) => {
      let parsed: unknown;
      try {
        parsed = JSON.parse(event.nativeEvent.data);
      } catch {
        return;
      }

      if (typeof parsed !== 'object' || parsed === null) return;

      const message = parsed as {
        type?: string;
        lat?: number;
        lng?: number;
        id?: string;
      };

      if (message.type === 'ready') {
        setStatus('ready');
        return;
      }

      if (
        message.type === 'map' &&
        typeof message.lat === 'number' &&
        typeof message.lng === 'number'
      ) {
        if (pickerMode) {
          onPickerCenterChange?.({ lat: message.lat, lng: message.lng });
        }
        return;
      }

      if (message.type === 'venue' && typeof message.id === 'string') {
        onVenuePress?.(message.id);
      }
    },
    [onPickerCenterChange, onVenuePress, pickerMode],
  );

  return (
    <View
      style={{ backgroundColor: palette.mapBg }}
      className="flex-1 overflow-hidden"
    >
      <WebView
        ref={webRef}
        style={StyleSheet.absoluteFill}
        source={{ html }}
        originWhitelist={['*']}
        javaScriptEnabled
        domStorageEnabled
        scrollEnabled={false}
        overScrollMode="never"
        setSupportMultipleWindows={false}
        androidLayerType="hardware"
        onMessage={handleMessage}
        onLoadStart={() => setStatus('loading')}
        onError={() => setStatus('error')}
        onShouldStartLoadWithRequest={(request) =>
          request.url === 'about:blank' ||
          request.url.startsWith('data:') ||
          request.url.startsWith('https://') ||
          request.url.startsWith('http://')
        }
      />

      {!pickerMode && status === 'loading' ? (
        <View
          pointerEvents="none"
          className="absolute inset-0 items-center justify-center"
        >
          <View
            style={{
              backgroundColor: palette.overlay,
              borderColor: palette.line,
            }}
            className="rounded-md border px-3 py-1.5"
          >
            <Text style={{ color: palette.muted }} className="text-[11px]">
              Memuat peta...
            </Text>
          </View>
        </View>
      ) : null}

      {status === 'error' ? (
        <View className="absolute inset-0 items-center justify-center px-8">
          <View
            style={{
              backgroundColor: palette.surface,
              borderColor: palette.line,
            }}
            className="rounded-xl border px-4 py-3"
          >
            <Text
              style={{ color: palette.ink }}
              className="text-center text-xs font-semibold"
            >
              Peta gagal dimuat
            </Text>
            <Text
              style={{ color: palette.muted }}
              className="mt-1 text-center text-[11px] leading-4"
            >
              Periksa koneksi internet, lalu buka ulang layar ini.
            </Text>
          </View>
        </View>
      ) : null}

      {pickerMode ? (
        <View
          pointerEvents="none"
          className="absolute inset-0 items-center justify-center"
        >
          <View className="items-center">
            <View
              className="h-12 w-12 items-center justify-center rounded-full border"
              style={{
                borderColor: palette.accent,
                backgroundColor: palette.overlay,
                shadowColor: palette.accent,
                shadowOpacity: 0.3,
                shadowRadius: 6,
                shadowOffset: { width: 0, height: 0 },
                elevation: 4,
              }}
            >
              <View
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: palette.accent }}
              />
            </View>
            <View
              style={{
                backgroundColor: palette.overlay,
                borderColor: palette.line,
              }}
              className="mt-3 rounded-md border px-2.5 py-1"
            >
              <Text style={{ color: palette.ink }} className="text-[11px]">
                Geser peta untuk atur pin
              </Text>
            </View>
          </View>
        </View>
      ) : null}

      <View
        pointerEvents="none"
        style={{ backgroundColor: palette.overlay }}
        className="absolute bottom-2 left-2 rounded px-1.5 py-0.5"
      >
        <Text style={{ color: palette.faint }} className="text-[9px]">
          © OpenStreetMap
        </Text>
      </View>
    </View>
  );
}
