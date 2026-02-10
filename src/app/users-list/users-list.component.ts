import { Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { CacheService } from '../cache.service';
import { Observable, of } from 'rxjs';
import { map, catchError } from 'rxjs/operators';

@Component({
  selector: 'app-users-list',
  templateUrl: './users-list.component.html',
  styleUrls: ['./users-list.component.css']
})
export class UsersListComponent implements OnInit {

  users: Array<any> = [];
  currentPage = 1;
  itemsPerPage = 6; // default, will be updated from API
  totalPages = 1;

  private api = 'https://reqres.in/api/users?page=';

  constructor(private http: HttpClient, private cache: CacheService) { }

  ngOnInit() {
    this.loadPage(1);
  }

  loadPage(page: number) {
    // return cached page if available
    const cached = this.cache.getPage(page);
    if (cached) {
      this.users = cached;
      this.currentPage = page;
      this.itemsPerPage = cached.length > 0 ? (cached.length) : this.itemsPerPage;
      return;
    }
    this.http.get<any>(`${this.api}${page}`).subscribe(
      res => {
        this.users = res.data || [];
        this.currentPage = res.page || page;
        this.itemsPerPage = res.per_page || this.itemsPerPage;
        this.totalPages = res.total_pages || 1;
        // cache page and users
        if (this.users && this.users.length) {
          this.cache.setPage(this.currentPage, this.users);
          this.users.forEach(u => this.cache.setUser(u.id, u));
        }
      },
      err => {
        console.warn('API load failed, attempting local fallback', err && err.status);
        // if forbidden or missing API key, load local mock fallback
        if (err && (err.status === 403 || (err.error && err.error.error === 'missing_api_key'))) {
          this.loadFallback(page);
        } else {
          // generic fallback as well
          this.loadFallback(page);
        }
      }
    );
  }

  private loadFallback(page: number) {
    // load combined mock file and pick the object for the requested page
    const asset = `assets/mock-users-pages.json`;
    this.http.get<any[]>(asset).subscribe(
      pages => {
        const p = (pages || []).find(x => x.page === page) || (pages && pages[0]);
        if (!p) {
          this.users = [];
          this.totalPages = 1;
          return;
        }
        this.users = p.data || [];
        this.currentPage = p.page || page;
        this.itemsPerPage = p.per_page || this.itemsPerPage;
        this.totalPages = p.total_pages || 1;
      },
      err => {
        console.error('Failed to load local combined fallback', err);
        this.users = [];
        this.totalPages = 1;
      }
    );
  }

  /**
   * Get a single user row by id.
   * Returns an Observable that emits the user object or null if not found.
   */
  getRowById(id: number): Observable<any> {
    // Check cache first
    const cached = this.cache.getUser(id);
    if (cached) return of(cached);

    // Try remote single-user endpoint first
    const url = `https://reqres.in/api/users/${id}`;
    return this.http.get<any>(url).pipe(
      map(res => (res && res.data) ? res.data : null),
      catchError(() => {
        // On error, try local combined mock file and find the user
        return this.http.get<any[]>('assets/mock-users-pages.json').pipe(
          map(pages => {
            const p = (pages || []).find(x => x.data && x.data.some((u: any) => u.id === id));
            if (!p) return null;
            return p.data.find((u: any) => u.id === id) || null;
          }),
          catchError(() => of(null))
        );
      })
    ).pipe(map(u => {
      if (u) this.cache.setUser(id, u);
      return u;
    }));
  }

  get pages(): number[] {
    return Array.from({ length: this.totalPages }, (_, i) => i + 1);
  }

  goToPage(page: number) {
    if (page < 1) page = 1;
    if (page > this.totalPages) page = this.totalPages;
    if (page === this.currentPage) return;
    this.loadPage(page);
  }

  prev() {
    if (this.currentPage > 1) this.goToPage(this.currentPage - 1);
  }

  next() {
    if (this.currentPage < this.totalPages) this.goToPage(this.currentPage + 1);
  }

}
