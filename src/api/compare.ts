import { post } from '@/api/client'
import { CompareBody, CompareResult } from '@/types/domain'

export const comparePhones = (body: CompareBody): Promise<CompareResult> =>
  post<CompareResult, CompareBody>('/compare', body)
