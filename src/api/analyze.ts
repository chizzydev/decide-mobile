import { post } from '@/api/client'
import { AnalyzeInput, AnalyzeResult } from '@/types/domain'

export const analyzePhone = (input: AnalyzeInput): Promise<AnalyzeResult> =>
  post<AnalyzeResult, AnalyzeInput>('/analyze', input)
