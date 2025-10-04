import { Injectable } from '@angular/core';

export interface BlePeripheral {
  id: string;
  name?: string;
  rssi?: number;
  advertising?: unknown;
  [key: string]: unknown;
}

@Injectable({ providedIn: 'root' })
export class BleSessionService {
  private device?: BlePeripheral;

  setDevice(peripheral: BlePeripheral): void {
    this.device = peripheral;
  }

  consumeDevice(): BlePeripheral | undefined {
    const current = this.device;
    this.device = undefined;
    return current;
  }
}
