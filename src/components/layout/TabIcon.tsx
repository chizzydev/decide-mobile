import { View } from 'react-native'

import { theme } from '@/constants/theme'

interface TabIconProps {
  name: 'home' | 'advisor' | 'browse' | 'analyze' | 'compare'
  color: string
}

export const TabIcon = ({ name, color }: TabIconProps) => {
  if (name === 'home') {
    return (
      <View
        style={{
          width: 20,
          height: 20,
          alignItems: 'center',
          justifyContent: 'flex-end',
        }}
      >
        <View
          style={{
            position: 'absolute',
            top: 2,
            width: 12,
            height: 12,
            borderLeftWidth: 1.5,
            borderTopWidth: 1.5,
            borderColor: color,
            transform: [{ rotate: '45deg' }],
          }}
        />
        <View
          style={{
            width: 15,
            height: 12,
            borderWidth: 1.5,
            borderTopWidth: 0,
            borderColor: color,
            borderBottomLeftRadius: theme.radii.sm,
            borderBottomRightRadius: theme.radii.sm,
          }}
        />
      </View>
    )
  }

  if (name === 'advisor') {
    return (
      <View
        style={{
          width: 20,
          height: 20,
          borderRadius: 10,
          borderWidth: 1.5,
          borderColor: color,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <View
          style={{
            width: 2,
            height: 7,
            borderRadius: 2,
            backgroundColor: color,
          }}
        />
        <View
          style={{
            width: 2,
            height: 2,
            borderRadius: 1,
            backgroundColor: color,
            marginTop: 2,
          }}
        />
      </View>
    )
  }

  if (name === 'browse') {
    return (
      <View
        style={{
          width: 16,
          height: 22,
          borderRadius: 4,
          borderWidth: 1.5,
          borderColor: color,
          alignItems: 'center',
          justifyContent: 'space-evenly',
          paddingVertical: 3,
        }}
      >
        <View style={{ width: 7, height: 1.5, backgroundColor: color, borderRadius: 1 }} />
        <View style={{ width: 7, height: 1.5, backgroundColor: color, borderRadius: 1 }} />
        <View
          style={{
            width: 3,
            height: 3,
            borderRadius: 2,
            backgroundColor: color,
          }}
        />
      </View>
    )
  }

  if (name === 'analyze') {
    return (
      <View
        style={{
          width: 20,
          height: 20,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <View
          style={{
            width: 12,
            height: 12,
            borderRadius: 6,
            borderWidth: 1.5,
            borderColor: color,
          }}
        />
        <View
          style={{
            position: 'absolute',
            width: 6,
            height: 1.5,
            backgroundColor: color,
            transform: [{ rotate: '45deg' }, { translateX: 6 }, { translateY: 6 }],
            borderRadius: 1,
          }}
        />
      </View>
    )
  }

  return (
    <View style={{ flexDirection: 'row', gap: 2 }}>
      {[0, 1].map((index) => (
        <View
          key={index}
          style={{
            width: 7,
            height: 16,
            borderRadius: theme.radii.sm,
            borderWidth: 1.5,
            borderColor: color,
          }}
        />
      ))}
    </View>
  )
}
