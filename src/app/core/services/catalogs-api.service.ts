import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { API_BASE_URL } from '../config/app-config';

export interface CatalogCity {
  id: string;
  name: string;
  slug: string;
}

export interface CatalogLanguage {
  id: string;
  name: string;
  code: string;
}

export interface CatalogSpecialty {
  id: string;
  name: string;
  description?: string;
}

/**
 * Catalogos oficiales de la API. El perfil de guia debe crearse con valores
 * que existan aqui (ciudad, idiomas, especialidades); por eso el formulario
 * de perfil ofrece opciones cerradas en lugar de texto libre.
 */
@Injectable({ providedIn: 'root' })
export class CatalogsApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  listCities(): Observable<CatalogCity[]> {
    return this.http.get<CatalogCity[]>(`${this.baseUrl}/catalogs/cities`);
  }

  listLanguages(): Observable<CatalogLanguage[]> {
    return this.http.get<CatalogLanguage[]>(`${this.baseUrl}/catalogs/languages`);
  }

  listSpecialties(): Observable<CatalogSpecialty[]> {
    return this.http.get<CatalogSpecialty[]>(`${this.baseUrl}/catalogs/specialties`);
  }
}
