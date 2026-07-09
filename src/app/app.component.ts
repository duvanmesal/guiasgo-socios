import { Component } from '@angular/core';
import { IonApp, IonRouterOutlet } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  addOutline,
  alertCircle,
  arrowBack,
  arrowForwardOutline,
  calendarOutline,
  checkmark,
  checkmarkCircle,
  checkmarkCircleOutline,
  chevronForward,
  closeCircleOutline,
  cloudUploadOutline,
  compass,
  eyeOutline,
  documentTextOutline,
  ellipseOutline,
  flashOutline,
  homeOutline,
  hourglassOutline,
  linkOutline,
  logOutOutline,
  navigateOutline,
  notificationsOutline,
  openOutline,
  personOutline,
  refreshOutline,
  shieldCheckmarkOutline,
  timeOutline,
  walletOutline,
} from 'ionicons/icons';

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  imports: [IonApp, IonRouterOutlet],
})
export class AppComponent {
  constructor() {
    addIcons({
      addOutline,
      alertCircle,
      arrowBack,
      arrowForwardOutline,
      calendarOutline,
      checkmark,
      checkmarkCircle,
      checkmarkCircleOutline,
      chevronForward,
      closeCircleOutline,
      cloudUploadOutline,
      compass,
      eyeOutline,
      documentTextOutline,
      ellipseOutline,
      flashOutline,
      homeOutline,
      hourglassOutline,
      linkOutline,
      logOutOutline,
      navigateOutline,
      notificationsOutline,
      openOutline,
      personOutline,
      refreshOutline,
      shieldCheckmarkOutline,
      timeOutline,
      walletOutline,
    });
  }
}
