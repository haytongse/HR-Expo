import ShiftRotation from '#models/shift_rotation'
import type { HttpContext } from '@adonisjs/core/http'

export default class ShiftRotationsController {
  async index({ auth, response }: HttpContext) {
    const admin = auth.getUserOrFail()
    const rotations = await ShiftRotation.query()
      .preload('shiftA')
      .preload('shiftB')
    return response.ok({ data: rotations.map(r => this.serialize(r)) })
  }

  async showByUser({ params, response }: HttpContext) {
    const rotation = await ShiftRotation.query()
      .where('user_id', params.userId)
      .preload('shiftA')
      .preload('shiftB')
      .first()
    if (!rotation) return response.ok({ data: null })
    return response.ok({ data: this.serialize(rotation) })
  }

  async upsert({ params, request, response }: HttpContext) {
    const d = request.only(['shiftAId', 'shiftBId', 'rotationStartDate', 'periodDays', 'enabled'])
    let rotation = await ShiftRotation.findBy('user_id', params.userId)
    if (rotation) {
      rotation.merge({
        shiftAId: Number(d.shiftAId),
        shiftBId: Number(d.shiftBId),
        rotationStartDate: String(d.rotationStartDate),
        periodDays: Number(d.periodDays ?? 7),
        enabled: d.enabled !== undefined ? Boolean(d.enabled) : true,
      })
      await rotation.save()
    } else {
      rotation = await ShiftRotation.create({
        userId: Number(params.userId),
        shiftAId: Number(d.shiftAId),
        shiftBId: Number(d.shiftBId),
        rotationStartDate: String(d.rotationStartDate),
        periodDays: Number(d.periodDays ?? 7),
        enabled: d.enabled !== undefined ? Boolean(d.enabled) : true,
      })
    }
    await rotation.load('shiftA')
    await rotation.load('shiftB')
    return response.ok({ data: this.serialize(rotation) })
  }

  async destroy({ params, response }: HttpContext) {
    const rotation = await ShiftRotation.findBy('user_id', params.userId)
    if (rotation) await rotation.delete()
    return response.noContent()
  }

  private serialize(r: ShiftRotation) {
    return {
      id: r.id,
      userId: r.userId,
      shiftAId: r.shiftAId,
      shiftBId: r.shiftBId,
      rotationStartDate: r.rotationStartDate,
      periodDays: r.periodDays,
      enabled: r.enabled,
      shiftA: r.shiftA ? { id: r.shiftA.id, name: r.shiftA.name } : null,
      shiftB: r.shiftB ? { id: r.shiftB.id, name: r.shiftB.name } : null,
    }
  }
}
