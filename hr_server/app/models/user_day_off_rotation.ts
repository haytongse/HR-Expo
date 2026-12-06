import { BaseModel, column, belongsTo } from '@adonisjs/lucid/orm'
import { DateTime } from 'luxon'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import User from '#models/user'

export default class UserDayOffRotation extends BaseModel {
  static table = 'user_day_off_rotations'

  @column({ isPrimary: true })
  declare id: number

  @column()
  declare userId: number

  @column()
  declare startDate: string

  @column()
  declare pattern: string   // stored as JSON string

  @column()
  declare periodDays: number

  @column()
  declare enabled: boolean

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime | null

  @belongsTo(() => User)
  declare user: BelongsTo<typeof User>

  // Parsed pattern helper
  get parsedPattern(): number[][] {
    try { return JSON.parse(this.pattern) } catch { return [] }
  }
}
