import { create } from 'zustand'

import { ASSISTANT_STEPS } from '@/constants/assistant'
import {
  AssistantStep,
  BrandPreference,
  PhoneOsType,
  PriorityWeights,
  RecommendationResult,
  UsageType,
  UserPreferences,
} from '@/types/domain'

interface AssistantState {
  currentStep: AssistantStep
  os_type: PhoneOsType | null
  brand_preference: BrandPreference | null
  budget_max: number | null
  budget_min: number | null
  usage_type: Exclude<UsageType, 'general'> | null
  priorities: PriorityWeights
  result: RecommendationResult | null
  loading: boolean
  error: string | null
  setOs: (os: PhoneOsType) => void
  setBrand: (brand: BrandPreference) => void
  setBudget: (max: number) => void
  setBudgetMin: (min?: number) => void
  setUsage: (usage: Exclude<UsageType, 'general'>) => void
  setPriority: (key: keyof PriorityWeights, value: number) => void
  setResult: (result: RecommendationResult | null) => void
  setLoading: (loading: boolean) => void
  setError: (error: string | null) => void
  goToStep: (step: AssistantStep) => void
  goToNextStep: () => void
  goToPrevStep: () => void
  reset: () => void
  getStepSequence: () => readonly AssistantStep[]
  getPreferences: () => UserPreferences | null
}

const DEFAULT_PRIORITIES: PriorityWeights = {
  battery: 5,
  camera: 5,
  performance: 5,
  build: 5,
}

export const useAssistantStore = create<AssistantState>((set, get) => ({
  currentStep: 'os',
  os_type: null,
  brand_preference: null,
  budget_max: null,
  budget_min: null,
  usage_type: null,
  priorities: DEFAULT_PRIORITIES,
  result: null,
  loading: false,
  error: null,

  setOs: (os) =>
    set({
      os_type: os,
      brand_preference: os === 'ios' ? 'apple' : null,
      result: null,
      error: null,
    }),

  setBrand: (brand) => set({ brand_preference: brand, result: null, error: null }),
  setBudget: (max) => set({ budget_max: max, result: null, error: null }),
  setBudgetMin: (min) => set({ budget_min: min ?? null }),
  setUsage: (usage) => set({ usage_type: usage, result: null, error: null }),
  setPriority: (key, value) =>
    set((state) => ({
      priorities: {
        ...state.priorities,
        [key]: value,
      },
      result: null,
    })),
  setResult: (result) => set({ result }),
  setLoading: (loading) => set({ loading }),
  setError: (error) => set({ error }),
  goToStep: (step) => set({ currentStep: step }),

  goToNextStep: () => {
    const { currentStep, getStepSequence } = get()
    const sequence = getStepSequence()
    const currentIndex = sequence.indexOf(currentStep)

    if (currentIndex === sequence.length - 1) {
      set({ currentStep: 'results' })
      return
    }

    if (currentIndex >= 0 && currentIndex < sequence.length - 1) {
      set({ currentStep: sequence[currentIndex + 1] })
    }
  },

  goToPrevStep: () => {
    const { currentStep, getStepSequence } = get()

    if (currentStep === 'os') return

    if (currentStep === 'results') {
      const sequence = getStepSequence()
      set({ currentStep: sequence[sequence.length - 1] })
      return
    }

    const sequence = getStepSequence()
    const currentIndex = sequence.indexOf(currentStep)

    if (currentIndex > 0) {
      set({ currentStep: sequence[currentIndex - 1] })
    }
  },

  reset: () =>
    set({
      currentStep: 'os',
      os_type: null,
      brand_preference: null,
      budget_max: null,
      budget_min: null,
      usage_type: null,
      priorities: DEFAULT_PRIORITIES,
      result: null,
      loading: false,
      error: null,
    }),

  getStepSequence: () => {
    const { os_type } = get()
    return os_type === 'ios' ? ASSISTANT_STEPS.ios : ASSISTANT_STEPS.android
  },

  getPreferences: () => {
    const { os_type, brand_preference, budget_max, budget_min, usage_type, priorities } = get()

    if (!os_type || !brand_preference || budget_max == null || !usage_type) {
      return null
    }

    return {
      os_type,
      brand_preference,
      budget_max,
      budget_min: budget_min ?? undefined,
      usage_type,
      priorities,
      ranking_mode: 'best',
    }
  },
}))
