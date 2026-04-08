import { TextInput, View } from 'react-native'

import { theme } from '@/constants/theme'

interface SearchFieldProps {
  value: string
  onChangeText: (value: string) => void
  placeholder: string
}

export const SearchField = ({
  value,
  onChangeText,
  placeholder,
}: SearchFieldProps) => {
  return (
    <View
      style={{
        borderRadius: theme.radii.xl,
        borderWidth: 1,
        borderColor: theme.colors.stroke,
        backgroundColor: theme.colors.surface,
        paddingHorizontal: theme.spacing.md,
      }}
    >
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={theme.colors.inkMuted}
        style={{
          minHeight: 52,
          color: theme.colors.ink,
          fontSize: 16,
        }}
      />
    </View>
  )
}
