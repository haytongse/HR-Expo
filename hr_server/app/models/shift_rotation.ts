import { BaseModel, column, belongsTo } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import { DateTime } from 'luxon'
import ShiftSchedule from '#models/shift_schedule'

export default class ShiftRotation extends BaseModel {
  static table = 'shift_rotations'

  @column({ isPrimary: true })
  declare id: number

  @column()
  declare userId: number

  @column()
  declare shiftAId: number

  @column()
  declare shiftBId: number

  @column()
  declare rotationStartDate: string

  @column()
  declare periodDays: number

  @column()
  declare enabled: boolean

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime | null

  @belongsTo(() => ShiftSchedule, { foreignKey: 'shiftAId' })
  declare shiftA: BelongsTo<typeof ShiftSchedule>

  @belongsTo(() => ShiftSchedule, { foreignKey: 'shiftBId' })
  declare shiftB: BelongsTo<typeof ShiftSchedule>
}
