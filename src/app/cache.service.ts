import { Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class CacheService {
  private _users = new Map<number, any>();
  private _pages = new Map<number, any[]>();

  getUser(id: number): any | null {
    return this._users.get(id) || null;
  }

  setUser(id: number, user: any): void {
    if (user != null) this._users.set(id, user);
  }

  getPage(page: number): any[] | null {
    return this._pages.get(page) || null;
  }

  setPage(page: number, data: any[]): void {
    if (data != null) this._pages.set(page, data);
  }

  clear(): void {
    this._users.clear();
    this._pages.clear();
  }
}
