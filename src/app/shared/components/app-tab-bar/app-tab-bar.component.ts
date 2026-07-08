import { NgFor } from '@angular/common';
import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { IonIcon, IonTabBar, IonTabButton } from '@ionic/angular/standalone';

interface TabDef {
  path: string;
  icon: string;
  label: string;
}

/**
 * Barra de navegacion inferior de la app de socios.
 *
 * Se monta como `<ion-footer><app-tab-bar/></ion-footer>`; el host usa
 * `display: contents` para que el <ion-tab-bar> quede como hijo directo del
 * footer y Ionic calcule bien el offset del contenido.
 */
@Component({
  selector: 'app-tab-bar',
  templateUrl: './app-tab-bar.component.html',
  styleUrls: ['./app-tab-bar.component.scss'],
  imports: [NgFor, RouterLink, RouterLinkActive, IonIcon, IonTabBar, IonTabButton],
})
export class AppTabBarComponent {
  readonly tabs: TabDef[] = [
    { path: '/home', icon: 'home-outline', label: 'Inicio' },
    { path: '/requests', icon: 'notifications-outline', label: 'Solicitudes' },
    { path: '/availability', icon: 'flash-outline', label: 'Disponible' },
    { path: '/documents', icon: 'document-text-outline', label: 'Documentos' },
    { path: '/profile', icon: 'person-outline', label: 'Perfil' },
  ];
}
