import { Component, NgZone, OnDestroy, inject } from '@angular/core';
import { RefresherCustomEvent, ToastController, NavController, Platform } from '@ionic/angular';
import { Subscription } from 'rxjs';
import { BLE } from '@awesome-cordova-plugins/ble/ngx';
import { BleSessionService, BlePeripheral } from '../services/ble-session.service';

@Component({
  selector: 'app-home',
  templateUrl: 'home.page.html',
  styleUrls: ['home.page.scss'],
  standalone: false,
})
export class HomePage implements OnDestroy {
  private readonly ble = inject(BLE);
  private readonly toastController = inject(ToastController);
  private readonly navCtrl = inject(NavController);
  private readonly platform = inject(Platform);
  private readonly ngZone = inject(NgZone);
  private readonly session = inject(BleSessionService);

  devices: BlePeripheral[] = [];
  statusMessage = '';
  isScanning = false;

  private scanSub?: Subscription;
  private timeoutHandle?: ReturnType<typeof setTimeout>;

  ionViewDidEnter(): void {
    this.scan();
  }

  ionViewWillLeave(): void {
    this.stopScan();
  }

  ngOnDestroy(): void {
    this.stopScan();
  }

  async scan(): Promise<void> {
    if (this.isScanning) {
      return;
    }

    await this.platform.ready();

    const isNative = this.platform.is('hybrid') || this.platform.is('cordova');
    if (!isNative) {
      this.setStatus('BLE scanning is available on a native build.');
      return;
    }

    this.devices = [];
    this.isScanning = true;
    this.setStatus('Scanning for Bluetooth LE devices…');

    this.scanSub = this.ble.scan([], 5).subscribe({
      next: (device: BlePeripheral) => this.onDeviceDiscovered(device),
      error: (error: unknown) => this.handleScanError(error),
      complete: () => this.finishScan('Scan complete'),
    });

    this.timeoutHandle = setTimeout(() => this.finishScan('Scan complete'), 5200);
  }

  refresh(event: RefresherCustomEvent): void {
    this.scan()
      .catch(() => undefined)
      .finally(() => event.target.complete());
  }

  deviceSelected(device: BlePeripheral): void {
    this.session.setDevice(device);
    this.navCtrl.navigateForward(['/detail', device.id]);
  }

  openPads(): void {
    this.navCtrl.navigateForward(['/pads']);
  }

  private onDeviceDiscovered(device: BlePeripheral): void {
    this.ngZone.run(() => {
      const index = this.devices.findIndex((item) => item.id === device.id);
      if (index >= 0) {
        this.devices.splice(index, 1, device);
      } else {
        this.devices.push(device);
      }
    });
  }

  private handleScanError(error: unknown): void {
    console.error('BLE scan error', error);
    this.finishScan('Scan error');
    this.presentToast('Error scanning for Bluetooth LE devices');
  }

  private finishScan(message: string): void {
    this.stopScan(false);
    this.setStatus(message);
  }

  private stopScan(updateStatus = true): void {
    this.scanSub?.unsubscribe();
    this.scanSub = undefined;

    if (this.timeoutHandle) {
      clearTimeout(this.timeoutHandle);
      this.timeoutHandle = undefined;
    }

    this.ble.stopScan().catch(() => undefined);

    if (updateStatus && this.isScanning) {
      this.setStatus('Scan cancelled');
    }

    this.isScanning = false;
  }

  private setStatus(message: string): void {
    this.ngZone.run(() => (this.statusMessage = message));
  }

  private async presentToast(message: string): Promise<void> {
    const toast = await this.toastController.create({
      message,
      duration: 4000,
      position: 'middle',
    });

    await toast.present();
  }
}
