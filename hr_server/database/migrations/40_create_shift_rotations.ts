import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'shift_rotations'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.increments('id').unsigned().notNullable()
      table.integer('user_id').unsigned().notNullable().references('id').inTable('users').onDelete('CASCADE')
      table.integer('shift_a_id').unsigned().notNullable().references('id').inTable('shift_schedules').onDelete('CASCADE')
      table.integer('shift_b_id').unsigned().notNullable().references('id').inTable('shift_schedules').onDelete('CASCADE')
      table.string('rotation_start_date').notNullable()
      table.integer('period_days').defaultTo(7).notNullable()
      table.boolean('enabled').defaultTo(true).notNullable()
      table.timestamp('created_at')
      table.timestamp('updated_at').nullable()
      table.unique(['user_id'])
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
