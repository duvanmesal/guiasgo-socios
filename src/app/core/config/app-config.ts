import { InjectionToken, Provider } from '@angular/core';

import { environment } from '../../../environments/environment';

export interface AppConfig {
  production: boolean;
  apiBaseUrl: string;
}

export const APP_CONFIG = new InjectionToken<AppConfig>('APP_CONFIG');
export const API_BASE_URL = new InjectionToken<string>('API_BASE_URL');

export function provideAppConfig(): Provider[] {
  return [
    { provide: APP_CONFIG, useValue: environment },
    { provide: API_BASE_URL, useValue: environment.apiBaseUrl },
  ];
}
