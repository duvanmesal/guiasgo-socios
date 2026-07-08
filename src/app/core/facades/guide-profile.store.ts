import { computed, inject, Injectable, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { Observable, tap } from 'rxjs';

import { GuideProfile } from '../models/domain.models';
import { GuidesApiService, CreateGuideProfileInput, UpdateGuideProfileInput } from '../services/guides-api.service';

/**
 * Estado compartido del perfil de guia de la sesion actual.
 *
 * Todas las pantallas (inicio, disponibilidad, documentos, perfil) leen el
 * mismo perfil; este store lo cachea y distingue "aun no creaste tu perfil"
 * (404 de GET /guides/me) de un error real de red, para que cada pagina
 * pueda reaccionar sin repetir esa logica.
 */
@Injectable({ providedIn: 'root' })
export class GuideProfileStore {
  private readonly guidesApi = inject(GuidesApiService);

  private readonly profileSignal = signal<GuideProfile | null>(null);
  private readonly missingSignal = signal(false);

  readonly profile = this.profileSignal.asReadonly();
  /** true cuando la API confirmo que el usuario todavia no tiene perfil de guia. */
  readonly profileMissing = this.missingSignal.asReadonly();
  readonly isApproved = computed(
    () => this.profileSignal()?.verificationStatus === 'approved',
  );

  /** Recarga el perfil desde la API y actualiza el cache. */
  load(): Observable<GuideProfile> {
    return this.guidesApi.getMyProfile().pipe(
      tap({
        next: (profile) => {
          this.profileSignal.set(profile);
          this.missingSignal.set(false);
        },
        error: (error: unknown) => {
          if (error instanceof HttpErrorResponse && error.status === 404) {
            this.profileSignal.set(null);
            this.missingSignal.set(true);
          }
        },
      }),
    );
  }

  create(input: CreateGuideProfileInput): Observable<GuideProfile> {
    return this.guidesApi.createProfile(input).pipe(tap((profile) => this.setProfile(profile)));
  }

  update(input: UpdateGuideProfileInput): Observable<GuideProfile> {
    return this.guidesApi.updateMyProfile(input).pipe(tap((profile) => this.setProfile(profile)));
  }

  updateAvailability(isAvailable: boolean): Observable<GuideProfile> {
    return this.guidesApi.updateAvailability(isAvailable).pipe(tap((profile) => this.setProfile(profile)));
  }

  setProfile(profile: GuideProfile): void {
    this.profileSignal.set(profile);
    this.missingSignal.set(false);
  }

  reset(): void {
    this.profileSignal.set(null);
    this.missingSignal.set(false);
  }
}
