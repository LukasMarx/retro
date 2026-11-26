import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-checkin',
  templateUrl: './checkin.html',
  styleUrl: './checkin.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CheckInComponent {}
