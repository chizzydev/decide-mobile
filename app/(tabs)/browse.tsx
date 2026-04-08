import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Text, TextInput, View } from 'react-native'

import { getPhones, searchPhones } from '@/api/phones'
import { PhoneCard } from '@/components/phone/PhoneCard'
import { AppScreen } from '@/components/screen/AppScreen'
import { theme } from '@/constants/theme'

export default function BrowseTabScreen() {
  const [query, setQuery] = useState('')

  const phonesQuery = useQuery({
    queryKey: ['browse-phones', query],
    queryFn: () =>
      query.trim()
        ? searchPhones(query.trim())
        : getPhones({ limit: 12, offset: 0 }),
  })

  return (
    <AppScreen
      title="Browse phones"
      subtitle="Search the current catalog using the same `/api/v1/phones` routes the web app relies on."
    >
      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder="Search Samsung, OnePlus, Redmi..."
        placeholderTextColor={theme.colors.inkSoft}
        style={{
          paddingHorizontal: theme.spacing.md,
          paddingVertical: 14,
          borderRadius: theme.radii.card,
          backgroundColor: theme.colors.surface,
          borderWidth: 1,
          borderColor: theme.colors.stroke,
          color: theme.colors.ink,
          fontSize: 16,
        }}
      />

      {phonesQuery.isLoading ? (
        <Text style={{ color: theme.colors.inkSoft }}>Loading phones...</Text>
      ) : phonesQuery.isError ? (
        <Text style={{ color: theme.colors.warning }}>
          Could not fetch phones. Make sure `EXPO_PUBLIC_API_BASE_URL` points to your running API.
        </Text>
      ) : (
        <View style={{ gap: theme.spacing.md }}>
          {phonesQuery.data?.map((phone) => (
            <PhoneCard key={phone.id} phone={phone} />
          ))}
        </View>
      )}
    </AppScreen>
  )
}
