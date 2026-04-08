import { create } from 'zustand'

import { ComparePhone } from '@/types/domain'

interface CompareState {
  phones: [ComparePhone | null, ComparePhone | null]
  isVisible: boolean
  addPhone: (phone: ComparePhone) => void
  removePhone: (slug: string) => void
  clearAll: () => void
  setPhones: (phones: [ComparePhone | null, ComparePhone | null]) => void
  isInTray: (slug: string) => boolean
  isTrayFull: () => boolean
  getFilledSlots: () => ComparePhone[]
}

export const useCompareStore = create<CompareState>((set, get) => ({
  phones: [null, null],
  isVisible: false,

  addPhone: (phone) => {
    const { phones, isInTray, isTrayFull } = get()

    if (isInTray(phone.slug) || isTrayFull()) {
      return
    }

    const updated: [ComparePhone | null, ComparePhone | null] =
      phones[0] == null ? [phone, phones[1]] : [phones[0], phone]

    set({ phones: updated, isVisible: true })
  },

  removePhone: (slug) => {
    const { phones } = get()
    const updated: [ComparePhone | null, ComparePhone | null] = [
      phones[0]?.slug === slug ? null : phones[0],
      phones[1]?.slug === slug ? null : phones[1],
    ]
    const isEmpty = updated[0] == null && updated[1] == null
    set({ phones: updated, isVisible: !isEmpty })
  },

  clearAll: () => set({ phones: [null, null], isVisible: false }),

  setPhones: (phones) => {
    const isEmpty = phones[0] == null && phones[1] == null
    set({ phones, isVisible: !isEmpty })
  },

  isInTray: (slug) => get().phones.some((phone) => phone?.slug === slug),

  isTrayFull: () => {
    const [phoneA, phoneB] = get().phones
    return phoneA != null && phoneB != null
  },

  getFilledSlots: () => get().phones.filter((phone): phone is ComparePhone => phone != null),
}))
