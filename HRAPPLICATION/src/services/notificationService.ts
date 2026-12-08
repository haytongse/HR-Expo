import * as Notifications from 'expo-notifications'
import { Platform } from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { authService } from './authService'

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
})

export const notificationService = {
  async requestPermission(): Promise<boolean> {
    const { status: existing } = await Notifications.getPermissionsAsync()
    if (existing === 'granted') return true
    const { status } = await Notifications.requestPermissionsAsync()
    return status === 'granted'
  },

  async registerToken(): Promise<void> {
    try {
      console.log('[Notifications] registerToken started, platform:', Platform.OS)

      const granted = await notificationService.requestPermission()
      console.log('[Notifications] permission granted:', granted)
      if (!granted) return

      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('hr_default', {
          name: 'HR Notifications',
          importance: Notifications.AndroidImportance.HIGH,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: '#6366F1',
        })
      }

      console.log('[Notifications] fetching device push token...')
      const token = await Notifications.getDevicePushTokenAsync()
      const tokenValue = token.data as string
      console.log('[FCM Token]', token.type, tokenValue)
      await AsyncStorage.setItem('fcm_token', tokenValue)
      await AsyncStorage.removeItem('fcm_token_error')
      await authService.registerFcmToken(tokenValue)
      console.log('[Notifications] FCM token registered with backend')
    } catch (e: any) {
      const msg = e?.message ?? String(e)
      console.error('[Notifications] registerToken error:', msg)
      await AsyncStorage.setItem('fcm_token_error', msg).catch(() => {})
    }
  },

  async clearStoredToken(): Promise<void> {
    await AsyncStorage.removeItem('fcm_token')
    await AsyncStorage.removeItem('fcm_token_error')
  },

  setupListeners(): () => void {
    const sub1 = Notifications.addNotificationReceivedListener(notification => {
      console.log('[Notification received]', notification)
    })
    const sub2 = Notifications.addNotificationResponseReceivedListener(response => {
      console.log('[Notification tapped]', response)
    })
    return () => {
      sub1.remove()
      sub2.remove()
    }
  },
}
