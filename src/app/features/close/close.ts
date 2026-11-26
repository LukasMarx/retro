import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-close',
  templateUrl: './close.html',
  styleUrl: './close.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CloseComponent {}
