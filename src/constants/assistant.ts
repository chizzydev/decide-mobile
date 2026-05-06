import { AssistantStep, BrandPreference, BudgetTier, PriorityWeights, UsageType } from '@/types/domain'

export interface BrandOption {
  slug: BrandPreference
  label: string
}

export interface UsageOption {
  slug: Exclude<UsageType, 'general'>
  label: string
  description: string
  icon: string
}

export interface PriorityOption {
  key: keyof PriorityWeights
  label: string
  description: string
  icon: string
}

export const BUDGET_TIERS: BudgetTier[] = [
  {
    label: 'Entry Level',
    range: 'Under N80k',
    max: 80_000,
    description: 'Tecno Spark, Itel, Redmi A-series',
  },
  {
    label: 'Mid-Range',
    range: 'N80k - N150k',
    max: 150_000,
    description: 'Samsung A-series, Infinix Zero, Tecno Camon',
  },
  {
    label: 'Premium',
    range: 'N150k - N300k',
    max: 300_000,
    description: 'Samsung A55, iPhone 13, Redmi Note 13 Pro',
  },
  {
    label: 'High-End',
    range: 'N300k - N500k',
    max: 500_000,
    description: 'iPhone 14/15, Samsung S24, Google Pixel 8',
  },
  {
    label: 'Flagship',
    range: 'N500k+',
    max: 10_000_000,
    description: 'iPhone 15 Pro, iPhone 16, Samsung S25 Ultra',
  },
]

export const ANDROID_BRANDS: BrandOption[] = [
  { slug: 'samsung', label: 'Samsung' },
  { slug: 'tecno', label: 'Tecno' },
  { slug: 'infinix', label: 'Infinix' },
  { slug: 'xiaomi', label: 'Xiaomi' },
  { slug: 'google', label: 'Google' },
  { slug: 'oneplus', label: 'OnePlus' },
  { slug: 'itel', label: 'Itel' },
  { slug: 'realme', label: 'Realme' },
]

export const USAGE_OPTIONS: UsageOption[] = [
  {
    slug: 'social',
    label: 'Social Media',
    description: 'Instagram, TikTok, WhatsApp, X',
    icon: 'S',
  },
  {
    slug: 'gaming',
    label: 'Gaming',
    description: 'PUBG, Call of Duty, FC Mobile',
    icon: 'G',
  },
  {
    slug: 'photo',
    label: 'Photography',
    description: 'Camera quality is everything',
    icon: 'P',
  },
  {
    slug: 'work',
    label: 'Work',
    description: 'Office apps, email, video calls',
    icon: 'W',
  },
  {
    slug: 'student',
    label: 'Student',
    description: 'Everyday use on a budget',
    icon: 'T',
  },
  {
    slug: 'flex',
    label: 'Status',
    description: 'Looking good is non-negotiable',
    icon: 'F',
  },
]

export const PRIORITY_OPTIONS: PriorityOption[] = [
  {
    key: 'battery',
    label: 'Battery Life',
    description: 'How long it lasts on a full charge',
    icon: 'B',
  },
  {
    key: 'camera',
    label: 'Camera',
    description: 'Photo and video quality',
    icon: 'C',
  },
  {
    key: 'performance',
    label: 'Performance',
    description: 'Speed, smoothness, multitasking',
    icon: 'P',
  },
  {
    key: 'build',
    label: 'Build Quality',
    description: 'Feel, durability, premium look',
    icon: 'Q',
  },
]

export const ASSISTANT_STEPS: Record<'android' | 'ios', readonly AssistantStep[]> = {
  android: ['os', 'brand', 'budget', 'usage', 'priorities'],
  ios: ['os', 'budget', 'usage', 'priorities'],
}

export const GRAY_MARKET_LABELS: Record<string, string> = {
  low: 'Officially Available',
  medium: 'Verify Before Buying',
  high: 'Gray Market Risk',
}

export const STORE_LABELS: Record<string, string> = {
  jumia: 'Jumia',
  slot: 'Slot',
  jiji: 'Jiji marketplace',
}
