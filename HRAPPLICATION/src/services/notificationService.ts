import * as Notifications from 'expo-notifications'
import { Platform } from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { authService } from './authService'

const SHIFT_NOTIF_PREFIX = 'shift_reminder_'

type ShiftData = {
  shift: { allowTimeBefore: number | null; allowTimeAfter: number | null } | null
  timetables: { id: number; label: string; startTime: string | null; endTime: string | null }[]
} | null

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
          sound: 'default',
        })
        console.log('[Notifications] Android channel created')
      }

      console.log('[Notifications] fetching device push token...')
      const token = await Notifications.getDevicePushTokenAsync()
      const tokenValue = token.data as string
      console.log('[FCM Token]', token.type, tokenValue)
      await AsyncStorage.setItem('fcm_token', tokenValue)
      await authService.registerFcmToken(tokenValue)
      console.log('[Notifications] FCM token registered with backend')
    } catch (e: any) {
      console.error('[Notifications] registerToken error:', e?.message ?? e)
    }
  },

  async clearStoredToken(): Promise<void> {
    await AsyncStorage.removeItem('fcm_token')
  },

  async cancelCheckReminders(): Promise<void> {
    try {
      const scheduled = await Notifications.getAllScheduledNotificationsAsync()
      await Promise.all(
        scheduled
          .filter(n => n.identifier.startsWith(SHIFT_NOTIF_PREFIX))
          .map(n => Notifications.cancelScheduledNotificationAsync(n.identifier))
      )
    } catch {}
  },

  async scheduleCheckReminders(
    myShift: ShiftData,
    todayCheckIns: { scanType: string }[],
    noCheckOut?: boolean | null,
  ): Promise<void> {
    try {
      await notificationService.cancelCheckReminders()

      if (!myShift?.shift || !myShift.timetables.length) return

      const granted = await notificationService.requestPermission()
      if (!granted) return

      const allowBefore = myShift.shift.allowTimeBefore ?? 15
      const now = new Date()
      const hasCheckedIn  = todayCheckIns.some(c => c.scanType === 'check_in')
      const hasCheckedOut = todayCheckIns.some(c => c.scanType === 'check_out')

      for (const entry of myShift.timetables) {
        if (!entry.startTime && !entry.endTime) continue

        // ── Check-in reminder ───────────────────────────────────────────
        if (entry.startTime && !hasCheckedIn) {
          const [sh, sm] = entry.startTime.split(':').map(Number)
          const triggerDate = new Date(now)
          triggerDate.setHours(sh, sm - allowBefore, 0, 0)

          if (triggerDate > now) {
            await Notifications.scheduleNotificationAsync({
              identifier: `${SHIFT_NOTIF_PREFIX}in_${entry.id}`,
              content: {
                title: '⏰ Time to Check In',
                body: `Your shift "${entry.label}" starts at ${entry.startTime}. Don't forget to check in!`,
                data: { type: 'check_in' },
              },
              trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: triggerDate },
            })
          }
        }

        // ── Check-out reminder ──────────────────────────────────────────
        if (entry.endTime && !hasCheckedOut && !noCheckOut) {
          const [eh, em] = entry.endTime.split(':').map(Number)
          const triggerDate = new Date(now)
          triggerDate.setHours(eh, em, 0, 0)

          if (triggerDate > now) {
            await Notifications.scheduleNotificationAsync({
              identifier: `${SHIFT_NOTIF_PREFIX}out_${entry.id}`,
              content: {
                title: '🏁 Time to Check Out',
                body: `Your shift "${entry.label}" has ended at ${entry.endTime}. Please check out.`,
                data: { type: 'check_out' },
              },
              trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: triggerDate },
            })
          }
        }
      }
    } catch (e) {
      console.error('[Notifications] scheduleCheckReminders error:', e)
    }
  },

  async sendTestNotification(): Promise<void> {
    if (Platform.OS !== 'android') return
    try {
      const granted = await notificationService.requestPermission()
      if (!granted) { console.warn('[Notifications] Permission not granted'); return }

      await Notifications.setNotificationChannelAsync('hr_default', {
        name: 'HR Notifications',
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#6366F1',
        sound: 'default',
      })

      await Notifications.scheduleNotificationAsync({
        identifier: 'test_notification',
        content: {
          title: '✅ Push Notification Test',
          body: 'Android push notification is working correctly!',
          data: { type: 'test' },
        },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 2, repeats: false },
      })
      console.log('[Notifications] Test notification scheduled — fires in 2s')
    } catch (e) {
      console.error('[Notifications] sendTestNotification error:', e)
    }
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
