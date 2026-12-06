import { DateTime } from 'luxon'
import ShiftRotation from '#models/shift_rotation'

/**
 * Returns the active shift_schedule_id for a user based on their rotation rule,
 * or null if the user has no active rotation.
 */
export async function getActiveRotationShiftId(userId: number): Promise<number | null> {
  const rotation = await ShiftRotation.query()
    .where('user_id', userId)
    .where('enabled', true)
    .first()

  if (!rotation) return null

  const today = DateTime.now().setZone('Asia/Phnom_Penh')
  const start = DateTime.fromISO(rotation.rotationStartDate, { zone: 'Asia/Phnom_Penh' })
  const daysSinceStart = Math.floor(today.diff(start, 'days').days)

  if (daysSinceStart < 0) return null

  const periodIndex = Math.floor(daysSinceStart / rotation.periodDays)
  return periodIndex % 2 === 0 ? rotation.shiftAId : rotation.shiftBId
}
