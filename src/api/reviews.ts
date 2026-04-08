import { delVoid, get, post, request } from '@/api/client'
import { CreatePhoneReviewInput, PhoneReview, PhoneReviewSummary } from '@/types/domain'

export const getPhoneReviews = (phoneId: number): Promise<PhoneReviewSummary> =>
  get<PhoneReviewSummary>('/reviews', { phone_id: phoneId })

export const myReviewsQueryKey = (userId: string | null | undefined) =>
  ['my-reviews', userId ?? 'guest'] as const

export const getMyReviews = (): Promise<PhoneReview[]> =>
  get<PhoneReview[]>('/reviews/me')

export const createMyReview = (
  input: CreatePhoneReviewInput
): Promise<PhoneReview> =>
  post<PhoneReview, CreatePhoneReviewInput>('/reviews/me', input)

export const deleteMyReview = (reviewId: string): Promise<void> =>
  delVoid(`/reviews/me/${reviewId}`)

export const flagPhoneReview = async (reviewId: string): Promise<void> => {
  await request<null>(`/reviews/${reviewId}/flag`, {
    method: 'POST',
  })
}
