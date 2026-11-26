import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-discuss',
  templateUrl: './discuss.html',
  styleUrl: './discuss.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DiscussComponent {}
