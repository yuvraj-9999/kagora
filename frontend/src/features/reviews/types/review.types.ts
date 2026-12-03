export interface ReviewAuthor {
  _id: string
  name: string
  avatar?: string | null
}

export interface MovieReview {
  _id: string
  userId: ReviewAuthor | string | null
  movieId: string
  rating: number
  review: string
  createdAt: string
  updatedAt: string
}

export interface ReviewPayload {
  rating: number
  review: string
}
