import { Routes } from '@angular/router';
import { HomeComponent } from './home.component';
import { AboutComponent } from './about.component';
import { MovieDetailComponent } from './movie-detail.component';

export const routes: Routes = [
  { path: '', component: HomeComponent, pathMatch: 'full' },
  { path: 'movie/:shortUrl', component: MovieDetailComponent },
  { path: 'about', component: AboutComponent },
  { path: '**', redirectTo: '' },
];
