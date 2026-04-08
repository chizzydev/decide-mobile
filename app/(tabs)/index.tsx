import { useQuery } from '@tanstack/react-query'
import { Link } from 'expo-router'
import { Pressable, Text, View } from 'react-native'

import { getFeaturedPhones } from '@/api/phones'
import { PhoneCard } from '@/components/phone/PhoneCard'
import { AppScreen } from '@/components/screen/AppScreen'
import { theme } from '@/constants/theme'

const quickActions = [
  {
    title: 'Ask Decide AI',
    href: '/ai' as const,
    body: 'Turn a rough budget and use case into a real recommendation.',
  },
  {
    title: 'Compare two phones',
    href: '/compare' as const,
    body: 'Run a fast head-to-head comparison using the same backend logic.',
  },
  {
    title: 'Browse all phones',
    href: '/(tabs)/browse' as const,
    body: 'Search the catalog and open full phone detail pages.',
  },
]

export default function HomeTabScreen() {
  const featuredQuery = useQuery({
    queryKey: ['featured-phones'],
    queryFn: getFeaturedPhones,
  })

  return (
    <AppScreen
      title="Decide"
      subtitle="Android-first mobile shell for your Nigerian phone recommendation product."
    >
      <View
        style={{
          padding: theme.spacing.lg,
          borderRadius: theme.radii.card,
          backgroundColor: '#231F1A',
          gap: theme.spacing.sm,
        }}
      >
        <Text style={{ color: '#F5EBDC', fontSize: 14, fontWeight: '600' }}>
          Recommendation engine ready
        </Text>
        <Text style={{ color: '#FFFFFF', fontSize: 26, fontWeight: '700', lineHeight: 32 }}>
          The mobile shell now mirrors your real Decide API instead of a generic starter.
        </Text>
        <Text style={{ color: '#E7D9C4', fontSize: 15, lineHeight: 22 }}>
          Featured phones, search, phone detail, AI recommendation entry, compare, and account
          scaffolding are all wired around your existing backend routes.
        </Text>
      </View>

      <View style={{ gap: theme.spacing.sm }}>
        <Text style={{ fontSize: 18, fontWeight: '700', color: theme.colors.ink }}>
          Quick actions
        </Text>
        {quickActions.map((action) => (
          <Link key={action.title} href={action.href} asChild>
            <Pressable
              style={({ pressed }) => ({
                padding: theme.spacing.md,
                borderRadius: theme.radii.card,
                backgroundColor: theme.colors.surface,
                borderWidth: 1,
                borderColor: theme.colors.stroke,
                opacity: pressed ? 0.92 : 1,
                gap: 6,
              })}
            >
              <Text style={{ fontSize: 17, fontWeight: '700', color: theme.colors.ink }}>
                {action.title}
              </Text>
              <Text style={{ fontSize: 14, lineHeight: 20, color: theme.colors.inkSoft }}>
                {action.body}
              </Text>
            </Pressable>
          </Link>
        ))}
      </View>

      <View style={{ gap: theme.spacing.sm }}>
        <Text style={{ fontSize: 18, fontWeight: '700', color: theme.colors.ink }}>
          Featured phones
        </Text>
        {featuredQuery.isLoading ? (
          <Text style={{ color: theme.colors.inkSoft }}>Loading featured phones...</Text>
        ) : featuredQuery.isError ? (
          <Text style={{ color: theme.colors.warning }}>
            Could not load featured phones. Check your API base URL.
          </Text>
        ) : (
          featuredQuery.data?.slice(0, 3).map((phone) => (
            <PhoneCard key={phone.id} phone={phone} />
          ))
        )}
      </View>
    </AppScreen>
  )
}
