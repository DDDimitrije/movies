import { Component } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Movie, Actor, Genre, Director } from './models/movie';
import { RouterLink } from '@angular/router';
import { Subject, debounceTime, distinctUntilChanged, switchMap, tap, of, catchError, forkJoin } from 'rxjs';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule],
  template: `
    <div style="margin-bottom: 1rem;">
      <div style="display: flex; align-items: center; gap: 0.75rem; margin-bottom: 0.75rem; flex-wrap: wrap;">
        <h2 style="margin: 0;">Movies</h2>
        <input
          type="search"
          placeholder="Search by title..."
          #q
          (input)="onSearch(q.value)"
          style="flex: 1 1 240px; max-width: 420px; padding: 0.5rem 0.75rem; border: 1px solid #ddd; border-radius: 6px;"
        />
      </div>
      <div style="display: flex; gap: 0.75rem; flex-wrap: wrap; align-items: center;">
        <select [(ngModel)]="selectedActor" (ngModelChange)="onFilterChange()" style="padding: 0.5rem; border: 1px solid #ddd; border-radius: 6px; min-width: 120px;">
          <option value="">All Actors</option>
          <option *ngFor="let actor of actors" [value]="actor.actorId">{{ actor.name }}</option>
        </select>
        <select [(ngModel)]="selectedGenre" (ngModelChange)="onFilterChange()" style="padding: 0.5rem; border: 1px solid #ddd; border-radius: 6px; min-width: 120px;">
          <option value="">All Genres</option>
          <option *ngFor="let genre of genres" [value]="genre.genreId">{{ genre.name }}</option>
        </select>
        <select [(ngModel)]="selectedDirector" (ngModelChange)="onFilterChange()" style="padding: 0.5rem; border: 1px solid #ddd; border-radius: 6px; min-width: 120px;">
          <option value="">All Directors</option>
          <option *ngFor="let director of directors" [value]="director.directorId">{{ director.name }}</option>
        </select>
        <button (click)="clearFilters()" style="padding: 0.5rem 1rem; background: #f5f5f5; border: 1px solid #ddd; border-radius: 6px; cursor: pointer;">
          Clear Filters
        </button>
      </div>
    </div>
    <div *ngIf="isLoading">Loading movies...</div>
    <div *ngIf="errorMessage" style="color: #b00020;">{{ errorMessage }}</div>
    <div *ngIf="!isLoading && !errorMessage && movies.length === 0" style="color: #666;">No movies found.</div>
    <div *ngIf="!isLoading && !errorMessage" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 1rem;">
      <article *ngFor="let movie of movies" style="border: 1px solid #eee; border-radius: 8px; overflow: hidden; background: #fff;">
        <img [src]="movie.poster" [alt]="movie.title" style="width: 100%; height: 260px; object-fit: cover;" />
        <div style="padding: 0.75rem 1rem;">
          <h3 style="margin: 0 0 0.5rem; font-size: 1.05rem;">{{ movie.title }}</h3>
          <p style="margin: 0 0 0.5rem; font-size: 0.9rem; color: #444;">{{ movie.shortDescription || (movie.description | slice:0:120) + '...' }}</p>
          <p style="margin: 0; font-size: 0.85rem; color: #666;">Duration: {{ movie.runTime }} min</p>
          <a [routerLink]="['/movie', movie.shortUrl]" style="display:inline-block; margin-top: 0.5rem;">View details →</a>
        </div>
      </article>
    </div>
  `,
})
export class HomeComponent {
  movies: Movie[] = [];
  isLoading = false;
  errorMessage = '';
  actors: Actor[] = [];
  genres: Genre[] = [];
  directors: Director[] = [];
  
  selectedActor = '';
  selectedGenre = '';
  selectedDirector = '';

  private readonly apiBase = 'https://movie.pequla.com/api';
  private readonly searchTerm$ = new Subject<string>();

  constructor(private http: HttpClient) {}

  ngOnInit(): void {
    this.bindSearch();
    this.loadFilterOptions();
    this.currentTerm = '';
    this.searchTerm$.next('');
  }

  onSearch(term: string): void {
    this.currentTerm = term ?? '';
    this.searchTerm$.next(this.currentTerm ?? '');
  }

  onFilterChange(): void {
    const timestamp = Date.now().toString();
    this.searchTerm$.next(`${this.currentTerm ?? ''}|${timestamp}`);
  }

  clearFilters(): void {
    this.selectedActor = '';
    this.selectedGenre = '';
    this.selectedDirector = '';
    this.searchTerm$.next(this.currentTerm ?? '');
  }

  private bindSearch(): void {
    this.searchTerm$
      .pipe(
        debounceTime(300),
        distinctUntilChanged(),
        tap(() => {
          this.isLoading = true;
          this.errorMessage = '';
        }),
        switchMap((term) => {
          const url = `${this.apiBase}/movie`;
          const searchParams: any = {};
          
          const actualTerm = term.includes('|') ? term.split('|')[0] : term;
          
          if (actualTerm.trim().length > 0) {
            searchParams.search = actualTerm.trim();
          }
          
          if (this.selectedActor) searchParams.actor = this.selectedActor;
          if (this.selectedGenre) searchParams.genre = this.selectedGenre;
          if (this.selectedDirector) searchParams.director = this.selectedDirector;
          
          const params = Object.keys(searchParams).length > 0 ? { params: searchParams } : {};
          return this.http.get<Movie[]>(url, params).pipe(
            catchError(() => {
              this.errorMessage = 'Failed to load movies. Please try again later.';
              return of([] as Movie[]);
            })
          );
        })
      )
      .subscribe((data) => {
        const movies = Array.isArray(data) ? data : [];
        const actualTerm = this.currentTerm ?? '';
        this.movies = this.filterByTitle(movies, actualTerm);
        this.isLoading = false;
      });
  }

  private filterByTitle(list: Movie[], term: string | undefined): Movie[] {
    const q = (term ?? '').trim().toLowerCase();
    if (!q) return list;
    return list.filter((m) =>
      (m.title ?? '').toLowerCase().includes(q) || (m.originalTitle ?? '').toLowerCase().includes(q)
    );
  }

  private set currentTerm(value: string | undefined) { (this as any)._t = value; }
  private get currentTerm(): string | undefined { return (this as any)._t as string | undefined; }

  private loadFilterOptions(): void {
    forkJoin({
      actors: this.http.get<Actor[]>(`${this.apiBase}/actor`),
      genres: this.http.get<Genre[]>(`${this.apiBase}/genre`),
      directors: this.http.get<Director[]>(`${this.apiBase}/director`)
    }).subscribe({
      next: (data) => {
        this.actors = data.actors || [];
        this.genres = data.genres || [];
        this.directors = data.directors || [];
      },
      error: () => {}
    });
  }
}


