import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class LoadingService {
  private _loading = new BehaviorSubject<boolean>(false);
  loading$ = this._loading.asObservable();
  private _pending = 0;
  private _shownAt: number | null = null;
  private _hideTimeout: any = null;
  private _minDuration = 500; // minimum show time in ms

  show(): void {
    this._pending++;
    if (this._pending > 0) {
      // if we were scheduling a hide, cancel it because another request showed
      if (this._hideTimeout) {
        clearTimeout(this._hideTimeout);
        this._hideTimeout = null;
      }
      if (this._pending === 1) {
        this._shownAt = Date.now();
        this._loading.next(true);
      }
    }
  }

  hide(): void {
    this._pending = Math.max(0, this._pending - 1);
    if (this._pending === 0) {
      const shownAt = this._shownAt || 0;
      const elapsed = Date.now() - shownAt;
      const remaining = Math.max(0, this._minDuration - elapsed);
      if (remaining === 0) {
        this._loading.next(false);
        this._shownAt = null;
      } else {
        // ensure loader stays visible for at least _minDuration
        this._hideTimeout = setTimeout(() => {
          this._loading.next(false);
          this._hideTimeout = null;
          this._shownAt = null;
        }, remaining);
      }
    }
  }
}
