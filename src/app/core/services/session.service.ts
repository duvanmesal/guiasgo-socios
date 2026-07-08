import { computed, inject, Injectable, signal } from '@angular/core';

import { User, UserRole } from '../models/domain.models';
import { AppStorageService } from './app-storage.service';
import { RealtimeService } from './realtime.service';

export interface AuthSession {
  user: User;
  accessToken: string;
  refreshToken: string;
}

@Injectable({ providedIn: 'root' })
export class SessionService {
  // Clave propia de la app de socios para no chocar con la app turistica
  // si ambas corren en el mismo origen durante el desarrollo.
  private readonly storageKey = 'guiasgo-socios.auth.session';
  private readonly storage = inject(AppStorageService);
  private readonly realtime = inject(RealtimeService);
  private readonly sessionSignal = signal<AuthSession | null>(this.loadSession());

  constructor() {
    // Reconecta el socket si ya hay una sesion persistida al iniciar la app.
    const restored = this.sessionSignal();
    if (restored?.accessToken) {
      this.realtime.connect(restored.accessToken);
    }
  }

  readonly session = this.sessionSignal.asReadonly();
  readonly signedIn = computed(() => this.sessionSignal() !== null);

  activeRole(): UserRole {
    return this.sessionSignal()?.user.activeRole ?? 'guide';
  }

  isGuide(): boolean {
    const user = this.sessionSignal()?.user;

    if (!user) {
      return false;
    }

    return user.activeRole === 'guide' || (user.roles ?? []).includes('guide');
  }

  /** Personal de operaciones: puede revisar documentos y aprobar socios. */
  isStaff(): boolean {
    const user = this.sessionSignal()?.user;

    if (!user) {
      return false;
    }

    const roles = [user.activeRole, ...(user.roles ?? [])];

    return roles.includes('admin') || roles.includes('support');
  }

  currentUser(): User | null {
    return this.sessionSignal()?.user ?? null;
  }

  accessToken(): string | null {
    return this.sessionSignal()?.accessToken ?? null;
  }

  refreshToken(): string | null {
    return this.sessionSignal()?.refreshToken ?? null;
  }

  setSession(session: AuthSession): void {
    this.sessionSignal.set(session);
    this.storage.setJson(this.storageKey, session);
    this.realtime.connect(session.accessToken);
  }

  updateTokens(accessToken: string, refreshToken: string, user?: User): void {
    const current = this.sessionSignal();

    if (!current && !user) {
      return;
    }

    this.setSession({
      user: user ?? current!.user,
      accessToken,
      refreshToken,
    });
  }

  clear(): void {
    this.sessionSignal.set(null);
    this.storage.remove(this.storageKey);
    this.realtime.disconnect();
  }

  private loadSession(): AuthSession | null {
    return this.storage.getJson<AuthSession>(this.storageKey);
  }
}
