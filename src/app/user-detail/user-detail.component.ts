import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { Location } from '@angular/common';
import { Observable, of } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { CacheService } from '../cache.service';

@Component({
  selector: 'app-user-detail',
  templateUrl: './user-detail.component.html',
  styleUrls: ['./user-detail.component.css']
})
export class UserDetailComponent implements OnInit {
  user: any = null;
  loading = true;
  error: string | null = null;

  constructor(private route: ActivatedRoute, private http: HttpClient, private location: Location, private cache: CacheService) {}

  ngOnInit() {
    const id = Number(this.route.snapshot.paramMap.get('id')) || 0;
    if (!id) {
      this.error = 'Invalid user id';
      this.loading = false;
      return;
    }

    this.getUserById(id).subscribe(u => {
      this.user = u;
      this.loading = false;
      if (!u) this.error = 'User not found';
    });
  }

  goBack() {
    this.location.back();
  }

  private getUserById(id: number): Observable<any | null> {
    // check cache first
    const cached = this.cache.getUser(id);
    if (cached) return of(cached);

    const url = `https://reqres.in/api/users/${id}`;
    return this.http.get<any>(url).pipe(
      map(res => (res && res.data) ? res.data : null),
      catchError(() => {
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

}
