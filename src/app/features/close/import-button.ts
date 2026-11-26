import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-import-button',
  templateUrl: './import-button.html',
  styleUrl: './import-button.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ImportButtonComponent {}
