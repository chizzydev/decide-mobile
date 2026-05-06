import { Link } from 'expo-router'
import { memo } from 'react'
import { Pressable, Text, View } from 'react-native'

import { SavePhoneButton } from '@/components/phone/SyncedSavePhoneButton'
import { PhoneThumbnail } from '@/components/phone/PhoneThumbnail'
import { AppButton } from '@/components/ui/AppButton'
import { InlinePill } from '@/components/ui/InlinePill'
import { theme } from '@/constants/theme'
import { useCompareStore } from '@/features/compare/state/compare-store'
import { PhoneSummary } from '@/types/domain'
import { formatCompactNaira } from '@/utils/formatNaira'
import { formatGb, formatHz, formatMah, formatMp } from '@/utils/formatSpecs'
import { getFreshestScrapedAt, getPriceFreshness, PriceFreshnessTone } from '@/utils/priceFreshness'

interface CatalogParityPhoneCardProps {
  phone: PhoneSummary & { lowest_price_ngn?: number | null }
  caption?: string
}

const SpecPill = ({ label, value }: { label: string; value: string }) => (
  <View
    style={{
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: theme.radii.md,
      borderWidth: 1,
      borderColor: theme.colors.stroke,
      backgroundColor: theme.colors.surfaceHigh,
    }}
  >
    <Text
      style={{
        color: theme.colors.inkMuted,
        fontSize: 10,
        fontWeight: '700',
        textTransform: 'uppercase',
      }}
    >
      {label}
    </Text>
    <Text style={{ color: theme.colors.inkSoft, fontSize: 11, fontWeight: '600' }}>{value}</Text>
  </View>
)

const mapPhoneToComparePhone = (phone: PhoneSummary) => ({
  id: phone.id,
  slug: phone.slug,
  name: phone.name,
  image_url: phone.image_url,
  brand_name: phone.brand_name,
  os_type: phone.os_type,
})

const freshnessToneColor: Record<PriceFreshnessTone, string> = {
  fresh: theme.colors.success,
  aging: theme.colors.warning,
  stale: theme.colors.error,
}

const CatalogParityPhoneCardComponent = ({
  phone,
  caption,
}: CatalogParityPhoneCardProps) => {
  const addPhone = useCompareStore((state) => state.addPhone)
  const removePhone = useCompareStore((state) => state.removePhone)
  const isInTray = useCompareStore((state) => state.isInTray(phone.slug))
  const isTrayFull = useCompareStore((state) => state.isTrayFull())

  const lowestPrice =
    phone.lowest_price_ngn ??
    (phone.prices.length > 0 ? Math.min(...phone.prices.map((price) => price.price_ngn)) : null)
  const trustedStores = Array.from(new Set(phone.prices.map((price) => price.store))).filter(Boolean)
  const freshness = getPriceFreshness(getFreshestScrapedAt(phone.prices))

  const specPills = [
    { label: 'Battery', value: formatMah(phone.battery_mah) },
    { label: 'Camera', value: formatMp(phone.main_camera_mp) },
    { label: 'RAM', value: formatGb(phone.ram_gb) },
    {
      label: 'Display',
      value:
        phone.refresh_rate_hz && phone.refresh_rate_hz >= 90
          ? formatHz(phone.refresh_rate_hz)
          : null,
    },
  ].filter((value): value is { label: string; value: string } => Boolean(value.value))

  const canAddToTray = !isTrayFull || isInTray

  return (
    <View
      style={{
        overflow: 'hidden',
        borderRadius: theme.radii.xl,
        borderWidth: 1,
        borderColor: phone.is_featured ? '#2DD4BF55' : theme.colors.stroke,
        backgroundColor: theme.colors.surface,
      }}
    >
      {phone.is_featured ? (
        <View style={{ height: 3, backgroundColor: theme.colors.accentBrand }} />
      ) : null}

      <Link href={{ pathname: '/phones/[slug]', params: { slug: phone.slug } }} asChild>
        <Pressable style={({ pressed }) => ({ opacity: pressed ? 0.96 : 1 })}>
          <View
            style={{
              minHeight: 176,
              alignItems: 'center',
              justifyContent: 'center',
              paddingHorizontal: theme.spacing.md,
              paddingVertical: theme.spacing.lg,
              backgroundColor: phone.is_featured
                ? theme.colors.accentSubtle
                : theme.colors.surfaceHigh,
            }}
          >
            <PhoneThumbnail
              imageUrl={phone.image_url}
              name={phone.name}
              size={108}
              featured={phone.is_featured}
            />

            <View
              style={{
                position: 'absolute',
                top: theme.spacing.sm,
                left: theme.spacing.sm,
                flexDirection: 'row',
                gap: theme.spacing.xs,
              }}
            >
              {phone.is_featured ? <InlinePill label="Featured" tone="accent" /> : null}
            </View>

            {phone.has_5g ? (
              <View
                style={{
                  position: 'absolute',
                  top: theme.spacing.sm,
                  right: theme.spacing.sm,
                }}
              >
                <InlinePill label="5G" tone="muted" />
              </View>
            ) : null}

            <View
              style={{
                position: 'absolute',
                right: theme.spacing.sm,
                bottom: theme.spacing.sm,
              }}
            >
              <SavePhoneButton
                phoneId={phone.id}
                phoneName={phone.name}
                variant="floating"
              />
            </View>
          </View>

          <View style={{ padding: theme.spacing.md, gap: theme.spacing.sm }}>
            <View style={{ gap: 4 }}>
              <Text
                style={{
                  color: theme.colors.inkMuted,
                  fontSize: 12,
                  fontWeight: '700',
                  letterSpacing: 0.4,
                  textTransform: 'uppercase',
                }}
              >
                {phone.brand_name}
              </Text>
              <Text
                numberOfLines={2}
                style={{
                  color: theme.colors.ink,
                  fontSize: 16,
                  fontWeight: '800',
                  lineHeight: 22,
                }}
              >
                {phone.name}
              </Text>
            </View>

            {specPills.length > 0 ? (
              <View
                style={{
                  flexDirection: 'row',
                  flexWrap: 'wrap',
                  gap: theme.spacing.xs,
                }}
              >
                {specPills.slice(0, 4).map((spec) => (
                  <SpecPill
                    key={`${spec.label}-${spec.value}`}
                    label={spec.label}
                    value={spec.value}
                  />
                ))}
              </View>
            ) : null}

            {phone.tags.length > 0 ? (
              <View
                style={{
                  flexDirection: 'row',
                  flexWrap: 'wrap',
                  gap: theme.spacing.xs,
                }}
              >
                {phone.tags.slice(0, 2).map((tag) => (
                  <InlinePill key={tag} label={tag} />
                ))}
                {phone.tags.length > 2 ? (
                  <InlinePill label={`+${phone.tags.length - 2}`} tone="muted" />
                ) : null}
              </View>
            ) : null}

            {phone.review_count > 0 ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Text
                  style={{
                    color: theme.colors.inkMuted,
                    fontSize: 12,
                    fontWeight: '700',
                  }}
                >
                  Rating
                </Text>
                <Text style={{ color: theme.colors.inkSoft, fontSize: 12 }}>
                  {phone.average_rating.toFixed(1)} ({phone.review_count} reviews)
                </Text>
              </View>
            ) : null}

            <View
              style={{
                paddingTop: theme.spacing.sm,
                borderTopWidth: 1,
                borderTopColor: theme.colors.stroke,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: theme.spacing.sm,
              }}
            >
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={{ color: theme.colors.ink, fontSize: 18, fontWeight: '800' }}>
                  {formatCompactNaira(lowestPrice)}
                </Text>
                <Text style={{ color: theme.colors.inkSoft, fontSize: 12 }}>
                  {trustedStores.length > 0
                    ? `Trusted ${trustedStores.join('/')} price`
                    : 'No trusted store price yet'}
                </Text>
                {phone.prices.length === 0 ? (
                  <Text style={{ color: theme.colors.inkMuted, fontSize: 11, lineHeight: 16 }}>
                    Check the details page for Jiji/marketplace context if available.
                  </Text>
                ) : (
                  <Text
                    style={{
                      color: freshnessToneColor[freshness.tone],
                      fontSize: 11,
                      fontWeight: '800',
                      textTransform: 'uppercase',
                    }}
                  >
                    {freshness.label}
                  </Text>
                )}
              </View>

              <InlinePill
                label={
                  phone.gray_market_risk === 'low'
                    ? 'Low risk'
                    : phone.gray_market_risk === 'medium'
                      ? 'Verify first'
                      : 'Gray market'
                }
                tone={phone.gray_market_risk === 'low' ? 'accent' : 'muted'}
              />
            </View>

            {caption ? (
              <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
                {caption}
              </Text>
            ) : null}

            {phone.local_support_note ? (
              <Text style={{ color: theme.colors.inkSoft, fontSize: 12, lineHeight: 18 }}>
                <Text style={{ color: theme.colors.ink, fontWeight: '700' }}>
                  Local support:{' '}
                </Text>
                {phone.local_support_note}
              </Text>
            ) : null}
          </View>
        </Pressable>
      </Link>

      <View style={{ paddingHorizontal: theme.spacing.md, paddingBottom: theme.spacing.md }}>
        <AppButton
          variant={isInTray ? 'secondary' : 'ghost'}
          fullWidth
          disabled={!canAddToTray}
          onPress={() =>
            isInTray ? removePhone(phone.slug) : addPhone(mapPhoneToComparePhone(phone))
          }
        >
          {isInTray ? 'In comparison' : 'Compare'}
        </AppButton>
      </View>
    </View>
  )
}

export const CatalogParityPhoneCard = memo(CatalogParityPhoneCardComponent)
