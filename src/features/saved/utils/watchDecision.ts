import { PriceAlert, WatchlistItem, WatchlistResponse } from '@/types/domain'

export interface WatchDecisionPlan {
  eyebrow: string
  title: string
  message: string
  actionLabel: string
  action: 'used' | 'buy_wait' | 'compare' | 'watchlist'
}

export interface WatchCompareSuggestion {
  left: WatchlistItem
  right: WatchlistItem
  reason: string
}

export const getWatchFocusedVariantLabel = (item: WatchlistItem) =>
  item.focused_variant?.label?.trim() || null

export const isAlertRelevantToWatchItem = (
  item: WatchlistItem,
  alert: PriceAlert
) => {
  if (alert.phone_id !== item.phone_id) return false
  if (!alert.variant_id) return true

  return alert.variant_id === item.focused_variant?.id
}

export const getRelevantAlertsForWatchItem = (
  item: WatchlistItem,
  alerts: PriceAlert[]
) => alerts.filter((alert) => alert.is_active && isAlertRelevantToWatchItem(item, alert))

export const isWatchItemHighRisk = (item: WatchlistItem) =>
  item.ownership.support_outlook === 'expired' ||
  item.ownership.repair_outlook === 'weak'

export const isWatchItemRecentlyCheaper = (item: WatchlistItem) =>
  typeof item.recent_drop_amount_ngn === 'number' && item.recent_drop_amount_ngn > 0

export const getWatchDecisionPlan = (item: WatchlistItem): WatchDecisionPlan => {
  const highRisk = isWatchItemHighRisk(item)
  const recentlyCheaper = isWatchItemRecentlyCheaper(item)
  const hasAlert = item.alerts.active_alert_count > 0

  if (highRisk) {
    return {
      eyebrow: recentlyCheaper ? 'Risk before price' : 'Ownership check',
      title: recentlyCheaper
        ? 'Risk is high. Do not chase this drop blindly.'
        : 'Check the long-term risk before this becomes a buy.',
      message:
        'Read the used and ownership context before treating this watchlist item as safe.',
      actionLabel: 'Open used guide',
      action: 'used',
    }
  }

  if (recentlyCheaper && hasAlert) {
    return {
      eyebrow: 'Price is moving',
      title: 'Price is moving and you are already covered.',
      message:
        'Use the timing verdict to decide whether this is action-worthy or just noise.',
      actionLabel: 'Read buy or wait',
      action: 'buy_wait',
    }
  }

  if (recentlyCheaper) {
    return {
      eyebrow: 'Fresh movement',
      title: 'This price already moved. Decide whether to act or wait.',
      message:
        'The next step is a timing read, not another blind scroll through the catalog.',
      actionLabel: 'Read buy or wait',
      action: 'buy_wait',
    }
  }

  if (hasAlert) {
    return {
      eyebrow: 'Protected',
      title: 'Protected for now. Let the watch do its job.',
      message:
        'Keep this alert active and compare only when the shortlist gets serious.',
      actionLabel: 'Compare phones',
      action: 'compare',
    }
  }

  return {
    eyebrow: 'Next step',
    title: 'Turn this save into a real watch.',
    message:
      'Add an alert or read the verdict so this does not stay as another forgotten saved phone.',
    actionLabel: 'Read buy or wait',
    action: 'buy_wait',
  }
}

export const getActiveAlertDecisionPlan = (
  item: WatchlistItem | null,
  alert: PriceAlert
): WatchDecisionPlan => {
  if (!item) {
    return {
      eyebrow: 'Alert only',
      title: 'Keep the alert live, then add this phone to Watchlist if it matters.',
      message:
        'The alert exists, but there is no watchlist context yet for ownership or compare guidance.',
      actionLabel: 'Open watchlist',
      action: 'watchlist',
    }
  }

  const current = alert.current_price_ngn ?? item.current_best_price_ngn
  const targetReached =
    typeof current === 'number' && current <= alert.target_price
  const highRisk = isWatchItemHighRisk(item)

  if (targetReached && highRisk) {
    return {
      eyebrow: 'Target hit',
      title: 'The target is hit, but the ownership risk is still high.',
      message:
        'Do not let a good price hide weak repair or support reality.',
      actionLabel: 'Open used guide',
      action: 'used',
    }
  }

  if (targetReached) {
    return {
      eyebrow: 'Target hit',
      title: 'Your target is already in range.',
      message:
        'Use the timing verdict before you leave Decide for a retailer.',
      actionLabel: 'Read buy or wait',
      action: 'buy_wait',
    }
  }

  if (highRisk) {
    return {
      eyebrow: 'Risk check',
      title: 'Keep the alert, but do not ignore the risk profile.',
      message:
        'A future price drop is only useful if the phone still makes sense to own.',
      actionLabel: 'Open used guide',
      action: 'used',
    }
  }

  if (isWatchItemRecentlyCheaper(item)) {
    return {
      eyebrow: 'Market moved',
      title: 'The market is already moving under this alert.',
      message:
        'Check the buy-or-wait case before lowering your target again.',
      actionLabel: 'Read buy or wait',
      action: 'buy_wait',
    }
  }

  return {
    eyebrow: 'Still watching',
    title: 'Let the alert watch, and compare only when the shortlist tightens.',
    message:
      'The clean move is to keep protection on and avoid forced decisions.',
    actionLabel: 'Compare phones',
    action: 'compare',
  }
}

export const buildWatchNote = (item: WatchlistItem) => {
  if (isWatchItemHighRisk(item)) {
    return 'Ownership risk is the first thing to resolve before you chase price.'
  }

  if (isWatchItemRecentlyCheaper(item)) {
    return 'This one recently got cheaper, so it deserves a timing check.'
  }

  if (item.alerts.active_alert_count > 0) {
    return 'This phone already has alert coverage, so you can wait cleaner.'
  }

  return 'Saved, but not protected yet. Add an alert or read the verdict next.'
}

export const getWatchlistCompareSuggestions = (
  items: WatchlistItem[]
): WatchCompareSuggestion[] => {
  const priced = items
    .filter((item) => typeof item.current_best_price_ngn === 'number')
    .sort((a, b) => (a.current_best_price_ngn ?? 0) - (b.current_best_price_ngn ?? 0))

  const suggestions: WatchCompareSuggestion[] = []

  for (let index = 0; index < priced.length; index += 1) {
    const left = priced[index]
    const right = priced
      .slice(index + 1)
      .find((candidate) => {
        const leftPrice = left.current_best_price_ngn ?? 0
        const rightPrice = candidate.current_best_price_ngn ?? 0
        const gap = Math.abs(leftPrice - rightPrice)
        const max = Math.max(leftPrice, rightPrice, 1)

        return gap <= 120_000 || gap / max <= 0.18
      })

    if (right) {
      suggestions.push({
        left,
        right,
        reason:
          left.brand_name === right.brand_name
            ? 'Same brand, similar shortlist stage. This is a good head-to-head before you act.'
            : 'Close enough in price to deserve a direct head-to-head.',
      })
    }

    if (suggestions.length >= 3) break
  }

  return suggestions
}

export const getPrimaryCompareAction = (
  item: WatchlistItem,
  suggestions: WatchCompareSuggestion[]
) =>
  suggestions.find(
    (suggestion) =>
      suggestion.left.phone_id === item.phone_id || suggestion.right.phone_id === item.phone_id
  ) ?? null

export const recomputeWatchlistSummary = (
  items: WatchlistItem[],
  generatedAt: string
): WatchlistResponse => ({
  generated_at: generatedAt,
  items,
  summary: {
    saved_count: items.length,
    alert_covered_count: items.filter((item) => item.alerts.active_alert_count > 0).length,
    recently_cheaper_count: items.filter(isWatchItemRecentlyCheaper).length,
    unprotected_count: items.filter((item) => item.alerts.active_alert_count === 0).length,
  },
})
