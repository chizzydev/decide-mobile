import type { PhoneDetail } from '@/types/domain'

export interface UsedPhoneRiskIndicator {
  title: string
  detail: string
  tone: 'danger' | 'caution' | 'watch' | 'safer'
}

export const commonUsedPhoneRisks: UsedPhoneRiskIndicator[] = [
  {
    title: 'Payment pressure before inspection',
    detail: 'Walk away if the seller wants a deposit, dispatch fee, or transfer before you test the exact phone.',
    tone: 'danger',
  },
  {
    title: 'Too-cheap vague story',
    detail: 'A very low price plus weak details like "foreign used, no issue" deserves hard verification.',
    tone: 'caution',
  },
  {
    title: 'Account lock avoidance',
    detail: "The phone must reset cleanly without asking for the previous owner's iCloud or Google account.",
    tone: 'danger',
  },
  {
    title: 'Hidden repair history',
    detail: 'Screen, Face ID, fingerprint, battery, charging port, and camera repairs should change the price.',
    tone: 'watch',
  },
]

export const buildUsedPhoneRiskIndicators = (phone: PhoneDetail): UsedPhoneRiskIndicator[] => {
  const brand = phone.brand_name.toLowerCase()
  const risks: UsedPhoneRiskIndicator[] = [
    {
      title: phone.gray_market_risk === 'high' ? 'High gray-market caution' : 'Gray-market verification',
      detail:
        phone.gray_market_note ??
        'Confirm region, warranty, network support, and seller source before treating the phone as clean.',
      tone: phone.gray_market_risk === 'high' ? 'danger' : 'watch',
    },
  ]

  if (phone.os_type === 'ios') {
    risks.push(
      {
        title: 'iCloud and Activation Lock trap',
        detail: 'Reset the phone in front of you and sign in past activation before money moves.',
        tone: 'danger',
      },
      {
        title: 'Face ID, True Tone, battery, and parts history',
        detail: 'Check Face ID, battery health, True Tone, unknown parts warnings, SIM/eSIM support, and region code.',
        tone: 'caution',
      }
    )
  } else {
    risks.push({
      title: 'FRP / Google account lock',
      detail: 'Factory reset and set up the phone yourself. A used Android can look fine until reset.',
      tone: 'danger',
    })
  }

  if (brand.includes('samsung')) {
    risks.push({
      title: 'Screen, green-line, and Knox checks',
      detail: 'Check display uniformity, ghost touch, green lines, fingerprint, and Knox/warranty status where available.',
      tone: 'caution',
    })
  }

  if (brand.includes('xiaomi') || brand.includes('redmi') || brand.includes('poco')) {
    risks.push({
      title: 'ROM and bootloader story',
      detail: 'Avoid unclear converted ROMs, bootloader issues, missing Play Protect, or region mismatch stories.',
      tone: 'caution',
    })
  }

  if (brand.includes('google')) {
    risks.push({
      title: 'Pixel import and repair caution',
      detail: 'Confirm SIM/eSIM support, 5G behavior, parts availability, and whether local repair is realistic.',
      tone: 'watch',
    })
  }

  if (phone.local_support_quality === 'good') {
    risks.push({
      title: 'Lower repair friction',
      detail: 'Local support looks better than most, but still price the phone based on condition and proof.',
      tone: 'safer',
    })
  }

  return risks
}

export const usedRiskToneLabel = (tone: UsedPhoneRiskIndicator['tone']) => {
  if (tone === 'danger') return 'High risk'
  if (tone === 'caution') return 'Verify hard'
  if (tone === 'safer') return 'Lower risk'
  return 'Watch closely'
}
