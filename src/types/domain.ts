export type PreferenceOsType = 'android' | 'ios' | 'any'
export type PhoneOsType = 'android' | 'ios'
export type StoreType = 'jumia' | 'slot'
export type GrayMarketRisk = 'low' | 'medium' | 'high'
export type LocalSupportQuality = 'good' | 'fair' | 'poor'

export type BrandPreference =
  | 'samsung'
  | 'tecno'
  | 'infinix'
  | 'xiaomi'
  | 'google'
  | 'oneplus'
  | 'itel'
  | 'realme'
  | 'apple'
  | 'any'

export type UsageType =
  | 'general'
  | 'social'
  | 'gaming'
  | 'photo'
  | 'work'
  | 'student'
  | 'flex'

export type RankingMode = 'best' | 'balanced' | 'value' | 'premium'
export type RecommendationConfidence = 'high' | 'medium' | 'low'
export type RecommendationConstraintMode = 'normal' | 'forced_brand_low_budget'
export type RecommendationType = 'best_fit' | 'soft_fit' | 'best_available'
export type AssistantStep = 'os' | 'brand' | 'budget' | 'usage' | 'priorities' | 'results'
export type VerdictLabel =
  | 'excellent_choice'
  | 'good_choice'
  | 'decent_but_better'
  | 'not_recommended'
  | 'avoid'
export type VerdictColour = 'green' | 'blue' | 'yellow' | 'orange' | 'red'
export type BudgetStatus = 'within_budget' | 'above_budget' | 'no_price_data'
export type DealbreakerReason =
  | 'too_old'
  | 'old_and_risky'
  | 'triple_red_flag'
  | 'fails_usage'
  | 'no_price'

export interface PriorityWeights {
  battery: number
  camera: number
  performance: number
  build: number
}

export interface BudgetTier {
  label: string
  range: string
  max: number
  description: string
}

export interface Brand {
  id: number
  name: string
  slug: string
  os_type: PhoneOsType
  logo_url: string | null
  is_active: boolean
}

export interface PublicUser {
  id: string
  email: string
  display_name: string | null
  avatar_url: string | null
  provider: 'credentials' | 'google'
  role: 'user' | 'admin'
  created_at: string
}

export interface MobileAuthSessionPayload {
  user: PublicUser
  access_token: string
  refresh_token: string
  access_token_expires_at: string
  refresh_token_expires_at: string
}

export interface MobileSessionSummary {
  id: string
  created_at: string
  updated_at: string
  expires_at: string
  last_used_at: string | null
  current: boolean
}

export interface RevokeMobileSessionResult {
  revoked_current_session: boolean
}

export interface RevokeOtherMobileSessionsResult {
  revoked_count: number
}

export interface SavedPhoneItem {
  id: string
  user_id: string
  phone_id: number
  created_at: string
  name: string
  slug: string
  brand_name: string
  image_url: string | null
  price_ngn: number | null
}

export interface CurrentPrice {
  store: StoreType
  price_ngn: number
  url: string | null
  in_stock: boolean
  scraped_at: string
}

export interface PriceAlert {
  id: number
  phone_id: number
  phone_name?: string
  email: string
  target_price: number
  store: 'jumia' | 'slot' | null
  is_active: boolean
  triggered_at: string | null
  created_at: string
}

export interface CreatePriceAlertInput {
  phone_id: number
  target_price: number
  store?: 'jumia' | 'slot'
}

export interface PhoneReview {
  id: string
  user_id: string
  phone_id: number
  rating: number
  title: string | null
  comment: string
  pros: string | null
  cons: string | null
  status?: 'approved' | 'pending' | 'rejected'
  is_flagged?: boolean
  created_at: string
  user_display_name: string | null
  phone_name?: string
  phone_slug?: string
}

export interface PhoneReviewSummary {
  reviews: PhoneReview[]
  average: number
  count: number
}

export interface CreatePhoneReviewInput {
  phone_id: number
  rating: number
  title?: string
  comment: string
  pros?: string
  cons?: string
}

export interface ComparePhone {
  id: number
  slug: string
  name: string
  image_url: string | null
  brand_name: string
  os_type: PhoneOsType
}

export interface PhoneSummary {
  id: number
  name: string
  slug: string
  os_type: PhoneOsType
  brand_name: string
  brand_logo_url: string | null
  image_url: string | null
  updated_at: string
  display_size_inches: number | null
  display_type: string | null
  refresh_rate_hz: number | null
  ram_gb: number | null
  storage_gb: number | null
  battery_mah: number | null
  main_camera_mp: number | null
  has_5g: boolean
  has_nfc: boolean
  score_battery: number
  score_camera: number
  score_performance: number
  score_build: number
  score_value: number
  gray_market_risk: GrayMarketRisk
  gray_market_note: string | null
  local_support_quality: LocalSupportQuality | null
  local_support_note: string | null
  is_featured: boolean
  released_year: number | null
  tags: string[]
  prices: CurrentPrice[]
  average_rating: number
  review_count: number
}

export interface PhoneDetail extends PhoneSummary {
  brand_id: number
  os_version: string | null
  display_resolution: string | null
  chipset: string | null
  cpu_cores: number | null
  cpu_description: string | null
  gpu: string | null
  has_expandable_storage: boolean
  camera_setup: string | null
  selfie_camera_mp: number | null
  has_4k_video: boolean
  charging_speed_w: number | null
  has_wireless_charging: boolean
  build_material: string | null
  weight_grams: number | null
  has_ip_rating: boolean
  ip_rating: string | null
  has_dual_sim: boolean
  android_updates_years: number | null
  security_updates_years: number | null
  is_active: boolean
  source_id: string | null
}

export interface PhoneFilters {
  os_type?: PhoneOsType
  brand_slug?: string
  min_price?: number
  max_price?: number
  search?: string
  is_featured?: boolean
  limit?: number
  offset?: number
}

export interface UserPreferences {
  os_type: PreferenceOsType
  brand_preference: BrandPreference
  budget_max: number
  budget_min?: number
  usage_type: UsageType
  priorities: PriorityWeights
  ranking_mode?: RankingMode
  is_generic?: boolean
  is_approximate?: boolean
  target_budget?: number
}

export interface ScoredPhone {
  phone_id: number
  name: string
  slug: string
  brand_name: string
  image_url: string | null
  os_type: PhoneOsType
  lowest_price_ngn: number | null
  prices: CurrentPrice[]
  tags: string[]
  gray_market_risk: GrayMarketRisk
  gray_market_note: string | null
  local_support_note: string | null
  score_battery: number
  score_camera: number
  score_performance: number
  score_build: number
  score_value: number
  final_score: number
  match_percentage: number
  reasons: string[]
  tradeoffs: string[]
}

export interface RecommendationMeta {
  constraint_mode: RecommendationConstraintMode
  confidence: RecommendationConfidence
  recommendation_type: RecommendationType
}

export interface BudgetGapContext {
  brand_name: string
  cheapest_phone_name: string
  cheapest_price_ngn: number
}

export interface RecommendationResult {
  recommendations: ScoredPhone[]
  preferences: UserPreferences
  budget_gap?: BudgetGapContext
  recommendation_meta: RecommendationMeta
}

export interface CompareBody {
  slug_a: string
  slug_b: string
  priorities?: PriorityWeights
}

export interface CompareRow {
  label: string
  phone_a_value: string | number | boolean | null
  phone_b_value: string | number | boolean | null
  winner: string | null
  is_priority_row: boolean
}

export interface CompareResult {
  phone_a: PhoneDetail
  phone_b: PhoneDetail
  rows: CompareRow[]
  overall_winner: string | null
}

export interface VerdictMeta {
  label: VerdictLabel
  headline: string
  subheadline: string
  colour: VerdictColour
  emoji: string
}

export interface PhoneVerdict {
  phone: ScoredPhone
  verdict: VerdictMeta
  budget_status: BudgetStatus
  price_gap_ngn: number | null
}

export interface AnalyzeResult {
  verdict?: PhoneVerdict
  dealbreaker?: {
    reason: DealbreakerReason
    message: string
  }
  alternatives: ScoredPhone[]
}

export interface AnalyzeInput {
  phone_slug: string
  budget: number
  usage_type: Exclude<UsageType, 'general'>
  priorities?: PriorityWeights
}

export interface AgentPresentationAction {
  type:
    | 'view_phone'
    | 'compare_phone'
    | 'view_alternatives'
    | 'analyze_phone'
    | 'check_price'
  label: string
  payload?: Record<string, string | number | boolean | null | string[]>
}

export interface AgentPresentationPhoneItem {
  name: string
  slug: string
  price_ngn: number | null
  image_url: string | null
  match_percentage?: number
  reason?: string
  tag?: string
}

export interface AgentPresentationVerdict {
  label: string
  headline: string
  subheadline: string
  tone: 'positive' | 'neutral' | 'warning' | 'negative'
}

export interface AgentPresentationBudget {
  status: 'within_budget' | 'above_budget' | 'no_price_data' | 'no_budget'
  amount_ngn: number | null
  message: string
}

export interface AgentPresentationComparisonRow {
  label: string
  phone_a_value: string | number | boolean | null
  phone_b_value: string | number | boolean | null
  winner: 'a' | 'b' | 'tie' | null
  is_priority_row: boolean
}

export interface AgentPresentation {
  mode: 'recommend' | 'analyze' | 'compare' | 'lookup'
  title: string
  summary: string
  breakdown?: string
  verdict?: AgentPresentationVerdict
  budget?: AgentPresentationBudget
  reasons: string[]
  tradeoffs: string[]
  primary_phone?: AgentPresentationPhoneItem
  alternatives: AgentPresentationPhoneItem[]
  comparison_rows?: AgentPresentationComparisonRow[]
  actions: AgentPresentationAction[]
}

export interface AgentAmbiguousCandidate {
  id: number
  name: string
  slug: string
  brand_name: string
}

export interface AgentSuccessResponse {
  mode: 'recommend' | 'lookup' | 'analyze' | 'compare' | 'price'
  query_mode?: 'price'
  presentation?: AgentPresentation
  text?: string
  debug?: unknown
}

export interface AgentAmbiguousResponse {
  mode: 'ambiguous'
  query: string
  target?: 'phone_a' | 'phone_b'
  candidates: AgentAmbiguousCandidate[]
}

export type AgentResponse = AgentSuccessResponse | AgentAmbiguousResponse
