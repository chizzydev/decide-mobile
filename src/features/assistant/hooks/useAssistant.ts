import { useMutation } from '@tanstack/react-query'

import { getRecommendations } from '@/api/recommend'
import { useAssistantStore } from '@/features/assistant/state/assistant-store'
import { BrandPreference, PhoneOsType, PriorityWeights, UsageType } from '@/types/domain'

export const useAssistant = () => {
  const store = useAssistantStore()

  const recommendationMutation = useMutation({
    mutationFn: getRecommendations,
    onMutate: () => {
      store.setLoading(true)
      store.setError(null)
    },
    onSuccess: (result) => {
      store.setResult(result)
      store.setLoading(false)
      store.setError(null)
    },
    onError: (error) => {
      store.setLoading(false)
      store.setError(error instanceof Error ? error.message : 'Could not load recommendations.')
    },
  })

  const submitAssistant = async (): Promise<void> => {
    const preferences = store.getPreferences()

    if (!preferences) {
      store.setError('Please complete all steps before getting results.')
      return
    }

    store.goToStep('results')
    await recommendationMutation.mutateAsync(preferences)
  }

  const selectOs = (os: PhoneOsType): void => {
    store.setOs(os)
    store.goToNextStep()
  }

  const selectBrand = (brand: BrandPreference): void => {
    store.setBrand(brand)
    store.goToNextStep()
  }

  const selectBudget = (max: number): void => {
    store.setBudget(max)
    store.goToNextStep()
  }

  const selectUsage = (usage: Exclude<UsageType, 'general'>): void => {
    store.setUsage(usage)
    store.goToNextStep()
  }

  const updatePriority = (key: keyof PriorityWeights, value: number): void => {
    store.setPriority(key, value)
  }

  const getStepNumber = (step: typeof store.currentStep): number => {
    const sequence = store.getStepSequence()
    const index = sequence.indexOf(step)
    return index === -1 ? 0 : index + 1
  }

  const getTotalSteps = (): number => store.getStepSequence().length

  return {
    currentStep: store.currentStep,
    os_type: store.os_type,
    brand_preference: store.brand_preference,
    budget_max: store.budget_max,
    budget_min: store.budget_min,
    usage_type: store.usage_type,
    priorities: store.priorities,
    result: store.result,
    loading: store.loading,
    error: store.error,
    selectOs,
    selectBrand,
    selectBudget,
    setBudgetMin: store.setBudgetMin,
    selectUsage,
    updatePriority,
    submitAssistant,
    goBack: store.goToPrevStep,
    goToStep: store.goToStep,
    reset: store.reset,
    getStepNumber,
    getTotalSteps,
    getPreferences: store.getPreferences,
  }
}
