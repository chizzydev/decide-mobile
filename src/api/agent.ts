import { post } from '@/api/client'
import { AgentResponse } from '@/types/domain'

export interface DecideAgentInput {
  message: string
}

export const decide = (input: DecideAgentInput): Promise<AgentResponse> =>
  post<AgentResponse, DecideAgentInput>('/agent/decide', input)
