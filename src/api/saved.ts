import { delVoid, get, postVoid } from '@/api/client'
import { SavedPhoneItem } from '@/types/domain'

export const savedPhonesQueryKey = (userId: string | null | undefined) =>
  ['saved-phones', userId ?? 'guest'] as const

export const getSavedPhones = (): Promise<SavedPhoneItem[]> =>
  get<SavedPhoneItem[]>('/saved/me')

export const savePhoneToAccount = (phoneId: number): Promise<void> =>
  postVoid<{ phone_id: number }>('/saved/me', {
    phone_id: phoneId,
  })

export const removeSavedPhoneFromAccount = (phoneId: number): Promise<void> =>
  delVoid(`/saved/me/${phoneId}`)
