const fallbackApiBaseUrl = 'http://localhost:3001'
const productionWebAppBaseUrl = 'https://www.decide.com.ng'

export const env = {
  apiBaseUrl:
    process.env.EXPO_PUBLIC_API_BASE_URL?.trim() ||
    fallbackApiBaseUrl,
  googleWebClientId:
    process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID?.trim() || '',
  webAppBaseUrl:
    process.env.EXPO_PUBLIC_WEB_APP_URL?.trim().replace(/\/+$/, '') ||
    productionWebAppBaseUrl,
  socialXUrl:
    process.env.EXPO_PUBLIC_SOCIAL_X_URL?.trim() || '',
  socialWhatsAppUrl:
    process.env.EXPO_PUBLIC_SOCIAL_WHATSAPP_URL?.trim() || '',
  socialFacebookUrl:
    process.env.EXPO_PUBLIC_SOCIAL_FACEBOOK_URL?.trim() || '',
  supportEmail:
    process.env.EXPO_PUBLIC_CONTACT_EMAIL?.trim() || 'support@decide.com.ng',
}
