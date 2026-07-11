import { Injectable } from '@angular/core';
import { Subject } from 'rxjs';
import { io, Socket } from 'socket.io-client';

import { environment } from '../../../environments/environment';
import { ServiceMessage, ServiceRequest } from '../models/domain.models';

/**
 * Cliente de tiempo real (socket.io). Mantiene una unica conexion autenticada
 * con el JWT de la sesion y expone los eventos del matching broadcast:
 * - offered$: una nueva solicitud broadcast para este guia.
 * - taken$: una solicitud que otro guia ya tomo.
 * - serviceUpdated$: cambio de estado de un servicio que estoy siguiendo.
 *
 * El polling de las paginas sigue actuando como respaldo si el socket cae.
 */
@Injectable({ providedIn: 'root' })
export class RealtimeService {
  private socket: Socket | null = null;

  private readonly offeredSubject = new Subject<ServiceRequest>();
  private readonly takenSubject = new Subject<{ serviceId: string }>();
  private readonly serviceUpdatedSubject = new Subject<ServiceRequest>();
  private readonly messageSubject = new Subject<ServiceMessage>();
  private readonly notificationSubject = new Subject<unknown>();

  readonly offered$ = this.offeredSubject.asObservable();
  readonly taken$ = this.takenSubject.asObservable();
  readonly serviceUpdated$ = this.serviceUpdatedSubject.asObservable();
  /** Mensajes rapidos del servicio activo. */
  readonly message$ = this.messageSubject.asObservable();
  /** Notificaciones in-app (badge del centro de notificaciones). */
  readonly notification$ = this.notificationSubject.asObservable();

  connect(token: string): void {
    if (!token) {
      return;
    }

    // Reabrir con un token nuevo (ej. tras refresh) reemplaza la conexion previa.
    this.disconnect();

    const url = environment.apiBaseUrl.replace(/\/api\/?$/, '');
    this.socket = io(url, {
      transports: ['websocket'],
      auth: { token },
    });

    this.socket.on('service:offered', (payload: ServiceRequest) =>
      this.offeredSubject.next(payload),
    );
    this.socket.on('service:taken', (payload: { serviceId: string }) =>
      this.takenSubject.next(payload),
    );
    this.socket.on('service:updated', (payload: ServiceRequest) =>
      this.serviceUpdatedSubject.next(payload),
    );
    this.socket.on('service:message', (payload: ServiceMessage) =>
      this.messageSubject.next(payload),
    );
    this.socket.on('notification:new', (payload: unknown) =>
      this.notificationSubject.next(payload),
    );
  }

  joinService(serviceId: string): void {
    this.socket?.emit('service:join', serviceId);
  }

  leaveService(serviceId: string): void {
    this.socket?.emit('service:leave', serviceId);
  }

  disconnect(): void {
    if (this.socket) {
      this.socket.removeAllListeners();
      this.socket.disconnect();
      this.socket = null;
    }
  }

  get connected(): boolean {
    return this.socket?.connected ?? false;
  }
}
