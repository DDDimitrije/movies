import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { Movie, MovieActor, MovieGenre } from './models/movie';

@Component({
  selector: 'app-movie-detail',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <style>
      .details {
        display: grid;
        grid-template-columns: 300px 1fr;
        gap: 1.5rem;
        align-items: start;
      }
      .poster {
        width: 100%;
        border-radius: 8px;
        max-width: 100%;
        height: auto;
      }
      .meta {
        display: grid;
        grid-template-columns: max-content 1fr;
        gap: 0.5rem 1rem;
      }
      @media (max-width: 800px) {
        .details {
          grid-template-columns: 1fr;
        }
      }
      @media (max-width: 420px) {
        .meta {
          grid-template-columns: 1fr;
        }
      }
    </style>
    <a routerLink="/" style="display:inline-block; margin-bottom: 1rem;">← Back to Home</a>
    <div *ngIf="isLoading">Loading...</div>
    <div *ngIf="errorMessage" style="color:#b00020;">{{ errorMessage }}</div>
    <section *ngIf="movie && !isLoading" class="details">
      <img [src]="movie.poster" [alt]="movie.title" class="poster" />
      <div>
        <h2 style="margin: 0 0 0.25rem;">{{ movie.title }}</h2>
        <p style="margin: 0 0 1rem; color:#666;">{{ movie.originalTitle }}</p>

        <p style="margin: 0 0 1rem; white-space: pre-wrap;">{{ movie.description }}</p>

        <div class="meta">
          <div><strong>Start date</strong></div>
          <div>{{ movie.startDate | date:'mediumDate' }}</div>

          <div><strong>Runtime</strong></div>
          <div>{{ movie.runTime }} min</div>

          <div><strong>Director</strong></div>
          <div>{{ movie.director.name }}</div>

          <div><strong>Actors</strong></div>
          <div>
            <ng-container *ngIf="movie.movieActors?.length; else noActors">
              {{ joinNames(movie.movieActors) }}
            </ng-container>
            <ng-template #noActors>—</ng-template>
          </div>

          <div><strong>Genres</strong></div>
          <div>
            <ng-container *ngIf="movie.movieGenres?.length; else noGenres">
              {{ joinNames(movie.movieGenres) }}
            </ng-container>
            <ng-template #noGenres>—</ng-template>
          </div>
        </div>
      </div>
    </section>
  `,
})
export class MovieDetailComponent {
  movie: Movie | null = null;
  isLoading = false;
  errorMessage = '';

  private readonly apiBase = 'https://movie.pequla.com/api';

  constructor(private route: ActivatedRoute, private http: HttpClient) {}

  ngOnInit(): void {
    const shortUrl = this.route.snapshot.paramMap.get('shortUrl');
    if (!shortUrl) {
      this.errorMessage = 'Invalid movie URL';
      return;
    }
    this.fetchMovie(shortUrl);
  }

  private fetchMovie(shortUrl: string): void {
    this.isLoading = true;
    this.errorMessage = '';
    
    this.http.get<Movie>(`${this.apiBase}/movie/short/${shortUrl}`).subscribe({
      next: (data) => {
        if ((!data.movieActors || data.movieActors.length === 0) && 
            (!data.movieGenres || data.movieGenres.length === 0)) {
          this.http.get<Movie>(`${this.apiBase}/movie/${data.movieId}`).subscribe({
            next: (fullData) => {
              this.movie = fullData;
              this.isLoading = false;
            },
            error: () => {
              this.movie = data;
              this.isLoading = false;
            }
          });
        } else {
          this.movie = data;
          this.isLoading = false;
        }
      },
      error: () => {
        this.errorMessage = 'Failed to load movie.';
        this.isLoading = false;
      },
    });
  }

  joinNames(items: Array<MovieActor | MovieGenre> | undefined | null): string {
    if (!items || items.length === 0) {
      return '';
    }
    
    const result = items
      .map((item) => {
        if ('actor' in item && item.actor?.name) {
          return item.actor.name.trim();
        }
        if ('genre' in item && item.genre?.name) {
          return item.genre.name.trim();
        }
        return '';
      })
      .filter((n) => n.length > 0)
      .join(', ');
    
    return result;
  }
}


