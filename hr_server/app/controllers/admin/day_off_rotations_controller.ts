import UserDayOffRotation from '#models/user_day_off_rotation'
import User from '#models/user'
import UserShiftSchedule from '#models/user_shift_schedule'
import type { HttpContext } from '@adonisjs/core/http'

export default class DayOffRotationsController {
  async showByUser({ params, response }: HttpContext) {
    const rotation = await UserDayOffRotation.findBy('user_id', Number(params.userId))
    return response.ok({ data: rotation ?? null })
  }

  async upsert({ params, request, response }: HttpContext) {
    const userId = Number(params.userId)
    const { startDate, pattern, periodDays, enabled } = request.only([
      'startDate', 'pattern', 'periodDays', 'enabled',
    ])

    if (!startDate || !pattern) {
      return response.badRequest({ message: 'startDate and pattern are required' })
    }

    // Validate pattern is an array of arrays
    let parsed: number[][]
    try {
      parsed = typeof pattern === 'string' ? JSON.parse(pattern) : pattern
      if (!Array.isArray(parsed) || !parsed.every(Array.isArray)) throw new Error()
    } catch {
      return response.badRequest({ message: 'pattern must be an array of day-of-week arrays, e.g. [[1],[2],[3,4]]' })
    }

    let rotation = await UserDayOffRotation.findBy('user_id', userId)
    if (rotation) {
      rotation.startDate  = String(startDate)
      rotation.pattern    = JSON.stringify(parsed)
      rotation.periodDays = Number(periodDays ?? 7)
      rotation.enabled    = enabled !== undefined ? Boolean(enabled) : true
      await rotation.save()
    } else {
      rotation = await UserDayOffRotation.create({
        userId,
        startDate:  String(startDate),
        pattern:    JSON.stringify(parsed),
        periodDays: Number(periodDays ?? 7),
        enabled:    enabled !== undefined ? Boolean(enabled) : true,
      })
    }

    return response.ok({ data: rotation })
  }

  async destroy({ params, response }: HttpContext) {
    const rotation = await UserDayOffRotation.findBy('user_id', Number(params.userId))
    if (!rotation) return response.notFound({ message: 'No day-off rotation found' })
    await rotation.delete()
    return response.ok({ message: 'Deleted' })
  }

  async bulkUpsert({ request, response }: HttpContext) {
    const { campusId, shiftScheduleId, startDate, pattern, periodDays, enabled } = request.only([
      'campusId', 'shiftScheduleId', 'startDate', 'pattern', 'periodDays', 'enabled',
    ])

    if (!startDate || !pattern) {
      return response.badRequest({ message: 'startDate and pattern are required' })
    }
    if (!campusId && !shiftScheduleId) {
      return response.badRequest({ message: 'campusId or shiftScheduleId is required' })
    }

    let parsed: number[][]
    try {
      parsed = typeof pattern === 'string' ? JSON.parse(pattern) : pattern
      if (!Array.isArray(parsed) || !parsed.every(Array.isArray)) throw new Error()
    } catch {
      return response.badRequest({ message: 'pattern must be an array of day-of-week arrays' })
    }

    let userIds: number[]
    if (campusId) {
      const users = await User.query().where('campus_id', String(campusId)).select('id')
      userIds = users.map(u => u.id)
    } else {
      const rows = await UserShiftSchedule.query()
        .where('shift_schedule_id', Number(shiftScheduleId))
        .select('user_id')
        .distinct('user_id')
      userIds = rows.map(r => r.userId!).filter(Boolean)
    }

    if (userIds.length === 0) {
      return response.ok({ message: 'No users found in this group', count: 0 })
    }

    const patternStr  = JSON.stringify(parsed)
    const periodInt   = Number(periodDays ?? 7)
    const enabledBool = enabled !== undefined ? Boolean(enabled) : true

    await Promise.all(userIds.map(async (userId) => {
      const existing = await UserDayOffRotation.findBy('user_id', userId)
      if (existing) {
        existing.startDate  = String(startDate)
        existing.pattern    = patternStr
        existing.periodDays = periodInt
        existing.enabled    = enabledBool
        await existing.save()
      } else {
        await UserDayOffRotation.create({
          userId, startDate: String(startDate), pattern: patternStr,
          periodDays: periodInt, enabled: enabledBool,
        })
      }
    }))

    return response.ok({ message: `Applied to ${userIds.length} users`, count: userIds.length })
  }
}
