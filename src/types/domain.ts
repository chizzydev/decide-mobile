export type PreferenceOsType = 'android' | 'ios' | 'any'
export type PhoneOsType = 'android' | 'ios'
export type StoreType = 'jumia' | 'slot' | 'jiji'
export type GrayMarketRisk = 'low' | 'medium' | 'high'
export type LocalSupportQuality = 'good' | 'fair' | 'poor'

export type BrandPreference = string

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

export interface WatchlistAlertSignals {
  active_alert_count: number
  nearest_target_price: number | null
  nearest_alert_store: StoreType | null
}

export interface WatchlistOwnershipSignals {
  support_outlook: SupportOutlook
  repair_outlook: RepairSupportOutlook
  resale_outlook: ResaleOutlook
}

export interface WatchlistFocusedVariant {
  id: number | null
  label: string | null
  ram_gb: number | null
  storage_gb: number | null
  is_default: boolean
}

export interface WatchlistItem {
  saved_entry_id: string
  saved_at: string
  phone_id: number
  phone_name: string
  phone_slug: string
  brand_name: string
  image_url: string | null
  current_best_price_ngn: number | null
  freshest_price_at: string | null
  recent_drop_amount_ngn: number | null
  recent_drop_percent: number | null
  recent_drop_store: StoreType | null
  alerts: WatchlistAlertSignals
  ownership: WatchlistOwnershipSignals
  focused_variant: WatchlistFocusedVariant | null
}

export interface WatchlistSummary {
  saved_count: number
  alert_covered_count: number
  recently_cheaper_count: number
  unprotected_count: number
}

export interface WatchlistResponse {
  generated_at: string
  summary: WatchlistSummary
  items: WatchlistItem[]
}

export interface CurrentPrice {
  store: StoreType
  price_ngn: number
  url: string | null
  in_stock: boolean
  scraped_at: string
  variant_id?: number | null
  variant_label?: string | null
  variant_ram_gb?: number | null
  variant_storage_gb?: number | null
}

export type MarketplaceSource = 'jiji'

export interface MarketplaceOffer {
  id: number
  phone_id: number
  variant_id: number | null
  source: MarketplaceSource
  listing_title: string
  price_ngn: number
  url: string
  location: string | null
  condition_label: string | null
  seller_type: string | null
  confidence_score: number
  trust_label: string
  deal_quality?: 'strong_lead' | 'fair_lead' | 'context_only' | 'risky'
  risk_level?: 'low' | 'medium' | 'high'
  buyer_note?: string | null
  reason_labels?: string[] | null
  safe_buying_steps?: string[] | null
  previous_price_ngn?: number | null
  is_active: boolean
  scraped_at: string
}

export interface MarketplaceLeadItem extends MarketplaceOffer {
  phone_name: string
  phone_slug: string
  brand_name: string
  os_type: PhoneOsType
  image_url: string | null
  variant_label: string | null
  variant_ram_gb: number | null
  variant_storage_gb: number | null
  trusted_price_ngn: number | null
}

export interface MarketplaceLeadsResponse {
  source: MarketplaceSource
  generated_at: string
  count: number
  summary: {
    strong_leads: number
    fair_leads: number
    high_risk_leads: number
  }
  offers: MarketplaceLeadItem[]
  note: string
  safety_note: string
}

export interface PhoneMarketplaceOffersResponse {
  phone_id: number
  phone_name: string
  source: MarketplaceSource
  count: number
  offers: MarketplaceOffer[]
  note: string
}

export interface PhoneVariant {
  id: number
  phone_id: number
  label: string
  ram_gb: number | null
  storage_gb: number | null
  is_default: boolean
  is_active: boolean
  prices: CurrentPrice[]
}

export interface PriceAlert {
  id: number
  phone_id: number
  user_id?: string | null
  phone_name: string
  phone_slug?: string | null
  variant_id?: number | null
  variant_label?: string | null
  variant_ram_gb?: number | null
  variant_storage_gb?: number | null
  email: string
  target_price: number
  store: StoreType | null
  nearby_deals_enabled?: boolean
  marketplace_alerts_enabled?: boolean
  max_above_target_percent?: number
  is_active: boolean
  triggered_at: string | null
  created_at: string
  current_price_ngn?: number | null
  current_price_fresh_at?: string | null
}

export interface CreatePriceAlertInput {
  phone_id: number
  variant_id?: number
  target_price: number
  store?: StoreType
  nearby_deals_enabled?: boolean
  marketplace_alerts_enabled?: boolean
  max_above_target_percent?: number
}

export interface AlertEntitlement {
  plan: 'free' | 'premium'
  label: string
  max_active_alerts: number
  max_creations_per_24h: number
  min_seconds_between_creations: number
  marketplace_alerts_enabled: boolean
  smart_nearby_alerts_enabled: boolean
  max_smart_notifications_per_alert_per_week: number
  default_max_above_target_percent: number
}

export interface AlertPremiumCheckout {
  plan: 'premium'
  label: string
  reference: string
  checkout_url: string
  amount_ngn: number
  currency: 'NGN'
  duration_days: number
}

export type EditorialTone = 'positive' | 'neutral' | 'warning' | 'negative'
export type PricePosition = 'near_low' | 'mid_range' | 'near_high' | 'unknown'
export type SupportOutlook = 'strong' | 'good' | 'limited' | 'expired' | 'unknown'
export type RepairSupportOutlook = 'strong' | 'fair' | 'weak' | 'unknown'
export type ResaleOutlook = 'strong' | 'fair' | 'weak' | 'unknown'
export type BuyNowWaitLabel =
  | 'buy_now'
  | 'buy_if_needed'
  | 'wait_for_better_price'
  | 'wait'
  | 'skip'
export type StillWorthItLabel =
  | 'still_worth_it'
  | 'worth_it_if_discounted'
  | 'aging_fast'
  | 'not_worth_it'

export interface EditorialPhoneSummary {
  id: number
  name: string
  slug: string
  brand_name: string
  image_url: string | null
  released_year: number | null
}

export interface EditorialVerdict<TLabel extends string> {
  label: TLabel
  headline: string
  summary: string
  tone: EditorialTone
}

export interface EditorialPriceSignal {
  current_best_price_ngn: number | null
  historical_low_price_ngn: number | null
  historical_high_price_ngn: number | null
  price_position: PricePosition
  tracked_days: number
  tracked_store_count: number
  recent_drop_count: number
  strongest_recent_drop_ngn: number | null
  strongest_recent_drop_percent: number | null
  freshest_scraped_at: string | null
  summary: string
}

export interface LongevitySignal {
  years_since_release: number | null
  estimated_years_of_support_left: number | null
  support_outlook: SupportOutlook
  summary: string
}

export interface RepairSupportSignal {
  outlook: RepairSupportOutlook
  summary: string
}

export interface ResaleValueSignal {
  outlook: ResaleOutlook
  summary: string
}

export interface BuyNowWaitResponse {
  phone: EditorialPhoneSummary
  verdict: EditorialVerdict<BuyNowWaitLabel>
  reasons: string[]
  tradeoffs: string[]
  price_signal: EditorialPriceSignal
  longevity_signal: LongevitySignal
  repair_support_signal: RepairSupportSignal
  resale_value_signal: ResaleValueSignal
  generated_at: string
}

export interface StillWorthItResponse {
  phone: EditorialPhoneSummary
  verdict: EditorialVerdict<StillWorthItLabel>
  reasons: string[]
  tradeoffs: string[]
  price_signal: EditorialPriceSignal
  longevity_signal: LongevitySignal
  repair_support_signal: RepairSupportSignal
  resale_value_signal: ResaleValueSignal
  generated_at: string
}

export interface PriceHistoryPoint {
  price_ngn: number
  in_stock: boolean
  scraped_at: string
}

export interface StorePriceHistorySeries {
  store: StoreType
  current_price_ngn: number | null
  previous_price_ngn: number | null
  change_amount_ngn: number | null
  change_percent: number | null
  freshest_scraped_at: string | null
  points: PriceHistoryPoint[]
}

export interface PhonePriceHistoryVariantOption {
  id: number
  label: string
  is_default: boolean
  tracked_store_count: number
  current_best_price_ngn: number | null
}

export interface PhonePriceHistoryResponse {
  phone_id: number
  phone_name: string
  phone_slug: string
  brand_name: string
  image_url: string | null
  days: number
  selected_variant_id: number | null
  selected_variant_label: string | null
  available_variants: PhonePriceHistoryVariantOption[]
  series: StorePriceHistorySeries[]
  summary: {
    lowest_current_price_ngn: number | null
    highest_current_price_ngn: number | null
    tracked_store_count: number
    freshest_scraped_at: string | null
  }
}

export interface PriceDropRadarFilters {
  limit: number
  os_type?: PhoneOsType
  brand_slug?: string
  max_price?: number
  min_drop_ngn?: number
}

export interface PriceDropRadarItem {
  phone_id: number
  phone_name: string
  phone_slug: string
  brand_name: string
  image_url: string | null
  variant_id: number | null
  variant_label: string | null
  variant_ram_gb: number | null
  variant_storage_gb: number | null
  store: StoreType
  current_price_ngn: number
  previous_price_ngn: number
  change_amount_ngn: number
  change_percent: number | null
  url: string | null
  in_stock: boolean
  scraped_at: string
  previous_scraped_at: string | null
  ownership: {
    longevity_signal: LongevitySignal
    repair_support_signal: RepairSupportSignal
    resale_value_signal: ResaleValueSignal
  } | null
}

export interface PriceDropRadarResponse {
  filters: PriceDropRadarFilters
  generated_at: string
  deals: PriceDropRadarItem[]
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
  variants?: PhoneVariant[]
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
  left_variant_id?: number
  right_variant_id?: number
  priorities?: PriorityWeights
}

export interface CompareRow {
  label: string
  phone_a_value: string | number | boolean | null
  phone_b_value: string | number | boolean | null
  winner: string | null
  is_priority_row: boolean
}

export type CompareDecisionMode = 'clear' | 'close' | 'cross_os_context'

export interface CompareDecisionContext {
  mode: CompareDecisionMode
  is_cross_os: boolean
  overall_winner: string | null
  score_a: number
  score_b: number
  row_score_a: number
  row_score_b: number
  category_wins_a: string[]
  category_wins_b: string[]
  note: string | null
}

export interface CompareResult {
  phone_a: PhoneDetail
  phone_b: PhoneDetail
  rows: CompareRow[]
  overall_winner: string | null
  decision_context: CompareDecisionContext
  summary?: {
    headline: string
    subheadline: string
    strengths_a: string[]
    strengths_b: string[]
  }
  ownership?: {
    phone_a: {
      longevity_signal: LongevitySignal
      repair_support_signal: RepairSupportSignal
      resale_value_signal: ResaleValueSignal
    }
    phone_b: {
      longevity_signal: LongevitySignal
      repair_support_signal: RepairSupportSignal
      resale_value_signal: ResaleValueSignal
    }
  }
  focused_variants?: {
    phone_a: {
      id: number | null
      label: string | null
      ram_gb: number | null
      storage_gb: number | null
      is_default: boolean
      prices: CurrentPrice[]
    }
    phone_b: {
      id: number | null
      label: string | null
      ram_gb: number | null
      storage_gb: number | null
      is_default: boolean
      prices: CurrentPrice[]
    }
  }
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

export interface AgentPresentationComparisonSubject {
  side: 'a' | 'b'
  name: string
  slug: string
  variant_label?: string | null
  image_url?: string | null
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
  comparison_subjects?: AgentPresentationComparisonSubject[]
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
