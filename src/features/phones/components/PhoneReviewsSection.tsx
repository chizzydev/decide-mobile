import { useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { Pressable, Text, View } from 'react-native'

import { flagPhoneReview, getPhoneReviews } from '@/api/reviews'
import { EmptyState, ErrorState, LoadingState } from '@/components/feedback/FeedbackStates'
import { SurfaceCard } from '@/components/ui/SurfaceCard'
import { getMobileCapabilityCopy } from '@/config/mobileCapabilities'
import { theme } from '@/constants/theme'

const StarRating = ({ rating }: { rating: number }) => {
  const rounded = Math.round(rating)

  return (
    <View style={{ flexDirection: 'row', gap: 2 }}>
      {Array.from({ length: 5 }).map((_, index) => (
        <Text
          key={index}
          style={{
            color: index < rounded ? '#F59E0B' : theme.colors.strokeStrong,
            fontSize: 13,
            lineHeight: 16,
          }}
        >
          ★
        </Text>
      ))}
    </View>
  )
}

const formatReviewDate = (value: string) =>
  new Date(value).toLocaleDateString('en-NG', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })

export const PhoneReviewsSection = ({
  phoneId,
}: {
  phoneId: number
}) => {
  const [flagged, setFlagged] = useState<Set<string>>(new Set())
  const reviewCapability = getMobileCapabilityCopy('review_write', false)

  const reviewsQuery = useQuery({
    queryKey: ['phone-reviews', phoneId],
    queryFn: () => getPhoneReviews(phoneId),
  })

  const flagMutation = useMutation({
    mutationFn: flagPhoneReview,
    onSuccess: (_, reviewId) => {
      setFlagged((previous) => new Set(previous).add(reviewId))
    },
  })

  return (
    <View style={{ gap: theme.spacing.md }}>
      <View style={{ gap: 4 }}>
        <Text style={{ color: theme.colors.ink, fontSize: 18, fontWeight: '800' }}>
          User Reviews
        </Text>
        {reviewsQuery.data && reviewsQuery.data.count > 0 ? (
          <SurfaceCard
            style={{
              gap: theme.spacing.xs,
              borderColor: theme.colors.stroke,
              backgroundColor: theme.colors.surface,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm }}>
              <StarRating rating={reviewsQuery.data.average} />
              <Text style={{ color: theme.colors.ink, fontSize: 16, fontWeight: '800' }}>
                {reviewsQuery.data.average.toFixed(1)}
              </Text>
              <Text style={{ color: theme.colors.inkMuted, fontSize: 13 }}>
                from {reviewsQuery.data.count} {reviewsQuery.data.count === 1 ? 'review' : 'reviews'}
              </Text>
            </View>
            <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
              Real owner feedback helps you sanity-check Decide scores against daily use.
            </Text>
          </SurfaceCard>
        ) : (
          <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
            {reviewCapability.message}
          </Text>
        )}
      </View>

      <SurfaceCard style={{ gap: theme.spacing.xs }}>
        <Text style={{ color: theme.colors.ink, fontSize: 15, fontWeight: '800' }}>
          {reviewCapability.title}
        </Text>
        <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
          {reviewCapability.message}
        </Text>
      </SurfaceCard>

      {reviewsQuery.isLoading ? (
        <SurfaceCard style={{ gap: theme.spacing.xs }}>
          <Text style={{ color: theme.colors.ink, fontSize: 15, fontWeight: '700' }}>
            Loading reviews...
          </Text>
          <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
            Pulling the latest approved reviews for this phone.
          </Text>
        </SurfaceCard>
      ) : reviewsQuery.isError ? (
        <SurfaceCard
          style={{
            gap: theme.spacing.xs,
            borderColor: '#FECACA',
            backgroundColor: theme.colors.errorSubtle,
          }}
        >
          <Text style={{ color: theme.colors.error, fontSize: 15, fontWeight: '800' }}>
            Could not load reviews
          </Text>
          <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
            {(reviewsQuery.error as Error).message}
          </Text>
        </SurfaceCard>
      ) : reviewsQuery.data && reviewsQuery.data.reviews.length > 0 ? (
        <View style={{ gap: theme.spacing.md }}>
          {reviewsQuery.data.reviews.map((review) => {
            const isFlagged = flagged.has(review.id)
            const isFlagging = flagMutation.isPending && flagMutation.variables === review.id

            return (
              <SurfaceCard key={review.id} style={{ gap: theme.spacing.sm }}>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'flex-start',
                    justifyContent: 'space-between',
                    gap: theme.spacing.sm,
                  }}
                >
                  <View style={{ flex: 1, gap: 4 }}>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.xs }}>
                      <Text style={{ color: theme.colors.ink, fontSize: 13, fontWeight: '700' }}>
                        {review.user_display_name ?? 'Anonymous'}
                      </Text>
                      <Text style={{ color: theme.colors.inkMuted, fontSize: 12 }}>
                        {formatReviewDate(review.created_at)}
                      </Text>
                    </View>
                    <StarRating rating={review.rating} />
                  </View>

                  {!isFlagged ? (
                    <Pressable onPress={() => flagMutation.mutate(review.id)} disabled={isFlagging}>
                      <Text style={{ color: theme.colors.inkMuted, fontSize: 12, fontWeight: '700' }}>
                        {isFlagging ? 'Reporting...' : 'Report'}
                      </Text>
                    </Pressable>
                  ) : (
                    <Text style={{ color: theme.colors.inkMuted, fontSize: 12, fontWeight: '700' }}>
                      Reported
                    </Text>
                  )}
                </View>

                {review.title ? (
                  <Text style={{ color: theme.colors.ink, fontSize: 14, fontWeight: '800' }}>
                    {review.title}
                  </Text>
                ) : null}

                <Text style={{ color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
                  {review.comment}
                </Text>

                {(review.pros || review.cons) ? (
                  <View style={{ flexDirection: 'row', gap: theme.spacing.md }}>
                    {review.pros ? (
                      <View style={{ flex: 1, gap: 4 }}>
                        <Text
                          style={{
                            color: theme.colors.success,
                            fontSize: 12,
                            fontWeight: '800',
                            textTransform: 'uppercase',
                          }}
                        >
                          Pros
                        </Text>
                        <Text style={{ color: theme.colors.inkSoft, fontSize: 12, lineHeight: 18 }}>
                          {review.pros}
                        </Text>
                      </View>
                    ) : null}
                    {review.cons ? (
                      <View style={{ flex: 1, gap: 4 }}>
                        <Text
                          style={{
                            color: theme.colors.error,
                            fontSize: 12,
                            fontWeight: '800',
                            textTransform: 'uppercase',
                          }}
                        >
                          Cons
                        </Text>
                        <Text style={{ color: theme.colors.inkSoft, fontSize: 12, lineHeight: 18 }}>
                          {review.cons}
                        </Text>
                      </View>
                    ) : null}
                  </View>
                ) : null}
              </SurfaceCard>
            )
          })}
        </View>
      ) : (
        <EmptyState
          align="start"
          eyebrow={reviewCapability.eyebrow}
          title="No one has reviewed this phone yet"
          message={reviewCapability.message}
        />
      )}
    </View>
  )
}
