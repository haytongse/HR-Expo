import { DateTime } from 'luxon'
import ShiftRotation from '#models/shift_rotation'
import UserDayOffRotation from '#models/user_day_off_rotation'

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

/**
 * Returns the day-of-week numbers (0=Sun…6=Sat) that are off for the given date,
 * based on the user's day-off rotation pattern.
 * Returns [] if no active rotation or the rotation hasn't started yet.
 */
export async function getDayOffDaysForDate(userId: number, date: DateTime): Promise<number[]> {
  const rotation = await UserDayOffRotation.query()
    .where('user_id', userId)
    .where('enabled', true)
    .first()

  if (!rotation) return []

  const start = DateTime.fromISO(rotation.startDate, { zone: 'Asia/Phnom_Penh' })
  const daysSinceStart = Math.floor(date.diff(start, 'days').days)
  if (daysSinceStart < 0) return []

  const pattern = rotation.parsedPattern
  if (!pattern.length) return []

  const slotIndex = Math.floor(daysSinceStart / rotation.periodDays) % pattern.length
  return pattern[slotIndex] ?? []
}

/**
 * Returns true if the given date is a day off for the user based on their
 * day-off rotation pattern.
 */
export async function isUserDayOff(userId: number, date: DateTime): Promise<boolean> {
  const offDays = await getDayOffDaysForDate(userId, date)
  const dow = date.weekday % 7  // 0=Sun, 1=Mon … 6=Sat
  return offDays.includes(dow)
}
