import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'user_day_off_rotations'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.increments('id')
      table.integer('user_id').unsigned().notNullable().references('id').inTable('users').onDelete('CASCADE')
      table.string('start_date').notNullable()          // YYYY-MM-DD
      table.text('pattern').notNullable()               // JSON: [[1],[2],[3,4]] day-of-week arrays per cycle
      table.integer('period_days').defaultTo(7)         // days per rotation slot (default 1 week)
      table.boolean('enabled').defaultTo(true)
      table.timestamp('created_at').notNullable()
      table.timestamp('updated_at').nullable()
      table.unique(['user_id'])
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
