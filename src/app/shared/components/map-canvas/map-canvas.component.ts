import {
  AfterViewInit,
  Component,
  ElementRef,
  EventEmitter,
  inject,
  Input,
  NgZone,
  OnChanges,
  OnDestroy,
  Output,
  SimpleChanges,
  ViewChild,
} from '@angular/core';
import maplibregl, { LngLatBoundsLike, Map as MapLibreMap, Marker } from 'maplibre-gl';
import type { FeatureCollection } from 'geojson';

export interface MapLatLng {
  lat: number;
  lng: number;
}

export interface MapMarker extends MapLatLng {
  /** guide = punto estatico; active = el socio en vivo (marcador con pulso). */
  kind: 'guide' | 'active';
}

/** Parada numerada de una ruta de experiencia. */
export interface MapStop extends MapLatLng {
  label: string;
  /** Parada actual del recorrido (se resalta). */
  current?: boolean;
}

/**
 * Envoltura reutilizable de MapLibre GL para el mapa operativo del socio:
 * dibuja su posicion en vivo, el punto de encuentro y la ruta estimada,
 * ajustando el encuadre al contenido. Mismo patron que la app de turistas.
 *
 * Estilo vectorial sin API key (OpenFreeMap positron, look claro tipo Uber).
 */
@Component({
  selector: 'app-map-canvas',
  standalone: true,
  templateUrl: './map-canvas.component.html',
  styleUrls: ['./map-canvas.component.scss'],
})
export class MapCanvasComponent implements AfterViewInit, OnChanges, OnDestroy {
  @ViewChild('host', { static: true }) host!: ElementRef<HTMLDivElement>;

  @Input() center: MapLatLng | null = null;
  @Input() zoom = 15;
  @Input() markers: MapMarker[] = [];
  @Input() stops: MapStop[] = [];
  @Input() route: MapLatLng[] | null = null;
  @Input() meetingPoint: MapLatLng | null = null;
  @Input() autoFit = false;
  @Input() styleUrl = 'https://tiles.openfreemap.org/styles/positron';

  @Output() ready = new EventEmitter<void>();

  private readonly zone = inject(NgZone);
  private map?: MapLibreMap;
  private loaded = false;
  private meetingMarker?: Marker;
  private activeMarker?: Marker;
  private stopMarkers: Marker[] = [];
  private resizeObserver?: ResizeObserver;
  private readonly fallbackCenter: MapLatLng = { lat: 10.4237, lng: -75.5505 };

  ngAfterViewInit(): void {
    const start = this.center ?? this.fallbackCenter;

    this.map = new maplibregl.Map({
      container: this.host.nativeElement,
      style: this.styleUrl,
      center: [start.lng, start.lat],
      zoom: this.zoom,
      attributionControl: false,
    });

    this.map.on('load', () => {
      this.loaded = true;
      this.initLayers();
      this.syncAll();
      this.zone.run(() => this.ready.emit());
    });

    // Ionic monta el contenedor con tamaño diferido; observamos para hacer resize.
    this.resizeObserver = new ResizeObserver(() => this.map?.resize());
    this.resizeObserver.observe(this.host.nativeElement);
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (!this.loaded) {
      return;
    }

    if (changes['markers']) {
      this.syncMarkers();
    }
    if (changes['stops']) {
      this.syncStops();
    }
    if (changes['route']) {
      this.syncRoute();
    }
    if (changes['meetingPoint']) {
      this.syncMeetingPoint();
    }
    if (
      this.autoFit &&
      (changes['route'] || changes['markers'] || changes['stops'] || changes['meetingPoint'])
    ) {
      this.fitToContent();
    }
  }

  ngOnDestroy(): void {
    this.resizeObserver?.disconnect();
    this.meetingMarker?.remove();
    this.activeMarker?.remove();
    this.stopMarkers.forEach((marker) => marker.remove());
    this.map?.remove();
    this.map = undefined;
  }

  resize(): void {
    this.map?.resize();
  }

  private initLayers(): void {
    if (!this.map) {
      return;
    }

    this.map.addSource('guides', {
      type: 'geojson',
      data: this.emptyCollection(),
    });
    this.map.addLayer({
      id: 'guides-halo',
      type: 'circle',
      source: 'guides',
      paint: {
        'circle-radius': 10,
        'circle-color': '#09090B',
        'circle-opacity': 0.12,
      },
    });
    this.map.addLayer({
      id: 'guides-dot',
      type: 'circle',
      source: 'guides',
      paint: {
        'circle-radius': 5,
        'circle-color': '#09090B',
        'circle-stroke-width': 2,
        'circle-stroke-color': '#FFFFFF',
      },
    });

    this.map.addSource('route', {
      type: 'geojson',
      data: this.emptyCollection(),
    });
    this.map.addLayer({
      id: 'route-line',
      type: 'line',
      source: 'route',
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: {
        'line-color': '#09090B',
        'line-width': 4,
        'line-opacity': 0.85,
      },
    });
  }

  private syncAll(): void {
    this.syncMarkers();
    this.syncStops();
    this.syncRoute();
    this.syncMeetingPoint();
    if (this.autoFit) {
      this.fitToContent();
    }
  }

  /** Paradas numeradas de la ruta: marcadores DOM recreados en cada cambio. */
  private syncStops(): void {
    this.stopMarkers.forEach((marker) => marker.remove());
    this.stopMarkers = [];

    if (!this.map) {
      return;
    }

    this.stopMarkers = this.stops.map((stop) => {
      const element = document.createElement('div');
      element.className = stop.current ? 'stop-pin stop-pin--current' : 'stop-pin';
      element.textContent = stop.label;

      return new maplibregl.Marker({ element, anchor: 'center' })
        .setLngLat([stop.lng, stop.lat])
        .addTo(this.map as MapLibreMap);
    });
  }

  private syncMarkers(): void {
    const source = this.map?.getSource('guides') as maplibregl.GeoJSONSource | undefined;
    if (!source) {
      return;
    }

    // El socio se dibuja como marcador DOM con pulso (en vivo);
    // cualquier otro punto queda en la capa de circulos.
    const staticMarkers = this.markers.filter((marker) => marker.kind !== 'active');
    const active = this.markers.find((marker) => marker.kind === 'active');

    source.setData({
      type: 'FeatureCollection',
      features: staticMarkers.map((marker) => ({
        type: 'Feature',
        properties: { kind: marker.kind },
        geometry: { type: 'Point', coordinates: [marker.lng, marker.lat] },
      })),
    });

    this.syncActiveMarker(active ?? null);
  }

  private syncActiveMarker(active: MapMarker | null): void {
    if (!this.map || !active) {
      this.activeMarker?.remove();
      this.activeMarker = undefined;
      return;
    }

    if (this.activeMarker) {
      this.activeMarker.setLngLat([active.lng, active.lat]);
      return;
    }

    const element = document.createElement('div');
    element.className = 'guide-live-pin';
    element.innerHTML = '<span class="guide-live-pin__ping"></span><span class="guide-live-pin__dot"></span>';

    this.activeMarker = new maplibregl.Marker({ element, anchor: 'center' })
      .setLngLat([active.lng, active.lat])
      .addTo(this.map);
  }

  private syncRoute(): void {
    const source = this.map?.getSource('route') as maplibregl.GeoJSONSource | undefined;
    if (!source) {
      return;
    }

    source.setData(
      this.route && this.route.length > 1
        ? {
            type: 'Feature',
            properties: {},
            geometry: {
              type: 'LineString',
              coordinates: this.route.map((point) => [point.lng, point.lat]),
            },
          }
        : this.emptyCollection(),
    );
  }

  private syncMeetingPoint(): void {
    this.meetingMarker?.remove();
    this.meetingMarker = undefined;

    if (!this.map || !this.meetingPoint) {
      return;
    }

    const element = document.createElement('div');
    element.className = 'meeting-pin';

    this.meetingMarker = new maplibregl.Marker({ element, anchor: 'bottom' })
      .setLngLat([this.meetingPoint.lng, this.meetingPoint.lat])
      .addTo(this.map);
  }

  private fitToContent(): void {
    if (!this.map) {
      return;
    }

    const points: MapLatLng[] = [
      ...(this.route ?? []),
      ...this.markers,
      ...this.stops,
      ...(this.meetingPoint ? [this.meetingPoint] : []),
    ];

    if (points.length < 1) {
      return;
    }

    if (points.length === 1) {
      this.map.flyTo({ center: [points[0].lng, points[0].lat], zoom: 15, duration: 600 });
      return;
    }

    const bounds = points.reduce(
      (acc, point) => acc.extend([point.lng, point.lat]),
      new maplibregl.LngLatBounds(
        [points[0].lng, points[0].lat],
        [points[0].lng, points[0].lat],
      ),
    ) as LngLatBoundsLike;

    this.map.fitBounds(bounds, { padding: 48, maxZoom: 16, duration: 600 });
  }

  private emptyCollection(): FeatureCollection {
    return { type: 'FeatureCollection', features: [] };
  }
}
