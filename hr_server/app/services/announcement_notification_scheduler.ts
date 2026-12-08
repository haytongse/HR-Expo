import cron from 'node-cron'
import { DateTime } from 'luxon'
import db from '@adonisjs/lucid/services/db'
import Announcement from '#models/announcement'
import { sendPushNotifications } from '#services/notification_service'

export function startAnnouncementNotificationScheduler() {
  cron.schedule('* * * * *', async () => {
    try {
      const nowUtc = DateTime.now().toUTC().toSQL()!

      const pending = await Announcement.query()
        .whereNotNull('scheduled_at')
        .where('scheduled_at', '<=', nowUtc)
        .where('notified', 0)

      if (pending.length === 0) return

      for (const announcement of pending) {
        try {
          const tokenQuery = db
            .from('users')
            .whereNotNull('fcm_token')
            .select('fcm_token')

          const campusId = (announcement as any).campusId ?? null
          if (campusId !== null) tokenQuery.where('campus_id', campusId)

          const rows: { fcm_token: string }[] = await tokenQuery
          const tokens = rows.map((r) => r.fcm_token).filter(Boolean)

          if (tokens.length > 0) {
            await sendPushNotifications(
              tokens,
              announcement.title,
              announcement.body ?? 'New announcement posted',
              { type: 'announcement', id: String(announcement.id) }
            )
            console.log(
              `[Announcement] Sent to ${tokens.length} device(s) for #${announcement.id}: "${announcement.title}"`
            )
          } else {
            console.log(`[Announcement] No FCM tokens found for announcement #${announcement.id}`)
          }
        } catch (pushErr) {
          console.error(`[Announcement] Push failed for #${announcement.id}:`, pushErr)
        }

        // Mark notified regardless of push result so we don't retry endlessly
        announcement.notified = true
        await announcement.save()
      }
    } catch (e) {
      console.error('[Announcement] Scheduler error:', e)
    }
  })

  console.log('[Announcement] Notification scheduler started')
}
