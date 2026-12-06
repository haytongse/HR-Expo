import UserDayOffRotation from '#models/user_day_off_rotation'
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
}
