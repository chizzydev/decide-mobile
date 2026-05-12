import { Linking, Text, View } from 'react-native'
import { useRouter } from 'expo-router'

import { AppButton } from '@/components/ui/AppButton'
import { InlinePill } from '@/components/ui/InlinePill'
import { SurfaceCard } from '@/components/ui/SurfaceCard'
import { theme } from '@/constants/theme'
import type { MarketplaceLeadItem } from '@/types/domain'
import { formatCompactNaira, formatFullNaira } from '@/utils/formatNaira'

interface MarketplaceLeadFeedProps {
  offers?: MarketplaceLeadItem[] | null
  title?: string
  description?: string
  compact?: boolean
  status?: 'ready' | 'empty' | 'unavailable'
}

const qualityLabel: Record<NonNullable<MarketplaceLeadItem['deal_quality']>, string> = {
  strong_lead: 'Strong lead',
  fair_lead: 'Fair lead',
  context_only: 'Context only',
  risky: 'High risk',
}

const getVariantLabel = (offer: MarketplaceLeadItem) => {
  if (offer.variant_label) return offer.variant_label

  const parts = [
    offer.variant_storage_gb ? `${offer.variant_storage_gb}GB` : null,
    offer.variant_ram_gb ? `${offer.variant_ram_gb}GB RAM` : null,
  ].filter(Boolean)

  return parts.length ? parts.join(' / ') : null
}

const formatRelativeTime = (value?: string | null) => {
  if (!value) return 'recently'

  const timestamp = Date.parse(value)
  if (Number.isNaN(timestamp)) return 'recently'

  const diffMinutes = Math.max(0, Math.round((Date.now() - timestamp) / 60_000))
  if (diffMinutes < 1) return 'just now'
  if (diffMinutes < 60) return `${diffMinutes} min ago`

  const diffHours = Math.round(diffMinutes / 60)
  if (diffHours < 24) return `${diffHours} hr${diffHours === 1 ? '' : 's'} ago`

  const diffDays = Math.round(diffHours / 24)
  return `${diffDays} day${diffDays === 1 ? '' : 's'} ago`
}

const getMovementLabel = (offer: MarketplaceLeadItem) => {
  if (!offer.previous_price_ngn || offer.previous_price_ngn <= 0) return null

  const amount = offer.previous_price_ngn - offer.price_ngn
  if (amount > 0) return `Down ${formatCompactNaira(amount)}`
  if (amount < 0) return `Up ${formatCompactNaira(Math.abs(amount))}`
  return 'No Jiji move'
}

const getRiskTone = (risk?: MarketplaceLeadItem['risk_level']) => {
  if (risk === 'low') return theme.colors.success
  if (risk === 'high') return theme.colors.error
  return theme.colors.warning
}

const MarketplaceLeadCard = ({ offer }: { offer: MarketplaceLeadItem }) => {
  const router = useRouter()
  const variantLabel = getVariantLabel(offer)
  const riskLevel = offer.risk_level ?? 'medium'
  const dealQuality = offer.deal_quality ?? 'context_only'
  const movement = getMovementLabel(offer)
  const reasonLabels =
    Array.isArray(offer.reason_labels) && offer.reason_labels.length > 0
      ? offer.reason_labels
      : ['Marketplace price context', 'Inspect the exact phone first', 'Use a safe handoff before paying']

  return (
    <SurfaceCard
      style={{
        gap: theme.spacing.md,
        borderColor: '#FCD34D',
        backgroundColor: '#FFFBEB',
      }}
    >
      <View style={{ gap: theme.spacing.xs }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: theme.spacing.sm }}>
          <View style={{ flex: 1, gap: 3 }}>
            <Text
              style={{
                color: theme.colors.inkMuted,
                fontSize: 11,
                fontWeight: '900',
                letterSpacing: 1,
                textTransform: 'uppercase',
              }}
            >
              {offer.brand_name}
            </Text>
            <Text style={{ color: theme.colors.ink, fontSize: 19, fontWeight: '900', lineHeight: 24 }}>
              {offer.phone_name}
            </Text>
            {variantLabel ? (
              <Text
                style={{
                  color: theme.colors.accentBrand,
                  fontSize: 12,
                  fontWeight: '900',
                  letterSpacing: 1,
                  textTransform: 'uppercase',
                }}
              >
                {variantLabel}
              </Text>
            ) : null}
          </View>
          <Text
            style={{
              color: getRiskTone(riskLevel),
              fontSize: 11,
              fontWeight: '900',
              letterSpacing: 1,
              textTransform: 'uppercase',
            }}
          >
            {riskLevel} risk
          </Text>
        </View>

        <SurfaceCard
          style={{
            gap: 4,
            borderColor: '#FDE68A',
            backgroundColor: '#FFFBEB',
          }}
        >
          <Text style={{ color: '#92400E', fontSize: 24, fontWeight: '900' }}>
            {formatFullNaira(offer.price_ngn)}
          </Text>
          <Text style={{ color: '#92400E', fontSize: 12 }}>
            {offer.location ?? 'Location not shown'} - synced {formatRelativeTime(offer.scraped_at)}
          </Text>
          {offer.trusted_price_ngn ? (
            <Text style={{ color: '#92400E', fontSize: 12, fontWeight: '700' }}>
              Trusted-store context: {formatCompactNaira(offer.trusted_price_ngn)}
            </Text>
          ) : null}
        </SurfaceCard>

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.xs }}>
          {movement ? <InlinePill label={movement} tone="accent" /> : null}
          <InlinePill label={qualityLabel[dealQuality]} tone="accent" />
          <InlinePill label={`${Math.round(offer.confidence_score)}% match`} tone="muted" />
        </View>

        <View style={{ gap: 4 }}>
          {reasonLabels.slice(0, 3).map((reason) => (
            <Text key={reason} style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 19 }}>
              - {reason}
            </Text>
          ))}
        </View>

        <Text style={{ color: '#92400E', fontSize: 13, lineHeight: 20 }}>
          {offer.buyer_note ??
            'Treat this as a marketplace lead only. Inspect the phone and seller before money moves.'}
        </Text>
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm }}>
        <AppButton
          variant="ghost"
          onPress={() =>
            router.push({ pathname: '/phones/[slug]', params: { slug: offer.phone_slug } } as never)
          }
        >
          View Decide page
        </AppButton>
        <AppButton variant="secondary" onPress={() => void Linking.openURL(offer.url)}>
          Open Jiji listing
        </AppButton>
      </View>
    </SurfaceCard>
  )
}

export const MarketplaceLeadFeed = ({
  offers,
  title = 'Jiji marketplace intelligence',
  description = 'Separate used-market leads for bargain hunters. Jumia and Slot remain trusted retail truth.',
  compact = false,
  status = offers?.length ? 'ready' : 'empty',
}: MarketplaceLeadFeedProps) => {
  const router = useRouter()
  const visibleOffers = offers ?? []
  const displayedOffers = compact ? visibleOffers.slice(0, 3) : visibleOffers
  const isReady = status === 'ready' && visibleOffers.length > 0

  return (
    <SurfaceCard
      style={{
        gap: theme.spacing.md,
        borderColor: '#FCD34D',
        backgroundColor: '#FFFBEB',
      }}
    >
      <View style={{ gap: theme.spacing.xs }}>
        <Text
          style={{
            color: '#92400E',
            fontSize: 11,
            fontWeight: '900',
            letterSpacing: 1.8,
            textTransform: 'uppercase',
          }}
        >
          Marketplace lane
        </Text>
        <Text style={{ color: theme.colors.ink, fontSize: 24, fontWeight: '900', lineHeight: 29 }}>
          {title}
        </Text>
        <Text style={{ color: '#92400E', fontSize: 14, lineHeight: 21 }}>{description}</Text>
      </View>

      {isReady ? (
        <View style={{ gap: theme.spacing.sm }}>
          {displayedOffers.map((offer) => (
            <MarketplaceLeadCard key={offer.id} offer={offer} />
          ))}
        </View>
      ) : (
        <SurfaceCard style={{ gap: theme.spacing.sm, borderColor: '#FDE68A', backgroundColor: '#FFFFFF' }}>
          <Text
            style={{
              color: '#92400E',
              fontSize: 11,
              fontWeight: '900',
              letterSpacing: 1,
              textTransform: 'uppercase',
            }}
          >
            {status === 'unavailable' ? 'Marketplace feed unavailable' : 'Marketplace radar waiting'}
          </Text>
          <Text style={{ color: theme.colors.ink, fontSize: 18, fontWeight: '900' }}>
            {status === 'unavailable'
              ? 'Jiji leads are not connected in this running build yet'
              : 'No Jiji bargain leads in this pass yet'}
          </Text>
          <Text style={{ color: '#92400E', fontSize: 13, lineHeight: 20 }}>
            Decide keeps this separate from trusted Jumia and Slot pricing. When a useful Jiji lead lands, it will show quality, risk, and what to inspect before paying.
          </Text>
        </SurfaceCard>
      )}

      <SurfaceCard style={{ gap: 4, borderColor: '#FDE68A', backgroundColor: '#FFFFFFCC' }}>
        <Text
          style={{
            color: '#92400E',
            fontSize: 11,
            fontWeight: '900',
            letterSpacing: 1,
            textTransform: 'uppercase',
          }}
        >
          Safety rule
        </Text>
        <Text style={{ color: '#92400E', fontSize: 13, lineHeight: 20 }}>
          Do not pay first. Inspect the phone, seller, IMEI, condition, and handoff before money moves.
        </Text>
      </SurfaceCard>

      <AppButton variant="secondary" onPress={() => router.push('/deals' as never)}>
        Open market radar
      </AppButton>
    </SurfaceCard>
  )
}
