import { Component, NgZone, OnDestroy, OnInit, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import {
  AlertController,
  NavController,
  Platform,
  ToggleCustomEvent,
  RangeCustomEvent,
} from '@ionic/angular';
import { Subscription } from 'rxjs';
import { BLE } from '@awesome-cordova-plugins/ble/ngx';
import { BleSessionService, BlePeripheral } from '../services/ble-session.service';

const MICROBIT_SERVICE = 'e95d93af-251d-470a-a062-fa1922dfa9a8';
const EVENT_CHARACTERISTIC = 'e95d5404-251d-470a-a062-fa1922dfa9a8';

@Component({
  selector: 'app-detail',
  templateUrl: './detail.page.html',
  styleUrls: ['./detail.page.scss'],
  standalone: false,
})
export class DetailPage implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly navCtrl = inject(NavController);
  private readonly alertController = inject(AlertController);
  private readonly ble = inject(BLE);
  private readonly session = inject(BleSessionService);
  private readonly platform = inject(Platform);
  private readonly ngZone = inject(NgZone);

  device?: BlePeripheral;
  peripheral?: BlePeripheral;
  statusMessage = '';
  power = false;
  soundEnabled = false;
  brightness = 50;

  private connectionSub?: Subscription;
  deviceId?: string;
  private isManualDisconnect = false;

  async ngOnInit(): Promise<void> {
    await this.platform.ready();

    const stored = this.session.consumeDevice();
    const navState = this.router.getCurrentNavigation()?.extras.state as { device?: BlePeripheral } | undefined;
    const stateDevice = navState?.device;
    const routeId = this.route.snapshot.paramMap.get('id') ?? undefined;

    this.device = stored ?? stateDevice;
    this.deviceId = this.device?.id ?? routeId;

    if (!this.deviceId) {
      await this.presentAlert('Missing device', 'No device details available. Please return to the scanner and select a device.');
      this.navCtrl.navigateBack(['/home']);
      return;
    }

    const label = this.device?.name ?? this.deviceId;
    this.setStatus(`Connecting to ${label}`);

    this.connectionSub = this.ble
      .connect(this.deviceId)
      .subscribe({
        next: (peripheral: BlePeripheral) => this.onConnected(peripheral),
        error: () => this.onDisconnected(true),
      });
  }

  ionViewWillLeave(): void {
    this.disconnect();
  }

  ngOnDestroy(): void {
    this.disconnect();
  }

  togglePower(event: ToggleCustomEvent): void {
    const enabled = event.detail.checked ?? false;
    this.power = enabled;
    const payload = new Uint8Array([enabled ? 1 : 0]);
    this.sendCommand(payload.buffer, `Power ${enabled ? 'enabled' : 'disabled'}`);
  }

  toggleSound(event: ToggleCustomEvent): void {
    const enabled = event.detail.checked ?? false;
    this.soundEnabled = enabled;
    const payload = new Uint8Array([enabled ? 1 : 0]);
    this.sendCommand(payload.buffer, `Sound ${enabled ? 'enabled' : 'disabled'}`);
  }

  applyBrightness(event: RangeCustomEvent): void {
    const value = event.detail.value;
    const numeric = typeof value === 'number' ? value : parseInt(`${value}`, 10);
    this.brightness = Number.isFinite(numeric) ? Math.max(0, Math.min(100, numeric)) : this.brightness;

    const payload = new Uint8Array([this.brightness]);
    this.sendCommand(payload.buffer, `Set brightness to ${payload[0]}`);
  }

  sendDirection(code: number): void {
    const payload = new Uint8Array([0x50, 0x04, code, 0x00]);
    this.sendCommand(payload.buffer, 'Sent direction command');
  }

  stop(): void {
    const payload = new Uint8Array([0x50, 0x04, 0x02, 0x00]);
    this.sendCommand(payload.buffer, 'Stop command sent');
  }

  private onConnected(peripheral: BlePeripheral): void {
    this.peripheral = peripheral;
    this.setStatus(`Connected to ${peripheral.name ?? peripheral.id}`);

    this.ble
      .read(peripheral.id, MICROBIT_SERVICE, EVENT_CHARACTERISTIC)
      .then((buffer: ArrayBuffer) => {
        const value = new Uint8Array(buffer)[0] ?? 0;
        this.ngZone.run(() => {
          this.power = value !== 0;
        });
      })
      .catch(() => undefined);
  }

  private async disconnect(): Promise<void> {
    if (!this.deviceId || this.isManualDisconnect) {
      return;
    }

    this.isManualDisconnect = true;
    this.connectionSub?.unsubscribe();
    this.connectionSub = undefined;

    try {
      await this.ble.disconnect(this.deviceId);
    } catch (error) {
      console.warn('BLE disconnect error', error);
    } finally {
      this.peripheral = undefined;
      this.setStatus('Disconnected');
    }
  }

  private onDisconnected(unexpected: boolean): void {
    if (this.isManualDisconnect && !unexpected) {
      return;
    }

    this.connectionSub?.unsubscribe();
    this.connectionSub = undefined;
    this.peripheral = undefined;

    this.setStatus('Disconnected from peripheral');

    if (unexpected) {
      this.presentAlert('Disconnected', 'The peripheral unexpectedly disconnected.');
      this.navCtrl.navigateBack(['/home']);
    }
  }

  private sendCommand(buffer: ArrayBuffer, successMessage: string): void {
    if (!this.peripheral) {
      this.presentAlert('Not connected', 'No peripheral connection established.');
      return;
    }

    this.ble
      .write(this.peripheral.id, MICROBIT_SERVICE, EVENT_CHARACTERISTIC, buffer)
      .then(() => this.setStatus(successMessage))
      .catch((error: unknown) => {
        const description = typeof error === 'object' ? JSON.stringify(error) : String(error);
        this.presentAlert('Write failed', description);
      });
  }

  private setStatus(message: string): void {
    this.ngZone.run(() => {
      this.statusMessage = message;
    });
  }

  private async presentAlert(title: string, message: string): Promise<void> {
    const alert = await this.alertController.create({
      header: title,
      message,
      buttons: ['OK'],
    });

    await alert.present();
  }
}
