import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule } from '@ionic/angular';

import { PadsPageRoutingModule } from './pads-routing.module';
import { PadsPage } from './pads.page';

@NgModule({
  declarations: [PadsPage],
  imports: [CommonModule, IonicModule, PadsPageRoutingModule],
})
export class PadsPageModule {}
