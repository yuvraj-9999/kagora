import type { MovieSummary } from '@/features/movies/types/movie.types'

export interface PersonSummary {
  id: number
  name: string
  originalName?: string | null
  knownForDepartment?: string | null
  popularity?: number
  profileUrl: string | null
}

export interface PeopleSearchResponse {
  page: number
  totalPages: number
  totalResults: number
  people: PersonSummary[]
}

export interface PersonDetails extends PersonSummary {
  biography: string | null
  birthday: string | null
  deathday: string | null
  placeOfBirth: string | null
}

export interface PersonCreditsResponse {
  cast: MovieSummary[]
  crew: MovieSummary[]
}

export type CreditRoleLabel = 'Cast' | 'Crew'

export interface MergedPersonCredit extends MovieSummary {
  roles: CreditRoleLabel[]
}
