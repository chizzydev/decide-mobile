import { Text, View } from 'react-native'

import { theme } from '@/constants/theme'
import { PhoneDetail } from '@/types/domain'

const SectionTitle = ({ children }: { children: string }) => (
  <Text
    style={{
      color: theme.colors.inkMuted,
      fontSize: 12,
      fontWeight: '800',
      letterSpacing: 0.4,
      textTransform: 'uppercase',
    }}
  >
    {children}
  </Text>
)

const SpecRow = ({
  label,
  value,
}: {
  label: string
  value: string | null
}) => {
  if (!value) return null

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'flex-start',
        justifyContent: 'space-between',
        gap: theme.spacing.sm,
        paddingVertical: theme.spacing.sm,
        borderTopWidth: 1,
        borderTopColor: theme.colors.stroke,
      }}
    >
      <Text style={{ flex: 1, color: theme.colors.inkSoft, fontSize: 13, lineHeight: 20 }}>
        {label}
      </Text>
      <Text
        style={{
          flex: 1,
          color: theme.colors.ink,
          fontSize: 13,
          fontWeight: '600',
          lineHeight: 20,
          textAlign: 'right',
        }}
      >
        {value}
      </Text>
    </View>
  )
}

const formatBoolean = (value: boolean | null | undefined, truthy = 'Yes', falsy = 'No') =>
  typeof value === 'boolean' ? (value ? truthy : falsy) : null

const formatYears = (value: number | null | undefined) =>
  typeof value === 'number' ? `${value} year${value === 1 ? '' : 's'}` : null

const formatWeight = (value: number | null | undefined) =>
  typeof value === 'number' ? `${value} g` : null

const formatWatts = (value: number | null | undefined) =>
  typeof value === 'number' ? `${value}W` : null

const formatInches = (value: number | null | undefined) =>
  typeof value === 'number' ? `${value}"` : null

const formatGb = (value: number | null | undefined) =>
  typeof value === 'number' ? `${value} GB` : null

const formatMp = (value: number | null | undefined) =>
  typeof value === 'number' ? `${value} MP` : null

const formatCores = (value: number | null | undefined) =>
  typeof value === 'number' ? `${value} cores` : null

export const PhoneSpecSheet = ({ phone }: { phone: PhoneDetail }) => {
  const sections = [
    {
      title: 'Display',
      rows: [
        { label: 'Screen size', value: formatInches(phone.display_size_inches) },
        { label: 'Display type', value: phone.display_type },
        { label: 'Resolution', value: phone.display_resolution },
        {
          label: 'Refresh rate',
          value: typeof phone.refresh_rate_hz === 'number' ? `${phone.refresh_rate_hz}Hz` : null,
        },
      ],
    },
    {
      title: 'Performance',
      rows: [
        { label: 'Chipset', value: phone.chipset },
        { label: 'CPU', value: phone.cpu_description },
        { label: 'CPU cores', value: formatCores(phone.cpu_cores) },
        { label: 'GPU', value: phone.gpu },
        { label: 'RAM', value: formatGb(phone.ram_gb) },
        { label: 'Storage', value: formatGb(phone.storage_gb) },
        {
          label: 'Expandable storage',
          value: formatBoolean(phone.has_expandable_storage, 'Supported', 'Not supported'),
        },
      ],
    },
    {
      title: 'Camera',
      rows: [
        { label: 'Main camera', value: formatMp(phone.main_camera_mp) },
        { label: 'Selfie camera', value: formatMp(phone.selfie_camera_mp) },
        { label: 'Camera setup', value: phone.camera_setup },
        { label: '4K video', value: formatBoolean(phone.has_4k_video) },
      ],
    },
    {
      title: 'Battery and charging',
      rows: [
        {
          label: 'Battery',
          value: typeof phone.battery_mah === 'number' ? `${phone.battery_mah} mAh` : null,
        },
        { label: 'Charging speed', value: formatWatts(phone.charging_speed_w) },
        {
          label: 'Wireless charging',
          value: formatBoolean(phone.has_wireless_charging),
        },
      ],
    },
    {
      title: 'Build and design',
      rows: [
        { label: 'Build material', value: phone.build_material },
        { label: 'Weight', value: formatWeight(phone.weight_grams) },
        { label: 'Water resistance', value: phone.ip_rating ?? formatBoolean(phone.has_ip_rating) },
        { label: 'Dual SIM', value: formatBoolean(phone.has_dual_sim) },
      ],
    },
    {
      title: 'Software and support',
      rows: [
        { label: 'OS', value: phone.os_type === 'ios' ? 'iOS' : 'Android' },
        { label: 'OS version', value: phone.os_version },
        { label: 'Android updates', value: formatYears(phone.android_updates_years) },
        { label: 'Security updates', value: formatYears(phone.security_updates_years) },
        { label: 'Released', value: phone.released_year ? String(phone.released_year) : null },
        { label: 'NFC', value: formatBoolean(phone.has_nfc) },
        { label: '5G', value: formatBoolean(phone.has_5g) },
      ],
    },
  ]

  return (
    <View style={{ gap: theme.spacing.lg }}>
      {sections.map((section) => {
        const rows = section.rows.filter((row) => row.value)
        if (rows.length === 0) return null

        return (
          <View key={section.title} style={{ gap: theme.spacing.xs }}>
            <SectionTitle>{section.title}</SectionTitle>
            <View
              style={{
                borderRadius: theme.radii.xl,
                borderWidth: 1,
                borderColor: theme.colors.stroke,
                backgroundColor: theme.colors.surface,
                paddingHorizontal: theme.spacing.md,
              }}
            >
              {rows.map((row, index) => (
                <View key={`${section.title}-${row.label}`}>
                  {index === 0 ? null : <View style={{ height: 1, backgroundColor: theme.colors.stroke }} />}
                  <SpecRow label={row.label} value={row.value ?? null} />
                </View>
              ))}
            </View>
          </View>
        )
      })}
    </View>
  )
}
