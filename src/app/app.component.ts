import { Component, OnInit, OnDestroy } from '@angular/core';
import { FormControl } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { Router, NavigationStart, NavigationEnd, NavigationCancel, NavigationError } from '@angular/router';
import { Subscription, Observable, of } from 'rxjs';
import { CacheService } from './cache.service';
import { debounceTime, distinctUntilChanged, filter, switchMap, map, catchError } from 'rxjs/operators';
import { LoadingService } from './loading.service';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css']
})
export class AppComponent {
  
  searchControl = new FormControl('');
  searchResult: any = null;
  loadingSearch = false;
  isLoading = false;
  showHeader = true;
  private _searchSub: Subscription | null = null;
  private _loadingSub: Subscription | null = null;
  private _routerSub: Subscription | null = null;

  constructor(private http: HttpClient, private router: Router, private loading: LoadingService, private cache: CacheService) {}

  ngOnInit(): void {
    // initial header visibility based on current URL
    try { this.showHeader = !this.router.url.startsWith('/user/'); } catch(e) { this.showHeader = true; }
    this._searchSub = this.searchControl.valueChanges.pipe(
      debounceTime(400),
      distinctUntilChanged(),
      map(v => v && v.toString().trim()),
      filter(v => v !== ''),
      filter(v => !isNaN(Number(v))),
      switchMap(v => {
        const id = Number(v);
        this.loadingSearch = true;
        this.searchResult = null;
        return this.getUserById(id).pipe(catchError(() => of(null)));
      })
    ).subscribe(res => {
      this.loadingSearch = false;
      this.searchResult = res;
    });

    this._loadingSub = this.loading.loading$.subscribe(v => this.isLoading = v);
    // show loader on route navigation start, hide on end/cancel/error
    this._routerSub = this.router.events.subscribe(evt => {
      if (evt instanceof NavigationStart) {
        this.loading.show();
      } else if (evt instanceof NavigationEnd || evt instanceof NavigationCancel || evt instanceof NavigationError) {
        this.loading.hide();
        if (evt instanceof NavigationEnd) {
          const url = (evt as NavigationEnd).urlAfterRedirects || (evt as any).url || '';
          this.showHeader = !url.startsWith('/user/');
        }
      }
    });
  }

  ngOnDestroy(): void {
    if (this._searchSub) this._searchSub.unsubscribe();
    if (this._loadingSub) this._loadingSub.unsubscribe();
    if (this._routerSub) this._routerSub.unsubscribe();
  }

  goToUser() {
    if (this.searchResult && this.searchResult.id) {
      this.router.navigate(['/user', this.searchResult.id]);
      this.searchControl.setValue('');
      this.searchResult = null;
    }
  }

  private getUserById(id: number): Observable<any | null> {
    const url = `https://reqres.in/api/users/${id}`;
    // check cache first
    const cached = this.cache ? this.cache.getUser(id) : null;
    if (cached) return of(cached);

    return this.http.get<any>(url).pipe(
      map(res => (res && res.data) ? res.data : null),
      catchError(() => {
        return this.http.get<any>('assets/mock-users-pages.json').pipe(
          map(pages => {
            const p = (pages || []).find((x: any) => x.data && x.data.some((u: any) => u.id === id));
            if (!p) return null;
            return p.data.find((u: any) => u.id === id) || null;
          }),
          catchError(() => of(null))
        );
      })
    ).pipe(map(u => {
      if (u && this.cache) this.cache.setUser(id, u);
      return u;
    }));
  }
}
