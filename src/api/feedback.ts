import { post } from '@/api/client'

export type FeedbackCategory =
  | 'general'
  | 'wrong_price'
  | 'bad_recommendation'
  | 'missing_phone'
  | 'app_issue'
  | 'payment_alert_pro'
  | 'other'

export interface SubmitFeedbackInput {
  category: FeedbackCategory
  message: string
  contact?: string | null
  user_email?: string | null
  page_url?: string | null
  source: 'mobile'
  metadata?: Record<string, unknown>
}

export interface SubmitFeedbackResponse {
  id: string
  created_at: string
}

export const submitFeedback = (input: SubmitFeedbackInput): Promise<SubmitFeedbackResponse> =>
  post<SubmitFeedbackResponse, SubmitFeedbackInput>('/feedback', input)
