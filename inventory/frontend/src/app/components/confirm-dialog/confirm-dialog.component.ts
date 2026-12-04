import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  template: `
    <div class="overlay" (click)="cancelled.emit()">
      <div class="dialog" role="alertdialog" aria-modal="true" aria-labelledby="dlg-title"
           (click)="$event.stopPropagation()" (keydown.escape)="cancelled.emit()">
        <h2 id="dlg-title">{{ title() }}</h2>
        <p>{{ message() }}</p>
        <div class="dialog-actions">
          <button type="button" class="btn" (click)="cancelled.emit()" [disabled]="busy()">Cancel</button>
          <button type="button" class="btn danger" (click)="confirmed.emit()" [disabled]="busy()" autofocus>
            {{ busy() ? 'Deleting…' : confirmLabel() }}
          </button>
        </div>
      </div>
    </div>
  `,
})
export class ConfirmDialogComponent {
  title = input.required<string>();
  message = input.required<string>();
  confirmLabel = input('Delete');
  busy = input(false);
  confirmed = output<void>();
  cancelled = output<void>();
}
