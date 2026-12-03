export type CatalogueFeed = 'popular' | 'trending'

export interface ApiResponse<T> {
  success: boolean
  message?: string
  data: T
}

export interface MovieSummary {
  tmdbId: number
  title: string
  originalTitle: string | null
  overview: string | null
  releaseDate: string | null
  releaseYear: number | null
  rating: number
  posterUrl: string | null
  backdropUrl: string | null
  language: string | null
}

export interface MovieListResponse {
  page: number
  totalPages: number
  totalResults: number
  movies: MovieSummary[]
}

export interface MovieCrewMember {
  id: number
  name: string
  profileUrl: string | null
}

export interface MovieCastMember {
  id: number
  name: string
  character: string | null
  profileUrl: string | null
}

export interface MovieDetails extends MovieSummary {
  tagline: string | null
  runtime: number | null
  status: string | null
  homepage: string | null
  imdbId: string | null
  credits: {
    directors: MovieCrewMember[]
    writers: MovieCrewMember[]
    cast: MovieCastMember[]
  }
}
