export interface Director {
  directorId: number;
  name: string;
}

export interface MovieActor {
  movieActorId: number;
  movieId: number;
  actorId: number;
  actor: {
    actorId: number;
    name: string;
    createdAt?: string;
  };
}

export interface MovieGenre {
  movieGenreId: number;
  movieId: number;
  genreId: number;
  genre: {
    genreId: number;
    name: string;
    createdAt?: string;
  };
}

export interface Actor {
  actorId: number;
  name: string;
  createdAt?: string;
}

export interface Genre {
  genreId: number;
  name: string;
  createdAt?: string;
}

export interface Director {
  directorId: number;
  name: string;
  createdAt?: string;
}

export interface Movie {
  movieId: number;
  internalId: string;
  corporateId: string;
  directorId: number;
  title: string;
  originalTitle: string;
  description: string;
  shortDescription: string;
  poster: string;
  startDate: string;
  shortUrl: string;
  runTime: number;
  active: boolean;
  createdAt: string;
  updatedAt: string | null;
  director: Director;
  movieActors: MovieActor[];
  movieGenres: MovieGenre[];
}




